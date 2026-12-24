import 'server-only';
import { turso } from '@/server/db/turso';

export interface WatchHistoryRecord {
  lecture_url: string;
  course_id: string;
  watched_at: string;
  lecture_title?: string;
  course_name?: string;
  thumb_url?: string;
  tab_id?: string;
}

export interface WatchHistoryMeta {
  lectureTitle?: string;
  courseName?: string;
  thumbUrl?: string;
  tabId?: string;
}

let watchMetaColumnsReady = false;

async function ensureWatchHistoryMetaColumns(): Promise<void> {
  if (watchMetaColumnsReady) return;
  const cols = [
    'ALTER TABLE user_watch_history ADD COLUMN lecture_title TEXT',
    'ALTER TABLE user_watch_history ADD COLUMN course_name TEXT',
    'ALTER TABLE user_watch_history ADD COLUMN thumb_url TEXT',
    'ALTER TABLE user_watch_history ADD COLUMN tab_id TEXT',
  ];
  for (const sql of cols) {
    try {
      await turso.execute(sql);
    } catch {
      // Column likely already exists — safe to ignore
    }
  }
  watchMetaColumnsReady = true;
}

export interface VideoProgressRecord {
  lecture_id: string;
  seconds: number;
  duration?: number;
}

export interface CourseMemoryRecord {
  course_id: string;
  last_tab_id: string;
  last_lecture_url: string;
  updated_at: string;
}

export interface UserSavedVideoRecord {
  video_id: string;
  video_data: any;
  saved_at: string;
}

export interface UserProfileRecord {
  id: string;
  email: string;
  full_name?: string;
  avatar_url?: string;
}

/**
 * 1. WATCH HISTORY (30-day rolling retention + optional metadata)
 */
export async function getWatchHistory(userId: string): Promise<WatchHistoryRecord[]> {
  try {
    await ensureWatchHistoryMetaColumns();
    // Auto-prune watch history older than 1 month (30 days)
    try {
      await turso.execute({
        sql: "DELETE FROM user_watch_history WHERE user_id = ? AND watched_at < datetime('now', '-30 days')",
        args: [userId],
      });
    } catch {}

    const res = await turso.execute({
      sql: `SELECT lecture_url, course_id, watched_at, lecture_title, course_name, thumb_url, tab_id
            FROM user_watch_history
            WHERE user_id = ? AND watched_at >= datetime('now', '-30 days')
            ORDER BY watched_at DESC`,
      args: [userId],
    });
    return res.rows.map((r: any) => ({
      lecture_url: String(r.lecture_url),
      course_id: String(r.course_id),
      watched_at: String(r.watched_at),
      lecture_title: r.lecture_title ? String(r.lecture_title) : undefined,
      course_name: r.course_name ? String(r.course_name) : undefined,
      thumb_url: r.thumb_url ? String(r.thumb_url) : undefined,
      tab_id: r.tab_id ? String(r.tab_id) : undefined,
    }));
  } catch (err) {
    console.error('[turso] getWatchHistory error:', err);
    return [];
  }
}

export async function upsertWatchHistory(
  userId: string,
  courseId: string,
  lectureUrl: string,
  meta?: WatchHistoryMeta
): Promise<void> {
  try {
    await ensureWatchHistoryMetaColumns();
    await turso.execute({
      sql: `INSERT INTO user_watch_history (user_id, course_id, lecture_url, watched_at, lecture_title, course_name, thumb_url, tab_id)
            VALUES (?, ?, ?, datetime('now'), ?, ?, ?, ?)
            ON CONFLICT(user_id, lecture_url) DO UPDATE SET
              watched_at = datetime('now'),
              course_id = excluded.course_id,
              lecture_title = COALESCE(excluded.lecture_title, user_watch_history.lecture_title),
              course_name = COALESCE(excluded.course_name, user_watch_history.course_name),
              thumb_url = COALESCE(excluded.thumb_url, user_watch_history.thumb_url),
              tab_id = COALESCE(excluded.tab_id, user_watch_history.tab_id)`,
      args: [
        userId,
        courseId || 'unknown',
        lectureUrl,
        meta?.lectureTitle?.trim() || null,
        meta?.courseName?.trim() || null,
        meta?.thumbUrl?.trim() || null,
        meta?.tabId?.trim() || null,
      ],
    });
    // Prune records older than 30 days on write as well
    try {
      await turso.execute({
        sql: "DELETE FROM user_watch_history WHERE user_id = ? AND watched_at < datetime('now', '-30 days')",
        args: [userId],
      });
    } catch {}
  } catch (err) {
    console.error('[turso] upsertWatchHistory error:', err);
  }
}

export async function removeWatchHistory(
  userId: string,
  lectureUrl: string
): Promise<void> {
  try {
    await turso.execute({
      sql: 'DELETE FROM user_watch_history WHERE user_id = ? AND lecture_url = ?',
      args: [userId, lectureUrl],
    });
  } catch (err) {
    console.error('[turso] removeWatchHistory error:', err);
  }
}

/**
 * 2. VIDEO PROGRESS (SEEK SECONDS)
 */
export async function getVideoProgress(userId: string): Promise<VideoProgressRecord[]> {
  try {
    const res = await turso.execute({
      sql: 'SELECT lecture_id, seconds, duration FROM user_video_progress WHERE user_id = ?',
      args: [userId],
    });
    return res.rows.map((r: any) => ({
      lecture_id: String(r.lecture_id),
      seconds: Number(r.seconds),
      duration: r.duration ? Number(r.duration) : undefined,
    }));
  } catch (err) {
    console.error('[turso] getVideoProgress error:', err);
    return [];
  }
}

export async function upsertVideoProgress(
  userId: string,
  lectureId: string,
  seconds: number,
  duration?: number
): Promise<void> {
  try {
    await turso.execute({
      sql: `INSERT INTO user_video_progress (user_id, lecture_id, seconds, duration, updated_at)
            VALUES (?, ?, ?, ?, datetime('now'))
            ON CONFLICT(user_id, lecture_id) DO UPDATE SET seconds = ?, duration = ?, updated_at = datetime('now')`,
      args: [userId, lectureId, Math.floor(seconds), duration ? Math.floor(duration) : null, Math.floor(seconds), duration ? Math.floor(duration) : null],
    });
  } catch (err) {
    console.error('[turso] upsertVideoProgress error:', err);
  }
}

/**
 * 3. BOOKMARKS
 */
export async function getBookmarks(userId: string): Promise<string[]> {
  try {
    const res = await turso.execute({
      sql: 'SELECT course_id FROM user_bookmarks WHERE user_id = ?',
      args: [userId],
    });
    return res.rows.map((r: any) => String(r.course_id));
  } catch (err) {
    console.error('[turso] getBookmarks error:', err);
    return [];
  }
}

export async function setBookmark(userId: string, courseId: string, isBookmarked: boolean): Promise<void> {
  try {
    if (isBookmarked) {
      await turso.execute({
        sql: `INSERT INTO user_bookmarks (user_id, course_id, created_at)
              VALUES (?, ?, datetime('now'))
              ON CONFLICT(user_id, course_id) DO NOTHING`,
        args: [userId, courseId],
      });
    } else {
      await turso.execute({
        sql: 'DELETE FROM user_bookmarks WHERE user_id = ? AND course_id = ?',
        args: [userId, courseId],
      });
    }
  } catch (err) {
    console.error('[turso] setBookmark error:', err);
  }
}

/**
 * 4. SAVED VIDEOS
 */
export async function getSavedVideos(userId: string): Promise<any[]> {
  try {
    const res = await turso.execute({
      sql: 'SELECT video_data FROM user_saved_videos WHERE user_id = ?',
      args: [userId],
    });
    return res.rows.map((r: any) => {
      try {
        return JSON.parse(String(r.video_data));
      } catch {
        return null;
      }
    }).filter(Boolean);
  } catch (err) {
    console.error('[turso] getSavedVideos error:', err);
    return [];
  }
}

export async function setSavedVideo(userId: string, videoId: string, videoData: any, isSaved: boolean): Promise<void> {
  try {
    if (isSaved) {
      await turso.execute({
        sql: `INSERT INTO user_saved_videos (user_id, video_id, video_data, saved_at)
              VALUES (?, ?, ?, datetime('now'))
              ON CONFLICT(user_id, video_id) DO UPDATE SET video_data = ?, saved_at = datetime('now')`,
        args: [userId, videoId, JSON.stringify(videoData), JSON.stringify(videoData)],
      });
    } else {
      await turso.execute({
        sql: 'DELETE FROM user_saved_videos WHERE user_id = ? AND video_id = ?',
        args: [userId, videoId],
      });
    }
  } catch (err) {
    console.error('[turso] setSavedVideo error:', err);
  }
}

/**
 * 5. COURSE MEMORY (LAST PLAYED)
 */
export async function getCourseMemory(userId: string): Promise<CourseMemoryRecord[]> {
  try {
    const res = await turso.execute({
      sql: 'SELECT course_id, last_tab_id, last_lecture_url, updated_at FROM user_course_memory WHERE user_id = ? ORDER BY updated_at DESC',
      args: [userId],
    });
    return res.rows.map((r: any) => ({
      course_id: String(r.course_id),
      last_tab_id: String(r.last_tab_id),
      last_lecture_url: String(r.last_lecture_url),
      updated_at: String(r.updated_at),
    }));
  } catch (err) {
    console.error('[turso] getCourseMemory error:', err);
    return [];
  }
}

export async function upsertCourseMemory(
  userId: string,
  courseId: string,
  lastTabId: string,
  lastLectureUrl: string
): Promise<void> {
  try {
    await turso.execute({
      sql: `INSERT INTO user_course_memory (user_id, course_id, last_tab_id, last_lecture_url, updated_at)
            VALUES (?, ?, ?, ?, datetime('now'))
            ON CONFLICT(user_id, course_id) DO UPDATE SET last_tab_id = ?, last_lecture_url = ?, updated_at = datetime('now')`,
      args: [userId, courseId, lastTabId, lastLectureUrl, lastTabId, lastLectureUrl],
    });
  } catch (err) {
    console.error('[turso] upsertCourseMemory error:', err);
  }
}

/**
 * 6. USER PROFILE
 */
export async function getUserProfile(userId: string): Promise<UserProfileRecord | null> {
  try {
    const res = await turso.execute({
      sql: 'SELECT id, email, full_name, avatar_url FROM users WHERE id = ?',
      args: [userId],
    });
    if (res.rows.length === 0) return null;
    const r: any = res.rows[0];
    return {
      id: String(r.id),
      email: String(r.email),
      full_name: r.full_name ? String(r.full_name) : undefined,
      avatar_url: r.avatar_url ? String(r.avatar_url) : undefined,
    };
  } catch (err) {
    console.error('[turso] getUserProfile error:', err);
    return null;
  }
}

export async function upsertUserProfile(
  userId: string,
  email: string,
  fullName?: string,
  avatarUrl?: string
): Promise<void> {
  try {
    await turso.execute({
      sql: `INSERT INTO users (id, email, full_name, avatar_url, updated_at)
            VALUES (?, ?, ?, ?, datetime('now'))
            ON CONFLICT(id) DO UPDATE SET email = ?, full_name = ?, avatar_url = ?, updated_at = datetime('now')`,
      args: [userId, email, fullName || null, avatarUrl || null, email, fullName || null, avatarUrl || null],
    });
  } catch (err) {
    console.error('[turso] upsertUserProfile error:', err);
  }
}
