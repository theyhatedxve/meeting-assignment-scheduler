import { Platform, type ViewStyle } from 'react-native';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface AppPalette {
  readonly isDark: boolean;
  readonly bg: string;
  readonly card: string;
  readonly elevated: string;
  readonly pressed: string;
  readonly accent: string;
  readonly accentSoft: string;
  readonly text: string;
  readonly textMuted: string;
  readonly border: string;
  readonly divider: string;
  readonly warningBg: string;
  readonly warningText: string;
  readonly error: string;
  readonly errorBg: string;
  readonly success: string;
  readonly successBg: string;
  readonly onAccent: string;
}

export const LIGHT_PALETTE: AppPalette = {
  isDark: false,
  bg: '#F6F6F6',
  card: '#FFFFFF',
  elevated: '#EFEFEF',
  pressed: '#E4E4E4',
  accent: '#111111',
  accentSoft: '#EAEAEA',
  text: '#111111',
  textMuted: '#636363',
  border: '#D4D4D4',
  divider: '#E8E8E8',
  warningBg: '#F7F3E8',
  warningText: '#7A5400',
  error: '#B42318',
  errorBg: '#FDECEC',
  success: '#1A6B3C',
  successBg: '#EAF4EE',
  onAccent: '#FFFFFF',
};

export const DARK_PALETTE: AppPalette = {
  isDark: true,
  bg: '#0A0A0A',
  card: '#141414',
  elevated: '#1E1E1E',
  pressed: '#272727',
  accent: '#F5F5F5',
  accentSoft: '#242424',
  text: '#F5F5F5',
  textMuted: '#999999',
  border: '#2E2E2E',
  divider: '#222222',
  warningBg: '#262012',
  warningText: '#E6B84F',
  error: '#F97066',
  errorBg: '#2E1514',
  success: '#47CD89',
  successBg: '#122A1C',
  onAccent: '#0A0A0A',
};

export const RADII = {
  sm: 10,
  control: 14,
  card: 22,
  pill: 999,
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const CARD_SHADOW: ViewStyle = Platform.select({
  ios: {
    shadowColor: '#0A1C1B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
  },
  android: { elevation: 1 },
  default: {},
});

export const PILL_SHADOW: ViewStyle = Platform.select({
  ios: {
    shadowColor: '#0A1C1B',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  android: { elevation: 2 },
  default: {},
});
