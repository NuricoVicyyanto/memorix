import { View, StyleSheet } from 'react-native';
import type { Flashcard } from '@/types/domain';
import { describeDateKey, todayKey } from '@/utils/date';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './ui/AppText';
import { Card } from './ui/Card';
import { Badge } from './ui/Primitives';

export function cardStatus(card: Flashcard): { label: string; tone: 'primary' | 'warning' | 'neutral' | 'success' } {
  if (card.scheduling.reviewCount === 0) {
    return { label: 'New', tone: 'primary' };
  }
  if (!card.scheduling.nextReviewAt || card.scheduling.nextReviewAt <= todayKey()) {
    return { label: 'Due', tone: 'warning' };
  }
  return { label: describeDateKey(card.scheduling.nextReviewAt), tone: 'neutral' };
}

export function FlashcardRow({
  card,
  onPress,
  showDeck,
}: {
  card: Flashcard & { deckName?: string };
  onPress?: () => void;
  showDeck?: boolean;
}) {
  const theme = useTheme();
  const status = cardStatus(card);

  return (
    <Card onPress={onPress} style={{ gap: 6 }} accessibilityLabel={`Card: ${card.front}`}>
      <View style={styles.header}>
        <View style={{ flex: 1, gap: 2 }}>
          {showDeck && card.deckName ? (
            <AppText variant="micro" tone="primary" numberOfLines={1}>
              {card.deckName}
            </AppText>
          ) : null}
          <AppText variant="bodyStrong" numberOfLines={3}>
            {card.front}
          </AppText>
          <AppText variant="caption" tone="secondary" numberOfLines={1}>
            {card.back}
          </AppText>
        </View>
        <Badge label={status.label} tone={status.tone} />
      </View>

      {card.tags.length > 0 ? (
        <View style={styles.tags}>
          {card.tags.map((tag) => (
            <View
              key={tag}
              style={{
                paddingHorizontal: 7,
                paddingVertical: 2,
                borderRadius: theme.radius.pill,
                backgroundColor: theme.colors.surfaceMuted,
              }}
            >
              <AppText variant="micro" tone="muted">
                #{tag}
              </AppText>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 2 },
});
