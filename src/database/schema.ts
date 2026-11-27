import { index, integer, primaryKey, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/**
 * Memorix database schema.
 *
 * The schema is the single source of truth for TypeScript types and is used by
 * Drizzle's query builder. SQL migrations live in `src/database/migrations.ts`.
 *
 * Date conventions (documented in README):
 * - `created_at`, `updated_at`, `last_reviewed_at`, `reviewed_at` are Unix epoch
 *   milliseconds (UTC instants).
 * - `next_review_at` is a local calendar day in `YYYY-MM-DD` format. SM-2 works
 *   with day granularity, and comparing calendar days avoids timezone drift.
 */

export const decks = sqliteTable(
  'decks',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    color: text('color').notNull().default('#1F3A5F'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (table) => [index('idx_decks_name').on(table.name), index('idx_decks_updated_at').on(table.updatedAt)],
);

export const flashcards = sqliteTable(
  'flashcards',
  {
    id: text('id').primaryKey(),
    deckId: text('deck_id')
      .notNull()
      .references(() => decks.id, { onDelete: 'cascade' }),
    front: text('front').notNull(),
    back: text('back').notNull(),
    notes: text('notes').notNull().default(''),
    repetitions: integer('repetitions').notNull().default(0),
    easeFactor: real('ease_factor').notNull().default(2.5),
    intervalDays: integer('interval_days').notNull().default(0),
    lastReviewedAt: integer('last_reviewed_at'),
    nextReviewAt: text('next_review_at'),
    reviewCount: integer('review_count').notNull().default(0),
    correctCount: integer('correct_count').notNull().default(0),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (table) => [
    index('idx_flashcards_deck_id').on(table.deckId),
    index('idx_flashcards_next_review_at').on(table.nextReviewAt),
    index('idx_flashcards_deck_due').on(table.deckId, table.nextReviewAt),
  ],
);

export const reviewLogs = sqliteTable(
  'review_logs',
  {
    id: text('id').primaryKey(),
    flashcardId: text('flashcard_id')
      .notNull()
      .references(() => flashcards.id, { onDelete: 'cascade' }),
    deckId: text('deck_id')
      .notNull()
      .references(() => decks.id, { onDelete: 'cascade' }),
    quality: integer('quality').notNull(),
    previousInterval: integer('previous_interval').notNull(),
    newInterval: integer('new_interval').notNull(),
    reviewedAt: integer('reviewed_at').notNull(),
  },
  (table) => [
    index('idx_review_logs_flashcard_id').on(table.flashcardId),
    index('idx_review_logs_reviewed_at').on(table.reviewedAt),
    index('idx_review_logs_deck_id').on(table.deckId),
  ],
);

export const tags = sqliteTable('tags', {
  id: text('id').primaryKey(),
  name: text('name').notNull().unique(),
});

export const flashcardTags = sqliteTable(
  'flashcard_tags',
  {
    flashcardId: text('flashcard_id')
      .notNull()
      .references(() => flashcards.id, { onDelete: 'cascade' }),
    tagId: text('tag_id')
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' }),
  },
  (table) => [
    primaryKey({ columns: [table.flashcardId, table.tagId] }),
    index('idx_flashcard_tags_tag_id').on(table.tagId),
  ],
);

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

export const schema = {
  decks,
  flashcards,
  reviewLogs,
  tags,
  flashcardTags,
  settings,
};

export type DeckRow = typeof decks.$inferSelect;
export type NewDeckRow = typeof decks.$inferInsert;
export type FlashcardRow = typeof flashcards.$inferSelect;
export type NewFlashcardRow = typeof flashcards.$inferInsert;
export type ReviewLogRow = typeof reviewLogs.$inferSelect;
export type NewReviewLogRow = typeof reviewLogs.$inferInsert;
export type TagRow = typeof tags.$inferSelect;
