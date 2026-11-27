import * as SQLite from 'expo-sqlite';
import { createDatabase, type AppDatabase, type SqliteDriver } from './driver';
import { createExpoSqliteDriver } from './expo-sqlite-driver';
import { runMigrations } from './migrations';
import { createRepositories, type Repositories } from './repositories';

export const DATABASE_NAME = 'memorix.db';

interface DatabaseState {
  sqlite: SQLite.SQLiteDatabase;
  driver: SqliteDriver;
  db: AppDatabase;
  repositories: Repositories;
}

let state: DatabaseState | null = null;
let opening: Promise<DatabaseState> | null = null;

export class DatabaseError extends Error {
  constructor(message: string, readonly cause?: unknown) {
    super(message);
    this.name = 'DatabaseError';
  }
}

async function open(): Promise<DatabaseState> {
  let sqlite: SQLite.SQLiteDatabase | null = null;

  try {
    sqlite = await SQLite.openDatabaseAsync(DATABASE_NAME);

    // Foreign keys must be enabled per connection; WAL keeps writes fast and
    // consistent while the app is in the foreground.
    await sqlite.execAsync(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;
      PRAGMA busy_timeout = 5000;
    `);

    const driver = createExpoSqliteDriver(sqlite);
    await runMigrations(driver);

    const db = createDatabase(driver);
    const repositories = createRepositories(db);

    return { sqlite, driver, db, repositories };
  } catch (error) {
    if (sqlite) {
      await sqlite.closeAsync().catch(() => undefined);
    }
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new DatabaseError(`Could not prepare the local database: ${message}`, error);
  }
}

/** Opens (once) the local database and runs pending migrations. */
export async function initDatabase(): Promise<Repositories> {
  if (state) return state.repositories;

  if (!opening) {
    opening = open()
      .then((opened) => {
        state = opened;
        return opened;
      })
      .catch((error) => {
        opening = null;
        throw error;
      });
  }

  const opened = await opening;
  return opened.repositories;
}

export function getRepositories(): Repositories {
  if (!state) {
    throw new DatabaseError('Database is not ready. Call initDatabase() first.');
  }
  return state.repositories;
}

export function getDatabase(): AppDatabase {
  if (!state) {
    throw new DatabaseError('Database is not ready. Call initDatabase() first.');
  }
  return state.db;
}

export function isDatabaseReady(): boolean {
  return state !== null;
}

export async function closeDatabase(): Promise<void> {
  if (!state) return;
  const current = state;
  state = null;
  opening = null;
  await current.driver.close().catch(() => undefined);
}
