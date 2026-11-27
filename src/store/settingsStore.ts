import { create } from 'zustand';
import type { NotificationSettings, ThemeMode } from '@/types/domain';
import { getRepositories } from '@/database/client';
import {
  DEFAULT_DAILY_GOAL,
  DEFAULT_REMINDER_HOUR,
  DEFAULT_REMINDER_MINUTE,
  SETTINGS_KEYS,
} from '@/constants/settings';
import {
  cancelReminder,
  requestNotificationPermission,
  scheduleDailyReminder,
} from '@/services/notifications';

interface SettingsState {
  hydrated: boolean;
  themeMode: ThemeMode;
  dailyGoal: number;
  reminder: NotificationSettings;
  load: () => Promise<void>;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  setDailyGoal: (goal: number) => Promise<void>;
  setReminder: (input: { enabled: boolean; hour?: number; minute?: number }) => Promise<{ ok: boolean; message?: string }>;
}

function isThemeMode(value: string | null): value is ThemeMode {
  return value === 'system' || value === 'light' || value === 'dark';
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  hydrated: false,
  themeMode: 'system',
  dailyGoal: DEFAULT_DAILY_GOAL,
  reminder: {
    enabled: false,
    hour: DEFAULT_REMINDER_HOUR,
    minute: DEFAULT_REMINDER_MINUTE,
    notificationId: null,
  },

  async load() {
    try {
      const { settings } = getRepositories();
      const all = await settings.getAll();
      const themeMode = isThemeMode(all[SETTINGS_KEYS.themeMode] ?? null)
        ? (all[SETTINGS_KEYS.themeMode] as ThemeMode)
        : 'system';
      const goalValue = Number(all[SETTINGS_KEYS.dailyGoal]);
      const hourValue = Number(all[SETTINGS_KEYS.reminderHour]);
      const minuteValue = Number(all[SETTINGS_KEYS.reminderMinute]);

      set({
        hydrated: true,
        themeMode,
        dailyGoal: Number.isFinite(goalValue) && goalValue > 0 ? Math.round(goalValue) : DEFAULT_DAILY_GOAL,
        reminder: {
          enabled: all[SETTINGS_KEYS.reminderEnabled] === 'true',
          hour: Number.isFinite(hourValue) && hourValue >= 0 && hourValue <= 23 ? Math.round(hourValue) : DEFAULT_REMINDER_HOUR,
          minute:
            Number.isFinite(minuteValue) && minuteValue >= 0 && minuteValue <= 59
              ? Math.round(minuteValue)
              : DEFAULT_REMINDER_MINUTE,
          notificationId: all[SETTINGS_KEYS.reminderId] ?? null,
        },
      });
    } catch {
      set({ hydrated: true });
    }
  },

  async setThemeMode(mode) {
    set({ themeMode: mode });
    const { settings } = getRepositories();
    await settings.set(SETTINGS_KEYS.themeMode, mode);
  },

  async setDailyGoal(goal) {
    const safe = Math.min(500, Math.max(5, Math.round(goal)));
    set({ dailyGoal: safe });
    const { settings } = getRepositories();
    await settings.set(SETTINGS_KEYS.dailyGoal, String(safe));
  },

  async setReminder({ enabled, hour, minute }) {
    const { settings } = getRepositories();
    const current = get().reminder;
    const nextHour = hour ?? current.hour;
    const nextMinute = minute ?? current.minute;

    await cancelReminder(current.notificationId);

    if (!enabled) {
      set({ reminder: { enabled: false, hour: nextHour, minute: nextMinute, notificationId: null } });
      await settings.setMany({
        [SETTINGS_KEYS.reminderEnabled]: 'false',
        [SETTINGS_KEYS.reminderHour]: String(nextHour),
        [SETTINGS_KEYS.reminderMinute]: String(nextMinute),
        [SETTINGS_KEYS.reminderId]: '',
      });
      return { ok: true };
    }

    const permission = await requestNotificationPermission();
    if (permission !== 'granted') {
      set({ reminder: { enabled: false, hour: nextHour, minute: nextMinute, notificationId: null } });
      await settings.setMany({
        [SETTINGS_KEYS.reminderEnabled]: 'false',
        [SETTINGS_KEYS.reminderHour]: String(nextHour),
        [SETTINGS_KEYS.reminderMinute]: String(nextMinute),
        [SETTINGS_KEYS.reminderId]: '',
      });
      return { ok: false, message: 'Notification permission was denied. Memorix still works without reminders.' };
    }

    try {
      const scheduled = await scheduleDailyReminder(nextHour, nextMinute);
      set({
        reminder: {
          enabled: true,
          hour: scheduled.hour,
          minute: scheduled.minute,
          notificationId: scheduled.notificationId,
        },
      });
      await settings.setMany({
        [SETTINGS_KEYS.reminderEnabled]: 'true',
        [SETTINGS_KEYS.reminderHour]: String(scheduled.hour),
        [SETTINGS_KEYS.reminderMinute]: String(scheduled.minute),
        [SETTINGS_KEYS.reminderId]: scheduled.notificationId,
      });
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        message: error instanceof Error ? error.message : 'Could not schedule the reminder.',
      };
    }
  },
}));
