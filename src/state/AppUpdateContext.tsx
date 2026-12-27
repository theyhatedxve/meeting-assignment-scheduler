import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState, Linking, Platform, type AppStateStatus } from 'react-native';
import Constants from 'expo-constants';
import * as FileSystem from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import {
  GITHUB_LATEST_RELEASE_API,
  isNewerVersion,
  parseGitHubRelease,
  type GitHubReleaseInfo,
} from '../domain/updates/releaseUtils';

export type UpdateStatus =
  | 'idle'
  | 'checking'
  | 'up-to-date'
  | 'available'
  | 'downloading'
  | 'paused'
  | 'downloaded'
  | 'installing'
  | 'error';

export interface AppUpdateContextValue {
  readonly currentVersion: string;
  readonly status: UpdateStatus;
  readonly release: GitHubReleaseInfo | null;
  readonly progress: number;
  readonly downloadedBytes: number;
  readonly totalBytes: number;
  readonly downloadedUri: string | null;
  readonly errorMessage: string | null;
  readonly lastCheckedAt: number | null;
  readonly checkForUpdates: () => Promise<GitHubReleaseInfo | null>;
  readonly startDownloadAndInstall: (
    overrideRelease?: GitHubReleaseInfo | null,
  ) => Promise<void>;
  readonly pauseDownload: () => Promise<void>;
  readonly resumeDownload: () => Promise<void>;
  readonly cancelDownload: () => Promise<void>;
  readonly installDownloadedApk: (overrideUri?: string | null) => Promise<void>;
}

const AppUpdateContext = createContext<AppUpdateContextValue | null>(null);

const ANDROID_FLAG_GRANT_READ_URI_PERMISSION = 1;
const ANDROID_APK_MIME = 'application/vnd.android.package-archive';

export function AppUpdateProvider({ children }: { readonly children: ReactNode }) {
  const currentVersion = Constants.expoConfig?.version ?? '1.0.0';

  const [status, setStatus] = useState<UpdateStatus>('idle');
  const [release, setRelease] = useState<GitHubReleaseInfo | null>(null);
  const [progress, setProgress] = useState(0);
  const [downloadedBytes, setDownloadedBytes] = useState(0);
  const [totalBytes, setTotalBytes] = useState(0);
  const [downloadedUri, setDownloadedUri] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<number | null>(null);

  const downloadRef = useRef<FileSystem.DownloadResumable | null>(null);
  const statusRef = useRef<UpdateStatus>(status);
  const isPausingRef = useRef(false);
  const isCancellingRef = useRef(false);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const installDownloadedApk = useCallback(
    async (overrideUri?: string | null) => {
      const targetUri = overrideUri ?? downloadedUri;
      if (!targetUri) return;

      if (Platform.OS !== 'android') {
        if (release?.htmlUrl) {
          await Linking.openURL(release.htmlUrl);
        }
        return;
      }

      setStatus('installing');
      setErrorMessage(null);
      try {
        const contentUri = await FileSystem.getContentUriAsync(targetUri);
        await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
          data: contentUri,
          flags: ANDROID_FLAG_GRANT_READ_URI_PERMISSION,
          type: ANDROID_APK_MIME,
        });
        setStatus('downloaded');
      } catch (err) {
        setStatus('downloaded');
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Could not launch Android installer. Please allow installs from this app in Android settings.',
        );
      }
    },
    [downloadedUri, release?.htmlUrl],
  );

  const handleDownloadResult = useCallback(
    async (result: FileSystem.FileSystemDownloadResult | undefined) => {
      if (isPausingRef.current || isCancellingRef.current) {
        return;
      }
      if (!result?.uri) {
        setStatus('error');
        setErrorMessage('Download did not complete. Please try again.');
        return;
      }
      downloadRef.current = null;
      setProgress(1);
      setDownloadedUri(result.uri);
      setStatus('downloaded');
      await installDownloadedApk(result.uri);
    },
    [installDownloadedApk],
  );

  const checkForUpdates = useCallback(async (): Promise<GitHubReleaseInfo | null> => {
    if (statusRef.current === 'downloading' || statusRef.current === 'paused') {
      return release;
    }
    setStatus('checking');
    setErrorMessage(null);
    try {
      const response = await fetch(GITHUB_LATEST_RELEASE_API, {
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'Meeting-Assignments-App',
        },
      });
      if (response.status === 404) {
        setRelease(null);
        setLastCheckedAt(Date.now());
        setStatus('up-to-date');
        return null;
      }
      if (!response.ok) {
        throw new Error(`GitHub returned status ${response.status}.`);
      }
      const json: unknown = await response.json();
      const parsed = parseGitHubRelease(json);
      setRelease(parsed);
      setLastCheckedAt(Date.now());

      if (isNewerVersion(parsed.version, currentVersion)) {
        setStatus('available');
      } else {
        setStatus('up-to-date');
      }
      return parsed;
    } catch (err) {
      setStatus('error');
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unable to check GitHub Releases right now. Check your internet connection.',
      );
      return null;
    }
  }, [currentVersion, release]);

  const startDownloadAndInstall = useCallback(
    async (overrideRelease?: GitHubReleaseInfo | null) => {
      const targetRelease = overrideRelease ?? release;
      if (!targetRelease) return;

      const apk = targetRelease.apkAsset;
      if (!apk) {
        await Linking.openURL(targetRelease.htmlUrl);
        return;
      }

      if (Platform.OS !== 'android') {
        await Linking.openURL(targetRelease.htmlUrl);
        return;
      }

      const baseDir = FileSystem.cacheDirectory ?? FileSystem.documentDirectory;
      if (!baseDir) {
        setStatus('error');
        setErrorMessage('Local storage directory is unavailable.');
        return;
      }

      const safeFileName = apk.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const destinationUri = `${baseDir}${safeFileName}`;

      isPausingRef.current = false;
      isCancellingRef.current = false;
      setErrorMessage(null);
      setDownloadedUri(null);
      setProgress(0);
      setDownloadedBytes(0);
      setTotalBytes(apk.size);
      setStatus('downloading');

      try {
        const resumable = FileSystem.createDownloadResumable(
          apk.downloadUrl,
          destinationUri,
          {},
          (data) => {
            const written = data.totalBytesWritten;
            const expected =
              data.totalBytesExpectedToWrite > 0
                ? data.totalBytesExpectedToWrite
                : apk.size;
            setDownloadedBytes(written);
            if (expected > 0) {
              setTotalBytes(expected);
              setProgress(Math.min(1, Math.max(0, written / expected)));
            }
          },
        );
        downloadRef.current = resumable;
        const result = await resumable.downloadAsync();
        await handleDownloadResult(result);
      } catch (err) {
        if (isPausingRef.current || isCancellingRef.current) return;
        downloadRef.current = null;
        setStatus('error');
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Update download failed. Please try again.',
        );
      }
    },
    [handleDownloadResult, release],
  );

  const pauseDownload = useCallback(async () => {
    const task = downloadRef.current;
    if (!task || statusRef.current !== 'downloading') return;
    isPausingRef.current = true;
    try {
      await task.pauseAsync();
      setStatus('paused');
    } catch {
      setStatus('paused');
    } finally {
      isPausingRef.current = false;
    }
  }, []);

  const resumeDownload = useCallback(async () => {
    const task = downloadRef.current;
    if (!task || statusRef.current !== 'paused') return;
    isPausingRef.current = false;
    isCancellingRef.current = false;
    setErrorMessage(null);
    setStatus('downloading');
    try {
      const result = await task.resumeAsync();
      await handleDownloadResult(result);
    } catch (err) {
      if (isPausingRef.current || isCancellingRef.current) return;
      downloadRef.current = null;
      setStatus('error');
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Could not resume download. Please start again.',
      );
    }
  }, [handleDownloadResult]);

  const cancelDownload = useCallback(async () => {
    const task = downloadRef.current;
    isCancellingRef.current = true;
    isPausingRef.current = false;
    downloadRef.current = null;
    if (task) {
      try {
        await task.cancelAsync();
      } catch {
        // Ignore cancel errors if already stopped.
      }
    }
    setProgress(0);
    setDownloadedBytes(0);
    setDownloadedUri(null);
    setErrorMessage(null);
    setStatus(
      release && isNewerVersion(release.version, currentVersion)
        ? 'available'
        : 'idle',
    );
    isCancellingRef.current = false;
  }, [currentVersion, release]);

  // Pause automatically when the user exits / backgrounds the app.
  // Navigating back inside the app keeps AppState === 'active', so download continues uninterrupted.
  useEffect(() => {
    const handleAppStateChange = (nextState: AppStateStatus) => {
      if (
        (nextState === 'background' || nextState === 'inactive') &&
        statusRef.current === 'downloading'
      ) {
        pauseDownload().catch(() => {});
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => {
      subscription.remove();
    };
  }, [pauseDownload]);

  const value = useMemo<AppUpdateContextValue>(
    () => ({
      currentVersion,
      status,
      release,
      progress,
      downloadedBytes,
      totalBytes,
      downloadedUri,
      errorMessage,
      lastCheckedAt,
      checkForUpdates,
      startDownloadAndInstall,
      pauseDownload,
      resumeDownload,
      cancelDownload,
      installDownloadedApk,
    }),
    [
      currentVersion,
      status,
      release,
      progress,
      downloadedBytes,
      totalBytes,
      downloadedUri,
      errorMessage,
      lastCheckedAt,
      checkForUpdates,
      startDownloadAndInstall,
      pauseDownload,
      resumeDownload,
      cancelDownload,
      installDownloadedApk,
    ],
  );

  return (
    <AppUpdateContext.Provider value={value}>
      {children}
    </AppUpdateContext.Provider>
  );
}

export function useAppUpdate(): AppUpdateContextValue {
  const ctx = useContext(AppUpdateContext);
  if (!ctx) {
    throw new Error('useAppUpdate must be used inside AppUpdateProvider');
  }
  return ctx;
}
