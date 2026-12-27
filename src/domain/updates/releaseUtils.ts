export const GITHUB_REPO_OWNER = 'theyhatedxve';
export const GITHUB_REPO_NAME = 'meeting-assignment-scheduler';
export const GITHUB_REPO_URL = `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}`;
export const GITHUB_LATEST_RELEASE_API = `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/releases/latest`;

export interface ReleaseAssetInfo {
  readonly name: string;
  readonly downloadUrl: string;
  readonly size: number;
  readonly contentType: string;
}

export interface GitHubReleaseInfo {
  readonly tagName: string;
  readonly version: string;
  readonly name: string;
  readonly body: string;
  readonly htmlUrl: string;
  readonly publishedAt: string | null;
  readonly apkAsset: ReleaseAssetInfo | null;
}

export function normalizeVersion(raw: string): string {
  return raw.trim().replace(/^v/i, '');
}

/**
 * Compares two semantic version strings (e.g. "1.2.0" vs "v1.1.9").
 * Returns 1 if a > b, -1 if a < b, 0 if equal.
 */
export function compareSemver(a: string, b: string): -1 | 0 | 1 {
  const parse = (v: string): [number, number, number] => {
    const clean = normalizeVersion(v).split('-')[0] ?? '0.0.0';
    const parts = clean.split('.').map((p) => Number.parseInt(p, 10));
    return [
      Number.isFinite(parts[0]) ? (parts[0] as number) : 0,
      Number.isFinite(parts[1]) ? (parts[1] as number) : 0,
      Number.isFinite(parts[2]) ? (parts[2] as number) : 0,
    ];
  };

  const [aMaj, aMin, aPat] = parse(a);
  const [bMaj, bMin, bPat] = parse(b);

  if (aMaj !== bMaj) return aMaj > bMaj ? 1 : -1;
  if (aMin !== bMin) return aMin > bMin ? 1 : -1;
  if (aPat !== bPat) return aPat > bPat ? 1 : -1;
  return 0;
}

export function isNewerVersion(
  latestVersion: string,
  currentVersion: string,
): boolean {
  return compareSemver(latestVersion, currentVersion) > 0;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

export function formatReleaseDate(iso: string | null): string {
  if (!iso) return '';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function parseGitHubRelease(raw: unknown): GitHubReleaseInfo {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid GitHub release payload.');
  }
  const obj = raw as Record<string, unknown>;
  const tagName = typeof obj.tag_name === 'string' ? obj.tag_name.trim() : '';
  if (!tagName) {
    throw new Error('Release is missing a version tag.');
  }

  const rawAssets = Array.isArray(obj.assets) ? obj.assets : [];
  const assets: ReleaseAssetInfo[] = rawAssets
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      name: typeof item.name === 'string' ? item.name : '',
      downloadUrl:
        typeof item.browser_download_url === 'string'
          ? item.browser_download_url
          : '',
      size: typeof item.size === 'number' ? item.size : 0,
      contentType:
        typeof item.content_type === 'string' ? item.content_type : '',
    }))
    .filter((a) => Boolean(a.name && a.downloadUrl));

  const apkAsset =
    assets.find(
      (a) =>
        a.name.toLowerCase().endsWith('.apk') ||
        a.contentType === 'application/vnd.android.package-archive',
    ) ?? null;

  return {
    tagName,
    version: normalizeVersion(tagName),
    name:
      typeof obj.name === 'string' && obj.name.trim()
        ? obj.name.trim()
        : `Version ${normalizeVersion(tagName)}`,
    body: typeof obj.body === 'string' ? obj.body.trim() : '',
    htmlUrl:
      typeof obj.html_url === 'string' && obj.html_url.trim()
        ? obj.html_url.trim()
        : `${GITHUB_REPO_URL}/releases`,
    publishedAt: typeof obj.published_at === 'string' ? obj.published_at : null,
    apkAsset,
  };
}
