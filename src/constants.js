export const STORAGE_KEYS = {
  SUBJECTS: '@daily_subjects',
  CHECKLIST: '@daily_checklist',
  CHECKLIST_LAST_RESET: '@daily_checklist_last_reset',
  EXPENSES: '@daily_expenses',
  DEADLINES: '@daily_deadlines',
  BUDGET: '@daily_monthly_budget',
  NOTIF_PREF: '@daily_notif_pref',
  THEME: '@daily_theme',
  SYNC_KEY: '@daily_cloud_sync_key',
};

export const WEEKDAYS = [
  { id: 1, short: 'T2', full: 'Thứ 2' },
  { id: 2, short: 'T3', full: 'Thứ 3' },
  { id: 3, short: 'T4', full: 'Thứ 4' },
  { id: 4, short: 'T5', full: 'Thứ 5' },
  { id: 5, short: 'T6', full: 'Thứ 6' },
  { id: 6, short: 'T7', full: 'Thứ 7' },
  { id: 0, short: 'CN', full: 'Chủ nhật' },
];

export const EXPENSE_CATEGORIES = ['Ăn uống', 'Di chuyển', 'Học tập', 'Khác'];
export const INCOME_CATEGORIES = ['Lương / Thưởng', 'Gia đình gửi', 'Làm thêm', 'Khác'];
export const QUICK_AMOUNTS = [20000, 50000, 100000, 200000];

export const SUBJECT_COLORS = [
  '#007AFF',
  '#34C759',
  '#FF9500',
  '#AF52DE',
  '#FF2D55',
  '#5AC8FA',
];

export const BG_THEMES = [
  {
    id: 'light',
    name: 'Sáng iOS',
    isDark: false,
    bg: '#F2F2F7',
    card: '#FFFFFF',
    text: '#1C1C1E',
    subtext: '#8E8E93',
    inputBg: '#F2F2F7',
    border: '#E5E5EA',
    pillBg: '#E5E5EA',
  },
  {
    id: 'dark',
    name: 'Tối (Dark)',
    isDark: true,
    bg: '#000000',
    card: '#1C1C1E',
    text: '#F2F2F7',
    subtext: '#98989D',
    inputBg: '#2C2C2E',
    border: '#38383A',
    pillBg: '#2C2C2E',
  },
  {
    id: 'cream',
    name: 'Kem ấm',
    isDark: false,
    bg: '#FAF6F0',
    card: '#FFFFFF',
    text: '#2D241E',
    subtext: '#8C7A6B',
    inputBg: '#F3ECE2',
    border: '#E8DFD1',
    pillBg: '#EAE0D2',
  },
  {
    id: 'mint',
    name: 'Xanh dịu',
    isDark: false,
    bg: '#EEF7F4',
    card: '#FFFFFF',
    text: '#102A22',
    subtext: '#5C7D72',
    inputBg: '#E5F2ED',
    border: '#D3E8E0',
    pillBg: '#D8ECE5',
  },
];

export const ACCENT_COLORS = [
  { id: 'blue', name: 'Xanh dương', color: '#007AFF', soft: '#E5F1FF' },
  { id: 'green', name: 'Xanh lá', color: '#34C759', soft: '#E8F9ED' },
  { id: 'purple', name: 'Tím', color: '#8B5CF6', soft: '#F1EBFE' },
  { id: 'orange', name: 'Cam', color: '#F97316', soft: '#FFF0E5' },
  { id: 'pink', name: 'Hồng', color: '#EC4899', soft: '#FCE8F3' },
  { id: 'red', name: 'Đỏ', color: '#EF4444', soft: '#FEEAEA' },
];

export const formatVND = (amount) => {
  const num = Math.trunc(Number(amount) || 0);
  const sign = num < 0 ? '-' : '';
  return `${sign}${Math.abs(num).toLocaleString('vi-VN')} đ`;
};

export const formatAmountInput = (rawText) => {
  const digits = String(rawText || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  return parseInt(digits, 10).toLocaleString('vi-VN');
};

export const parseAmountInput = (formattedText) => {
  const digits = String(formattedText || '').replace(/[^0-9]/g, '');
  return digits ? parseInt(digits, 10) : 0;
};

export const getLocalDateKey = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const formatTimeHHMM = (date) => {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
};

export const getGreeting = (hour = new Date().getHours()) => {
  if (hour < 12) return 'Chào buổi sáng';
  if (hour < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
};

export const getDaysRemaining = (isoDate) => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(isoDate);
  const targetStart = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  return Math.round((targetStart - todayStart) / 86400000);
};
