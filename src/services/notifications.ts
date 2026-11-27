import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';
import { REMINDER_CHANNEL_ID } from '@/constants/settings';

/**
 * Local-only notifications. No backend, no push token: everything is scheduled
 * on the device by the Android alarm manager.
 */

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
    name: 'Study reminders',
    importance: AndroidImportance.DEFAULT,
    description: 'Daily review reminder',
    sound: null,
    enableVibrate: false,
  });
}

export type PermissionState = 'granted' | 'denied' | 'undetermined';

export async function getNotificationPermission(): Promise<PermissionState> {
  const settings = await Notifications.getPermissionsAsync();
  if (settings.granted) return 'granted';
  if (settings.status === 'denied') return 'denied';
  return 'undetermined';
}

export async function requestNotificationPermission(): Promise<PermissionState> {
  const current = await getNotificationPermission();
  if (current === 'granted') return 'granted';
  const result = await Notifications.requestPermissionsAsync();
  return result.granted ? 'granted' : 'denied';
}

export interface ScheduledReminder {
  notificationId: string;
  hour: number;
  minute: number;
}

export async function scheduleDailyReminder(hour: number, minute: number): Promise<ScheduledReminder> {
  await ensureNotificationChannel();

  const safeHour = Math.min(23, Math.max(0, Math.round(hour)));
  const safeMinute = Math.min(59, Math.max(0, Math.round(minute)));

  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Time to review',
      body: 'Your cards are waiting. A few minutes is enough.',
      sound: false,
      data: { screen: 'review' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: safeHour,
      minute: safeMinute,
      channelId: REMINDER_CHANNEL_ID,
    },
  });

  return { notificationId, hour: safeHour, minute: safeMinute };
}

export async function cancelReminder(notificationId: string | null): Promise<void> {
  if (!notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // The notification may already be gone (e.g. after a reinstall).
  }
}

export async function cancelAllReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

export async function listScheduledReminders(): Promise<Notifications.NotificationRequest[]> {
  return Notifications.getAllScheduledNotificationsAsync();
}
