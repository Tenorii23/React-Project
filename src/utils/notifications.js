import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';

const REMINDER_NOTIFICATION_MAP_KEY = 'reminder_notification_map_v1';

const loadReminderNotificationMap = async () => {
  try {
    const raw = await AsyncStorage.getItem(REMINDER_NOTIFICATION_MAP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (_error) {
    return {};
  }
};

const saveReminderNotificationMap = async (map) => {
  try {
    await AsyncStorage.setItem(REMINDER_NOTIFICATION_MAP_KEY, JSON.stringify(map));
  } catch (_error) {
    // best effort only
  }
};

export async function scheduleReminder(reminder) {
  const reminderId = reminder?.id ? String(reminder.id) : '';
  if (!reminderId) return null;

  const triggerTime = new Date(reminder?.dueDate).getTime();
  if (!Number.isFinite(triggerTime)) return null;

  // Avoid duplicate notifications when editing/syncing the same reminder.
  await cancelReminder(reminderId).catch(() => {});

  const title = reminder?.title?.trim() || 'Pet reminder';
  const body =
    reminder?.notes?.trim() ||
    (reminder?.type ? `Type: ${reminder.type}` : 'You have an upcoming reminder.');

  const identifier = await Notifications.scheduleNotificationAsync({
    identifier: reminderId,
    content: { title, body },
    trigger: new Date(triggerTime),
  });

  const notificationMap = await loadReminderNotificationMap();
  notificationMap[reminderId] = identifier;
  await saveReminderNotificationMap(notificationMap);
  return identifier;
}

export async function cancelReminder(reminderId) {
  const normalizedReminderId = String(reminderId);
  const notificationMap = await loadReminderNotificationMap();
  const scheduledIdentifier = notificationMap[normalizedReminderId];

  if (scheduledIdentifier) {
    await Notifications.cancelScheduledNotificationAsync(scheduledIdentifier).catch(() => {});
    delete notificationMap[normalizedReminderId];
    await saveReminderNotificationMap(notificationMap);
  }

  // Backward compatibility: try old identifier strategy too.
  await Notifications.cancelScheduledNotificationAsync(normalizedReminderId).catch(() => {});
}
