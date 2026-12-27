import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CalendarDays, Share2, Users } from 'lucide-react-native';
import { RADII, SPACING } from '../../constants/theme';
import { useAppTheme } from '../../state/ThemeContext';
import { AppCard } from '../common/AppCard';

const GUIDE_STEPS = [
  {
    key: 'publishers',
    icon: Users,
    title: 'Assign Publishers',
    description:
      'Manage separate Technical, Midweek, and Weekend publisher lists, or import from CSV, PNG, or PDF.',
  },
  {
    key: 'schedule',
    icon: CalendarDays,
    title: 'Schedule with built-in rules',
    description:
      'Extract weekly programs from WOL and assign parts with automatic role limits and 7-day technical cooldowns.',
  },
  {
    key: 'export',
    icon: Share2,
    title: 'Export and share offline',
    description:
      'Generate crisp Monochrome PNGs, S-140 schedules, and S-89 slips ready for Messenger or printing.',
  },
] as const;

export function OnboardingGuideStep() {
  const { palette } = useAppTheme();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.heading, { color: palette.text }]}>
          How it works
        </Text>
        <Text style={[styles.subtitle, { color: palette.textMuted }]}>
          Three simple steps to manage every meeting schedule locally on your
          device.
        </Text>
      </View>

      <AppCard style={styles.card}>
        {GUIDE_STEPS.map((item, index) => {
          const Icon = item.icon;
          const isFirst = index === 0;
          return (
            <View
              key={item.key}
              style={[
                styles.row,
                !isFirst && [
                  styles.rowDivider,
                  { borderTopColor: palette.divider },
                ],
              ]}
            >
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: palette.elevated },
                ]}
              >
                <Icon size={18} color={palette.text} strokeWidth={1.9} />
              </View>
              <View style={styles.rowCopy}>
                <Text style={[styles.rowTitle, { color: palette.text }]}>
                  {item.title}
                </Text>
                <Text
                  style={[styles.rowDescription, { color: palette.textMuted }]}
                >
                  {item.description}
                </Text>
              </View>
            </View>
          );
        })}
      </AppCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: SPACING.md,
    gap: SPACING.xl,
  },
  header: {
    gap: SPACING.xs,
  },
  heading: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.6,
    lineHeight: 32,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  card: {
    paddingVertical: SPACING.xl,
    paddingHorizontal: SPACING.lg,
    gap: SPACING.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  rowDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: SPACING.lg,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  rowCopy: {
    flex: 1,
    gap: 4,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
    lineHeight: 20,
  },
  rowDescription: {
    fontSize: 13,
    lineHeight: 19,
  },
});
