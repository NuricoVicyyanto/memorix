import { useLocalSearchParams, useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { AppText, Screen, ScreenHeader } from '@/components/ui';
import { FlashcardForm } from '@/features/flashcards/FlashcardForm';
import { getRepositories } from '@/database/client';
import { useTheme } from '@/theme/ThemeProvider';

export default function NewFlashcardScreen() {
  const theme = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const deckId = typeof params.id === 'string' ? params.id : '';

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <ScreenHeader title="New card" onBack={() => router.back()} />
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
            submitLabel="Save card"
            onSubmit={async (input) => {
              await getRepositories().flashcards.create(deckId, input);
              router.back();
            }}
          />
          <AppText variant="micro" tone="muted" align="center" style={{ marginTop: theme.spacing.lg }}>
            New cards are ready to review right away.
          </AppText>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
