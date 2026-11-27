import { createTestContext, seedDeck, type TestContext } from '../support/testDatabase';
import { decks } from '@/database/schema';
import { createId } from '@/utils/id';

let ctx: TestContext;

beforeEach(async () => {
  ctx = await createTestContext();
});

afterEach(async () => {
  await ctx.driver.close();
});

describe('review submission', () => {
  it('persists the SM-2 schedule and the review log', async () => {
    const { deckId, cardIds } = await seedDeck(ctx, 'Biologi', [{ front: 'Apa itu sel?', back: 'Unit kehidupan' }]);
    const cardId = cardIds[0]!;

    const result = await ctx.repositories.reviews.submit(cardId, 'good');

    expect(result.grade).toBe('good');
    expect(result.quality).toBe(4);
    expect(result.newIntervalDays).toBe(1);
    expect(result.previousIntervalDays).toBe(0);
    expect(result.nextReviewAt).toBe('2026-05-16');

    const card = await ctx.repositories.flashcards.get(cardId);
    expect(card?.scheduling).toMatchObject({
      repetitions: 1,
      intervalDays: 1,
      reviewCount: 1,
      correctCount: 1,
      nextReviewAt: '2026-05-16',
      lastReviewedAt: ctx.now(),
    });

    const deck = await ctx.repositories.decks.get(deckId);
    expect(deck?.dueCount).toBe(0);
    expect(deck?.lastStudiedAt).toBe(ctx.now());

    const logs = await ctx.repositories.reviews.history();
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({
      flashcardId: cardId,
      deckName: 'Biologi',
      front: 'Apa itu sel?',
      quality: 4,
      previousInterval: 0,
      newInterval: 1,
    });
  });

  it('ignores a duplicate submission caused by a double tap', async () => {
    const { cardIds } = await seedDeck(ctx, 'Kimia', [{ front: 'H2O', back: 'Air' }]);
    const cardId = cardIds[0]!;

    await ctx.repositories.reviews.submit(cardId, 'good', ctx.now());
    const second = await ctx.repositories.reviews.submit(cardId, 'good', ctx.now() + 500);

    expect(await ctx.repositories.reviews.countAll()).toBe(1);
    expect(second.newIntervalDays).toBe(1);
    const card = await ctx.repositories.flashcards.get(cardId);
    expect(card?.scheduling.reviewCount).toBe(1);
  });

  it('accepts a new review after the duplicate window', async () => {
    const { cardIds } = await seedDeck(ctx, 'Kimia', [{ front: 'H2O', back: 'Air' }]);
    const cardId = cardIds[0]!;

    await ctx.repositories.reviews.submit(cardId, 'good', ctx.now());
    const second = await ctx.repositories.reviews.submit(cardId, 'good', ctx.now() + 5000);

    expect(await ctx.repositories.reviews.countAll()).toBe(2);
    expect(second.newIntervalDays).toBe(6);
    const card = await ctx.repositories.flashcards.get(cardId);
    expect(card?.scheduling.repetitions).toBe(2);
    expect(card?.scheduling.correctCount).toBe(2);
  });

  it('resets the schedule when the user forgets a card', async () => {
    const { cardIds } = await seedDeck(ctx, 'Fisika', [{ front: 'Rumus', back: 'F = m a' }]);
    const cardId = cardIds[0]!;

    await ctx.repositories.reviews.submit(cardId, 'good');
    ctx.advanceDays(1);
    await ctx.repositories.reviews.submit(cardId, 'good');
    ctx.advanceDays(6);
    const failed = await ctx.repositories.reviews.submit(cardId, 'again');

    expect(failed.newIntervalDays).toBe(1);
    expect(failed.quality).toBe(0);

    const card = await ctx.repositories.flashcards.get(cardId);
    expect(card?.scheduling.repetitions).toBe(0);
    expect(card?.scheduling.intervalDays).toBe(1);
    expect(card?.scheduling.reviewCount).toBe(3);
    expect(card?.scheduling.correctCount).toBe(2);
  });

  it('rejects reviews for unknown cards', async () => {
    await expect(ctx.repositories.reviews.submit('card_missing', 'good')).rejects.toThrow(/not found/);
  });

  it('brings cards back when their review day arrives', async () => {
    const { deckId, cardIds } = await seedDeck(ctx, 'Sejarah', [
      { front: 'Proklamasi', back: '1945' },
      { front: 'Sumpah Pemuda', back: '1928' },
    ]);

    expect(await ctx.repositories.flashcards.listDue()).toHaveLength(2);
    await ctx.repositories.reviews.submit(cardIds[0]!, 'good');
    expect(await ctx.repositories.flashcards.listDue()).toHaveLength(1);
    expect(await ctx.repositories.flashcards.listDue({ deckId })).toHaveLength(1);

    ctx.advanceDays(1);
    expect(await ctx.repositories.flashcards.listDue()).toHaveLength(2);
    expect(await ctx.repositories.flashcards.dueCount()).toBe(2);
    expect(await ctx.repositories.flashcards.dueCount(deckId)).toBe(2);
  });
});

describe('statistics', () => {
  it('reports an empty state without hardcoded numbers', async () => {
    const overview = await ctx.repositories.stats.overview();
    expect(overview).toEqual({
      deckCount: 0,
      cardCount: 0,
      dueCount: 0,
      newCount: 0,
      reviewedToday: 0,
      correctToday: 0,
      totalReviews: 0,
      totalCorrect: 0,
      streak: 0,
      longestStreak: 0,
      activeDays: 0,
    });
  });

  it('aggregates cards and reviews', async () => {
    const { cardIds } = await seedDeck(ctx, 'Biologi', [
      { front: 'a', back: 'b' },
      { front: 'c', back: 'd' },
    ]);
    await ctx.repositories.decks.create({ name: 'Kosong' });

    await ctx.repositories.reviews.submit(cardIds[0]!, 'good');
    await ctx.repositories.reviews.submit(cardIds[1]!, 'easy');
    await ctx.repositories.reviews.submit(cardIds[1]!, 'again', ctx.now() + 4000);

    const overview = await ctx.repositories.stats.overview();
    expect(overview.deckCount).toBe(2);
    expect(overview.cardCount).toBe(2);
    expect(overview.dueCount).toBe(0);
    expect(overview.newCount).toBe(0);
    expect(overview.reviewedToday).toBe(3);
    expect(overview.correctToday).toBe(2);
    expect(overview.totalReviews).toBe(3);
    expect(overview.totalCorrect).toBe(2);
    expect(overview.streak).toBe(1);
    expect(overview.activeDays).toBe(1);
  });

  it('buckets daily activity by local calendar day', async () => {
    const { cardIds } = await seedDeck(ctx, 'Biologi', [{ front: 'a', back: 'b' }]);
    await ctx.repositories.reviews.submit(cardIds[0]!, 'good');
    ctx.advanceDays(1);
    await ctx.repositories.reviews.submit(cardIds[0]!, 'again');
    ctx.advanceDays(1);
    await ctx.repositories.reviews.submit(cardIds[0]!, 'good');

    const activity = await ctx.repositories.stats.dailyActivity(3, new Date(ctx.now()));
    expect(activity).toEqual([
      { date: '2026-05-15', total: 1, correct: 1 },
      { date: '2026-05-16', total: 1, correct: 0 },
      { date: '2026-05-17', total: 1, correct: 1 },
    ]);
  });

  it('tracks streak across consecutive days', async () => {
    const { cardIds } = await seedDeck(ctx, 'Biologi', [{ front: 'a', back: 'b' }]);
    await ctx.repositories.reviews.submit(cardIds[0]!, 'good');
    ctx.advanceDays(1);
    await ctx.repositories.reviews.submit(cardIds[0]!, 'good');
    ctx.advanceDays(1);
    await ctx.repositories.reviews.submit(cardIds[0]!, 'good');

    const overview = await ctx.repositories.stats.overview();
    expect(overview.streak).toBe(3);
    expect(overview.longestStreak).toBe(3);
    expect(overview.activeDays).toBe(3);

    ctx.advanceDays(5);
    const later = await ctx.repositories.stats.overview();
    expect(later.streak).toBe(0);
    expect(later.longestStreak).toBe(3);
  });

  it('computes per-deck progress including mastered cards', async () => {
    const { cardIds } = await seedDeck(ctx, 'Biologi', [
      { front: 'a', back: 'b' },
      { front: 'c', back: 'd' },
    ]);

    await ctx.repositories.reviews.submit(cardIds[0]!, 'good');
    ctx.advanceDays(1);
    await ctx.repositories.reviews.submit(cardIds[0]!, 'good');
    ctx.advanceDays(6);
    await ctx.repositories.reviews.submit(cardIds[0]!, 'good');
    ctx.advanceDays(15);
    await ctx.repositories.reviews.submit(cardIds[0]!, 'good');

    const progress = await ctx.repositories.stats.deckProgress();
    expect(progress).toHaveLength(1);
    expect(progress[0]).toMatchObject({
      deckName: 'Biologi',
      cardCount: 2,
      reviewedCount: 1,
      masteredCount: 1,
    });
    expect(progress[0]!.averageIntervalDays).toBeGreaterThan(0);
  });
});

describe('settings repository', () => {
  it('stores, reads and removes key/value settings', async () => {
    const { settings } = ctx.repositories;
    expect(await settings.get('theme.mode')).toBeNull();

    await settings.set('theme.mode', 'dark');
    expect(await settings.get('theme.mode')).toBe('dark');

    await settings.setMany({ 'review.dailyGoal': '30', 'notifications.enabled': 'true' });
    expect(await settings.getBoolean('notifications.enabled', false)).toBe(true);
    expect(await settings.getNumber('review.dailyGoal', 20)).toBe(30);

    await settings.set('theme.mode', 'light');
    expect(await settings.get('theme.mode')).toBe('light');
    expect(Object.keys(await settings.getAll()).sort()).toEqual([
      'notifications.enabled',
      'review.dailyGoal',
      'theme.mode',
    ]);

    await settings.remove('theme.mode');
    expect(await settings.get('theme.mode')).toBeNull();
    expect(await settings.getBoolean('missing', true)).toBe(true);
    expect(await settings.getNumber('missing', 7)).toBe(7);
  });
});

describe('transactions', () => {
  it('rolls back every write when the transaction throws', async () => {
    await expect(
      ctx.db.transaction(async (tx) => {
        await tx
          .insert(decks)
          .values({
            id: createId('deck'),
            name: 'Gagal',
            description: '',
            color: '#1F3A5F',
            createdAt: ctx.now(),
            updatedAt: ctx.now(),
          })
          .run();
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');

    expect(await ctx.repositories.decks.count()).toBe(0);
  });
});
