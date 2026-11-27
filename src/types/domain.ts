import type { Grade, SchedulingState } from '@/algorithms/sm2';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface Deck {
  id: string;
  name: string;
  description: string;
  color: string;
  createdAt: number;
  updatedAt: number;
}

export interface DeckWithStats extends Deck {
  cardCount: number;
  dueCount: number;
  newCount: number;
  studiedCount: number;
  lastStudiedAt: number | null;
}

export interface Flashcard {
  id: string;
  deckId: string;
  front: string;
  back: string;
  notes: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
  scheduling: SchedulingState;
}

export interface FlashcardWithDeck extends Flashcard {
  deckName: string;
  deckColor: string;
}

export interface DeckInput {
  name: string;
  description?: string;
  color?: string;
}

export interface FlashcardInput {
  front: string;
  back: string;
  notes?: string;
  tags?: string[];
}

export interface ReviewLogEntry {
  id: string;
  flashcardId: string;
  deckId: string;
  deckName: string;
  front: string;
  quality: number;
  previousInterval: number;
  newInterval: number;
  reviewedAt: number;
}

export interface SubmitReviewResult {
  card: Flashcard;
  grade: Grade;
  previousIntervalDays: number;
  newIntervalDays: number;
  nextReviewAt: string;
  reviewedAt: number;
  quality: number;
}

export interface DailyActivity {
  date: string;
  total: number;
  correct: number;
}

export interface DeckProgress {
  deckId: string;
  deckName: string;
  color: string;
  cardCount: number;
  dueCount: number;
  masteredCount: number;
  reviewedCount: number;
  averageIntervalDays: number;
}

export interface OverviewStats {
  deckCount: number;
  cardCount: number;
  dueCount: number;
  newCount: number;
  reviewedToday: number;
  correctToday: number;
  totalReviews: number;
  totalCorrect: number;
  streak: number;
  longestStreak: number;
  activeDays: number;
}

export interface SessionSummary {
  deckId: string | null;
  deckName: string;
  cardsReviewed: number;
  remembered: number;
  needsPractice: number;
  durationSeconds: number;
  startedAt: number;
  finishedAt: number;
  nextReviewDate: string | null;
  grades: Record<Grade, number>;
}

export interface ImportResult {
  decksCreated: number;
  decksSkipped: number;
  cardsCreated: number;
  cardsSkipped: number;
  tagsCreated: number;
  invalidRows: number;
  totalRows: number;
}

export interface NotificationSettings {
  enabled: boolean;
  hour: number;
  minute: number;
  notificationId: string | null;
}
