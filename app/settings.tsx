import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import {
  AppText,
  Banner,
  Button,
  Card,
  Screen,
  ScreenHeader,
  SectionHeader,
  SegmentedControl,
} from '@/components/ui';
import { Logo } from '@/components/brand/Logo';
import { useSettingsStore } from '@/store/settingsStore';
import { useTheme } from '@/theme/ThemeProvider';
import type { ThemeMode } from '@/types/domain';
import { formatClock } from '@/utils/date';
import {
  describeImportResult,
  exportBackupJson,
  exportFlashcardsCsv,
  importBackupJson,
  importFlashcardsCsv,
} from '@/services/portability';

type Status = { tone: 'info' | 'success' | 'warning' | 'danger'; message: string } | null;

export default function SettingsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const themeMode = useSettingsStore((state) => state.themeMode);
  const setThemeMode = useSettingsStore((state) => state.setThemeMode);
  const dailyGoal = useSettingsStore((state) => state.dailyGoal);
  const setDailyGoal = useSettingsStore((state) => state.setDailyGoal);
  const reminder = useSettingsStore((state) => state.reminder);
  const setReminder = useSettingsStore((state) => state.setReminder);

  const [hour, setHour] = useState(reminder.hour);
  const [minute, setMinute] = useState(reminder.minute);
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const version = Constants.expoConfig?.version ?? '1.0.0';

  const toggleReminder = async (enabled: boolean) => {
    const result = await setReminder({ enabled, hour, minute });
    if (!result.ok) {
      setStatus({ tone: 'warning', message: result.message ?? 'Could not enable reminders.' });
      return;
    }
    setStatus({
      tone: 'success',
      message: enabled ? `Reminder on at ${formatClock(hour, minute)}.` : 'Reminder off.',
    });
  };

  const applySchedule = async () => {
    const result = await setReminder({ enabled: true, hour, minute });
    if (!result.ok) {
      setStatus({ tone: 'warning', message: result.message ?? 'Could not save the reminder.' });
      return;
    }
    setStatus({ tone: 'success', message: `Reminder set for ${formatClock(hour, minute)}.` });
  };

  const runExport = async (kind: 'export-json' | 'export-csv') => {
    setBusy(kind);
    setStatus(null);
    try {
      await (kind === 'export-json' ? exportBackupJson() : exportFlashcardsCsv());
      setStatus({ tone: 'success', message: 'File ready to share.' });
    } catch (error) {
      setStatus({ tone: 'danger', message: error instanceof Error ? error.message : 'Export failed.' });
    } finally {
      setBusy(null);
    }
  };

  const runImport = async (kind: 'import-json' | 'import-csv') => {
    setBusy(kind);
    setStatus(null);
    try {
      const outcome = kind === 'import-json' ? await importBackupJson() : await importFlashcardsCsv();
      if (!outcome) {
        setStatus({ tone: 'info', message: 'Import cancelled.' });
        return;
      }
      const summary = describeImportResult(outcome.result);
      setStatus({
        tone: outcome.errors.length > 0 ? 'warning' : 'success',
        message:
          outcome.errors.length > 0
            ? `${summary}. ${outcome.errors.length} rows skipped.`
            : summary,
      });
    } catch (error) {
      setStatus({ tone: 'danger', message: error instanceof Error ? error.message : 'Import failed.' });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <ScreenHeader title="Settings" onBack={() => router.back()} />
      <ScrollView
        contentContainerStyle={{ padding: theme.spacing.lg, paddingBottom: theme.spacing.xxl, gap: theme.spacing.lg }}
        showsVerticalScrollIndicator={false}
      >
        {status ? <Banner tone={status.tone} message={status.message} onDismiss={() => setStatus(null)} /> : null}

        <Card style={{ gap: 12 }}>
          <AppText variant="bodyStrong">Appearance</AppText>
          <SegmentedControl<ThemeMode>
            label="Theme"
            value={themeMode}
            onChange={(mode) => void setThemeMode(mode)}
            options={[
              { value: 'system', label: 'System', icon: 'phone-portrait-outline' },
              { value: 'light', label: 'Light', icon: 'sunny-outline' },
              { value: 'dark', label: 'Dark', icon: 'moon-outline' },
            ]}
          />
        </Card>

        <Card style={{ gap: 12 }}>
          <View style={styles.rowBetween}>
            <AppText variant="bodyStrong">Daily goal</AppText>
            <View style={styles.stepper}>
              <StepperButton icon="remove" label="Decrease goal" onPress={() => void setDailyGoal(dailyGoal - 5)} />
              <View style={{ minWidth: 40, alignItems: 'center' }}>
                <AppText variant="bodyStrong">{dailyGoal}</AppText>
              </View>
              <StepperButton icon="add" label="Increase goal" onPress={() => void setDailyGoal(dailyGoal + 5)} />
            </View>
          </View>
        </Card>

        <Card style={{ gap: 12 }}>
          <View style={styles.rowBetween}>
            <AppText variant="bodyStrong">Daily reminder</AppText>
            <Switch
              accessibilityLabel="Enable daily reminder"
              value={reminder.enabled}
              onValueChange={(value) => void toggleReminder(value)}
              trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
              thumbColor={theme.colors.surface}
            />
          </View>

          <View style={styles.rowBetween}>
            <AppText variant="caption" tone="secondary">
              Time
            </AppText>
            <View style={styles.timeControls}>
              <StepperButton icon="remove" label="Hour down" onPress={() => setHour((value) => (value + 23) % 24)} />
              <AppText variant="bodyStrong" style={{ minWidth: 22, textAlign: 'center' }}>
                {String(hour).padStart(2, '0')}
              </AppText>
              <StepperButton icon="add" label="Hour up" onPress={() => setHour((value) => (value + 1) % 24)} />
              <AppText variant="bodyStrong" tone="muted">
                :
              </AppText>
              <StepperButton icon="remove" label="Minute down" onPress={() => setMinute((value) => (value + 55) % 60)} />
              <AppText variant="bodyStrong" style={{ minWidth: 22, textAlign: 'center' }}>
                {String(minute).padStart(2, '0')}
              </AppText>
              <StepperButton icon="add" label="Minute up" onPress={() => setMinute((value) => (value + 5) % 60)} />
            </View>
          </View>

          <Button
            label={reminder.enabled ? 'Apply schedule' : 'Enable reminder'}
            icon="notifications-outline"
            variant="secondary"
            onPress={() => (reminder.enabled ? void applySchedule() : void toggleReminder(true))}
          />
          <AppText variant="micro" tone="muted">
            {reminder.enabled
              ? `On at ${formatClock(reminder.hour, reminder.minute)}.`
              : 'No reminders.'}
          </AppText>
        </Card>

        <View style={{ gap: theme.spacing.md }}>
          <SectionHeader title="Backup" />
          <Card style={{ gap: 10 }}>
            <View style={styles.actionRow}>
              <Button
                label="Export JSON"
                icon="download-outline"
                variant="secondary"
                style={{ flex: 1 }}
                loading={busy === 'export-json'}
                onPress={() => void runExport('export-json')}
              />
              <Button
                label="Export CSV"
                icon="document-text-outline"
                variant="secondary"
                style={{ flex: 1 }}
                loading={busy === 'export-csv'}
                onPress={() => void runExport('export-csv')}
              />
            </View>
            <View style={styles.actionRow}>
              <Button
                label="Import JSON"
                icon="cloud-upload-outline"
                variant="ghost"
                style={{ flex: 1 }}
                loading={busy === 'import-json'}
                onPress={() => void runImport('import-json')}
              />
              <Button
                label="Import CSV"
                icon="cloud-upload-outline"
                variant="ghost"
                style={{ flex: 1 }}
                loading={busy === 'import-csv'}
                onPress={() => void runImport('import-csv')}
              />
            </View>
            <AppText variant="micro" tone="muted">
              Duplicate cards are skipped.
            </AppText>
          </Card>
        </View>

        <View style={{ gap: theme.spacing.md }}>
          <SectionHeader title="About" />
          <Card style={{ gap: 14 }}>
            <View style={styles.aboutRow}>
              <Logo size={44} />
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="bodyStrong">Memorix {version}</AppText>
                <AppText variant="caption" tone="secondary">
                  Offline flashcards with spaced repetition.
                </AppText>
              </View>
            </View>
            <Button label="View guide" variant="ghost" size="sm" onPress={() => router.push('/onboarding')} />
          </Card>
        </View>
      </ScrollView>
    </Screen>
  );
}

function StepperButton({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => ({
        width: 30,
        height: 30,
        borderRadius: theme.radius.sm,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.colors.surfaceMuted,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Ionicons name={icon} size={16} color={theme.colors.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  timeControls: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  actionRow: { flexDirection: 'row', gap: 8 },
  aboutRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
