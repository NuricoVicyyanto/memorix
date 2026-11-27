import { useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Screen, ScreenHeader } from '@/components/ui';
import { DeckForm } from '@/features/decks/DeckForm';
import { getRepositories } from '@/database/client';
import { useTheme } from '@/theme/ThemeProvider';

export default function NewDeckScreen() {
  const theme = useTheme();
  const router = useRouter();

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <ScreenHeader title="New deck" onBack={() => router.back()} />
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
            submitLabel="Create deck"
            onSubmit={async (input) => {
              const deck = await getRepositories().decks.create(input);
              router.replace(`/deck/${deck.id}`);
            }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
