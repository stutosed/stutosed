import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from './config';
import { CourseMemory, SavedVideoItem } from '../types';
import { getCourseById } from '../data/coursesData';

const LEGACY_SYNC_KEYS = [
  'onafbu_watched_v1',
  'stutosed_last_played_v1',
  'stutosed_bookmarked_courses',
  'stutosed_student_id',
];

const SNAPSHOT_KEY_PREFIX = 'stutosed_sync_snapshot_v2:';
export const WATCH_HISTORY_RETENTION_MS = 30 * 24 * 60 * 60 * 1000; // 30 days (1 month)

export interface WatchHistoryMeta {
  label?: string;
  courseId?: string;
  courseName?: string;
  thumb?: string;
  tabId?: string;
  watchedAt: number;
}

export interface SyncPullResult {
  ok: boolean;
  watchedMap: Record<string, number>;
  watchedMeta: Record<string, WatchHistoryMeta>;
  bookmarks: string[];
  savedVideos: SavedVideoItem[];
  lastPlayed: CourseMemory | null;
}

export function pruneWatchHistory30Days(
  watchedMap: Record<string, number>,
  watchedMeta: Record<string, WatchHistoryMeta>
): {
  watchedMap: Record<string, number>;
  watchedMeta: Record<string, WatchHistoryMeta>;
} {
  const cutoff = Date.now() - WATCH_HISTORY_RETENTION_MS;
  const nextMap: Record<string, number> = {};
  const nextMeta: Record<string, WatchHistoryMeta> = {};

  for (const [key, ts] of Object.entries(watchedMap || {})) {
    const numTs = Number(ts) || 0;
    if (numTs >= cutoff) {
      nextMap[key] = numTs;
      const meta = watchedMeta?.[key];
      if (meta) {
        nextMeta[key] = { ...meta, watchedAt: numTs };
      }
    }
  }
  return { watchedMap: nextMap, watchedMeta: nextMeta };
}

/**
 * Purges old global legacy keys (per-user snapshot v2 is preserved!).
 */
export async function purgeLegacyLocalSyncCache(): Promise<void> {
  try {
    await AsyncStorage.multiRemove(LEGACY_SYNC_KEYS);
  } catch {}
}

export async function readCachedSyncSnapshot(userId: string): Promise<SyncPullResult | null> {
  if (!userId) return null;
  try {
    const raw = await AsyncStorage.getItem(`${SNAPSHOT_KEY_PREFIX}${userId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const pruned = pruneWatchHistory30Days(parsed?.watchedMap || {}, parsed?.watchedMeta || {});
    return {
      ok: true,
      watchedMap: pruned.watchedMap,
      watchedMeta: pruned.watchedMeta,
      bookmarks: Array.isArray(parsed?.bookmarks) ? parsed.bookmarks : [],
      savedVideos: Array.isArray(parsed?.savedVideos) ? parsed.savedVideos : [],
      lastPlayed: parsed?.lastPlayed || null,
    };
  } catch {
    return null;
  }
}

export async function writeCachedSyncSnapshot(
  userId: string,
  data: Omit<SyncPullResult, 'ok'>
): Promise<void> {
  if (!userId) return;
  try {
    const pruned = pruneWatchHistory30Days(data.watchedMap || {}, data.watchedMeta || {});
    await AsyncStorage.setItem(
      `${SNAPSHOT_KEY_PREFIX}${userId}`,
      JSON.stringify({
        watchedMap: pruned.watchedMap,
        watchedMeta: pruned.watchedMeta,
        bookmarks: data.bookmarks || [],
        savedVideos: data.savedVideos || [],
        lastPlayed: data.lastPlayed || null,
      })
    );
  } catch {}
}

export async function clearCachedSyncSnapshot(userId: string): Promise<void> {
  if (!userId) return;
  try {
    await AsyncStorage.removeItem(`${SNAPSHOT_KEY_PREFIX}${userId}`);
  } catch {}
}

/**
 * Resolves a course title/lecture label from course catalog for Turso memory records.
 */
function hydrateLastPlayedFromCourse(
  courseId: string,
  lastTabId: string,
  lectureUrl: string,
  timestamp: number
): CourseMemory {
  const course = courseId ? getCourseById(courseId) : undefined;
  let lectureTitle = '';
  if (course?.tabs) {
    for (const tab of course.tabs) {
      const hit = tab.items?.find((item) => item.url === lectureUrl);
      if (hit) {
        lectureTitle = hit.label;
        break;
      }
    }
  }
  return {
    courseId,
    courseName: course?.name || courseId,
    lectureTitle: lectureTitle || 'Resume Lecture',
    tabId: lastTabId || 'videos',
    url: lectureUrl,
    timestamp,
  };
}

/**
 * Fetches full learning state from Turso /api/v1/sync for the authenticated user.
 * Returns ok: false on network/auth errors so callers never wipe existing history.
 */
export async function pullCloudUserData(userId: string): Promise<SyncPullResult> {
  await purgeLegacyLocalSyncCache();
  if (!userId) {
    return {
      ok: false,
      watchedMap: {},
      watchedMeta: {},
      bookmarks: [],
      savedVideos: [],
      lastPlayed: null,
    };
  }

  try {
    const res = await fetch(
      `${API_BASE_URL}/api/v1/sync?userId=${encodeURIComponent(userId)}&_ts=${Date.now()}`,
      {
        cache: 'no-store',
        headers: {
          Accept: 'application/json',
          'Cache-Control': 'no-cache, no-store',
          Pragma: 'no-cache',
        },
      }
    );
    if (!res.ok) {
      return {
        ok: false,
        watchedMap: {},
        watchedMeta: {},
        bookmarks: [],
        savedVideos: [],
        lastPlayed: null,
      };
    }
    const json = await res.json();
    const data = json?.data || json;
    if (!data) {
      return {
        ok: false,
        watchedMap: {},
        watchedMeta: {},
        bookmarks: [],
        savedVideos: [],
        lastPlayed: null,
      };
    }

    const watchedMap: Record<string, number> = {};
    const watchedMeta: Record<string, WatchHistoryMeta> = {};

    if (Array.isArray(data.watchHistory)) {
      for (const item of data.watchHistory) {
        if (item.lecture_url) {
          const ts = item.watched_at
            ? new Date(item.watched_at.includes('T') ? item.watched_at : item.watched_at.replace(' ', 'T') + 'Z').getTime() || Date.now()
            : Date.now();
          watchedMap[item.lecture_url] = ts;
          watchedMeta[item.lecture_url] = {
            label: item.lecture_title || undefined,
            courseId: item.course_id || undefined,
            courseName: item.course_name || undefined,
            thumb: item.thumb_url || undefined,
            tabId: item.tab_id || undefined,
            watchedAt: ts,
          };
        }
      }
    }

    const pruned = pruneWatchHistory30Days(watchedMap, watchedMeta);
    const bookmarks: string[] = Array.isArray(data.bookmarks) ? [...data.bookmarks] : [];
    const savedVideos: SavedVideoItem[] = Array.isArray(data.savedVideos) ? [...data.savedVideos] : [];

    let lastPlayed: CourseMemory | null = null;
    if (Array.isArray(data.courseMemory) && data.courseMemory.length > 0) {
      const latest = data.courseMemory[0];
      const cloudTs = latest.updated_at ? new Date(latest.updated_at).getTime() : 0;
      lastPlayed = hydrateLastPlayedFromCourse(
        latest.course_id,
        latest.last_tab_id || 'videos',
        latest.last_lecture_url,
        cloudTs || Date.now()
      );
    }

    const result: SyncPullResult = {
      ok: true,
      watchedMap: pruned.watchedMap,
      watchedMeta: pruned.watchedMeta,
      bookmarks,
      savedVideos,
      lastPlayed,
    };

    await writeCachedSyncSnapshot(userId, {
      watchedMap: result.watchedMap,
      watchedMeta: result.watchedMeta,
      bookmarks: result.bookmarks,
      savedVideos: result.savedVideos,
      lastPlayed: result.lastPlayed,
    });

    return result;
  } catch (err) {
    console.warn('[sync] Turso cloud pull failed:', err);
    return {
      ok: false,
      watchedMap: {},
      watchedMeta: {},
      bookmarks: [],
      savedVideos: [],
      lastPlayed: null,
    };
  }
}

export async function pushSyncAction(
  userId: string,
  action: 'watch' | 'progress' | 'bookmark' | 'saveVideo' | 'memory' | 'profile',
  payload: Record<string, unknown>
): Promise<void> {
  if (!userId) return;
  try {
    await fetch(`${API_BASE_URL}/api/v1/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, action, payload }),
    });
  } catch (err) {
    console.warn(`[sync] Turso ${action} push failed:`, err);
  }
}
