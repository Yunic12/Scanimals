import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { parseDate } from './health';

// Call once at app start so reminders show while the app is open.
export function initNotifications() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

async function ensurePermission() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', { name: 'Reminders', importance: Notifications.AndroidImportance.DEFAULT });
  }
  const cur = await Notifications.getPermissionsAsync();
  if (cur.status === 'granted') return true;
  return (await Notifications.requestPermissionsAsync()).status === 'granted';
}

// Schedules a heads-up 7 days before and a reminder on the due date, both at 9:00. Returns the notification ids.
export async function scheduleRecordReminders(petName: string, vaccine: string, due: string): Promise<string[]> {
  try {
    const d = parseDate(due);
    if (!d || !(await ensurePermission())) return [];
    const ids: string[] = [];
    for (const [daysBefore, text] of [[7, 'is due in 7 days'], [0, 'is due today']] as const) {
      const when = new Date(d.getFullYear(), d.getMonth(), d.getDate() - daysBefore, 9, 0, 0);
      if (when.getTime() <= Date.now()) continue;
      ids.push(await Notifications.scheduleNotificationAsync({
        content: { title: `💉 ${petName}'s ${vaccine}`, body: `${petName}'s ${vaccine} ${text}.` },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when },
      }));
    }
    return ids;
  } catch {
    return [];
  }
}

export async function cancelReminders(ids?: string[]) {
  for (const id of ids || []) await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
}
