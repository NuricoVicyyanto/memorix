import { useState } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './AppText';

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  helper?: string;
  error?: string | null;
  containerStyle?: StyleProp<ViewStyle>;
  required?: boolean;
}

export function TextField({
  label,
  helper,
  error,
  containerStyle,
  required,
  onFocus,
  onBlur,
  multiline,
  ...rest
}: TextFieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? theme.colors.danger
    : focused
      ? theme.colors.accent
      : theme.colors.border;

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? (
        <AppText variant="caption" tone="secondary" style={styles.label}>
          {label}
          {required ? <AppText variant="caption" tone="danger"> *</AppText> : null}
        </AppText>
      ) : null}

      <TextInput
        {...rest}
        multiline={multiline}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        placeholderTextColor={theme.colors.textMuted}
        selectionColor={theme.colors.accent}
        accessibilityLabel={rest.accessibilityLabel ?? label}
        style={[
          styles.input,
          theme.typography.body,
          {
            color: theme.colors.text,
            backgroundColor: theme.colors.surface,
            borderColor,
            borderRadius: theme.radius.md,
            paddingHorizontal: theme.spacing.md,
            paddingVertical: multiline ? theme.spacing.md : 0,
            minHeight: multiline ? 96 : 46,
            textAlignVertical: multiline ? 'top' : 'center',
          },
        ]}
      />

      {error ? (
        <AppText variant="micro" tone="danger" style={styles.helper}>
          {error}
        </AppText>
      ) : helper ? (
        <AppText variant="micro" tone="muted" style={styles.helper}>
          {helper}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 6 },
  label: { letterSpacing: 0.2 },
  input: {
    borderWidth: 1,
  },
  helper: { marginTop: 2 },
});
