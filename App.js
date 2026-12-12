import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, KeyboardAvoidingView, Platform,
  Modal, StatusBar, AppState, Switch, TextInput, Share, Alert, ScrollView,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

import {
  STORAGE_KEYS, WEEKDAYS, BG_THEMES, ACCENT_COLORS, getLocalDateKey, formatTimeHHMM,
} from './src/constants';
import { usePersistentState } from './src/hooks/usePersistentState';
import { syncClassNotifications } from './src/utils/notifications';
import { pushCloudBackup, pullCloudBackup } from './src/utils/cloudSync';
import TodayScreen from './src/screens/TodayScreen';
import ScheduleScreen from './src/screens/ScheduleScreen';
import DeadlinesScreen from './src/screens/DeadlinesScreen';
import ExpensesScreen from './src/screens/ExpensesScreen';

function MainApp() {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState('today');
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [restoreText, setRestoreText] = useState('');

  const [subjects, setSubjects, isSubjectsLoaded] = usePersistentState(STORAGE_KEYS.SUBJECTS, []);
  const [checklist, setChecklist, isChecklistLoaded] = usePersistentState(STORAGE_KEYS.CHECKLIST, []);
  const [expenses, setExpenses, isExpensesLoaded] = usePersistentState(STORAGE_KEYS.EXPENSES, []);
  const [deadlines, setDeadlines, isDeadlinesLoaded] = usePersistentState(STORAGE_KEYS.DEADLINES, []);
  const [budget, setBudget, isBudgetLoaded] = usePersistentState(STORAGE_KEYS.BUDGET, 3000000);
  const [notifPref, setNotifPref, isNotifLoaded] = usePersistentState(STORAGE_KEYS.NOTIF_PREF, {
    enabled: false,
    minutesBefore: 30,
  });
  const [themePref, setThemePref, isThemeLoaded] = usePersistentState(STORAGE_KEYS.THEME, {
    bgThemeId: 'light',
    accentId: 'blue',
  });
  const [syncKey, setSyncKey, isSyncKeyLoaded] = usePersistentState(STORAGE_KEYS.SYNC_KEY, '');

  const [syncKeyInput, setSyncKeyInput] = useState('');
  const [syncStatus, setSyncStatus] = useState('');
  const syncTimerRef = useRef(null);

  const allLoaded =
    isSubjectsLoaded &&
    isChecklistLoaded &&
    isExpensesLoaded &&
    isDeadlinesLoaded &&
    isBudgetLoaded &&
    isThemeLoaded &&
    isSyncKeyLoaded;

  useEffect(() => {
    if (isSyncKeyLoaded) setSyncKeyInput(syncKey);
  }, [isSyncKeyLoaded, syncKey]);

  // Tự động reset checklist hàng ngày khi sang ngày mới
  useEffect(() => {
    if (!isChecklistLoaded) return;

    const checkAndResetDaily = async () => {
      try {
        const todayKey = getLocalDateKey();
        const lastReset = await AsyncStorage.getItem(STORAGE_KEYS.CHECKLIST_LAST_RESET);
        if (lastReset !== todayKey) {
          if (lastReset !== null) {
            setChecklist((prev) =>
              prev.map((item) => (item.daily === false ? item : { ...item, done: false }))
            );
          }
          await AsyncStorage.setItem(STORAGE_KEYS.CHECKLIST_LAST_RESET, todayKey);
        }
      } catch (e) {
        console.warn('Lỗi kiểm tra reset checklist:', e);
      }
    };

    checkAndResetDaily();
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') checkAndResetDaily();
    });
    return () => sub.remove();
  }, [isChecklistLoaded, setChecklist]);

  // Đồng bộ thông báo lịch học
  useEffect(() => {
    if (!isSubjectsLoaded || !isNotifLoaded) return;
    syncClassNotifications(subjects, notifPref.enabled, notifPref.minutesBefore);
  }, [subjects, notifPref, isSubjectsLoaded, isNotifLoaded]);

  // Tự động đẩy dữ liệu lên Supabase (debounce 2 giây) mỗi khi dữ liệu thay đổi
  useEffect(() => {
    if (!allLoaded || !syncKey.trim()) return;

    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(async () => {
      try {
        const res = await pushCloudBackup(syncKey, {
          subjects,
          checklist,
          expenses,
          deadlines,
          budget,
          themePref,
        });
        if (res.ok) {
          setSyncStatus(`Đã tự động lưu Cloud lúc ${formatTimeHHMM(new Date())}`);
        } else {
          setSyncStatus('Chưa cấu hình URL/Key Supabase trong cloudSync.js');
        }
      } catch (e) {
        setSyncStatus('Không thể đồng bộ (kiểm tra mạng hoặc Supabase)');
      }
    }, 2000);

    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, [allLoaded, syncKey, subjects, checklist, expenses, deadlines, budget, themePref]);

  const handleSaveSyncKey = async () => {
    const clean = syncKeyInput.trim();
    if (!clean) return Alert.alert('Thiếu mã', 'Hãy nhập mã đồng bộ bí mật của bạn.');
    setSyncKey(clean);
    try {
      const res = await pushCloudBackup(clean, {
        subjects,
        checklist,
        expenses,
        deadlines,
        budget,
        themePref,
      });
      if (res.ok) {
        setSyncStatus(`Đã đồng bộ lúc ${formatTimeHHMM(new Date())}`);
        Alert.alert('Thành công', 'Đã bật tự động đồng bộ lên Supabase!');
      } else {
        Alert.alert('Chưa cấu hình', 'Hãy điền SUPABASE_URL và SUPABASE_ANON_KEY vào src/utils/cloudSync.js.');
      }
    } catch (e) {
      Alert.alert('Lỗi đồng bộ', e.message);
    }
  };

  const handlePullFromCloud = async () => {
    const clean = syncKeyInput.trim();
    if (!clean) return Alert.alert('Thiếu mã', 'Hãy nhập mã đồng bộ để kéo dữ liệu.');
    try {
      const row = await pullCloudBackup(clean);
      if (!row || !row.data) {
        return Alert.alert('Không tìm thấy', 'Chưa có bản sao lưu nào với mã này trên Cloud.');
      }
      Alert.alert('Kéo dữ liệu từ Cloud?', 'Dữ liệu hiện tại trên máy sẽ được thay bằng bản trên Cloud.', [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Đồng ý',
          onPress: () => {
            const d = row.data;
            if (Array.isArray(d.subjects)) setSubjects(d.subjects);
            if (Array.isArray(d.checklist)) setChecklist(d.checklist);
            if (Array.isArray(d.expenses)) setExpenses(d.expenses);
            if (Array.isArray(d.deadlines)) setDeadlines(d.deadlines);
            if (typeof d.budget === 'number') setBudget(d.budget);
            if (d.themePref) setThemePref(d.themePref);
            setSyncKey(clean);
            setSyncStatus(`Đã khôi phục từ Cloud lúc ${formatTimeHHMM(new Date())}`);
            Alert.alert('Thành công', 'Đã tải toàn bộ dữ liệu về máy!');
          },
        },
      ]);
    } catch (e) {
      Alert.alert('Lỗi tải dữ liệu', e.message);
    }
  };

  const handleExportBackup = async () => {
    try {
      const payload = {
        version: 1,
        exportedAt: new Date().toISOString(),
        subjects,
        checklist,
        expenses,
        deadlines,
        budget,
        themePref,
      };
      await Share.share({
        title: 'DailyStudent Backup',
        message: JSON.stringify(payload),
      });
    } catch (e) {
      Alert.alert('Lỗi sao lưu', 'Không thể xuất dữ liệu lúc này.');
    }
  };

  const handleRestoreBackup = () => {
    try {
      const parsed = JSON.parse(restoreText.trim());
      if (!parsed || typeof parsed !== 'object') throw new Error('Invalid JSON');
      Alert.alert(
        'Khôi phục dữ liệu?',
        'Dữ liệu hiện tại sẽ được thay thế bằng bản sao lưu này.',
        [
          { text: 'Hủy', style: 'cancel' },
          {
            text: 'Khôi phục',
            onPress: () => {
              if (Array.isArray(parsed.subjects)) setSubjects(parsed.subjects);
              if (Array.isArray(parsed.checklist)) setChecklist(parsed.checklist);
              if (Array.isArray(parsed.expenses)) setExpenses(parsed.expenses);
              if (Array.isArray(parsed.deadlines)) setDeadlines(parsed.deadlines);
              if (typeof parsed.budget === 'number') setBudget(parsed.budget);
              if (parsed.themePref) setThemePref(parsed.themePref);
              setRestoreText('');
              Alert.alert('Thành công', 'Đã khôi phục dữ liệu!');
            },
          },
        ]
      );
    } catch (e) {
      Alert.alert('Sai định dạng', 'Chuỗi JSON sao lưu không hợp lệ.');
    }
  };

  const theme = BG_THEMES.find((t) => t.id === themePref.bgThemeId) || BG_THEMES[0];
  const accentObj = ACCENT_COLORS.find((a) => a.id === themePref.accentId) || ACCENT_COLORS[0];
  const accent = accentObj.color;
  const accentSoft = theme.isDark ? '#2C2C2E' : accentObj.soft;

  const todayLabel = WEEKDAYS.find((d) => d.id === new Date().getDay())?.full || '';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.bg }]} edges={['top', 'left', 'right']}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.topHeader}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            {activeTab === 'today' && `Hôm nay · ${todayLabel}`}
            {activeTab === 'schedule' && 'Thời khóa biểu'}
            {activeTab === 'deadlines' && 'Deadline & Thi'}
            {activeTab === 'expenses' && 'Thu & Chi'}
          </Text>
          <TouchableOpacity
            style={[styles.paletteBtn, { backgroundColor: theme.card }]}
            onPress={() => setShowSettingsModal(true)}
          >
            <Ionicons name="settings-outline" size={22} color={accent} />
          </TouchableOpacity>
        </View>

        <View style={{ flex: 1 }}>
          {activeTab === 'today' && (
            <TodayScreen
              subjects={subjects}
              checklist={checklist}
              setChecklist={setChecklist}
              expenses={expenses}
              deadlines={deadlines}
              onNavigateTab={setActiveTab}
              theme={theme}
              accent={accent}
              accentSoft={accentSoft}
            />
          )}
          {activeTab === 'schedule' && (
            <ScheduleScreen
              subjects={subjects}
              setSubjects={setSubjects}
              theme={theme}
              accent={accent}
            />
          )}
          {activeTab === 'deadlines' && (
            <DeadlinesScreen
              deadlines={deadlines}
              setDeadlines={setDeadlines}
              theme={theme}
              accent={accent}
              accentSoft={accentSoft}
            />
          )}
          {activeTab === 'expenses' && (
            <ExpensesScreen
              expenses={expenses}
              setExpenses={setExpenses}
              budget={budget}
              setBudget={setBudget}
              theme={theme}
              accent={accent}
            />
          )}
        </View>

        <View
          style={[
            styles.tabBar,
            {
              backgroundColor: theme.card,
              borderTopColor: theme.border,
              paddingBottom: Math.max(insets.bottom, 8),
            },
          ]}
        >
          <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('today')}>
            <Ionicons
              name={activeTab === 'today' ? 'checkbox' : 'checkbox-outline'}
              size={22}
              color={activeTab === 'today' ? accent : theme.subtext}
            />
            <Text style={[styles.tabLabel, { color: activeTab === 'today' ? accent : theme.subtext }]}>
              Hôm nay
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('schedule')}>
            <Ionicons
              name={activeTab === 'schedule' ? 'calendar' : 'calendar-outline'}
              size={22}
              color={activeTab === 'schedule' ? accent : theme.subtext}
            />
            <Text style={[styles.tabLabel, { color: activeTab === 'schedule' ? accent : theme.subtext }]}>
              Lịch học
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('deadlines')}>
            <Ionicons
              name={activeTab === 'deadlines' ? 'alarm' : 'alarm-outline'}
              size={22}
              color={activeTab === 'deadlines' ? accent : theme.subtext}
            />
            <Text style={[styles.tabLabel, { color: activeTab === 'deadlines' ? accent : theme.subtext }]}>
              Deadline
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('expenses')}>
            <Ionicons
              name={activeTab === 'expenses' ? 'wallet' : 'wallet-outline'}
              size={22}
              color={activeTab === 'expenses' ? accent : theme.subtext}
            />
            <Text style={[styles.tabLabel, { color: activeTab === 'expenses' ? accent : theme.subtext }]}>
              Thu & Chi
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* MODAL CÀI ĐẶT */}
      <Modal visible={showSettingsModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: theme.card, maxHeight: '88%' }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Cài đặt & Đồng bộ</Text>
              <TouchableOpacity onPress={() => setShowSettingsModal(false)}>
                <Ionicons name="close" size={24} color={theme.subtext} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={[styles.modalLabel, { color: theme.subtext }]}>
                Đồng bộ Cloud tự động (Supabase)
              </Text>
              <TextInput
                style={[styles.restoreInput, { minHeight: 42, backgroundColor: theme.inputBg, color: theme.text }]}
                placeholder="Nhập mã đồng bộ bí mật (vd: khiem-2026-xyz)"
                placeholderTextColor={theme.subtext}
                value={syncKeyInput}
                onChangeText={setSyncKeyInput}
                autoCapitalize="none"
              />
              <View style={styles.syncBtnRow}>
                <TouchableOpacity
                  style={[styles.syncBtn, { backgroundColor: accent, marginRight: 6 }]}
                  onPress={handleSaveSyncKey}
                >
                  <Text style={{ color: '#fff', fontWeight: '600', fontSize: 13 }}>Bật & Lưu Cloud</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.syncBtn, { backgroundColor: accentSoft, marginLeft: 6 }]}
                  onPress={handlePullFromCloud}
                >
                  <Text style={{ color: accent, fontWeight: '600', fontSize: 13 }}>Tải từ Cloud về</Text>
                </TouchableOpacity>
              </View>
              {!!syncStatus && (
                <Text style={{ fontSize: 12, color: theme.subtext, marginBottom: 10 }}>{syncStatus}</Text>
              )}

              <Text style={[styles.modalLabel, { color: theme.subtext, marginTop: 10 }]}>
                Nền tổng thể
              </Text>
              <View style={styles.themeGrid}>
                {BG_THEMES.map((t) => {
                  const isSelected = t.id === themePref.bgThemeId;
                  return (
                    <TouchableOpacity
                      key={t.id}
                      style={[
                        styles.themeOption,
                        {
                          backgroundColor: t.bg,
                          borderColor: isSelected ? accent : theme.border,
                          borderWidth: isSelected ? 2 : 1,
                        },
                      ]}
                      onPress={() => setThemePref((prev) => ({ ...prev, bgThemeId: t.id }))}
                    >
                      <Text style={{ color: t.text, fontWeight: '600', fontSize: 13 }}>{t.name}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={[styles.modalLabel, { color: theme.subtext, marginTop: 14 }]}>
                Màu nhấn chủ đạo
              </Text>
              <View style={styles.accentRow}>
                {ACCENT_COLORS.map((a) => {
                  const isSelected = a.id === themePref.accentId;
                  return (
                    <TouchableOpacity
                      key={a.id}
                      style={[
                        styles.accentCircle,
                        { backgroundColor: a.color },
                        isSelected && styles.accentCircleSelected,
                      ]}
                      onPress={() => setThemePref((prev) => ({ ...prev, accentId: a.id }))}
                    >
                      {isSelected && <Ionicons name="checkmark" size={18} color="#fff" />}
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={[styles.modalLabel, { color: theme.subtext, marginTop: 18 }]}>
                Thông báo nhắc lịch học
              </Text>
              <View style={[styles.notifRow, { backgroundColor: theme.inputBg }]}>
                <Text style={{ color: theme.text, fontSize: 14, fontWeight: '500' }}>
                  Nhắc trước giờ học
                </Text>
                <Switch
                  value={notifPref.enabled}
                  onValueChange={(val) => setNotifPref((prev) => ({ ...prev, enabled: val }))}
                  trackColor={{ true: accent }}
                />
              </View>
              {notifPref.enabled && (
                <View style={styles.minsRow}>
                  {[15, 30].map((mins) => {
                    const active = notifPref.minutesBefore === mins;
                    return (
                      <TouchableOpacity
                        key={mins}
                        style={[
                          styles.minsChip,
                          { backgroundColor: active ? accent : theme.inputBg },
                        ]}
                        onPress={() => setNotifPref((prev) => ({ ...prev, minutesBefore: mins }))}
                      >
                        <Text style={{ color: active ? '#fff' : theme.text, fontSize: 13, fontWeight: '600' }}>
                          Trước {mins} phút
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              <Text style={[styles.modalLabel, { color: theme.subtext, marginTop: 18 }]}>
                Sao lưu JSON thủ công
              </Text>
              <TouchableOpacity
                style={[styles.secondaryBtn, { backgroundColor: accentSoft }]}
                onPress={handleExportBackup}
              >
                <Ionicons name="share-outline" size={18} color={accent} />
                <Text style={{ color: accent, fontWeight: '600', marginLeft: 6 }}>
                  Xuất bản sao lưu (JSON)
                </Text>
              </TouchableOpacity>

              <TextInput
                style={[styles.restoreInput, { backgroundColor: theme.inputBg, color: theme.text }]}
                placeholder="Dán chuỗi JSON sao lưu vào đây..."
                placeholderTextColor={theme.subtext}
                value={restoreText}
                onChangeText={setRestoreText}
                multiline
              />
              {restoreText.trim().length > 0 && (
                <TouchableOpacity
                  style={[styles.primaryBtn, { backgroundColor: '#34C759', marginBottom: 8 }]}
                  onPress={handleRestoreBackup}
                >
                  <Text style={styles.primaryBtnText}>Khôi phục dữ liệu</Text>
                </TouchableOpacity>
              )}
            </ScrollView>

            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: accent, marginTop: 12 }]}
              onPress={() => setShowSettingsModal(false)}
            >
              <Text style={styles.primaryBtnText}>Xong</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <MainApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  topHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingTop: 10, paddingBottom: 6,
  },
  headerTitle: { fontSize: 25, fontWeight: '700' },
  paletteBtn: {
    width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center',
  },
  tabBar: {
    flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 8,
  },
  tabItem: { flex: 1, alignItems: 'center' },
  tabLabel: { fontSize: 11, marginTop: 2, fontWeight: '500' },
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 18,
  },
  modalCard: { borderRadius: 18, padding: 18 },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14,
  },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  modalLabel: { fontSize: 13, fontWeight: '600', marginBottom: 8 },
  syncBtnRow: { flexDirection: 'row', marginBottom: 8 },
  syncBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  themeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  themeOption: { width: '48%', paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  accentRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  accentCircle: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  accentCircleSelected: { borderWidth: 3, borderColor: '#FFFFFF' },
  notifRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8,
  },
  minsRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  minsChip: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  secondaryBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    borderRadius: 10, paddingVertical: 11, marginBottom: 10,
  },
  restoreInput: {
    borderRadius: 10, padding: 10, fontSize: 13, minHeight: 54, maxHeight: 90, marginBottom: 8,
  },
  primaryBtn: { borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
