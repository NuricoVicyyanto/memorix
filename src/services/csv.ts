/**
 * Minimal RFC 4180 style CSV reader/writer.
 *
 * Written in-house (no dependency) so import/export logic stays fully offline
 * and unit testable. Supports quoted fields, embedded commas, newlines,
 * escaped double quotes and CRLF line endings.
 */

export interface CsvParseResult {
  rows: string[][];
  errors: string[];
}

export function parseCsv(text: string): CsvParseResult {
  const errors: string[] = [];
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let fieldStarted = false;

  const source = text.replace(/^\uFEFF/, '');

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index] as string;

    if (inQuotes) {
      if (char === '"') {
        if (source[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"' && !fieldStarted) {
      inQuotes = true;
      fieldStarted = true;
      continue;
    }

    if (char === ',') {
      row.push(field);
      field = '';
      fieldStarted = false;
      continue;
    }

    if (char === '\r') {
      continue;
    }

    if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      fieldStarted = false;
      continue;
    }

    field += char;
    fieldStarted = true;
  }

  if (inQuotes) {
    errors.push('The CSV file has an unclosed quote.');
  }

  if (field.length > 0 || fieldStarted || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  const cleaned = rows.filter((cells) => cells.some((cell) => cell.trim().length > 0));
  return { rows: cleaned, errors };
}

export function escapeCsvField(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function serializeCsv(rows: string[][]): string {
  return rows.map((row) => row.map(escapeCsvField).join(',')).join('\r\n');
}

export interface FlashcardCsvRow {
  deck: string;
  front: string;
  back: string;
  notes: string;
  tags: string[];
}

export interface FlashcardCsvResult {
  rows: FlashcardCsvRow[];
  errors: string[];
  totalRows: number;
}

export const CSV_HEADERS = ['deck', 'front', 'back', 'notes', 'tags'] as const;

const HEADER_ALIASES: Record<string, 'deck' | 'front' | 'back' | 'notes' | 'tags'> = {
  deck: 'deck',
  dek: 'deck',
  deck_name: 'deck',
  front: 'front',
  depan: 'front',
  question: 'front',
  pertanyaan: 'front',
  back: 'back',
  belakang: 'back',
  answer: 'back',
  jawaban: 'back',
  notes: 'notes',
  note: 'notes',
  catatan: 'notes',
  tags: 'tags',
  tag: 'tags',
  label: 'tags',
};

export const DEFAULT_CSV_DECK_NAME = 'CSV Import';

/** Parses a flashcard CSV file into validated rows. */
export function parseFlashcardCsv(text: string): FlashcardCsvResult {
  const { rows, errors } = parseCsv(text);

  if (rows.length === 0) {
    return { rows: [], errors: [...errors, 'The CSV file is empty.'], totalRows: 0 };
  }

  const headerRow = rows[0] as string[];
  const normalizedHeader = headerRow.map((cell) => cell.trim().toLowerCase());
  const mappedHeader = normalizedHeader.map((cell) => HEADER_ALIASES[cell]).filter(Boolean);
  const looksLikeHeader = mappedHeader.length >= 1;
  const hasHeader = mappedHeader.includes('front') && mappedHeader.includes('back');

  if (looksLikeHeader && !hasHeader) {
    return {
      rows: [],
      errors: [
        ...errors,
        'The first row looks like a header, but no "front" and "back" columns were found.',
      ],
      totalRows: Math.max(0, rows.length - 1),
    };
  }

  const columnIndex: Record<string, number> = {};
  if (hasHeader) {
    normalizedHeader.forEach((cell, index) => {
      const mapped = HEADER_ALIASES[cell];
      if (mapped && columnIndex[mapped] === undefined) {
        columnIndex[mapped] = index;
      }
    });
  } else {
    // No header: assume deck,front,back,notes,tags or front,back.
    const width = headerRow.length;
    if (width >= 5) {
      columnIndex.deck = 0;
      columnIndex.front = 1;
      columnIndex.back = 2;
      columnIndex.notes = 3;
      columnIndex.tags = 4;
    } else if (width === 4) {
      columnIndex.deck = 0;
      columnIndex.front = 1;
      columnIndex.back = 2;
      columnIndex.notes = 3;
    } else if (width === 3) {
      columnIndex.deck = 0;
      columnIndex.front = 1;
      columnIndex.back = 2;
    } else {
      columnIndex.front = 0;
      columnIndex.back = 1;
    }
  }

  if (columnIndex.front === undefined || columnIndex.back === undefined) {
    return {
      rows: [],
      errors: [...errors, 'The CSV file needs "front" and "back" columns (or at least two columns).'],
      totalRows: Math.max(0, rows.length - 1),
    };
  }

  const dataRows = hasHeader ? rows.slice(1) : rows;
  const parsed: FlashcardCsvRow[] = [];

  dataRows.forEach((cells, index) => {
    const lineNumber = hasHeader ? index + 2 : index + 1;
    const front = (cells[columnIndex.front as number] ?? '').trim();
    const back = (cells[columnIndex.back as number] ?? '').trim();

    if (front.length === 0 || back.length === 0) {
      errors.push(`Row ${lineNumber}: front and back are required.`);
      return;
    }

    const deck = columnIndex.deck !== undefined ? (cells[columnIndex.deck] ?? '').trim() : '';
    const notes = columnIndex.notes !== undefined ? (cells[columnIndex.notes] ?? '').trim() : '';
    const tagsRaw = columnIndex.tags !== undefined ? (cells[columnIndex.tags] ?? '').trim() : '';

    parsed.push({
      deck: deck.length > 0 ? deck : DEFAULT_CSV_DECK_NAME,
      front: front.slice(0, 2000),
      back: back.slice(0, 4000),
      notes: notes.slice(0, 2000),
      tags: tagsRaw.length > 0 ? tagsRaw.split(/[;|]/).map((tag) => tag.trim()).filter(Boolean) : [],
    });
  });

  return { rows: parsed, errors, totalRows: dataRows.length };
}

export function serializeFlashcardCsv(
  rows: { deckName: string; front: string; back: string; notes: string; tags: string[] }[],
): string {
  const output: string[][] = [Array.from(CSV_HEADERS)];
  for (const row of rows) {
    output.push([
      row.deckName,
      row.front,
      row.back,
      row.notes,
      row.tags.join('; '),
    ]);
  }
  return serializeCsv(output);
}
