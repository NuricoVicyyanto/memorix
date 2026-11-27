import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Screen, AppText, Button, SoftOrbs } from '@/components/ui';
import { Logo } from '@/components/brand/Logo';
import { getRepositories } from '@/database/client';
import { SETTINGS_KEYS } from '@/constants/settings';
import { useTheme } from '@/theme/ThemeProvider';

const FEATURES: { icon: keyof typeof Ionicons.glyphMap; title: string; description: string }[] = [
  {
    icon: 'albums-outline',
    title: 'Your own decks',
    description: 'Create cards for any subject.',
  },
  {
    icon: 'repeat-outline',
    title: 'Smart scheduling',
    description: 'SM-2 brings cards back at the right time.',
  },
  {
    icon: 'lock-closed-outline',
    title: 'Fully offline',
    description: 'No account. All data stays on your device.',
  },
];

export default function OnboardingScreen() {
  const theme = useTheme();
  const router = useRouter();

  const finish = async (destination: '/(tabs)/home' | '/(tabs)/library') => {
    await getRepositories().settings.set(SETTINGS_KEYS.onboardingDone, 'true').catch(() => undefined);
    router.replace(destination);
  };

  return (
    <Screen background="default" edges={['top', 'left', 'right', 'bottom']}>
      <SoftOrbs />
      <ScrollView
        contentContainerStyle={{
          padding: theme.spacing.xl,
          paddingBottom: theme.spacing.xxl,
          gap: theme.spacing.xl,
          flexGrow: 1,
          justifyContent: 'center',
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ gap: theme.spacing.md }}>
          <Logo size={68} />
          <View style={{ gap: 4 }}>
            <AppText variant="display">Remember more.</AppText>
            <AppText variant="body" tone="secondary">
              Offline flashcards with spaced repetition.
            </AppText>
          </View>
        </View>

        <View style={{ gap: theme.spacing.lg }}>
          {FEATURES.map((feature) => (
            <View key={feature.title} style={styles.feature}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: theme.radius.md,
                  backgroundColor: theme.colors.primarySoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name={feature.icon} size={18} color={theme.colors.primary} />
              </View>
              <View style={{ flex: 1, gap: 1 }}>
                <AppText variant="bodyStrong">{feature.title}</AppText>
                <AppText variant="caption" tone="secondary">
                  {feature.description}
                </AppText>
              </View>
            </View>
          ))}
        </View>

        <View style={{ gap: theme.spacing.sm }}>
          <Button label="Get started" size="lg" fullWidth onPress={() => finish('/(tabs)/library')} />
          <Button label="Skip" variant="ghost" onPress={() => finish('/(tabs)/home')} />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  feature: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
