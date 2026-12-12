import React, { useState, useMemo } from 'react';
import {
  StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, Alert, Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { getDaysRemaining } from '../constants';

export default function DeadlinesScreen({ deadlines, setDeadlines, theme, accent, accentSoft }) {
  const [title, setTitle] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [kind, setKind] = useState('assignment'); // 'assignment' | 'exam'
  const [dueDate, setDueDate] = useState(() => new Date(Date.now() + 86400000));
  const [showPicker, setShowPicker] = useState(false);

  const sortedDeadlines = useMemo(
    () =>
      [...deadlines].sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        return new Date(a.dueDate) - new Date(b.dueDate);
      }),
    [deadlines]
  );

  const addDeadline = () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) return Alert.alert('Thiếu thông tin', 'Hãy nhập tên bài tập hoặc kỳ thi.');
    setDeadlines((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        title: cleanTitle,
        subject: subjectName.trim(),
        kind,
        dueDate: dueDate.toISOString(),
        done: false,
      },
    ]);
    setTitle('');
    setSubjectName('');
  };

  const toggleDeadline = (id) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setDeadlines((prev) =>
      prev.map((d) => (d.id === id ? { ...d, done: !d.done } : d))
    );
  };

  const confirmDelete = (item) => {
    Alert.alert('Xóa mục này?', `Bạn chắc chắn muốn xóa "${item.title}"?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: () => setDeadlines((prev) => prev.filter((d) => d.id !== item.id)),
      },
    ]);
  };

  const renderBadge = (item) => {
    if (item.done) return { text: 'Đã xong', color: '#34C759', bg: theme.inputBg };
    const days = getDaysRemaining(item.dueDate);
    if (days < 0) return { text: `Quá hạn ${Math.abs(days)} ngày`, color: '#FF3B30', bg: '#FEEAEA' };
    if (days === 0) return { text: 'Hôm nay!', color: '#FF3B30', bg: '#FEEAEA' };
    if (days <= 2) return { text: `Còn ${days} ngày`, color: '#FF9500', bg: '#FFF0E5' };
    return { text: `Còn ${days} ngày`, color: accent, bg: accentSoft };
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 30 }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={[styles.card, { backgroundColor: theme.card }]}>
        <View style={[styles.typeSwitch, { backgroundColor: theme.inputBg }]}>
          <TouchableOpacity
            style={[styles.typeBtn, kind === 'assignment' && { backgroundColor: accent }]}
            onPress={() => setKind('assignment')}
          >
            <Text style={[styles.typeText, { color: kind === 'assignment' ? '#fff' : theme.text }]}>
              Bài tập / Deadline
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeBtn, kind === 'exam' && { backgroundColor: '#FF9500' }]}
            onPress={() => setKind('exam')}
          >
            <Text style={[styles.typeText, { color: kind === 'exam' ? '#fff' : theme.text }]}>
              Lịch thi
            </Text>
          </TouchableOpacity>
        </View>

        <TextInput
          style={[styles.input, { backgroundColor: theme.inputBg, color: theme.text }]}
          placeholder={kind === 'exam' ? 'Tên môn thi (vd: Thi cuối kỳ Giải tích)' : 'Tên bài tập / đồ án'}
          placeholderTextColor={theme.subtext}
          value={title}
          onChangeText={setTitle}
        />

        <View style={styles.inputRow}>
          <TextInput
            style={[
              styles.input,
              { flex: 1, marginRight: 8, marginBottom: 0, backgroundColor: theme.inputBg, color: theme.text },
            ]}
            placeholder="Môn học (tuỳ chọn)"
            placeholderTextColor={theme.subtext}
            value={subjectName}
            onChangeText={setSubjectName}
          />
          <View style={[styles.dateBox, { backgroundColor: theme.inputBg }]}>
            {Platform.OS === 'ios' ? (
              <DateTimePicker
                value={dueDate}
                mode="date"
                display="compact"
                onChange={(_, date) => {
                  if (date) setDueDate(date);
                }}
              />
            ) : (
              <TouchableOpacity onPress={() => setShowPicker(true)}>
                <Text style={{ fontSize: 14, color: theme.text }}>
                  {dueDate.toLocaleDateString('vi-VN')}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {Platform.OS !== 'ios' && showPicker && (
          <DateTimePicker
            value={dueDate}
            mode="date"
            onChange={(_, date) => {
              setShowPicker(false);
              if (date) setDueDate(date);
            }}
          />
        )}

        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: kind === 'exam' ? '#FF9500' : accent, marginTop: 12 }]}
          onPress={addDeadline}
        >
          <Text style={styles.primaryBtnText}>
            {kind === 'exam' ? 'Thêm lịch thi' : 'Thêm deadline'}
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.sectionTitle, { color: theme.subtext }]}>
        Danh sách ({sortedDeadlines.length})
      </Text>
      <View style={[styles.card, { backgroundColor: theme.card }]}>
        {sortedDeadlines.length === 0 ? (
          <Text style={[styles.emptyText, { color: theme.subtext }]}>
            Chưa có bài tập hay lịch thi nào
          </Text>
        ) : (
          sortedDeadlines.map((item) => {
            const badge = renderBadge(item);
            return (
              <View key={item.id} style={[styles.rowItem, { borderBottomColor: theme.border }]}>
                <TouchableOpacity
                  style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}
                  onPress={() => toggleDeadline(item.id)}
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
                      {item.kind === 'exam' ? '📝 ' : ''}
                      {item.title}
                    </Text>
                    <Text style={[styles.itemSub, { color: theme.subtext }]}>
                      {item.subject ? `${item.subject} · ` : ''}
                      {new Date(item.dueDate).toLocaleDateString('vi-VN')}
                    </Text>
                  </View>
                </TouchableOpacity>
                <View style={[styles.countdownBadge, { backgroundColor: theme.isDark ? theme.inputBg : badge.bg }]}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: badge.color }}>
                    {badge.text}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => confirmDelete(item)} style={{ marginLeft: 8 }}>
                  <Ionicons name="trash-outline" size={18} color="#FF3B30" />
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  card: { borderRadius: 14, padding: 14, marginBottom: 12 },
  typeSwitch: { flexDirection: 'row', borderRadius: 10, padding: 4, marginBottom: 12 },
  typeBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  typeText: { fontSize: 13, fontWeight: '600' },
  input: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, marginBottom: 10 },
  inputRow: { flexDirection: 'row', alignItems: 'center' },
  dateBox: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 6, minHeight: 42, justifyContent: 'center' },
  primaryBtn: { borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  sectionTitle: { fontSize: 15, fontWeight: '600', marginTop: 8, marginBottom: 8 },
  emptyText: { textAlign: 'center', paddingVertical: 8 },
  rowItem: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  itemTitle: { fontSize: 15, fontWeight: '500' },
  itemSub: { fontSize: 12, marginTop: 2 },
  doneText: { textDecorationLine: 'line-through' },
  countdownBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, marginLeft: 6 },
});
