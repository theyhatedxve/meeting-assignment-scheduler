import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CARD_SHADOW, RADII, SPACING } from '../../constants/theme';
import { useAppTheme } from '../../state/ThemeContext';
import { BrandLogo } from '../brand/BrandLogo';

const CAPABILITIES = [
  'Technical 7-Day Guard',
  'KHMS Midweek & S-89',
  'Weekend & Local Backup',
] as const;

export function OnboardingIntroStep() {
  const { palette } = useAppTheme();

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.logoTile,
          !palette.isDark && CARD_SHADOW,
          {
            backgroundColor: palette.card,
            borderColor: palette.divider,
          },
        ]}
      >
        <BrandLogo
          size={76}
          color={palette.accent}
          bgColor={palette.card}
        />
      </View>

      <View style={styles.copyBlock}>
        <Text style={[styles.title, { color: palette.text }]}>
          Meeting Assignments
        </Text>
        <Text style={[styles.body, { color: palette.textMuted }]}>
          A 100% offline local scheduler on your phone for Technical duties,
          Midweek (KHMS), and Weekend meetings.
        </Text>
      </View>

      <View style={styles.pillRow}>
        {CAPABILITIES.map((label) => (
          <View
            key={label}
            style={[
              styles.pill,
              {
                backgroundColor: palette.card,
                borderColor: palette.divider,
              },
            ]}
          >
            <View
              style={[styles.dot, { backgroundColor: palette.accent }]}
            />
            <Text style={[styles.pillText, { color: palette.text }]}>
              {label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xxl,
    gap: SPACING.xl,
  },
  logoTile: {
    width: 112,
    height: 112,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyBlock: {
    alignItems: 'center',
    gap: SPACING.sm,
    maxWidth: 340,
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: -0.7,
    lineHeight: 36,
    textAlign: 'center',
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SPACING.sm,
    paddingTop: SPACING.xs,
    maxWidth: 360,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderRadius: RADII.pill,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    paddingVertical: 7,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: RADII.pill,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
});
