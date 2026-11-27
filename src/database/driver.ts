import { drizzle, type SqliteRemoteDatabase } from 'drizzle-orm/sqlite-proxy';
import { schema } from './schema';

export type SqlMethod = 'run' | 'all' | 'get' | 'values';

export interface SqlResult {
  /** Positional row values. `undefined` means the query returned no row (get). */
  rows: unknown[] | undefined;
}

/**
 * The only contract the database layer needs from a SQLite backend.
 *
 * The app implements it with `expo-sqlite`; the test suite implements it with
 * `better-sqlite3`. Both run the exact same Drizzle queries and SQL migrations,
 * which keeps the persistence tests meaningful without an emulator.
 */
export interface SqliteDriver {
  execute(sql: string, params: readonly unknown[], method: SqlMethod): Promise<SqlResult>;
  close(): Promise<void>;
}

export type AppDatabase = SqliteRemoteDatabase<typeof schema>;

/**
 * Creates the Drizzle client on top of a driver.
 *
 * Drizzle's SQLite proxy dialect expects positional rows. Every driver is
 * responsible for returning values in the column order of the prepared
 * statement (see `expo-sqlite-driver.ts`).
 */
export function createDatabase(driver: SqliteDriver): AppDatabase {
  // Drizzle's proxy callback is typed as always returning a row array, but it
  // treats a falsy `rows` value as "no row found". We deliberately pass
  // `undefined` for empty `get` results so single-row lookups can return null.
  const callback = async (sql: string, params: unknown[], method: SqlMethod) =>
    (await driver.execute(sql, params, method)) as unknown as { rows: never[] };

  return drizzle(callback, { schema });
}
