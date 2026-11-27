import {
  addDaysToKey,
  daysBetweenKeys,
  describeDateKey,
  formatClock,
  formatDuration,
  formatFullDate,
  formatLongDate,
  formatTimestamp,
  isDateKey,
  lastDateKeys,
  parseDateKey,
  toDateKey,
  todayKey,
} from '@/utils/date';

describe('date keys', () => {
  it('formats local dates with zero padding', () => {
    expect(toDateKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(toDateKey(new Date(2026, 11, 31))).toBe('2026-12-31');
    expect(todayKey(new Date(2026, 4, 15, 23, 59))).toBe('2026-05-15');
  });

  it('parses date keys into local midnight', () => {
    const date = parseDateKey('2026-05-15');
    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(4);
    expect(date.getDate()).toBe(15);
    expect(date.getHours()).toBe(0);
  });

  it('validates real calendar dates', () => {
    expect(isDateKey('2026-05-15')).toBe(true);
    expect(isDateKey('2028-02-29')).toBe(true);
    expect(isDateKey('2026-02-29')).toBe(false);
    expect(isDateKey('2026-13-01')).toBe(false);
    expect(isDateKey('2026-00-10')).toBe(false);
    expect(isDateKey('15-05-2026')).toBe(false);
    expect(isDateKey('bukan tanggal')).toBe(false);
  });

  it('adds days across month, year and leap boundaries', () => {
    expect(addDaysToKey('2026-05-15', 1)).toBe('2026-05-16');
    expect(addDaysToKey('2026-05-31', 1)).toBe('2026-06-01');
    expect(addDaysToKey('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysToKey('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDaysToKey('2027-02-28', 1)).toBe('2027-03-01');
    expect(addDaysToKey('2026-05-15', -1)).toBe('2026-05-14');
    expect(addDaysToKey('2026-01-01', -1)).toBe('2025-12-31');
  });

  it('counts whole days between keys', () => {
    expect(daysBetweenKeys('2026-05-15', '2026-05-15')).toBe(0);
    expect(daysBetweenKeys('2026-05-15', '2026-05-18')).toBe(3);
    expect(daysBetweenKeys('2026-05-18', '2026-05-15')).toBe(-3);
    expect(daysBetweenKeys('2026-12-31', '2027-01-01')).toBe(1);
  });

  it('builds the last N days oldest first', () => {
    const keys = lastDateKeys(3, new Date(2026, 4, 15));
    expect(keys).toEqual(['2026-05-13', '2026-05-14', '2026-05-15']);
  });
});

describe('friendly formatting', () => {
  it('formats long and full dates', () => {
    expect(formatLongDate(new Date(2026, 10, 27))).toBe('27 November 2026');
    expect(formatFullDate(new Date(2026, 10, 27))).toBe('Friday, 27 November 2026');
  });

  it('describes relative days', () => {
    const now = new Date(2026, 4, 15, 12, 0, 0);
    expect(describeDateKey('2026-05-15', now)).toBe('Today');
    expect(describeDateKey('2026-05-16', now)).toBe('Tomorrow');
    expect(describeDateKey('2026-05-14', now)).toBe('Yesterday');
    expect(describeDateKey('2026-05-12', now)).toBe('3 days ago');
    expect(describeDateKey('2026-05-20', now)).toBe('In 5 days');
  });

  it('formats timestamps relative to today', () => {
    const now = new Date(2026, 4, 15, 12, 0, 0);
    expect(formatTimestamp(new Date(2026, 4, 15, 14, 5).getTime(), now)).toBe('Today, 14:05');
  });

  it('formats clock values', () => {
    expect(formatClock(8, 5)).toBe('08:05');
    expect(formatClock(20, 0)).toBe('20:00');
  });

  it('formats compact durations', () => {
    expect(formatDuration(0)).toBe('0s');
    expect(formatDuration(45)).toBe('45s');
    expect(formatDuration(60)).toBe('1m');
    expect(formatDuration(125)).toBe('2m 5s');
    expect(formatDuration(3600)).toBe('1h');
    expect(formatDuration(3900)).toBe('1h 5m');
  });
});
