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
import { DeckForm } from '@/features/decks/DeckForm';
import { getRepositories } from '@/database/client';
import { useQuery } from '@/hooks/useQuery';
import { useTheme } from '@/theme/ThemeProvider';

export default function EditDeckScreen() {
  const theme = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const deckId = typeof params.id === 'string' ? params.id : '';
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const query = useQuery(async () => getRepositories().decks.get(deckId), [deckId]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await getRepositories().decks.delete(deckId);
      setConfirmDelete(false);
      router.dismissAll();
      router.replace('/(tabs)/library');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <ScreenHeader title="Edit deck" onBack={() => router.back()} />
      {query.loading && !query.data ? (
        <LoadingState />
      ) : query.error ? (
        <ErrorState message={query.error} onRetry={query.refresh} />
      ) : !query.data ? (
        <ErrorState message="Deck not found." onRetry={query.refresh} />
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
            <DeckForm
              initial={{ name: query.data.name, description: query.data.description, color: query.data.color }}
              submitLabel="Save changes"
              onSubmit={async (input) => {
                await getRepositories().decks.update(deckId, input);
                router.back();
              }}
              onDelete={() => setConfirmDelete(true)}
            />
            <AppText variant="micro" tone="muted" align="center" style={{ marginTop: theme.spacing.lg }}>
              Deleting a deck also removes its cards and history.
            </AppText>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      <ConfirmDialog
        visible={confirmDelete}
        title="Delete deck?"
        message="This removes the deck, its cards and review history."
        confirmLabel="Delete deck"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </Screen>
  );
}
