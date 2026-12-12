import React, { useState, useMemo } from 'react';
import {
  StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, Alert, Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { WEEKDAYS, SUBJECT_COLORS, formatTimeHHMM } from '../constants';

export default function ScheduleScreen({ subjects, setSubjects, theme, accent }) {
  const [selectedDay, setSelectedDay] = useState(new Date().getDay());
  const [editingId, setEditingId] = useState(null);
  const [subName, setSubName] = useState('');
  const [subRoom, setSubRoom] = useState('');
  const [subColor, setSubColor] = useState(SUBJECT_COLORS[0]);
  const [subTimeDate, setSubTimeDate] = useState(() => {
    const d = new Date();
    d.setHours(7, 30, 0, 0);
    return d;
  });
  const [showTimePicker, setShowTimePicker] = useState(false);

  const daySubjects = useMemo(
    () =>
      subjects
        .filter((s) => s.weekday === selectedDay)
        .sort((a, b) => a.time.localeCompare(b.time)),
    [subjects, selectedDay]
  );

  const resetForm = () => {
    setEditingId(null);
    setSubName('');
    setSubRoom('');
    setSubColor(SUBJECT_COLORS[0]);
  };

  const startEditSubject = (subject) => {
    setEditingId(subject.id);
    setSubName(subject.name);
    setSubRoom(subject.room || '');
    setSubColor(subject.color || SUBJECT_COLORS[0]);
    const [h, m] = subject.time.split(':').map(Number);
    const d = new Date();
    d.setHours(h || 7, m || 30, 0, 0);
    setSubTimeDate(d);
  };

  const saveSubject = () => {
    const name = subName.trim();
    if (!name) return Alert.alert('Thiếu thông tin', 'Hãy nhập tên môn học.');
    const time = formatTimeHHMM(subTimeDate);

    if (editingId) {
      setSubjects((prev) =>
        prev.map((s) =>
          s.id === editingId
            ? { ...s, name, time, room: subRoom.trim(), color: subColor, weekday: selectedDay }
            : s
        )
      );
    } else {
      setSubjects((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          name,
          time,
          room: subRoom.trim(),
          color: subColor,
          weekday: selectedDay,
        },
      ]);
    }
    resetForm();
  };

  const confirmDeleteSubject = (subject) => {
    Alert.alert('Xóa môn học?', `Bạn chắc chắn muốn xóa môn "${subject.name}"?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: () => {
          if (editingId === subject.id) resetForm();
          setSubjects((prev) => prev.filter((s) => s.id !== subject.id));
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 30 }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.dayPicker}>
        {WEEKDAYS.map((day) => {
          const isSelected = selectedDay === day.id;
          return (
            <TouchableOpacity
              key={day.id}
              style={[styles.dayPill, { backgroundColor: isSelected ? accent : theme.pillBg }]}
              onPress={() => {
                setSelectedDay(day.id);
                if (editingId) resetForm();
              }}
            >
              <Text style={[styles.dayPillText, { color: isSelected ? '#fff' : theme.text }]}>
                {day.short}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={[styles.card, { backgroundColor: theme.card }]}>
        <View style={styles.formHeader}>
          <Text style={[styles.cardLabel, { color: theme.text }]}>
            {editingId ? 'Sửa môn học' : `Thêm môn cho ${WEEKDAYS.find((d) => d.id === selectedDay)?.full}`}
          </Text>
          {editingId && (
            <TouchableOpacity onPress={resetForm}>
              <Text style={{ color: '#FF3B30', fontSize: 13, fontWeight: '600' }}>Hủy sửa</Text>
            </TouchableOpacity>
          )}
        </View>

        <TextInput
          style={[styles.input, { backgroundColor: theme.inputBg, color: theme.text }]}
          placeholder="Tên môn học (vd: Giải tích)"
          placeholderTextColor={theme.subtext}
          value={subName}
          onChangeText={setSubName}
        />

        <View style={styles.inputRow}>
          <View style={[styles.timePickerBox, { backgroundColor: theme.inputBg }]}>
            <Text style={{ fontSize: 13, color: theme.subtext, marginRight: 6 }}>Giờ:</Text>
            {Platform.OS === 'ios' ? (
              <DateTimePicker
                value={subTimeDate}
                mode="time"
                is24Hour
                display="compact"
                onChange={(_, date) => {
                  if (date) setSubTimeDate(date);
                }}
              />
            ) : (
              <TouchableOpacity onPress={() => setShowTimePicker(true)}>
                <Text style={{ fontSize: 15, fontWeight: '600', color: theme.text }}>
                  {formatTimeHHMM(subTimeDate)}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <TextInput
            style={[
              styles.input,
              { flex: 1, marginBottom: 0, backgroundColor: theme.inputBg, color: theme.text },
            ]}
            placeholder="Phòng (vd: P.201)"
            placeholderTextColor={theme.subtext}
            value={subRoom}
            onChangeText={setSubRoom}
          />
        </View>

        {Platform.OS !== 'ios' && showTimePicker && (
          <DateTimePicker
            value={subTimeDate}
            mode="time"
            is24Hour
            onChange={(_, date) => {
              setShowTimePicker(false);
              if (date) setSubTimeDate(date);
            }}
          />
        )}

        <View style={styles.colorRow}>
          <Text style={{ fontSize: 13, color: theme.subtext, marginRight: 8 }}>Màu môn:</Text>
          {SUBJECT_COLORS.map((c) => {
            const active = subColor === c;
            return (
              <TouchableOpacity
                key={c}
                style={[styles.colorDot, { backgroundColor: c }, active && styles.colorDotActive]}
                onPress={() => setSubColor(c)}
              >
                {active && <Ionicons name="checkmark" size={14} color="#fff" />}
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: accent, marginTop: 12 }]}
          onPress={saveSubject}
        >
          <Text style={styles.primaryBtnText}>{editingId ? 'Cập nhật môn học' : 'Thêm môn học'}</Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.sectionTitle, { color: theme.subtext }]}>Danh sách môn</Text>
      <View style={[styles.card, { backgroundColor: theme.card }]}>
        {daySubjects.length === 0 ? (
          <Text style={[styles.emptyText, { color: theme.subtext }]}>
            Chưa có môn nào trong ngày này
          </Text>
        ) : (
          daySubjects.map((s) => {
            const c = s.color || accent;
            return (
              <View key={s.id} style={[styles.rowItem, { borderBottomColor: theme.border }]}>
                <View style={[styles.colorBar, { backgroundColor: c }]} />
                <Text style={[styles.timeBadge, { color: c, backgroundColor: theme.inputBg }]}>
                  {s.time}
                </Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.itemTitle, { color: theme.text }]}>{s.name}</Text>
                  {!!s.room && (
                    <Text style={[styles.itemSub, { color: theme.subtext }]}>Phòng {s.room}</Text>
                  )}
                </View>
                <TouchableOpacity onPress={() => startEditSubject(s)} style={{ marginRight: 12 }}>
                  <Ionicons name="create-outline" size={19} color={accent} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => confirmDeleteSubject(s)}>
                  <Ionicons name="trash-outline" size={19} color="#FF3B30" />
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
  dayPicker: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14, marginTop: 6 },
  dayPill: { flex: 1, alignItems: 'center', paddingVertical: 8, marginHorizontal: 2, borderRadius: 10 },
  dayPillText: { fontSize: 13, fontWeight: '600' },
  card: { borderRadius: 14, padding: 14, marginBottom: 12 },
  formHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  cardLabel: { fontSize: 14, fontWeight: '600' },
  input: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, marginBottom: 10 },
  inputRow: { flexDirection: 'row', alignItems: 'center' },
  timePickerBox: {
    flexDirection: 'row', alignItems: 'center', borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 6, marginRight: 8, minHeight: 42,
  },
  colorRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  colorDot: {
    width: 26, height: 26, borderRadius: 13, marginRight: 8,
    justifyContent: 'center', alignItems: 'center',
  },
  colorDotActive: { borderWidth: 2, borderColor: '#FFFFFF' },
  primaryBtn: { borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  sectionTitle: { fontSize: 15, fontWeight: '600', marginTop: 12, marginBottom: 8 },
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
});
