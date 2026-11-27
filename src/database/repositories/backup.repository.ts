import { asc, eq, inArray, sql } from 'drizzle-orm';
import type { AppDatabase } from '../driver';
import { decks, flashcardTags, flashcards, tags } from '../schema';
import type { ImportResult } from '@/types/domain';
import type { BackupDeckInput, BackupPayloadInput } from '@/services/backup-schema';
import { BACKUP_SCHEMA_VERSION } from '@/services/backup-schema';
import type { FlashcardCsvRow } from '@/services/csv';
import type { SchedulingState } from '@/algorithms/sm2';
import { createId } from '@/utils/id';
import { syncCardTags } from './flashcards.repository';

export interface BackupPayload {
  app: 'memorix';
  schemaVersion: number;
  exportedAt: string;
  decks: {
    id: string;
    name: string;
    description: string;
    color: string;
    createdAt: number;
    updatedAt: number;
  }[];
  flashcards: {
    id: string;
    deckId: string;
    deck: string;
    front: string;
    back: string;
    notes: string;
    tags: string[];
    scheduling: SchedulingState;
    createdAt: number;
    updatedAt: number;
  }[];
}

export interface BackupRepository {
  exportData(): Promise<BackupPayload>;
  importData(payload: BackupPayloadInput): Promise<ImportResult>;
  importCsvRows(rows: FlashcardCsvRow[]): Promise<ImportResult>;
}

interface ImportCardItem {
  deckId?: string | undefined;
  deckName?: string | undefined;
  front: string;
  back: string;
  notes: string;
  tags: string[];
  scheduling?: SchedulingState | undefined;
  createdAt?: number | undefined;
}

function emptyResult(totalRows: number): ImportResult {
  return {
    decksCreated: 0,
    decksSkipped: 0,
    cardsCreated: 0,
    cardsSkipped: 0,
    tagsCreated: 0,
    invalidRows: 0,
    totalRows,
  };
}

function normalizeLookup(value: string): string {
  return value.trim().toLowerCase();
}

export function createBackupRepository(
  db: AppDatabase,
  clock: () => number = Date.now,
): BackupRepository {
  async function exportData(): Promise<BackupPayload> {
    const deckRows = await db.select().from(decks).orderBy(asc(decks.createdAt)).all();
    const cardRows = await db.select().from(flashcards).orderBy(asc(flashcards.createdAt)).all();

    const cardIds = cardRows.map((row) => row.id);
    const tagRows =
      cardIds.length > 0
        ? await db
            .select({ flashcardId: flashcardTags.flashcardId, name: tags.name })
            .from(flashcardTags)
            .innerJoin(tags, eq(tags.id, flashcardTags.tagId))
            .where(inArray(flashcardTags.flashcardId, cardIds))
            .all()
        : [];

    const tagsByCard = new Map<string, string[]>();
    for (const row of tagRows) {
      const list = tagsByCard.get(row.flashcardId) ?? [];
      list.push(row.name);
      tagsByCard.set(row.flashcardId, list);
    }

    const deckNameById = new Map(deckRows.map((row) => [row.id, row.name]));

    return {
      app: 'memorix',
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAt: new Date(clock()).toISOString(),
      decks: deckRows.map((row) => ({
        id: row.id,
        name: row.name,
        description: row.description,
        color: row.color,
        createdAt: Number(row.createdAt),
        updatedAt: Number(row.updatedAt),
      })),
      flashcards: cardRows.map((row) => ({
        id: row.id,
        deckId: row.deckId,
        deck: deckNameById.get(row.deckId) ?? '',
        front: row.front,
        back: row.back,
        notes: row.notes,
        tags: (tagsByCard.get(row.id) ?? []).slice().sort(),
        scheduling: {
          repetitions: Number(row.repetitions),
          easeFactor: Number(row.easeFactor),
          intervalDays: Number(row.intervalDays),
          reviewCount: Number(row.reviewCount),
          correctCount: Number(row.correctCount),
          lastReviewedAt: row.lastReviewedAt === null ? null : Number(row.lastReviewedAt),
          nextReviewAt: row.nextReviewAt ?? null,
        },
        createdAt: Number(row.createdAt),
        updatedAt: Number(row.updatedAt),
      })),
    };
  }

  async function importData(payload: BackupPayloadInput): Promise<ImportResult> {
    const result = emptyResult(payload.flashcards.length);

    await db.transaction(async (tx) => {
      const exec = tx as unknown as AppDatabase;
      const deckIdMap = new Map<string, string>();
      const existingDecks = await exec.select({ id: decks.id, name: decks.name }).from(decks).all();
      const existingByName = new Map(existingDecks.map((row) => [normalizeLookup(row.name), row.id]));
      const now = clock();

      const ensureDeck = async (input: BackupDeckInput): Promise<string> => {
        const name = input.name.trim();
        const key = normalizeLookup(name);
        const existing = existingByName.get(key);
        if (existing) {
          result.decksSkipped += 1;
          return existing;
        }

        const id = createId('deck');
        await exec
          .insert(decks)
          .values({
            id,
            name: name.slice(0, 80),
            description: (input.description ?? '').trim().slice(0, 500),
            color: input.color ?? '#1F3A5F',
            createdAt: Number.isFinite(input.createdAt) ? Number(input.createdAt) : now,
            updatedAt: Number.isFinite(input.updatedAt) ? Number(input.updatedAt) : now,
          })
          .run();

        existingByName.set(key, id);
        result.decksCreated += 1;
        return id;
      };

      for (const deck of payload.decks) {
        const id = await ensureDeck(deck);
        if (deck.id) {
          deckIdMap.set(deck.id, id);
        }
      }

      const items: ImportCardItem[] = [];

      for (const card of payload.flashcards) {
        const deckId = card.deckId ? deckIdMap.get(card.deckId) : undefined;
        items.push({
          deckId,
          deckName: card.deck,
          front: card.front,
          back: card.back,
          notes: card.notes ?? '',
          tags: card.tags ?? [],
          scheduling: card.scheduling
            ? {
                repetitions: card.scheduling.repetitions,
                easeFactor: card.scheduling.easeFactor,
                intervalDays: card.scheduling.intervalDays,
                reviewCount: card.scheduling.reviewCount,
                correctCount: card.scheduling.correctCount,
                lastReviewedAt: card.scheduling.lastReviewedAt,
                nextReviewAt: card.scheduling.nextReviewAt,
              }
            : undefined,
          createdAt: card.createdAt,
        });
      }

      await insertCards(exec, items, result);
    });

    return result;
  }

  async function insertCards(exec: AppDatabase, items: ImportCardItem[], result: ImportResult): Promise<void> {
    let fallbackDeckId: string | null = null;

    const existingDecks = await exec.select({ id: decks.id, name: decks.name }).from(decks).all();
    const deckByName = new Map(existingDecks.map((row) => [normalizeLookup(row.name), row.id]));

    for (const item of items) {
      let deckId = item.deckId;

      if (!deckId && item.deckName && item.deckName.trim().length > 0) {
        const key = normalizeLookup(item.deckName);
        deckId = deckByName.get(key);
        if (!deckId) {
          deckId = createId('deck');
          const now = clock();
          await exec
            .insert(decks)
            .values({
              id: deckId,
              name: item.deckName.trim().slice(0, 80),
              description: '',
              color: '#1F3A5F',
              createdAt: now,
              updatedAt: now,
            })
            .run();
          deckByName.set(key, deckId);
          result.decksCreated += 1;
        }
      }

      if (!deckId) {
        if (!fallbackDeckId) {
          const key = 'csv import';
          fallbackDeckId = deckByName.get(key) ?? null;
          if (!fallbackDeckId) {
            fallbackDeckId = createId('deck');
            const now = clock();
            await exec
              .insert(decks)
              .values({
                id: fallbackDeckId,
                name: 'CSV Import',
                description: 'Imported cards',
                color: '#1F3A5F',
                createdAt: now,
                updatedAt: now,
              })
              .run();
            deckByName.set(key, fallbackDeckId);
            result.decksCreated += 1;
          }
        }
        deckId = fallbackDeckId;
      }

      const front = item.front.trim();
      const back = item.back.trim();
      if (front.length === 0 || back.length === 0) {
        result.invalidRows += 1;
        continue;
      }

      const duplicate = await exec
        .select({ id: flashcards.id })
        .from(flashcards)
        .where(
          sql`${flashcards.deckId} = ${deckId}
              and lower(trim(${flashcards.front})) = ${front.toLowerCase()}
              and lower(trim(${flashcards.back})) = ${back.toLowerCase()}`,
        )
        .get();

      if (duplicate) {
        result.cardsSkipped += 1;
        continue;
      }

      const now = clock();
      const scheduling = item.scheduling;
      const id = createId('card');

      await exec
        .insert(flashcards)
        .values({
          id,
          deckId,
          front: front.slice(0, 2000),
          back: back.slice(0, 4000),
          notes: (item.notes ?? '').slice(0, 2000),
          repetitions: scheduling?.repetitions ?? 0,
          easeFactor: scheduling?.easeFactor ?? 2.5,
          intervalDays: scheduling?.intervalDays ?? 0,
          lastReviewedAt: scheduling?.lastReviewedAt ?? null,
          nextReviewAt: scheduling?.nextReviewAt ?? null,
          reviewCount: scheduling?.reviewCount ?? 0,
          correctCount: scheduling?.correctCount ?? 0,
          createdAt: Number.isFinite(item.createdAt) ? Number(item.createdAt) : now,
          updatedAt: now,
        })
        .run();

      const tagResult = await syncCardTags(exec, id, item.tags);
      result.tagsCreated += tagResult.createdTagCount;
      result.cardsCreated += 1;
    }

    await exec.update(decks).set({ updatedAt: clock() }).run();
  }

  async function importCsvRows(rows: FlashcardCsvRow[]): Promise<ImportResult> {
    const result = emptyResult(rows.length);
    const items: ImportCardItem[] = rows.map((row) => ({
      deckName: row.deck,
      front: row.front,
      back: row.back,
      notes: row.notes,
      tags: row.tags,
    }));

    await db.transaction(async (tx) => {
      const exec = tx as unknown as AppDatabase;
      await insertCards(exec, items, result);
    });

    return result;
  }

  return { exportData, importData, importCsvRows };
}
