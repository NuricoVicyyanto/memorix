import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './AppText';
import { Button } from './Button';

export function ProgressBar({
  value,
  color,
  height = 8,
  style,
  accessibilityLabel,
}: {
  value: number;
  color?: string;
  height?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const theme = useTheme();
  const clamped = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={[
        styles.track,
        { height, borderRadius: height / 2, backgroundColor: theme.colors.chartTrack },
        style,
      ]}
    >
      <View
        style={{
          width: `${clamped * 100}%`,
          height: '100%',
          borderRadius: height / 2,
          backgroundColor: color ?? theme.colors.primary,
        }}
      />
    </View>
  );
}

export function Badge({
  label,
  tone = 'neutral',
  icon,
}: {
  label: string;
  tone?: 'neutral' | 'primary' | 'success' | 'warning' | 'danger';
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const theme = useTheme();
  const palette: Record<string, { bg: string; fg: string }> = {
    neutral: { bg: theme.colors.surfaceMuted, fg: theme.colors.textSecondary },
    primary: { bg: theme.colors.primarySoft, fg: theme.colors.primary },
    success: { bg: theme.colors.successSoft, fg: theme.colors.success },
    warning: { bg: theme.colors.warningSoft, fg: theme.colors.warning },
    danger: { bg: theme.colors.dangerSoft, fg: theme.colors.danger },
  };
  const colors = palette[tone] ?? palette.neutral!;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: theme.radius.pill,
        backgroundColor: colors.bg,
        alignSelf: 'flex-start',
      }}
    >
      {icon ? <Ionicons name={icon} size={12} color={colors.fg} /> : null}
      <AppText variant="micro" style={{ color: colors.fg }}>
        {label}
      </AppText>
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  accessibilityLabel,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: Boolean(selected) }}
      onPress={onPress}
      disabled={!onPress}
      style={{
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: theme.radius.pill,
        backgroundColor: selected ? theme.colors.primary : theme.colors.surfaceMuted,
        borderWidth: 1,
        borderColor: selected ? theme.colors.primary : theme.colors.border,
      }}
    >
      <AppText variant="micro" style={{ color: selected ? theme.colors.textOnPrimary : theme.colors.textSecondary }}>
        {label}
      </AppText>
    </Pressable>
  );
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: theme.colors.border }, style]} />;
}

export function SectionHeader({
  title,
  actionLabel,
  onAction,
  style,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.sectionHeader, style]}>
      <AppText variant="heading">{title}</AppText>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          hitSlop={8}
        >
          <AppText variant="caption" tone="primary">
            {actionLabel}
          </AppText>
        </Pressable>
      ) : null}
      {actionLabel && !onAction ? (
        <AppText variant="micro" tone="muted">
          {actionLabel}
        </AppText>
      ) : null}
    </View>
  );
}

export function StatTile({
  icon,
  value,
  label,
  tone = 'primary',
  onPress,
  accessibilityLabel,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  value: string | number;
  label: string;
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  const theme = useTheme();
  const colorMap = {
    primary: theme.colors.primary,
    success: theme.colors.success,
    warning: theme.colors.warning,
    danger: theme.colors.danger,
    neutral: theme.colors.textSecondary,
  };
  const bgMap = {
    primary: theme.colors.primarySoft,
    success: theme.colors.successSoft,
    warning: theme.colors.warningSoft,
    danger: theme.colors.dangerSoft,
    neutral: theme.colors.surfaceMuted,
  };
  const color = colorMap[tone];

  const content = (
    <View
      style={{
        flex: 1,
        gap: 8,
        padding: theme.spacing.md,
        borderRadius: theme.radius.lg,
        backgroundColor: theme.colors.surface,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: theme.colors.border,
        minHeight: 84,
        justifyContent: 'space-between',
      }}
    >
      <View
        style={{
          width: 28,
          height: 28,
          borderRadius: theme.radius.sm,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: bgMap[tone],
        }}
      >
        <Ionicons name={icon} size={16} color={color} />
      </View>
      <View>
        <AppText variant="title" style={{ color: theme.colors.text }}>
          {value}
        </AppText>
        <AppText variant="micro" tone="muted" numberOfLines={1}>
          {label}
        </AppText>
      </View>
    </View>
  );

  if (!onPress) return content;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? `${label}: ${value}`}
      style={({ pressed }) => ({ flex: 1, opacity: pressed ? 0.85 : 1 })}
    >
      {content}
    </Pressable>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string; icon?: keyof typeof Ionicons.glyphMap }[];
  value: T;
  onChange: (value: T) => void;
  label?: string;
}) {
  const theme = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        backgroundColor: theme.colors.surfaceMuted,
        borderRadius: theme.radius.md,
        padding: 3,
        gap: 3,
      }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={option.label}
            onPress={() => onChange(option.value)}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
              paddingVertical: 8,
              borderRadius: theme.radius.sm,
              backgroundColor: selected ? theme.colors.surface : 'transparent',
            }}
          >
            {option.icon ? (
              <Ionicons
                name={option.icon}
                size={14}
                color={selected ? theme.colors.primary : theme.colors.textMuted}
              />
            ) : null}
            <AppText
              variant="micro"
              style={{ color: selected ? theme.colors.text : theme.colors.textSecondary }}
            >
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Banner({
  tone = 'info',
  title,
  message,
  icon,
  onDismiss,
  children,
}: {
  tone?: 'info' | 'success' | 'warning' | 'danger';
  title?: string;
  message: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onDismiss?: () => void;
  children?: ReactNode;
}) {
  const theme = useTheme();
  const palette = {
    info: { bg: theme.colors.primarySoft, fg: theme.colors.primary, icon: 'information-circle-outline' as const },
    success: { bg: theme.colors.successSoft, fg: theme.colors.success, icon: 'checkmark-circle-outline' as const },
    warning: { bg: theme.colors.warningSoft, fg: theme.colors.warning, icon: 'alert-circle-outline' as const },
    danger: { bg: theme.colors.dangerSoft, fg: theme.colors.danger, icon: 'alert-circle-outline' as const },
  }[tone];

  return (
    <View
      accessibilityRole="alert"
      style={{
        flexDirection: 'row',
        gap: 10,
        padding: theme.spacing.md,
        borderRadius: theme.radius.md,
        backgroundColor: palette.bg,
      }}
    >
      <Ionicons name={icon ?? palette.icon} size={18} color={palette.fg} style={{ marginTop: 1 }} />
      <View style={{ flex: 1, gap: 2 }}>
        {title ? (
          <AppText variant="bodyStrong" style={{ color: palette.fg }}>
            {title}
          </AppText>
        ) : null}
        <AppText variant="caption" style={{ color: theme.colors.text }}>
          {message}
        </AppText>
        {children}
      </View>
      {onDismiss ? (
        <Pressable onPress={onDismiss} accessibilityRole="button" accessibilityLabel="Dismiss" hitSlop={8}>
          <Ionicons name="close" size={16} color={theme.colors.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function LoadingState({ message = 'Loading…' }: { message?: string }) {
  const theme = useTheme();
  return (
    <View style={styles.center} accessibilityRole="progressbar" accessibilityLabel={message}>
      <ActivityIndicator color={theme.colors.primary} />
      <AppText variant="caption" tone="muted">
        {message}
      </AppText>
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const theme = useTheme();
  return (
    <View style={[styles.center, { padding: theme.spacing.xl, gap: 12 }]}>
      <Ionicons name="cloud-offline-outline" size={32} color={theme.colors.danger} />
      <AppText variant="bodyStrong" align="center">
        Something went wrong
      </AppText>
      <AppText variant="caption" tone="secondary" align="center">
        {message}
      </AppText>
      {onRetry ? <Button label="Try again" icon="refresh" onPress={onRetry} variant="secondary" size="sm" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: '100%', overflow: 'hidden' },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 24 },
});
