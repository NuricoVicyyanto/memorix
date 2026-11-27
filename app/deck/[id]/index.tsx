import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import {
  ActionSheet,
  AppText,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  ProgressBar,
  Screen,
  ScreenHeader,
  TextField,
} from '@/components/ui';
import { FlashcardRow } from '@/components/FlashcardRow';
import { getRepositories } from '@/database/client';
import { useQuery } from '@/hooks/useQuery';
import { useTheme } from '@/theme/ThemeProvider';

export default function DeckDetailScreen() {
  const theme = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const deckId = typeof params.id === 'string' ? params.id : '';

  const [search, setSearch] = useState('');
  const [menuVisible, setMenuVisible] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const query = useQuery(async () => {
    const repos = getRepositories();
    const [deck, cards] = await Promise.all([repos.decks.get(deckId), repos.flashcards.listByDeck(deckId)]);
    return { deck, cards };
  }, [deckId]);

  const cards = useMemo(() => {
    const all = query.data?.cards ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return all;
    return all.filter(
      (card) =>
        card.front.toLowerCase().includes(term) ||
        card.back.toLowerCase().includes(term) ||
        card.tags.some((tag) => tag.includes(term)),
    );
  }, [query.data?.cards, search]);

  const deck = query.data?.deck;
  const progress = deck && deck.cardCount > 0 ? deck.studiedCount / deck.cardCount : 0;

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
      <ScreenHeader
        title={deck?.name ?? 'Deck'}
        subtitle={deck ? `${deck.cardCount} ${deck.cardCount === 1 ? 'card' : 'cards'}` : undefined}
        onBack={() => router.back()}
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Deck options"
            onPress={() => setMenuVisible(true)}
            hitSlop={10}
            style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}
          >
            <Ionicons name="ellipsis-horizontal" size={20} color={theme.colors.text} />
          </Pressable>
        }
      />

      {query.loading && !query.data ? (
        <LoadingState />
      ) : query.error ? (
        <ErrorState message={query.error} onRetry={query.refresh} />
      ) : !deck ? (
        <EmptyState
          icon="alert-circle-outline"
          title="Deck not found"
          description="It may have been deleted."
          actionLabel="Back to library"
          onAction={() => {
            router.dismissAll();
            router.replace('/(tabs)/library');
          }}
        />
      ) : (
        <View style={{ flex: 1 }}>
          <ScrollView
            contentContainerStyle={{
              padding: theme.spacing.lg,
              paddingBottom: theme.spacing.xxl * 2,
              gap: theme.spacing.lg,
            }}
            refreshControl={
              <RefreshControl refreshing={query.loading} onRefresh={query.refresh} tintColor={theme.colors.primary} />
            }
            showsVerticalScrollIndicator={false}
          >
            <Card style={{ gap: 10 }}>
              {deck.description ? (
                <AppText variant="caption" tone="secondary" numberOfLines={2}>
                  {deck.description}
                </AppText>
              ) : null}
              <ProgressBar value={progress} color={deck.color} accessibilityLabel="Deck progress" />
              <View style={styles.statsRow}>
                <MiniStat label="Cards" value={deck.cardCount} />
                <MiniStat label="Due" value={deck.dueCount} tone={deck.dueCount > 0 ? 'warning' : 'default'} />
                <MiniStat label="New" value={deck.newCount} tone={deck.newCount > 0 ? 'primary' : 'default'} />
              </View>
              {deck.dueCount > 0 ? (
                <Button
                  label={`Review ${deck.dueCount} due`}
                  icon="play"
                  onPress={() => router.push(`/review/session?deckId=${encodeURIComponent(deck.id)}`)}
                />
              ) : deck.cardCount > 0 ? (
                <AppText variant="micro" tone="success">
                  Done for today.
                </AppText>
              ) : null}
            </Card>

            {deck.cardCount > 0 ? (
              <TextField
                value={search}
                onChangeText={setSearch}
                placeholder="Search cards"
                accessibilityLabel="Search cards"
                autoCorrect={false}
              />
            ) : null}

            {deck.cardCount === 0 ? (
              <EmptyState
                compact
                icon="layers-outline"
                title="No cards yet"
                description="Add your first card."
                actionLabel="Add card"
                onAction={() => router.push(`/deck/${deck.id}/card/new`)}
              />
            ) : cards.length === 0 ? (
              <EmptyState
                compact
                icon="search-outline"
                title="No results"
                description="Try a different search."
                secondaryLabel="Clear"
                onSecondary={() => setSearch('')}
              />
            ) : (
              <View style={{ gap: theme.spacing.md }}>
                <AppText variant="micro" tone="muted">
                  {cards.length} {cards.length === 1 ? 'card' : 'cards'}
                </AppText>
                {cards.map((card) => (
                  <FlashcardRow
                    key={card.id}
                    card={card}
                    onPress={() => router.push(`/deck/${deckId}/card/${card.id}`)}
                  />
                ))}
              </View>
            )}
          </ScrollView>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add card"
            onPress={() => router.push(`/deck/${deckId}/card/new`)}
            style={({ pressed }) => ({
              position: 'absolute',
              right: theme.spacing.lg,
              bottom: theme.spacing.xl,
              width: 52,
              height: 52,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 26,
              backgroundColor: theme.colors.primary,
              opacity: pressed ? 0.85 : 1,
              shadowColor: '#000',
              shadowOpacity: 0.18,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 4 },
              elevation: 4,
            })}
          >
            <Ionicons name="add" size={26} color={theme.colors.textOnPrimary} />
          </Pressable>
        </View>
      )}

      <ActionSheet
        visible={menuVisible}
        title={deck?.name}
        options={[
          {
            label: 'Add card',
            icon: 'add-circle-outline',
            onPress: () => router.push(`/deck/${deckId}/card/new`),
          },
          {
            label: 'Edit deck',
            icon: 'create-outline',
            onPress: () => router.push(`/deck/${deckId}/edit`),
          },
          {
            label: 'Delete deck',
            icon: 'trash-outline',
            destructive: true,
            onPress: () => setConfirmDelete(true),
          },
        ]}
        onClose={() => setMenuVisible(false)}
      />

      <ConfirmDialog
        visible={confirmDelete}
        title="Delete deck?"
        message={`This removes the deck and its ${deck?.cardCount ?? 0} cards. Review history will be lost.`}
        confirmLabel="Delete deck"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </Screen>
  );
}

function MiniStat({
  label,
  value,
  tone = 'default',
}: {
  label: string;
  value: number;
  tone?: 'default' | 'warning' | 'primary';
}) {
  const theme = useTheme();
  const color = tone === 'warning' ? theme.colors.warning : tone === 'primary' ? theme.colors.primary : theme.colors.text;
  return (
    <View style={{ flex: 1 }}>
      <AppText variant="heading" style={{ color }}>
        {value}
      </AppText>
      <AppText variant="micro" tone="muted">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  statsRow: { flexDirection: 'row', gap: 8, marginTop: 2 },
});
