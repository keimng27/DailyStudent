import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { formatVND, getGreeting, getDaysRemaining } from '../constants';

export default function TodayScreen({
  subjects,
  checklist,
  setChecklist,
  expenses,
  deadlines,
  onNavigateTab,
  theme,
  accent,
  accentSoft,
}) {
  const [newTask, setNewTask] = useState('');
  const [isDailyTask, setIsDailyTask] = useState(true);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const todayWeekday = now.getDay();

  const todaySubjects = useMemo(
    () =>
      subjects
        .filter((s) => s.weekday === todayWeekday)
        .sort((a, b) => a.time.localeCompare(b.time)),
    [subjects, todayWeekday]
  );

  const nextClassInfo = useMemo(() => {
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    for (const s of todaySubjects) {
      const [h, m] = s.time.split(':').map(Number);
      const classMinutes = (h || 0) * 60 + (m || 0);
      if (classMinutes >= currentMinutes) {
        const diff = classMinutes - currentMinutes;
        const hrs = Math.floor(diff / 60);
        const mins = diff % 60;
        const countdown =
          diff === 0
            ? 'Sắp vào lớp ngay bây giờ'
            : hrs > 0
            ? `Còn ${hrs} giờ ${mins} phút`
            : `Còn ${mins} phút`;
        return { subject: s, countdown };
      }
    }
    return null;
  }, [todaySubjects, now]);

  const urgentDeadlines = useMemo(
    () =>
      deadlines
        .filter((d) => !d.done && getDaysRemaining(d.dueDate) <= 3)
        .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate)),
    [deadlines]
  );

  const doneCount = useMemo(() => checklist.filter((c) => c.done).length, [checklist]);

  const monthBalance = useMemo(() => {
    const m = now.getMonth();
    const y = now.getFullYear();
    return expenses.reduce((acc, e) => {
      const d = new Date(e.date);
      if (d.getMonth() !== m || d.getFullYear() !== y) return acc;
      return e.type === 'income' ? acc + e.amount : acc - e.amount;
    }, 0);
  }, [expenses, now]);

  const addTask = () => {
    const title = newTask.trim();
    if (!title) return;
    setChecklist((prev) => [
      ...prev,
      { id: Date.now().toString(), title, done: false, daily: isDailyTask },
    ]);
    setNewTask('');
  };

  const toggleTask = (id) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setChecklist((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  };

  const confirmDeleteTask = (item) => {
    Alert.alert('Xóa mục này?', `Bạn chắc chắn muốn xóa "${item.title}"?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: () => setChecklist((prev) => prev.filter((t) => t.id !== item.id)),
      },
    ]);
  };

  const confirmResetAll = () => {
    Alert.alert('Reset checklist?', 'Bỏ đánh dấu tất cả các mục hiện tại?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Reset',
        onPress: () => setChecklist((prev) => prev.map((t) => ({ ...t, done: false }))),
      },
    ]);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 30 }}
      keyboardShouldPersistTaps="handled"
    >
      {/* MINI DASHBOARD */}
      <View style={[styles.dashBanner, { backgroundColor: theme.card }]}>
        <Text style={[styles.greetingText, { color: theme.text }]}>
          {getGreeting(now.getHours())} 👋
        </Text>
        <Text style={[styles.dateSubText, { color: theme.subtext }]}>
          {now.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}
        </Text>

        <View style={styles.kpiRow}>
          <TouchableOpacity
            style={[styles.kpiBox, { backgroundColor: theme.inputBg }]}
            onPress={() => onNavigateTab('schedule')}
          >
            <Text style={[styles.kpiValue, { color: accent }]}>{todaySubjects.length}</Text>
            <Text style={[styles.kpiLabel, { color: theme.subtext }]}>Tiết hôm nay</Text>
          </TouchableOpacity>

          <View style={[styles.kpiBox, { backgroundColor: theme.inputBg, marginHorizontal: 8 }]}>
            <Text style={[styles.kpiValue, { color: '#34C759' }]}>
              {doneCount}/{checklist.length}
            </Text>
            <Text style={[styles.kpiLabel, { color: theme.subtext }]}>Checklist</Text>
          </View>

          <TouchableOpacity
            style={[styles.kpiBox, { backgroundColor: theme.inputBg }]}
            onPress={() => onNavigateTab('expenses')}
          >
            <Text
              style={[
                styles.kpiValue,
                { fontSize: 14, color: monthBalance >= 0 ? theme.text : '#FF3B30' },
              ]}
              numberOfLines={1}
            >
              {formatVND(monthBalance)}
            </Text>
            <Text style={[styles.kpiLabel, { color: theme.subtext }]}>Số dư tháng</Text>
          </TouchableOpacity>
        </View>

        {nextClassInfo ? (
          <View style={[styles.nextClassBox, { backgroundColor: accentSoft }]}>
            <Ionicons name="time-outline" size={18} color={accent} />
            <Text style={[styles.nextClassText, { color: accent }]} numberOfLines={1}>
              Tiết tiếp theo: {nextClassInfo.subject.name} ({nextClassInfo.subject.time}) ·{' '}
              {nextClassInfo.countdown}
            </Text>
          </View>
        ) : (
          todaySubjects.length > 0 && (
            <View style={[styles.nextClassBox, { backgroundColor: theme.inputBg }]}>
              <Ionicons name="checkmark-done-outline" size={18} color="#34C759" />
              <Text style={[styles.nextClassText, { color: theme.subtext }]}>
                Đã xong hết các tiết học hôm nay
              </Text>
            </View>
          )
        )}

        {urgentDeadlines.length > 0 && (
          <TouchableOpacity
            style={[styles.nextClassBox, { backgroundColor: theme.isDark ? theme.inputBg : '#FFF0E5' }]}
            onPress={() => onNavigateTab('deadlines')}
          >
            <Ionicons name="alert-circle-outline" size={18} color="#FF9500" />
            <Text style={[styles.nextClassText, { color: '#FF9500' }]} numberOfLines={1}>
              Có {urgentDeadlines.length} deadline / kỳ thi sắp tới trong 3 ngày!
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* MÔN HỌC HÔM NAY */}
      <View style={styles.sectionHeaderRow}>
        <Text style={[styles.sectionTitle, { color: theme.subtext, marginTop: 0 }]}>
          Môn học hôm nay
        </Text>
        <TouchableOpacity onPress={() => onNavigateTab('schedule')}>
          <Text style={[styles.linkText, { color: accent }]}>Sửa lịch</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.card, { backgroundColor: theme.card }]}>
        {todaySubjects.length === 0 ? (
          <Text style={[styles.emptyText, { color: theme.subtext }]}>
            Hôm nay không có tiết nào
          </Text>
        ) : (
          todaySubjects.map((s) => {
            const subColor = s.color || accent;
            return (
              <View key={s.id} style={[styles.rowItem, { borderBottomColor: theme.border }]}>
                <View style={[styles.colorBar, { backgroundColor: subColor }]} />
                <Text style={[styles.timeBadge, { color: subColor, backgroundColor: theme.inputBg }]}>
                  {s.time}
                </Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.itemTitle, { color: theme.text }]}>{s.name}</Text>
                  {!!s.room && (
                    <Text style={[styles.itemSub, { color: theme.subtext }]}>Phòng {s.room}</Text>
                  )}
                </View>
              </View>
            );
          })
        )}
      </View>

      {/* CHECKLIST */}
      <View style={styles.sectionHeaderRow}>
        <Text style={[styles.sectionTitle, { color: theme.subtext, marginTop: 0 }]}>
          Checklist (tự reset mỗi ngày)
        </Text>
        {checklist.length > 0 && (
          <TouchableOpacity onPress={confirmResetAll}>
            <Text style={[styles.linkText, { color: accent }]}>Reset tất cả</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={[styles.card, { backgroundColor: theme.card }]}>
        <View style={styles.inputRow}>
          <TextInput
            style={[
              styles.input,
              { flex: 1, marginBottom: 0, backgroundColor: theme.inputBg, color: theme.text },
            ]}
            placeholder="Thêm việc hoặc đồ cần mang..."
            placeholderTextColor={theme.subtext}
            value={newTask}
            onChangeText={setNewTask}
            onSubmitEditing={addTask}
          />
          <TouchableOpacity style={[styles.addBtn, { backgroundColor: accent }]} onPress={addTask}>
            <Ionicons name="add" size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        <View style={styles.modeRow}>
          <TouchableOpacity
            style={[styles.modeChip, { backgroundColor: isDailyTask ? accentSoft : theme.inputBg }]}
            onPress={() => setIsDailyTask(true)}
          >
            <Text style={{ fontSize: 12, fontWeight: '600', color: isDailyTask ? accent : theme.subtext }}>
              Lặp hàng ngày
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeChip, { backgroundColor: !isDailyTask ? accentSoft : theme.inputBg }]}
            onPress={() => setIsDailyTask(false)}
          >
            <Text style={{ fontSize: 12, fontWeight: '600', color: !isDailyTask ? accent : theme.subtext }}>
              Làm 1 lần
            </Text>
          </TouchableOpacity>
        </View>

        {checklist.length === 0 ? (
          <Text style={[styles.emptyText, { marginTop: 12, color: theme.subtext }]}>
            Chưa có mục nào
          </Text>
        ) : (
          checklist.map((item) => (
            <View key={item.id} style={[styles.rowItem, { borderBottomColor: theme.border }]}>
              <TouchableOpacity
                style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}
                onPress={() => toggleTask(item.id)}
              >
                <Ionicons
                  name={item.done ? 'checkmark-circle' : 'ellipse-outline'}
                  size={24}
                  color={item.done ? '#34C759' : theme.subtext}
                />
                <View style={{ marginLeft: 10, flex: 1 }}>
                  <Text
                    style={[
                      styles.itemTitle,
                      { color: item.done ? theme.subtext : theme.text },
                      item.done && styles.doneText,
                    ]}
                  >
                    {item.title}
                  </Text>
                  <Text style={{ fontSize: 11, color: theme.subtext }}>
                    {item.daily === false ? 'Làm 1 lần' : 'Lặp hàng ngày'}
                  </Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => confirmDeleteTask(item)}>
                <Ionicons name="trash-outline" size={18} color="#FF3B30" />
              </TouchableOpacity>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  dashBanner: { borderRadius: 16, padding: 14, marginTop: 4, marginBottom: 14 },
  greetingText: { fontSize: 18, fontWeight: '700' },
  dateSubText: { fontSize: 13, marginTop: 2, marginBottom: 12 },
  kpiRow: { flexDirection: 'row', justifyContent: 'space-between' },
  kpiBox: {
    flex: 1, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 8, alignItems: 'center',
  },
  kpiValue: { fontSize: 17, fontWeight: '700' },
  kpiLabel: { fontSize: 11, marginTop: 3 },
  nextClassBox: {
    flexDirection: 'row', alignItems: 'center', borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 8, marginTop: 10, gap: 6,
  },
  nextClassText: { fontSize: 13, fontWeight: '600', flex: 1 },
  sectionHeaderRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, marginBottom: 8,
  },
  sectionTitle: { fontSize: 15, fontWeight: '600', marginTop: 12, marginBottom: 8 },
  linkText: { fontSize: 14, fontWeight: '500' },
  card: { borderRadius: 14, padding: 14, marginBottom: 12 },
  emptyText: { textAlign: 'center', paddingVertical: 8 },
  rowItem: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  colorBar: { width: 4, height: 28, borderRadius: 2, marginRight: 8 },
  timeBadge: {
    fontSize: 14, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 4,
    borderRadius: 8, marginRight: 10,
  },
  itemTitle: { fontSize: 16, fontWeight: '500' },
  itemSub: { fontSize: 13, marginTop: 2 },
  doneText: { textDecorationLine: 'line-through' },
  inputRow: { flexDirection: 'row', alignItems: 'center' },
  input: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 },
  addBtn: {
    width: 42, height: 42, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginLeft: 8,
  },
  modeRow: { flexDirection: 'row', gap: 8, marginTop: 10, marginBottom: 4 },
  modeChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
});
