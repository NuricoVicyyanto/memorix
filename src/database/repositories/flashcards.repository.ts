import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import type { AppDatabase } from '../driver';
import { decks, flashcardTags, flashcards, tags } from '../schema';
import type { Flashcard, FlashcardInput, FlashcardWithDeck } from '@/types/domain';
import type { SchedulingState } from '@/algorithms/sm2';
import { createId } from '@/utils/id';
import { todayKey } from '@/utils/date';
import { RepositoryError } from './utils';
import { normalizeTagName, parseTagInput } from '@/utils/tags';

type CardRow = typeof flashcards.$inferSelect;

export function toScheduling(row: CardRow): SchedulingState {
  return {
    repetitions: Number(row.repetitions),
    easeFactor: Number(row.easeFactor),
    intervalDays: Number(row.intervalDays),
    reviewCount: Number(row.reviewCount),
    correctCount: Number(row.correctCount),
    lastReviewedAt: row.lastReviewedAt === null ? null : Number(row.lastReviewedAt),
    nextReviewAt: row.nextReviewAt ?? null,
  };
}

export function toFlashcard(row: CardRow, tagNames: string[]): Flashcard {
  return {
    id: row.id,
    deckId: row.deckId,
    front: row.front,
    back: row.back,
    notes: row.notes,
    tags: tagNames,
    createdAt: Number(row.createdAt),
    updatedAt: Number(row.updatedAt),
    scheduling: toScheduling(row),
  };
}

export interface FlashcardRepository {
  listByDeck(deckId: string, options?: { search?: string }): Promise<Flashcard[]>;
  get(id: string): Promise<Flashcard | null>;
  create(deckId: string, input: FlashcardInput): Promise<Flashcard>;
  update(id: string, input: FlashcardInput): Promise<Flashcard | null>;
  delete(id: string): Promise<boolean>;
  count(deckId?: string): Promise<number>;
  listDue(options?: { deckId?: string; limit?: number }): Promise<FlashcardWithDeck[]>;
  dueCount(deckId?: string): Promise<number>;
}

/**
 * Ensures the given tag names exist and replaces the card's tag links.
 * Must be called with a transaction executor when part of a larger write.
 */
export async function syncCardTags(
  exec: AppDatabase,
  cardId: string,
  names: string[],
): Promise<{ createdTagCount: number }> {
  const normalized = parseTagInput(names);

  await exec.delete(flashcardTags).where(eq(flashcardTags.flashcardId, cardId)).run();

  let createdTagCount = 0;

  for (const name of normalized) {
    const existing = await exec.select({ id: tags.id }).from(tags).where(eq(tags.name, name)).get();
    let tagId = existing?.id;

    if (!tagId) {
      const [inserted] = await exec
        .insert(tags)
        .values({ id: createId('tag'), name: normalizeTagName(name) })
        .onConflictDoNothing()
        .returning();
      tagId = inserted?.id;
      if (tagId) {
        createdTagCount += 1;
      } else {
        const fallback = await exec.select({ id: tags.id }).from(tags).where(eq(tags.name, name)).get();
        tagId = fallback?.id;
      }
    }

    if (!tagId) continue;

    await exec
      .insert(flashcardTags)
      .values({ flashcardId: cardId, tagId })
      .onConflictDoNothing()
      .run();
  }

  return { createdTagCount };
}

export async function tagNamesForCard(exec: AppDatabase, cardId: string): Promise<string[]> {
  const rows = await exec
    .select({ name: tags.name })
    .from(flashcardTags)
    .innerJoin(tags, eq(tags.id, flashcardTags.tagId))
    .where(eq(flashcardTags.flashcardId, cardId))
    .orderBy(asc(tags.name))
    .all();
  return rows.map((row) => row.name);
}

export function createFlashcardRepository(
  db: AppDatabase,
  clock: () => number = Date.now,
): FlashcardRepository {
  async function tagsByCardIds(ids: string[]): Promise<Map<string, string[]>> {
    const result = new Map<string, string[]>();
    if (ids.length === 0) return result;

    const rows = await db
      .select({ flashcardId: flashcardTags.flashcardId, name: tags.name })
      .from(flashcardTags)
      .innerJoin(tags, eq(tags.id, flashcardTags.tagId))
      .where(inArray(flashcardTags.flashcardId, ids))
      .orderBy(asc(tags.name))
      .all();

    for (const row of rows) {
      const list = result.get(row.flashcardId) ?? [];
      list.push(row.name);
      result.set(row.flashcardId, list);
    }
    return result;
  }

  async function listByDeck(deckId: string, options: { search?: string } = {}): Promise<Flashcard[]> {
    const term = options.search?.trim().toLowerCase() ?? '';
    const filter =
      term.length > 0
        ? and(
            eq(flashcards.deckId, deckId),
            sql`(instr(lower(${flashcards.front}), ${term}) > 0 or instr(lower(${flashcards.back}), ${term}) > 0 or instr(lower(${flashcards.notes}), ${term}) > 0)`,
          )
        : eq(flashcards.deckId, deckId);

    const rows = await db.select().from(flashcards).where(filter).orderBy(asc(flashcards.createdAt)).all();
    const tagMap = await tagsByCardIds(rows.map((row) => row.id));

    return rows.map((row) => toFlashcard(row, tagMap.get(row.id) ?? []));
  }

  async function get(id: string): Promise<Flashcard | null> {
    const row = await db.select().from(flashcards).where(eq(flashcards.id, id)).get();
    if (!row) return null;
    const tagMap = await tagsByCardIds([id]);
    return toFlashcard(row, tagMap.get(id) ?? []);
  }

  async function create(deckId: string, input: FlashcardInput): Promise<Flashcard> {
    return db.transaction(async (tx) => {
      const exec = tx as unknown as AppDatabase;
      const deck = await exec.select({ id: decks.id }).from(decks).where(eq(decks.id, deckId)).get();
      if (!deck) {
        throw new RepositoryError('Deck not found.', 'NOT_FOUND');
      }

      const front = input.front.trim();
      const back = input.back.trim();
      if (front.length === 0 || back.length === 0) {
        throw new RepositoryError('Front and back are required.', 'VALIDATION');
      }

      const timestamp = clock();
      const id = createId('card');
      await exec
        .insert(flashcards)
        .values({
          id,
          deckId,
          front: front.slice(0, 2000),
          back: back.slice(0, 4000),
          notes: (input.notes ?? '').trim().slice(0, 2000),
          repetitions: 0,
          easeFactor: 2.5,
          intervalDays: 0,
          lastReviewedAt: null,
          nextReviewAt: null,
          reviewCount: 0,
          correctCount: 0,
          createdAt: timestamp,
          updatedAt: timestamp,
        })
        .run();

      await syncCardTags(exec, id, parseTagInput(input.tags));
      await exec.update(decks).set({ updatedAt: timestamp }).where(eq(decks.id, deckId)).run();

      const row = await exec.select().from(flashcards).where(eq(flashcards.id, id)).get();
      if (!row) throw new RepositoryError('Could not save the card.', 'UNKNOWN');

      return toFlashcard(row, await tagNamesForCard(exec, id));
    });
  }

  async function update(id: string, input: FlashcardInput): Promise<Flashcard | null> {
    return db.transaction(async (tx) => {
      const exec = tx as unknown as AppDatabase;
      const existing = await exec.select().from(flashcards).where(eq(flashcards.id, id)).get();
      if (!existing) return null;

      const front = input.front.trim();
      const back = input.back.trim();
      if (front.length === 0 || back.length === 0) {
        throw new RepositoryError('Front and back are required.', 'VALIDATION');
      }

      const timestamp = clock();
      await exec
        .update(flashcards)
        .set({
          front: front.slice(0, 2000),
          back: back.slice(0, 4000),
          notes: (input.notes ?? '').trim().slice(0, 2000),
          updatedAt: timestamp,
        })
        .where(eq(flashcards.id, id))
        .run();

      await syncCardTags(exec, id, parseTagInput(input.tags));
      await exec.update(decks).set({ updatedAt: timestamp }).where(eq(decks.id, existing.deckId)).run();

      const row = await exec.select().from(flashcards).where(eq(flashcards.id, id)).get();
      if (!row) return null;

      return toFlashcard(row, await tagNamesForCard(exec, id));
    });
  }

  async function remove(id: string): Promise<boolean> {
    const existing = await db.select({ id: flashcards.id }).from(flashcards).where(eq(flashcards.id, id)).get();
    if (!existing) return false;
    await db.delete(flashcards).where(eq(flashcards.id, id)).run();
    return true;
  }

  async function count(deckId?: string): Promise<number> {
    const query = db.select({ value: sql<number>`count(*)` }).from(flashcards);
    const row = deckId ? await query.where(eq(flashcards.deckId, deckId)).get() : await query.get();
    return Number(row?.value ?? 0);
  }

  async function listDue(options: { deckId?: string; limit?: number } = {}): Promise<FlashcardWithDeck[]> {
    const today = todayKey(new Date(clock()));
    const dueFilter = sql`(${flashcards.nextReviewAt} is null or ${flashcards.nextReviewAt} <= ${today})`;
    const filter = options.deckId ? and(eq(flashcards.deckId, options.deckId), dueFilter) : dueFilter;

    const rows = await db
      .select({
        card: flashcards,
        deckName: decks.name,
        deckColor: decks.color,
      })
      .from(flashcards)
      .innerJoin(decks, eq(decks.id, flashcards.deckId))
      .where(filter)
      .orderBy(asc(flashcards.nextReviewAt), asc(flashcards.createdAt))
      .limit(options.limit ?? 500)
      .all();

    const tagMap = await tagsByCardIds(rows.map((row) => row.card.id));

    return rows.map((row) => ({
      ...toFlashcard(row.card, tagMap.get(row.card.id) ?? []),
      deckName: row.deckName,
      deckColor: row.deckColor,
    }));
  }

  async function dueCount(deckId?: string): Promise<number> {
    const today = todayKey(new Date(clock()));
    const dueFilter = sql`(${flashcards.nextReviewAt} is null or ${flashcards.nextReviewAt} <= ${today})`;
    const filter = deckId ? and(eq(flashcards.deckId, deckId), dueFilter) : dueFilter;
    const row = await db.select({ value: sql<number>`count(*)` }).from(flashcards).where(filter).get();
    return Number(row?.value ?? 0);
  }

  return { listByDeck, get, create, update, delete: remove, count, listDue, dueCount };
}
