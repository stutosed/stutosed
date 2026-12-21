import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { API_BASE_URL } from './config';

export const NOTIFICATION_CHANNEL_ID = 'stutosed_updates';
const LEGACY_4HR_ID = 'stutosed-4hr-study-reminder';
const LEGACY_PREF_KEY = 'stutosed-4hr-reminder-enabled';
const INACTIVITY_24H_ID = 'stutosed-inactivity-24h';
const DAILY_SLOTS_VERSION_KEY = 'stutosed-timely-notifs-v2';
const TWENTY_FOUR_HOURS_SECONDS = 24 * 60 * 60;

interface DailyReminderSlot {
  id: string;
  hour: number;
  minute: number;
  title: string;
  body: string;
}

const DAILY_REMINDER_SLOTS: DailyReminderSlot[] = [
  {
    id: 'stutosed-daily-8am',
    hour: 8,
    minute: 0,
    title: 'Morning study time! ☀️',
    body: 'Kickstart your day with 1 lecture. Keep it up!',
  },
  {
    id: 'stutosed-daily-12pm',
    hour: 12,
    minute: 0,
    title: 'Lunch break! 🍱',
    body: 'Refuel, take a rest, and crush your next topic soon.',
  },
  {
    id: 'stutosed-daily-4pm',
    hour: 16,
    minute: 0,
    title: 'Evening study lap ⚡',
    body: "Don't lose momentum — finish 1 lecture or practice set.",
  },
  {
    id: 'stutosed-daily-8pm',
    hour: 20,
    minute: 0,
    title: 'Quick revision time 📝',
    body: "Review today's notes & PDFs before wrapping up.",
  },
];

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationChannelAndPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNEL_ID, {
      name: 'Course Updates & Study Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#cc785c',
      sound: 'default',
    }).catch(() => {});
  }

  const current = await Notifications.getPermissionsAsync();
  let status = current.status;
  if (status !== 'granted') {
    const requested = await Notifications.requestPermissionsAsync();
    status = requested.status;
  }

  return status === 'granted';
}

async function syncTimelyStudyNotifications(): Promise<void> {
  try {
    // Clean up legacy 4-hour interval reminder if present
    await Notifications.cancelScheduledNotificationAsync(LEGACY_4HR_ID).catch(() => {});
    await Notifications.cancelScheduledNotificationAsync('stutosed-daily-study-reminder').catch(() => {});
    await AsyncStorage.removeItem(LEGACY_PREF_KEY).catch(() => {});

    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const scheduledIds = new Set(scheduled.map((item) => item.identifier));
    const versionSynced = (await AsyncStorage.getItem(DAILY_SLOTS_VERSION_KEY)) === '1';

    // Schedule daily timely reminders (8 AM, 12 PM, 4 PM, 8 PM) if missing or version changed
    for (const slot of DAILY_REMINDER_SLOTS) {
      if (!versionSynced || !scheduledIds.has(slot.id)) {
        await Notifications.cancelScheduledNotificationAsync(slot.id).catch(() => {});
        await Notifications.scheduleNotificationAsync({
          identifier: slot.id,
          content: {
            title: slot.title,
            body: slot.body,
            sound: 'default',
            ...(Platform.OS === 'android' ? { channelId: NOTIFICATION_CHANNEL_ID } : {}),
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: slot.hour,
            minute: slot.minute,
            ...(Platform.OS === 'android' ? { channelId: NOTIFICATION_CHANNEL_ID } : {}),
          },
        });
      }
    }

    if (!versionSynced) {
      await AsyncStorage.setItem(DAILY_SLOTS_VERSION_KEY, '1').catch(() => {});
    }

    // Reset 24-hour inactivity reminder whenever the app is opened/foregrounded
    await Notifications.cancelScheduledNotificationAsync(INACTIVITY_24H_ID).catch(() => {});
    await Notifications.scheduleNotificationAsync({
      identifier: INACTIVITY_24H_ID,
      content: {
        title: 'Streak in danger! 🔥',
        body: "It's been 24 hours. Watch a lecture now to keep your streak alive!",
        sound: 'default',
        ...(Platform.OS === 'android' ? { channelId: NOTIFICATION_CHANNEL_ID } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: TWENTY_FOUR_HOURS_SECONDS,
        repeats: true,
        ...(Platform.OS === 'android' ? { channelId: NOTIFICATION_CHANNEL_ID } : {}),
      },
    });
  } catch {}
}

/**
 * Initializes timely local study reminders (8 AM, 12 PM, 4 PM, 8 PM + 24h inactivity),
 * and safely registers Expo Push Token when EAS/FCM config is present.
 */
export async function registerForPushNotificationsAsync(
  userId?: string | null
): Promise<string | null> {
  try {
    const granted = await ensureNotificationChannelAndPermissions();
    if (!granted || Platform.OS === 'web') {
      return null;
    }

    await syncTimelyStudyNotifications();

    if (!Device.isDevice) {
      return null;
    }

    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
    if (!projectId) {
      return null;
    }

    const tokenRes = await Notifications.getExpoPushTokenAsync({ projectId });
    const token = tokenRes?.data;
    if (!token) return null;

    await fetch(`${API_BASE_URL}/api/v1/notifications/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token,
        platform: Platform.OS === 'ios' ? 'ios' : 'android',
        userId: userId || undefined,
        deviceName: Device.modelName || undefined,
      }),
    }).catch(() => {});

    return token;
  } catch {
    return null;
  }
}
