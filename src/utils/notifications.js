import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function requestNotificationPermission() {
  try {
    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing === 'granted') return true;
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch (e) {
    console.warn('Không thể xin quyền thông báo:', e);
    return false;
  }
}

export async function syncClassNotifications(subjects, enabled, minutesBefore = 30) {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!enabled || !subjects.length) return;

    const granted = await requestNotificationPermission();
    if (!granted) return;

    for (const s of subjects) {
      const [h, m] = (s.time || '07:30').split(':').map(Number);
      let totalMins = (h || 0) * 60 + (m || 0) - minutesBefore;
      let jsWeekday = s.weekday;

      if (totalMins < 0) {
        totalMins += 1440;
        jsWeekday = (jsWeekday + 6) % 7;
      }

      const notifHour = Math.floor(totalMins / 60);
      const notifMinute = totalMins % 60;
      // Expo Notifications dùng 1 = Chủ nhật ... 7 = Thứ 7
      const expoWeekday = jsWeekday + 1;

      await Notifications.scheduleNotificationAsync({
        content: {
          title: `Sắp tới giờ học: ${s.name}`,
          body: `Bắt đầu lúc ${s.time}${s.room ? ` · Phòng ${s.room}` : ''}`,
        },
        trigger: {
          weekday: expoWeekday,
          hour: notifHour,
          minute: notifMinute,
          repeats: true,
        },
      });
    }
  } catch (e) {
    console.warn('Lỗi lên lịch thông báo:', e);
  }
}
