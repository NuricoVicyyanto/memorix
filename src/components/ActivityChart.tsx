import { StyleSheet, View } from 'react-native';
import type { DailyActivity } from '@/types/domain';
import { formatMonthDay, formatWeekdayShort } from '@/utils/date';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './ui/AppText';

export function ActivityChart({ data, height = 110 }: { data: DailyActivity[]; height?: number }) {
  const theme = useTheme();
  const max = Math.max(1, ...data.map((item) => item.total));
  const labelEvery = data.length > 14 ? 7 : data.length > 7 ? 3 : 1;

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <View style={[styles.chart, { height }]} accessibilityLabel="daily review activity graph">
        {data.map((item, index) => {
          const totalHeight = Math.max(item.total > 0 ? 4 : 2, Math.round((item.total / max) * height));
          const correctHeight = item.total > 0 ? Math.round((item.correct / max) * height) : 0;
          const showLabel = index === data.length - 1 || index % labelEvery === 0;

          return (
            <View key={item.date} style={styles.column}>
              <View style={styles.barArea}>
                <View
                  style={[
                    styles.bar,
                    {
                      height: totalHeight,
                      backgroundColor: theme.colors.chartTrack,
                      borderRadius: 3,
                    },
                  ]}
                >
                  <View
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      left: 0,
                      right: 0,
                      height: correctHeight,
                      backgroundColor: theme.colors.success,
                      borderRadius: 3,
                    }}
                  />
                  <View
                    style={{
                      position: 'absolute',
                      bottom: Math.max(correctHeight, 0),
                      left: 0,
                      right: 0,
                      height: Math.max(0, totalHeight - correctHeight),
                      backgroundColor: theme.colors.accent,
                      opacity: 0.55,
                      borderRadius: 3,
                    }}
                  />
                </View>
              </View>
              {showLabel ? (
                <AppText variant="micro" tone="muted" style={{ fontSize: 9 }} numberOfLines={1}>
                  {data.length > 10 ? formatMonthDay(item.date) : formatWeekdayShort(item.date)}
                </AppText>
              ) : (
                <View style={{ height: 12 }} />
              )}
            </View>
          );
        })}
      </View>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: theme.colors.success }]} />
          <AppText variant="micro" tone="muted">
            Correct
          </AppText>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: theme.colors.accent, opacity: 0.55 }]} />
          <AppText variant="micro" tone="muted">
            Practice
          </AppText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  column: { flex: 1, alignItems: 'center', gap: 4 },
  barArea: { flex: 1, justifyContent: 'flex-end', width: '100%' },
  bar: { width: '100%', overflow: 'hidden' },
  legend: { flexDirection: 'row', gap: 14, justifyContent: 'center' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
});
