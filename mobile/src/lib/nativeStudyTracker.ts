import AsyncStorage from '@react-native-async-storage/async-storage';

const NATIVE_STUDY_LOG_KEY = 'stutosed_native_study_log_v1';
const WEEKLY_LECTURE_GOAL = 14;
const RETENTION_DAYS = 30;

export interface NativeStudyLog {
  dailyMinutes: Record<string, number>;
  dailySeconds?: Record<string, number>;
}

type StudyListener = (state: {
  todayMinutes: number;
  dailyMinutes: Record<string, number>;
}) => void;

const listeners = new Set<StudyListener>();

export function subscribeStudyTime(listener: StudyListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notifyListeners(todayMinutes: number, dailyMinutes: Record<string, number>) {
  listeners.forEach((cb) => {
    try {
      cb({ todayMinutes, dailyMinutes });
    } catch {}
  });
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function buildPrunedState(parsed: NativeStudyLog | null): {
  dailyMinutes: Record<string, number>;
  dailySeconds: Record<string, number>;
} {
  const rawMinutes = parsed?.dailyMinutes || {};
  const rawSeconds = parsed?.dailySeconds || {};
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - RETENTION_DAYS);
  const cutoffKey = getLocalDateKey(cutoff);

  const dailyMinutes: Record<string, number> = {};
  const dailySeconds: Record<string, number> = {};

  for (const [k, v] of Object.entries(rawMinutes)) {
    if (k >= cutoffKey && typeof v === 'number' && v > 0) {
      dailyMinutes[k] = v;
    }
  }
  for (const [k, v] of Object.entries(rawSeconds)) {
    if (k >= cutoffKey && typeof v === 'number' && v > 0) {
      dailySeconds[k] = v;
      dailyMinutes[k] = Math.max(dailyMinutes[k] || 0, Math.floor(v / 60));
    }
  }

  return { dailyMinutes, dailySeconds };
}

export async function loadStudyMinutesToday(): Promise<{
  todayMinutes: number;
  dailyMinutes: Record<string, number>;
}> {
  try {
    const raw = await AsyncStorage.getItem(NATIVE_STUDY_LOG_KEY);
    const parsed: NativeStudyLog | null = raw ? JSON.parse(raw) : null;
    const { dailyMinutes } = buildPrunedState(parsed);
    const todayKey = getLocalDateKey();
    return {
      todayMinutes: dailyMinutes[todayKey] || 0,
      dailyMinutes,
    };
  } catch {
    return { todayMinutes: 0, dailyMinutes: {} };
  }
}

export async function incrementStudySecondsToday(deltaSeconds: number): Promise<number> {
  if (!deltaSeconds || deltaSeconds <= 0) {
    const current = await loadStudyMinutesToday();
    return current.todayMinutes;
  }
  try {
    const raw = await AsyncStorage.getItem(NATIVE_STUDY_LOG_KEY);
    const parsed: NativeStudyLog | null = raw ? JSON.parse(raw) : null;
    const { dailyMinutes, dailySeconds } = buildPrunedState(parsed);
    const todayKey = getLocalDateKey();

    // Seed seconds from existing minutes if upgrading from older app version
    const baseSeconds =
      typeof dailySeconds[todayKey] === 'number'
        ? dailySeconds[todayKey]
        : (dailyMinutes[todayKey] || 0) * 60;

    // Guard against crazy clock jumps (> 4 hours in a single tick)
    const safeDelta = Math.min(Math.round(deltaSeconds), 4 * 60 * 60);
    const nextSeconds = baseSeconds + safeDelta;
    const nextMinutes = Math.floor(nextSeconds / 60);

    dailySeconds[todayKey] = nextSeconds;
    dailyMinutes[todayKey] = nextMinutes;

    await AsyncStorage.setItem(
      NATIVE_STUDY_LOG_KEY,
      JSON.stringify({ dailyMinutes, dailySeconds })
    );

    notifyListeners(nextMinutes, dailyMinutes);
    return nextMinutes;
  } catch {
    return 0;
  }
}

export async function incrementStudyMinutesToday(deltaMinutes: number): Promise<number> {
  return incrementStudySecondsToday(Math.round(deltaMinutes * 60));
}

export function computeDashboardMetrics(
  watchedMap: Record<string, number>,
  dailyMinutes: Record<string, number>
): {
  streakDays: number;
  lecturesToday: number;
  weeklyGoalPct: number;
  totalWatched: number;
} {
  const activeDaySet = new Set<string>();
  const todayKey = getLocalDateKey();
  const nowMs = Date.now();
  const sevenDaysAgoMs = nowMs - 6 * 24 * 60 * 60 * 1000;
  const sevenDayStart = new Date(sevenDaysAgoMs);
  sevenDayStart.setHours(0, 0, 0, 0);

  let lecturesToday = 0;
  let lecturesLast7Days = 0;

  for (const ts of Object.values(watchedMap)) {
    if (!ts || typeof ts !== 'number') continue;
    const dt = new Date(ts);
    const key = getLocalDateKey(dt);
    activeDaySet.add(key);
    if (key === todayKey) {
      lecturesToday++;
    }
    if (ts >= sevenDayStart.getTime()) {
      lecturesLast7Days++;
    }
  }

  for (const [dayKey, mins] of Object.entries(dailyMinutes)) {
    if (mins >= 5) {
      activeDaySet.add(dayKey);
    }
  }

  let streakDays = 0;
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);

  if (!activeDaySet.has(getLocalDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (activeDaySet.has(getLocalDateKey(cursor))) {
    streakDays++;
    cursor.setDate(cursor.getDate() - 1);
  }

  const weeklyGoalPct = Math.min(
    100,
    Math.round((lecturesLast7Days / WEEKLY_LECTURE_GOAL) * 100)
  );

  return {
    streakDays,
    lecturesToday,
    weeklyGoalPct,
    totalWatched: Object.keys(watchedMap).length,
  };
}

export function formatStudyDuration(totalMinutes: number): string {
  if (totalMinutes <= 0) return '0m';
  if (totalMinutes < 60) return `${totalMinutes}m`;
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export interface DayActivityItem {
  dateKey: string;
  dayShort: string;
  dayNum: string;
  minutes: number;
  lecturesCount: number;
  isActive: boolean;
  isToday: boolean;
}

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function getLast7DaysActivity(
  watchedMap: Record<string, number>,
  dailyMinutes: Record<string, number>
): DayActivityItem[] {
  const lectureCounts: Record<string, number> = {};
  for (const ts of Object.values(watchedMap)) {
    if (!ts || typeof ts !== 'number') continue;
    const key = getLocalDateKey(new Date(ts));
    lectureCounts[key] = (lectureCounts[key] || 0) + 1;
  }

  const todayKey = getLocalDateKey();
  const out: DayActivityItem[] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const dt = new Date();
    dt.setHours(0, 0, 0, 0);
    dt.setDate(dt.getDate() - offset);
    const dateKey = getLocalDateKey(dt);
    const minutes = dailyMinutes[dateKey] || 0;
    const lecturesCount = lectureCounts[dateKey] || 0;
    out.push({
      dateKey,
      dayShort: WEEKDAY_SHORT[dt.getDay()],
      dayNum: String(dt.getDate()),
      minutes,
      lecturesCount,
      isActive: lecturesCount > 0 || minutes >= 5,
      isToday: dateKey === todayKey,
    });
  }
  return out;
}
