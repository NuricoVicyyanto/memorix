/* eslint-disable import/first -- jest.mock() must be declared before importing mocked modules. */
import { fireEvent, render, screen } from '@testing-library/react-native';

const mockBack = jest.fn();
const mockListDue = jest.fn();
const mockSubmit = jest.fn();

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({}),
  useRouter: () => ({ back: mockBack, push: jest.fn(), replace: jest.fn() }),
}));

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(async () => undefined),
  impactAsync: jest.fn(async () => undefined),
  ImpactFeedbackStyle: { Light: 'light' },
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

jest.mock('@/database/client', () => ({
  getRepositories: () => ({
    flashcards: { listDue: mockListDue },
    reviews: { submit: mockSubmit },
  }),
}));

import ReviewSessionScreen from '../../app/review/session';

const dueCard = {
  id: 'card_1',
  deckId: 'deck_1',
  front: 'Apa itu sel?',
  back: 'Unit terkecil kehidupan',
  notes: 'Catatan tambahan',
  tags: ['biologi'],
  createdAt: 1778831400000,
  updatedAt: 1778831400000,
  deckName: 'Biologi',
  deckColor: '#1F3A5F',
  scheduling: {
    repetitions: 0,
    easeFactor: 2.5,
    intervalDays: 0,
    reviewCount: 0,
    correctCount: 0,
    lastReviewedAt: null,
    nextReviewAt: null,
  },
};

beforeEach(() => {
  mockBack.mockClear();
  mockListDue.mockReset();
  mockSubmit.mockReset();
  mockListDue.mockResolvedValue([dueCard]);
  mockSubmit.mockImplementation(async (_cardId: string, grade: string) => ({
    card: dueCard,
    grade,
    previousIntervalDays: 0,
    newIntervalDays: 1,
    nextReviewAt: '2026-05-16',
    reviewedAt: 1778831400000,
    quality: grade === 'good' ? 4 : 0,
  }));
});

describe('review session workflow', () => {
  it('reveals the answer, records the evaluation and shows the summary', async () => {
    await render(<ReviewSessionScreen />);

    expect(await screen.findByText('Apa itu sel?')).toBeTruthy();
    expect(screen.getAllByText('Biologi').length).toBeGreaterThan(0);
    expect(screen.queryByText('Unit terkecil kehidupan')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Show answer' }));

    expect(screen.getByText('Unit terkecil kehidupan')).toBeTruthy();
    expect(screen.getByText('Catatan tambahan')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: /^Good/ }));

    expect(await screen.findByText('Session complete')).toBeTruthy();
    expect(mockSubmit).toHaveBeenCalledWith('card_1', 'good');
    expect(screen.getByText('Reviewed')).toBeTruthy();
    expect(screen.getByText('Remembered')).toBeTruthy();
    expect(screen.getByText('Practice again')).toBeTruthy();
    expect(screen.getByText(/Next review/)).toBeTruthy();
  });

  it('shows an empty state when nothing is due', async () => {
    mockListDue.mockResolvedValue([]);
    await render(<ReviewSessionScreen />);

    expect(await screen.findByText('Nothing due')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(mockBack).toHaveBeenCalled();
  });

  it('keeps the user in the session when saving fails', async () => {
    mockSubmit.mockRejectedValue(new Error('Database sedang sibuk.'));
    await render(<ReviewSessionScreen />);

    await screen.findByText('Apa itu sel?');
    await fireEvent.press(screen.getByRole('button', { name: 'Show answer' }));
    await fireEvent.press(screen.getByRole('button', { name: /^Good/ }));

    expect(await screen.findByText('Database sedang sibuk.')).toBeTruthy();
    expect(screen.queryByText('Session complete')).toBeNull();
  });
});
