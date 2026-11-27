import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './AppText';
import { Button } from './Button';

export interface EmptyStateProps {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  description?: string;
  actionLabel?: string;
  actionIcon?: keyof typeof Ionicons.glyphMap;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  compact?: boolean;
}

export function EmptyState({
  icon = 'albums-outline',
  title,
  description,
  actionLabel,
  actionIcon = 'add',
  onAction,
  secondaryLabel,
  onSecondary,
  compact = false,
}: EmptyStateProps) {
  const theme = useTheme();

  return (
    <View style={[styles.container, { padding: compact ? theme.spacing.lg : theme.spacing.xl }]}>
      <View
        style={[
          styles.iconRing,
          {
            width: compact ? 84 : 100,
            height: compact ? 84 : 100,
            borderRadius: theme.radius.pill,
            borderColor: theme.colors.border,
          },
        ]}
      >
        <View
          style={[
            styles.iconWrap,
            {
              backgroundColor: theme.colors.primarySoft,
              borderRadius: theme.radius.pill,
              width: compact ? 52 : 62,
              height: compact ? 52 : 62,
            },
          ]}
        >
          <Ionicons name={icon} size={compact ? 24 : 27} color={theme.colors.primary} />
        </View>
      </View>
      <AppText variant={compact ? 'bodyStrong' : 'heading'} align="center">
        {title}
      </AppText>
      {description ? (
        <AppText variant="body" tone="secondary" align="center">
          {description}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} icon={actionIcon} style={{ marginTop: theme.spacing.sm }} />
      ) : null}
      {secondaryLabel && onSecondary ? (
        <Button label={secondaryLabel} onPress={onSecondary} variant="ghost" size="sm" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  iconRing: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    marginBottom: 6,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
