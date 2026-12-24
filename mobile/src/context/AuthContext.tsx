import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { authClient } from '../lib/auth-client';
import { CourseMemory, LectureItem, SavedVideoItem, UserProfile } from '../types';
import {
  purgeLegacyLocalSyncCache,
  readCachedSyncSnapshot,
  writeCachedSyncSnapshot,
  clearCachedSyncSnapshot,
  pullCloudUserData,
  pushSyncAction,
  WatchHistoryMeta,
} from '../lib/progressSync';
import { registerForPushNotificationsAsync } from '../lib/notifications';

export interface WatchMetaInput {
  label?: string;
  courseName?: string;
  thumb?: string;
  tabId?: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  studentId: string;
  isLoading: boolean;
  isSyncing: boolean;
  watchedMap: Record<string, number>;
  watchedMeta: Record<string, WatchHistoryMeta>;
  bookmarks: string[];
  savedVideos: SavedVideoItem[];
  lastPlayed: CourseMemory | null;
  markLectureWatched: (courseId: string, lectureUrl: string, meta?: WatchMetaInput) => void;
  toggleLectureWatched: (courseId: string, lectureUrl: string, meta?: WatchMetaInput) => void;
  recordCourseMemory: (memory: CourseMemory) => void;
  toggleCourseBookmark: (courseId: string) => void;
  toggleSaveVideo: (lecture: LectureItem, courseId: string, courseName: string) => boolean;
  removeSavedVideo: (idOrUrl: string) => void;
  refreshSessionAndSync: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  studentId: '',
  isLoading: true,
  isSyncing: false,
  watchedMap: {},
  watchedMeta: {},
  bookmarks: [],
  savedVideos: [],
  lastPlayed: null,
  markLectureWatched: () => {},
  toggleLectureWatched: () => {},
  recordCourseMemory: () => {},
  toggleCourseBookmark: () => {},
  toggleSaveVideo: () => false,
  removeSavedVideo: () => {},
  refreshSessionAndSync: async () => {},
  signOutUser: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { data: sessionData, isPending, refetch } = authClient.useSession();

  const sessionUserId = sessionData?.user?.id || '';
  const [studentId, setStudentId] = useState<string>(sessionUserId);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [watchedMap, setWatchedMap] = useState<Record<string, number>>({});
  const [watchedMeta, setWatchedMeta] = useState<Record<string, WatchHistoryMeta>>({});
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [savedVideos, setSavedVideos] = useState<SavedVideoItem[]>([]);
  const [lastPlayed, setLastPlayed] = useState<CourseMemory | null>(null);

  const activeUserIdRef = useRef<string>(sessionUserId);
  const stateRef = useRef({ watchedMap, watchedMeta, bookmarks, savedVideos, lastPlayed });
  stateRef.current = { watchedMap, watchedMeta, bookmarks, savedVideos, lastPlayed };

  if (sessionUserId) {
    activeUserIdRef.current = sessionUserId;
  }

  const user: UserProfile | null = sessionData?.user
    ? {
        id: sessionData.user.id,
        email: sessionData.user.email,
        full_name: sessionData.user.name || 'Student',
        avatar_url: sessionData.user.image || undefined,
      }
    : null;

  const resolveUserId = useCallback(async (): Promise<string | null> => {
    if (activeUserIdRef.current) return activeUserIdRef.current;
    try {
      const latest = await authClient.getSession();
      const uid = latest?.data?.user?.id || null;
      if (uid) {
        activeUserIdRef.current = uid;
        setStudentId(uid);
      }
      return uid;
    } catch {
      return null;
    }
  }, []);

  const syncNow = useCallback(async (authId?: string | null) => {
    setIsSyncing(true);
    try {
      await purgeLegacyLocalSyncCache();
      if (!authId) {
        activeUserIdRef.current = '';
        setStudentId('');
        setWatchedMap({});
        setWatchedMeta({});
        setBookmarks([]);
        setSavedVideos([]);
        setLastPlayed(null);
        return;
      }

      activeUserIdRef.current = authId;
      setStudentId(authId);

      // 1. Immediately hydrate from per-user local snapshot so history NEVER flashes empty
      const cached = await readCachedSyncSnapshot(authId);
      if (cached) {
        setWatchedMap((prev) => ({ ...cached.watchedMap, ...prev }));
        setWatchedMeta((prev) => ({ ...cached.watchedMeta, ...prev }));
        if (stateRef.current.bookmarks.length === 0 && cached.bookmarks.length > 0) {
          setBookmarks(cached.bookmarks);
        }
        if (stateRef.current.savedVideos.length === 0 && cached.savedVideos.length > 0) {
          setSavedVideos(cached.savedVideos);
        }
        if (!stateRef.current.lastPlayed && cached.lastPlayed) {
          setLastPlayed(cached.lastPlayed);
        }
      }

      registerForPushNotificationsAsync(authId).catch(() => {});

      // 2. Pull fresh cloud data — ONLY overwrite state when cloud.ok === true!
      const cloud = await pullCloudUserData(authId);
      if (cloud.ok) {
        setWatchedMap(cloud.watchedMap);
        // Keep any locally known richer metadata if cloud row lacked it
        setWatchedMeta((prev) => {
          const merged: Record<string, WatchHistoryMeta> = {};
          for (const key of Object.keys(cloud.watchedMap)) {
            const c = cloud.watchedMeta[key];
            const p = prev[key] || cached?.watchedMeta?.[key];
            merged[key] = {
              label: c?.label || p?.label,
              courseId: c?.courseId || p?.courseId,
              courseName: c?.courseName || p?.courseName,
              thumb: c?.thumb || p?.thumb,
              tabId: c?.tabId || p?.tabId,
              watchedAt: cloud.watchedMap[key],
            };
          }
          return merged;
        });
        setBookmarks(cloud.bookmarks);
        setSavedVideos(cloud.savedVideos);
        setLastPlayed(cloud.lastPlayed);
      }
    } finally {
      setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    if (!isPending) {
      syncNow(sessionData?.user?.id || null);
    }
  }, [isPending, sessionData?.user?.id, syncNow]);

  // Automatically re-sync from Turso whenever app returns to foreground
  useEffect(() => {
    const handleAppState = (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        resolveUserId().then((uid) => {
          if (uid) syncNow(uid);
        });
      }
    };
    const sub = AppState.addEventListener('change', handleAppState);
    return () => sub.remove();
  }, [resolveUserId, syncNow]);

  const markLectureWatched = useCallback(
    (courseId: string, lectureUrl: string, meta?: WatchMetaInput) => {
      if (!lectureUrl) return;
      const now = Date.now();
      const nextMap = { ...stateRef.current.watchedMap, [lectureUrl]: now };
      const existingMeta = stateRef.current.watchedMeta[lectureUrl];
      const nextMetaEntry: WatchHistoryMeta = {
        label: meta?.label || existingMeta?.label,
        courseId: courseId || existingMeta?.courseId,
        courseName: meta?.courseName || existingMeta?.courseName,
        thumb: meta?.thumb || existingMeta?.thumb,
        tabId: meta?.tabId || existingMeta?.tabId,
        watchedAt: now,
      };
      const nextMeta = { ...stateRef.current.watchedMeta, [lectureUrl]: nextMetaEntry };

      setWatchedMap(nextMap);
      setWatchedMeta(nextMeta);

      resolveUserId().then((uid) => {
        if (uid) {
          writeCachedSyncSnapshot(uid, {
            watchedMap: nextMap,
            watchedMeta: nextMeta,
            bookmarks: stateRef.current.bookmarks,
            savedVideos: stateRef.current.savedVideos,
            lastPlayed: stateRef.current.lastPlayed,
          }).catch(() => {});
          pushSyncAction(uid, 'watch', {
            courseId,
            lectureUrl,
            isWatched: true,
            lectureTitle: meta?.label,
            courseName: meta?.courseName,
            thumbUrl: meta?.thumb,
            tabId: meta?.tabId,
          });
        }
      });
    },
    [resolveUserId]
  );

  const toggleLectureWatched = useCallback(
    (courseId: string, lectureUrl: string, meta?: WatchMetaInput) => {
      if (!lectureUrl) return;
      let willBeWatched = true;
      const now = Date.now();
      setWatchedMap((prev) => {
        const next = { ...prev };
        willBeWatched = !next[lectureUrl];
        if (!willBeWatched) {
          delete next[lectureUrl];
        } else {
          next[lectureUrl] = now;
        }
        return next;
      });
      if (willBeWatched) {
        setWatchedMeta((prev) => ({
          ...prev,
          [lectureUrl]: {
            label: meta?.label || prev[lectureUrl]?.label,
            courseId,
            courseName: meta?.courseName || prev[lectureUrl]?.courseName,
            thumb: meta?.thumb || prev[lectureUrl]?.thumb,
            tabId: meta?.tabId || prev[lectureUrl]?.tabId,
            watchedAt: now,
          },
        }));
      }
      resolveUserId().then((uid) => {
        if (uid) {
          pushSyncAction(uid, 'watch', {
            courseId,
            lectureUrl,
            isWatched: willBeWatched,
            lectureTitle: meta?.label,
            courseName: meta?.courseName,
            thumbUrl: meta?.thumb,
            tabId: meta?.tabId,
          });
        }
      });
    },
    [resolveUserId]
  );

  const recordCourseMemory = useCallback(
    (memory: CourseMemory) => {
      setLastPlayed(memory);
      resolveUserId().then((uid) => {
        if (uid) {
          pushSyncAction(uid, 'memory', {
            courseId: memory.courseId,
            lastTabId: memory.tabId || 'videos',
            lastLectureUrl: memory.url,
          });
        }
      });
    },
    [resolveUserId]
  );

  const toggleCourseBookmark = useCallback(
    (courseId: string) => {
      if (!courseId) return;
      let nextIsBookmarked = true;
      setBookmarks((prev) => {
        const isBookmarked = prev.includes(courseId);
        nextIsBookmarked = !isBookmarked;
        return isBookmarked
          ? prev.filter((id) => id !== courseId)
          : [...prev, courseId];
      });
      resolveUserId().then((uid) => {
        if (uid) {
          pushSyncAction(uid, 'bookmark', {
            courseId,
            isBookmarked: nextIsBookmarked,
          });
        }
      });
    },
    [resolveUserId]
  );

  const toggleSaveVideo = useCallback(
    (lecture: LectureItem, courseId: string, courseName: string): boolean => {
      const videoUrl = lecture.url || lecture.links?.url || lecture.servers?.[0]?.url || '';
      const videoId = lecture.id || videoUrl;
      if (!videoId) return false;

      const exists = savedVideos.some((v) => v.id === videoId || v.url === videoUrl);
      const nextSavedState = !exists;
      const fullItem: SavedVideoItem = {
        id: videoId,
        label: lecture.label,
        url: videoUrl,
        courseId,
        courseName,
        subject: lecture.subject,
        savedAt: Date.now(),
        type: lecture.type,
        fileStoreUrl: lecture.fileStoreUrl,
        streamBotUrl: lecture.streamBotUrl,
        servers: lecture.servers,
        links: lecture.links,
      };

      setSavedVideos((prev) =>
        nextSavedState
          ? [fullItem, ...prev.filter((v) => v.id !== videoId && v.url !== videoUrl)]
          : prev.filter((v) => v.id !== videoId && v.url !== videoUrl)
      );

      resolveUserId().then((uid) => {
        if (uid) {
          pushSyncAction(uid, 'saveVideo', {
            videoId,
            videoData: fullItem,
            isSaved: nextSavedState,
          });
        }
      });
      return nextSavedState;
    },
    [savedVideos, resolveUserId]
  );

  const removeSavedVideo = useCallback(
    (idOrUrl: string) => {
      if (!idOrUrl) return;
      const target = savedVideos.find((v) => v.id === idOrUrl || v.url === idOrUrl);
      setSavedVideos((prev) => prev.filter((v) => v.id !== idOrUrl && v.url !== idOrUrl));
      resolveUserId().then((uid) => {
        if (uid && target) {
          pushSyncAction(uid, 'saveVideo', {
            videoId: target.id || target.url,
            videoData: target,
            isSaved: false,
          });
        }
      });
    },
    [savedVideos, resolveUserId]
  );

  const refreshSessionAndSync = useCallback(async () => {
    await refetch();
    const latestSession = await authClient.getSession();
    const uid = latestSession?.data?.user?.id || null;
    if (uid) {
      await syncNow(uid);
    }
  }, [refetch, syncNow]);

  const signOutUser = useCallback(async () => {
    const prevUid = activeUserIdRef.current;
    try {
      await authClient.signOut();
    } catch {}
    if (prevUid) await clearCachedSyncSnapshot(prevUid);
    await purgeLegacyLocalSyncCache();
    await syncNow(null);
  }, [syncNow]);

  return (
    <AuthContext.Provider
      value={{
        user,
        studentId,
        isLoading: isPending,
        isSyncing,
        watchedMap,
        watchedMeta,
        bookmarks,
        savedVideos,
        lastPlayed,
        markLectureWatched,
        toggleLectureWatched,
        recordCourseMemory,
        toggleCourseBookmark,
        toggleSaveVideo,
        removeSavedVideo,
        refreshSessionAndSync,
        signOutUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
