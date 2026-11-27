import { useState } from 'react';
import { View } from 'react-native';
import { AppText, Button, TextField } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import type { FlashcardInput } from '@/types/domain';
import { parseTagInput } from '@/utils/tags';

export interface FlashcardFormProps {
  initial?: { front: string; back: string; notes: string; tags: string[] };
  submitLabel: string;
  onSubmit: (input: FlashcardInput) => Promise<void>;
  onDelete?: () => void;
}

export function FlashcardForm({ initial, submitLabel, onSubmit, onDelete }: FlashcardFormProps) {
  const theme = useTheme();
  const [front, setFront] = useState(initial?.front ?? '');
  const [back, setBack] = useState(initial?.back ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [tags, setTags] = useState((initial?.tags ?? []).join(', '));
  const [error, setError] = useState<string | null>(null);
  const [frontError, setFrontError] = useState<string | null>(null);
  const [backError, setBackError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    const trimmedFront = front.trim();
    const trimmedBack = back.trim();
    let invalid = false;

    if (trimmedFront.length === 0) {
      setFrontError('Front is required.');
      invalid = true;
    } else if (trimmedFront.length > 2000) {
      setFrontError('Front must be 2000 characters or fewer.');
      invalid = true;
    } else {
      setFrontError(null);
    }

    if (trimmedBack.length === 0) {
      setBackError('Back is required.');
      invalid = true;
    } else if (trimmedBack.length > 4000) {
      setBackError('Back must be 4000 characters or fewer.');
      invalid = true;
    } else {
      setBackError(null);
    }

    if (invalid) return;

    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        front: trimmedFront,
        back: trimmedBack,
        notes: notes.trim(),
        tags: parseTagInput(tags),
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save the card.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={{ gap: theme.spacing.lg }}>
      <TextField
        label="Front"
        required
        value={front}
        onChangeText={setFront}
        placeholder="Question"
        multiline
        maxLength={2000}
        error={frontError}
        autoFocus={!initial}
      />

      <TextField
        label="Back"
        required
        value={back}
        onChangeText={setBack}
        placeholder="Answer"
        multiline
        maxLength={4000}
        error={backError}
      />

      <TextField
        label="Notes"
        value={notes}
        onChangeText={setNotes}
        placeholder="Optional"
        multiline
        maxLength={2000}
      />

      <TextField
        label="Tags"
        value={tags}
        onChangeText={setTags}
        placeholder="biology, cells"
        helper="Separate with commas"
        autoCapitalize="none"
        autoCorrect={false}
      />

      {error ? (
        <AppText variant="caption" tone="danger">
          {error}
        </AppText>
      ) : null}

      <View style={{ gap: theme.spacing.sm }}>
        <Button label={submitLabel} onPress={handleSubmit} loading={submitting} size="lg" fullWidth />
        {onDelete ? (
          <Button label="Delete card" icon="trash-outline" variant="ghost" onPress={onDelete} disabled={submitting} />
        ) : null}
      </View>
    </View>
  );
}

