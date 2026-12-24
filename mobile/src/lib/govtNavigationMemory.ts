import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'stutosed_mobile_govt_activity_v1';

export interface GovtFolderActivity {
  count: number;
  lastOpened: number;
}

export type GovtActivityMap = Record<string, GovtFolderActivity>;

export async function loadGovtFolderActivity(): Promise<GovtActivityMap> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export async function recordGovtFolderOpen(key: string): Promise<GovtActivityMap> {
  if (!key) return loadGovtFolderActivity();
  try {
    const current = await loadGovtFolderActivity();
    const prev = current[key] || { count: 0, lastOpened: 0 };
    const next: GovtActivityMap = {
      ...current,
      [key]: {
        count: prev.count + 1,
        lastOpened: Date.now(),
      },
    };
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return next;
  } catch {
    return {};
  }
}

export function compareGovtActivity(
  a?: GovtFolderActivity,
  b?: GovtFolderActivity
): number {
  const countDiff = (b?.count || 0) - (a?.count || 0);
  if (countDiff !== 0) return countDiff;
  return (b?.lastOpened || 0) - (a?.lastOpened || 0);
}
