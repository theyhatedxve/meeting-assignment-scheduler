import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Building2, ChevronRight, DownloadCloud, Info } from 'lucide-react-native';
import { AppCard } from '../../components/common/AppCard';
import { AppScreen } from '../../components/common/AppScreen';
import { SegmentedControl } from '../../components/common/SegmentedControl';
import { BackupSettingsCard } from '../../components/settings/BackupSettingsCard';
import { LANGUAGE_OPTIONS } from '../../constants/meetingStrings';
import {
  CARD_SHADOW,
  RADII,
  SPACING,
  type ThemeMode,
} from '../../constants/theme';
import {
  loadCongregationSettings,
  saveCongregationSettings,
} from '../../data/repositories/congregationRepo';
import type { WolLanguage } from '../../domain/imports/wolParser';
import { useAppRefresh } from '../../state/AppRefreshContext';
import { useAppUpdate } from '../../state/AppUpdateContext';
import { useAppTheme } from '../../state/ThemeContext';

const DAY_LABELS: Record<number, string> = {
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Fri',
  6: 'Sat',
  7: 'Sun',
};

const THEME_OPTIONS = [
  { key: 'system', label: 'System' },
  { key: 'light', label: 'Light' },
  { key: 'dark', label: 'Dark' },
] as const;

export default function SettingsScreen() {
  const router = useRouter();
  const { palette, mode, setMode } = useAppTheme();
  const { revision, bumpRevision } = useAppRefresh();
  const {
    currentVersion,
    status: updateStatus,
    progress: updateProgress,
    release: latestRelease,
  } = useAppUpdate();

  const [congName, setCongName] = useState('');
  const [programLanguage, setProgramLanguage] = useState<WolLanguage>('en');
  const [midweekDay, setMidweekDay] = useState(3);
  const [weekendDay, setWeekendDay] = useState(7);
  const [enableAux, setEnableAux] = useState(false);

  const reloadSettings = useCallback(async () => {
    const s = await loadCongregationSettings();
    setCongName(s.congregationName);
    setProgramLanguage(s.programLanguage);
    setMidweekDay(s.midweekDay);
    setWeekendDay(s.weekendDay);
    setEnableAux(s.enableAuxClass);
    setMode(s.themeMode);
  }, [setMode]);

  useEffect(() => {
    reloadSettings();
  }, [reloadSettings, revision]);

  const handleThemeChange = async (next: ThemeMode) => {
    setMode(next);
    await saveCongregationSettings({ themeMode: next });
  };

  const midweekLabel = DAY_LABELS[midweekDay] ?? 'Wed';
  const weekendLabel = DAY_LABELS[weekendDay] ?? 'Sun';
  const languageLabel =
    LANGUAGE_OPTIONS.find((opt) => opt.key === programLanguage)?.label ??
    'English';
  const auxLabel = enableAux ? 'Aux On' : 'Aux Off';
  const profileTitle = congName.trim() || 'Set up congregation';
  const profileSummary = `${midweekLabel} & ${weekendLabel} • ${languageLabel} • ${auxLabel}`;
  const badgeBg = palette.isDark
    ? 'rgba(10, 10, 10, 0.14)'
    : 'rgba(255, 255, 255, 0.14)';

  const updatePercent = Math.round(updateProgress * 100);
  const updateSubtitle =
    updateStatus === 'downloading'
      ? `Downloading in background • ${updatePercent}%`
      : updateStatus === 'paused'
        ? `Download paused at ${updatePercent}% • Tap to resume`
        : updateStatus === 'downloaded' || updateStatus === 'installing'
          ? 'Ready to install • Tap to finish update'
          : updateStatus === 'available' && latestRelease
            ? `Version ${latestRelease.version} available on GitHub`
            : `Version ${currentVersion} • GitHub Releases`;

  const updatePillText =
    updateStatus === 'downloading'
      ? `${updatePercent}%`
      : updateStatus === 'paused'
        ? 'Paused'
        : updateStatus === 'downloaded'
          ? 'Install'
          : updateStatus === 'available'
            ? 'New'
            : null;

  return (
    <AppScreen>
      <View style={styles.header}>
        <Text style={[styles.title, { color: palette.text }]}>Settings</Text>
        <Text style={[styles.subtitle, { color: palette.textMuted }]}>
          Offline local preferences
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Congregation Profile: ${profileTitle}, ${profileSummary}`}
        onPress={() => router.push('/settings/congregation-profile')}
        style={({ pressed }) => [
          styles.profileCard,
          !palette.isDark && CARD_SHADOW,
          {
            backgroundColor: palette.accent,
            opacity: pressed ? 0.92 : 1,
            transform: [{ scale: pressed ? 0.988 : 1 }],
          },
        ]}
      >
        <View style={[styles.iconBadge, { backgroundColor: badgeBg }]}>
          <Building2 size={20} color={palette.onAccent} strokeWidth={2} />
        </View>
        <View style={styles.profileCopy}>
          <Text style={[styles.profileEyebrow, { color: palette.onAccent }]}>
            CONGREGATION PROFILE
          </Text>
          <Text
            numberOfLines={1}
            style={[styles.profileName, { color: palette.onAccent }]}
          >
            {profileTitle}
          </Text>
          <Text style={[styles.profileMeta, { color: palette.onAccent }]}>
            {profileSummary}
          </Text>
        </View>
        <ChevronRight
          size={20}
          color={palette.onAccent}
          strokeWidth={2.2}
          style={styles.chevron}
        />
      </Pressable>

      <AppCard>
        <View style={styles.sectionHeader}>
          <Text style={[styles.heading, { color: palette.text }]}>
            Appearance
          </Text>
          <Text style={[styles.helper, { color: palette.textMuted }]}>
            Monochrome light, dark, or match device theme.
          </Text>
        </View>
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
          setMode('system');
          bumpRevision();
          router.replace('/onboarding');
        }}
      />

      <AppCard style={styles.menuCard}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Software Update: ${updateSubtitle}`}
          onPress={() => router.push('/settings/updates')}
          style={({ pressed }) => [
            styles.menuRow,
            {
              backgroundColor: pressed ? palette.pressed : 'transparent',
            },
          ]}
        >
          <View
            style={[
              styles.menuIconWrap,
              { backgroundColor: palette.elevated },
            ]}
          >
            <DownloadCloud size={19} color={palette.text} strokeWidth={2} />
          </View>
          <View style={styles.menuCopy}>
            <Text style={[styles.menuTitle, { color: palette.text }]}>
              Software Update
            </Text>
            <Text
              numberOfLines={1}
              style={[styles.menuSubtitle, { color: palette.textMuted }]}
            >
              {updateSubtitle}
            </Text>
          </View>
          {updatePillText ? (
            <View
              style={[
                styles.updatePill,
                { backgroundColor: palette.accent },
              ]}
            >
              <Text
                style={[styles.updatePillText, { color: palette.onAccent }]}
              >
                {updatePillText}
              </Text>
            </View>
          ) : null}
          <ChevronRight
            size={18}
            color={palette.textMuted}
            strokeWidth={2}
          />
        </Pressable>

        <View
          style={[styles.menuDivider, { backgroundColor: palette.divider }]}
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`About Meeting Assignments, Version ${currentVersion}`}
          onPress={() => router.push('/settings/about')}
          style={({ pressed }) => [
            styles.menuRow,
            {
              backgroundColor: pressed ? palette.pressed : 'transparent',
            },
          ]}
        >
          <View
            style={[
              styles.menuIconWrap,
              { backgroundColor: palette.elevated },
            ]}
          >
            <Info size={19} color={palette.text} strokeWidth={2} />
          </View>
          <View style={styles.menuCopy}>
            <Text style={[styles.menuTitle, { color: palette.text }]}>
              About
            </Text>
            <Text
              numberOfLines={1}
              style={[styles.menuSubtitle, { color: palette.textMuted }]}
            >
              Description, features & Version {currentVersion}
            </Text>
          </View>
          <ChevronRight
            size={18}
            color={palette.textMuted}
            strokeWidth={2}
          />
        </Pressable>
      </AppCard>

      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: palette.textMuted }]}>
          v{currentVersion} • 100% Offline Local SQLite Storage
        </Text>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: SPACING.xs,
    gap: 2,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADII.card,
    padding: SPACING.xl,
    gap: SPACING.md,
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: RADII.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileCopy: {
    flex: 1,
    gap: 3,
  },
  profileEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    opacity: 0.7,
  },
  profileName: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  profileMeta: {
    fontSize: 13,
    fontWeight: '500',
    opacity: 0.82,
  },
  chevron: {
    opacity: 0.85,
  },
  sectionHeader: {
    gap: 3,
  },
  heading: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  helper: {
    fontSize: 13,
    lineHeight: 18,
  },
  footer: {
    alignItems: 'center',
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xs,
  },
  footerText: {
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 0.2,
    opacity: 0.78,
  },
  menuCard: {
    padding: 0,
    gap: 0,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md + 2,
    gap: SPACING.md,
  },
  menuIconWrap: {
    width: 38,
    height: 38,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuCopy: {
    flex: 1,
    gap: 2,
  },
  menuTitle: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  menuSubtitle: {
    fontSize: 12.5,
  },
  menuDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: SPACING.lg + 38 + SPACING.md,
  },
  updatePill: {
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 3,
    borderRadius: RADII.pill,
  },
  updatePillText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
