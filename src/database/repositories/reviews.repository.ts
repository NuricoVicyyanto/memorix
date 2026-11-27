import { desc, eq, sql } from 'drizzle-orm';
import type { AppDatabase } from '../driver';
import { decks, flashcards, reviewLogs } from '../schema';
import { applyReview, type Grade, type SchedulingState } from '@/algorithms/sm2';
import type { ReviewLogEntry, SubmitReviewResult } from '@/types/domain';
import { createId } from '@/utils/id';
import { tagNamesForCard, toFlashcard, toScheduling } from './flashcards.repository';
import { RepositoryError } from './utils';

/** Window used to ignore accidental double taps on an evaluation button. */
const DUPLICATE_WINDOW_MS = 2000;

export interface ReviewRepository {
  submit(cardId: string, grade: Grade, nowMs?: number): Promise<SubmitReviewResult>;
  history(options?: { limit?: number; offset?: number; deckId?: string }): Promise<ReviewLogEntry[]>;
  countAll(): Promise<number>;
  lastReviewedAt(): Promise<number | null>;
}

export function createReviewRepository(
  db: AppDatabase,
  clock: () => number = Date.now,
): ReviewRepository {
  async function submit(cardId: string, grade: Grade, nowMs?: number): Promise<SubmitReviewResult> {
    const reviewedAt = nowMs ?? clock();

    return db.transaction(async (tx) => {
      const exec = tx as unknown as AppDatabase;
      const row = await exec.select().from(flashcards).where(eq(flashcards.id, cardId)).get();

      if (!row) {
        throw new RepositoryError('Card not found.', 'NOT_FOUND');
      }

      const previous: SchedulingState = toScheduling(row);
      const result = applyReview(previous, grade, new Date(reviewedAt));

      // Guards against duplicate review records caused by double taps or
      // retried submissions: the previous write is treated as authoritative.
      const lastLog = await exec
        .select({ quality: reviewLogs.quality, reviewedAt: reviewLogs.reviewedAt })
        .from(reviewLogs)
        .where(eq(reviewLogs.flashcardId, cardId))
        .orderBy(desc(reviewLogs.reviewedAt))
        .limit(1)
        .get();

      const isDuplicate =
        !!lastLog &&
        lastLog.quality === result.quality &&
        Math.abs(reviewedAt - Number(lastLog.reviewedAt)) <= DUPLICATE_WINDOW_MS;

      if (!isDuplicate) {
        await exec
          .update(flashcards)
          .set({
            repetitions: result.repetitions,
            easeFactor: result.easeFactor,
            intervalDays: result.intervalDays,
            lastReviewedAt: result.lastReviewedAt,
            nextReviewAt: result.nextReviewAt,
            reviewCount: result.reviewCount,
            correctCount: result.correctCount,
            updatedAt: reviewedAt,
          })
          .where(eq(flashcards.id, cardId))
          .run();

        await exec
          .insert(reviewLogs)
          .values({
            id: createId('rev'),
            flashcardId: cardId,
            deckId: row.deckId,
            quality: result.quality,
            previousInterval: result.previousIntervalDays,
            newInterval: result.intervalDays,
            reviewedAt: result.lastReviewedAt,
          })
          .run();

        await exec.update(decks).set({ updatedAt: reviewedAt }).where(eq(decks.id, row.deckId)).run();
      }

      const updated = await exec.select().from(flashcards).where(eq(flashcards.id, cardId)).get();
      if (!updated) {
        throw new RepositoryError('Could not update the card.', 'UNKNOWN');
      }

      const tagNames = await tagNamesForCard(exec, cardId);
      const updatedState = toScheduling(updated);
      const nextReviewAt = updatedState.nextReviewAt ?? result.nextReviewAt;

      return {
        card: toFlashcard(updated, tagNames),
        grade,
        previousIntervalDays: result.previousIntervalDays,
        newIntervalDays: updatedState.intervalDays,
        nextReviewAt,
        reviewedAt: updatedState.lastReviewedAt ?? reviewedAt,
        quality: result.quality,
      };
    });
  }

  async function history(
    options: { limit?: number; offset?: number; deckId?: string } = {},
  ): Promise<ReviewLogEntry[]> {
    const limit = Math.min(Math.max(options.limit ?? 20, 1), 200);
    const offset = Math.max(options.offset ?? 0, 0);
    const filter = options.deckId ? eq(reviewLogs.deckId, options.deckId) : undefined;

    const rows = await db
      .select({
        id: reviewLogs.id,
        flashcardId: reviewLogs.flashcardId,
        deckId: reviewLogs.deckId,
        deckName: decks.name,
        front: flashcards.front,
        quality: reviewLogs.quality,
        previousInterval: reviewLogs.previousInterval,
        newInterval: reviewLogs.newInterval,
        reviewedAt: reviewLogs.reviewedAt,
      })
      .from(reviewLogs)
      .innerJoin(decks, eq(decks.id, reviewLogs.deckId))
      .innerJoin(flashcards, eq(flashcards.id, reviewLogs.flashcardId))
      .where(filter)
      .orderBy(desc(reviewLogs.reviewedAt))
      .limit(limit)
      .offset(offset)
      .all();

    return rows.map((row) => ({
      id: row.id,
      flashcardId: row.flashcardId,
      deckId: row.deckId,
      deckName: row.deckName,
      front: row.front,
      quality: Number(row.quality),
      previousInterval: Number(row.previousInterval),
      newInterval: Number(row.newInterval),
      reviewedAt: Number(row.reviewedAt),
    }));
  }

  async function countAll(): Promise<number> {
    const row = await db.select({ value: sql<number>`count(*)` }).from(reviewLogs).get();
    return Number(row?.value ?? 0);
  }

  async function lastReviewedAt(): Promise<number | null> {
    const row = await db.select({ value: sql<number | null>`max(${reviewLogs.reviewedAt})` }).from(reviewLogs).get();
    return row?.value === null || row?.value === undefined ? null : Number(row.value);
  }

  return { submit, history, countAll, lastReviewedAt };
}
