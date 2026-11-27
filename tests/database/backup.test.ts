import { createTestContext, seedDeck, type TestContext } from '../support/testDatabase';
import { validateBackupPayload } from '@/services/backup-schema';
import type { FlashcardCsvRow } from '@/services/csv';

let ctx: TestContext;

beforeEach(async () => {
  ctx = await createTestContext();
});

afterEach(async () => {
  await ctx.driver.close();
});

describe('JSON backup export', () => {
  it('exports decks, cards, tags and scheduling state', async () => {
    const { deckId, cardIds } = await seedDeck(ctx, 'Biologi', [
      { front: 'Apa itu sel?', back: 'Unit kehidupan', tags: ['dasar', 'sel'] },
    ]);
    await ctx.repositories.reviews.submit(cardIds[0]!, 'good');

    const payload = await ctx.repositories.backup.exportData();

    expect(payload.app).toBe('memorix');
    expect(payload.schemaVersion).toBe(1);
    expect(payload.decks).toHaveLength(1);
    expect(payload.decks[0]).toMatchObject({ id: deckId, name: 'Biologi' });
    expect(payload.flashcards).toHaveLength(1);
    expect(payload.flashcards[0]).toMatchObject({
      deckId,
      deck: 'Biologi',
      front: 'Apa itu sel?',
      back: 'Unit kehidupan',
      tags: ['dasar', 'sel'],
    });
    expect(payload.flashcards[0]?.scheduling).toMatchObject({
      repetitions: 1,
      intervalDays: 1,
      reviewCount: 1,
      correctCount: 1,
    });

    const validation = validateBackupPayload(JSON.parse(JSON.stringify(payload)));
    expect(validation.success).toBe(true);
  });

  it('produces a payload that can be restored into an empty database', async () => {
    const source = await seedDeck(ctx, 'Fisika', [
      { front: 'F = m a', back: 'Hukum Newton II', tags: ['newton'] },
      { front: 'E = mc²', back: 'Relativitas', tags: ['einstein'] },
    ]);
    await ctx.repositories.reviews.submit(source.cardIds[0]!, 'good');
    const payload = await ctx.repositories.backup.exportData();

    const target = await createTestContext({ startAt: ctx.now() });
    try {
      const result = await target.repositories.backup.importData(payload);

      expect(result.decksCreated).toBe(1);
      expect(result.cardsCreated).toBe(2);
      expect(result.tagsCreated).toBe(2);
      expect(result.cardsSkipped).toBe(0);
      expect(result.invalidRows).toBe(0);

      const decks = await target.repositories.decks.list();
      expect(decks).toHaveLength(1);
      expect(decks[0]?.name).toBe('Fisika');
      expect(decks[0]?.cardCount).toBe(2);

      const cards = await target.repositories.flashcards.listByDeck(decks[0]!.id);
      const restored = cards.find((card) => card.front === 'F = m a');
      expect(restored?.tags).toEqual(['newton']);
      expect(restored?.scheduling.reviewCount).toBe(1);
      expect(restored?.scheduling.nextReviewAt).toBe(payload.flashcards[0]?.scheduling.nextReviewAt);
    } finally {
      await target.driver.close();
    }
  });

  it('does not duplicate cards when importing the same backup twice', async () => {
    await seedDeck(ctx, 'Biologi', [{ front: 'a', back: 'b', tags: ['x'] }]);
    const payload = await ctx.repositories.backup.exportData();

    const first = await ctx.repositories.backup.importData(payload);
    expect(first.cardsCreated).toBe(0);
    expect(first.cardsSkipped).toBe(1);
    expect(first.decksSkipped).toBe(1);

    const second = await ctx.repositories.backup.importData(payload);
    expect(second.cardsCreated).toBe(0);
    expect(second.cardsSkipped).toBe(1);

    expect(await ctx.repositories.flashcards.count()).toBe(1);
  });

  it('merges decks with the same name instead of creating duplicates', async () => {
    await seedDeck(ctx, 'Biologi', [{ front: 'a', back: 'b' }]);

    const result = await ctx.repositories.backup.importData({
      schemaVersion: 1,
      decks: [{ name: 'biologi', description: 'deskripsi baru', color: '#1F3A5F' }],
      flashcards: [{ deck: 'Biologi', front: 'c', back: 'd', notes: '', tags: [] }],
    });

    expect(result.decksCreated).toBe(0);
    expect(result.decksSkipped).toBe(1);
    expect(result.cardsCreated).toBe(1);
    expect(await ctx.repositories.decks.count()).toBe(1);
    expect(await ctx.repositories.flashcards.count()).toBe(2);
  });
});

describe('CSV import', () => {
  it('creates missing decks and validates rows', async () => {
    const rows: FlashcardCsvRow[] = [
      { deck: 'Kimia', front: 'H2O', back: 'Air', notes: '', tags: ['rumus'] },
      { deck: 'Kimia', front: 'CO2', back: 'Karbon dioksida', notes: 'gas', tags: [] },
      { deck: 'Biologi', front: 'Sel', back: 'Unit kehidupan', notes: '', tags: ['dasar'] },
    ];

    const result = await ctx.repositories.backup.importCsvRows(rows);

    expect(result.totalRows).toBe(3);
    expect(result.decksCreated).toBe(2);
    expect(result.cardsCreated).toBe(3);
    expect(result.tagsCreated).toBe(2);
    expect(result.invalidRows).toBe(0);

    const decks = await ctx.repositories.decks.list();
    expect(decks.map((deck) => deck.name).sort()).toEqual(['Biologi', 'Kimia']);
    expect(await ctx.repositories.flashcards.count()).toBe(3);
  });

  it('skips rows that duplicate existing cards', async () => {
    const rows: FlashcardCsvRow[] = [
      { deck: 'Kimia', front: 'H2O', back: 'Air', notes: '', tags: [] },
      { deck: 'Kimia', front: '  h2o  ', back: 'air', notes: 'beda catatan', tags: [] },
    ];

    const result = await ctx.repositories.backup.importCsvRows(rows);

    expect(result.cardsCreated).toBe(1);
    expect(result.cardsSkipped).toBe(1);
    expect(await ctx.repositories.flashcards.count()).toBe(1);
  });
});
