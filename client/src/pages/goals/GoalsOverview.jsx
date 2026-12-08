import React, { useState, useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { COLOR_SWATCHES } from './NewGoalView';
import TwoPhaseGoalModal from './TwoPhaseGoalModal';
import GoalDetailModal from './GoalDetailModal';
import MobileBottomNav from '../../components/layout/MobileBottomNav';

const dedupeById = (items) => {
  if (!Array.isArray(items)) return [];
  const seen = new Set();
  return items.filter((item) => {
    if (!item || item.id == null) return false;
    const key = String(item.id);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const FILTER_TABS = [
  { key: 'all', label: 'Tất cả', icon: 'apps', iconClass: '' },
  { key: 'finance', label: 'Tài chính', icon: 'payments', iconClass: 'text-primary' },
  { key: 'health', label: 'Sức khỏe', icon: 'fitness_center', iconClass: 'text-secondary' },
  { key: 'career', label: 'Sự nghiệp', icon: 'work', iconClass: 'text-primary' },
  { key: 'long', label: 'Dài hạn', icon: 'flag', iconClass: 'text-primary' },
  { key: 'short', label: 'Ngắn hạn', icon: 'bolt', iconClass: 'text-tertiary' }
];

export default function GoalsOverview({
  goals,
  toastMessage,
  onOpenNewGoal,
  onOpenSidebar,
  onDeleteGoal,
  onChangeSwatch,
  onShowToast,
  onTogglePhase,
  onUpdateGoal
}) {
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [openMenuGoalId, setOpenMenuGoalId] = useState(null);
  const [selectedTwoPhaseGoal, setSelectedTwoPhaseGoal] = useState(null);
  const [selectedGoalForDetail, setSelectedGoalForDetail] = useState(null);

  // Load connected tasks & transactions for indicators on cards (deduplicated)
  const [allUserTasks, setAllUserTasks] = useState(() => {
    try {
      const stored = localStorage.getItem('lifehub_user_tasks');
      if (stored) {
        const parsed = JSON.parse(stored);
        const clean = dedupeById(parsed);
        if (Array.isArray(parsed) && clean.length !== parsed.length) {
          localStorage.setItem('lifehub_user_tasks', JSON.stringify(clean));
        }
        return clean;
      }
    } catch {}
    return [];
  });

  const [allUserTxs, setAllUserTxs] = useState(() => {
    try {
      const stored = localStorage.getItem('lifehub_user_transactions');
      if (stored) {
        const parsed = JSON.parse(stored);
        const clean = dedupeById(parsed);
        if (Array.isArray(parsed) && clean.length !== parsed.length) {
          localStorage.setItem('lifehub_user_transactions', JSON.stringify(clean));
        }
        return clean;
      }
    } catch {}
    return [];
  });

  const refreshConnectedData = () => {
    try {
      const t = localStorage.getItem('lifehub_user_tasks');
      if (t) setAllUserTasks(dedupeById(JSON.parse(t)));
      const tx = localStorage.getItem('lifehub_user_transactions');
      if (tx) setAllUserTxs(dedupeById(JSON.parse(tx)));
    } catch {}
  };

  // Filter goals
  const filteredGoals = goals.filter((g) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = (g.title || '').toLowerCase().includes(q);
      const matchTag = (g.hashtag || '').toLowerCase().includes(q);
      if (!matchTitle && !matchTag) return false;
    }

    if (activeFilter === 'all') return true;
    if (activeFilter === 'long') return g.termType === 'long';
    if (activeFilter === 'short') return g.termType === 'short';
    return g.category === activeFilter;
  });

  const longTermGoals = filteredGoals.filter((g) => g.termType === 'long');
  const shortTermGoals = filteredGoals.filter((g) => g.termType === 'short');

  // Dynamic metrics & gauge
  const avgPercent =
    goals.length > 0
      ? Math.round(
          goals.reduce((sum, g) => {
            const p =
              g.targetValue > 0
                ? Math.min(100, Math.round((g.currentValue / g.targetValue) * 100))
                : g.percent || 0;
            return sum + p;
          }, 0) / goals.length
        )
      : 0;

  const inProgressCount = goals.filter((g) => {
    const p = g.targetValue > 0 ? (g.currentValue / g.targetValue) * 100 : g.percent || 0;
    return p < 100;
  }).length;
  const completedCount = goals.filter((g) => {
    const p = g.targetValue > 0 ? (g.currentValue / g.targetValue) * 100 : g.percent || 0;
    return p >= 100;
  }).length;
  const deficitCount = goals.filter(
    (g) =>
      (g.isDeficitCard && g.currentValue < g.targetValue) ||
      (g.twoPhase?.enabled && g.twoPhase?.p1?.metrics?.isRedAlert)
  ).length;

  const onTrackCount = Math.max(0, goals.length - deficitCount);
  const currentYear = new Date().getFullYear();

  // Radial gauge circumference for r=28 is 2 * PI * 28 = 175.9
  const circumference = 175.9;
  const dashOffset = Number(
    (circumference - (Math.min(100, Math.max(0, avgPercent)) / 100) * circumference).toFixed(1)
  );

  // Helper to render a clean, minimal-text goal card
  const renderGoalCard = (goal) => {
    const percent =
      goal.targetValue > 0
        ? Math.min(100, Math.round((goal.currentValue / goal.targetValue) * 100))
        : goal.percent || 0;
    const isDeficit = goal.isDeficitCard && percent < 100;
    const isMenuOpen = openMenuGoalId === goal.id;
    const sw = COLOR_SWATCHES.find((s) => s.key === goal.swatch) || COLOR_SWATCHES[0];

    const isPhase2Active = goal.twoPhase?.enabled && goal.twoPhase?.currentPhase === 'phase2';
    const isPhase1Alert = goal.twoPhase?.enabled && goal.twoPhase?.p1?.metrics?.isRedAlert && !isPhase2Active;
    const isRebalanced = goal.twoPhase?.enabled && goal.twoPhase?.p2?.isRebalanced;

    const accentText = isPhase1Alert ? 'text-rose-400' : isPhase2Active ? 'text-primary' : isDeficit ? 'text-error' : sw.textClass;
    const accentSoftBg = isPhase1Alert ? 'bg-rose-500/20' : isPhase2Active ? 'bg-primary/20' : isDeficit ? 'bg-error-container/25' : sw.softBgClass;
    const accentBorder = isPhase1Alert ? 'border-rose-500 shadow-[0_8px_24px_rgba(244,63,94,0.2)]' : isPhase2Active ? 'border-primary shadow-[0_8px_24px_rgba(78,222,163,0.15)]' : isDeficit ? 'border-error/60' : sw.borderClass;
    const barClass = isPhase1Alert
      ? 'from-rose-600 to-rose-400'
      : isDeficit
      ? 'from-error/80 to-error'
      : sw.barGradient;

    const linkedTasks = allUserTasks.filter((t) => t.goalId === goal.id);
    const linkedTxs = allUserTxs.filter((tx) => tx.goalId === goal.id);
    const taskCount = linkedTasks.length;
    const completedTasks = linkedTasks.filter((t) => t.status === 'completed' || t.done).length;
    const txCount = linkedTxs.length;

    return (
      <article
        className={`group relative rounded-2xl bg-surface-container hover:bg-surface-container-low p-4 shadow-[0_4px_16px_rgba(15,23,42,0.06)] border border-outline-variant/50 border-l-[4px] ${accentBorder} transition-all duration-200 active:scale-[0.99] flex flex-col gap-3 cursor-pointer ${isPhase1Alert ? 'ring-1 ring-rose-500/30' : ''}`}
        key={goal.id}
        onClick={() => setSelectedGoalForDetail(goal)}
      >
        {/* Row 1: Icon + Title & Compact Meta + Percentage & Menu */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-11 h-11 rounded-2xl ${accentSoftBg} ${accentText} flex items-center justify-center shrink-0`}
            >
              <span className="material-symbols-outlined text-[22px]">
                {goal.icon || 'flag'}
              </span>
            </div>

            <div className="flex flex-col min-w-0">
              <h4 className="font-headline-sm text-[15px] leading-snug text-on-surface truncate">
                {goal.title}
              </h4>
              <div className="flex items-center gap-2 mt-1 text-on-surface-variant flex-wrap">
                <span
                  className={`px-2 py-0.5 rounded-md font-label-sm text-[10px] ${accentSoftBg} ${accentText}`}
                >
                  {goal.hashtag || '#MụcTiêu'}
                </span>
                <span className="text-[11px] text-on-surface-variant/80 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[13px]">schedule</span>
                  {goal.startDate ? `${goal.startDate} → ${goal.deadline}` : goal.deadline}
                </span>
                {isPhase1Alert ? (
                  <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 font-label-sm text-[10px] font-bold animate-pulse flex items-center gap-0.5">
                    <span className="material-symbols-outlined text-[11px]">emergency</span>
                    Báo động Kỳ 1
                  </span>
                ) : isPhase2Active ? (
                  <span className="px-1.5 py-0.5 rounded bg-primary/20 text-primary font-label-sm text-[10px] font-bold flex items-center gap-0.5">
                    <span className="material-symbols-outlined text-[11px]">rocket_launch</span>
                    Kỳ 2 đang chạy
                  </span>
                ) : isRebalanced ? (
                  <span className="px-1.5 py-0.5 rounded bg-primary/20 text-primary font-label-sm text-[10px] font-semibold">
                    Đã điều chỉnh Kỳ 2
                  </span>
                ) : isDeficit ? (
                  <span className="px-1.5 py-0.5 rounded bg-error/15 text-error font-label-sm text-[10px] font-semibold">
                    Chậm tiến độ
                  </span>
                ) : goal.twoPhase?.enabled ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedTwoPhaseGoal(goal);
                    }}
                    className="px-1.5 py-0.5 rounded bg-surface-container-highest hover:bg-surface-container-high text-on-surface-variant text-[10px] font-medium flex items-center gap-0.5 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[11px]">view_week</span>
                    2 Kỳ
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <span
              className={`font-label-numeric text-[16px] font-bold ${accentText}`}
            >
              {percent}%
            </span>
            <button
              aria-label="Tùy chọn"
              className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
              onClick={(e) => {
                e.stopPropagation();
                setOpenMenuGoalId((prev) => (prev === goal.id ? null : goal.id));
              }}
              type="button"
            >
              <span className="material-symbols-outlined text-[18px]">
                more_horiz
              </span>
            </button>
          </div>
        </div>

        {/* Row 2: Sleek Progress Bar + Compact Value & Quick + Button */}
        <div className="flex flex-col gap-2">
          <div className="w-full h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
            <div
              className={`h-full rounded-full bg-gradient-to-r ${barClass} transition-all duration-500`}
              style={{ width: `${percent}%` }}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="font-label-numeric text-[12px] text-on-surface-variant flex items-center gap-1">
              <strong className="text-on-surface font-semibold text-[13px]">
                {goal.isMilestoneStyle ? `${percent}%` : goal.currentValue}
              </strong>
              {!goal.isMilestoneStyle && (
                <span>
                  / {goal.targetValue} {goal.unit}
                </span>
              )}
            </div>

            <span className="text-[11px] font-label-numeric text-on-surface-variant/80 font-medium">
              {percent >= 100
                ? 'Đã hoàn thành'
                : `Còn lại: ${Math.max(
                    0,
                    Number((goal.targetValue - (goal.currentValue || 0)).toFixed(1))
                  )} ${goal.unit}`}
            </span>
          </div>
        </div>

        {/* Row 3: 2-PHASE INDICATOR & RED ALERT REBALANCE ACTION */}
        {isPhase1Alert ? (
          <div className="flex flex-col gap-2 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700">
            <div className="flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1.5 font-bold text-rose-600">
                <span className="material-symbols-outlined text-[16px] animate-pulse">crisis_alert</span>
                Kỳ 1 chỉ đạt {goal.twoPhase.p1.metrics.completionRate}% (Hụt {goal.twoPhase.p1.metrics.deficit} {goal.unit})
              </span>
              <span className="text-[10px] text-rose-700 font-semibold px-1.5 py-0.5 rounded bg-rose-100">
                Dưới 30%
              </span>
            </div>
            <button
              className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-rose-600 to-rose-500 hover:brightness-105 text-white font-headline-sm text-[12px] font-bold flex items-center justify-between active:scale-[0.98] transition-all shadow-sm cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedTwoPhaseGoal(goal);
              }}
              type="button"
            >
              <span className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[15px]">auto_fix_high</span>
                Xem phân tích &amp; Kích hoạt Kỳ 2
              </span>
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </button>
          </div>
        ) : isPhase2Active ? (
          <div className="flex flex-col gap-1.5 px-3 py-2 rounded-xl bg-primary/10 border border-primary/25 text-primary text-[11px]">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-semibold text-primary">
                <span className="material-symbols-outlined text-[15px] animate-pulse">rocket_launch</span>
                Kỳ 2 đang chạy: <strong className="text-on-surface font-bold">{goal.twoPhase.p2.actual || 0} / {goal.twoPhase.p2.target} {goal.unit} ({Math.round(((goal.twoPhase.p2.actual || 0) / (goal.twoPhase.p2.target || 1)) * 100)}%)</strong>
              </span>
              <button
                className="text-[11px] underline hover:text-primary-fixed font-medium cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedTwoPhaseGoal(goal);
                }}
                type="button"
              >
                Chi tiết
              </button>
            </div>
            <div className="flex items-center justify-between text-[10px] text-on-surface-variant pt-1 border-t border-primary/15">
              <span>🏁 Kỳ 1 đã chốt: <strong className="text-on-surface">{goal.twoPhase.p1.actual}</strong> / {goal.twoPhase.p1.target} {goal.unit} ({goal.twoPhase.p1.metrics?.completionRate || 0}%)</span>
              <span>🎯 Kỳ 2: <strong className="text-primary font-bold">{goal.twoPhase.p2.actual || 0}</strong> / {goal.twoPhase.p2.target} {goal.unit}</span>
            </div>
          </div>
        ) : isRebalanced ? (
          <div className="flex flex-col gap-1.5 px-3 py-2 rounded-xl bg-primary/10 border border-primary/25 text-primary text-[11px]">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-semibold">
                <span className="material-symbols-outlined text-[15px]">published_with_changes</span>
                Kỳ 2 đã điều chỉnh: <strong className="text-on-surface font-bold">{goal.twoPhase.p2.target} {goal.unit}</strong>
              </span>
              <button
                className="text-[11px] underline hover:text-primary-fixed font-medium"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedTwoPhaseGoal(goal);
                }}
                type="button"
              >
                Chi tiết
              </button>
            </div>
            <div className="flex items-center justify-between text-[10px] text-on-surface-variant pt-1 border-t border-primary/15">
              <span>🏁 Kỳ 1: <strong className="text-on-surface">{goal.twoPhase.p1.actual}</strong> / {goal.twoPhase.p1.target} {goal.unit} ({goal.twoPhase.p1.metrics?.completionRate || 0}%)</span>
              <span>🎯 Kỳ 2: <strong className="text-on-surface">{goal.twoPhase.p2.target} {goal.unit}</strong></span>
            </div>
          </div>
        ) : goal.twoPhase?.enabled ? (
          <div className="flex items-center justify-between text-[11px] px-3 py-1.5 rounded-xl bg-surface-container-high/50 border border-outline-variant/15 text-on-surface-variant">
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
                Kỳ 1: <strong className="text-on-surface">{goal.twoPhase.p1.actual}</strong>/{goal.twoPhase.p1.target} {goal.unit}
              </span>
              <span className="text-on-surface-variant/40">•</span>
              <span>Kỳ 2: <strong className="text-on-surface">{goal.twoPhase.p2.target}</strong> {goal.unit}</span>
            </div>
            <button
              className="text-primary hover:text-primary-fixed text-[11px] font-semibold flex items-center gap-0.5"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedTwoPhaseGoal(goal);
              }}
              title="Xem & điều chỉnh 2 Kỳ hạn"
              type="button"
            >
              2 Kỳ <span className="material-symbols-outlined text-[12px]">tune</span>
            </button>
          </div>
        ) : null}

        {/* Row 4: Connected Indicator (Auto by Goal Type) */}
        {(() => {
          const isFinanceGoal =
            goal.category === 'finance' ||
            ['triệu', 'đ', 'vnd', 'k', 'tỷ'].includes((goal.unit || '').toLowerCase());
          return (
            <div className="flex items-center justify-between pt-2 mt-0.5 text-[11px] text-on-surface-variant border-t border-outline-variant/15">
              {isFinanceGoal ? (
                <span className="flex items-center gap-1 font-medium text-blue-400">
                  <span className="material-symbols-outlined text-[15px]">account_balance_wallet</span>
                  {txCount > 0 ? `${txCount} giao dịch tích lũy` : 'Chưa có giao dịch'}
                </span>
              ) : (
                <span className="flex items-center gap-1 font-medium text-primary">
                  <span className="material-symbols-outlined text-[15px]">checklist</span>
                  {taskCount > 0 ? `${completedTasks}/${taskCount} công việc` : '0 công việc'}
                </span>
              )}

              <span
                className={`text-[10px] font-bold flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform ${
                  isFinanceGoal ? 'text-blue-400' : 'text-primary'
                }`}
              >
                {isFinanceGoal ? 'Xem tài chính' : 'Xem công việc'}{' '}
                <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
              </span>
            </div>
          );
        })()}

        {/* Collapsible Action Drawer (Color Swatches & Delete) */}
        {isMenuOpen && (
          <div
            className="flex items-center justify-between gap-2 pt-2.5 mt-0.5 border-t border-outline-variant/20"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2">
              <span className="font-label-sm text-[11px] text-on-surface-variant mr-1">
                Màu:
              </span>
              {COLOR_SWATCHES.map((item) => {
                const active = (goal.swatch || 'emerald') === item.key;
                return (
                  <button
                    aria-label={item.label}
                    className={`w-5 h-5 rounded-full ${item.bgClass} transition-all flex items-center justify-center ${
                      active
                        ? `ring-2 ring-offset-2 ring-offset-surface-container ${item.ringClass} scale-110`
                        : 'opacity-65 hover:opacity-100'
                    }`}
                    key={item.key}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onChangeSwatch) {
                        onChangeSwatch(goal.id, item.key, item.label);
                      }
                    }}
                    type="button"
                  />
                );
              })}
            </div>

            <div className="flex items-center gap-1">
              <button
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-primary hover:bg-primary/15 font-label-sm text-[11px] font-semibold transition-colors"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenMenuGoalId(null);
                  setSelectedTwoPhaseGoal(goal);
                }}
                type="button"
              >
                <span className="material-symbols-outlined text-[14px]">edit_note</span>
                <span>Chỉnh sửa</span>
              </button>
              <button
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-error hover:bg-error-container/25 font-label-sm text-[11px] transition-colors"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenMenuGoalId(null);
                  if (onDeleteGoal) onDeleteGoal(goal.id);
                }}
                type="button"
              >
                <span className="material-symbols-outlined text-[14px]">delete</span>
                <span>Xóa</span>
              </button>
            </div>
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="bg-surface font-body-md text-body-md text-on-surface antialiased flex flex-col min-h-screen">
      {/* Top Sticky Header */}
      <header className="sticky top-0 w-full z-40 bg-surface/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] pt-safe">
        <div className="h-16 px-margin-mobile flex items-center justify-between">
          <div className="flex items-center gap-space-sm">
            <button
              aria-label="Mở menu"
              className="md:hidden w-10 h-10 -ml-2 rounded-xl flex items-center justify-center text-on-surface hover:text-primary active:scale-95 transition-all bg-transparent border-0 outline-none p-0"
              onClick={onOpenSidebar}
              type="button"
            >
              <span className="material-symbols-outlined text-[24px]">menu</span>
            </button>
            <div className="w-9 h-9 rounded-xl bg-surface-container flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[20px]">radar</span>
            </div>
            <div className="flex flex-col">
              <h1 className="font-headline-sm text-headline-sm text-on-surface tracking-tight leading-none">
                Mục Tiêu
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-space-xs">
            <button
              aria-label="Tìm kiếm"
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors ${
                searchOpen
                  ? 'text-primary bg-surface-container'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
              onClick={() => setSearchOpen((prev) => !prev)}
              type="button"
            >
              <span className="material-symbols-outlined text-[22px]">search</span>
            </button>
            <button
              aria-label="Thông báo"
              className="w-11 h-11 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface relative transition-colors"
              onClick={() =>
                onShowToast && onShowToast('Bạn có 1 mục tiêu cần tăng tốc trong tuần này!')
              }
              type="button"
            >
              <span className="material-symbols-outlined text-[22px]">notifications</span>
              <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-primary ring-2 ring-surface"></span>
            </button>
            <Link
              to="/profile"
              className="w-8 h-8 rounded-full bg-primary flex items-center justify-center ml-space-xs shadow-[0_0_12px_rgba(78,222,163,0.3)] hover:opacity-90 active:scale-95 transition-all cursor-pointer"
              title="Xem hồ sơ cá nhân"
              aria-label="Hồ sơ cá nhân"
            >
              <span className="material-symbols-outlined text-on-primary text-[18px]">person</span>
            </Link>
          </div>
        </div>

        {/* Collapsible Search Input */}
        {searchOpen && (
          <div className="px-margin-mobile pb-3">
            <div className="flex items-center gap-2 bg-surface-container-high rounded-xl px-3 py-2 border border-primary/30">
              <span className="material-symbols-outlined text-[18px] text-primary">search</span>
              <input
                autoFocus
                className="w-full bg-transparent text-on-surface font-body-sm text-body-sm focus:outline-none"
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm kiếm tên mục tiêu hoặc #hashtag..."
                type="text"
                value={searchQuery}
              />
              {searchQuery && (
                <button
                  className="text-on-surface-variant hover:text-on-surface"
                  onClick={() => setSearchQuery('')}
                  type="button"
                >
                  <span className="material-symbols-outlined text-[16px]">close</span>
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 flex flex-col relative w-full pt-2 pb-28 bg-surface">
        <div className="flex flex-col w-full text-on-surface">
          {/* Interactive Toast Notification */}
          <div
            className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none transition-all duration-300 flex items-center gap-space-sm px-space-md py-space-sm rounded-full bg-primary text-on-primary font-body-sm shadow-[0_12px_32px_rgba(78,222,163,0.45)] ${
              toastMessage ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
            }`}
            id="quickToast"
          >
            <span className="material-symbols-outlined text-[18px]">check_circle</span>
            <span className="font-headline-sm text-headline-sm text-on-primary whitespace-nowrap" id="toastMsg">
              {toastMessage || 'Đã ghi nhận +5km chạy bộ hôm nay!'}
            </span>
          </div>

          {/* Ambient Glow Canvas Layer */}
          <div className="relative px-margin-mobile pt-space-md pb-space-lg flex flex-col gap-space-lg overflow-hidden">
            <div className="absolute -top-12 -right-12 w-64 h-64 rounded-full bg-primary/10 blur-[80px] pointer-events-none"></div>
            <div className="absolute top-80 -left-16 w-56 h-56 rounded-full bg-secondary-container/20 blur-[72px] pointer-events-none"></div>

            {/* 1. BỘ LỌC & THỐNG KÊ TỔNG QUAN */}
            <section className="flex flex-col gap-space-md">
              {/* Master Progress Ring Card */}
              <div className="relative overflow-hidden rounded-xl bg-surface-container p-space-md shadow-[0_6px_20px_rgba(15,23,42,0.06)] border border-outline-variant/40">
                <div className="absolute top-0 right-0 w-36 h-36 bg-gradient-to-bl from-primary/15 to-transparent rounded-bl-full pointer-events-none"></div>
                <div className="flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="font-label-sm text-label-sm text-primary uppercase tracking-wider">
                      Hành trình {currentYear}
                    </span>
                    <h2 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface mt-0.5">
                      Tiến Trình Cá Nhân
                    </h2>
                    {goals.length > 0 ? (
                      <p className="font-body-sm text-body-sm text-on-surface-variant mt-space-xs">
                        <span className="font-label-numeric text-label-numeric text-primary font-semibold">
                          {onTrackCount}
                        </span>
                        &nbsp;/
                        <span className="font-label-numeric text-label-numeric text-on-surface">
                          {goals.length}
                        </span>{' '}
                        mục tiêu theo đúng kế hoạch
                      </p>
                    ) : (
                      <p className="font-body-sm text-body-sm text-on-surface-variant mt-space-xs">
                        Chưa có mục tiêu nào được tạo
                      </p>
                    )}
                  </div>
                  {/* Circular SVG Radial Gauge */}
                  <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 72 72">
                      <circle
                        className="text-surface-container-high"
                        cx="36"
                        cy="36"
                        fill="transparent"
                        r="28"
                        stroke="currentColor"
                        strokeWidth="6"
                      ></circle>
                      <circle
                        className="text-primary transition-all duration-700 ease-out"
                        cx="36"
                        cy="36"
                        fill="transparent"
                        r="28"
                        stroke="currentColor"
                        strokeDasharray="175.9"
                        strokeDashoffset={dashOffset}
                        strokeLinecap="round"
                        strokeWidth="6.5"
                      ></circle>
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span
                        className="font-display-lg-mobile text-display-lg-mobile text-primary leading-none"
                        style={{ fontSize: '19px', lineHeight: '20px' }}
                      >
                        {avgPercent}
                        <span className="font-body-sm text-body-sm align-top text-primary">%</span>
                      </span>
                      <span className="font-label-sm text-label-sm text-on-surface-variant scale-90">
                        Tổng thể
                      </span>
                    </div>
                  </div>
                </div>

                {/* 3 Quick Metrics Strip */}
                <div className="grid grid-cols-3 gap-space-xs mt-space-md pt-space-sm bg-surface-container-low/70 rounded-lg p-space-xs">
                  <div className="flex flex-col items-center justify-center py-space-xs text-center">
                    <div className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
                      <span className="font-headline-sm text-headline-sm text-on-surface">{inProgressCount}</span>
                    </div>
                    <span className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                      Đang làm
                    </span>
                  </div>
                  <div className="flex flex-col items-center justify-center py-space-xs text-center">
                    <div className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-tertiary"></span>
                      <span className="font-headline-sm text-headline-sm text-primary">{completedCount}</span>
                    </div>
                    <span className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                      Hoàn thành
                    </span>
                  </div>
                  <div className="flex flex-col items-center justify-center py-space-xs text-center">
                    <div className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-error"></span>
                      <span className="font-headline-sm text-headline-sm text-error">
                        {deficitCount}
                      </span>
                    </div>
                    <span className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                      Chậm nhịp
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Filter Horizontal Scroll */}
              <div className="flex items-center gap-space-xs overflow-x-auto no-scrollbar py-0.5 -mx-margin-mobile px-margin-mobile">
                {FILTER_TABS.map((tab) => {
                  const isActive = activeFilter === tab.key;
                  return (
                    <button
                      className={`filter-btn shrink-0 flex items-center gap-1.5 px-space-md py-1.5 rounded-full font-headline-sm text-headline-sm transition-all ${
                        isActive
                          ? 'bg-primary text-on-primary shadow-[0_4px_16px_rgba(78,222,163,0.3)]'
                          : 'bg-surface-container text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                      }`}
                      key={tab.key}
                      onClick={() => setActiveFilter(tab.key)}
                      type="button"
                    >
                      <span
                        className={`material-symbols-outlined text-[16px] ${
                          isActive ? '' : tab.iconClass
                        }`}
                      >
                        {tab.icon}
                      </span>
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 2. DANH SÁCH MỤC TIÊU */}
            <section className="flex flex-col gap-space-md">
              {filteredGoals.length === 0 ? (
                <div className="p-8 rounded-3xl bg-surface-container/60 border border-outline-variant/20 flex flex-col items-center justify-center text-center gap-3 py-12 animate-fadeIn my-2">
                  <div className="w-16 h-16 rounded-3xl bg-primary/15 text-primary flex items-center justify-center mb-1">
                    <span className="material-symbols-outlined text-[36px]">flag</span>
                  </div>
                  <div className="flex flex-col gap-1 max-w-xs">
                    <h3 className="font-headline-sm text-[16px] font-bold text-on-surface">
                      {searchQuery ? 'Không tìm thấy mục tiêu' : 'Chưa có mục tiêu nào'}
                    </h3>
                    <p className="text-[12px] text-on-surface-variant leading-relaxed">
                      {searchQuery
                        ? 'Thử tìm kiếm với từ khóa khác hoặc chuyển sang tab khác.'
                        : 'Chưa có mục tiêu nào được tạo. Hãy bấm nút bên dưới để bắt đầu đặt mục tiêu mới của bạn!'}
                    </p>
                  </div>
                  {!searchQuery && (
                    <button
                      type="button"
                      onClick={onOpenNewGoal}
                      className="mt-2 px-5 py-2.5 rounded-full bg-primary text-on-primary font-headline-sm text-[13px] font-bold shadow-md shadow-primary/20 hover:bg-surface-tint active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px]">add</span>
                      <span>Tạo Mục Tiêu Mới</span>
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {/* SUB-SECTION 1: MỤC TIÊU DÀI HẠN */}
                  {longTermGoals.length > 0 && (
                    <div className="flex flex-col gap-2.5">
                      <div className="flex items-center justify-between px-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[18px] text-primary">
                            flag
                          </span>
                          <h3 className="font-headline-sm text-[15px] text-on-surface">
                            Dài hạn
                          </h3>
                        </div>
                        <span className="font-label-numeric text-[12px] text-on-surface-variant">
                          {longTermGoals.length}
                        </span>
                      </div>

                      {longTermGoals.map((goal) => renderGoalCard(goal))}
                    </div>
                  )}

                  {/* SUB-SECTION 2: MỤC TIÊU NGẮN HẠN */}
                  {shortTermGoals.length > 0 && (
                    <div className="flex flex-col gap-2.5 pt-1">
                      <div className="flex items-center justify-between px-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[18px] text-tertiary">
                            bolt
                          </span>
                          <h3 className="font-headline-sm text-[15px] text-on-surface">
                            Ngắn hạn
                          </h3>
                        </div>
                        <span className="font-label-numeric text-[12px] text-on-surface-variant">
                          {shortTermGoals.length}
                        </span>
                      </div>

                      {shortTermGoals.map((goal) => renderGoalCard(goal))}
                    </div>
                  )}
                </>
              )}
            </section>
          </div>

          {/* 5. NÚT THAO TÁC NỔI CÔNG THÁI HỌC (Ẩn khi đang mở chi tiết mục tiêu hoặc chỉnh sửa 2 kỳ) */}
          {!selectedGoalForDetail && !selectedTwoPhaseGoal && (
            <div className="fixed bottom-20 right-4 z-[60] pointer-events-none">
              <button
                aria-label="Tạo Mục Tiêu Mới"
                className="pointer-events-auto flex items-center gap-space-xs px-space-lg py-3 rounded-full bg-primary text-on-primary font-headline-sm text-headline-sm shadow-[0_8px_28px_rgba(78,222,163,0.45)] hover:shadow-[0_12px_36px_rgba(78,222,163,0.6)] active:scale-95 transition-all"
                id="fabNewGoal"
                onClick={onOpenNewGoal}
                type="button"
              >
                <span className="material-symbols-outlined text-[20px]">add</span>
                <span>Mục Tiêu Mới</span>
              </button>
            </div>
          )}
        </div>
      </main>

      {/* Bottom Navigation Bar */}
      <MobileBottomNav />

      {/* Goal Detail Modal (Connected Tasks & Finance) */}
      {selectedGoalForDetail && (
        <GoalDetailModal
          goal={selectedGoalForDetail}
          onClose={() => {
            setSelectedGoalForDetail(null);
            refreshConnectedData();
          }}
          onOpenTwoPhaseModal={(g) => setSelectedTwoPhaseGoal(g)}
          onShowToast={onShowToast}
          onUpdateGoal={(updated) => {
            setSelectedGoalForDetail(updated);
            refreshConnectedData();
            if (onUpdateGoal) onUpdateGoal(updated);
          }}
        />
      )}

      {/* Two-Phase Goal Modal (Smart 2-Phase Rebalancer) */}
      {selectedTwoPhaseGoal && (
        <TwoPhaseGoalModal
          goal={selectedTwoPhaseGoal}
          onClose={() => setSelectedTwoPhaseGoal(null)}
          onApplyAdjustment={(updatedGoal, autoCreateTasks) => {
            if (onUpdateGoal) {
              onUpdateGoal(updatedGoal, autoCreateTasks);
            }
          }}
          onShowToast={onShowToast}
        />
      )}
    </div>
  );
}

