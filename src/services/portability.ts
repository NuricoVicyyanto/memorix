import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { getRepositories } from '@/database/client';
import type { ImportResult } from '@/types/domain';
import { todayKey } from '@/utils/date';
import { validateBackupPayload } from './backup-schema';
import { parseFlashcardCsv, serializeFlashcardCsv } from './csv';

export class PortabilityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PortabilityError';
  }
}

async function shareFile(file: File, mimeType: string, dialogTitle: string): Promise<string> {
  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    return file.uri;
  }
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle, UTI: mimeType === 'application/json' ? 'public.json' : 'public.comma-separated-values-text' });
  return file.uri;
}

async function writeCacheFile(name: string, content: string): Promise<File> {
  const file = new File(Paths.cache, name);
  if (file.exists) {
    file.delete();
  }
  file.create();
  await file.write(content);
  return file;
}

export async function exportBackupJson(): Promise<string> {
  const { backup } = getRepositories();
  const payload = await backup.exportData();
  const fileName = `memorix-backup-${todayKey()}.json`;
  const file = await writeCacheFile(fileName, JSON.stringify(payload, null, 2));
  return shareFile(file, 'application/json', 'Share Memorix backup');
}

export async function exportFlashcardsCsv(): Promise<string> {
  const { backup } = getRepositories();
  const payload = await backup.exportData();
  const csv = serializeFlashcardCsv(
    payload.flashcards.map((card) => ({
      deckName: card.deck,
      front: card.front,
      back: card.back,
      notes: card.notes,
      tags: card.tags,
    })),
  );
  const fileName = `memorix-cards-${todayKey()}.csv`;
  const file = await writeCacheFile(fileName, csv);
  return shareFile(file, 'text/csv', 'Share Memorix cards (CSV)');
}

async function pickTextFile(): Promise<{ text: string; name: string } | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/csv', 'text/comma-separated-values', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }

  const asset = result.assets[0]!;
  const file = new File(asset.uri);
  const text = await file.text();
  return { text, name: asset.name ?? 'file' };
}

export async function importBackupJson(): Promise<
  { result: ImportResult; fileName: string; errors: string[] } | null
> {
  const picked = await pickTextFile();
  if (!picked) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(picked.text);
  } catch {
    throw new PortabilityError('This file is not valid JSON.');
  }

  const validation = validateBackupPayload(parsed);
  if (!validation.success || !validation.data) {
    throw new PortabilityError(
      `Invalid backup file:\n${validation.errors.slice(0, 5).join('\n')}`,
    );
  }

  const { backup } = getRepositories();
  const result = await backup.importData(validation.data);
  return { result, fileName: picked.name, errors: [] };
}

export async function importFlashcardsCsv(): Promise<
  { result: ImportResult; fileName: string; errors: string[] } | null
> {
  const picked = await pickTextFile();
  if (!picked) return null;

  const parsed = parseFlashcardCsv(picked.text);
  if (parsed.rows.length === 0) {
    throw new PortabilityError(
      parsed.errors.length > 0 ? parsed.errors.join('\n') : 'No cards could be imported from this file.',
    );
  }

  const { backup } = getRepositories();
  const result = await backup.importCsvRows(parsed.rows);
  result.totalRows = parsed.totalRows;

  return { result, fileName: picked.name, errors: parsed.errors };
}

export function describeImportResult(result: ImportResult): string {
  const parts = [
    `${result.cardsCreated} cards added`,
    `${result.cardsSkipped} duplicates skipped`,
    `${result.decksCreated} new decks`,
  ];
  if (result.invalidRows > 0) {
    parts.push(`${result.invalidRows} invalid rows`);
  }
  return parts.join(' • ');
}
