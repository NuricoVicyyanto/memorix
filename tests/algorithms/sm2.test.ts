import {
  DEFAULT_EASE_FACTOR,
  INITIAL_SCHEDULING_STATE,
  MIN_EASE_FACTOR,
  applyReview,
  calculateEaseFactor,
  calculateInterval,
  isDue,
  isNewCard,
  masteryScore,
  previewIntervalDays,
  type SchedulingState,
} from '@/algorithms/sm2';

const NOW = new Date(2026, 4, 15, 9, 30, 0); // 15 Mei 2026, 09:30 waktu lokal

function state(overrides: Partial<SchedulingState> = {}): SchedulingState {
  return { ...INITIAL_SCHEDULING_STATE, ...overrides };
}

describe('SM-2 ease factor', () => {
  it('keeps the ease factor for a "good" answer (q=4)', () => {
    expect(calculateEaseFactor(2.5, 4)).toBeCloseTo(2.5, 3);
  });

  it('increases the ease factor for an "easy" answer (q=5)', () => {
    expect(calculateEaseFactor(2.5, 5)).toBeCloseTo(2.6, 3);
  });

  it('decreases the ease factor for a "hard" answer (q=3)', () => {
    expect(calculateEaseFactor(2.5, 3)).toBeCloseTo(2.36, 3);
  });

  it('decreases the ease factor sharply for a failed recall (q=0)', () => {
    expect(calculateEaseFactor(2.5, 0)).toBeCloseTo(1.7, 3);
  });

  it('never drops below 1.3', () => {
    expect(calculateEaseFactor(1.3, 0)).toBe(1.3);
    expect(calculateEaseFactor(1.4, 0)).toBe(MIN_EASE_FACTOR);
  });
});

describe('SM-2 intervals', () => {
  it('uses 1 day for the first successful repetition', () => {
    expect(calculateInterval(0, 0, 2.5)).toBe(1);
  });

  it('uses 6 days for the second successful repetition', () => {
    expect(calculateInterval(1, 1, 2.5)).toBe(6);
  });

  it('multiplies the previous interval by the ease factor afterwards', () => {
    expect(calculateInterval(2, 6, 2.5)).toBe(15);
    expect(calculateInterval(3, 15, 2.5)).toBe(38);
  });

  it('never returns less than one day', () => {
    expect(calculateInterval(5, 0, 1.3)).toBe(1);
  });
});

describe('applyReview - initial scheduling', () => {
  it('starts with repetitions 0, ease 2.5 and interval 0', () => {
    expect(INITIAL_SCHEDULING_STATE).toMatchObject({
      repetitions: 0,
      easeFactor: DEFAULT_EASE_FACTOR,
      intervalDays: 0,
      reviewCount: 0,
      correctCount: 0,
      lastReviewedAt: null,
      nextReviewAt: null,
    });
    expect(isNewCard(INITIAL_SCHEDULING_STATE)).toBe(true);
  });

  it('schedules a first "good" answer for tomorrow', () => {
    const result = applyReview(state(), 'good', NOW);

    expect(result.repetitions).toBe(1);
    expect(result.intervalDays).toBe(1);
    expect(result.previousIntervalDays).toBe(0);
    expect(result.easeFactor).toBeCloseTo(2.5, 3);
    expect(result.nextReviewAt).toBe('2026-05-16');
    expect(result.lastReviewedAt).toBe(NOW.getTime());
    expect(result.reviewCount).toBe(1);
    expect(result.correctCount).toBe(1);
    expect(result.quality).toBe(4);
    expect(result.grade).toBe('good');
  });
});

describe('applyReview - every evaluation outcome', () => {
  it('Again resets the repetition chain and schedules tomorrow', () => {
    const learned = state({ repetitions: 3, intervalDays: 20, easeFactor: 2.5, reviewCount: 3, correctCount: 3 });
    const result = applyReview(learned, 'again', NOW);

    expect(result.quality).toBe(0);
    expect(result.repetitions).toBe(0);
    expect(result.intervalDays).toBe(1);
    expect(result.nextReviewAt).toBe('2026-05-16');
    expect(result.easeFactor).toBeCloseTo(1.7, 3);
    expect(result.correctCount).toBe(3);
    expect(result.reviewCount).toBe(4);
  });

  it('Hard keeps the card in the successful chain but lowers ease', () => {
    const learned = state({ repetitions: 2, intervalDays: 6, easeFactor: 2.5, reviewCount: 2, correctCount: 2 });
    const result = applyReview(learned, 'hard', NOW);

    expect(result.quality).toBe(3);
    expect(result.repetitions).toBe(3);
    expect(result.intervalDays).toBe(14); // round(6 * 2.36)
    expect(result.easeFactor).toBeCloseTo(2.36, 3);
    expect(result.correctCount).toBe(3);
  });

  it('Good advances to the 6-day interval on the second success', () => {
    const first = applyReview(state(), 'good', NOW);
    const second = applyReview(first, 'good', new Date(2026, 4, 16, 8, 0, 0));

    expect(second.repetitions).toBe(2);
    expect(second.intervalDays).toBe(6);
    expect(second.nextReviewAt).toBe('2026-05-22');
    expect(second.easeFactor).toBeCloseTo(2.5, 3);
    expect(second.correctCount).toBe(2);
  });

  it('Easy grows the interval faster than Good', () => {
    const learned = state({ repetitions: 2, intervalDays: 6, easeFactor: 2.5, reviewCount: 2, correctCount: 2 });
    const easy = applyReview(learned, 'easy', NOW);
    const good = applyReview(learned, 'good', NOW);

    expect(easy.intervalDays).toBe(16); // round(6 * 2.6)
    expect(good.intervalDays).toBe(15);
    expect(easy.intervalDays).toBeGreaterThan(good.intervalDays);
    expect(easy.easeFactor).toBeCloseTo(2.6, 3);
  });

  it('does not count a failed recall as a correct review', () => {
    const first = applyReview(state(), 'again', NOW);
    expect(first.correctCount).toBe(0);
    expect(first.reviewCount).toBe(1);
  });
});

describe('applyReview - calendar dates', () => {
  it('rolls over to the next month and year', () => {
    const result = applyReview(state(), 'good', new Date(2026, 11, 31, 23, 50, 0));
    expect(result.nextReviewAt).toBe('2027-01-01');
  });

  it('handles leap years', () => {
    const result = applyReview(state(), 'good', new Date(2028, 1, 28, 10, 0, 0));
    expect(result.nextReviewAt).toBe('2028-02-29');
  });

  it('handles month ends with 30 days', () => {
    const result = applyReview(state(), 'good', new Date(2026, 3, 30, 10, 0, 0));
    expect(result.nextReviewAt).toBe('2026-05-01');
  });
});

describe('due helpers', () => {
  it('treats new cards as due', () => {
    expect(isDue(null)).toBe(true);
    expect(isDue(undefined)).toBe(true);
  });

  it('compares calendar days', () => {
    expect(isDue('2026-05-15', '2026-05-15')).toBe(true);
    expect(isDue('2026-05-14', '2026-05-15')).toBe(true);
    expect(isDue('2026-05-16', '2026-05-15')).toBe(false);
  });
});

describe('previewIntervalDays', () => {
  it('matches the interval produced by applyReview without mutating state', () => {
    const learned = state({ repetitions: 1, intervalDays: 1, easeFactor: 2.5 });
    const snapshot = { ...learned };

    expect(previewIntervalDays(learned, 'good')).toBe(6);
    expect(learned).toEqual(snapshot);
  });
});

describe('masteryScore', () => {
  it('is zero for new cards and grows with interval and repetitions', () => {
    expect(masteryScore({ repetitions: 0, intervalDays: 0, reviewCount: 0 })).toBe(0);
    expect(masteryScore({ repetitions: 2, intervalDays: 6, reviewCount: 2 })).toBeGreaterThan(0.2);
    expect(masteryScore({ repetitions: 4, intervalDays: 21, reviewCount: 4 })).toBe(1);
  });
});
