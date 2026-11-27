import type { ReactNode } from 'react';
import { Text, type TextProps, type TextStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';

export type TextVariant =
  | 'display'
  | 'title'
  | 'heading'
  | 'body'
  | 'bodyStrong'
  | 'caption'
  | 'micro';

type Tone = 'default' | 'secondary' | 'muted' | 'primary' | 'success' | 'warning' | 'danger' | 'onPrimary';

export interface AppTextProps extends TextProps {
  variant?: TextVariant;
  tone?: Tone;
  align?: 'auto' | 'left' | 'center' | 'right';
  children?: ReactNode;
}

export function AppText({ variant = 'body', tone = 'default', align, style, children, ...rest }: AppTextProps) {
  const theme = useTheme();

  const toneColor: Record<Tone, string> = {
    default: theme.colors.text,
    secondary: theme.colors.textSecondary,
    muted: theme.colors.textMuted,
    primary: theme.colors.primary,
    success: theme.colors.success,
    warning: theme.colors.warning,
    danger: theme.colors.danger,
    onPrimary: theme.colors.textOnPrimary,
  };

  const variantStyle: TextStyle = {
    fontSize: theme.typography[variant].fontSize,
    lineHeight: theme.typography[variant].lineHeight,
    fontWeight: theme.typography[variant].fontWeight,
    letterSpacing: theme.typography[variant].letterSpacing,
    color: toneColor[tone],
  };

  return (
    <Text {...rest} style={[variantStyle, align ? { textAlign: align } : null, style]}>
      {children}
    </Text>
  );
}
