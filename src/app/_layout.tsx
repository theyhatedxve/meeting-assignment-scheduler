import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AnimatedSplash } from '../components/brand/AnimatedSplash';
import { getDatabase } from '../data/database';
import { loadCongregationSettings } from '../data/repositories/congregationRepo';
import { AppRefreshProvider } from '../state/AppRefreshContext';
import { ThemeProvider, useAppTheme } from '../state/ThemeContext';

function RootNavigator() {
  const { palette } = useAppTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: palette.card },
        headerTintColor: palette.text,
        contentStyle: { backgroundColor: palette.bg },
      }}
    >
      <Stack.Screen name="onboarding" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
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
        options={{ title: 'Import Publishers' }}
      />
      <Stack.Screen
        name="settings/congregation-profile"
        options={{ title: 'Congregation Profile' }}
      />
    </Stack>
  );
}

function RootShell() {
  const { palette, setMode } = useAppTheme();
  const [dbReady, setDbReady] = useState(false);
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      await getDatabase();
      const settings = await loadCongregationSettings();
      if (active) {
        setMode(settings.themeMode);
        setDbReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [setMode]);

  const showSplash = !dbReady || !splashDone;

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <StatusBar style={palette.isDark ? 'light' : 'dark'} />
      {dbReady ? <RootNavigator /> : null}
      {showSplash ? (
        <View style={styles.splashOverlay}>
          <AnimatedSplash onFinish={() => setSplashDone(true)} />
        </View>
      ) : null}
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider initialMode="system">
        <AppRefreshProvider>
          <RootShell />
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
