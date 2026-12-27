export type ThemeMode = 'system' | 'light' | 'dark';

export interface AppPalette {
  readonly isDark: boolean;
  readonly bg: string;
  readonly card: string;
  readonly elevated: string;
  readonly accent: string;
  readonly accentPressed: string;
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
  bg: '#F4F7F6',
  card: '#FFFFFF',
  elevated: '#EDF3F1',
  accent: '#087A71',
  accentPressed: '#065E57',
  accentSoft: '#E1F3F1',
  text: '#183130',
  textMuted: '#536B65',
  border: '#768A83',
  divider: '#E4EBE7',
  warningBg: '#FEF6E4',
  warningText: '#9A6300',
  error: '#B42318',
  errorBg: '#FEECEB',
  success: '#067647',
  successBg: '#E6F6EE',
  onAccent: '#FFFFFF',
};

export const DARK_PALETTE: AppPalette = {
  isDark: true,
  bg: '#0E1514',
  card: '#16201E',
  elevated: '#1E2B28',
  accent: '#2AB5A8',
  accentPressed: '#21968B',
  accentSoft: '#143532',
  text: '#EDF4F2',
  textMuted: '#9BB0AA',
  border: '#3B4F4A',
  divider: '#243330',
  warningBg: '#352A14',
  warningText: '#F2C14E',
  error: '#F97066',
  errorBg: '#3A1918',
  success: '#47CD89',
  successBg: '#123324',
  onAccent: '#0B1615',
};

export const RADII = {
  control: 14,
  card: 20,
  pill: 999,
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;
