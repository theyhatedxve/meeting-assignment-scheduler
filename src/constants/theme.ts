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
  bg: '#F5F6F5',
  card: '#FFFFFF',
  elevated: '#ECEFEE',
  pressed: '#E3E8E6',
  accent: '#0B6E66',
  accentSoft: '#E4F2F0',
  text: '#111D1C',
  textMuted: '#5C6C69',
  border: '#CDD6D3',
  divider: '#E8ECEB',
  warningBg: '#FDF5E6',
  warningText: '#8C5800',
  error: '#B42318',
  errorBg: '#FEF0EE',
  success: '#087443',
  successBg: '#E7F6EE',
  onAccent: '#FFFFFF',
};

export const DARK_PALETTE: AppPalette = {
  isDark: true,
  bg: '#0A0F0F',
  card: '#131B1B',
  elevated: '#1B2626',
  pressed: '#223030',
  accent: '#34C6B9',
  accentSoft: '#13312F',
  text: '#F0F4F3',
  textMuted: '#8FA39F',
  border: '#2B3B3A',
  divider: '#1F2B2A',
  warningBg: '#2B210E',
  warningText: '#F0BD4F',
  error: '#F97066',
  errorBg: '#321716',
  success: '#47CD89',
  successBg: '#102C1E',
  onAccent: '#071413',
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
