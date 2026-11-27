import { eq } from 'drizzle-orm';
import type { AppDatabase } from '../driver';
import { settings } from '../schema';

export interface SettingsRepository {
  get(key: string): Promise<string | null>;
  getAll(): Promise<Record<string, string>>;
  set(key: string, value: string): Promise<void>;
  setMany(values: Record<string, string>): Promise<void>;
  remove(key: string): Promise<void>;
  getBoolean(key: string, fallback: boolean): Promise<boolean>;
  getNumber(key: string, fallback: number): Promise<number>;
}

export function createSettingsRepository(db: AppDatabase): SettingsRepository {
  async function get(key: string): Promise<string | null> {
    const row = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, key)).get();
    return row?.value ?? null;
  }

  async function getAll(): Promise<Record<string, string>> {
    const rows = await db.select().from(settings).all();
    const result: Record<string, string> = {};
    for (const row of rows) {
      result[row.key] = row.value;
    }
    return result;
  }

  async function set(key: string, value: string): Promise<void> {
    await db
      .insert(settings)
      .values({ key, value })
      .onConflictDoUpdate({ target: settings.key, set: { value } })
      .run();
  }

  async function setMany(values: Record<string, string>): Promise<void> {
    const entries = Object.entries(values);
    if (entries.length === 0) return;
    await db.transaction(async (tx) => {
      const exec = tx as unknown as AppDatabase;
      for (const [key, value] of entries) {
        await exec
          .insert(settings)
          .values({ key, value })
          .onConflictDoUpdate({ target: settings.key, set: { value } })
          .run();
      }
    });
  }

  async function remove(key: string): Promise<void> {
    await db.delete(settings).where(eq(settings.key, key)).run();
  }

  async function getBoolean(key: string, fallback: boolean): Promise<boolean> {
    const value = await get(key);
    if (value === null) return fallback;
    return value === 'true' || value === '1';
  }

  async function getNumber(key: string, fallback: number): Promise<number> {
    const value = await get(key);
    if (value === null) return fallback;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  return { get, getAll, set, setMany, remove, getBoolean, getNumber };
}
