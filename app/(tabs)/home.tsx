import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import {
  AppText,
  Card,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingState,
  ProgressRing,
  Screen,
  SectionHeader,
} from '@/components/ui';
import { DeckCard } from '@/components/DeckCard';
import { Logo } from '@/components/brand/Logo';
import { getRepositories } from '@/database/client';
import { useQuery } from '@/hooks/useQuery';
import { useSettingsStore } from '@/store/settingsStore';
import { useTheme } from '@/theme/ThemeProvider';
import { formatShortDate, formatWeekdayShort } from '@/utils/date';
import { greeting } from '@/utils/greeting';

export default function HomeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const dailyGoal = useSettingsStore((state) => state.dailyGoal);

  const query = useQuery(async () => {
    const repos = getRepositories();
    const [overview, decks, activity] = await Promise.all([
      repos.stats.overview(),
      repos.decks.list(),
      repos.stats.dailyActivity(7),
    ]);
    return { overview, decks, activity };
  }, []);

  const recentDecks = useMemo(() => {
    return (query.data?.decks ?? [])
      .filter((deck) => deck.lastStudiedAt !== null)
      .sort((a, b) => (b.lastStudiedAt ?? 0) - (a.lastStudiedAt ?? 0))
      .slice(0, 3);
  }, [query.data]);

  const overview = query.data?.overview;
  const goalProgress = overview ? Math.min(1, overview.reviewedToday / Math.max(1, dailyGoal)) : 0;
  const goalDone = goalProgress >= 1;

  return (
    <Screen>
      <View style={[styles.header, { paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.md }]}>
        <Logo size={42} />
        <View style={{ flex: 1, gap: 1 }}>
          <AppText variant="title">{greeting()}</AppText>
          <AppText variant="micro" tone="muted">
            {formatShortDate(new Date())}
          </AppText>
        </View>
        <IconButton icon="settings-outline" accessibilityLabel="Settings" onPress={() => router.push('/settings')} />
      </View>

      {query.loading && !query.data ? (
        <LoadingState />
      ) : query.error ? (
        <ErrorState message={query.error} onRetry={query.refresh} />
      ) : !overview ? (
        <LoadingState />
      ) : overview.deckCount === 0 ? (
        <View style={{ flex: 1, padding: theme.spacing.lg }}>
          <EmptyState
            icon="sparkles-outline"
            title="Start your first deck"
            description="Create a deck and add a few cards."
            actionLabel="Create deck"
            onAction={() => router.push('/deck/new')}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: theme.spacing.lg, paddingBottom: theme.spacing.xxl, gap: theme.spacing.lg }}
          refreshControl={
            <RefreshControl refreshing={query.loading} onRefresh={query.refresh} tintColor={theme.colors.primary} />
          }
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            <LinearGradient
              colors={['#2C537C', '#1B3550', '#132538']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <View style={styles.orbLarge} />
              <View style={styles.orbSmall} />
              <View style={styles.ringOutline} />
            </View>

            <View style={styles.heroRow}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="micro" style={{ color: 'rgba(255,255,255,0.62)', letterSpacing: 1.2 }}>
                  {overview.dueCount > 0 ? 'TODAY' : 'ALL DONE'}
                </AppText>
                {overview.dueCount > 0 ? (
                  <>
                    <AppText style={styles.heroNumber}>{overview.dueCount}</AppText>
                    <AppText variant="caption" style={{ color: 'rgba(255,255,255,0.75)' }}>
                      {overview.dueCount === 1 ? 'card due' : 'cards due'}
                    </AppText>
                  </>
                ) : (
                  <View style={{ gap: 4, marginTop: 6 }}>
                    <Ionicons name="checkmark-circle" size={30} color="#8FD3AE" />
                    <AppText variant="bodyStrong" style={{ color: '#FFFFFF' }}>
                      All caught up
                    </AppText>
                    <AppText variant="micro" style={{ color: 'rgba(255,255,255,0.65)' }}>
                      Come back tomorrow
                    </AppText>
                  </View>
                )}
              </View>

              <ProgressRing
                size={88}
                strokeWidth={7}
                progress={goalProgress}
                color={goalDone ? '#8FD3AE' : '#9DBBE0'}
                accessibilityLabel={`Daily goal ${overview.reviewedToday} of ${dailyGoal}`}
              >
                <AppText variant="bodyStrong" style={{ color: '#FFFFFF' }}>
                  {overview.reviewedToday}/{dailyGoal}
                </AppText>
                <AppText variant="micro" style={{ color: 'rgba(255,255,255,0.6)', fontSize: 9 }}>
                  GOAL
                </AppText>
              </ProgressRing>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={overview.dueCount > 0 ? 'Start review' : 'Open library'}
              onPress={() =>
                overview.dueCount > 0 ? router.push('/review/session') : router.push('/(tabs)/library')
              }
              style={({ pressed }) => [styles.heroCta, { opacity: pressed ? 0.85 : 1 }]}
            >
              <Ionicons
                name={overview.dueCount > 0 ? 'play' : 'albums-outline'}
                size={15}
                color={theme.colors.primary}
              />
              <AppText variant="bodyStrong" style={{ color: theme.colors.primary }}>
                {overview.dueCount > 0 ? 'Start review' : 'Open library'}
              </AppText>
            </Pressable>
          </View>

          <Card padded={false} style={styles.statsCard}>
            <View style={styles.statItem}>
              <AppText variant="heading">{overview.deckCount}</AppText>
              <AppText variant="micro" tone="muted">
                Decks
              </AppText>
            </View>
            <View style={[styles.statDivider, { backgroundColor: theme.colors.border }]} />
            <View style={styles.statItem}>
              <AppText variant="heading">{overview.cardCount}</AppText>
              <AppText variant="micro" tone="muted">
                Cards
              </AppText>
            </View>
            <View style={[styles.statDivider, { backgroundColor: theme.colors.border }]} />
            <View style={styles.statItem}>
              <AppText variant="heading" style={{ color: theme.colors.warning }}>
                {overview.streak}
              </AppText>
              <AppText variant="micro" tone="muted">
                Day streak
              </AppText>
            </View>
          </Card>

          {recentDecks.length > 0 ? (
            <View style={{ gap: theme.spacing.md }}>
              <SectionHeader title="Recent decks" actionLabel="See all" onAction={() => router.push('/(tabs)/library')} />
              {recentDecks.map((deck) => (
                <DeckCard key={deck.id} deck={deck} onPress={() => router.push(`/deck/${deck.id}`)} />
              ))}
            </View>
          ) : null}

          <View style={{ gap: theme.spacing.md }}>
            <SectionHeader title="This week" />
            <Card>
              <WeekBars activity={query.data?.activity ?? []} />
            </Card>
          </View>
        </ScrollView>
      )}
    </Screen>
  );
}

function WeekBars({ activity }: { activity: { date: string; total: number; correct: number }[] }) {
  const theme = useTheme();
  const max = Math.max(1, ...activity.map((item) => item.total));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 54 }}>
      {activity.map((item) => (
        <View key={item.date} style={styles.weekColumn}>
          <View
            style={{
              width: '100%',
              height: Math.max(3, Math.round((item.total / max) * 30)),
              borderRadius: 3,
              backgroundColor: item.total > 0 ? theme.colors.accent : theme.colors.chartTrack,
            }}
          />
          <AppText variant="micro" tone="muted" style={{ fontSize: 9 }}>
            {formatWeekdayShort(item.date).slice(0, 2)}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  hero: {
    borderRadius: 22,
    padding: 18,
    gap: 16,
    overflow: 'hidden',
    shadowColor: '#0B1725',
    shadowOpacity: 0.16,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroNumber: { fontSize: 46, lineHeight: 50, fontWeight: '700', letterSpacing: -1.5, color: '#FFFFFF' },
  heroCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: '#FBFAF7',
  },
  orbLarge: {
    position: 'absolute',
    top: -70,
    right: -50,
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: 'rgba(157,187,224,0.14)',
  },
  orbSmall: {
    position: 'absolute',
    bottom: -46,
    left: -30,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  ringOutline: {
    position: 'absolute',
    top: 26,
    right: 74,
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  statsCard: { flexDirection: 'row', alignItems: 'center' },
  statItem: { flex: 1, alignItems: 'center', paddingVertical: 14, gap: 1 },
  statDivider: { width: StyleSheet.hairlineWidth, height: 28 },
  weekColumn: { flex: 1, alignItems: 'center', gap: 4, justifyContent: 'flex-end' },
});
