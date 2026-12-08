import React, { useState, useRef } from 'react';
import { NavLink, useNavigate, useOutletContext } from 'react-router-dom';
import { api } from '../../services/api';
import MobileBottomNav from '../../components/layout/MobileBottomNav';
import { getMonthCalendarCells, WEEKDAY_SHORT } from '../tasks/dateUtils';

function getWeekNumber(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
}

function getDateOfISOWeek(week, year) {
  const simple = new Date(year, 0, 4);
  const dayOfWeek = simple.getDay() || 7;
  const monday = new Date(simple);
  monday.setDate(simple.getDate() - (dayOfWeek - 1) + (week - 1) * 7);
  return monday;
}

function getWeekDateRange(week, year) {
  const mon = getDateOfISOWeek(week, year);
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  const fmt = (d) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
  return `${fmt(mon)} - ${fmt(sun)}`;
}

function computeReportData(timeRange, selectedDate, selectedWeek) {
  // 1. Get stored user goals
  let storedGoals = [];
  try {
    const s = localStorage.getItem('lifehub_user_goals');
    if (s) {
      storedGoals = JSON.parse(s).filter(
        (g) =>
          g &&
          g.id &&
          !g.isMock &&
          !g.isSample &&
          !String(g.id).startsWith('goal_long_') &&
          !String(g.id).startsWith('goal_short_') &&
          !String(g.id).startsWith('mock_')
      );
    }
  } catch {}

  // 2. Get stored user tasks
  let storedTasks = [];
  try {
    const s = localStorage.getItem('lifehub_user_tasks');
    if (s) {
      storedTasks = JSON.parse(s).filter(
        (t) =>
          t &&
          t.id &&
          !t.isMock &&
          !t.isSample &&
          !String(t.id).startsWith('ov_') &&
          !String(t.id).startsWith('sch_') &&
          !String(t.id).startsWith('mock_')
      );
    }
  } catch {}

  // 3. Get stored user transactions
  let storedTransactions = [];
  try {
    const s = localStorage.getItem('lifehub_user_transactions');
    if (s) {
      storedTransactions = JSON.parse(s);
    }
  } catch {}

  const completedGoalsCount = storedGoals.filter((g) => {
    const cur = parseFloat(g.currentValue ?? g.current ?? 0) || 0;
    const tgt = parseFloat(g.targetValue ?? g.target ?? 1) || 1;
    return cur >= tgt;
  }).length;

  const totalTasks = storedTasks.length;
  const completedTasks = storedTasks.filter((t) => t.status === 'completed' || t.done).length;
  const taskPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const goalPct =
    storedGoals.length > 0 ? Math.round((completedGoalsCount / storedGoals.length) * 100) : 0;

  // Transactions calculations
  const totalInc = storedTransactions
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + (parseFloat(t.amount) || 0), 0);
  const totalExp = storedTransactions
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + (parseFloat(t.amount) || 0), 0);
  const savingsRate =
    totalInc > 0
      ? Math.max(0, Math.min(100, Math.round(((totalInc - totalExp) / totalInc) * 100)))
      : 0;

  const fmtVND = (v) => new Intl.NumberFormat('vi-VN').format(Math.abs(v || 0));

  // Score
  const activeMetrics = [];
  if (totalTasks > 0) activeMetrics.push(taskPct);
  if (storedGoals.length > 0) activeMetrics.push(goalPct);
  if (totalInc > 0 || totalExp > 0) activeMetrics.push(savingsRate);

  const balanceScore =
    activeMetrics.length > 0
      ? Math.round(activeMetrics.reduce((a, b) => a + b, 0) / activeMetrics.length)
      : 0;
  const balanceRank =
    balanceScore >= 85
      ? 'Xuất sắc'
      : balanceScore >= 70
      ? 'Rất tốt'
      : balanceScore >= 50
      ? 'Khá tốt'
      : balanceScore > 0
      ? 'Đang tiến bộ'
      : 'Chưa có dữ liệu';

  const defaultBars =
    timeRange === 'day'
      ? [
          { day: '06h', height: 10, highlight: 'dim' },
          { day: '09h', height: 10, highlight: 'dim' },
          { day: '12h', height: 10, highlight: 'dim' },
          { day: '15h', height: 10, highlight: 'dim' },
          { day: '18h', height: 10, highlight: 'dim' },
          { day: '21h', height: 10, highlight: 'dim' },
          { day: '23h', height: 10, highlight: 'dim' }
        ]
      : [
          { day: 'T2', height: 10, highlight: 'dim' },
          { day: 'T3', height: 10, highlight: 'dim' },
          { day: 'T4', height: 10, highlight: 'dim' },
          { day: 'T5', height: 10, highlight: 'dim' },
          { day: 'T6', height: 10, highlight: 'dim' },
          { day: 'T7', height: 10, highlight: 'dim' },
          { day: 'CN', height: 10, highlight: 'dim' }
        ];

  return {
    balanceScore,
    balanceRank,
    balanceDelta: balanceScore > 0 ? `+${balanceScore}%` : '0%',
    pillars: {
      work: taskPct,
      health: 0,
      finance: savingsRate,
      growth: goalPct
    },
    completedGoals: completedGoalsCount,
    onTimeRate: storedGoals.length > 0 ? `${goalPct}% hoàn thành` : 'Chưa có mục tiêu',
    habitStreak: 0,
    habitLabel: balanceScore > 0 ? 'Đang duy trì' : 'Chưa kích hoạt',
    trendTitle: timeRange === 'day' ? 'Hoạt Động Trong Ngày' : 'Hiệu Suất 7 Ngày Qua',
    trendAvg: balanceScore > 0 ? `TB ${balanceScore}%` : 'TB 0%',
    trendBars: defaultBars,
    totalHours: totalTasks > 0 ? `${completedTasks * 1.5} Giờ` : '0 Giờ',
    timeSegments: {
      work: totalTasks > 0 ? 60 : 0,
      health: 0,
      study: storedGoals.length > 0 ? 40 : 0,
      life: 0
    },
    financeBadge: totalInc > 0 ? `${savingsRate}% Tích lũy` : '0% Tích lũy',
    income: `+${fmtVND(totalInc)} đ`,
    expense: `-${fmtVND(totalExp)} đ`,
    savingsRate,
    savingsTarget: 40
  };
}

export default function ReportsPage() {
  const navigate = useNavigate();
  const outletCtx = useOutletContext();

  const today = new Date();
  const currentISOWeek = getWeekNumber(today);
  const [timeRange, setTimeRange] = useState('month'); // 'day' | 'week' | 'month' | 'year'
  const [selectedDate, setSelectedDate] = useState({
    year: today.getFullYear(),
    month: today.getMonth() + 1,
    day: today.getDate()
  });
  const [selectedWeek, setSelectedWeek] = useState(currentISOWeek);

  const [showDatePickerModal, setShowDatePickerModal] = useState(false);
  const [pickerTab, setPickerTab] = useState('month'); // 'day' | 'week' | 'month' | 'year'
  const [pickerYear, setPickerYear] = useState(today.getFullYear());
  const [pickerMonth, setPickerMonth] = useState(today.getMonth() + 1);
  const [tempSelectedDate, setTempSelectedDate] = useState({
    year: today.getFullYear(),
    month: today.getMonth() + 1,
    day: today.getDate()
  });
  const [tempSelectedWeek, setTempSelectedWeek] = useState(currentISOWeek);

  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg('');
    }, 2400);
  };

  const formatPeriodLabel = (dateObj, range, customWeek) => {
    if (range === 'day') {
      const isToday =
        dateObj.year === today.getFullYear() &&
        dateObj.month === today.getMonth() + 1 &&
        dateObj.day === today.getDate();
      return isToday
        ? `Hôm nay (${String(dateObj.day).padStart(2, '0')}/${String(dateObj.month).padStart(2, '0')})`
        : `${String(dateObj.day).padStart(2, '0')}/${String(dateObj.month).padStart(2, '0')}/${dateObj.year}`;
    }
    if (range === 'week') {
      const w = customWeek !== undefined ? customWeek : selectedWeek;
      return `Tuần ${w}/${dateObj.year}`;
    }
    if (range === 'month') {
      return `Tháng ${dateObj.month}/${dateObj.year}`;
    }
    return `Năm ${dateObj.year}`;
  };

  const currentData = computeReportData(timeRange, selectedDate, selectedWeek);
  const activePeriodLabel = formatPeriodLabel(selectedDate, timeRange, selectedWeek);

  const handleSelectTimeRange = (range) => {
    setTimeRange(range);
    setPickerTab(range);
    showToast(`Đã chuyển xem theo: ${range === 'day' ? 'Ngày' : range === 'week' ? 'Tuần' : range === 'month' ? 'Tháng' : 'Năm'}`);
  };

  const handleStepPeriod = (direction) => {
    if (timeRange === 'week') {
      const totalWeeks = getWeekNumber(new Date(selectedDate.year, 11, 28));
      let nextWeek = selectedWeek + direction;
      let nextYear = selectedDate.year;
      if (nextWeek < 1) {
        nextYear -= 1;
        nextWeek = getWeekNumber(new Date(nextYear, 11, 28));
      } else if (nextWeek > totalWeeks) {
        nextYear += 1;
        nextWeek = 1;
      }
      setSelectedWeek(nextWeek);
      const mon = getDateOfISOWeek(nextWeek, nextYear);
      const newDate = {
        year: nextYear,
        month: mon.getMonth() + 1,
        day: mon.getDate()
      };
      setSelectedDate(newDate);
      setPickerYear(nextYear);
      showToast(`Đang xem báo cáo kỳ: Tuần ${nextWeek}/${nextYear}`);
      return;
    }

    const d = new Date(selectedDate.year, selectedDate.month - 1, selectedDate.day);
    if (timeRange === 'day') {
      d.setDate(d.getDate() + direction);
    } else if (timeRange === 'month') {
      d.setMonth(d.getMonth() + direction);
    } else if (timeRange === 'year') {
      d.setFullYear(d.getFullYear() + direction);
    }
    const newDate = {
      year: d.getFullYear(),
      month: d.getMonth() + 1,
      day: d.getDate()
    };
    setSelectedDate(newDate);
    setPickerYear(newDate.year);
    setPickerMonth(newDate.month);
    showToast(`Đang xem báo cáo kỳ: ${formatPeriodLabel(newDate, timeRange, selectedWeek)}`);
  };

  const handleOpenPicker = () => {
    setPickerTab(timeRange);
    setPickerYear(selectedDate.year);
    setPickerMonth(selectedDate.month);
    setTempSelectedDate({ ...selectedDate });
    setTempSelectedWeek(selectedWeek);
    setShowDatePickerModal(true);
  };

  const handleApplyDateSelection = () => {
    setSelectedDate(tempSelectedDate);
    if (pickerTab === 'week') {
      setSelectedWeek(tempSelectedWeek);
    }
    setTimeRange(pickerTab);
    setShowDatePickerModal(false);
    showToast(`Đang xem báo cáo kỳ: ${formatPeriodLabel(tempSelectedDate, pickerTab, tempSelectedWeek)}`);
  };

  const handleExportReport = async () => {
    showToast(`Đang xuất báo cáo ${activePeriodLabel}...`);
    try {
      await api.downloadCsv(
        `/reports/export-csv?type=transactions`,
        `lifehub_report_${Date.now()}.csv`
      );
    } catch {
      // Fallback notification when offline/demo
    }
  };

  // Circumference for r=40 is 2 * PI * 40 ≈ 251.2
  const circumference = 251.2;
  const dashOffset = +(
    circumference -
    (currentData.balanceScore / 100) * circumference
  ).toFixed(1);

  return (
    <div className="velox-tasks bg-surface text-on-surface antialiased flex flex-col min-h-screen w-full selection:bg-primary-container selection:text-on-primary-container select-none">
      {/* Top Sticky Header (sticky top-0 để không bao giờ che nội dung bên dưới) */}
      <header className="sticky top-0 w-full z-40 pt-safe bg-surface/85 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.35)]">
        <div className="h-16 px-gutter-mobile flex items-center justify-between">
          <div className="flex items-center gap-space-sm">
            <button
              aria-label="Mở menu"
              className="md:hidden w-9 h-9 -ml-1 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface active:scale-95 transition-all"
              onClick={outletCtx?.openSidebar}
              type="button"
            >
              <span className="material-symbols-outlined text-[22px]">menu</span>
            </button>
            <span className="w-2.5 h-2.5 rounded-full bg-primary shadow-[0_0_12px_rgba(16,185,129,0.7)]"></span>
            <h1 className="font-headline-md text-headline-md text-on-surface tracking-tight font-semibold">
              Báo Cáo &amp; Thống Kê
            </h1>
          </div>
          <div className="flex items-center gap-space-xs">
            <button
              aria-label="Thông báo"
              className="w-11 h-11 flex items-center justify-center rounded-full text-on-surface-variant hover:text-on-surface transition-colors"
              onClick={() => navigate('/reminders')}
              type="button"
            >
              <span className="material-symbols-outlined text-[22px]">notifications</span>
            </button>
            <button
              aria-label="Hồ sơ người dùng"
              className="w-11 h-11 flex items-center justify-center"
              onClick={() => navigate('/profile')}
              type="button"
            >
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shadow-[0_0_10px_rgba(16,185,129,0.25)]">
                <span className="material-symbols-outlined text-on-primary text-[18px]">
                  person
                </span>
              </div>
            </button>
          </div>
        </div>
      </header>

      {/* Toast Feedback */}
      {toastMsg && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-surface-container-highest text-primary font-headline-sm text-body-sm shadow-xl border border-primary/30 flex items-center gap-1.5 whitespace-nowrap">
          <span className="material-symbols-outlined text-[16px]">check_circle</span>
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Main Content */}
      <main className="flex flex-col relative w-full pt-3 pb-28 bg-surface min-h-screen">
        <div className="flex flex-col w-full px-margin-mobile space-y-space-md pb-6 max-w-2xl mx-auto">
          {/* Header Controls: Time Filter & Export Action */}
          <div className="flex items-center justify-between gap-space-xs pt-space-xs flex-wrap sm:flex-nowrap">
            <div className="flex items-center p-1 bg-surface-container-low rounded-full">
              <button
                className={
                  timeRange === 'day'
                    ? 'px-3 py-1 bg-primary text-on-primary font-headline-sm text-body-sm rounded-full shadow-[0_0_12px_rgba(16,185,129,0.35)] transition-all'
                    : 'px-2.5 py-1 text-on-surface-variant font-headline-sm text-body-sm rounded-full transition-colors hover:text-on-surface'
                }
                onClick={() => handleSelectTimeRange('day')}
                type="button"
              >
                Ngày
              </button>
              <button
                className={
                  timeRange === 'week'
                    ? 'px-3 py-1 bg-primary text-on-primary font-headline-sm text-body-sm rounded-full shadow-[0_0_12px_rgba(16,185,129,0.35)] transition-all'
                    : 'px-2.5 py-1 text-on-surface-variant font-headline-sm text-body-sm rounded-full transition-colors hover:text-on-surface'
                }
                onClick={() => handleSelectTimeRange('week')}
                type="button"
              >
                Tuần
              </button>
              <button
                className={
                  timeRange === 'month'
                    ? 'px-3 py-1 bg-primary text-on-primary font-headline-sm text-body-sm rounded-full shadow-[0_0_12px_rgba(16,185,129,0.35)] transition-all'
                    : 'px-2.5 py-1 text-on-surface-variant font-headline-sm text-body-sm rounded-full transition-colors hover:text-on-surface'
                }
                onClick={() => handleSelectTimeRange('month')}
                type="button"
              >
                Tháng
              </button>
              <button
                className={
                  timeRange === 'year'
                    ? 'px-3 py-1 bg-primary text-on-primary font-headline-sm text-body-sm rounded-full shadow-[0_0_12px_rgba(16,185,129,0.35)] transition-all'
                    : 'px-2.5 py-1 text-on-surface-variant font-headline-sm text-body-sm rounded-full transition-colors hover:text-on-surface'
                }
                onClick={() => handleSelectTimeRange('year')}
                type="button"
              >
                Năm
              </button>
            </div>

            <div className="flex items-center gap-space-xs">
              <div className="flex items-center gap-0.5 bg-surface-container rounded-full p-0.5 border border-outline-variant/30">
                <button
                  aria-label="Kỳ trước"
                  className="w-7 h-7 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface active:scale-90 transition-transform"
                  onClick={() => handleStepPeriod(-1)}
                  type="button"
                >
                  <span className="material-symbols-outlined text-[15px]">chevron_left</span>
                </button>
                <button
                  className="flex items-center gap-1 px-2.5 py-1 text-on-surface hover:text-primary active:scale-95 transition-all"
                  onClick={handleOpenPicker}
                  type="button"
                  title="Nhấn để chọn ngày, tháng, năm chi tiết"
                >
                  <span className="material-symbols-outlined text-[15px] text-primary">calendar_month</span>
                  <span className="font-headline-sm text-body-sm font-semibold">{activePeriodLabel}</span>
                  <span className="material-symbols-outlined text-[16px] text-on-surface-variant">
                    expand_more
                  </span>
                </button>
                <button
                  aria-label="Kỳ sau"
                  className="w-7 h-7 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface active:scale-90 transition-transform"
                  onClick={() => handleStepPeriod(1)}
                  type="button"
                >
                  <span className="material-symbols-outlined text-[15px]">chevron_right</span>
                </button>
              </div>

              <button
                aria-label="Xuất CSV"
                className="w-8 h-8 flex items-center justify-center rounded-full bg-surface-container text-on-surface hover:text-primary transition-colors shrink-0"
                onClick={handleExportReport}
                type="button"
              >
                <span className="material-symbols-outlined text-[18px]">ios_share</span>
              </button>
            </div>
          </div>

          {/* 1. Life Balance Donut Score & Mini Pillars (Minimal text, visual focus) */}
          <div className="relative overflow-hidden bg-surface-container-low rounded-2xl p-space-md shadow-lg">
            <div className="absolute -right-12 -top-12 w-48 h-48 bg-primary/10 rounded-full blur-3xl pointer-events-none"></div>
            <div className="flex items-center justify-between mb-space-sm">
              <span className="font-headline-sm text-body-md text-on-surface flex items-center gap-1.5">
                <span
                  className="material-symbols-outlined text-primary text-[20px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  donut_large
                </span>
                Chỉ Số Cân Bằng
              </span>
              <div className="flex items-center gap-1 text-primary text-label-sm font-label-numeric bg-primary/10 px-2.5 py-0.5 rounded-full">
                <span className="material-symbols-outlined text-[14px]">trending_up</span>
                <span>{currentData.balanceDelta}</span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-space-md my-space-xs">
              {/* Radial Donut Gauge */}
              <div className="relative w-28 h-28 flex-shrink-0 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 100 100">
                  <circle
                    className="text-surface-variant"
                    cx="50"
                    cy="50"
                    fill="transparent"
                    r="40"
                    stroke="currentColor"
                    strokeWidth="7"
                  ></circle>
                  <circle
                    className="transition-all duration-1000 ease-out"
                    cx="50"
                    cy="50"
                    fill="transparent"
                    r="40"
                    stroke="url(#emeraldGradient)"
                    strokeDasharray="251.2"
                    strokeDashoffset={dashOffset}
                    strokeLinecap="round"
                    strokeWidth="7.5"
                  ></circle>
                  <defs>
                    <linearGradient id="emeraldGradient" x1="0%" x2="100%" y1="0%" y2="100%">
                      <stop offset="0%" stopColor="#4edea3"></stop>
                      <stop offset="100%" stopColor="#10b981"></stop>
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute flex flex-col items-center justify-center text-center">
                  <span className="font-display-lg-mobile text-display-lg-mobile text-on-surface leading-none font-semibold">
                    {currentData.balanceScore}
                  </span>
                  <span className="font-label-sm text-label-sm text-primary font-semibold mt-0.5 tracking-wide">
                    {currentData.balanceRank}
                  </span>
                </div>
              </div>

              {/* 4 Clean Pillar Bars with Icons */}
              <div className="flex-1 space-y-2">
                <div>
                  <div className="flex justify-between items-center mb-1 text-body-sm">
                    <span className="text-on-surface-variant flex items-center gap-1 font-headline-sm">
                      <span className="material-symbols-outlined text-[15px] text-primary">
                        work
                      </span>{' '}
                      Công việc
                    </span>
                    <span className="font-label-numeric text-primary font-semibold">
                      {currentData.pillars.work}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-surface-variant rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all duration-500"
                      style={{ width: `${currentData.pillars.work}%` }}
                    ></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1 text-body-sm">
                    <span className="text-on-surface-variant flex items-center gap-1 font-headline-sm">
                      <span className="material-symbols-outlined text-[15px] text-secondary">
                        favorite
                      </span>{' '}
                      Sức khỏe
                    </span>
                    <span className="font-label-numeric text-secondary font-semibold">
                      {currentData.pillars.health}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-surface-variant rounded-full overflow-hidden">
                    <div
                      className="h-full bg-secondary rounded-full transition-all duration-500"
                      style={{ width: `${currentData.pillars.health}%` }}
                    ></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1 text-body-sm">
                    <span className="text-on-surface-variant flex items-center gap-1 font-headline-sm">
                      <span className="material-symbols-outlined text-[15px] text-primary-fixed-dim">
                        savings
                      </span>{' '}
                      Tài chính
                    </span>
                    <span className="font-label-numeric text-primary-fixed-dim font-semibold">
                      {currentData.pillars.finance}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-surface-variant rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary-fixed-dim rounded-full transition-all duration-500"
                      style={{ width: `${currentData.pillars.finance}%` }}
                    ></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1 text-body-sm">
                    <span className="text-on-surface-variant flex items-center gap-1 font-headline-sm">
                      <span className="material-symbols-outlined text-[15px] text-outline">
                        psychology
                      </span>{' '}
                      Phát triển
                    </span>
                    <span className="font-label-numeric text-on-surface-variant font-semibold">
                      {currentData.pillars.growth}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-surface-variant rounded-full overflow-hidden">
                    <div
                      className="h-full bg-outline rounded-full transition-all duration-500"
                      style={{ width: `${currentData.pillars.growth}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Dual Quick Metric Cards (Tasks Completed & Habits Streak) */}
          <div className="grid grid-cols-2 gap-space-sm">
            {/* Tasks Completed Card */}
            <div
              className="bg-surface-container-low rounded-2xl p-space-md flex flex-col justify-between shadow-md cursor-pointer active:scale-[0.99] transition-transform"
              onClick={() => navigate('/goals')}
            >
              <div className="flex items-center justify-between">
                <span className="material-symbols-outlined text-primary text-[20px]">
                  check_circle
                </span>
                <span className="px-2 py-0.5 bg-primary/10 text-primary rounded-full font-label-numeric text-label-sm">
                  {currentData.onTimeRate}
                </span>
              </div>
              <div className="my-space-xs">
                <div className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface font-semibold">
                  {currentData.completedGoals}
                </div>
                <div className="font-body-sm text-body-sm text-on-surface-variant">
                  Mục tiêu xong
                </div>
              </div>
              {/* Mini bar sparks visual */}
              <div className="flex items-end gap-1.5 h-6 pt-1">
                <div className="flex-1 bg-surface-variant rounded-t-sm h-[35%]"></div>
                <div className="flex-1 bg-surface-variant rounded-t-sm h-[60%]"></div>
                <div className="flex-1 bg-secondary rounded-t-sm h-[80%]"></div>
                <div className="flex-1 bg-primary rounded-t-sm h-[100%] shadow-[0_0_8px_rgba(16,185,129,0.3)]"></div>
              </div>
            </div>

            {/* Habits Streak Card */}
            <div
              className="bg-surface-container-low rounded-2xl p-space-md flex flex-col justify-between shadow-md cursor-pointer active:scale-[0.99] transition-transform"
              onClick={() => navigate('/reminders')}
            >
              <div className="flex items-center justify-between">
                <span
                  className="material-symbols-outlined text-secondary text-[20px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  local_fire_department
                </span>
                <span className="px-2 py-0.5 bg-secondary-container text-on-secondary-container rounded-full font-headline-sm text-label-sm">
                  {currentData.habitLabel}
                </span>
              </div>
              <div className="my-space-xs">
                <div className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface flex items-baseline gap-1 font-semibold">
                  {currentData.habitStreak}{' '}
                  <span className="text-body-sm text-on-surface-variant font-normal">ngày</span>
                </div>
                <div className="font-body-sm text-body-sm text-on-surface-variant">
                  Chuỗi thói quen
                </div>
              </div>
              {/* Active visual dots */}
              <div className="flex items-center justify-between pt-2">
                <span className="w-2.5 h-2.5 rounded-full bg-primary shadow-[0_0_6px_rgba(16,185,129,0.5)]"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-primary"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-primary"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-primary"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-primary"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-primary/40"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-surface-variant"></span>
              </div>
            </div>
          </div>

          {/* 3. 7-Day Performance Trend Chart (Visual, No clutter) */}
          <div className="bg-surface-container-low rounded-2xl p-space-md shadow-md space-y-space-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-space-xs">
                <span className="material-symbols-outlined text-primary text-[20px]">
                  bar_chart
                </span>
                <span className="font-headline-sm text-body-md text-on-surface">
                  {currentData.trendTitle}
                </span>
              </div>
              <span className="font-label-numeric text-label-sm text-primary font-semibold">
                {currentData.trendAvg}
              </span>
            </div>

            {/* 7-day bars */}
            <div className="flex items-end justify-between h-20 pt-2 px-1 gap-2">
              {currentData.trendBars.map((bar) => {
                let barColorClass = 'bg-surface-variant';
                let labelColorClass = 'text-on-surface-variant';
                if (bar.highlight === 'dim') {
                  barColorClass = 'bg-primary/40';
                } else if (bar.highlight === 'secondary') {
                  barColorClass = 'bg-secondary';
                } else if (bar.highlight === 'primary-glow') {
                  barColorClass = 'bg-primary shadow-[0_0_8px_rgba(16,185,129,0.3)]';
                  labelColorClass = 'text-primary font-semibold';
                } else if (bar.highlight === 'primary') {
                  barColorClass = 'bg-primary';
                  labelColorClass = 'text-primary';
                }

                return (
                  <div
                    className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
                    key={bar.day}
                  >
                    <div
                      className={`w-full rounded-t-sm transition-all duration-500 ${barColorClass}`}
                      style={{ height: `${bar.height}%` }}
                    ></div>
                    <span className={`text-label-sm font-label-numeric ${labelColorClass}`}>
                      {bar.day}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4. Time Allocation & Financial Discipline (Ultra Visual) */}
          <div className="space-y-space-sm">
            {/* Time Allocation Card */}
            <div className="bg-surface-container-low rounded-2xl p-space-md shadow-md space-y-space-sm">
              <div className="flex items-center justify-between">
                <span className="font-headline-sm text-body-md text-on-surface flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-primary text-[20px]">
                    timelapse
                  </span>{' '}
                  Quỹ Thời Gian
                </span>
                <span className="font-label-numeric text-label-sm text-on-surface font-semibold">
                  {currentData.totalHours}
                </span>
              </div>
              {/* Visual Segment Bar */}
              <div className="w-full h-2.5 bg-surface-container rounded-full flex overflow-hidden p-0.5 gap-0.5">
                <div
                  className="h-full bg-primary rounded-l-full transition-all duration-500"
                  style={{ width: `${currentData.timeSegments.work}%` }}
                ></div>
                <div
                  className="h-full bg-secondary transition-all duration-500"
                  style={{ width: `${currentData.timeSegments.health}%` }}
                ></div>
                <div
                  className="h-full bg-tertiary-fixed-dim transition-all duration-500"
                  style={{ width: `${currentData.timeSegments.study}%` }}
                ></div>
                <div
                  className="h-full bg-surface-variant rounded-r-full transition-all duration-500"
                  style={{ width: `${currentData.timeSegments.life}%` }}
                ></div>
              </div>
              {/* Compact Legend */}
              <div className="grid grid-cols-4 gap-1 text-center pt-space-xs">
                <div className="flex flex-col items-center">
                  <span className="text-label-sm font-label-numeric text-primary font-semibold">
                    {currentData.timeSegments.work}%
                  </span>
                  <span className="text-[11px] text-on-surface-variant">Việc</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-label-sm font-label-numeric text-secondary font-semibold">
                    {currentData.timeSegments.health}%
                  </span>
                  <span className="text-[11px] text-on-surface-variant">Sức khỏe</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-label-sm font-label-numeric text-tertiary-fixed-dim font-semibold">
                    {currentData.timeSegments.study}%
                  </span>
                  <span className="text-[11px] text-on-surface-variant">Học tập</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-label-sm font-label-numeric text-on-surface-variant font-semibold">
                    {currentData.timeSegments.life}%
                  </span>
                  <span className="text-[11px] text-on-surface-variant">Đời sống</span>
                </div>
              </div>
            </div>

            {/* Financial Snapshot Card */}
            <div
              className="bg-surface-container-low rounded-2xl p-space-md shadow-md space-y-space-sm cursor-pointer active:scale-[0.99] transition-transform"
              onClick={() => navigate('/finance')}
            >
              <div className="flex items-center justify-between">
                <span className="font-headline-sm text-body-md text-on-surface flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-primary text-[20px]">
                    account_balance_wallet
                  </span>{' '}
                  Tài Chính Tóm Gọn
                </span>
                <span className="px-2 py-0.5 bg-primary/10 text-primary font-headline-sm text-label-sm rounded-full">
                  {currentData.financeBadge}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-space-sm">
                <div className="bg-surface-container p-space-sm rounded-xl">
                  <span className="text-body-sm text-on-surface-variant flex items-center gap-1">
                    <span className="material-symbols-outlined text-[15px] text-primary">
                      arrow_downward
                    </span>{' '}
                    Thu
                  </span>
                  <div className="font-headline-md text-[20px] text-on-surface font-label-numeric font-semibold tracking-tight mt-0.5">
                    {currentData.income}
                    <span className="text-label-sm text-on-surface-variant ml-0.5 font-normal">
                      đ
                    </span>
                  </div>
                </div>
                <div className="bg-surface-container p-space-sm rounded-xl">
                  <span className="text-body-sm text-on-surface-variant flex items-center gap-1">
                    <span className="material-symbols-outlined text-[15px] text-secondary">
                      arrow_upward
                    </span>{' '}
                    Chi
                  </span>
                  <div className="font-headline-md text-[20px] text-on-surface font-label-numeric font-semibold tracking-tight mt-0.5">
                    {currentData.expense}
                    <span className="text-label-sm text-on-surface-variant ml-0.5 font-normal">
                      đ
                    </span>
                  </div>
                </div>
              </div>

              {/* Compact Savings Bar */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-body-sm">
                  <span className="text-on-surface-variant text-[12px]">Tích lũy tài sản</span>
                  <span className="font-label-numeric text-label-numeric text-primary font-semibold">
                    {currentData.savingsRate}%{' '}
                    <span className="text-on-surface-variant font-normal text-label-sm">
                      (Mục tiêu {currentData.savingsTarget}%)
                    </span>
                  </span>
                </div>
                <div className="w-full h-1.5 bg-surface-container rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-primary to-secondary rounded-full transition-all duration-500"
                    style={{ width: `${currentData.savingsRate}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-space-xs"></div>
        </div>
      </main>

      {/* Date & Period Picker Modal */}
      {showDatePickerModal && (
        <div
          className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200"
          onClick={() => setShowDatePickerModal(false)}
        >
          <div
            className="w-full max-w-md bg-surface-container-low border border-surface-container-high/60 rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl flex flex-col gap-4 animate-in slide-in-from-bottom duration-200 max-h-[90vh] overflow-y-auto no-scrollbar"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-2 border-b border-outline-variant/20">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">calendar_month</span>
                </div>
                <div>
                  <h3 className="font-headline-sm text-body-md font-bold text-on-surface">
                    Chọn Thời Gian Thống Kê
                  </h3>
                  <p className="text-[11px] text-on-surface-variant font-body-sm">
                    Xem số liệu theo Ngày, Tuần, Tháng hoặc Năm
                  </p>
                </div>
              </div>
              <button
                className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface active:scale-95 transition-all"
                onClick={() => setShowDatePickerModal(false)}
                type="button"
                aria-label="Đóng"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            {/* Modal Mode Selector Tabs */}
            <div className="grid grid-cols-4 gap-1 p-1 bg-surface-container rounded-2xl">
              <button
                type="button"
                className={`py-1.5 rounded-xl font-headline-sm text-xs transition-all text-center ${
                  pickerTab === 'day'
                    ? 'bg-primary text-on-primary font-bold shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
                onClick={() => setPickerTab('day')}
              >
                Theo Ngày
              </button>
              <button
                type="button"
                className={`py-1.5 rounded-xl font-headline-sm text-xs transition-all text-center ${
                  pickerTab === 'week'
                    ? 'bg-primary text-on-primary font-bold shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
                onClick={() => setPickerTab('week')}
              >
                Theo Tuần
              </button>
              <button
                type="button"
                className={`py-1.5 rounded-xl font-headline-sm text-xs transition-all text-center ${
                  pickerTab === 'month'
                    ? 'bg-primary text-on-primary font-bold shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
                onClick={() => setPickerTab('month')}
              >
                Theo Tháng
              </button>
              <button
                type="button"
                className={`py-1.5 rounded-xl font-headline-sm text-xs transition-all text-center ${
                  pickerTab === 'year'
                    ? 'bg-primary text-on-primary font-bold shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
                onClick={() => setPickerTab('year')}
              >
                Theo Năm
              </button>
            </div>

            {/* TAB CONTENT: Theo Ngày (Date) */}
            {pickerTab === 'day' && (
              <div className="flex flex-col gap-3">
                {/* Quick presets & Native date input */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="px-3 py-1 rounded-full text-xs bg-surface-container hover:bg-surface-container-high text-on-surface transition-all active:scale-95"
                    onClick={() => {
                      const t = new Date();
                      setTempSelectedDate({ year: t.getFullYear(), month: t.getMonth() + 1, day: t.getDate() });
                      setPickerYear(t.getFullYear());
                      setPickerMonth(t.getMonth() + 1);
                    }}
                  >
                    Hôm nay
                  </button>
                  <button
                    type="button"
                    className="px-3 py-1 rounded-full text-xs bg-surface-container hover:bg-surface-container-high text-on-surface transition-all active:scale-95"
                    onClick={() => {
                      const y = new Date();
                      y.setDate(y.getDate() - 1);
                      setTempSelectedDate({ year: y.getFullYear(), month: y.getMonth() + 1, day: y.getDate() });
                      setPickerYear(y.getFullYear());
                      setPickerMonth(y.getMonth() + 1);
                    }}
                  >
                    Hôm qua
                  </button>
                  <div className="flex-1"></div>
                  <label className="text-xs text-primary flex items-center gap-1 cursor-pointer hover:underline">
                    <span className="material-symbols-outlined text-[14px]">edit_calendar</span>
                    <span>Chọn lịch số</span>
                    <input
                      type="date"
                      className="sr-only"
                      value={`${tempSelectedDate.year}-${String(tempSelectedDate.month).padStart(2, '0')}-${String(tempSelectedDate.day).padStart(2, '0')}`}
                      onChange={(e) => {
                        if (!e.target.value) return;
                        const [y, m, d] = e.target.value.split('-').map(Number);
                        setTempSelectedDate({ year: y, month: m, day: d });
                        setPickerYear(y);
                        setPickerMonth(m);
                      }}
                    />
                  </label>
                </div>

                {/* Month & Year Navigation for Calendar */}
                <div className="flex items-center justify-between px-1 py-1 bg-surface-container/60 rounded-xl">
                  <button
                    type="button"
                    className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface"
                    onClick={() => {
                      if (pickerMonth === 1) {
                        setPickerMonth(12);
                        setPickerYear((y) => y - 1);
                      } else {
                        setPickerMonth((m) => m - 1);
                      }
                    }}
                  >
                    <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                  </button>
                  <span className="font-headline-sm text-sm font-bold text-on-surface">
                    Tháng {pickerMonth}, {pickerYear}
                  </span>
                  <button
                    type="button"
                    className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface"
                    onClick={() => {
                      if (pickerMonth === 12) {
                        setPickerMonth(1);
                        setPickerYear((y) => y + 1);
                      } else {
                        setPickerMonth((m) => m + 1);
                      }
                    }}
                  >
                    <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                  </button>
                </div>

                {/* Day of week headers */}
                <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-on-surface-variant">
                  {WEEKDAY_SHORT.map((wd) => (
                    <div key={wd} className="py-1">{wd}</div>
                  ))}
                </div>

                {/* Calendar Cells */}
                <div className="grid grid-cols-7 gap-1">
                  {getMonthCalendarCells(pickerYear, pickerMonth).map((cell, idx) => {
                    const isSelected =
                      tempSelectedDate.year === cell.year &&
                      tempSelectedDate.month === cell.month &&
                      tempSelectedDate.day === cell.day;
                    return (
                      <button
                        key={`${cell.year}-${cell.month}-${cell.day}-${idx}`}
                        type="button"
                        onClick={() => {
                          setTempSelectedDate({ year: cell.year, month: cell.month, day: cell.day });
                          if (cell.month !== pickerMonth) {
                            setPickerMonth(cell.month);
                            setPickerYear(cell.year);
                          }
                        }}
                        className={`h-9 rounded-xl flex items-center justify-center text-xs font-label-numeric transition-all ${
                          isSelected
                            ? 'bg-primary text-on-primary font-bold shadow-[0_0_12px_rgba(78,222,163,0.4)] scale-105'
                            : cell.inCurrentMonth
                            ? 'text-on-surface hover:bg-surface-container-high'
                            : 'text-on-surface-variant/40 hover:bg-surface-container/50'
                        }`}
                      >
                        {cell.day}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB CONTENT: Theo Tuần (Week) */}
            {pickerTab === 'week' && (() => {
              const totalWeeks = getWeekNumber(new Date(pickerYear, 11, 28));
              const weeksList = Array.from({ length: totalWeeks }, (_, i) => totalWeeks - i);
              return (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between px-1 py-1 bg-surface-container/60 rounded-xl">
                    <button
                      type="button"
                      className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface active:scale-90 transition-transform"
                      onClick={() => {
                        const newY = pickerYear - 1;
                        setPickerYear(newY);
                        setTempSelectedDate((prev) => ({ ...prev, year: newY }));
                      }}
                    >
                      <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                    </button>
                    <span className="font-headline-sm text-sm font-bold text-on-surface">
                      Năm {pickerYear} ({totalWeeks} tuần)
                    </span>
                    <button
                      type="button"
                      className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface active:scale-90 transition-transform"
                      onClick={() => {
                        const newY = pickerYear + 1;
                        setPickerYear(newY);
                        setTempSelectedDate((prev) => ({ ...prev, year: newY }));
                      }}
                    >
                      <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto no-scrollbar py-1">
                    {weeksList.map((w) => {
                      const isSelected = tempSelectedWeek === w && tempSelectedDate.year === pickerYear;
                      const isCurrentWeek = pickerYear === today.getFullYear() && w === currentISOWeek;
                      const dateRangeStr = getWeekDateRange(w, pickerYear);
                      return (
                        <button
                          key={w}
                          type="button"
                          onClick={() => {
                            setTempSelectedWeek(w);
                            const mon = getDateOfISOWeek(w, pickerYear);
                            setTempSelectedDate({
                              year: pickerYear,
                              month: mon.getMonth() + 1,
                              day: mon.getDate()
                            });
                          }}
                          className={`p-2.5 rounded-xl text-left border transition-all active:scale-[0.98] ${
                            isSelected
                              ? 'bg-primary/20 border-primary text-primary font-bold shadow-sm ring-1 ring-primary'
                              : 'bg-surface-container border-outline-variant/20 text-on-surface hover:bg-surface-container-high'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold">Tuần {w}</span>
                            {isCurrentWeek && (
                              <span className="text-[10px] bg-primary/20 text-primary px-1.5 py-0.5 rounded-full font-medium">
                                Hiện tại
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-on-surface-variant mt-0.5 font-label-numeric">
                            {dateRangeStr}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* TAB CONTENT: Theo Tháng (Month) */}
            {pickerTab === 'month' && (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between px-1 py-1 bg-surface-container/60 rounded-xl">
                  <button
                    type="button"
                    className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface"
                    onClick={() => {
                      setPickerYear((y) => y - 1);
                      setTempSelectedDate((prev) => ({ ...prev, year: prev.year - 1 }));
                    }}
                  >
                    <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                  </button>
                  <span className="font-headline-sm text-sm font-bold text-on-surface">
                    Năm {pickerYear}
                  </span>
                  <button
                    type="button"
                    className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface"
                    onClick={() => {
                      setPickerYear((y) => y + 1);
                      setTempSelectedDate((prev) => ({ ...prev, year: prev.year + 1 }));
                    }}
                  >
                    <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => {
                    const isSelected =
                      tempSelectedDate.month === m && tempSelectedDate.year === pickerYear;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setTempSelectedDate((prev) => ({ ...prev, year: pickerYear, month: m, day: 1 }));
                        }}
                        className={`h-11 rounded-xl font-headline-sm text-xs transition-all ${
                          isSelected
                            ? 'bg-primary text-on-primary font-bold shadow-md'
                            : 'bg-surface-container hover:bg-surface-container-high text-on-surface'
                        }`}
                      >
                        Tháng {m}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB CONTENT: Theo Năm (Year) */}
            {pickerTab === 'year' && (
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-3 gap-2 py-1">
                  {[2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030].map((yr) => {
                    const isSelected = tempSelectedDate.year === yr;
                    return (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => {
                          setTempSelectedDate((prev) => ({ ...prev, year: yr }));
                          setPickerYear(yr);
                        }}
                        className={`h-12 rounded-xl font-headline-sm text-xs font-bold transition-all ${
                          isSelected
                            ? 'bg-primary text-on-primary shadow-md'
                            : 'bg-surface-container hover:bg-surface-container-high text-on-surface'
                        }`}
                      >
                        Năm {yr}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Footer buttons */}
            <div className="flex items-center gap-2 pt-2 border-t border-outline-variant/20">
              <button
                type="button"
                className="flex-1 py-2.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-headline-sm text-sm active:scale-95 transition-all text-center"
                onClick={() => setShowDatePickerModal(false)}
              >
                Đóng
              </button>
              <button
                type="button"
                className="flex-[2] py-2.5 rounded-xl bg-primary text-on-primary font-headline-sm text-sm font-bold active:scale-95 transition-all shadow-[0_4px_16px_rgba(78,222,163,0.3)] text-center flex items-center justify-center gap-1.5"
                onClick={handleApplyDateSelection}
              >
                <span className="material-symbols-outlined text-[18px]">check</span>
                <span>Xem Báo Cáo ({formatPeriodLabel(tempSelectedDate, pickerTab, tempSelectedWeek)})</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Navigation Bar */}
      <MobileBottomNav />
    </div>
  );
}
