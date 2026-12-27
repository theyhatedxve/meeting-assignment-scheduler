import React, { useEffect, useState } from 'react';
import { StyleSheet, View, useColorScheme } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AnimatedSplash } from '../components/brand/AnimatedSplash';
import {
  DARK_PALETTE,
  LIGHT_PALETTE,
  type ThemeMode,
} from '../constants/theme';
import { getDatabase } from '../data/database';
import { loadCongregationSettings } from '../data/repositories/congregationRepo';
import { AppRefreshProvider } from '../state/AppRefreshContext';
import { AppUpdateProvider } from '../state/AppUpdateContext';
import { ThemeProvider, useAppTheme } from '../state/ThemeContext';

interface BootState {
  readonly isNewUser: boolean;
  readonly initialTheme: ThemeMode;
}

function RootNavigator() {
  const { palette } = useAppTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: palette.card },
        headerTintColor: palette.text,
        contentStyle: { backgroundColor: palette.bg },
        animation: 'slide_from_right',
        animationDuration: 240,
      }}
    >
      <Stack.Screen
        name="onboarding"
        options={{ headerShown: false, animation: 'fade' }}
      />
      <Stack.Screen
        name="(tabs)"
        options={{ headerShown: false, animation: 'fade' }}
      />
      <Stack.Screen
        name="preview/technical"
        options={{ title: 'Technical Schedule Preview' }}
      />
      <Stack.Screen
        name="preview/midweek"
        options={{ title: 'Midweek S-140 & S-89 Export' }}
      />
      <Stack.Screen
        name="preview/weekend"
        options={{ title: 'Weekend Schedule Preview' }}
      />
      <Stack.Screen
        name="import/publishers"
        options={{
          title: 'Import Publishers',
          animation: 'fade_from_bottom',
        }}
      />
      <Stack.Screen
        name="settings/congregation-profile"
        options={{ title: 'Congregation Profile' }}
      />
      <Stack.Screen
        name="settings/updates"
        options={{ title: 'Software Update' }}
      />
      <Stack.Screen
        name="settings/about"
        options={{ title: 'About' }}
      />
    </Stack>
  );
}

function RootShell({ isNewUser }: { readonly isNewUser: boolean }) {
  const { palette } = useAppTheme();
  const [splashDone, setSplashDone] = useState(false);

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <StatusBar style={palette.isDark ? 'light' : 'dark'} />
      <RootNavigator />
      {!splashDone ? (
        <View style={styles.splashOverlay}>
          <AnimatedSplash
            isNewUser={isNewUser}
            onFinish={() => setSplashDone(true)}
          />
        </View>
      ) : null}
    </View>
  );
}

export default function RootLayout() {
  const systemScheme = useColorScheme();
  const [bootState, setBootState] = useState<BootState | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await getDatabase();
        const settings = await loadCongregationSettings();
        if (active) {
          setBootState({
            isNewUser: !settings.onboardingCompleted,
            initialTheme: settings.themeMode,
          });
        }
      } catch {
        if (active) {
          setBootState({ isNewUser: false, initialTheme: 'system' });
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (!bootState) {
    const fallbackBg =
      systemScheme === 'dark' ? DARK_PALETTE.bg : LIGHT_PALETTE.bg;
    return <View style={[styles.root, { backgroundColor: fallbackBg }]} />;
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider initialMode={bootState.initialTheme}>
        <AppRefreshProvider>
          <AppUpdateProvider>
            <RootShell isNewUser={bootState.isNewUser} />
          </AppUpdateProvider>
        </AppRefreshProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  splashOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 999,
  },
});
