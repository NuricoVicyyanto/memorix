import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Grade } from '@/algorithms/sm2';
import { GRADE_LABEL } from '@/algorithms/sm2';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './ui/AppText';

const GRADE_ICONS: Record<Grade, keyof typeof Ionicons.glyphMap> = {
  again: 'refresh',
  hard: 'trending-up',
  good: 'checkmark',
  easy: 'sparkles',
};

export function GradeButton({
  grade,
  intervalDays,
  onPress,
  disabled,
}: {
  grade: Grade;
  intervalDays: number;
  onPress: (grade: Grade) => void;
  disabled?: boolean;
}) {
  const theme = useTheme();

  const palette: Record<Grade, { bg: string; fg: string }> = {
    again: { bg: theme.colors.dangerSoft, fg: theme.colors.danger },
    hard: { bg: theme.colors.warningSoft, fg: theme.colors.warning },
    good: { bg: theme.colors.successSoft, fg: theme.colors.success },
    easy: { bg: theme.colors.primarySoft, fg: theme.colors.primary },
  };
  const colors = palette[grade];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${GRADE_LABEL[grade]}, next review in ${intervalDays} ${intervalDays === 1 ? 'day' : 'days'}`}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={() => onPress(grade)}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: colors.bg,
          borderColor: colors.fg,
          borderRadius: theme.radius.md,
          opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
        },
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <Ionicons name={GRADE_ICONS[grade]} size={14} color={colors.fg} />
        <AppText variant="caption" style={{ color: colors.fg }}>
          {GRADE_LABEL[grade]}
        </AppText>
      </View>
      <AppText variant="micro" style={{ color: colors.fg, opacity: 0.85 }}>
        {intervalDays}d
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderWidth: StyleSheet.hairlineWidth,
    minHeight: 56,
  },
});
