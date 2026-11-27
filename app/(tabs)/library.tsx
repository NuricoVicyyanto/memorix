import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import {
  ActionSheet,
  AppText,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  TextField,
} from '@/components/ui';
import { DeckCard } from '@/components/DeckCard';
import { getRepositories } from '@/database/client';
import { useQuery } from '@/hooks/useQuery';
import { useTheme } from '@/theme/ThemeProvider';
import type { DeckWithStats } from '@/types/domain';

export default function LibraryScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [menuDeck, setMenuDeck] = useState<DeckWithStats | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeckWithStats | null>(null);
  const [deleting, setDeleting] = useState(false);

  const query = useQuery(async () => getRepositories().decks.list(), []);

  const decks = useMemo(() => {
    const all = query.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return all;
    return all.filter(
      (deck) => deck.name.toLowerCase().includes(term) || deck.description.toLowerCase().includes(term),
    );
  }, [query.data, search]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await getRepositories().decks.delete(deleteTarget.id);
      setDeleteTarget(null);
      query.refresh();
    } finally {
      setDeleting(false);
    }
  };

  const totalCards = (query.data ?? []).reduce((sum, deck) => sum + deck.cardCount, 0);

  return (
    <Screen>
      <View style={[styles.header, { paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.md }]}>
        <View style={{ flex: 1 }}>
          <AppText variant="title">Library</AppText>
          <AppText variant="micro" tone="muted">
            {query.data ? `${query.data.length} decks · ${totalCards} cards` : ' '}
          </AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="New deck"
          onPress={() => router.push('/deck/new')}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
            paddingHorizontal: 14,
            height: 40,
            borderRadius: theme.radius.pill,
            backgroundColor: theme.colors.primary,
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <Ionicons name="add" size={18} color={theme.colors.textOnPrimary} />
          <AppText variant="caption" style={{ color: theme.colors.textOnPrimary }}>
            New
          </AppText>
        </Pressable>
      </View>

      <View style={{ paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.md, paddingBottom: theme.spacing.sm }}>
        <TextField
          value={search}
          onChangeText={setSearch}
          placeholder="Search decks"
          accessibilityLabel="Search decks"
          returnKeyType="search"
          autoCorrect={false}
        />
      </View>

      {query.loading && !query.data ? (
        <LoadingState />
      ) : query.error ? (
        <ErrorState message={query.error} onRetry={query.refresh} />
      ) : (query.data?.length ?? 0) === 0 ? (
        <EmptyState
          icon="albums-outline"
          title="No decks yet"
          description="Create a deck and add a few cards."
          actionLabel="New deck"
          onAction={() => router.push('/deck/new')}
        />
      ) : decks.length === 0 ? (
        <EmptyState
          icon="search-outline"
          title="No results"
          description="Try a different search."
          secondaryLabel="Clear"
          onSecondary={() => setSearch('')}
        />
      ) : (
        <ScrollView
          contentContainerStyle={{
            padding: theme.spacing.lg,
            paddingTop: theme.spacing.sm,
            paddingBottom: theme.spacing.xxl * 2,
            gap: theme.spacing.md,
          }}
          refreshControl={
            <RefreshControl refreshing={query.loading} onRefresh={query.refresh} tintColor={theme.colors.primary} />
          }
          showsVerticalScrollIndicator={false}
        >
          {decks.map((deck) => (
            <DeckCard
              key={deck.id}
              deck={deck}
              onPress={() => router.push(`/deck/${deck.id}`)}
              onLongPress={() => setMenuDeck(deck)}
              onMenu={() => setMenuDeck(deck)}
            />
          ))}
        </ScrollView>
      )}

      <ActionSheet
        visible={menuDeck !== null}
        title={menuDeck?.name}
        options={
          menuDeck
            ? [
                {
                  label: 'Open',
                  icon: 'open-outline',
                  onPress: () => router.push(`/deck/${menuDeck.id}`),
                },
                {
                  label: 'Edit',
                  icon: 'create-outline',
                  onPress: () => router.push(`/deck/${menuDeck.id}/edit`),
                },
                {
                  label: 'Delete',
                  icon: 'trash-outline',
                  destructive: true,
                  onPress: () => setDeleteTarget(menuDeck),
                },
              ]
            : []
        }
        onClose={() => setMenuDeck(null)}
      />

      <ConfirmDialog
        visible={deleteTarget !== null}
        title="Delete deck?"
        message={`This removes the deck and its ${deleteTarget?.cardCount ?? 0} cards. Review history will be lost.`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
