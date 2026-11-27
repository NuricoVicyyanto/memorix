import { BACKUP_SCHEMA_VERSION, validateBackupPayload } from '@/services/backup-schema';

const validPayload = {
  app: 'memorix',
  schemaVersion: 1,
  exportedAt: '2026-05-15T09:30:00.000Z',
  decks: [{ id: 'deck_1', name: 'Biologi', description: 'Sel', color: '#1F3A5F' }],
  flashcards: [
    {
      id: 'card_1',
      deckId: 'deck_1',
      deck: 'Biologi',
      front: 'Apa itu sel?',
      back: 'Unit terkecil kehidupan',
      notes: '',
      tags: ['dasar'],
      scheduling: {
        repetitions: 2,
        easeFactor: 2.5,
        intervalDays: 6,
        reviewCount: 2,
        correctCount: 2,
        lastReviewedAt: 1778831400000,
        nextReviewAt: '2026-05-22',
      },
    },
  ],
};

describe('backup payload validation', () => {
  it('accepts a well formed backup', () => {
    const result = validateBackupPayload(validPayload);
    expect(result.success).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.data?.flashcards[0]?.front).toBe('Apa itu sel?');
  });

  it('accepts a minimal backup and applies defaults', () => {
    const result = validateBackupPayload({
      schemaVersion: 1,
      decks: [{ name: 'Dek' }],
      flashcards: [{ deck: 'Dek', front: 'a', back: 'b' }],
    });
    expect(result.success).toBe(true);
    expect(result.data?.decks[0]?.color).toBe('#1F3A5F');
    expect(result.data?.flashcards[0]?.tags).toEqual([]);
  });

  it('rejects a backup from a newer schema version', () => {
    const result = validateBackupPayload({ ...validPayload, schemaVersion: BACKUP_SCHEMA_VERSION + 1 });
    expect(result.success).toBe(false);
    expect(result.errors[0]).toMatch(/newer/i);
  });

  it('rejects invalid colors', () => {
    const result = validateBackupPayload({
      ...validPayload,
      decks: [{ name: 'Dek', color: 'biru' }],
    });
    expect(result.success).toBe(false);
    expect(result.errors.join(' ')).toMatch(/color/i);
  });

  it('rejects invalid review dates', () => {
    const result = validateBackupPayload({
      ...validPayload,
      flashcards: [
        {
          front: 'a',
          back: 'b',
          scheduling: { nextReviewAt: '2026-02-30' },
        },
      ],
    });
    expect(result.success).toBe(false);
    expect(result.errors.join(' ')).toMatch(/date/i);
  });

  it('rejects cards without both sides', () => {
    const result = validateBackupPayload({
      schemaVersion: 1,
      decks: [{ name: 'Dek' }],
      flashcards: [{ deck: 'Dek', front: '   ', back: 'b' }],
    });
    expect(result.success).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it('rejects garbage input', () => {
    expect(validateBackupPayload(null).success).toBe(false);
    expect(validateBackupPayload('bukan objek').success).toBe(false);
    expect(validateBackupPayload({}).success).toBe(false);
  });
});
