import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { AppButton } from '../../components/common/AppButton';
import { AppCard } from '../../components/common/AppCard';
import { AppInput } from '../../components/common/AppInput';
import { AppScreen } from '../../components/common/AppScreen';
import { SegmentedControl } from '../../components/common/SegmentedControl';
import { LANGUAGE_OPTIONS } from '../../constants/meetingStrings';
import { RADII, SPACING } from '../../constants/theme';
import {
  loadCongregationSettings,
  saveCongregationSettings,
} from '../../data/repositories/congregationRepo';
import type { WolLanguage } from '../../domain/imports/wolParser';
import { useAppRefresh } from '../../state/AppRefreshContext';
import { useAppTheme } from '../../state/ThemeContext';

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

export default function CongregationProfileScreen() {
  const { palette } = useAppTheme();
  const { bumpRevision } = useAppRefresh();

  const [congName, setCongName] = useState('');
  const [programLanguage, setProgramLanguage] = useState<WolLanguage>('en');
  const [midweekDay, setMidweekDay] = useState(3);
  const [weekendDay, setWeekendDay] = useState(7);
  const [enableAux, setEnableAux] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const settings = await loadCongregationSettings();
      if (!active) return;
      setCongName(settings.congregationName);
      setProgramLanguage(settings.programLanguage);
      setMidweekDay(settings.midweekDay);
      setWeekendDay(settings.weekendDay);
      setEnableAux(settings.enableAuxClass);
    })();
    return () => {
      active = false;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setToast(null);
    if (timerRef.current) clearTimeout(timerRef.current);
    try {
      const saved = await saveCongregationSettings({
        congregationName: congName,
        programLanguage,
        midweekDay,
        weekendDay,
        enableAuxClass: enableAux,
      });
      setCongName(saved.congregationName);
      bumpRevision();
      setToast('Congregation profile saved locally');
      timerRef.current = setTimeout(() => setToast(null), 2600);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppScreen>
      <View style={styles.intro}>
        <Text style={[styles.subtitle, { color: palette.textMuted }]}>
          Configure your congregation name, default meeting days, and auxiliary
          class layout for generated schedules and slips.
        </Text>
      </View>

      <AppCard>
        <AppInput
          label="Congregation Name"
          value={congName}
          onChangeText={setCongName}
          placeholder="e.g. Central Congregation"
          autoCapitalize="words"
          returnKeyType="done"
        />

        <View style={styles.field}>
          <Text style={[styles.label, { color: palette.text }]}>
            Meeting Language
          </Text>
          <SegmentedControl
            options={LANGUAGE_OPTIONS}
            value={programLanguage}
            onChange={setProgramLanguage}
          />
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: palette.text }]}>
            Default Midweek Meeting Day
          </Text>
          <View style={styles.chipRow}>
            {MIDWEEK_DAYS.map((day) => {
              const active = midweekDay === day.key;
              return (
                <Pressable
                  key={day.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setMidweekDay(day.key)}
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
            Default Weekend Meeting Day
          </Text>
          <View style={styles.chipRow}>
            {WEEKEND_DAYS.map((day) => {
              const active = weekendDay === day.key;
              return (
                <Pressable
                  key={day.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setWeekendDay(day.key)}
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
              Enable Auxiliary Class (Midweek)
            </Text>
            <Text style={[styles.helper, { color: palette.textMuted }]}>
              Adds Auxiliary Hall slots and S-89 slips in the Midweek Scheduler.
            </Text>
          </View>
          <Switch
            value={enableAux}
            onValueChange={setEnableAux}
            trackColor={{ false: palette.border, true: palette.accent }}
            thumbColor={palette.onAccent}
          />
        </View>
      </AppCard>

      <AppButton
        label="Save Profile"
        onPress={handleSave}
        loading={saving}
        icon={<Check size={17} color={palette.onAccent} strokeWidth={2.25} />}
      />

      {toast ? (
        <View
          accessibilityLiveRegion="polite"
          style={[
            styles.toast,
            {
              backgroundColor: palette.successBg,
              borderColor: palette.divider,
            },
          ]}
        >
          <Check size={15} color={palette.success} strokeWidth={2.5} />
          <Text style={[styles.toastText, { color: palette.success }]}>
            {toast}
          </Text>
        </View>
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  intro: { paddingTop: SPACING.xs },
  subtitle: { fontSize: 14, lineHeight: 20 },
  field: { gap: SPACING.sm },
  label: { fontSize: 13, fontWeight: '600', letterSpacing: -0.1 },
  helper: { fontSize: 12, lineHeight: 17 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  pillChip: {
    minWidth: 56,
    minHeight: 40,
    borderRadius: RADII.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
  },
  weekendChip: {
    minWidth: 84,
  },
  chipText: { fontSize: 13, fontWeight: '600' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: SPACING.md,
    gap: SPACING.md,
  },
  switchCopy: { flex: 1, gap: 3 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: SPACING.xs,
    borderRadius: RADII.pill,
    borderWidth: 1,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
  },
  toastText: { fontSize: 13, fontWeight: '600' },
});
