import { desc, eq, or, sql } from 'drizzle-orm';
import type { AppDatabase } from '../driver';
import { decks, flashcards } from '../schema';
import type { Deck, DeckInput, DeckWithStats } from '@/types/domain';
import { createId } from '@/utils/id';
import { todayKey } from '@/utils/date';
import { RepositoryError } from './utils';

interface DeckAggregateRow {
  id: string;
  name: string;
  description: string;
  color: string;
  createdAt: number;
  updatedAt: number;
  cardCount: number;
  dueCount: number;
  newCount: number;
  studiedCount: number;
  lastStudiedAt: number | null;
}

function mapDeck(row: DeckAggregateRow): DeckWithStats {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    color: row.color,
    createdAt: Number(row.createdAt),
    updatedAt: Number(row.updatedAt),
    cardCount: Number(row.cardCount ?? 0),
    dueCount: Number(row.dueCount ?? 0),
    newCount: Number(row.newCount ?? 0),
    studiedCount: Number(row.studiedCount ?? 0),
    lastStudiedAt: row.lastStudiedAt === null ? null : Number(row.lastStudiedAt),
  };
}

export interface DeckRepository {
  list(options?: { search?: string }): Promise<DeckWithStats[]>;
  get(id: string): Promise<DeckWithStats | null>;
  create(input: DeckInput): Promise<Deck>;
  update(id: string, input: DeckInput): Promise<Deck | null>;
  delete(id: string): Promise<boolean>;
  count(): Promise<number>;
  touch(id: string): Promise<void>;
}

export function createDeckRepository(db: AppDatabase, clock: () => number = Date.now): DeckRepository {
  const today = () => todayKey(new Date(clock()));

  const aggregateSelection = (todayValue: string) => ({
    id: decks.id,
    name: decks.name,
    description: decks.description,
    color: decks.color,
    createdAt: decks.createdAt,
    updatedAt: decks.updatedAt,
    cardCount: sql<number>`count(${flashcards.id})`,
    dueCount: sql<number>`coalesce(sum(case when ${flashcards.id} is not null and (${flashcards.nextReviewAt} is null or ${flashcards.nextReviewAt} <= ${todayValue}) then 1 else 0 end), 0)`,
    newCount: sql<number>`coalesce(sum(case when ${flashcards.id} is not null and ${flashcards.reviewCount} = 0 then 1 else 0 end), 0)`,
    studiedCount: sql<number>`coalesce(sum(case when ${flashcards.id} is not null and ${flashcards.reviewCount} > 0 then 1 else 0 end), 0)`,
    lastStudiedAt: sql<number | null>`max(${flashcards.lastReviewedAt})`,
  });

  async function list(options: { search?: string } = {}): Promise<DeckWithStats[]> {
    const todayValue = today();
    const term = options.search?.trim().toLowerCase() ?? '';
    const searchCondition =
      term.length > 0
        ? or(
            sql`instr(lower(${decks.name}), ${term}) > 0`,
            sql`instr(lower(${decks.description}), ${term}) > 0`,
          )
        : undefined;

    const rows = await db
      .select(aggregateSelection(todayValue))
      .from(decks)
      .leftJoin(flashcards, eq(flashcards.deckId, decks.id))
      .where(searchCondition)
      .groupBy(decks.id)
      .orderBy(desc(decks.updatedAt))
      .all();

    return rows.map((row) => mapDeck(row as DeckAggregateRow));
  }

  async function get(id: string): Promise<DeckWithStats | null> {
    const row = await db
      .select(aggregateSelection(today()))
      .from(decks)
      .leftJoin(flashcards, eq(flashcards.deckId, decks.id))
      .where(eq(decks.id, id))
      .groupBy(decks.id)
      .get();

    return row ? mapDeck(row as DeckAggregateRow) : null;
  }

  async function create(input: DeckInput): Promise<Deck> {
    const name = input.name.trim();
    if (name.length === 0) {
      throw new RepositoryError('Deck name is required.', 'VALIDATION');
    }

    const timestamp = clock();
    const [row] = await db
      .insert(decks)
      .values({
        id: createId('deck'),
        name: name.slice(0, 80),
        description: (input.description ?? '').trim().slice(0, 500),
        color: input.color ?? '#1F3A5F',
        createdAt: timestamp,
        updatedAt: timestamp,
      })
      .returning();

    if (!row) {
      throw new RepositoryError('Could not create the deck.', 'UNKNOWN');
    }

    return {
      id: row.id,
      name: row.name,
      description: row.description,
      color: row.color,
      createdAt: Number(row.createdAt),
      updatedAt: Number(row.updatedAt),
    };
  }

  async function update(id: string, input: DeckInput): Promise<Deck | null> {
    const name = input.name.trim();
    if (name.length === 0) {
      throw new RepositoryError('Deck name is required.', 'VALIDATION');
    }

    const existing = await db.select({ id: decks.id }).from(decks).where(eq(decks.id, id)).get();
    if (!existing) return null;

    const [row] = await db
      .update(decks)
      .set({
        name: name.slice(0, 80),
        description: (input.description ?? '').trim().slice(0, 500),
        color: input.color ?? '#1F3A5F',
        updatedAt: clock(),
      })
      .where(eq(decks.id, id))
      .returning();

    if (!row) return null;

    return {
      id: row.id,
      name: row.name,
      description: row.description,
      color: row.color,
      createdAt: Number(row.createdAt),
      updatedAt: Number(row.updatedAt),
    };
  }

  async function remove(id: string): Promise<boolean> {
    const existing = await db.select({ id: decks.id }).from(decks).where(eq(decks.id, id)).get();
    if (!existing) return false;
    // Cards, tags links and review logs are removed by ON DELETE CASCADE.
    await db.delete(decks).where(eq(decks.id, id)).run();
    return true;
  }

  async function count(): Promise<number> {
    const row = await db.select({ value: sql<number>`count(*)` }).from(decks).get();
    return Number(row?.value ?? 0);
  }

  async function touch(id: string): Promise<void> {
    await db.update(decks).set({ updatedAt: clock() }).where(eq(decks.id, id)).run();
  }

  return { list, get, create, update, delete: remove, count, touch };
}
