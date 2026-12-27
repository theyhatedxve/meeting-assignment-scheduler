import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { AppCard } from '../../components/common/AppCard';
import { AppScreen } from '../../components/common/AppScreen';
import { useAppTheme } from '../../state/ThemeContext';

export default function WeekendTabScreen() {
  const { palette } = useAppTheme();

  return (
    <AppScreen>
      <Text style={[styles.title, { color: palette.text }]}>
        Weekend Scheduler
      </Text>
      <AppCard>
        <Text style={[styles.heading, { color: palette.text }]}>
          Coming in Phase 5
        </Text>
        <Text style={[styles.body, { color: palette.textMuted }]}>
          Full Weekend program editor: Chairman, Prayers, Public Talk (Local or
          Visiting Speaker & Congregation), Watchtower Conductor & Reader, and
          Special Event modes.
        </Text>
      </AppCard>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '700' },
  heading: { fontSize: 16, fontWeight: '600' },
  body: { fontSize: 14, lineHeight: 20 },
});
