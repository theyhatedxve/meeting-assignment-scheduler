import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Linking,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  DownloadCloud,
  ExternalLink,
  PackageCheck,
  PauseCircle,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react-native';
import { AppButton } from '../../components/common/AppButton';
import { AppCard } from '../../components/common/AppCard';
import { AppScreen } from '../../components/common/AppScreen';
import { CARD_SHADOW, RADII, SPACING } from '../../constants/theme';
import {
  formatBytes,
  formatReleaseDate,
  GITHUB_REPO_URL,
  isNewerVersion,
} from '../../domain/updates/releaseUtils';
import { useAppTheme } from '../../state/ThemeContext';
import { useAppUpdate } from '../../state/AppUpdateContext';

export default function UpdatesScreen() {
  const { palette } = useAppTheme();
  const {
    currentVersion,
    status,
    release,
    progress,
    downloadedBytes,
    totalBytes,
    errorMessage,
    lastCheckedAt,
    checkForUpdates,
    startDownloadAndInstall,
    pauseDownload,
    resumeDownload,
    cancelDownload,
    installDownloadedApk,
  } = useAppUpdate();

  const progressAnim = useRef(new Animated.Value(progress)).current;

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: progress,
      duration: 180,
      useNativeDriver: false,
    }).start();
  }, [progress, progressAnim]);

  useEffect(() => {
    if (status === 'idle') {
      checkForUpdates().catch(() => {});
    }
  }, [status, checkForUpdates]);

  const percent = Math.round(progress * 100);
  const hasNewer = release ? isNewerVersion(release.version, currentVersion) : false;
  const publishedDate = release ? formatReleaseDate(release.publishedAt) : '';

  const badgeBg = palette.isDark
    ? 'rgba(10, 10, 10, 0.14)'
    : 'rgba(255, 255, 255, 0.16)';
  const trackBg = palette.isDark
    ? 'rgba(10, 10, 10, 0.22)'
    : 'rgba(255, 255, 255, 0.22)';

  const heroMeta = (() => {
    switch (status) {
      case 'checking':
        return {
          eyebrow: 'GITHUB RELEASES',
          title: 'Checking for updates…',
          subtitle: 'Connecting to GitHub to look for the latest release.',
          icon: RefreshCw,
        };
      case 'available':
        return {
          eyebrow: 'UPDATE AVAILABLE',
          title: release ? `Version ${release.version} is ready` : 'New version available',
          subtitle: release?.apkAsset
            ? `Direct APK package (${formatBytes(release.apkAsset.size)}) ready to download and install.`
            : 'A newer release is published on GitHub.',
          icon: Sparkles,
        };
      case 'downloading':
        return {
          eyebrow: `DOWNLOADING • ${percent}%`,
          title: release ? `Downloading v${release.version}` : 'Downloading update',
          subtitle:
            totalBytes > 0
              ? `${formatBytes(downloadedBytes)} of ${formatBytes(totalBytes)}`
              : 'Downloading package from GitHub Releases…',
          icon: DownloadCloud,
        };
      case 'paused':
        return {
          eyebrow: `PAUSED • ${percent}%`,
          title: 'Download paused',
          subtitle:
            'Paused when you exited the app. Tap Resume to continue right where you left off.',
          icon: PauseCircle,
        };
      case 'downloaded':
      case 'installing':
        return {
          eyebrow: 'READY TO INSTALL',
          title: release ? `Version ${release.version} downloaded` : 'Update downloaded',
          subtitle:
            status === 'installing'
              ? 'Opening Android package installer…'
              : 'Package verified on device. Tap Install Now to update the app.',
          icon: PackageCheck,
        };
      case 'error':
        return {
          eyebrow: 'UPDATE CHECK',
          title: 'Could not complete update',
          subtitle: errorMessage ?? 'Please check your internet connection and try again.',
          icon: AlertCircle,
        };
      case 'up-to-date':
      default:
        return {
          eyebrow: 'UP TO DATE',
          title: `You’re on v${currentVersion}`,
          subtitle: lastCheckedAt
            ? 'Your app matches the latest GitHub Release.'
            : 'Check GitHub Releases for the latest version.',
          icon: CheckCircle2,
        };
    }
  })();

  const HeroIcon = heroMeta.icon;
  const barWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const releaseLines = release?.body
    ? release.body
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
    : [];

  return (
    <AppScreen>
      <View
        style={[
          styles.heroCard,
          !palette.isDark && CARD_SHADOW,
          { backgroundColor: palette.accent },
        ]}
      >
        <View style={styles.heroTopRow}>
          <View style={[styles.heroIconWrap, { backgroundColor: badgeBg }]}>
            <HeroIcon size={24} color={palette.onAccent} strokeWidth={2} />
          </View>
          <View style={[styles.statusPill, { backgroundColor: badgeBg }]}>
            <Text style={[styles.statusPillText, { color: palette.onAccent }]}>
              {heroMeta.eyebrow}
            </Text>
          </View>
        </View>

        <View style={styles.heroCopy}>
          <Text style={[styles.heroTitle, { color: palette.onAccent }]}>
            {heroMeta.title}
          </Text>
          <Text style={[styles.heroSubtitle, { color: palette.onAccent }]}>
            {heroMeta.subtitle}
          </Text>
        </View>

        <View style={[styles.versionStrip, { backgroundColor: badgeBg }]}>
          <View style={styles.versionCol}>
            <Text style={[styles.versionLabel, { color: palette.onAccent }]}>
              INSTALLED
            </Text>
            <Text style={[styles.versionValue, { color: palette.onAccent }]}>
              v{currentVersion}
            </Text>
          </View>
          <ArrowRight
            size={16}
            color={palette.onAccent}
            strokeWidth={2.2}
            style={{ opacity: 0.7 }}
          />
          <View style={[styles.versionCol, styles.versionColRight]}>
            <Text style={[styles.versionLabel, { color: palette.onAccent }]}>
              LATEST RELEASE
            </Text>
            <Text style={[styles.versionValue, { color: palette.onAccent }]}>
              {release ? `v${release.version}` : `v${currentVersion}`}
            </Text>
          </View>
        </View>

        {status === 'downloading' || status === 'paused' ? (
          <View style={styles.progressSection}>
            <View style={[styles.progressTrack, { backgroundColor: trackBg }]}>
              <Animated.View
                style={[
                  styles.progressFill,
                  {
                    backgroundColor: palette.onAccent,
                    width: barWidth,
                  },
                ]}
              />
            </View>
            <View style={styles.progressMetaRow}>
              <Text style={[styles.progressMeta, { color: palette.onAccent }]}>
                {status === 'paused' ? 'Paused' : 'Downloading…'}
              </Text>
              <Text style={[styles.progressMeta, { color: palette.onAccent }]}>
                {percent}%
              </Text>
            </View>
          </View>
        ) : null}
      </View>

      <View style={styles.actionsBlock}>
        {status === 'available' ? (
          <AppButton
            label={
              release?.apkAsset && Platform.OS === 'android'
                ? 'Download & Install Update'
                : 'Open Release on GitHub'
            }
            icon={
              <DownloadCloud
                size={18}
                color={palette.onAccent}
                strokeWidth={2.2}
              />
            }
            onPress={() => startDownloadAndInstall()}
          />
        ) : null}

        {status === 'downloading' ? (
          <View style={styles.rowActions}>
            <AppButton
              label="Pause"
              variant="secondary"
              icon={<PauseCircle size={17} color={palette.text} strokeWidth={2} />}
              onPress={pauseDownload}
              style={styles.flexBtn}
            />
            <AppButton
              label="Cancel"
              variant="danger"
              icon={<X size={17} color={palette.error} strokeWidth={2.2} />}
              onPress={cancelDownload}
              style={styles.flexBtn}
            />
          </View>
        ) : null}

        {status === 'paused' ? (
          <View style={styles.rowActions}>
            <AppButton
              label="Resume Download"
              icon={<Play size={17} color={palette.onAccent} strokeWidth={2.2} />}
              onPress={resumeDownload}
              style={styles.flexBtn}
            />
            <AppButton
              label="Cancel"
              variant="danger"
              icon={<X size={17} color={palette.error} strokeWidth={2.2} />}
              onPress={cancelDownload}
              style={styles.cancelBtn}
            />
          </View>
        ) : null}

        {status === 'downloaded' || status === 'installing' ? (
          <View style={styles.stackActions}>
            <AppButton
              label="Install Update Now"
              loading={status === 'installing'}
              icon={
                <PackageCheck
                  size={18}
                  color={palette.onAccent}
                  strokeWidth={2.2}
                />
              }
              onPress={() => installDownloadedApk()}
            />
            <AppButton
              label="Check Again"
              variant="secondary"
              onPress={() => checkForUpdates()}
            />
          </View>
        ) : null}

        {status === 'idle' ||
        status === 'checking' ||
        status === 'up-to-date' ||
        status === 'error' ? (
          <AppButton
            label={status === 'checking' ? 'Checking…' : 'Check for Updates'}
            loading={status === 'checking'}
            icon={
              <RefreshCw
                size={17}
                color={palette.onAccent}
                strokeWidth={2.2}
              />
            }
            onPress={() => checkForUpdates()}
          />
        ) : null}
      </View>

      <View
        style={[
          styles.infoBanner,
          {
            backgroundColor: palette.elevated,
            borderColor: palette.border,
          },
        ]}
      >
        <ShieldCheck size={16} color={palette.textMuted} strokeWidth={2} />
        <Text style={[styles.infoBannerText, { color: palette.textMuted }]}>
          Downloads continue if you tap Back. Exiting the app automatically
          pauses the download so you can resume anytime.
        </Text>
      </View>

      {release ? (
        <AppCard>
          <View style={styles.notesHeader}>
            <View style={styles.notesHeaderCopy}>
              <Text style={[styles.notesEyebrow, { color: palette.textMuted }]}>
                RELEASE NOTES
              </Text>
              <Text style={[styles.notesTitle, { color: palette.text }]}>
                {release.name}
              </Text>
            </View>
            {publishedDate ? (
              <View
                style={[
                  styles.dateChip,
                  { backgroundColor: palette.elevated },
                ]}
              >
                <Text style={[styles.dateChipText, { color: palette.textMuted }]}>
                  {publishedDate}
                </Text>
              </View>
            ) : null}
          </View>

          {releaseLines.length > 0 ? (
            <View style={styles.notesList}>
              {releaseLines.map((line, idx) => {
                const isHeading = line.startsWith('#');
                const cleaned = line
                  .replace(/^#+\s*/, '')
                  .replace(/^[-*]\s*/, '• ');
                return (
                  <Text
                    key={`${idx}-${cleaned.slice(0, 16)}`}
                    style={[
                      isHeading ? styles.noteHeading : styles.noteLine,
                      {
                        color: isHeading ? palette.text : palette.textMuted,
                      },
                    ]}
                  >
                    {cleaned}
                  </Text>
                );
              })}
            </View>
          ) : (
            <Text style={[styles.noteLine, { color: palette.textMuted }]}>
              {hasNewer
                ? 'Includes improvements and bug fixes.'
                : 'You have the latest published build.'}
            </Text>
          )}
        </AppCard>
      ) : null}

      <AppButton
        label="View All Releases on GitHub"
        variant="ghost"
        icon={<ExternalLink size={16} color={palette.accent} strokeWidth={2} />}
        onPress={() => {
          Linking.openURL(`${GITHUB_REPO_URL}/releases`).catch(() => {});
        }}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    borderRadius: RADII.card,
    padding: SPACING.xl,
    gap: SPACING.md,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroIconWrap: {
    width: 48,
    height: 48,
    borderRadius: RADII.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPill: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  heroCopy: {
    gap: 4,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  heroSubtitle: {
    fontSize: 13.5,
    lineHeight: 19,
    opacity: 0.85,
  },
  versionStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: RADII.control,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
  },
  versionCol: {
    gap: 2,
  },
  versionColRight: {
    alignItems: 'flex-end',
  },
  versionLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
    opacity: 0.7,
  },
  versionValue: {
    fontSize: 16,
    fontWeight: '800',
  },
  progressSection: {
    gap: 6,
  },
  progressTrack: {
    height: 8,
    borderRadius: RADII.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RADII.pill,
  },
  progressMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressMeta: {
    fontSize: 12,
    fontWeight: '600',
    opacity: 0.86,
  },
  actionsBlock: {
    gap: SPACING.sm,
  },
  rowActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  stackActions: {
    gap: SPACING.sm,
  },
  flexBtn: {
    flex: 1,
  },
  cancelBtn: {
    minWidth: 112,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
    borderRadius: RADII.control,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
  },
  notesHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  notesHeaderCopy: {
    flex: 1,
    gap: 2,
  },
  notesEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  notesTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  dateChip: {
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  dateChipText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  notesList: {
    gap: 6,
    marginTop: SPACING.xs,
  },
  noteHeading: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 6,
  },
  noteLine: {
    fontSize: 13.5,
    lineHeight: 20,
  },
});
