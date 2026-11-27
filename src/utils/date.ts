/**
 * Small, dependency-free date helpers.
 *
 * Memorix schedules reviews by *local calendar day*, so every helper here works
 * with local-time `Date` objects and `YYYY-MM-DD` keys instead of UTC instants.
 * That keeps "due today" stable even when the device timezone changes or when a
 * review happens close to midnight.
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type DateKey = string;

function pad(value: number): string {
  return value.toString().padStart(2, '0');
}

/** Formats a Date as its local calendar day, e.g. `2026-11-27`. */
export function toDateKey(date: Date): DateKey {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayKey(now: Date = new Date()): DateKey {
  return toDateKey(now);
}

/** Parses `YYYY-MM-DD` into a local Date at midnight. */
export function parseDateKey(key: DateKey): Date {
  const [year, month, day] = key.split('-').map(Number);
  if (!year || !month || !day) {
    throw new Error(`Invalid date key: ${key}`);
  }
  return new Date(year, month - 1, day);
}

export function isDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number) as [number, number, number];
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function addDaysToKey(key: DateKey, days: number): DateKey {
  const date = parseDateKey(key);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

export function msToDateKey(ms: number): DateKey {
  return toDateKey(new Date(ms));
}

export function startOfLocalDay(now: Date = new Date()): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function endOfLocalDay(now: Date = new Date()): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
}

/** Whole calendar days between two keys (b - a). */
export function daysBetweenKeys(a: DateKey, b: DateKey): number {
  return Math.round((parseDateKey(b).getTime() - parseDateKey(a).getTime()) / MS_PER_DAY);
}

/** Last `count` calendar days, oldest first, ending at `now`. */
export function lastDateKeys(count: number, now: Date = new Date()): DateKey[] {
  const keys: DateKey[] = [];
  const today = todayKey(now);
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    keys.push(addDaysToKey(today, -offset));
  }
  return keys;
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** e.g. `27 November 2026`. */
export function formatLongDate(input: Date | number | DateKey): string {
  const date = normalizeInput(input);
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** e.g. `Friday, 27 November 2026`. */
export function formatFullDate(input: Date | number | DateKey): string {
  const date = normalizeInput(input);
  return `${DAYS[date.getDay()]}, ${formatLongDate(date)}`;
}

/** e.g. `27 Nov 2026`. */
export function formatShortDate(input: Date | number | DateKey): string {
  const date = normalizeInput(input);
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatMonthDay(input: Date | number | DateKey): string {
  const date = normalizeInput(input);
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`;
}

export function formatWeekdayShort(input: Date | number | DateKey): string {
  return DAYS_SHORT[normalizeInput(input).getDay()] ?? '';
}

export function formatClock(hour: number, minute: number): string {
  return `${pad(hour)}:${pad(minute)}`;
}

/** Compact duration: `45s`, `2m 5s`, `1h 5m`. */
export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.round(totalSeconds));
  if (seconds < 60) {
    return `${seconds}s`;
  }
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (minutes < 60) {
    return rest === 0 ? `${minutes}m` : `${minutes}m ${rest}s`;
  }
  const hours = Math.floor(minutes / 60);
  const restMinutes = minutes % 60;
  return restMinutes === 0 ? `${hours}h` : `${hours}h ${restMinutes}m`;
}

/** Human friendly relative label, e.g. `Today`, `Tomorrow`, `3 days ago`. */
export function describeDateKey(key: DateKey, now: Date = new Date()): string {
  const diff = daysBetweenKeys(todayKey(now), key);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  if (diff < 0) return `${Math.abs(diff)} days ago`;
  return `In ${diff} days`;
}

/** e.g. `Today, 14:05` */
export function formatTimestamp(ms: number, now: Date = new Date()): string {
  const date = new Date(ms);
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  return `${describeDateKey(toDateKey(date), now)}, ${time}`;
}

function normalizeInput(input: Date | number | DateKey): Date {
  if (input instanceof Date) return input;
  if (typeof input === 'number') return new Date(input);
  return parseDateKey(input);
}

export const dateUtils = {
  toDateKey,
  todayKey,
  parseDateKey,
  isDateKey,
  addDaysToKey,
  msToDateKey,
  startOfLocalDay,
  endOfLocalDay,
  daysBetweenKeys,
  lastDateKeys,
  formatLongDate,
  formatFullDate,
  formatShortDate,
  formatMonthDay,
  formatWeekdayShort,
  formatClock,
  formatDuration,
  describeDateKey,
  formatTimestamp,
};
