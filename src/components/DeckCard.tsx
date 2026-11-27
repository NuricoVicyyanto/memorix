import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import type { DeckWithStats } from '@/types/domain';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './ui/AppText';
import { Card } from './ui/Card';
import { ProgressBar } from './ui/Primitives';

export interface DeckCardProps {
  deck: DeckWithStats;
  onPress?: () => void;
  onMenu?: () => void;
  onLongPress?: () => void;
}

export function DeckCard({ deck, onPress, onMenu, onLongPress }: DeckCardProps) {
  const theme = useTheme();
  const progress = deck.cardCount > 0 ? deck.studiedCount / deck.cardCount : 0;
  const finished = deck.cardCount > 0 && deck.dueCount === 0;

  return (
    <Card
      onPress={onPress}
      onLongPress={onLongPress}
      style={{ gap: 12 }}
      accessibilityLabel={`Deck ${deck.name}`}
    >
      <View style={styles.row}>
        <View style={[styles.iconTile, { backgroundColor: deck.color }]}>
          <Ionicons name="layers-outline" size={19} color="#FFFFFF" />
        </View>

        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="bodyStrong" numberOfLines={1}>
            {deck.name}
          </AppText>
          <View style={styles.metaRow}>
            <AppText variant="micro" tone="muted">
              {deck.cardCount} {deck.cardCount === 1 ? 'card' : 'cards'}
            </AppText>
            <View style={[styles.dot, { backgroundColor: theme.colors.border }]} />
            {finished ? (
              <AppText variant="micro" tone="success">
                Done
              </AppText>
            ) : deck.dueCount > 0 ? (
              <AppText variant="micro" tone="warning">
                {deck.dueCount} due
              </AppText>
            ) : (
              <AppText variant="micro" tone="muted">
                Empty
              </AppText>
            )}
          </View>
        </View>

        {onMenu ? (
          <Pressable
            onPress={onMenu}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={`Deck options: ${deck.name}`}
            style={({ pressed }) => ({
              width: 30,
              height: 30,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 15,
              backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent',
            })}
          >
            <Ionicons name="ellipsis-horizontal" size={17} color={theme.colors.textMuted} />
          </Pressable>
        ) : (
          <Ionicons name="chevron-forward" size={16} color={theme.colors.textMuted} />
        )}
      </View>

      <ProgressBar value={progress} height={4} color={deck.color} accessibilityLabel={`${deck.name} progress`} />
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconTile: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  dot: { width: 3, height: 3, borderRadius: 2 },
});
