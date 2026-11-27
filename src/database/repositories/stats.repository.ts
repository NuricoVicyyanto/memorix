import { desc, eq, sql } from 'drizzle-orm';
import type { AppDatabase } from '../driver';
import { decks, flashcards, reviewLogs } from '../schema';
import type { DailyActivity, DeckProgress, OverviewStats } from '@/types/domain';
import {
  addDaysToKey,
  endOfLocalDay,
  lastDateKeys,
  parseDateKey,
  startOfLocalDay,
  toDateKey,
  todayKey,
} from '@/utils/date';

export interface StatsRepository {
  overview(now?: Date): Promise<OverviewStats>;
  dailyActivity(days?: number, now?: Date): Promise<DailyActivity[]>;
  deckProgress(): Promise<DeckProgress[]>;
  reviewedDates(): Promise<string[]>;
}

/** Number of consecutive days with at least one review, ending today (or yesterday). */
export function calculateStreak(reviewedDateKeys: string[], now: Date = new Date()): number {
  const unique = new Set(reviewedDateKeys);
  const today = todayKey(now);
  let cursor = unique.has(today) ? today : addDaysToKey(today, -1);
  if (!unique.has(cursor)) return 0;

  let streak = 0;
  while (unique.has(cursor)) {
    streak += 1;
    cursor = addDaysToKey(cursor, -1);
  }
  return streak;
}

/** Longest run of consecutive days in the whole history. */
export function calculateLongestStreak(reviewedDateKeys: string[]): number {
  const sorted = Array.from(new Set(reviewedDateKeys)).sort();
  let longest = 0;
  let current = 0;
  let previous: string | null = null;

  for (const key of sorted) {
    if (previous !== null && addDaysToKey(previous, 1) === key) {
      current += 1;
    } else {
      current = 1;
    }
    longest = Math.max(longest, current);
    previous = key;
  }

  return longest;
}

export function createStatsRepository(
  db: AppDatabase,
  clock: () => number = Date.now,
): StatsRepository {
  async function reviewedDates(): Promise<string[]> {
    const rows = await db
      .select({ reviewedAt: reviewLogs.reviewedAt })
      .from(reviewLogs)
      .orderBy(desc(reviewLogs.reviewedAt))
      .all();
    return Array.from(new Set(rows.map((row) => toDateKey(new Date(Number(row.reviewedAt))))));
  }

  async function overview(now: Date = new Date(clock())): Promise<OverviewStats> {
    const today = todayKey(now);
    const startMs = startOfLocalDay(now).getTime();
    const endMs = endOfLocalDay(now).getTime();

    const deckRow = await db.select({ value: sql<number>`count(*)` }).from(decks).get();

    const cardRow = await db
      .select({
        total: sql<number>`count(*)`,
        due: sql<number>`coalesce(sum(case when ${flashcards.nextReviewAt} is null or ${flashcards.nextReviewAt} <= ${today} then 1 else 0 end), 0)`,
        fresh: sql<number>`coalesce(sum(case when ${flashcards.reviewCount} = 0 then 1 else 0 end), 0)`,
      })
      .from(flashcards)
      .get();

    const totalsRow = await db
      .select({
        total: sql<number>`count(*)`,
        correct: sql<number>`coalesce(sum(case when ${reviewLogs.quality} >= 3 then 1 else 0 end), 0)`,
      })
      .from(reviewLogs)
      .get();

    const todayRow = await db
      .select({
        total: sql<number>`count(*)`,
        correct: sql<number>`coalesce(sum(case when ${reviewLogs.quality} >= 3 then 1 else 0 end), 0)`,
      })
      .from(reviewLogs)
      .where(sql`${reviewLogs.reviewedAt} between ${startMs} and ${endMs}`)
      .get();

    const dates = await reviewedDates();

    return {
      deckCount: Number(deckRow?.value ?? 0),
      cardCount: Number(cardRow?.total ?? 0),
      dueCount: Number(cardRow?.due ?? 0),
      newCount: Number(cardRow?.fresh ?? 0),
      reviewedToday: Number(todayRow?.total ?? 0),
      correctToday: Number(todayRow?.correct ?? 0),
      totalReviews: Number(totalsRow?.total ?? 0),
      totalCorrect: Number(totalsRow?.correct ?? 0),
      streak: calculateStreak(dates, now),
      longestStreak: calculateLongestStreak(dates),
      activeDays: dates.length,
    };
  }

  async function dailyActivity(days: number = 30, now: Date = new Date(clock())): Promise<DailyActivity[]> {
    const window = Math.min(Math.max(days, 1), 365);
    const keys = lastDateKeys(window, now);
    const startKey = keys[0];
    const startMs = startKey ? startOfLocalDay(parseDateKey(startKey)).getTime() : 0;

    const rows = await db
      .select({ reviewedAt: reviewLogs.reviewedAt, quality: reviewLogs.quality })
      .from(reviewLogs)
      .where(startKey ? sql`${reviewLogs.reviewedAt} >= ${startMs}` : undefined)
      .all();

    const buckets = new Map<string, DailyActivity>();
    for (const key of keys) {
      buckets.set(key, { date: key, total: 0, correct: 0 });
    }
    for (const row of rows) {
      const key = toDateKey(new Date(Number(row.reviewedAt)));
      const bucket = buckets.get(key);
      if (!bucket) continue;
      bucket.total += 1;
      if (Number(row.quality) >= 3) bucket.correct += 1;
    }

    return keys.map((key) => buckets.get(key) ?? { date: key, total: 0, correct: 0 });
  }

  async function deckProgress(): Promise<DeckProgress[]> {
    const today = todayKey(new Date(clock()));
    const rows = await db
      .select({
        deckId: decks.id,
        deckName: decks.name,
        color: decks.color,
        cardCount: sql<number>`count(${flashcards.id})`,
        dueCount: sql<number>`coalesce(sum(case when ${flashcards.id} is not null and (${flashcards.nextReviewAt} is null or ${flashcards.nextReviewAt} <= ${today}) then 1 else 0 end), 0)`,
        masteredCount: sql<number>`coalesce(sum(case when ${flashcards.intervalDays} >= 21 then 1 else 0 end), 0)`,
        reviewedCount: sql<number>`coalesce(sum(case when ${flashcards.reviewCount} > 0 then 1 else 0 end), 0)`,
        averageIntervalDays: sql<number>`coalesce(avg(${flashcards.intervalDays}), 0)`,
      })
      .from(decks)
      .leftJoin(flashcards, eq(flashcards.deckId, decks.id))
      .groupBy(decks.id)
      .orderBy(sql`lower(${decks.name}) asc`)
      .all();

    return rows.map((row) => ({
      deckId: row.deckId,
      deckName: row.deckName,
      color: row.color,
      cardCount: Number(row.cardCount ?? 0),
      dueCount: Number(row.dueCount ?? 0),
      masteredCount: Number(row.masteredCount ?? 0),
      reviewedCount: Number(row.reviewedCount ?? 0),
      averageIntervalDays: Math.round(Number(row.averageIntervalDays ?? 0) * 10) / 10,
    }));
  }

  return { overview, dailyActivity, deckProgress, reviewedDates };
}
