import React, { useState, useMemo } from 'react';
import {
  StyleSheet, Text, View, TextInput, TouchableOpacity, FlatList, Alert, Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import {
  EXPENSE_CATEGORIES, INCOME_CATEGORIES, QUICK_AMOUNTS,
  formatVND, formatAmountInput, parseAmountInput,
} from '../constants';

export default function ExpensesScreen({
  expenses,
  setExpenses,
  budget,
  setBudget,
  theme,
  accent,
}) {
  const [selectedMonth, setSelectedMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );
  const [editingId, setEditingId] = useState(null);
  const [expType, setExpType] = useState('expense');
  const [expTitle, setExpTitle] = useState('');
  const [expAmountText, setExpAmountText] = useState('');
  const [expCategory, setExpCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [expDate, setExpDate] = useState(() => new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Tìm kiếm, lọc & chỉnh ngân sách
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCat, setFilterCat] = useState('Tất cả');
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState(() => formatAmountInput(String(budget)));

  const switchExpType = (type) => {
    setExpType(type);
    setExpCategory(type === 'expense' ? EXPENSE_CATEGORIES[0] : INCOME_CATEGORIES[0]);
  };

  const changeMonth = (delta) => {
    setSelectedMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  const resetForm = () => {
    setEditingId(null);
    setExpTitle('');
    setExpAmountText('');
    setExpDate(new Date());
  };

  const startEditTransaction = (item) => {
    setEditingId(item.id);
    const t = item.type === 'income' ? 'income' : 'expense';
    setExpType(t);
    setExpTitle(item.title);
    setExpAmountText(formatAmountInput(String(item.amount)));
    setExpCategory(item.category);
    setExpDate(new Date(item.date));
  };

  const handleQuickAmount = (val) => {
    const current = parseAmountInput(expAmountText);
    setExpAmountText(formatAmountInput(String(current + val)));
  };

  const saveTransaction = () => {
    const title = expTitle.trim();
    const amount = parseAmountInput(expAmountText);
    if (!title || !amount) {
      return Alert.alert('Thiếu thông tin', 'Hãy nhập nội dung và số tiền hợp lệ.');
    }

    if (editingId) {
      setExpenses((prev) =>
        prev.map((e) =>
          e.id === editingId
            ? { ...e, type: expType, title, amount, category: expCategory, date: expDate.toISOString() }
            : e
        )
      );
    } else {
      setExpenses((prev) => [
        {
          id: Date.now().toString(),
          type: expType,
          title,
          amount,
          category: expCategory,
          date: expDate.toISOString(),
        },
        ...prev,
      ]);
    }
    resetForm();
  };

  const saveBudget = () => {
    const val = parseAmountInput(budgetInput);
    if (val > 0) setBudget(val);
    setIsEditingBudget(false);
  };

  const confirmDeleteTransaction = (item) => {
    Alert.alert(
      'Xóa giao dịch?',
      `Bạn chắc chắn muốn xóa "${item.title}" (${formatVND(item.amount)})?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: () => {
            if (editingId === item.id) resetForm();
            setExpenses((prev) => prev.filter((e) => e.id !== item.id));
          },
        },
      ]
    );
  };

  const {
    monthTransactions,
    filteredTransactions,
    monthIncome,
    monthExpense,
    monthBalance,
    expenseByCategory,
    incomeByCategory,
    budgetPercent,
  } = useMemo(() => {
    const inMonth = expenses
      .filter((e) => {
        const d = new Date(e.date);
        return (
          d.getMonth() === selectedMonth.getMonth() &&
          d.getFullYear() === selectedMonth.getFullYear()
        );
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date));

    const inc = inMonth
      .filter((e) => e.type === 'income')
      .reduce((sum, e) => sum + e.amount, 0);

    const exp = inMonth
      .filter((e) => (e.type || 'expense') === 'expense')
      .reduce((sum, e) => sum + e.amount, 0);

    const q = searchQuery.trim().toLowerCase();
    const visible = inMonth.filter((e) => {
      const matchSearch = !q || e.title.toLowerCase().includes(q);
      const matchCat = filterCat === 'Tất cả' || e.category === filterCat;
      return matchSearch && matchCat;
    });

    const expCats = EXPENSE_CATEGORIES.map((cat) => {
      const total = inMonth
        .filter((e) => (e.type || 'expense') === 'expense' && e.category === cat)
        .reduce((sum, e) => sum + e.amount, 0);
      const percent = exp > 0 ? Math.round((total / exp) * 100) : 0;
      return { cat, total, percent };
    }).filter((item) => item.total > 0);

    const incCats = INCOME_CATEGORIES.map((cat) => {
      const total = inMonth
        .filter((e) => e.type === 'income' && e.category === cat)
        .reduce((sum, e) => sum + e.amount, 0);
      const percent = inc > 0 ? Math.round((total / inc) * 100) : 0;
      return { cat, total, percent };
    }).filter((item) => item.total > 0);

    const bPercent = budget > 0 ? Math.round((exp / budget) * 100) : 0;

    return {
      monthTransactions: inMonth,
      filteredTransactions: visible,
      monthIncome: inc,
      monthExpense: exp,
      monthBalance: inc - exp,
      expenseByCategory: expCats,
      incomeByCategory: incCats,
      budgetPercent: bPercent,
    };
  }, [expenses, selectedMonth, searchQuery, filterCat, budget]);

  const currentCategories = expType === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  const allFilterCats = ['Tất cả', ...Array.from(new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES]))];

  const budgetColor =
    budgetPercent >= 100 ? '#FF3B30' : budgetPercent >= 80 ? '#FF9500' : '#34C759';

  const renderHeader = () => (
    <View>
      <View style={[styles.monthBar, { backgroundColor: theme.card }]}>
        <TouchableOpacity style={styles.monthBtn} onPress={() => changeMonth(-1)}>
          <Ionicons name="chevron-back" size={20} color={accent} />
        </TouchableOpacity>
        <Text style={[styles.monthTitle, { color: theme.text }]}>
          Tháng {selectedMonth.getMonth() + 1}/{selectedMonth.getFullYear()}
        </Text>
        <TouchableOpacity style={styles.monthBtn} onPress={() => changeMonth(1)}>
          <Ionicons name="chevron-forward" size={20} color={accent} />
        </TouchableOpacity>
      </View>

      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, { marginRight: 6, backgroundColor: theme.card }]}>
          <Text style={[styles.itemSub, { color: theme.subtext }]}>Tiền thu</Text>
          <Text style={[styles.summaryAmount, { color: '#34C759' }]}>
            +{formatVND(monthIncome)}
          </Text>
        </View>
        <View style={[styles.summaryCard, { marginLeft: 6, backgroundColor: theme.card }]}>
          <Text style={[styles.itemSub, { color: theme.subtext }]}>Tiền chi</Text>
          <Text style={[styles.summaryAmount, { color: '#FF3B30' }]}>
            -{formatVND(monthExpense)}
          </Text>
        </View>
      </View>

      <View style={[styles.balanceCard, { backgroundColor: theme.card }]}>
        <Text style={[styles.itemSub, { color: theme.subtext }]}>Số dư tháng này</Text>
        <Text style={[styles.balanceAmount, { color: monthBalance >= 0 ? accent : '#FF3B30' }]}>
          {formatVND(monthBalance)}
        </Text>
      </View>

      {/* NGÂN SÁCH THÁNG */}
      <View style={[styles.card, { backgroundColor: theme.card }]}>
        <View style={styles.budgetHeader}>
          <Text style={[styles.cardLabel, { color: theme.text }]}>Ngân sách chi tháng</Text>
          <TouchableOpacity
            onPress={() => {
              setBudgetInput(formatAmountInput(String(budget)));
              setIsEditingBudget((v) => !v);
            }}
          >
            <Text style={{ color: accent, fontSize: 13, fontWeight: '600' }}>
              {isEditingBudget ? 'Đóng' : 'Đặt hạn mức'}
            </Text>
          </TouchableOpacity>
        </View>

        {isEditingBudget ? (
          <View style={styles.inputRow}>
            <TextInput
              style={[
                styles.input,
                { flex: 1, marginBottom: 0, marginRight: 8, backgroundColor: theme.inputBg, color: theme.text },
              ]}
              keyboardType="numeric"
              placeholder="Hạn mức (vd: 3.000.000)"
              placeholderTextColor={theme.subtext}
              value={budgetInput}
              onChangeText={(t) => setBudgetInput(formatAmountInput(t))}
            />
            <TouchableOpacity style={[styles.saveSmallBtn, { backgroundColor: accent }]} onPress={saveBudget}>
              <Text style={{ color: '#fff', fontWeight: '600' }}>Lưu</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View>
            <View style={styles.breakdownHeader}>
              <Text style={{ fontSize: 13, color: theme.subtext }}>
                Đã chi {formatVND(monthExpense)} / {formatVND(budget)}
              </Text>
              <Text style={{ fontSize: 13, fontWeight: '700', color: budgetColor }}>
                {budgetPercent}%
              </Text>
            </View>
            <View style={[styles.barTrack, { backgroundColor: theme.inputBg }]}>
              <View
                style={[
                  styles.barFill,
                  { width: `${Math.min(budgetPercent, 100)}%`, backgroundColor: budgetColor },
                ]}
              />
            </View>
            {budgetPercent >= 80 && (
              <Text style={{ fontSize: 12, color: budgetColor, fontWeight: '600', marginTop: 6 }}>
                {budgetPercent >= 100
                  ? 'Cảnh báo: Bạn đã vượt ngân sách tháng!'
                  : 'Lưu ý: Chi tiêu đã đạt trên 80% ngân sách tháng.'}
              </Text>
            )}
          </View>
        )}
      </View>

      {/* FORM THÊM / SỬA GIAO DỊCH */}
      <View style={[styles.card, { backgroundColor: theme.card }]}>
        {editingId && (
          <View style={styles.budgetHeader}>
            <Text style={[styles.cardLabel, { color: accent }]}>Đang sửa giao dịch</Text>
            <TouchableOpacity onPress={resetForm}>
              <Text style={{ color: '#FF3B30', fontSize: 13, fontWeight: '600' }}>Hủy sửa</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={[styles.typeSwitch, { backgroundColor: theme.inputBg }]}>
          <TouchableOpacity
            style={[styles.typeBtn, expType === 'expense' && styles.typeBtnExpenseActive]}
            onPress={() => switchExpType('expense')}
          >
            <Text style={[styles.typeText, { color: expType === 'expense' ? '#fff' : theme.text }]}>
              Tiền chi
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeBtn, expType === 'income' && styles.typeBtnIncomeActive]}
            onPress={() => switchExpType('income')}
          >
            <Text style={[styles.typeText, { color: expType === 'income' ? '#fff' : theme.text }]}>
              Tiền thu
            </Text>
          </TouchableOpacity>
        </View>

        <TextInput
          style={[styles.input, { backgroundColor: theme.inputBg, color: theme.text }]}
          placeholder={
            expType === 'expense' ? 'Nội dung chi (vd: Cơm trưa)' : 'Nguồn thu (vd: Lương part-time)'
          }
          placeholderTextColor={theme.subtext}
          value={expTitle}
          onChangeText={setExpTitle}
        />

        <View style={styles.inputRow}>
          <TextInput
            style={[
              styles.input,
              { flex: 1, marginRight: 8, marginBottom: 0, backgroundColor: theme.inputBg, color: theme.text },
            ]}
            placeholder="Số tiền (VND)"
            placeholderTextColor={theme.subtext}
            keyboardType="numeric"
            value={expAmountText}
            onChangeText={(t) => setExpAmountText(formatAmountInput(t))}
          />

          <View style={[styles.datePickerBox, { backgroundColor: theme.inputBg }]}>
            {Platform.OS === 'ios' ? (
              <DateTimePicker
                value={expDate}
                mode="date"
                display="compact"
                onChange={(_, date) => {
                  if (date) setExpDate(date);
                }}
              />
            ) : (
              <TouchableOpacity onPress={() => setShowDatePicker(true)}>
                <Text style={{ fontSize: 14, color: theme.text }}>
                  {expDate.toLocaleDateString('vi-VN')}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* GỢI Ý NHANH SỐ TIỀN */}
        <View style={styles.quickRow}>
          {QUICK_AMOUNTS.map((amt) => (
            <TouchableOpacity
              key={amt}
              style={[styles.quickChip, { backgroundColor: theme.inputBg }]}
              onPress={() => handleQuickAmount(amt)}
            >
              <Text style={{ fontSize: 12, fontWeight: '600', color: accent }}>
                +{amt / 1000}k
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {Platform.OS !== 'ios' && showDatePicker && (
          <DateTimePicker
            value={expDate}
            mode="date"
            onChange={(_, date) => {
              setShowDatePicker(false);
              if (date) setExpDate(date);
            }}
          />
        )}

        <View style={styles.catRow}>
          {currentCategories.map((cat) => {
            const isActive = expCategory === cat;
            const activeBg = expType === 'expense' ? accent : '#34C759';
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.catChip, { backgroundColor: isActive ? activeBg : theme.inputBg }]}
                onPress={() => setExpCategory(cat)}
              >
                <Text
                  style={[
                    styles.catText,
                    { color: isActive ? '#fff' : theme.text, fontWeight: isActive ? '600' : '400' },
                  ]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: expType === 'expense' ? accent : '#34C759' }]}
          onPress={saveTransaction}
        >
          <Text style={styles.primaryBtnText}>
            {editingId
              ? 'Cập nhật giao dịch'
              : expType === 'expense'
              ? 'Lưu khoản chi'
              : 'Lưu khoản thu'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* THỐNG KÊ DANH MỤC */}
      {(expenseByCategory.length > 0 || incomeByCategory.length > 0) && (
        <View>
          <Text style={[styles.sectionTitle, { color: theme.subtext }]}>Tổng theo danh mục</Text>
          <View style={[styles.card, { backgroundColor: theme.card }]}>
            {expenseByCategory.map((item) => (
              <View key={`exp-${item.cat}`} style={styles.breakdownItem}>
                <View style={styles.breakdownHeader}>
                  <Text style={[styles.itemTitle, { color: theme.text }]}>{item.cat}</Text>
                  <Text style={styles.breakdownValue}>
                    -{formatVND(item.total)} ({item.percent}%)
                  </Text>
                </View>
                <View style={[styles.barTrack, { backgroundColor: theme.inputBg }]}>
                  <View
                    style={[styles.barFill, { width: `${item.percent}%`, backgroundColor: '#FF9500' }]}
                  />
                </View>
              </View>
            ))}

            {incomeByCategory.map((item) => (
              <View key={`inc-${item.cat}`} style={styles.breakdownItem}>
                <View style={styles.breakdownHeader}>
                  <Text style={[styles.itemTitle, { color: theme.text }]}>{item.cat}</Text>
                  <Text style={[styles.breakdownValue, { color: '#34C759' }]}>
                    +{formatVND(item.total)} ({item.percent}%)
                  </Text>
                </View>
                <View style={[styles.barTrack, { backgroundColor: theme.inputBg }]}>
                  <View
                    style={[styles.barFill, { width: `${item.percent}%`, backgroundColor: '#34C759' }]}
                  />
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* TÌM KIẾM & LỌC GIAO DỊCH */}
      <Text style={[styles.sectionTitle, { color: theme.subtext }]}>
        Giao dịch tháng {selectedMonth.getMonth() + 1} ({filteredTransactions.length})
      </Text>

      {monthTransactions.length > 0 && (
        <View style={[styles.searchBox, { backgroundColor: theme.card }]}>
          <View style={[styles.searchInputWrap, { backgroundColor: theme.inputBg }]}>
            <Ionicons name="search-outline" size={18} color={theme.subtext} />
            <TextInput
              style={[styles.searchInput, { color: theme.text }]}
              placeholder="Tìm theo nội dung..."
              placeholderTextColor={theme.subtext}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color={theme.subtext} />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.filterRow}>
            {allFilterCats.map((cat) => {
              const active = filterCat === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.filterChip,
                    { backgroundColor: active ? accent : theme.inputBg },
                  ]}
                  onPress={() => setFilterCat(cat)}
                >
                  <Text style={{ fontSize: 12, color: active ? '#fff' : theme.text, fontWeight: active ? '600' : '400' }}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 30 }}
      keyboardShouldPersistTaps="handled"
      data={filteredTransactions}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={renderHeader}
      ListEmptyComponent={
        <View style={[styles.card, { backgroundColor: theme.card }]}>
          <Text style={[styles.emptyText, { color: theme.subtext }]}>
            {monthTransactions.length === 0
              ? 'Chưa có giao dịch nào trong tháng này'
              : 'Không tìm thấy giao dịch phù hợp'}
          </Text>
        </View>
      }
      renderItem={({ item, index }) => {
        const isIncome = item.type === 'income';
        const isFirst = index === 0;
        const isLast = index === filteredTransactions.length - 1;
        return (
          <View
            style={[
              styles.txRow,
              {
                backgroundColor: theme.card,
                borderBottomColor: theme.border,
                borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth,
                borderTopLeftRadius: isFirst ? 14 : 0,
                borderTopRightRadius: isFirst ? 14 : 0,
                borderBottomLeftRadius: isLast ? 14 : 0,
                borderBottomRightRadius: isLast ? 14 : 0,
              },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.itemTitle, { color: theme.text }]}>{item.title}</Text>
              <Text style={[styles.itemSub, { color: theme.subtext }]}>
                {item.category} · {new Date(item.date).toLocaleDateString('vi-VN')}
              </Text>
            </View>
            <Text style={[styles.expenseAmount, { color: isIncome ? '#34C759' : '#FF3B30' }]}>
              {isIncome ? '+' : '-'}
              {formatVND(item.amount)}
            </Text>
            <TouchableOpacity onPress={() => startEditTransaction(item)} style={{ marginLeft: 10 }}>
              <Ionicons name="create-outline" size={18} color={accent} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => confirmDeleteTransaction(item)} style={{ marginLeft: 8 }}>
              <Ionicons name="trash-outline" size={18} color={theme.subtext} />
            </TouchableOpacity>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  monthBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderRadius: 12, padding: 10, marginBottom: 12, marginTop: 4,
  },
  monthBtn: { padding: 6 },
  monthTitle: { fontSize: 16, fontWeight: '700' },
  summaryRow: { flexDirection: 'row', marginBottom: 10 },
  summaryCard: { flex: 1, borderRadius: 14, padding: 14 },
  summaryAmount: { fontSize: 17, fontWeight: '700', marginTop: 4 },
  balanceCard: {
    borderRadius: 14, padding: 14, marginBottom: 12,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  balanceAmount: { fontSize: 18, fontWeight: '700' },
  card: { borderRadius: 14, padding: 14, marginBottom: 12 },
  cardLabel: { fontSize: 14, fontWeight: '600' },
  budgetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  saveSmallBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10 },
  typeSwitch: { flexDirection: 'row', borderRadius: 10, padding: 4, marginBottom: 12 },
  typeBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  typeBtnExpenseActive: { backgroundColor: '#FF3B30' },
  typeBtnIncomeActive: { backgroundColor: '#34C759' },
  typeText: { fontSize: 14, fontWeight: '600' },
  input: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, marginBottom: 10 },
  inputRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  datePickerBox: {
    borderRadius: 10, paddingHorizontal: 8, paddingVertical: 6, minHeight: 42, justifyContent: 'center',
  },
  quickRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  quickChip: { flex: 1, paddingVertical: 6, borderRadius: 8, alignItems: 'center' },
  catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  catChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  catText: { fontSize: 13 },
  primaryBtn: { borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  sectionTitle: { fontSize: 15, fontWeight: '600', marginTop: 12, marginBottom: 8 },
  breakdownItem: { marginBottom: 12 },
  breakdownHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  breakdownValue: { fontSize: 14, fontWeight: '600', color: '#FF3B30' },
  barTrack: { height: 8, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4 },
  searchBox: { borderRadius: 14, padding: 12, marginBottom: 10 },
  searchInputWrap: {
    flexDirection: 'row', alignItems: 'center', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8,
  },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 14 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  filterChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  emptyText: { textAlign: 'center', paddingVertical: 8 },
  txRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12 },
  itemTitle: { fontSize: 16, fontWeight: '500' },
  itemSub: { fontSize: 13, marginTop: 2 },
  expenseAmount: { fontSize: 15, fontWeight: '700' },
});
