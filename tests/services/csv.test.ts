import {
  DEFAULT_CSV_DECK_NAME,
  escapeCsvField,
  parseCsv,
  parseFlashcardCsv,
  serializeCsv,
  serializeFlashcardCsv,
} from '@/services/csv';

describe('parseCsv', () => {
  it('parses simple rows and skips empty lines', () => {
    const result = parseCsv('a,b\r\nc,d\r\n\r\n');
    expect(result.errors).toEqual([]);
    expect(result.rows).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
  });

  it('handles quoted fields with commas and escaped quotes', () => {
    const result = parseCsv('deck,front,back\n"Biologi, Sel",Apa itu "mitokondria"?,Penghasil ATP');
    expect(result.rows[1]).toEqual(['Biologi, Sel', 'Apa itu "mitokondria"?', 'Penghasil ATP']);
  });

  it('handles newlines inside quotes and a BOM', () => {
    const result = parseCsv('\uFEFFfront,back\n"baris satu\nbaris dua",jawaban');
    expect(result.rows[1]).toEqual(['baris satu\nbaris dua', 'jawaban']);
  });

  it('reports unterminated quotes', () => {
    const result = parseCsv('front,back\n"satu,dua');
    expect(result.errors[0]).toMatch(/quote/i);
  });
});

describe('serializeCsv', () => {
  it('escapes commas, quotes and newlines', () => {
    expect(escapeCsvField('biasa')).toBe('biasa');
    expect(escapeCsvField('a,b')).toBe('"a,b"');
    expect(escapeCsvField('a"b')).toBe('"a""b"');
    expect(escapeCsvField('a\nb')).toBe('"a\nb"');
  });

  it('round-trips through parseCsv', () => {
    const rows = [
      ['deck', 'front', 'back'],
      ['Biologi, Sel', 'Apa "itu" sel?', 'Unit\nkehidupan'],
    ];
    const parsed = parseCsv(serializeCsv(rows));
    expect(parsed.rows).toEqual(rows);
  });
});

describe('parseFlashcardCsv', () => {
  it('parses a headed CSV with aliases', () => {
    const result = parseFlashcardCsv(
      'Dek,Depan,Belakang,Catatan,Tag\nBiologi,Mitokondria,ATP,Energi,sel; energi',
    );

    expect(result.errors).toEqual([]);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toEqual({
      deck: 'Biologi',
      front: 'Mitokondria',
      back: 'ATP',
      notes: 'Energi',
      tags: ['sel', 'energi'],
    });
  });

  it('supports two-column files without a header', () => {
    const result = parseFlashcardCsv('H2O,Air\nCO2,Karbon dioksida');
    expect(result.errors).toEqual([]);
    expect(result.rows).toHaveLength(2);
    expect(result.rows[0]).toMatchObject({
      deck: DEFAULT_CSV_DECK_NAME,
      front: 'H2O',
      back: 'Air',
    });
    expect(result.totalRows).toBe(2);
  });

  it('supports deck/front/back without a header', () => {
    const result = parseFlashcardCsv('Kimia,H2O,Air');
    expect(result.rows[0]).toMatchObject({ deck: 'Kimia', front: 'H2O', back: 'Air' });
  });

  it('skips invalid rows and reports their line numbers', () => {
    const result = parseFlashcardCsv('deck,front,back\nBiologi,,ATP\nBiologi,Soal,Jawaban\nBiologi,Hanya depan,');
    expect(result.rows).toHaveLength(1);
    expect(result.errors).toHaveLength(2);
    expect(result.errors[0]).toMatch(/Row 2/);
    expect(result.errors[1]).toMatch(/Row 4/);
    expect(result.totalRows).toBe(3);
  });

  it('rejects header rows without front/back columns', () => {
    const result = parseFlashcardCsv('deck,notes\nBiologi,Catatan penting');
    expect(result.rows).toHaveLength(0);
    expect(result.errors[0]).toMatch(/front.*back/i);
  });

  it('rejects empty files', () => {
    const result = parseFlashcardCsv('');
    expect(result.rows).toHaveLength(0);
    expect(result.errors[0]).toMatch(/empty/i);
  });

  it('serializes cards with headers and tags', () => {
    const csv = serializeFlashcardCsv([
      { deckName: 'Biologi', front: 'Sel', back: 'Unit', notes: '', tags: ['dasar', 'sel'] },
    ]);
    const lines = csv.split('\r\n');
    expect(lines[0]).toBe('deck,front,back,notes,tags');
    expect(lines[1]).toBe('Biologi,Sel,Unit,,dasar; sel');
  });
});
