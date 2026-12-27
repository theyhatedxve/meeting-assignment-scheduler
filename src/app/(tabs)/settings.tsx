import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { AppButton } from '../../components/common/AppButton';
import { AppCard } from '../../components/common/AppCard';
import { AppInput } from '../../components/common/AppInput';
import { AppScreen } from '../../components/common/AppScreen';
import { SegmentedControl } from '../../components/common/SegmentedControl';
import { BackupSettingsCard } from '../../components/settings/BackupSettingsCard';
import { RADII, SPACING, type ThemeMode } from '../../constants/theme';
import {
  loadCongregationSettings,
  saveCongregationSettings,
} from '../../data/repositories/congregationRepo';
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

const THEME_OPTIONS = [
  { key: 'system', label: 'System' },
  { key: 'light', label: 'Light' },
  { key: 'dark', label: 'Dark' },
] as const;

export default function SettingsScreen() {
  const { palette, mode, setMode } = useAppTheme();
  const { bumpRevision } = useAppRefresh();

  const [congName, setCongName] = useState('');
  const [midweekDay, setMidweekDay] = useState(3);
  const [weekendDay, setWeekendDay] = useState(7);
  const [enableAux, setEnableAux] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const reloadSettings = useCallback(async () => {
    const s = await loadCongregationSettings();
    setCongName(s.congregationName);
    setMidweekDay(s.midweekDay);
    setWeekendDay(s.weekendDay);
    setEnableAux(s.enableAuxClass);
    setMode(s.themeMode);
  }, [setMode]);

  useEffect(() => {
    reloadSettings();
  }, [reloadSettings]);

  const handleSave = async () => {
    setSaving(true);
    setStatus(null);
    try {
      await saveCongregationSettings({
        congregationName: congName,
        midweekDay,
        weekendDay,
        enableAuxClass: enableAux,
        themeMode: mode,
      });
      bumpRevision();
      setStatus('Settings saved locally.');
    } finally {
      setSaving(false);
    }
  };

  const handleThemeChange = async (next: ThemeMode) => {
    setMode(next);
    await saveCongregationSettings({ themeMode: next });
  };

  return (
    <AppScreen>
      <Text style={[styles.title, { color: palette.text }]}>Settings</Text>

      <AppCard>
        <Text style={[styles.heading, { color: palette.text }]}>
          Congregation Profile
        </Text>
        <AppInput
          label="Congregation Name"
          value={congName}
          onChangeText={setCongName}
          placeholder="e.g. Central Congregation"
        />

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
                  onPress={() => setMidweekDay(day.key)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? palette.accent : palette.elevated,
                      borderColor: active ? palette.accent : palette.border,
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
                  onPress={() => setWeekendDay(day.key)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? palette.accent : palette.elevated,
                      borderColor: active ? palette.accent : palette.border,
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
          <Switch value={enableAux} onValueChange={setEnableAux} />
        </View>

        <AppButton
          label="Save Congregation Settings"
          onPress={handleSave}
          loading={saving}
        />
        {status ? (
          <Text style={[styles.status, { color: palette.success }]}>
            {status}
          </Text>
        ) : null}
      </AppCard>

      <AppCard>
        <Text style={[styles.heading, { color: palette.text }]}>Appearance</Text>
        <SegmentedControl
          options={THEME_OPTIONS}
          value={mode}
          onChange={handleThemeChange}
        />
      </AppCard>

      <BackupSettingsCard
        onDataReplaced={async () => {
          bumpRevision();
          await reloadSettings();
        }}
        onDataReset={async () => {
          bumpRevision();
          await reloadSettings();
          setStatus('All local data cleared.');
        }}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.5, paddingTop: 4 },
  heading: { fontSize: 16, fontWeight: '600' },
  field: { gap: SPACING.xs },
  label: { fontSize: 13, fontWeight: '600' },
  helper: { fontSize: 12, lineHeight: 17 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  chip: {
    minWidth: 54,
    minHeight: 42,
    borderRadius: RADII.control,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.md,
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
  switchCopy: { flex: 1, gap: 2 },
  status: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
});
