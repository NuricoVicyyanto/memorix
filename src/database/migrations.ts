import type { SqliteDriver } from './driver';

export interface Migration {
  version: number;
  name: string;
  statements: string[];
}

/**
 * Ordered, append-only list of schema migrations.
 *
 * The applied version is stored in SQLite's `user_version` pragma, so the
 * migration runner needs no extra bookkeeping table.
 */
export const migrations: Migration[] = [
  {
    version: 1,
    name: 'initial_schema',
    statements: [
      `CREATE TABLE IF NOT EXISTS \`decks\` (
        \`id\` text PRIMARY KEY NOT NULL,
        \`name\` text NOT NULL,
        \`description\` text DEFAULT '' NOT NULL,
        \`color\` text DEFAULT '#1F3A5F' NOT NULL,
        \`created_at\` integer NOT NULL,
        \`updated_at\` integer NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS \`idx_decks_name\` ON \`decks\` (\`name\`)`,
      `CREATE INDEX IF NOT EXISTS \`idx_decks_updated_at\` ON \`decks\` (\`updated_at\`)`,
      `CREATE TABLE IF NOT EXISTS \`flashcards\` (
        \`id\` text PRIMARY KEY NOT NULL,
        \`deck_id\` text NOT NULL,
        \`front\` text NOT NULL,
        \`back\` text NOT NULL,
        \`notes\` text DEFAULT '' NOT NULL,
        \`repetitions\` integer DEFAULT 0 NOT NULL,
        \`ease_factor\` real DEFAULT 2.5 NOT NULL,
        \`interval_days\` integer DEFAULT 0 NOT NULL,
        \`last_reviewed_at\` integer,
        \`next_review_at\` text,
        \`review_count\` integer DEFAULT 0 NOT NULL,
        \`correct_count\` integer DEFAULT 0 NOT NULL,
        \`created_at\` integer NOT NULL,
        \`updated_at\` integer NOT NULL,
        FOREIGN KEY (\`deck_id\`) REFERENCES \`decks\`(\`id\`) ON UPDATE no action ON DELETE cascade
      )`,
      `CREATE INDEX IF NOT EXISTS \`idx_flashcards_deck_id\` ON \`flashcards\` (\`deck_id\`)`,
      `CREATE INDEX IF NOT EXISTS \`idx_flashcards_next_review_at\` ON \`flashcards\` (\`next_review_at\`)`,
      `CREATE INDEX IF NOT EXISTS \`idx_flashcards_deck_due\` ON \`flashcards\` (\`deck_id\`,\`next_review_at\`)`,
      `CREATE TABLE IF NOT EXISTS \`review_logs\` (
        \`id\` text PRIMARY KEY NOT NULL,
        \`flashcard_id\` text NOT NULL,
        \`deck_id\` text NOT NULL,
        \`quality\` integer NOT NULL,
        \`previous_interval\` integer NOT NULL,
        \`new_interval\` integer NOT NULL,
        \`reviewed_at\` integer NOT NULL,
        FOREIGN KEY (\`flashcard_id\`) REFERENCES \`flashcards\`(\`id\`) ON UPDATE no action ON DELETE cascade,
        FOREIGN KEY (\`deck_id\`) REFERENCES \`decks\`(\`id\`) ON UPDATE no action ON DELETE cascade
      )`,
      `CREATE INDEX IF NOT EXISTS \`idx_review_logs_flashcard_id\` ON \`review_logs\` (\`flashcard_id\`)`,
      `CREATE INDEX IF NOT EXISTS \`idx_review_logs_reviewed_at\` ON \`review_logs\` (\`reviewed_at\`)`,
      `CREATE INDEX IF NOT EXISTS \`idx_review_logs_deck_id\` ON \`review_logs\` (\`deck_id\`)`,
      `CREATE TABLE IF NOT EXISTS \`tags\` (
        \`id\` text PRIMARY KEY NOT NULL,
        \`name\` text NOT NULL
      )`,
      `CREATE UNIQUE INDEX IF NOT EXISTS \`idx_tags_name_unique\` ON \`tags\` (\`name\`)`,
      `CREATE TABLE IF NOT EXISTS \`flashcard_tags\` (
        \`flashcard_id\` text NOT NULL,
        \`tag_id\` text NOT NULL,
        PRIMARY KEY(\`flashcard_id\`, \`tag_id\`),
        FOREIGN KEY (\`flashcard_id\`) REFERENCES \`flashcards\`(\`id\`) ON UPDATE no action ON DELETE cascade,
        FOREIGN KEY (\`tag_id\`) REFERENCES \`tags\`(\`id\`) ON UPDATE no action ON DELETE cascade
      )`,
      `CREATE INDEX IF NOT EXISTS \`idx_flashcard_tags_tag_id\` ON \`flashcard_tags\` (\`tag_id\`)`,
      `CREATE TABLE IF NOT EXISTS \`settings\` (
        \`key\` text PRIMARY KEY NOT NULL,
        \`value\` text NOT NULL
      )`,
    ],
  },
];

export const LATEST_SCHEMA_VERSION = migrations[migrations.length - 1]?.version ?? 0;

async function getUserVersion(driver: SqliteDriver): Promise<number> {
  const result = await driver.execute('PRAGMA user_version', [], 'get');
  const row = result.rows?.[0];
  if (typeof row === 'number') {
    return row;
  }
  if (Array.isArray(row)) {
    return Number(row[0] ?? 0);
  }
  if (row && typeof row === 'object') {
    return Number((row as { user_version?: number }).user_version ?? 0);
  }
  return 0;
}

/**
 * Applies every pending migration inside a single transaction. If any statement
 * fails, the whole migration is rolled back and the database version stays put.
 */
export async function runMigrations(driver: SqliteDriver): Promise<number> {
  const current = await getUserVersion(driver);
  const pending = migrations.filter((migration) => migration.version > current).sort((a, b) => a.version - b.version);

  if (pending.length === 0) {
    return current;
  }

  await driver.execute('BEGIN IMMEDIATE', [], 'run');
  try {
    for (const migration of pending) {
      for (const statement of migration.statements) {
        await driver.execute(statement, [], 'run');
      }
      await driver.execute(`PRAGMA user_version = ${migration.version}`, [], 'run');
    }
    await driver.execute('COMMIT', [], 'run');
  } catch (error) {
    await driver.execute('ROLLBACK', [], 'run');
    throw error;
  }

  return pending[pending.length - 1]?.version ?? current;
}
