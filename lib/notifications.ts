import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { ReminderType } from '@/types';

// Foreground presentation behaviour (SDK 56 handler shape).
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const REMINDER_BODIES: Record<ReminderType, (plant: string) => string> = {
  water: (p) => `💧 Time to water ${p}!`,
  fertilize: (p) => `🌿 ${p} is due for fertilizer`,
  repot: (p) => `🪴 It might be time to repot ${p}`,
  prune: (p) => `✂️ ${p} could use some pruning`,
  health_check: (p) => `🩺 Give ${p} a quick health check`,
};

function storageKey(plantId: string, type: ReminderType): string {
  return `notif:${plantId}:${type}`;
}

/**
 * Ask for notification permission and (on a real device) return the Expo push
 * token, saving nothing here — the caller persists it to profiles.expo_push_token.
 */
export async function registerForPushNotifications(): Promise<string | null> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'PlantMate reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
      lightColor: '#2D6A4F',
    });
  }

  const { status: existing } = await Notifications.getPermissionsAsync();
  let status = existing;
  if (existing !== 'granted') {
    status = (await Notifications.requestPermissionsAsync()).status;
  }
  if (status !== 'granted') return null;

  // Push tokens only work on physical devices.
  if (!Device.isDevice) return null;

  try {
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      Constants.easConfig?.projectId;
    const token = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );
    return token.data;
  } catch (err) {
    console.warn('[PlantMate] Could not get Expo push token:', err);
    return null;
  }
}

export async function areNotificationsEnabled(): Promise<boolean> {
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted';
}

/**
 * Schedule (or reschedule) a single local reminder for a plant + care type.
 * Cancels any previously scheduled notification for that pair first so we never
 * stack duplicates. Past-due dates are skipped (nothing to schedule).
 */
export async function scheduleReminder(
  plantId: string,
  plantName: string,
  type: ReminderType,
  dueDateISO: string
): Promise<void> {
  await cancelReminder(plantId, type);

  const date = new Date(dueDateISO);
  if (date.getTime() <= Date.now()) return;

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'PlantMate Reminder',
      body: REMINDER_BODIES[type](plantName),
      data: { plantId, type },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date,
    },
  });

  await AsyncStorage.setItem(storageKey(plantId, type), id);
}

export async function cancelReminder(plantId: string, type: ReminderType): Promise<void> {
  const key = storageKey(plantId, type);
  const existing = await AsyncStorage.getItem(key);
  if (existing) {
    await Notifications.cancelScheduledNotificationAsync(existing).catch(() => {});
    await AsyncStorage.removeItem(key);
  }
}

/** Cancel every reminder type for a plant (used when a plant is deleted). */
export async function cancelAllForPlant(plantId: string): Promise<void> {
  const types: ReminderType[] = ['water', 'fertilize', 'repot', 'prune', 'health_check'];
  await Promise.all(types.map((t) => cancelReminder(plantId, t)));
}
