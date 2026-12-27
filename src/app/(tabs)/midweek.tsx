import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { AppCard } from '../../components/common/AppCard';
import { AppScreen } from '../../components/common/AppScreen';
import { useAppTheme } from '../../state/ThemeContext';

export default function MidweekTabScreen() {
  const { palette } = useAppTheme();

  return (
    <AppScreen>
      <Text style={[styles.title, { color: palette.text }]}>
        Midweek Scheduler (KHMS)
      </Text>
      <AppCard>
        <Text style={[styles.heading, { color: palette.text }]}>
          Coming in Phase 4
        </Text>
        <Text style={[styles.body, { color: palette.textMuted }]}>
          Full weekly & monthly OCLM editor (Main Hall + optional Auxiliary Class),
          S-140 schedule export, and individual/4-up S-89 student assignment slips.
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
