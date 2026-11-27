import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import {
  AppText,
  ConfirmDialog,
  ErrorState,
  LoadingState,
  Screen,
  ScreenHeader,
} from '@/components/ui';
import { FlashcardForm } from '@/features/flashcards/FlashcardForm';
import { getRepositories } from '@/database/client';
import { useQuery } from '@/hooks/useQuery';
import { useTheme } from '@/theme/ThemeProvider';
import { formatShortDate } from '@/utils/date';

export default function EditFlashcardScreen() {
  const theme = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string; cardId: string }>();
  const cardId = typeof params.cardId === 'string' ? params.cardId : '';
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const query = useQuery(async () => getRepositories().flashcards.get(cardId), [cardId]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await getRepositories().flashcards.delete(cardId);
      setConfirmDelete(false);
      router.back();
    } finally {
      setDeleting(false);
    }
  };

  const card = query.data;

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <ScreenHeader title="Edit card" onBack={() => router.back()} />
      {query.loading && !card ? (
        <LoadingState />
      ) : query.error ? (
        <ErrorState message={query.error} onRetry={query.refresh} />
      ) : !card ? (
        <ErrorState message="Card not found." onRetry={query.refresh} />
      ) : (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={12}
        >
          <ScrollView
            contentContainerStyle={{ padding: theme.spacing.lg, paddingBottom: theme.spacing.xxl }}
            keyboardShouldPersistTaps="handled"
          >
            <FlashcardForm
              initial={{ front: card.front, back: card.back, notes: card.notes, tags: card.tags }}
              submitLabel="Save changes"
              onSubmit={async (input) => {
                await getRepositories().flashcards.update(cardId, input);
                router.back();
              }}
              onDelete={() => setConfirmDelete(true)}
            />
            <AppText variant="micro" tone="muted" align="center" style={{ marginTop: theme.spacing.lg }}>
              Reviewed {card.scheduling.reviewCount} times · created {formatShortDate(card.createdAt)}
            </AppText>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      <ConfirmDialog
        visible={confirmDelete}
        title="Delete card?"
        message="This card and its review history will be deleted."
        confirmLabel="Delete card"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </Screen>
  );
}
