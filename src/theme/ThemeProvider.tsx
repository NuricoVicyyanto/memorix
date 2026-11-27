import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { useSettingsStore } from '@/store/settingsStore';
import { themes, type Theme } from './tokens';

const ThemeContext = createContext<Theme>(themes.light);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const mode = useSettingsStore((state) => state.themeMode);
  const systemScheme = useColorScheme();

  const theme = useMemo(() => {
    const resolved = mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;
    return themes[resolved];
  }, [mode, systemScheme]);

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

export { themes, type Theme } from './tokens';
