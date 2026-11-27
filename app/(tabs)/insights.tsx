import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { ActivityChart } from '@/components/ActivityChart';
import {
  AppText,
  Badge,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  ProgressBar,
  Screen,
  SectionHeader,
  StatTile,
} from '@/components/ui';
import { getRepositories } from '@/database/client';
import { useQuery } from '@/hooks/useQuery';
import { useTheme } from '@/theme/ThemeProvider';
import type { Grade } from '@/algorithms/sm2';
import { formatTimestamp } from '@/utils/date';

function qualityToGrade(quality: number): { grade: Grade; label: string } {
  if (quality >= 5) return { grade: 'easy', label: 'Easy' };
  if (quality === 4) return { grade: 'good', label: 'Good' };
  if (quality === 3) return { grade: 'hard', label: 'Hard' };
  return { grade: 'again', label: 'Again' };
}

export default function InsightsScreen() {
  const theme = useTheme();

  const query = useQuery(async () => {
    const repos = getRepositories();
    const [overview, activity, progress, history] = await Promise.all([
      repos.stats.overview(),
      repos.stats.dailyActivity(14),
      repos.stats.deckProgress(),
      repos.reviews.history({ limit: 8 }),
    ]);
    return { overview, activity, progress, history };
  }, []);

  const overview = query.data?.overview;
  const accuracy =
    overview && overview.totalReviews > 0 ? Math.round((overview.totalCorrect / overview.totalReviews) * 100) : 0;

  return (
    <Screen>
      <View style={{ paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.md }}>
        <AppText variant="title">Insights</AppText>
      </View>

      {query.loading && !query.data ? (
        <LoadingState />
      ) : query.error ? (
        <ErrorState message={query.error} onRetry={query.refresh} />
      ) : !overview ? (
        <LoadingState />
      ) : overview.totalReviews === 0 && overview.cardCount === 0 ? (
        <EmptyState
          icon="stats-chart-outline"
          title="No data yet"
          description="Review a few cards to see your progress."
        />
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: theme.spacing.lg, paddingBottom: theme.spacing.xxl, gap: theme.spacing.lg }}
          refreshControl={
            <RefreshControl refreshing={query.loading} onRefresh={query.refresh} tintColor={theme.colors.primary} />
          }
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.tileRow}>
            <StatTile icon="layers-outline" value={overview.cardCount} label="Cards" />
            <StatTile icon="alarm-outline" value={overview.dueCount} label="Due" tone="warning" />
          </View>
          <View style={styles.tileRow}>
            <StatTile
              icon="checkmark-done-outline"
              value={overview.totalCorrect}
              label="Remembered"
              tone="success"
            />
            <StatTile icon="repeat-outline" value={overview.totalReviews} label="Reviews" tone="neutral" />
          </View>

          <Card style={{ gap: 10 }}>
            <View style={styles.rowBetween}>
              <AppText variant="bodyStrong">Accuracy</AppText>
              <AppText variant="heading" style={{ color: accuracy >= 80 ? theme.colors.success : theme.colors.warning }}>
                {accuracy}%
              </AppText>
            </View>
            <ProgressBar
              value={accuracy / 100}
              color={accuracy >= 80 ? theme.colors.success : theme.colors.warning}
              accessibilityLabel={`${accuracy}% accuracy`}
            />
            <AppText variant="micro" tone="muted">
              {overview.totalCorrect} of {overview.totalReviews} reviews · {overview.streak} day streak · best{' '}
              {overview.longestStreak}
            </AppText>
          </Card>

          <View style={{ gap: theme.spacing.md }}>
            <SectionHeader title="Last 14 days" />
            <Card>
              <ActivityChart data={query.data?.activity ?? []} />
            </Card>
          </View>

          <View style={{ gap: theme.spacing.md }}>
            <SectionHeader title="By deck" />
            {(query.data?.progress ?? []).length === 0 ? (
              <Card>
                <AppText variant="caption" tone="secondary">
                  No decks yet.
                </AppText>
              </Card>
            ) : (
              (query.data?.progress ?? []).map((deck) => {
                const mastered = deck.cardCount > 0 ? deck.masteredCount / deck.cardCount : 0;
                return (
                  <Card key={deck.deckId} style={{ gap: 8 }}>
                    <View style={styles.rowBetween}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: deck.color }} />
                        <AppText variant="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>
                          {deck.deckName}
                        </AppText>
                      </View>
                      <AppText variant="micro" tone="muted">
                        {deck.masteredCount}/{deck.cardCount}
                      </AppText>
                    </View>
                    <ProgressBar value={mastered} color={deck.color} height={4} />
                  </Card>
                );
              })
            )}
          </View>

          <View style={{ gap: theme.spacing.md }}>
            <SectionHeader title="History" />
            {(query.data?.history ?? []).length === 0 ? (
              <Card>
                <AppText variant="caption" tone="secondary">
                  No reviews yet.
                </AppText>
              </Card>
            ) : (
              (query.data?.history ?? []).map((entry) => {
                const grade = qualityToGrade(entry.quality);
                return (
                  <Card key={entry.id} style={{ gap: 6 }}>
                    <View style={styles.rowBetween}>
                      <AppText variant="micro" tone="primary" numberOfLines={1} style={{ flex: 1 }}>
                        {entry.deckName}
                      </AppText>
                      <Badge
                        label={grade.label}
                        tone={
                          grade.grade === 'again'
                            ? 'danger'
                            : grade.grade === 'hard'
                              ? 'warning'
                              : grade.grade === 'good'
                                ? 'success'
                                : 'primary'
                        }
                      />
                    </View>
                    <AppText variant="caption" numberOfLines={1}>
                      {entry.front}
                    </AppText>
                    <AppText variant="micro" tone="muted">
                      {formatTimestamp(entry.reviewedAt)}
                    </AppText>
                  </Card>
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
  tileRow: { flexDirection: 'row', gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
});
