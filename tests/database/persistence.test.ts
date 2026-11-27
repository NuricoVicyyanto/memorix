import Database from 'better-sqlite3';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createDatabase } from '@/database/driver';
import { runMigrations, LATEST_SCHEMA_VERSION } from '@/database/migrations';
import { createRepositories } from '@/database/repositories';
import { createBetterSqliteDriver } from '../support/testDatabase';

describe('persistence across app restarts', () => {
  const directory = mkdtempSync(join(tmpdir(), 'memorix-'));
  const file = join(directory, 'memorix.db');
  const now = new Date(2026, 4, 15, 9, 30, 0).getTime();

  afterAll(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  it('keeps decks, cards, schedules and review history after reopening the database', async () => {
    // --- first run -------------------------------------------------------
    const firstRaw = new Database(file);
    firstRaw.pragma('foreign_keys = ON');
    const firstDriver = createBetterSqliteDriver(firstRaw);
    await runMigrations(firstDriver);
    const firstRepos = createRepositories(createDatabase(firstDriver), () => now);

    const deck = await firstRepos.decks.create({ name: 'Biologi', description: 'Sel' });
    const card = await firstRepos.flashcards.create(deck.id, {
      front: 'Apa itu sel?',
      back: 'Unit kehidupan',
      tags: ['dasar'],
    });
    await firstRepos.reviews.submit(card.id, 'good');
    await firstRepos.settings.set('theme.mode', 'dark');

    await firstDriver.close();

    // --- second run (simulated cold start) ------------------------------
    const secondRaw = new Database(file);
    secondRaw.pragma('foreign_keys = ON');
    const secondDriver = createBetterSqliteDriver(secondRaw);
    const appliedVersion = await runMigrations(secondDriver);
    expect(appliedVersion).toBe(LATEST_SCHEMA_VERSION);

    const secondRepos = createRepositories(createDatabase(secondDriver), () => now);
    const decks = await secondRepos.decks.list();
    expect(decks).toHaveLength(1);
    expect(decks[0]).toMatchObject({ name: 'Biologi', cardCount: 1, studiedCount: 1 });

    const cards = await secondRepos.flashcards.listByDeck(deck.id);
    expect(cards).toHaveLength(1);
    expect(cards[0]?.tags).toEqual(['dasar']);
    expect(cards[0]?.scheduling).toMatchObject({ reviewCount: 1, intervalDays: 1, nextReviewAt: '2026-05-16' });

    const history = await secondRepos.reviews.history();
    expect(history).toHaveLength(1);
    expect(history[0]?.flashcardId).toBe(card.id);

    expect(await secondRepos.settings.get('theme.mode')).toBe('dark');

    await secondDriver.close();
  });
});
