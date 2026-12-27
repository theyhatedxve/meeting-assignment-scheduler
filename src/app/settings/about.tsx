import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import {
  CalendarCheck2,
  Database,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react-native';
import { BrandLogo } from '../../components/brand/BrandLogo';
import { AppButton } from '../../components/common/AppButton';
import { AppCard } from '../../components/common/AppCard';
import { AppScreen } from '../../components/common/AppScreen';
import { CARD_SHADOW, RADII, SPACING } from '../../constants/theme';
import { GITHUB_REPO_URL } from '../../domain/updates/releaseUtils';
import { useAppTheme } from '../../state/ThemeContext';

const FEATURES = [
  {
    icon: FileText,
    title: 'Midweek S-140 & S-89 Exports',
    body: 'Schedule Treasures, Field Ministry, and Living as Christians parts with Auxiliary Classroom support, WOL workbook import, and printable S-140 PDF & S-89-E assignment slips.',
  },
  {
    icon: CalendarCheck2,
    title: 'Weekend & Technical Rotations',
    body: 'Coordinate Public Talk, Watchtower Study, Sound, Microphones, Stage, and Attendant duties with cycle-based fairness suggestions and same-day conflict alerts.',
  },
  {
    icon: FileSpreadsheet,
    title: 'Excel & CSV Publisher Directory',
    body: 'Import your congregation publisher roster offline from Excel (.xlsx/.xls) or CSV templates, organized by group and role eligibility.',
  },
  {
    icon: ShieldCheck,
    title: '100% Offline & Private',
    body: 'All schedules and publisher records live in local SQLite storage on your device with full JSON backup and restore whenever you need it.',
  },
] as const;

export default function AboutScreen() {
  const router = useRouter();
  const { palette } = useAppTheme();
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';
  const appName = Constants.expoConfig?.name ?? 'Meeting Assignments';
  const badgeBg = palette.isDark
    ? 'rgba(10, 10, 10, 0.14)'
    : 'rgba(255, 255, 255, 0.16)';

  return (
    <AppScreen>
      <View
        style={[
          styles.hero,
          !palette.isDark && CARD_SHADOW,
          { backgroundColor: palette.accent },
        ]}
      >
        <View style={[styles.logoWrap, { backgroundColor: badgeBg }]}>
          <BrandLogo
            size={56}
            color={palette.onAccent}
            bgColor={palette.accent}
          />
        </View>
        <Text style={[styles.appName, { color: palette.onAccent }]}>
          {appName}
        </Text>
        <View style={[styles.versionPill, { backgroundColor: badgeBg }]}>
          <Text style={[styles.versionText, { color: palette.onAccent }]}>
            Version {appVersion}
          </Text>
        </View>
        <Text style={[styles.tagline, { color: palette.onAccent }]}>
          Offline-first congregation scheduling companion for Midweek, Weekend,
          and Technical assignments.
        </Text>
      </View>

      <AppCard>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>
          About This App
        </Text>
        <Text style={[styles.bodyCopy, { color: palette.textMuted }]}>
          Meeting Assignments is built to help congregation coordinators and
          servants prepare weekly schedules cleanly and reliably—without
          requiring an internet connection or cloud account.
        </Text>
        <Text style={[styles.bodyCopy, { color: palette.textMuted }]}>
          From importing weekly workbook programs and balancing publisher
          rotations to printing S-140 schedules and sharing S-89 student
          assignment slips via Messenger, everything stays organized in one
          calm, monochrome workspace.
        </Text>
      </AppCard>

      <AppCard>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>
          What It Covers
        </Text>
        <View style={styles.featureList}>
          {FEATURES.map((item, idx) => {
            const Icon = item.icon;
            return (
              <View
                key={item.title}
                style={[
                  styles.featureRow,
                  idx < FEATURES.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: palette.divider,
                    paddingBottom: SPACING.md,
                  },
                ]}
              >
                <View
                  style={[
                    styles.featureIcon,
                    { backgroundColor: palette.elevated },
                  ]}
                >
                  <Icon size={18} color={palette.text} strokeWidth={2} />
                </View>
                <View style={styles.featureCopy}>
                  <Text style={[styles.featureTitle, { color: palette.text }]}>
                    {item.title}
                  </Text>
                  <Text
                    style={[styles.featureBody, { color: palette.textMuted }]}
                  >
                    {item.body}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </AppCard>

      <AppCard>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>
          Application Details
        </Text>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, { color: palette.textMuted }]}>
            Version
          </Text>
          <Text style={[styles.detailValue, { color: palette.text }]}>
            v{appVersion}
          </Text>
        </View>
        <View
          style={[
            styles.detailRow,
            { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.divider },
          ]}
        >
          <Text style={[styles.detailLabel, { color: palette.textMuted }]}>
            Storage
          </Text>
          <View style={styles.detailInline}>
            <Database size={14} color={palette.textMuted} strokeWidth={2} />
            <Text style={[styles.detailValue, { color: palette.text }]}>
              Local SQLite
            </Text>
          </View>
        </View>
        <View
          style={[
            styles.detailRow,
            { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.divider },
          ]}
        >
          <Text style={[styles.detailLabel, { color: palette.textMuted }]}>
            Updates
          </Text>
          <Text style={[styles.detailValue, { color: palette.text }]}>
            GitHub Releases
          </Text>
        </View>
      </AppCard>

      <View style={styles.actions}>
        <AppButton
          label="Check for Updates"
          icon={<RefreshCw size={17} color={palette.onAccent} strokeWidth={2.2} />}
          onPress={() => router.push('/settings/updates')}
        />
        <AppButton
          label="View Project on GitHub"
          variant="secondary"
          icon={<ExternalLink size={17} color={palette.text} strokeWidth={2} />}
          onPress={() => {
            Linking.openURL(GITHUB_REPO_URL).catch(() => {});
          }}
        />
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: RADII.card,
    padding: SPACING.xl,
    alignItems: 'center',
    gap: SPACING.sm,
  },
  logoWrap: {
    width: 84,
    height: 84,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xs,
  },
  appName: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  versionPill: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  versionText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  tagline: {
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    opacity: 0.84,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  bodyCopy: {
    fontSize: 14,
    lineHeight: 21,
  },
  featureList: {
    gap: SPACING.md,
    marginTop: SPACING.xs,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  featureIcon: {
    width: 38,
    height: 38,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  featureCopy: {
    flex: 1,
    gap: 3,
  },
  featureTitle: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  featureBody: {
    fontSize: 13,
    lineHeight: 19,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  detailInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailLabel: {
    fontSize: 13.5,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  actions: {
    gap: SPACING.sm,
  },
});
