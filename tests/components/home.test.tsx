/* eslint-disable import/first -- jest.mock() must be declared before importing mocked modules. */
import { render, screen } from '@testing-library/react-native';

jest.mock('expo-router', () => {
  const React = jest.requireActual('react');
  return {
    useRouter: () => ({ push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() }),
    useFocusEffect: (callback: () => void | (() => void)) => {
      React.useEffect(callback, [callback]);
    },
  };
});

jest.mock('@/services/notifications', () => ({
  ensureNotificationChannel: async () => undefined,
  getNotificationPermission: async () => 'granted',
  requestNotificationPermission: async () => 'granted',
  scheduleDailyReminder: async (hour: number, minute: number) => ({ notificationId: 'test', hour, minute }),
  cancelReminder: async () => undefined,
  cancelAllReminders: async () => undefined,
  listScheduledReminders: async () => [],
}));

jest.mock('@/database/client', () => ({
  getRepositories: () => ({
    stats: {
      overview: async () => ({
        deckCount: 1,
        cardCount: 24,
        dueCount: 5,
        newCount: 3,
        reviewedToday: 7,
        correctToday: 6,
        totalReviews: 40,
        totalCorrect: 32,
        streak: 4,
        longestStreak: 9,
        activeDays: 12,
      }),
      dailyActivity: async () => [],
    },
    decks: {
      list: async () => [
        {
          id: 'deck_1',
          name: 'Biology',
          description: 'Cells',
          color: '#1F3A5F',
          createdAt: 1778831400000,
          updatedAt: 1778831400000,
          cardCount: 24,
          dueCount: 5,
          newCount: 3,
          studiedCount: 10,
          lastStudiedAt: 1778831400000,
        },
      ],
    },
  }),
}));

import HomeScreen from '../../app/(tabs)/home';
import { ThemeProvider } from '@/theme/ThemeProvider';

describe('home dashboard', () => {
  it('renders the hero, goal ring and recent decks', async () => {
    await render(
      <ThemeProvider>
        <HomeScreen />
      </ThemeProvider>,
    );

    expect(await screen.findByText('cards due')).toBeTruthy();
    expect(screen.getByText('5')).toBeTruthy();
    expect(screen.getByText('7/20')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Start review' })).toBeTruthy();
    expect(screen.getByText('Biology')).toBeTruthy();
    expect(screen.getByText('24 cards')).toBeTruthy();
    expect(screen.getByText('Day streak')).toBeTruthy();
  });
});
