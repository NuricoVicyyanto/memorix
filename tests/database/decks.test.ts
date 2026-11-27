import { createTestContext, seedDeck, type TestContext } from '../support/testDatabase';

let ctx: TestContext;

beforeEach(async () => {
  ctx = await createTestContext();
});

afterEach(async () => {
  await ctx.driver.close();
});

describe('database bootstrap', () => {
  it('applies all migrations and records the schema version', async () => {
    const result = await ctx.driver.execute('PRAGMA user_version', [], 'get');
    expect(result.rows?.[0]).toBe(1);

    const tables = await ctx.driver.execute(
      `select name from sqlite_master where type = 'table' order by name`,
      [],
      'all',
    );
    const names = tables.rows?.map((row) => (row as unknown[])[0]);
    expect(names).toEqual(
      expect.arrayContaining(['decks', 'flashcards', 'flashcard_tags', 'review_logs', 'settings', 'tags']),
    );
  });

  it('enforces foreign keys', async () => {
    await expect(
      ctx.driver.execute(
        `insert into flashcards (id, deck_id, front, back, notes, repetitions, ease_factor, interval_days,
          review_count, correct_count, created_at, updated_at) values ('c1','missing','a','b','',0,2.5,0,0,0,1,1)`,
        [],
        'run',
      ),
    ).rejects.toThrow(/FOREIGN KEY/i);
  });

  it('creates, reads, updates and deletes decks', async () => {
    const created = await ctx.repositories.decks.create({
      name: 'Biologi Sel',
      description: 'Materi UTS',
      color: '#3E7C5A',
    });

    expect(created.name).toBe('Biologi Sel');
    expect(created.color).toBe('#3E7C5A');

    const list = await ctx.repositories.decks.list();
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ name: 'Biologi Sel', cardCount: 0, dueCount: 0, newCount: 0 });

    const updated = await ctx.repositories.decks.update(created.id, { name: 'Biologi Molekuler' });
    expect(updated?.name).toBe('Biologi Molekuler');

    expect(await ctx.repositories.decks.count()).toBe(1);
    expect(await ctx.repositories.decks.delete(created.id)).toBe(true);
    expect(await ctx.repositories.decks.delete(created.id)).toBe(false);
    expect(await ctx.repositories.decks.count()).toBe(0);
  });

  it('rejects empty deck names', async () => {
    await expect(ctx.repositories.decks.create({ name: '   ' })).rejects.toThrow(/Deck name/);
  });

  it('computes deck counters from real cards', async () => {
    const { deckId, cardIds } = await seedDeck(ctx, 'Fisika', [
      { front: 'Hukum Newton I', back: 'Benda diam tetap diam' },
      { front: 'Hukum Newton II', back: 'F = m a' },
    ]);
    expect(cardIds).toHaveLength(2);

    const deck = await ctx.repositories.decks.get(deckId);
    expect(deck).toMatchObject({ cardCount: 2, dueCount: 2, newCount: 2, studiedCount: 0 });
  });

  it('searches decks by name and description', async () => {
    await ctx.repositories.decks.create({ name: 'Biologi', description: 'Sel dan jaringan' });
    await ctx.repositories.decks.create({ name: 'Sejarah', description: 'Revolusi industri' });

    const byName = await ctx.repositories.decks.list({ search: 'biolog' });
    expect(byName).toHaveLength(1);
    expect(byName[0]?.name).toBe('Biologi');

    const byDescription = await ctx.repositories.decks.list({ search: 'revolusi' });
    expect(byDescription).toHaveLength(1);
    expect(byDescription[0]?.name).toBe('Sejarah');

    const none = await ctx.repositories.decks.list({ search: 'kimia' });
    expect(none).toHaveLength(0);
  });
});

describe('flashcard repository', () => {
  it('creates cards with normalized, deduplicated tags', async () => {
    const { deckId } = await seedDeck(ctx);
    const card = await ctx.repositories.flashcards.create(deckId, {
      front: '  Apa itu sel?  ',
      back: '  Unit terkecil kehidupan  ',
      notes: 'Catatan',
      tags: ['Sel', 'sel', ' SEL ', 'jaringan'],
    });

    expect(card.front).toBe('Apa itu sel?');
    expect(card.back).toBe('Unit terkecil kehidupan');
    expect(card.tags).toEqual(['jaringan', 'sel']);
    expect(card.scheduling).toMatchObject({
      repetitions: 0,
      easeFactor: 2.5,
      intervalDays: 0,
      reviewCount: 0,
      correctCount: 0,
      nextReviewAt: null,
    });

    const tags = await ctx.driver.execute('select name from tags order by name', [], 'all');
    expect((tags.rows ?? []).map((row) => (row as unknown[])[0])).toEqual(['jaringan', 'sel']);
  });

  it('validates required card sides', async () => {
    const { deckId } = await seedDeck(ctx);
    await expect(ctx.repositories.flashcards.create(deckId, { front: ' ', back: 'x' })).rejects.toThrow(
      /required/,
    );
    await expect(
      ctx.repositories.flashcards.create(deckId, { front: 'x', back: '' }),
    ).rejects.toThrow(/required/);
  });

  it('updates cards and replaces their tags', async () => {
    const { deckId, cardIds } = await seedDeck(ctx, 'Kimia', [
      { front: 'Simbol air', back: 'H2O', tags: ['rumus'] },
    ]);
    const cardId = cardIds[0]!;

    const updated = await ctx.repositories.flashcards.update(cardId, {
      front: 'Rumus air',
      back: 'H₂O',
      notes: 'Diperbarui',
      tags: ['molekul', 'rumus'],
    });

    expect(updated).toMatchObject({ front: 'Rumus air', notes: 'Diperbarui' });
    expect(updated?.tags).toEqual(['molekul', 'rumus']);
    expect(await ctx.repositories.flashcards.count(deckId)).toBe(1);
  });

  it('lists and searches cards inside a deck', async () => {
    const { deckId } = await seedDeck(ctx, 'Sejarah', [
      { front: 'Tahun proklamasi', back: '1945' },
      { front: 'Presiden pertama', back: 'Soekarno' },
    ]);

    const all = await ctx.repositories.flashcards.listByDeck(deckId);
    expect(all).toHaveLength(2);

    const found = await ctx.repositories.flashcards.listByDeck(deckId, { search: 'proklamasi' });
    expect(found).toHaveLength(1);
    expect(found[0]?.back).toBe('1945');
  });

  it('cascades deletes from deck to cards, tag links and review logs', async () => {
    const { deckId, cardIds } = await seedDeck(ctx, 'Hapus', [
      { front: 'a', back: 'b', tags: ['x'] },
    ]);
    await ctx.repositories.reviews.submit(cardIds[0]!, 'good');

    expect(await ctx.repositories.reviews.countAll()).toBe(1);
    await ctx.repositories.decks.delete(deckId);

    expect(await ctx.repositories.flashcards.count()).toBe(0);
    expect(await ctx.repositories.reviews.countAll()).toBe(0);

    const links = await ctx.driver.execute('select * from flashcard_tags', [], 'all');
    expect(links.rows).toHaveLength(0);

    // Tags themselves are global and intentionally kept.
    const tags = await ctx.driver.execute('select * from tags', [], 'all');
    expect(tags.rows ?? []).toHaveLength(1);
  });
});
