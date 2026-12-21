import 'server-only';
import popupConfigJson from '@/data/app-popup-config.json';

export interface AppPopupConfig {
  enabled: boolean;
  title: string;
  badge: string;
  notesTitle: string;
  notes: string[];
  primaryButtonText: string;
  secondaryButtonText: string;
  showVersionLine: boolean;
  showLogoWatermark: boolean;
  showTopLogo: boolean;
  showReleaseNotesLink: boolean;
  accentColor: string;
  forceUpdate: boolean;
  downloadUrlOverride: string;
}

export interface AppVersionInfo {
  latestVersion: string;
  minVersion: string;
  downloadUrl: string;
  releasePageUrl: string;
  releaseNotes: string;
  publishedAt: string | null;
  popup: AppPopupConfig;
}

const GITHUB_LATEST_RELEASE_API =
  'https://api.github.com/repos/stutosed/stutosed/releases/latest';
const DEFAULT_RELEASES_URL = 'https://github.com/stutosed/stutosed/releases';

let cachedRelease: { data: AppVersionInfo; expiresAt: number } | null = null;
const CACHE_TTL_MS = 3 * 60 * 1000;

function normalizeVersion(raw: string): string {
  return (raw || '').trim().replace(/^v/i, '');
}

function cleanReleaseNotes(raw: string): string {
  const cleaned = (raw || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(
      (line) =>
        line.length > 0 &&
        !/^\*{0,2}Full Changelog\*{0,2}:/i.test(line) &&
        !/^https?:\/\/github\.com\/.*\/compare\//i.test(line)
    )
    .join('\n')
    .trim();
  return cleaned;
}

function resolvePopupConfig(fallbackNotes: string): AppPopupConfig {
  const raw = popupConfigJson as Partial<AppPopupConfig>;
  const envTitle = (process.env.MOBILE_POPUP_TITLE || '').trim();
  const envNotes = (process.env.MOBILE_RELEASE_NOTES || '').trim();
  const envForce = (process.env.MOBILE_FORCE_UPDATE || '').trim().toLowerCase() === 'true';

  const notesFromJson = Array.isArray(raw.notes)
    ? raw.notes.map((s) => String(s || '').trim()).filter(Boolean)
    : [];

  const envNotesList = envNotes
    ? envNotes
        .split(/\r?\n|\\n|\|/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const cleanedFallback = cleanReleaseNotes(fallbackNotes);
  const resolvedNotes =
    envNotesList.length > 0
      ? envNotesList
      : notesFromJson.length > 0
      ? notesFromJson
      : cleanedFallback
      ? cleanedFallback.split(/\r?\n/).slice(0, 6)
      : ['Performance improvements and bug fixes.'];

  return {
    enabled: raw.enabled !== false,
    title: envTitle || raw.title || 'New stutosed is available',
    badge: typeof raw.badge === 'string' ? raw.badge.trim() : '',
    notesTitle: raw.notesTitle || "What's New:",
    notes: resolvedNotes,
    primaryButtonText: raw.primaryButtonText || 'Update Now',
    secondaryButtonText: raw.secondaryButtonText || 'Remind me later',
    showVersionLine: Boolean(raw.showVersionLine),
    showLogoWatermark: raw.showLogoWatermark !== false,
    showTopLogo: raw.showTopLogo !== false,
    showReleaseNotesLink: raw.showReleaseNotesLink !== false,
    accentColor: raw.accentColor || '#cc785c',
    forceUpdate: envForce || Boolean(raw.forceUpdate),
    downloadUrlOverride: (raw.downloadUrlOverride || '').trim(),
  };
}

export async function getLatestMobileAppVersion(): Promise<AppVersionInfo> {
  // Optional manual env overrides (lets admin push custom popup message or force update immediately)
  const envLatest = normalizeVersion(process.env.MOBILE_LATEST_VERSION || '');
  const envMin = normalizeVersion(process.env.MOBILE_MIN_VERSION || '');
  const envApkUrl = (process.env.MOBILE_APK_URL || '').trim();
  const envNotes = (process.env.MOBILE_RELEASE_NOTES || '').trim();

  if (cachedRelease && cachedRelease.expiresAt > Date.now() && !envLatest) {
    return cachedRelease.data;
  }

  let latestVersion = envLatest || '1.0.1';
  let downloadUrl = envApkUrl || DEFAULT_RELEASES_URL;
  let releasePageUrl = DEFAULT_RELEASES_URL;
  let releaseNotes = envNotes || '';
  let publishedAt: string | null = null;

  try {
    const res = await fetch(GITHUB_LATEST_RELEASE_API, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'stutosed-backend',
      },
    });
    if (res.ok) {
      const gh = (await res.json()) as {
        tag_name?: string;
        html_url?: string;
        body?: string;
        published_at?: string;
        assets?: Array<{ name?: string; browser_download_url?: string }>;
      };

      const ghVersion = normalizeVersion(gh.tag_name || '');
      if (ghVersion && !envLatest) {
        latestVersion = ghVersion;
      }
      if (gh.html_url) {
        releasePageUrl = gh.html_url;
      }
      const apkAsset = (gh.assets || []).find((a) =>
        (a.name || '').toLowerCase().endsWith('.apk')
      );
      if (apkAsset?.browser_download_url && !envApkUrl) {
        downloadUrl = apkAsset.browser_download_url;
      } else if (!envApkUrl && gh.html_url) {
        downloadUrl = gh.html_url;
      }
      if (gh.body && gh.body.trim() && !envNotes) {
        releaseNotes = cleanReleaseNotes(gh.body.trim().slice(0, 600));
      }
      if (gh.published_at) {
        publishedAt = gh.published_at;
      }
    }
  } catch {
    // Keep safe defaults / env overrides if GitHub API is momentarily unreachable
  }

  const popup = resolvePopupConfig(releaseNotes);
  const finalDownloadUrl = envApkUrl || popup.downloadUrlOverride || downloadUrl;
  const finalNotesText =
    envNotes ||
    (popup.notes.length > 0
      ? popup.notes.map((line) => (line.startsWith('•') ? line : `• ${line}`)).join('\n')
      : cleanReleaseNotes(releaseNotes) || 'Performance improvements and bug fixes.');

  const info: AppVersionInfo = {
    latestVersion,
    minVersion: envMin || '1.0.0',
    downloadUrl: finalDownloadUrl,
    releasePageUrl,
    releaseNotes: finalNotesText,
    publishedAt,
    popup,
  };

  if (!envLatest) {
    cachedRelease = { data: info, expiresAt: Date.now() + CACHE_TTL_MS };
  }

  return info;
}
