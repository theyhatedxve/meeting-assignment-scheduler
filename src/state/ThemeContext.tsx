import React, { createContext, useContext, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import {
  DARK_PALETTE,
  LIGHT_PALETTE,
  type AppPalette,
  type ThemeMode,
} from '../constants/theme';

interface ThemeContextValue {
  readonly mode: ThemeMode;
  readonly palette: AppPalette;
  readonly setMode: (next: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({
  initialMode = 'system',
  children,
}: {
  initialMode?: ThemeMode;
  children: React.ReactNode;
}) {
  const systemScheme = useColorScheme();
  const [mode, setMode] = useState<ThemeMode>(initialMode);

  const value = useMemo<ThemeContextValue>(() => {
    const resolvedDark =
      mode === 'dark' || (mode === 'system' && systemScheme === 'dark');
    return {
      mode,
      palette: resolvedDark ? DARK_PALETTE : LIGHT_PALETTE,
      setMode,
    };
  }, [mode, systemScheme]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useAppTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useAppTheme must be used inside ThemeProvider.');
  }
  return ctx;
}
