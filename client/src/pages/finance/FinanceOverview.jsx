import React, { useState, useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import MobileBottomNav from '../../components/layout/MobileBottomNav';

export default function FinanceOverview({
  analytics = {},
  budgets = [],
  transactions = [],
  goals = [],
  netWorth: propNetWorth,
  onOpenIncome,
  onOpenExpense,
  onOpenTransfer,
  onOpenBudgetDetails,
  onOpenHistory,
  onOpenNewTransaction,
  onOpenSidebar
}) {
  const [isBalanceHidden, setIsBalanceHidden] = useState(false);
  const [chartTab, setChartTab] = useState('week'); // 'week' | 'year'
  const [goalFilter, setGoalFilter] = useState('all'); // 'all' | 'year' | 'month' | 'week'
  const [quickModalOpen, setQuickModalOpen] = useState(false);
  const [quickModalTitle, setQuickModalTitle] = useState('Thao tác nhanh');
  const [quickAmount, setQuickAmount] = useState('');

  // Savings allocation state (Trích tiết kiệm)
  const [savingsList, setSavingsList] = useState(() => {
    try {
      const stored = localStorage.getItem('lifehub_user_savings');
      const parsed = stored ? JSON.parse(stored) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [showAddSaving, setShowAddSaving] = useState(false);
  const [savingInputAmount, setSavingInputAmount] = useState('');
  const [savingInputNote, setSavingInputNote] = useState('');

  // Category statistics state (Thống kê theo danh mục)
  const [catStatsTab, setCatStatsTab] = useState('expense'); // 'expense' | 'income'
  const [selectedStatCatId, setSelectedStatCatId] = useState(null);

  const EXPENSE_STAT_CATEGORIES = [
    { id: 'dining', title: 'Ăn uống', icon: 'restaurant', keywords: ['ăn uống', 'cafe', 'dining', 'cơm', 'nhà hàng'] },
    { id: 'shopping', title: 'Mua sắm', icon: 'shopping_bag', keywords: ['mua sắm', 'gia dụng', 'shopping', 'quần áo'] },
    { id: 'bills', title: 'Hóa đơn', icon: 'receipt_long', keywords: ['hóa đơn', 'nhà ở', 'tiện ích', 'điện', 'nước', 'bills'] },
    { id: 'commute', title: 'Di chuyển', icon: 'local_gas_station', keywords: ['di chuyển', 'đi lại', 'xăng', 'grab', 'commute'] },
    { id: 'leisure', title: 'Giải trí', icon: 'sports_esports', keywords: ['giải trí', 'phim', 'game', 'leisure', 'du lịch'] },
    { id: 'other_exp', title: 'Khác', icon: 'category', keywords: [] }
  ];

  const INCOME_STAT_CATEGORIES = [
    { id: 'salary', title: 'Lương', icon: 'payments', keywords: ['lương', 'salary'] },
    { id: 'bonus', title: 'Thưởng', icon: 'military_tech', keywords: ['thưởng', 'bonus', 'hoa hồng'] },
    { id: 'investment', title: 'Đầu tư', icon: 'trending_up', keywords: ['đầu tư', 'cổ tức', 'lãi', 'investment'] },
    { id: 'freelance', title: 'Freelance', icon: 'work', keywords: ['freelance', 'dự án'] },
    { id: 'other_inc', title: 'Khác', icon: 'featured_seasonal_and_gifts', keywords: [] }
  ];

  const computeCategoryStats = (type) => {
    const defs = type === 'income' ? INCOME_STAT_CATEGORIES : EXPENSE_STAT_CATEGORIES;
    const filteredTxs = transactions.filter((t) => t.type === type);
    const totalAmt = filteredTxs.reduce((s, t) => s + (parseFloat(t.amount) || 0), 0);

    const buckets = defs.map((def) => ({
      ...def,
      total: 0,
      count: 0,
      items: []
    }));
    const fallbackBucket = buckets[buckets.length - 1];

    filteredTxs.forEach((tx) => {
      const catText = `${tx.category || ''} ${tx.notes || ''} ${tx.title || ''}`.toLowerCase();
      const matched = buckets.find(
        (b) => b.keywords.length > 0 && b.keywords.some((kw) => catText.includes(kw))
      );
      const target = matched || fallbackBucket;
      target.total += parseFloat(tx.amount) || 0;
      target.count += 1;
      target.items.push(tx);
    });

    return {
      totalAmt,
      buckets: buckets.map((b) => ({
        ...b,
        pct: totalAmt > 0 ? Math.round((b.total / totalAmt) * 100) : 0
      }))
    };
  };

  const activeCategoryStats = computeCategoryStats(catStatsTab);
  const selectedStatBucket = activeCategoryStats.buckets.find((b) => b.id === selectedStatCatId) || null;

  useEffect(() => {
    const syncFromStorage = () => {
      try {
        const stored = localStorage.getItem('lifehub_user_savings');
        const parsed = stored ? JSON.parse(stored) : [];
        setSavingsList(Array.isArray(parsed) ? parsed : []);
      } catch {}
    };
    window.addEventListener('lifehub_savings_updated', syncFromStorage);
    return () => window.removeEventListener('lifehub_savings_updated', syncFromStorage);
  }, []);

  const persistSavings = (nextList) => {
    setSavingsList(nextList);
    try {
      localStorage.setItem('lifehub_user_savings', JSON.stringify(nextList));
    } catch {}
  };

  const handleAddSaving = (e) => {
    e?.preventDefault();
    const num = parseFloat(String(savingInputAmount).replace(/[^0-9]/g, '')) || 0;
    if (num <= 0) return;
    const nextItem = {
      id: `sav_${Date.now()}`,
      amount: num,
      note: savingInputNote.trim() || 'Trích tiết kiệm',
      date: new Date().toISOString().split('T')[0]
    };
    persistSavings([nextItem, ...savingsList]);
    setSavingInputAmount('');
    setSavingInputNote('');
    setShowAddSaving(false);
  };

  const handleDeleteSaving = (id) => {
    persistSavings(savingsList.filter((item) => item.id !== id));
  };

  const totalSaved = savingsList.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);

  const formatVND = (val) => new Intl.NumberFormat('vi-VN').format(val);

  const formatCompact = (val) => {
    const n = Math.abs(val || 0);
    if (n >= 1000000000) return (n / 1000000000).toFixed(1) + 'B';
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return Math.round(n / 1000) + 'k';
    return String(n);
  };

  // Real-time calculation from transactions
  const txTotalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);
  const txTotalExpense = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);

  const nowMonth = new Date().toISOString().substring(0, 7);
  const txMonthIncome = transactions
    .filter(t => t.type === 'income' && t.date?.startsWith(nowMonth))
    .reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);
  const txMonthExpense = transactions
    .filter(t => t.type === 'expense' && t.date?.startsWith(nowMonth))
    .reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);

  const totalIncome = analytics?.totalIncome !== undefined ? analytics.totalIncome : txMonthIncome;
  const totalExpense = analytics?.totalExpense !== undefined ? analytics.totalExpense : txMonthExpense;
  const netSavings = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? Math.max(0, Math.round((netSavings / totalIncome) * 100)) : 0;

  // Real Net Worth (Tài sản ròng) — always synced with transactions (Income - Expense)
  const netWorth = txTotalIncome - txTotalExpense;

  // Goals data: merge backend goals with local goal details so currentValue/targetValue/unit/progress are always accurate
  const localStoredGoals = (() => {
    try {
      const stored = localStorage.getItem('lifehub_user_goals');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  })();

  const rawGoals = goals && goals.length > 0 ? goals : localStoredGoals;
  const userGoals = rawGoals
    .filter((g) => {
      if (!g || !g.id) return false;
      const idStr = String(g.id);
      return (
        !idStr.startsWith('goal_long_') &&
        !idStr.startsWith('goal_short_') &&
        !idStr.startsWith('mock_') &&
        !g.isMock &&
        !g.isSample
      );
    })
    .map((g) => {
      const localMatch = localStoredGoals.find(
        (lg) => lg.id === g.id || (lg.title && g.title && lg.title.trim().toLowerCase() === g.title.trim().toLowerCase())
      );
      return localMatch ? { ...localMatch, ...g, currentValue: g.currentValue ?? localMatch.currentValue, targetValue: g.targetValue ?? localMatch.targetValue, unit: g.unit || localMatch.unit, period: g.period || localMatch.period } : g;
    });

  const goalItems = userGoals.map((g) => {
    const rawCur = parseFloat(g.currentValue ?? g.current ?? 0);
    const rawTgt = parseFloat(g.targetValue ?? g.target ?? 0);
    const hasQuant = Number.isFinite(rawTgt) && rawTgt > 0;
    const milestones = Array.isArray(g.milestones) ? g.milestones : [];
    const doneMilestones = milestones.filter((m) => m && m.completed).length;

    let pct = 0;
    if (hasQuant) {
      pct = Math.min(100, Math.max(0, Math.round(((Number.isFinite(rawCur) ? rawCur : 0) / rawTgt) * 100)));
    } else if (Number.isFinite(Number(g.progress)) && Number(g.progress) > 0) {
      pct = Math.min(100, Math.max(0, Math.round(Number(g.progress))));
    } else if (Number.isFinite(Number(g.percent)) && Number(g.percent) > 0) {
      pct = Math.min(100, Math.max(0, Math.round(Number(g.percent))));
    } else if (milestones.length > 0) {
      pct = Math.min(100, Math.round((doneMilestones / milestones.length) * 100));
    }

    const subtitleText = hasQuant
      ? `${Number.isFinite(rawCur) ? rawCur : 0} / ${rawTgt} ${g.unit || ''}`.trim() + ` (${pct}%)`
      : milestones.length > 0
      ? `${doneMilestones}/${milestones.length} mốc • ${pct}%`
      : `Tiến độ: ${pct}%`;

    return {
      id: g.id,
      title: g.title,
      period: g.period || 'month',
      periodLabel: g.period === 'year' ? 'Năm' : g.period === 'week' ? 'Tuần' : 'Tháng',
      subtitleText,
      pct,
      color: pct >= 80 ? 'text-primary' : pct >= 50 ? 'text-tertiary' : 'text-secondary',
      strokeColor: pct >= 80 ? '#10b981' : pct >= 50 ? '#14b8a6' : '#059669'
    };
  });

  const filteredGoals = goalItems.filter((g) => {
    if (goalFilter === 'all') return true;
    return g.period === goalFilter;
  });

  // Recent transactions list from real transactions
  const displayTransactions = transactions.slice(0, 5).map((t) => {
    const isInc = t.type === 'income';
    return {
      id: t.id,
      title: t.notes || t.category || (isInc ? 'Thu nhập' : 'Chi tiêu'),
      time: `${t.date || 'Hôm nay'} · ${t.payment_method || 'Chuyển khoản'}`,
      amount: `${isInc ? '+' : '-'}${formatVND(t.amount)} đ`,
      isIncome: isInc,
      badge: isInc ? 'Thu nhập' : 'Chi tiêu',
      icon: isInc ? 'account_balance' : t.type === 'transfer' ? 'currency_exchange' : 'local_grocery_store'
    };
  });

  const handleOpenQuickModal = (title) => {
    setQuickModalTitle(title);
    setQuickAmount('');
    setQuickModalOpen(true);
  };

  return (
    <div className="bg-surface font-body-md text-on-surface antialiased flex flex-col min-h-screen selection:bg-primary/20 selection:text-primary">
      {/* Top Fixed Header */}
      <header className="fixed top-0 inset-x-0 z-50 bg-surface/85 backdrop-blur-xl pt-safe shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-b border-surface-container-high/20">
        <div className="h-16 px-margin-mobile flex items-center justify-between gap-space-sm">
          <div className="flex items-center gap-space-sm min-w-0">
            <button
              aria-label="Mở menu"
              className="md:hidden w-10 h-10 -ml-2 rounded-xl flex items-center justify-center text-on-surface hover:text-primary active:scale-95 transition-all bg-transparent border-0 outline-none p-0"
              onClick={onOpenSidebar}
              type="button"
            >
              <span className="material-symbols-outlined text-[24px]">menu</span>
            </button>
            <div className="flex flex-col min-w-0">
              <h1 className="font-headline-sm text-headline-sm text-on-surface truncate font-bold">
                Tài Chính
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-space-xs flex-shrink-0">
            <Link
              to="/notifications"
              aria-label="Thông báo"
              title="Trung tâm thông báo"
              className="w-11 h-11 flex items-center justify-center text-on-surface-variant hover:text-on-surface active:scale-95 transition-all bg-transparent border-0 outline-none p-0"
            >
              <span className="material-symbols-outlined text-[22px]">notifications</span>
            </Link>
            <Link
              to="/profile"
              className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-on-primary ml-space-xs hover:opacity-90 active:scale-95 transition-all cursor-pointer"
              title="Xem hồ sơ cá nhân"
              aria-label="Hồ sơ cá nhân"
            >
              <span className="material-symbols-outlined text-[18px]">person</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex flex-col relative w-full finance-main-content pb-28 bg-surface px-margin-mobile">
        <div className="flex flex-col w-full gap-space-lg select-none">
          
          {/* 1. Thẻ tổng quan Tài sản & Dòng tiền */}
          <section className="relative overflow-hidden rounded-2xl bg-surface-container-low p-space-md shadow-xl border border-surface-container-high/40">
            <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-primary/10 blur-3xl pointer-events-none"></div>
            <div className="flex items-center justify-between gap-space-xs">
              <div className="flex items-center gap-space-xs">
                <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider font-semibold">
                  Tổng tài sản ròng
                </span>
                <button
                  aria-label="Ẩn hiện số dư"
                  className="text-on-surface-variant hover:text-primary transition-colors flex items-center bg-transparent border-0 outline-none p-0"
                  onClick={() => setIsBalanceHidden((prev) => !prev)}
                  type="button"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    {isBalanceHidden ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full bg-primary/15 text-primary font-label-sm text-label-sm flex items-center gap-1 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
                  Dư dả
                </span>
                <span className="px-2 py-0.5 rounded-full bg-secondary-container/40 text-secondary font-label-sm text-label-sm font-semibold">
                  Lành mạnh
                </span>
              </div>
            </div>
            
            <div className="mt-space-sm flex items-baseline justify-between">
              <div className="flex items-baseline gap-1">
                <span className="font-label-numeric text-display-lg-mobile text-on-surface tracking-tight font-bold">
                  {isBalanceHidden ? '••••••••' : formatVND(netWorth)}
                </span>
                <span className="font-label-numeric text-headline-sm text-primary font-bold">đ</span>
              </div>
              <div className={`flex items-center gap-0.5 px-2 py-1 rounded-lg font-label-numeric text-label-sm font-semibold ${netSavings >= 0 ? 'bg-surface-container-high text-primary' : 'bg-error-container/30 text-error'}`}>
                <span className="material-symbols-outlined text-[14px]">
                  {netSavings >= 0 ? 'trending_up' : 'trending_down'}
                </span>
                <span>{netSavings >= 0 ? '+' : ''}{totalIncome > 0 ? ((netSavings / totalIncome) * 100).toFixed(1) : '0'}%</span>
              </div>
            </div>

            {/* Mini Flow Metric Split */}
            <div className="grid grid-cols-2 gap-space-sm mt-space-md pt-space-sm border-t border-surface-container-high/60">
              <div className="flex flex-col">
                <div className="flex items-center gap-1 text-on-surface-variant font-label-sm text-label-sm">
                  <span className="material-symbols-outlined text-primary text-[14px]">arrow_downward</span>
                  Thu tháng này
                </div>
                <span className="font-label-numeric text-headline-sm text-on-surface mt-0.5 font-bold">
                  +{formatVND(totalIncome)} đ
                </span>
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1 text-on-surface-variant font-label-sm text-label-sm">
                  <span className="material-symbols-outlined text-secondary text-[14px]">arrow_upward</span>
                  Chi tháng này
                </div>
                <span className="font-label-numeric text-headline-sm text-on-surface mt-0.5 font-bold">
                  -{formatVND(totalExpense)} đ
                </span>
              </div>
            </div>
          </section>

          {/* 2. Thanh công cụ tác vụ nhanh (Quick Action Bar) */}
          <section className="grid grid-cols-2 gap-space-sm">
            <button
              className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-surface-container-low hover:bg-surface-container active:scale-95 transition-all text-center border border-surface-container-high/30"
              onClick={onOpenIncome}
              type="button"
            >
              <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center shadow-sm">
                <span className="material-symbols-outlined text-[22px]">add_circle</span>
              </div>
              <span className="font-label-sm text-label-sm text-on-surface font-medium">Nạp / Thu</span>
            </button>
            <button
              className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-surface-container-low hover:bg-surface-container active:scale-95 transition-all text-center border border-surface-container-high/30"
              onClick={onOpenExpense}
              type="button"
            >
              <div className="w-12 h-12 rounded-full bg-surface-container-high text-on-surface flex items-center justify-center shadow-sm">
                <span className="material-symbols-outlined text-[22px]">shopping_bag</span>
              </div>
              <span className="font-label-sm text-label-sm text-on-surface font-medium">Chi tiêu</span>
            </button>
          </section>

          {/* 3. Bảng phân tích Dòng tiền Năm & Tuần thực tế (Cashflow Analysis) */}
          <section className="rounded-2xl bg-surface-container-low p-space-md flex flex-col gap-space-md border border-surface-container-high/30">
            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">Dòng tiền thực tế</h2>
                <span className="font-label-sm text-label-sm text-on-surface-variant">
                  Tỉ lệ tiết kiệm đạt <span className="text-primary font-semibold">{savingsRate}%</span>
                </span>
              </div>
              {/* Toggle Tabs */}
              <div className="flex p-0.5 rounded-lg bg-surface-container-high">
                <button
                  className={`px-2.5 py-1 rounded-md text-label-sm font-label-sm font-medium transition-all ${
                    chartTab === 'week' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                  onClick={() => setChartTab('week')}
                  type="button"
                >
                  Tuần này
                </button>
                <button
                  className={`px-2.5 py-1 rounded-md text-label-sm font-label-sm font-medium transition-all ${
                    chartTab === 'year' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                  onClick={() => setChartTab('year')}
                  type="button"
                >
                  Năm nay
                </button>
              </div>
            </div>

            {/* Overview metric tag */}
            <div className="flex items-center justify-between px-space-sm py-2 rounded-xl bg-surface-container">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary"></span>
                <span className="font-label-sm text-label-sm text-on-surface-variant">Thu:</span>
                <span className="font-label-numeric text-label-numeric font-semibold text-primary">{formatCompact(totalIncome)}</span>
              </div>
              <div className="w-px h-3 bg-surface-variant"></div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-outline"></span>
                <span className="font-label-sm text-label-sm text-on-surface-variant">Chi:</span>
                <span className="font-label-numeric text-label-numeric font-semibold text-on-surface">{formatCompact(totalExpense)}</span>
              </div>
              <div className="w-px h-3 bg-surface-variant"></div>
              <div className="flex items-center gap-1 text-primary font-label-numeric text-label-sm font-semibold">
                <span className="material-symbols-outlined text-[14px]">savings</span>
                <span>{netSavings >= 0 ? '+' : '-'}{formatCompact(Math.abs(netSavings))}</span>
              </div>
            </div>

            {/* Inline Bar Chart Week View */}
            {chartTab === 'week' && (
              <div className="flex flex-col gap-2 pt-2">
                <div className="grid grid-cols-7 gap-2 items-end h-28 px-1">
                  {(() => {
                    const labels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
                    const now = new Date();
                    const curDay = (now.getDay() + 6) % 7;
                    const mon = new Date(now);
                    mon.setDate(now.getDate() - curDay);

                    const dayData = labels.map((label, idx) => {
                      const d = new Date(mon);
                      d.setDate(mon.getDate() + idx);
                      const dateStr = d.toISOString().split('T')[0];
                      const inc = transactions
                        .filter(t => t.type === 'income' && t.date === dateStr)
                        .reduce((s, t) => s + (parseFloat(t.amount) || 0), 0);
                      const exp = transactions
                        .filter(t => t.type === 'expense' && t.date === dateStr)
                        .reduce((s, t) => s + (parseFloat(t.amount) || 0), 0);
                      return { label, inc, exp, isToday: idx === curDay };
                    });

                    const maxAmt = Math.max(...dayData.map(d => Math.max(d.inc, d.exp)), 1);
                    return dayData.map((bar) => (
                      <div key={bar.label} className="flex flex-col items-center gap-1.5 h-full justify-end">
                        <div className="w-full flex items-end justify-center gap-0.5 h-full">
                          <div
                            className={`w-2 rounded-t-sm ${
                              bar.isToday
                                ? 'bg-primary shadow-[0_0_10px_rgba(78,222,163,0.3)]'
                                : 'bg-primary/70'
                            }`}
                            style={{ height: bar.inc > 0 ? `${Math.max(10, Math.round((bar.inc / maxAmt) * 95))}%` : '4px' }}
                          ></div>
                          <div
                            className="w-2 rounded-t-sm bg-surface-variant"
                            style={{ height: bar.exp > 0 ? `${Math.max(10, Math.round((bar.exp / maxAmt) * 95))}%` : '4px' }}
                          ></div>
                        </div>
                        <span className={`font-label-sm text-[10px] ${bar.isToday ? 'text-primary font-bold' : 'text-on-surface-variant'}`}>
                          {bar.label}
                        </span>
                      </div>
                    ));
                  })()}
                </div>
              </div>
            )}

            {/* Inline Bar Chart Year View */}
            {chartTab === 'year' && (
              <div className="flex flex-col gap-2 pt-2">
                <div className="grid grid-cols-4 gap-4 items-end h-28 px-4">
                  {(() => {
                    const curYear = new Date().getFullYear();
                    const curQuarter = Math.floor(new Date().getMonth() / 3);
                    const qLabels = ['Quý 1', 'Quý 2', 'Quý 3', 'Quý 4'];
                    const qData = qLabels.map((label, qIdx) => {
                      const inc = transactions
                        .filter(t => {
                          if (t.type !== 'income' || !t.date) return false;
                          const [y, m] = t.date.split('-');
                          return parseInt(y) === curYear && Math.floor((parseInt(m) - 1) / 3) === qIdx;
                        })
                        .reduce((s, t) => s + (parseFloat(t.amount) || 0), 0);
                      const exp = transactions
                        .filter(t => {
                          if (t.type !== 'expense' || !t.date) return false;
                          const [y, m] = t.date.split('-');
                          return parseInt(y) === curYear && Math.floor((parseInt(m) - 1) / 3) === qIdx;
                        })
                        .reduce((s, t) => s + (parseFloat(t.amount) || 0), 0);
                      return { label, inc, exp, isCurrent: qIdx === curQuarter };
                    });

                    const maxAmt = Math.max(...qData.map(d => Math.max(d.inc, d.exp)), 1);
                    return qData.map((bar) => (
                      <div key={bar.label} className="flex flex-col items-center gap-1.5 h-full justify-end">
                        <div className="w-full flex items-end justify-center gap-1 h-full">
                          <div
                            className={`w-3 rounded-t-sm ${
                              bar.isCurrent
                                ? 'bg-primary shadow-[0_0_10px_rgba(78,222,163,0.3)]'
                                : 'bg-primary/80'
                            }`}
                            style={{ height: bar.inc > 0 ? `${Math.max(10, Math.round((bar.inc / maxAmt) * 95))}%` : '4px' }}
                          ></div>
                          <div
                            className="w-3 rounded-t-sm bg-surface-variant"
                            style={{ height: bar.exp > 0 ? `${Math.max(10, Math.round((bar.exp / maxAmt) * 95))}%` : '4px' }}
                          ></div>
                        </div>
                        <span className={`font-label-sm text-[11px] ${bar.isCurrent ? 'text-primary font-bold' : 'text-on-surface-variant'}`}>
                          {bar.label}
                        </span>
                      </div>
                    ));
                  })()}
                </div>
              </div>
            )}
          </section>

          {/* 4B. Thống kê theo Danh mục Thu nhập / Chi tiêu */}
          <section className="rounded-2xl bg-surface-container-low p-space-md flex flex-col gap-3 border border-outline-variant/40 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-col">
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                  Thống kê danh mục
                </h2>
                <span className="font-label-sm text-label-sm text-on-surface-variant">
                  Tổng {catStatsTab === 'expense' ? 'chi' : 'thu'}:{' '}
                  <strong className={catStatsTab === 'expense' ? 'text-error' : 'text-primary'}>
                    {isBalanceHidden ? '••••••' : `${formatVND(activeCategoryStats.totalAmt)} đ`}
                  </strong>
                </span>
              </div>

              <div className="flex items-center gap-1 bg-surface-container-high p-0.5 rounded-xl border border-outline-variant/30 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setCatStatsTab('expense');
                    setSelectedStatCatId(null);
                  }}
                  className={`px-2.5 py-1 rounded-lg font-label-sm text-[11px] font-semibold transition-all ${
                    catStatsTab === 'expense'
                      ? 'bg-error text-white shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Chi tiêu
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCatStatsTab('income');
                    setSelectedStatCatId(null);
                  }}
                  className={`px-2.5 py-1 rounded-lg font-label-sm text-[11px] font-semibold transition-all ${
                    catStatsTab === 'income'
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Thu nhập
                </button>
              </div>
            </div>

            {/* Category Cards Grid (3 columns) */}
            <div className="grid grid-cols-3 gap-2">
              {activeCategoryStats.buckets.map((cat) => {
                const isExpense = catStatsTab === 'expense';
                const isSelected = selectedStatCatId === cat.id;
                const hasValue = cat.total > 0;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedStatCatId(isSelected ? null : cat.id)}
                    className={`p-2.5 rounded-2xl flex flex-col items-center justify-between gap-1.5 transition-all active:scale-95 border text-center ${
                      isSelected
                        ? isExpense
                          ? 'bg-error/10 border-error/60 shadow-sm'
                          : 'bg-primary/10 border-primary/60 shadow-sm'
                        : 'bg-surface-container border-outline-variant/40 hover:bg-surface-container-high'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                        isSelected || hasValue
                          ? isExpense
                            ? 'bg-error/15 text-error'
                            : 'bg-primary/15 text-primary'
                          : 'bg-surface-container-high text-on-surface-variant'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[20px]">{cat.icon}</span>
                    </div>

                    <span className="font-headline-sm text-[12px] text-on-surface font-semibold truncate w-full leading-tight">
                      {cat.title}
                    </span>

                    <div className="w-full flex flex-col items-center gap-1">
                      <span
                        className={`font-label-numeric text-[12px] font-bold truncate w-full ${
                          hasValue
                            ? isExpense
                              ? 'text-error'
                              : 'text-primary'
                            : 'text-on-surface-variant'
                        }`}
                      >
                        {isBalanceHidden ? '•••' : hasValue ? formatCompact(cat.total) : '0 đ'}
                      </span>

                      <div className="w-full h-1.5 rounded-full bg-surface-container-high overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isExpense ? 'bg-error' : 'bg-primary'
                          }`}
                          style={{ width: `${cat.pct}%` }}
                        />
                      </div>

                      <span className="text-[10px] font-label-numeric text-on-surface-variant">
                        {cat.pct}% {cat.count > 0 ? `• ${cat.count} gd` : ''}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Category Detail Breakdown */}
            {selectedStatBucket && (
              <div className="p-3 rounded-xl bg-surface-container border border-outline-variant/40 space-y-2 animate-fadeIn">
                <div className="flex items-center justify-between">
                  <span className="font-headline-sm text-[13px] text-on-surface font-bold flex items-center gap-1.5">
                    <span
                      className={`material-symbols-outlined text-[16px] ${
                        catStatsTab === 'expense' ? 'text-error' : 'text-primary'
                      }`}
                    >
                      {selectedStatBucket.icon}
                    </span>
                    {selectedStatBucket.title} ({selectedStatBucket.count} giao dịch)
                  </span>
                  <span
                    className={`font-label-numeric text-[13px] font-bold ${
                      catStatsTab === 'expense' ? 'text-error' : 'text-primary'
                    }`}
                  >
                    {catStatsTab === 'expense' ? '-' : '+'}
                    {formatVND(selectedStatBucket.total)} đ
                  </span>
                </div>

                {selectedStatBucket.items.length > 0 ? (
                  <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto">
                    {selectedStatBucket.items.slice(0, 5).map((tx, idx) => (
                      <div
                        key={tx.id || idx}
                        className="flex items-center justify-between text-[12px] py-1.5 border-t border-outline-variant/20 gap-2"
                      >
                        <div className="min-w-0">
                          <span className="text-on-surface font-medium block truncate">
                            {tx.notes || tx.title || tx.category || selectedStatBucket.title}
                          </span>
                          <span className="text-[10px] text-on-surface-variant">
                            {tx.date ? tx.date.split('-').reverse().join('/') : 'Hôm nay'}
                          </span>
                        </div>
                        <span
                          className={`font-label-numeric font-semibold shrink-0 ${
                            catStatsTab === 'expense' ? 'text-error' : 'text-primary'
                          }`}
                        >
                          {catStatsTab === 'expense' ? '-' : '+'}
                          {formatVND(tx.amount)} đ
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[12px] text-on-surface-variant text-center py-2">
                    Chưa có giao dịch nào trong danh mục {selectedStatBucket.title}.
                  </p>
                )}
              </div>
            )}
          </section>

          {/* 5. Mục Tiêu Tài Chính (Financial Goals) */}
          <section className="rounded-2xl bg-surface-container-low p-space-md flex flex-col gap-space-md border border-surface-container-high/30">
            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">Mục tiêu tích lũy</h2>
                <span className="font-label-sm text-label-sm text-on-surface-variant">
                  {filteredGoals.length} kế hoạch đang triển khai
                </span>
              </div>
              {/* Goal Period Filter */}
              <div className="flex items-center gap-1 bg-surface-container-high p-0.5 rounded-lg">
                {[
                  { id: 'all', label: 'Tất cả' },
                  { id: 'year', label: 'Năm' },
                  { id: 'month', label: 'Tháng' },
                  { id: 'week', label: 'Tuần' }
                ].map((item) => (
                  <button
                    key={item.id}
                    className={`px-2 py-0.5 rounded font-label-sm text-[11px] transition-all ${
                      goalFilter === item.id ? 'bg-primary text-on-primary font-semibold' : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                    onClick={() => setGoalFilter(item.id)}
                    type="button"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Goals Cards */}
            {filteredGoals.length > 0 ? (
              <div className="flex flex-col gap-space-xs">
                {filteredGoals.map((g) => (
                  <div key={g.id} className="p-3 rounded-xl bg-surface-container flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="relative w-11 h-11 flex items-center justify-center">
                        <svg className="w-11 h-11 -rotate-90" viewBox="0 0 36 36">
                          <path
                            className="text-surface-container-high"
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3.5"
                          ></path>
                          <path
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                            fill="none"
                            stroke={g.strokeColor}
                            strokeDasharray={`${g.pct}, 100`}
                            strokeLinecap="round"
                            strokeWidth="3.5"
                          ></path>
                        </svg>
                        <span className={`absolute font-label-numeric text-[11px] font-semibold ${g.color}`}>
                          {g.pct}%
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-1.5">
                          <span className="font-body-md text-body-md font-semibold text-on-surface">
                            {g.title}
                          </span>
                          <span className="px-1.5 py-0.2 rounded text-[9px] uppercase tracking-wider bg-surface-container-high text-on-surface-variant font-label-sm font-semibold">
                            {g.periodLabel}
                          </span>
                        </div>
                        <span className="font-label-numeric text-label-sm text-on-surface-variant mt-0.5">
                          {g.subtitleText}
                        </span>
                        <div className="w-36 h-1.5 rounded-full bg-surface-container-high overflow-hidden mt-1">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ width: `${g.pct}%`, backgroundColor: g.strokeColor }}
                          />
                        </div>
                      </div>
                    </div>
                    <Link
                      aria-label="Xem mục tiêu"
                      className="w-8 h-8 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface hover:text-primary transition-colors active:scale-90"
                      to="/goals"
                    >
                      <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-surface-container flex flex-col items-center justify-center text-center gap-1.5">
                <span className="material-symbols-outlined text-[24px] text-on-surface-variant">flag</span>
                <span className="font-body-sm text-on-surface font-medium">Chưa có mục tiêu tích lũy</span>
                <span className="font-label-sm text-on-surface-variant text-[11px]">Tạo mục tiêu để theo dõi tiến độ tài chính</span>
                <Link
                  to="/goals?view=new-goal"
                  className="mt-1 px-3 py-1 rounded-full bg-primary/20 text-primary font-label-sm text-xs font-semibold hover:bg-primary/30 transition-all"
                >
                  + Thêm mục tiêu
                </Link>
              </div>
            )}
          </section>

          {/* 6. Danh Sách Lịch Sử Giao Dịch gần đây (Recent Transactions) */}
          <section className="flex flex-col gap-space-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">Giao dịch gần đây</h2>
              <button
                className="text-primary hover:text-primary-fixed transition-colors font-label-sm text-label-sm flex items-center font-semibold"
                onClick={onOpenHistory}
                type="button"
              >
                Xem tất cả
                <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              </button>
            </div>

            {displayTransactions.length > 0 ? (
              <div className="flex flex-col gap-1.5">
                {displayTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="p-3 rounded-2xl bg-surface-container-low flex items-center justify-between hover:bg-surface-container transition-all border border-surface-container-high/20"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                          tx.isIncome ? 'bg-primary/10 text-primary' : 'bg-surface-container-high text-on-surface'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[20px]">{tx.icon}</span>
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-body-md text-body-md font-medium text-on-surface truncate">
                          {tx.title}
                        </span>
                        <span className="font-label-sm text-label-sm text-on-surface-variant truncate">
                          {tx.time}
                        </span>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span
                        className={`font-label-numeric text-headline-sm font-semibold ${
                          tx.isIncome ? 'text-primary' : 'text-on-surface'
                        }`}
                      >
                        {tx.amount}
                      </span>
                      <span
                        className={`block font-label-sm text-[10px] ${
                          tx.isIncome ? 'text-primary/80' : 'text-on-surface-variant'
                        }`}
                      >
                        {tx.badge}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 rounded-2xl bg-surface-container-low border border-surface-container-high/20 flex flex-col items-center justify-center text-center gap-2">
                <div className="w-12 h-12 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface-variant">
                  <span className="material-symbols-outlined text-[24px]">receipt_long</span>
                </div>
                <span className="font-body-md text-on-surface font-medium">Chưa có giao dịch nào</span>
                <span className="font-body-sm text-on-surface-variant text-xs">Ghi chép thu chi đầu tiên để bắt đầu theo dõi</span>
                <button
                  onClick={onOpenNewTransaction}
                  className="mt-2 px-4 py-1.5 rounded-full bg-primary text-on-primary font-label-sm text-xs font-semibold hover:brightness-110 transition-all"
                  type="button"
                >
                  + Ghi giao dịch
                </button>
              </div>
            )}
          </section>

        </div>
      </main>

      {/* Quick Action Modal Bottom Sheet */}
      {quickModalOpen && (
        <div className="fixed inset-0 z-50 bg-surface-container-lowest/80 backdrop-blur-md flex items-end justify-center transition-opacity duration-300">
          <div className="w-full max-w-lg bg-surface-container-low rounded-t-3xl p-space-md shadow-2xl flex flex-col gap-space-md pb-8 border-t border-surface-container-high/60">
            <div className="w-12 h-1 rounded-full bg-surface-variant mx-auto"></div>
            <div className="flex items-center justify-between">
              <h3 className="font-headline-md text-headline-md text-on-surface font-semibold">{quickModalTitle}</h3>
              <button
                className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface"
                onClick={() => setQuickModalOpen(false)}
                type="button"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <div className="flex flex-col gap-space-sm">
              <label className="font-label-sm text-label-sm text-on-surface-variant font-semibold">
                Số tiền giao dịch (VND)
              </label>
              <div className="flex items-center px-space-md py-space-sm rounded-xl bg-surface-container border border-surface-container-high/40">
                <span className="font-label-numeric text-headline-lg-mobile text-primary font-bold mr-2">₫</span>
                <input
                  autoFocus
                  className="w-full bg-transparent font-label-numeric text-headline-lg-mobile text-on-surface outline-none placeholder:text-surface-variant"
                  placeholder="0"
                  type="text"
                  value={quickAmount}
                  onChange={(e) => setQuickAmount(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                className="p-2.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-center font-label-sm text-label-sm text-on-surface flex flex-col items-center gap-1 active:scale-95"
                onClick={() => handleOpenQuickModal('Ăn uống')}
                type="button"
              >
                <span className="material-symbols-outlined text-[20px] text-primary">fastfood</span>
                Ăn uống
              </button>
              <button
                className="p-2.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-center font-label-sm text-label-sm text-on-surface flex flex-col items-center gap-1 active:scale-95"
                onClick={() => handleOpenQuickModal('Mua sắm')}
                type="button"
              >
                <span className="material-symbols-outlined text-[20px] text-secondary">local_mall</span>
                Mua sắm
              </button>
              <button
                className="p-2.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-center font-label-sm text-label-sm text-on-surface flex flex-col items-center gap-1 active:scale-95"
                onClick={() => handleOpenQuickModal('Tiết kiệm')}
                type="button"
              >
                <span className="material-symbols-outlined text-[20px] text-tertiary">savings</span>
                Tiết kiệm
              </button>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                className="flex-1 py-3 rounded-xl bg-surface-container text-on-surface font-headline-sm text-headline-sm text-center"
                onClick={() => setQuickModalOpen(false)}
                type="button"
              >
                Hủy
              </button>
              <button
                className="flex-1 py-3 rounded-xl bg-primary text-on-primary font-headline-sm text-headline-sm font-semibold text-center shadow-lg shadow-primary/20"
                onClick={() => {
                  alert('Đã ghi nhận giao dịch nhanh!');
                  setQuickModalOpen(false);
                }}
                type="button"
              >
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fixed Bottom Navigation */}
      <MobileBottomNav />
    </div>
  );
}
