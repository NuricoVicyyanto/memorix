import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { initDatabase } from '@/database/client';
import { useSettingsStore } from '@/store/settingsStore';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { AppText, Button } from '@/components/ui';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');

  const boot = useCallback(async () => {
    setStatus('loading');
    setErrorMessage('');
    try {
      await initDatabase();
      await useSettingsStore.getState().load();
      setStatus('ready');
    } catch (error) {
      setStatus('error');
      setErrorMessage(error instanceof Error ? error.message : 'Could not open the local database.');
    } finally {
      await SplashScreen.hideAsync().catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    // Bootstrapping the database is an external side effect; state changes are
    // the intended result of that async work.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void boot();
  }, [boot]);

  return (
    <ThemeProvider>
      <ThemedStatusBar />
      {status === 'ready' ? (
        <RootNavigator />
      ) : status === 'error' ? (
        <BootError message={errorMessage} onRetry={boot} />
      ) : (
        <BootLoading />
      )}
    </ThemeProvider>
  );
}

function RootNavigator() {
  const theme = useTheme();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="index" options={{ animation: 'none' }} />
      <Stack.Screen name="(tabs)" options={{ animation: 'none' }} />
      <Stack.Screen name="onboarding" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
      <Stack.Screen name="deck/new" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      <Stack.Screen name="deck/[id]/index" />
      <Stack.Screen name="deck/[id]/edit" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      <Stack.Screen name="deck/[id]/card/new" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      <Stack.Screen name="deck/[id]/card/[cardId]" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      <Stack.Screen name="review/session" options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="settings" />
    </Stack>
  );
}

function ThemedStatusBar() {
  const theme = useTheme();
  return <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />;
}

function BootLoading() {
  const theme = useTheme();
  return (
    <View style={[styles.boot, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.logo, { backgroundColor: theme.colors.primary }]}>
        <AppText variant="title" style={{ color: theme.colors.textOnPrimary }}>
          M
        </AppText>
      </View>
      <AppText variant="title">Memorix</AppText>
      <ActivityIndicator color={theme.colors.primary} />
      <AppText variant="caption" tone="muted">
        Getting things ready…
      </AppText>
    </View>
  );
}

function BootError({ message, onRetry }: { message: string; onRetry: () => void }) {
  const theme = useTheme();
  return (
    <View style={[styles.boot, { backgroundColor: theme.colors.background, paddingHorizontal: 32 }]}>
      <AppText variant="title" align="center">
        Could not open your database
      </AppText>
      <AppText variant="body" tone="secondary" align="center">
        {message}
      </AppText>
      <Button label="Try again" icon="refresh" onPress={onRetry} />
      <AppText variant="micro" tone="muted" align="center">
        Your data lives on this device. Try closing and reopening the app.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  boot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
});
