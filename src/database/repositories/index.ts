import type { AppDatabase } from '../driver';
import { createBackupRepository, type BackupRepository } from './backup.repository';
import { createDeckRepository, type DeckRepository } from './decks.repository';
import { createFlashcardRepository, type FlashcardRepository } from './flashcards.repository';
import { createReviewRepository, type ReviewRepository } from './reviews.repository';
import { createSettingsRepository, type SettingsRepository } from './settings.repository';
import { createStatsRepository, type StatsRepository } from './stats.repository';

export interface Repositories {
  decks: DeckRepository;
  flashcards: FlashcardRepository;
  reviews: ReviewRepository;
  stats: StatsRepository;
  settings: SettingsRepository;
  backup: BackupRepository;
}

export function createRepositories(db: AppDatabase, clock: () => number = Date.now): Repositories {
  return {
    decks: createDeckRepository(db, clock),
    flashcards: createFlashcardRepository(db, clock),
    reviews: createReviewRepository(db, clock),
    stats: createStatsRepository(db, clock),
    settings: createSettingsRepository(db),
    backup: createBackupRepository(db, clock),
  };
}

export { RepositoryError } from './utils';
export type { BackupRepository, BackupPayload } from './backup.repository';
export type { DeckRepository } from './decks.repository';
export type { FlashcardRepository } from './flashcards.repository';
export type { ReviewRepository } from './reviews.repository';
export type { SettingsRepository } from './settings.repository';
export type { StatsRepository } from './stats.repository';
