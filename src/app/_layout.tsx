import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { ThemeMode } from '../constants/theme';
import { getDatabase } from '../data/database';
import { loadCongregationSettings } from '../data/repositories/congregationRepo';
import { AppRefreshProvider } from '../state/AppRefreshContext';
import { ThemeProvider, useAppTheme } from '../state/ThemeContext';

function RootNavigator() {
  const { palette } = useAppTheme();

  return (
    <>
      <StatusBar style={palette.isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: palette.card },
          headerTintColor: palette.text,
          contentStyle: { backgroundColor: palette.bg },
        }}
      >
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
    </>
  );
}

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [initialTheme, setInitialTheme] = useState<ThemeMode>('system');

  useEffect(() => {
    let active = true;
    (async () => {
      await getDatabase();
      const settings = await loadCongregationSettings();
      if (active) {
        setInitialTheme(settings.themeMode);
        setReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (!ready) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#111111" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider initialMode={initialTheme}>
        <AppRefreshProvider>
          <RootNavigator />
        </AppRefreshProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F6F6F6',
  },
});
