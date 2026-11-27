import Database from 'better-sqlite3';
import { createDatabase, type AppDatabase, type SqlMethod, type SqliteDriver } from '@/database/driver';
import { runMigrations } from '@/database/migrations';
import { createRepositories, type Repositories } from '@/database/repositories';

export interface TestContext {
  driver: SqliteDriver;
  db: AppDatabase;
  repositories: Repositories;
  raw: Database.Database;
  now: () => number;
  setNow: (ms: number) => void;
  advanceDays: (days: number) => void;
}

/**
 * `better-sqlite3` implementation of the driver contract.
 *
 * This runs the real SQL and the real Drizzle queries: only the native SQLite
 * binding differs from the app, which makes the repository tests meaningful
 * without an Android emulator.
 */
export function createBetterSqliteDriver(raw: Database.Database): SqliteDriver {
  return {
    async execute(sql: string, params: readonly unknown[], method: SqlMethod) {
      const statement = raw.prepare(sql);
      const bind = params as unknown[];

      const toRow = (row: unknown): unknown[] => {
        if (row === undefined || row === null) return [];
        const columns = statement.columns().map((column) => column.name);
        return columns.map((column) => (row as Record<string, unknown>)[column] ?? null);
      };

      if (method === 'get') {
        const row = statement.get(...bind);
        return { rows: row === undefined ? undefined : toRow(row) };
      }

      if (method === 'run') {
        statement.run(...bind);
        return { rows: [] };
      }

      return { rows: statement.all(...bind).map(toRow) };
    },

    async close() {
      raw.close();
    },
  };
}

export async function createTestContext(options: { startAt?: number } = {}): Promise<TestContext> {
  const raw = new Database(':memory:');
  raw.pragma('foreign_keys = ON');

  const driver = createBetterSqliteDriver(raw);
  await runMigrations(driver);

  const db = createDatabase(driver);

  let current = options.startAt ?? new Date(2026, 4, 15, 9, 30, 0).getTime();
  const clock = () => current;

  const repositories = createRepositories(db, clock);

  return {
    driver,
    db,
    repositories,
    raw,
    now: clock,
    setNow: (ms: number) => {
      current = ms;
    },
    advanceDays: (days: number) => {
      current += days * 24 * 60 * 60 * 1000;
    },
  };
}

/** Small helper for tests that need a deck + cards quickly. */
export async function seedDeck(
  context: TestContext,
  name = 'Biologi',
  cards: { front: string; back: string; tags?: string[] }[] = [],
): Promise<{ deckId: string; cardIds: string[] }> {
  const deck = await context.repositories.decks.create({ name, description: 'Materi uji', color: '#1F3A5F' });
  const cardIds: string[] = [];
  for (const card of cards) {
    const created = await context.repositories.flashcards.create(deck.id, {
      front: card.front,
      back: card.back,
      tags: card.tags ?? [],
    });
    cardIds.push(created.id);
  }
  return { deckId: deck.id, cardIds };
}
