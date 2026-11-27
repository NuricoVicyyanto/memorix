import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';

/**
 * Soft background ornaments used sparingly to give screens some depth without
 * adding visual noise. Purely decorative and ignored by screen readers.
 */
export function SoftOrbs({ style }: { style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <View style={[styles.orb, { top: -90, right: -70, width: 230, height: 230, backgroundColor: theme.colors.primarySoft }]} />
      <View style={[styles.orb, { bottom: -80, left: -60, width: 190, height: 190, backgroundColor: theme.colors.accentSoft }]} />
      <View
        style={{
          position: 'absolute',
          top: 150,
          left: -42,
          width: 108,
          height: 108,
          borderRadius: 54,
          borderWidth: 1,
          borderColor: theme.colors.border,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  orb: {
    position: 'absolute',
    borderRadius: 999,
    opacity: 0.75,
  },
});
