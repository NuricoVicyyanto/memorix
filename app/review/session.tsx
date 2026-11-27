import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { GradeButton } from '@/components/GradeButton';
import {
  AppText,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  ProgressBar,
  Screen,
} from '@/components/ui';
import { getRepositories } from '@/database/client';
import { previewIntervalDays, type Grade } from '@/algorithms/sm2';
import { useTheme } from '@/theme/ThemeProvider';
import type { FlashcardWithDeck } from '@/types/domain';
import { formatDuration, formatLongDate } from '@/utils/date';


export default function ReviewSessionScreen() {
  const theme = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ deckId?: string }>();
  const deckId = typeof params.deckId === 'string' && params.deckId.length > 0 ? params.deckId : undefined;

  const [queue, setQueue] = useState<FlashcardWithDeck[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [grades, setGrades] = useState<Record<Grade, number>>({ again: 0, hard: 0, good: 0, easy: 0 });
  const [remembered, setRemembered] = useState(0);
  const [needsPractice, setNeedsPractice] = useState(0);
  const [nextDates, setNextDates] = useState<string[]>([]);
  const [startedAt] = useState(() => Date.now());
  const [finishedAt, setFinishedAt] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);

  useEffect(() => {
    let active = true;
    getRepositories()
      .flashcards.listDue({ deckId, limit: 200 })
      .then((cards) => {
        if (active) setQueue(cards);
      })
      .catch((cause: unknown) => {
        if (active) setLoadError(cause instanceof Error ? cause.message : 'Could not load cards.');
      });
    return () => {
      active = false;
    };
  }, [deckId]);

  const total = queue?.length ?? 0;
  const current = queue?.[index];
  const reviewedCount = grades.again + grades.hard + grades.good + grades.easy;

  const deckName = useMemo(() => {
    if (!queue || queue.length === 0) return 'Daily review';
    const names = new Set(queue.map((card) => card.deckName));
    return names.size === 1 ? [...names][0]! : 'Daily review';
  }, [queue]);

  const nextReviewDate = useMemo(() => {
    if (nextDates.length === 0) return null;
    return nextDates.slice().sort()[0] ?? null;
  }, [nextDates]);

  const handleReveal = () => {
    setRevealed(true);
    void Haptics.selectionAsync().catch(() => undefined);
  };

  const handleGrade = async (grade: Grade) => {
    if (!current || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const result = await getRepositories().reviews.submit(current.id, grade);
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);

      setGrades((previous) => ({ ...previous, [grade]: previous[grade] + 1 }));
      if (result.quality >= 3) {
        setRemembered((value) => value + 1);
      } else {
        setNeedsPractice((value) => value + 1);
      }
      setNextDates((previous) => [...previous, result.nextReviewAt]);
      setRevealed(false);

      if (index + 1 >= total) {
        setFinishedAt(Date.now());
      } else {
        setIndex((value) => value + 1);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save this review.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const requestClose = () => {
    if (reviewedCount > 0 && finishedAt === null) {
      setConfirmExit(true);
      return;
    }
    router.back();
  };

  if (loadError) {
    return (
      <Screen edges={['top', 'left', 'right', 'bottom']}>
        <ErrorState message={loadError} onRetry={() => router.back()} />
      </Screen>
    );
  }

  if (queue === null) {
    return (
      <Screen edges={['top', 'left', 'right', 'bottom']}>
        <LoadingState message="Preparing…" />
      </Screen>
    );
  }

  if (finishedAt !== null) {
    const duration = (finishedAt - startedAt) / 1000;
    const accuracy = reviewedCount > 0 ? Math.round((remembered / reviewedCount) * 100) : 0;

    return (
      <Screen edges={['top', 'left', 'right', 'bottom']}>
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            padding: theme.spacing.xl,
            gap: theme.spacing.lg,
            justifyContent: 'center',
          }}
          showsVerticalScrollIndicator={false}
        >
          <View style={{ alignItems: 'center', gap: 8 }}>
            <View
              style={{
                width: 96,
                height: 96,
                borderRadius: 48,
                borderWidth: 1,
                borderColor: theme.colors.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View
                style={{
                  width: 66,
                  height: 66,
                  borderRadius: 33,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: theme.colors.successSoft,
                }}
              >
                <Ionicons name="checkmark" size={32} color={theme.colors.success} />
              </View>
            </View>
            <AppText variant="title" align="center">
              Session complete
            </AppText>
            <AppText variant="caption" tone="muted" align="center">
              {deckName} • {formatDuration(duration)}
            </AppText>
          </View>

          <Card style={{ gap: 12 }}>
            <SummaryRow label="Reviewed" value={`${reviewedCount}`} />
            <SummaryRow label="Remembered" value={`${remembered}`} tone="success" />
            <SummaryRow label="Practice again" value={`${needsPractice}`} tone="warning" />
            <SummaryRow label="Accuracy" value={`${accuracy}%`} />
            <View style={{ marginTop: 4, gap: 6 }}>
              <AppText variant="micro" tone="muted">
                Grades
              </AppText>
              <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                <Badge label={`Again ${grades.again}`} tone="danger" />
                <Badge label={`Hard ${grades.hard}`} tone="warning" />
                <Badge label={`Good ${grades.good}`} tone="success" />
                <Badge label={`Easy ${grades.easy}`} tone="primary" />
              </View>
            </View>
          </Card>

          <Card style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="calendar-outline" size={16} color={theme.colors.primary} />
              <AppText variant="bodyStrong">Next review</AppText>
            </View>
            <AppText variant="caption" tone="secondary">
              {nextReviewDate
                ? `Back on ${formatLongDate(nextReviewDate)}.`
                : 'No next review yet.'}
            </AppText>
          </Card>

          <Button label="Done" size="lg" fullWidth onPress={() => router.back()} />
        </ScrollView>
      </Screen>
    );
  }

  if (!current) {
    return (
      <Screen edges={['top', 'left', 'right', 'bottom']}>
        <EmptyState
          icon="checkmark-done-outline"
          title="Nothing due"
          description="You're all caught up."
          actionLabel="Back"
          actionIcon="arrow-back"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  const progress = total > 0 ? index / total : 0;

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <View style={{ paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.sm, gap: 10 }}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="End session"
            onPress={requestClose}
            hitSlop={10}
            style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}
          >
            <Ionicons name="close" size={24} color={theme.colors.text} />
          </Pressable>
          <View style={{ flex: 1, alignItems: 'center', gap: 1 }}>
            <AppText variant="caption" numberOfLines={1}>
              {deckName}
            </AppText>
            <AppText variant="micro" tone="muted">
              {Math.min(index + 1, total)} / {total}
            </AppText>
          </View>
          <View style={{ width: 36 }} />
        </View>
        <ProgressBar value={progress} height={5} accessibilityLabel={`Session progress ${Math.round(progress * 100)}%`} />
      </View>

      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          padding: theme.spacing.lg,
          gap: theme.spacing.lg,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
          <Badge label={current.deckName} tone="primary" />
          {current.tags.map((tag) => (
            <Badge key={tag} label={`#${tag}`} tone="neutral" />
          ))}
          {current.scheduling.reviewCount === 0 ? <Badge label="New" tone="warning" /> : null}
        </View>

        <Card style={{ gap: theme.spacing.md, minHeight: 160, justifyContent: 'center' }}>
          <AppText variant="micro" tone="muted">
            QUESTION
          </AppText>
          <AppText style={{ fontSize: 22, lineHeight: 30, fontWeight: '600', color: theme.colors.text }}>
            {current.front}
          </AppText>
        </Card>

        {!revealed ? (
          <View style={{ gap: theme.spacing.sm }}>
            <AppText variant="micro" tone="muted" align="center">
            </AppText>
            <Button label="Show answer" size="lg" fullWidth onPress={handleReveal} />
          </View>
        ) : (
          <View style={{ gap: theme.spacing.lg }}>
            <Card style={{ gap: theme.spacing.md, minHeight: 120, borderColor: theme.colors.accent }}>
              <AppText variant="micro" tone="muted">
                ANSWER
              </AppText>
              <AppText style={{ fontSize: 19, lineHeight: 27, fontWeight: '500', color: theme.colors.text }}>
                {current.back}
              </AppText>
              {current.notes ? (
                <>
                  <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: theme.colors.border }} />
                  <AppText variant="caption" tone="secondary">
                    {current.notes}
                  </AppText>
                </>
              ) : null}
            </Card>

            <View style={{ gap: 8 }}>
              <AppText variant="micro" tone="muted" align="center">
                Rate your recall
              </AppText>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <GradeButton
                  grade="again"
                  intervalDays={previewIntervalDays(current.scheduling, 'again')}
                  onPress={handleGrade}
                  disabled={submitting}
                />
                <GradeButton
                  grade="hard"
                  intervalDays={previewIntervalDays(current.scheduling, 'hard')}
                  onPress={handleGrade}
                  disabled={submitting}
                />
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <GradeButton
                  grade="good"
                  intervalDays={previewIntervalDays(current.scheduling, 'good')}
                  onPress={handleGrade}
                  disabled={submitting}
                />
                <GradeButton
                  grade="easy"
                  intervalDays={previewIntervalDays(current.scheduling, 'easy')}
                  onPress={handleGrade}
                  disabled={submitting}
                />
              </View>
            </View>

            {error ? (
              <AppText variant="caption" tone="danger" align="center">
                {error}
              </AppText>
            ) : null}
          </View>
        )}
      </ScrollView>

      <ConfirmDialog
        visible={confirmExit}
        title="End session?"
        message={`${reviewedCount} reviewed · ${total - reviewedCount} left`}
        confirmLabel="End"
        cancelLabel="Keep going"
        onConfirm={() => {
          setConfirmExit(false);
          router.back();
        }}
        onCancel={() => setConfirmExit(false)}
      />
    </Screen>
  );
}

function SummaryRow({
  label,
  value,
  tone = 'default',
}: {
  label: string;
  value: string;
  tone?: 'default' | 'success' | 'warning';
}) {
  const theme = useTheme();
  const color = tone === 'success' ? theme.colors.success : tone === 'warning' ? theme.colors.warning : theme.colors.text;
  return (
    <View style={styles.summaryRow}>
      <AppText variant="body" tone="secondary">
        {label}
      </AppText>
      <AppText variant="bodyStrong" style={{ color }}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
