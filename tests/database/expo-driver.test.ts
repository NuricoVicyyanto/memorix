import Database from 'better-sqlite3';
import type { SQLiteDatabase } from 'expo-sqlite';
import { createDatabase } from '@/database/driver';
import { createExpoSqliteDriver } from '@/database/expo-sqlite-driver';
import { runMigrations } from '@/database/migrations';
import { createRepositories } from '@/database/repositories';

/**
 * Emulates the small slice of the `expo-sqlite` prepared-statement API used by
 * `createExpoSqliteDriver` (including positional raw rows). This keeps the
 * adapter's mapping logic under test without the native module.
 */
function createFakeExpoDatabase(raw: Database.Database): SQLiteDatabase {
  return {
    prepareAsync: async (sql: string) => {
      const statement = raw.prepare(sql);

      const run = (params: readonly unknown[]) => {
        statement.run(...(params as unknown[]));
        return { rows: [] as unknown[][] };
      };

      return {
        executeForRawResultAsync: async (params: readonly unknown[]) => {
          let columns: string[] = [];
          try {
            columns = statement.columns().map((column) => column.name);
          } catch {
            // Write statement: no result columns.
            const result = run(params);
            return {
              getFirstAsync: async () => null,
              getAllAsync: async () => result.rows,
            };
          }

          const rows = statement
            .all(...(params as unknown[]))
            .map((row) => columns.map((column) => (row as Record<string, unknown>)[column] ?? null));

          return {
            getFirstAsync: async () => rows[0] ?? null,
            getAllAsync: async () => rows,
          };
        },
        finalizeAsync: async () => undefined,
      };
    },
    closeAsync: async () => undefined,
  } as unknown as SQLiteDatabase;
}

describe('expo-sqlite driver adapter', () => {
  it('maps prepared statements to positional rows for Drizzle', async () => {
    const raw = new Database(':memory:');
    raw.pragma('foreign_keys = ON');

    const driver = createExpoSqliteDriver(createFakeExpoDatabase(raw));
    const repo = createRepositories(createDatabase(driver), () => new Date(2026, 4, 15, 9, 30).getTime());

    await runMigrations(driver);

    const deck = await repo.decks.create({ name: 'Biologi', description: 'Sel' });
    const card = await repo.flashcards.create(deck.id, {
      front: 'Apa itu sel?',
      back: 'Unit kehidupan',
      tags: ['dasar'],
    });

    expect(await repo.flashcards.get(card.id)).toMatchObject({ front: 'Apa itu sel?', tags: ['dasar'] });
    expect(await repo.flashcards.get('missing')).toBeNull();

    const result = await repo.reviews.submit(card.id, 'good');
    expect(result.newIntervalDays).toBe(1);
    expect(result.nextReviewAt).toBe('2026-05-16');

    const deckAfter = await repo.decks.get(deck.id);
    expect(deckAfter).toMatchObject({ cardCount: 1, dueCount: 0, studiedCount: 1 });

    const overview = await repo.stats.overview();
    expect(overview).toMatchObject({ deckCount: 1, cardCount: 1, reviewedToday: 1, correctToday: 1 });

    await driver.close();
    raw.close();
  });
});
