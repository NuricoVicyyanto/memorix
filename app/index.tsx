import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { getRepositories } from '@/database/client';
import { SETTINGS_KEYS } from '@/constants/settings';
import { useTheme } from '@/theme/ThemeProvider';

export default function Index() {
  const theme = useTheme();
  const [target, setTarget] = useState<'/(tabs)/home' | '/onboarding' | null>(null);

  useEffect(() => {
    let active = true;
    getRepositories()
      .settings.get(SETTINGS_KEYS.onboardingDone)
      .then((value) => {
        if (!active) return;
        setTarget(value === 'true' ? '/(tabs)/home' : '/onboarding');
      })
      .catch(() => {
        if (active) setTarget('/(tabs)/home');
      });
    return () => {
      active = false;
    };
  }, []);

  if (!target) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.background }}>
        <ActivityIndicator color={theme.colors.primary} />
      </View>
    );
  }

  return <Redirect href={target} />;
}
