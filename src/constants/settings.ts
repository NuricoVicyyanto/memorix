export const SETTINGS_KEYS = {
  themeMode: 'theme.mode',
  dailyGoal: 'review.dailyGoal',
  reminderEnabled: 'notifications.enabled',
  reminderHour: 'notifications.hour',
  reminderMinute: 'notifications.minute',
  reminderId: 'notifications.id',
  onboardingDone: 'onboarding.done',
} as const;

export const DEFAULT_DAILY_GOAL = 20;
export const DEFAULT_REMINDER_HOUR = 20;
export const DEFAULT_REMINDER_MINUTE = 0;
export const REMINDER_CHANNEL_ID = 'memorix-reminders';

export const DECK_COLORS = [
  '#1F3A5F',
  '#4C7FB8',
  '#3E7C5A',
  '#A9781C',
  '#A8453C',
  '#6B5B95',
  '#2F6F6B',
  '#8A5A44',
] as const;
