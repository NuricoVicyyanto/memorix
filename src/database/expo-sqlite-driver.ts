import type { SQLiteDatabase } from 'expo-sqlite';
import type { SqlMethod, SqlResult, SqliteDriver } from './driver';

/**
 * `expo-sqlite` implementation of the driver contract.
 *
 * `executeForRawResultAsync` returns positional value arrays, which is exactly
 * what Drizzle's SQLite proxy expects.
 */
export function createExpoSqliteDriver(database: SQLiteDatabase): SqliteDriver {
  return {
    async execute(sql: string, params: readonly unknown[], method: SqlMethod): Promise<SqlResult> {
      const statement = await database.prepareAsync(sql);
      try {
        const bound = params as unknown[];
        const result = await statement.executeForRawResultAsync<Record<string, unknown>>(bound as never);

        if (method === 'get') {
          const row = (await result.getFirstAsync()) as unknown;
          return { rows: row ? (row as unknown[]) : undefined };
        }

        const rows = (await result.getAllAsync()) as unknown[];
        return { rows: method === 'run' ? [] : rows };
      } finally {
        await statement.finalizeAsync().catch(() => undefined);
      }
    },

    async close() {
      await database.closeAsync();
    },
  };
}
