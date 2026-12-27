import React from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { LANGUAGE_OPTIONS } from '../../constants/meetingStrings';
import { RADII, SPACING } from '../../constants/theme';
import type { WolLanguage } from '../../domain/imports/wolParser';
import { useAppTheme } from '../../state/ThemeContext';
import { AppCard } from '../common/AppCard';
import { AppInput } from '../common/AppInput';
import { SegmentedControl } from '../common/SegmentedControl';

const MIDWEEK_DAYS = [
  { key: 1, label: 'Mon' },
  { key: 2, label: 'Tue' },
  { key: 3, label: 'Wed' },
  { key: 4, label: 'Thu' },
  { key: 5, label: 'Fri' },
] as const;

const WEEKEND_DAYS = [
  { key: 6, label: 'Sat' },
  { key: 7, label: 'Sun' },
] as const;

export interface OnboardingSetupStepProps {
  readonly congregationName: string;
  readonly onChangeCongregationName: (value: string) => void;
  readonly nameError?: string | null;
  readonly programLanguage: WolLanguage;
  readonly onChangeProgramLanguage: (language: WolLanguage) => void;
  readonly midweekDay: number;
  readonly onChangeMidweekDay: (day: number) => void;
  readonly weekendDay: number;
  readonly onChangeWeekendDay: (day: number) => void;
  readonly enableAuxClass: boolean;
  readonly onChangeEnableAuxClass: (enabled: boolean) => void;
}

export function OnboardingSetupStep({
  congregationName,
  onChangeCongregationName,
  nameError,
  programLanguage,
  onChangeProgramLanguage,
  midweekDay,
  onChangeMidweekDay,
  weekendDay,
  onChangeWeekendDay,
  enableAuxClass,
  onChangeEnableAuxClass,
}: OnboardingSetupStepProps) {
  const { palette } = useAppTheme();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.heading, { color: palette.text }]}>
          Set up your congregation
        </Text>
        <Text style={[styles.subtitle, { color: palette.textMuted }]}>
          You can change these anytime in Settings.
        </Text>
      </View>

      <AppCard>
        <AppInput
          label="Congregation Name *"
          value={congregationName}
          onChangeText={onChangeCongregationName}
          placeholder="e.g. Central Congregation"
          autoCapitalize="words"
          returnKeyType="done"
          error={nameError}
        />

        <View style={styles.field}>
          <Text style={[styles.label, { color: palette.text }]}>
            Meeting Language
          </Text>
          <SegmentedControl
            options={LANGUAGE_OPTIONS}
            value={programLanguage}
            onChange={onChangeProgramLanguage}
          />
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: palette.text }]}>
            Midweek Meeting Day
          </Text>
          <View style={styles.chipRow}>
            {MIDWEEK_DAYS.map((day) => {
              const active = midweekDay === day.key;
              return (
                <Pressable
                  key={day.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => onChangeMidweekDay(day.key)}
                  style={({ pressed }) => [
                    styles.pillChip,
                    {
                      backgroundColor: active
                        ? palette.accent
                        : pressed
                          ? palette.pressed
                          : palette.elevated,
                      borderColor: active ? palette.accent : palette.border,
                      transform: [{ scale: pressed ? 0.96 : 1 }],
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? palette.onAccent : palette.text },
                    ]}
                  >
                    {day.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: palette.text }]}>
            Weekend Meeting Day
          </Text>
          <View style={styles.chipRow}>
            {WEEKEND_DAYS.map((day) => {
              const active = weekendDay === day.key;
              return (
                <Pressable
                  key={day.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => onChangeWeekendDay(day.key)}
                  style={({ pressed }) => [
                    styles.pillChip,
                    styles.weekendChip,
                    {
                      backgroundColor: active
                        ? palette.accent
                        : pressed
                          ? palette.pressed
                          : palette.elevated,
                      borderColor: active ? palette.accent : palette.border,
                      transform: [{ scale: pressed ? 0.96 : 1 }],
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? palette.onAccent : palette.text },
                    ]}
                  >
                    {day.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={[styles.switchRow, { borderColor: palette.divider }]}>
          <View style={styles.switchCopy}>
            <Text style={[styles.label, { color: palette.text }]}>
              Auxiliary Class
            </Text>
            <Text style={[styles.helper, { color: palette.textMuted }]}>
              Adds Auxiliary Hall slots and S-89 slips in the Midweek Scheduler.
            </Text>
          </View>
          <Switch
            value={enableAuxClass}
            onValueChange={onChangeEnableAuxClass}
            trackColor={{ false: palette.border, true: palette.accent }}
            thumbColor={palette.onAccent}
          />
        </View>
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
  field: {
    gap: SPACING.sm,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  helper: {
    fontSize: 12,
    lineHeight: 17,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  pillChip: {
    minWidth: 54,
    minHeight: 38,
    borderRadius: RADII.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.md,
  },
  weekendChip: {
    minWidth: 80,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: SPACING.md,
    gap: SPACING.md,
  },
  switchCopy: {
    flex: 1,
    gap: 3,
  },
});
