/* eslint-disable import/first -- jest.mock() must be declared before importing mocked modules. */
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

jest.mock('@/services/notifications', () => ({
  ensureNotificationChannel: async () => undefined,
  getNotificationPermission: async () => 'granted',
  requestNotificationPermission: async () => 'granted',
  scheduleDailyReminder: async (hour: number, minute: number) => ({ notificationId: 'test', hour, minute }),
  cancelReminder: async () => undefined,
  cancelAllReminders: async () => undefined,
  listScheduledReminders: async () => [],
}));

jest.mock('@/database/client', () => {
  const emptyOverview = {
    deckCount: 0,
    cardCount: 0,
    dueCount: 0,
    newCount: 0,
    reviewedToday: 0,
    correctToday: 0,
    totalReviews: 0,
    totalCorrect: 0,
    streak: 0,
    longestStreak: 0,
    activeDays: 0,
  };

  return {
    getRepositories: () => ({
      stats: {
        overview: async () => emptyOverview,
        dailyActivity: async () => [],
        deckProgress: async () => [],
      },
      decks: { list: async () => [], get: async () => null },
      reviews: { history: async () => [] },
      settings: {
        get: async () => null,
        getAll: async () => ({}),
        set: async () => undefined,
        setMany: async () => undefined,
        remove: async () => undefined,
        getBoolean: async (_key: string, fallback: boolean) => fallback,
        getNumber: async (_key: string, fallback: number) => fallback,
      },
    }),
  };
});

import TabsLayout from '../../app/(tabs)/_layout';
import HomeScreen from '../../app/(tabs)/home';
import LibraryScreen from '../../app/(tabs)/library';
import ReviewScreen from '../../app/(tabs)/review';
import InsightsScreen from '../../app/(tabs)/insights';

describe('tab navigation and empty states', () => {
  it('navigates between all four tabs and shows friendly empty states', async () => {
    await renderRouter(
      {
        '(tabs)/_layout': TabsLayout,
        '(tabs)/home': HomeScreen,
        '(tabs)/library': LibraryScreen,
        '(tabs)/review': ReviewScreen,
        '(tabs)/insights': InsightsScreen,
      },
      { initialUrl: '/(tabs)/home' },
    );

    expect(await screen.findByText('Start your first deck')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: /Library/ }));
    expect(await screen.findByText('No decks yet')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: /Review/ }));
    expect(await screen.findByText('Nothing to review')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: /Insights/ }));
    expect(await screen.findByText('No data yet')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: /Home/ }));
    expect(await screen.findByText('Start your first deck')).toBeTruthy();
  });
});
