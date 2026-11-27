/* eslint-disable import/first -- jest.mock() must be declared before importing mocked modules. */
import { fireEvent, render, screen } from '@testing-library/react-native';

jest.mock('@/database/client', () => ({
  getRepositories: () => ({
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
}));

jest.mock('@/services/notifications', () => ({
  ensureNotificationChannel: async () => undefined,
  getNotificationPermission: async () => 'granted',
  requestNotificationPermission: async () => 'granted',
  scheduleDailyReminder: async (hour: number, minute: number) => ({ notificationId: 'test', hour, minute }),
  cancelReminder: async () => undefined,
  cancelAllReminders: async () => undefined,
  listScheduledReminders: async () => [],
}));

import { EmptyState } from '@/components/ui';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { useSettingsStore } from '@/store/settingsStore';

describe('EmptyState', () => {
  it('renders the title, description and action', async () => {
    const onAction = jest.fn();
    await render(
      <ThemeProvider>
        <EmptyState
          title="No decks yet"
          description="Create a deck to get started."
          actionLabel="New deck"
          onAction={onAction}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText('No decks yet')).toBeTruthy();
    expect(screen.getByText('Create a deck to get started.')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'New deck' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('hides the action when no handler is provided', async () => {
    await render(
      <ThemeProvider>
        <EmptyState title="No data" />
      </ThemeProvider>,
    );
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('theme provider', () => {
  it('renders with a forced dark theme', async () => {
    useSettingsStore.setState({ themeMode: 'dark' });
    await render(
      <ThemeProvider>
        <EmptyState title="Dark mode" />
      </ThemeProvider>,
    );
    expect(screen.getByText('Dark mode')).toBeTruthy();
    useSettingsStore.setState({ themeMode: 'system' });
  });
});
