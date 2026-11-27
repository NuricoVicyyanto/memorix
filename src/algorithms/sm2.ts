import { addDaysToKey, todayKey } from '@/utils/date';

export type Grade = 'again' | 'hard' | 'good' | 'easy';

export const GRADES: Grade[] = ['again', 'hard', 'good', 'easy'];

/** SM-2 quality scores for each self-evaluation button. */
export const GRADE_QUALITY: Record<Grade, number> = {
  again: 0,
  hard: 3,
  good: 4,
  easy: 5,
};

export const GRADE_LABEL: Record<Grade, string> = {
  again: 'Again',
  hard: 'Hard',
  good: 'Good',
  easy: 'Easy',
};

export const MIN_EASE_FACTOR = 1.3;
export const DEFAULT_EASE_FACTOR = 2.5;

/** The scheduling part of a flashcard, independent from the database layer. */
export interface SchedulingState {
  repetitions: number;
  easeFactor: number;
  intervalDays: number;
  reviewCount: number;
  correctCount: number;
  lastReviewedAt: number | null;
  nextReviewAt: string | null;
}

export interface SchedulingResult extends SchedulingState {
  quality: number;
  grade: Grade;
  previousIntervalDays: number;
  lastReviewedAt: number;
  nextReviewAt: string;
}

export const INITIAL_SCHEDULING_STATE: SchedulingState = {
  repetitions: 0,
  easeFactor: DEFAULT_EASE_FACTOR,
  intervalDays: 0,
  reviewCount: 0,
  correctCount: 0,
  lastReviewedAt: null,
  nextReviewAt: null,
};

/**
 * Classic SuperMemo SM-2 ease factor update.
 *
 * EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)), clamped to >= 1.3.
 */
export function calculateEaseFactor(easeFactor: number, quality: number): number {
  const delta = 5 - quality;
  const next = easeFactor + (0.1 - delta * (0.08 + delta * 0.02));
  return Math.max(MIN_EASE_FACTOR, Math.round(next * 1000) / 1000);
}

/**
 * Computes the next interval in days for a successful recall (quality >= 3).
 * - repetitions 0 -> 1 day
 * - repetitions 1 -> 6 days
 * - afterwards -> previous interval * new ease factor, rounded
 */
export function calculateInterval(repetitions: number, intervalDays: number, easeFactor: number): number {
  if (repetitions === 0) return 1;
  if (repetitions === 1) return 6;
  const previous = Math.max(1, intervalDays);
  return Math.max(1, Math.round(previous * easeFactor));
}

/**
 * Applies an evaluation to a card's scheduling state.
 *
 * Pure and deterministic: pass `now` explicitly to get reproducible results.
 */
export function applyReview(state: SchedulingState, grade: Grade, now: Date = new Date()): SchedulingResult {
  const quality = GRADE_QUALITY[grade];
  const previousIntervalDays = state.intervalDays;
  const easeFactor = calculateEaseFactor(state.easeFactor, quality);
  const isCorrect = quality >= 3;

  let repetitions: number;
  let intervalDays: number;

  if (!isCorrect) {
    // A failed recall restarts the repetition chain and comes back tomorrow.
    repetitions = 0;
    intervalDays = 1;
  } else {
    intervalDays = calculateInterval(state.repetitions, state.intervalDays, easeFactor);
    repetitions = state.repetitions + 1;
  }

  const reviewedAt = now.getTime();

  return {
    repetitions,
    easeFactor,
    intervalDays,
    reviewCount: state.reviewCount + 1,
    correctCount: state.correctCount + (isCorrect ? 1 : 0),
    lastReviewedAt: reviewedAt,
    nextReviewAt: addDaysToKey(todayKey(now), intervalDays),
    quality,
    grade,
    previousIntervalDays,
  };
}

/** Preview of the interval a grade would produce, without mutating anything. */
export function previewIntervalDays(state: SchedulingState, grade: Grade): number {
  return applyReview(state, grade).intervalDays;
}

/** A card is due when it has never been reviewed or its review day has arrived. */
export function isDue(nextReviewAt: string | null | undefined, today: string = todayKey()): boolean {
  if (!nextReviewAt) return true;
  return nextReviewAt <= today;
}

export function isNewCard(state: Pick<SchedulingState, 'reviewCount' | 'lastReviewedAt'>): boolean {
  return state.reviewCount === 0 && state.lastReviewedAt === null;
}

/** 0..1 mastery estimate used by the insights screen. */
export function masteryScore(state: Pick<SchedulingState, 'repetitions' | 'intervalDays' | 'reviewCount'>): number {
  if (state.reviewCount === 0) return 0;
  const intervalScore = Math.min(1, state.intervalDays / 21);
  const repetitionScore = Math.min(1, state.repetitions / 4);
  return Math.round((intervalScore * 0.7 + repetitionScore * 0.3) * 100) / 100;
}
