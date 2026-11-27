import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import {
  AppText,
  Badge,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  SectionHeader,
} from '@/components/ui';
import { getRepositories } from '@/database/client';
import { useQuery } from '@/hooks/useQuery';
import { useTheme } from '@/theme/ThemeProvider';

export default function ReviewScreen() {
  const theme = useTheme();
  const router = useRouter();

  const query = useQuery(async () => {
    const repos = getRepositories();
    const [overview, decks] = await Promise.all([repos.stats.overview(), repos.decks.list()]);
    return { overview, decks };
  }, []);

  const overview = query.data?.overview;
  const decks = (query.data?.decks ?? []).filter((deck) => deck.cardCount > 0);
  const dueDecks = decks.filter((deck) => deck.dueCount > 0);

  return (
    <Screen>
      <View style={{ paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.md }}>
        <AppText variant="title">Review</AppText>
        <AppText variant="micro" tone="muted">
          {overview ? `${overview.dueCount} due · ${overview.cardCount} cards` : ' '}
        </AppText>
      </View>

      {query.loading && !query.data ? (
        <LoadingState />
      ) : query.error ? (
        <ErrorState message={query.error} onRetry={query.refresh} />
      ) : !overview ? (
        <LoadingState />
      ) : overview.deckCount === 0 ? (
        <EmptyState
          icon="albums-outline"
          title="Nothing to review"
          description="Add cards to a deck first."
          actionLabel="Open library"
          actionIcon="albums-outline"
          onAction={() => router.push('/(tabs)/library')}
        />
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: theme.spacing.lg, paddingBottom: theme.spacing.xxl, gap: theme.spacing.lg }}
          refreshControl={
            <RefreshControl refreshing={query.loading} onRefresh={query.refresh} tintColor={theme.colors.primary} />
          }
          showsVerticalScrollIndicator={false}
        >
          <Card
            padded={false}
            style={{
              overflow: 'hidden',
              borderWidth: overview.dueCount > 0 ? 0 : StyleSheet.hairlineWidth,
              borderColor: theme.colors.border,
            }}
          >
            {overview.dueCount > 0 ? (
              <>
                <LinearGradient
                  colors={['#2C537C', '#1B3550', '#132538']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                  <View style={styles.heroOrb} />
                  <View style={styles.heroRing} />
                </View>
              </>
            ) : null}
            <View style={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: theme.radius.md,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor:
                    overview.dueCount > 0 ? 'rgba(255,255,255,0.16)' : theme.colors.successSoft,
                }}
              >
                <Ionicons
                  name={overview.dueCount > 0 ? 'alarm-outline' : 'checkmark-done-outline'}
                  size={21}
                  color={overview.dueCount > 0 ? theme.colors.textOnPrimary : theme.colors.success}
                />
              </View>
              <View style={{ flex: 1 }}>
                <AppText
                  variant="bodyStrong"
                  style={{ color: overview.dueCount > 0 ? theme.colors.textOnPrimary : theme.colors.text }}
                >
                  {overview.dueCount > 0
                    ? `${overview.dueCount} ${overview.dueCount === 1 ? 'card' : 'cards'} due`
                    : 'All caught up'}
                </AppText>
                <AppText
                  variant="micro"
                  style={{
                    color: overview.dueCount > 0 ? theme.colors.textOnPrimary : theme.colors.textSecondary,
                    opacity: overview.dueCount > 0 ? 0.75 : 1,
                  }}
                >
                  {overview.dueCount > 0 ? `${overview.newCount} new` : 'Come back tomorrow.'}
                </AppText>
              </View>
            </View>

            {overview.dueCount > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Start review"
                onPress={() => router.push('/review/session')}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  paddingVertical: 13,
                  borderRadius: theme.radius.md,
                  backgroundColor: theme.colors.textOnPrimary,
                  opacity: pressed ? 0.85 : 1,
                })}
              >
                <Ionicons name="play" size={15} color={theme.colors.primary} />
                <AppText variant="bodyStrong" style={{ color: theme.colors.primary }}>
                  Start review
                </AppText>
              </Pressable>
            ) : null}
            </View>
          </Card>

          <View style={{ gap: theme.spacing.md }}>
            <SectionHeader title="Decks" actionLabel={dueDecks.length > 0 ? `${dueDecks.length} due` : undefined} />
            {decks.length === 0 ? (
              <Card>
                <AppText variant="caption" tone="secondary">
                  Your decks are empty.
                </AppText>
              </Card>
            ) : (
              decks.map((deck) => {
                const due = deck.dueCount;
                return (
                  <Pressable
                    key={deck.id}
                    disabled={due === 0}
                    accessibilityRole="button"
                    accessibilityLabel={due > 0 ? `Review ${deck.name}, ${due} due` : `${deck.name} done`}
                    onPress={() => router.push(`/review/session?deckId=${encodeURIComponent(deck.id)}`)}
                    style={({ pressed }) => ({ opacity: due === 0 ? 0.55 : pressed ? 0.85 : 1 })}
                  >
                    <Card style={{ gap: 0 }}>
                      <View style={styles.deckRow}>
                        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: deck.color }} />
                        <AppText variant="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>
                          {deck.name}
                        </AppText>
                        <Badge label={due > 0 ? `${due} due` : 'Done'} tone={due > 0 ? 'warning' : 'success'} />
                        <Ionicons name="chevron-forward" size={15} color={theme.colors.textMuted} />
                      </View>
                    </Card>
                  </Pressable>
                );
              })
            )}
          </View>
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  deckRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heroOrb: {
    position: 'absolute',
    top: -60,
    right: -40,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(157,187,224,0.14)',
  },
  heroRing: {
    position: 'absolute',
    bottom: -40,
    right: 40,
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
});
