import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export interface LogoProps {
  size?: number;
  style?: StyleProp<ViewStyle>;
  /** Draws the mark without the navy tile (for dark backgrounds). */
  transparent?: boolean;
}

/**
 * Memorix mark: a small stack of cards with an "M" on the front card and a
 * spark. Rendered as vector shapes so it stays crisp at every size.
 */
export function Logo({ size = 40, style, transparent = false }: LogoProps) {
  const radius = Math.round(size * 0.27);

  return (
    <View
      accessible={false}
      style={[
        styles.tile,
        { width: size, height: size, borderRadius: radius },
        transparent ? null : styles.shadow,
        style,
      ]}
    >
      {transparent ? null : (
        <LinearGradient
          colors={['#2C537C', '#18304B', '#122238']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      )}
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Circle cx={52} cy={12} r={16} fill="#FFFFFF" opacity={transparent ? 0.04 : 0.06} />
        <Circle cx={8} cy={54} r={12} fill="#6FA0D8" opacity={transparent ? 0.1 : 0.18} />

        <Rect x={24} y={13} width={29} height={22} rx={6} fill="#33597F" opacity={0.9} />
        <Rect x={20} y={19} width={30} height={22} rx={6} fill="#6FA0D8" />
        <Rect x={13} y={25} width={33} height={24} rx={7} fill="#FBFAF7" />

        <Path
          d="M22 43V32.5L29.5 39L37 32.5V43"
          stroke="#1F3A5F"
          strokeWidth={3.1}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />

        <Path d="M50.5 6.5l1.1 3 3 1.1-3 1.1-1.1 3-1.1-3-3-1.1 3-1.1z" fill="#FBFAF7" opacity={0.9} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    overflow: 'hidden',
  },
  shadow: {
    shadowColor: '#0B1725',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
});
