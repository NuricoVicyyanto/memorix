export interface ThemeColors {
  background: string;
  surface: string;
  surfaceMuted: string;
  surfaceElevated: string;
  border: string;
  borderStrong: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  textOnPrimary: string;
  primary: string;
  primarySoft: string;
  accent: string;
  accentSoft: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  overlay: string;
  chartTrack: string;
}

export interface Theme {
  mode: 'light' | 'dark';
  colors: ThemeColors;
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
    xxl: number;
  };
  radius: {
    sm: number;
    md: number;
    lg: number;
    xl: number;
    pill: number;
  };
  typography: {
    display: { fontSize: number; lineHeight: number; fontWeight: '700'; letterSpacing?: number };
    title: { fontSize: number; lineHeight: number; fontWeight: '700'; letterSpacing?: number };
    heading: { fontSize: number; lineHeight: number; fontWeight: '600'; letterSpacing?: number };
    body: { fontSize: number; lineHeight: number; fontWeight: '400'; letterSpacing?: number };
    bodyStrong: { fontSize: number; lineHeight: number; fontWeight: '600'; letterSpacing?: number };
    caption: { fontSize: number; lineHeight: number; fontWeight: '500'; letterSpacing?: number };
    micro: { fontSize: number; lineHeight: number; fontWeight: '500'; letterSpacing?: number };
  };
}

const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

const radius = { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 } as const;

const typography: Theme['typography'] = {
  display: { fontSize: 32, lineHeight: 38, fontWeight: '700', letterSpacing: -0.6 },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '700', letterSpacing: -0.4 },
  heading: { fontSize: 18, lineHeight: 24, fontWeight: '600', letterSpacing: -0.2 },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' },
  bodyStrong: { fontSize: 15, lineHeight: 22, fontWeight: '600' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  micro: { fontSize: 11, lineHeight: 14, fontWeight: '500' },
};

const lightColors: ThemeColors = {
  background: '#FBFAF7',
  surface: '#FFFFFF',
  surfaceMuted: '#F4F1EB',
  surfaceElevated: '#FFFFFF',
  border: '#E7E2D9',
  borderStrong: '#D6CFC2',
  text: '#12161C',
  textSecondary: '#59616D',
  textMuted: '#8A919C',
  textOnPrimary: '#FFFFFF',
  primary: '#1F3A5F',
  primarySoft: '#E8EFF7',
  accent: '#4C7FB8',
  accentSoft: '#EAF1F9',
  success: '#3E7C5A',
  successSoft: '#E4F0E9',
  warning: '#A9781C',
  warningSoft: '#FBF1DC',
  danger: '#A8453C',
  dangerSoft: '#F8E8E6',
  overlay: 'rgba(13, 18, 26, 0.45)',
  chartTrack: '#EDE9E1',
};

const darkColors: ThemeColors = {
  background: '#0E1116',
  surface: '#161B22',
  surfaceMuted: '#1C232C',
  surfaceElevated: '#1B222B',
  border: '#2A323D',
  borderStrong: '#3A444F',
  text: '#F2F4F7',
  textSecondary: '#A9B2BE',
  textMuted: '#7C8795',
  textOnPrimary: '#0E1116',
  primary: '#9DBBE0',
  primarySoft: '#1B2A3B',
  accent: '#6FA0D8',
  accentSoft: '#1A2734',
  success: '#7FB89A',
  successSoft: '#17291F',
  warning: '#D9AC63',
  warningSoft: '#2F2718',
  danger: '#DE958E',
  dangerSoft: '#301D1C',
  overlay: 'rgba(0, 0, 0, 0.65)',
  chartTrack: '#232B35',
};

export const lightTheme: Theme = {
  mode: 'light',
  colors: lightColors,
  spacing,
  radius,
  typography,
};

export const darkTheme: Theme = {
  mode: 'dark',
  colors: darkColors,
  spacing,
  radius,
  typography,
};

export const themes: Record<'light' | 'dark', Theme> = {
  light: lightTheme,
  dark: darkTheme,
};
