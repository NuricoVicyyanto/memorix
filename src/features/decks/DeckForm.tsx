import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, Button, TextField } from '@/components/ui';
import { DECK_COLORS } from '@/constants/settings';
import { useTheme } from '@/theme/ThemeProvider';
import type { DeckInput } from '@/types/domain';

export interface DeckFormProps {
  initial?: { name: string; description: string; color: string };
  submitLabel: string;
  onSubmit: (input: DeckInput) => Promise<void>;
  onDelete?: () => void;
}

export function DeckForm({ initial, submitLabel, onSubmit, onDelete }: DeckFormProps) {
  const theme = useTheme();
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [color, setColor] = useState(initial?.color ?? DECK_COLORS[0]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    const trimmed = name.trim();
    if (trimmed.length === 0) {
      setError('Deck name is required.');
      return;
    }
    if (trimmed.length > 80) {
      setError('Deck name must be 80 characters or fewer.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({ name: trimmed, description: description.trim(), color });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save the deck.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={{ gap: theme.spacing.lg }}>
      <TextField
        label="Name"
        required
        value={name}
        onChangeText={setName}
        placeholder="e.g. Biology"
        maxLength={80}
        error={error}
        autoFocus={!initial}
        returnKeyType="next"
      />

      <TextField
        label="Description"
        value={description}
        onChangeText={setDescription}
        placeholder="Optional"
        multiline
        maxLength={500}
      />

      <View style={{ gap: 10 }}>
        <AppText variant="caption" tone="secondary">
          Color
        </AppText>
        <View style={styles.colors}>
          {DECK_COLORS.map((option) => {
            const selected = option === color;
            return (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityLabel={`Select color ${option}`}
                accessibilityState={{ selected }}
                onPress={() => setColor(option)}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  borderWidth: 2,
                  borderColor: selected ? option : 'transparent',
                  padding: 3,
                }}
              >
                <View
                  style={{
                    flex: 1,
                    borderRadius: 14,
                    backgroundColor: option,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {selected ? <View style={styles.selectedDot} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={{ gap: theme.spacing.sm, marginTop: theme.spacing.sm }}>
        <Button label={submitLabel} onPress={handleSubmit} loading={submitting} size="lg" fullWidth />
        {onDelete ? (
          <Button label="Delete deck" icon="trash-outline" variant="ghost" onPress={onDelete} disabled={submitting} />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  colors: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  selectedDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF' },
});
