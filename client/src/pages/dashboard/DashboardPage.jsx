import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate, useOutletContext } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import MobileBottomNav from '../../components/layout/MobileBottomNav';

const formatVND = (val) => new Intl.NumberFormat('vi-VN').format(val || 0);

const formatCompact = (val) => {
  const n = Math.abs(val || 0);
  if (n >= 1000000000) return (n / 1000000000).toFixed(1) + 'B';
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
  if (n >= 1000) return Math.round(n / 1000) + 'k';
  return String(n);
};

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

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const outletCtx = useOutletContext();

  const [todayTasks, setTodayTasks] = useState(() => {
    try {
      const s = localStorage.getItem('lifehub_user_tasks');
      if (s) {
        const parsed = JSON.parse(s);
        if (Array.isArray(parsed)) {
          return dedupeById(
            parsed.filter(
              (t) =>
                t &&
                t.id &&
                !t.isMock &&
                !t.isSample &&
                !String(t.id).startsWith('dt_') &&
                !String(t.id).startsWith('ov_') &&
                !String(t.id).startsWith('sch_') &&
                !String(t.id).startsWith('mock_')
            )
          );
        }
      }
    } catch {}
    return [];
  });

  const [dashGoals, setDashGoals] = useState(() => {
    try {
      const s = localStorage.getItem('lifehub_user_goals');
      if (s) {
        const parsed = JSON.parse(s);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (g) =>
              g &&
              g.id &&
              !g.isMock &&
              !g.isSample &&
              !String(g.id).startsWith('dg_') &&
              !String(g.id).startsWith('goal_long_') &&
              !String(g.id).startsWith('goal_short_') &&
              !String(g.id).startsWith('mock_')
          );
        }
      }
    } catch {}
    return [];
  });

  const [userTransactions, setUserTransactions] = useState(() => {
    try {
      const s = localStorage.getItem('lifehub_user_transactions');
      return s ? dedupeById(JSON.parse(s)) : [];
    } catch {
      return [];
    }
  });

  // Sync latest transactions from backend so Dashboard & Finance always match 100%
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const txRes = await api.get('/finance/transactions?limit=200');
        if (mounted && txRes?.success && Array.isArray(txRes.data)) {
          const apiTxs = txRes.data;
          let localGoalTxs = [];
          try {
            const cached = localStorage.getItem('lifehub_user_transactions');
            if (cached) {
              const parsed = JSON.parse(cached);
              if (Array.isArray(parsed)) {
                const apiIds = new Set(apiTxs.map((t) => String(t.id)));
                localGoalTxs = parsed.filter(
                  (t) => t && String(t.id).startsWith('tx_goal_') && !apiIds.has(String(t.id))
                );
              }
            }
          } catch {}
          const merged = dedupeById([...localGoalTxs, ...apiTxs]);
          setUserTransactions(merged);
          try {
            localStorage.setItem('lifehub_user_transactions', JSON.stringify(merged));
          } catch {}
        }
      } catch {
        // Offline / localStorage fallback
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const [dashReminders] = useState(() => {
    try {
      const s = localStorage.getItem('lifehub_user_reminders');
      if (s) {
        const parsed = JSON.parse(s);
        if (Array.isArray(parsed)) {
          return dedupeById(
            parsed.filter(
              (r) => r && r.id && !r.isMock && !r.isSample && !/^rem-\d{1,2}$/.test(String(r.id))
            )
          );
        }
      }
    } catch {}
    return [];
  });

  const [dashSchedules] = useState(() => {
    try {
      const s = localStorage.getItem('lifehub_user_calendar_schedules');
      if (s) {
        const parsed = JSON.parse(s);
        if (Array.isArray(parsed)) {
          return dedupeById(
            parsed.filter(
              (sc) => sc && sc.id && !sc.isMock && !sc.isSample && !/^sch-\d{1,2}$/.test(String(sc.id))
            )
          );
        }
      }
    } catch {}
    return [];
  });

  const activeReminders = dashReminders.filter((r) => r.enabled !== false);

  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem('lifehub_user_tasks', JSON.stringify(todayTasks));
    } catch {}
  }, [todayTasks]);

  const triggerToast = (msg) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg('');
    }, 2200);
  };

  const toggleTask = (id) => {
    setTodayTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const nextDone = !(t.done || t.status === 'completed');
        triggerToast(nextDone ? `Đã hoàn thành: ${t.title}` : `Mở lại: ${t.title}`);
        return {
          ...t,
          done: nextDone,
          status: nextDone ? 'completed' : 'pending',
          progress: nextDone ? 100 : 0,
          completedTime: nextDone ? 'Đã xong' : undefined
        };
      })
    );
  };

  const displayName = user?.name ? user.name.split(' ').slice(-1)[0] : 'bạn';
  const avatarInitial = (displayName[0] || 'U').toUpperCase();

  const completedTodayCount = todayTasks.filter((t) => t.done || t.status === 'completed').length;
  const totalTodayCount = todayTasks.length;
  const taskPercent = totalTodayCount > 0 ? Math.round((completedTodayCount / totalTodayCount) * 100) : 0;

  const today = new Date();
  const currentDateFormatted = today.toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });

  const txTotalIncome = userTransactions
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + (parseFloat(t.amount) || 0), 0);
  const txTotalExpense = userTransactions
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + (parseFloat(t.amount) || 0), 0);
  const netWorth = txTotalIncome - txTotalExpense;
  const financeSpentPct =
    txTotalIncome > 0
      ? Math.min(100, Math.round((txTotalExpense / txTotalIncome) * 100))
      : 0;

  const activeGoalsCount = dashGoals.length;
  const goalsAvgPct =
    activeGoalsCount > 0
      ? Math.round(
          dashGoals.reduce((sum, g) => {
            const cur = parseFloat(g.currentValue ?? g.current ?? 0) || 0;
            const tgt = parseFloat(g.targetValue ?? g.target ?? 1) || 1;
            return sum + Math.min(100, (cur / tgt) * 100);
          }, 0) / activeGoalsCount
        )
      : 0;

  const overallScore =
    totalTodayCount > 0 ? taskPercent : activeGoalsCount > 0 ? goalsAvgPct : 0;
  const ringCircumference = 201;
  const ringOffset = ringCircumference - (overallScore / 100) * ringCircumference;

  return (
    <div className="velox-tasks bg-surface text-on-surface font-body-md text-body-md flex flex-col min-h-screen w-full select-none">
      {/* Top Sticky Header */}
      <header className="sticky top-0 w-full z-40 pt-safe bg-surface/90 backdrop-blur-xl border-b border-outline-variant/20">
        <div className="h-16 px-margin-mobile flex items-center justify-between max-w-2xl mx-auto">
          <div className="flex items-center gap-3 min-w-0">
            <button
              aria-label="Mở menu"
              className="md:hidden w-10 h-10 -ml-2 rounded-xl flex items-center justify-center text-on-surface hover:text-primary active:scale-95 transition-all bg-transparent border-0 outline-none p-0 shrink-0"
              onClick={outletCtx?.openSidebar}
              type="button"
            >
              <span className="material-symbols-outlined text-[24px]">menu</span>
            </button>

            <Link
              to="/profile"
              className="relative shrink-0 block group active:scale-95 transition-transform"
              title="Xem hồ sơ tài khoản"
              aria-label="Xem hồ sơ tài khoản"
            >
              <img
                src={user?.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120'}
                alt={user?.name || displayName}
                className="w-10 h-10 rounded-2xl object-cover border-2 border-primary/50 group-hover:border-primary shadow-[0_4px_14px_rgba(78,222,163,0.3)] transition-all"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120';
                }}
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-primary ring-2 ring-surface"></span>
            </Link>

            <div className="flex flex-col min-w-0">
              <h1 className="font-headline-sm text-[16px] text-on-surface font-bold truncate leading-tight">
                Chào {displayName} 👋
              </h1>
              <span className="font-label-sm text-[11px] text-on-surface-variant mt-0.5">
                {currentDateFormatted}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-400 font-label-numeric text-[12px] font-bold">
              <span
                className="material-symbols-outlined text-[15px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                local_fire_department
              </span>
              1 ngày
            </div>
            <button
              aria-label="Thông báo"
              className="relative w-10 h-10 flex items-center justify-center rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors"
              onClick={() => triggerToast('Không có thông báo mới')}
              type="button"
            >
              <span className="material-symbols-outlined text-[20px]">notifications</span>
            </button>
          </div>
        </div>
      </header>

      {/* Interactive Toast */}
      <div
        className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none transition-all duration-300 flex items-center gap-2 px-4 py-2 rounded-full bg-primary text-on-primary font-headline-sm text-[13px] shadow-[0_12px_32px_rgba(78,222,163,0.45)] ${
          toastMsg ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
        }`}
      >
        <span className="material-symbols-outlined text-[17px]">check_circle</span>
        <span className="whitespace-nowrap">{toastMsg}</span>
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative w-full px-margin-mobile pt-3 pb-28 bg-surface max-w-2xl mx-auto overflow-hidden">
        {/* Ambient Glow Backdrops */}
        <div className="absolute -top-10 -right-12 w-60 h-60 rounded-full bg-primary/12 blur-[80px] pointer-events-none"></div>
        <div className="absolute top-72 -left-16 w-56 h-56 rounded-full bg-blue-500/10 blur-[80px] pointer-events-none"></div>

        <div className="flex flex-col w-full gap-4 relative z-10">
          {/* 1. HERO CARD: ĐIỂM NHỊP ĐỘ & 3 TRỤ CỘT NỔI BẬT */}
          <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-surface-container-high via-surface-container to-surface-container-low p-4 shadow-[0_12px_32px_rgba(0,0,0,0.45)] border border-primary/25 flex flex-col gap-4">
            <div className="absolute -top-12 -right-12 w-36 h-36 rounded-full bg-primary/15 blur-2xl pointer-events-none"></div>

            <div className="flex items-center justify-between gap-4">
              <div className="flex flex-col">
                <span className="inline-flex items-center gap-1 text-primary font-label-sm text-[11px] uppercase tracking-wider font-semibold">
                  <span className="material-symbols-outlined text-[14px]">bolt</span>
                  Hiệu suất hôm nay
                </span>
                <h2 className="font-headline-lg-mobile text-[22px] font-bold text-on-surface mt-1 leading-tight">
                  {overallScore > 0 ? 'Nhịp độ rất tốt!' : 'Sẵn sàng khởi động!'}
                </h2>
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="px-2 py-0.5 rounded-md bg-primary/15 text-primary font-label-numeric text-[11px] font-semibold">
                    {overallScore}% hoàn tất
                  </span>
                  <span className="text-[12px] text-on-surface-variant">
                    Còn {Math.max(0, totalTodayCount - completedTodayCount)} việc
                  </span>
                </div>
              </div>

              {/* Glowing Radial Gauge */}
              <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 76 76">
                  <circle
                    className="text-surface-container-highest"
                    cx="38"
                    cy="38"
                    fill="transparent"
                    r="32"
                    stroke="currentColor"
                    strokeWidth="6.5"
                  />
                  <circle
                    className="text-primary transition-all duration-700 ease-out drop-shadow-[0_0_6px_rgba(78,222,163,0.55)]"
                    cx="38"
                    cy="38"
                    fill="transparent"
                    r="32"
                    stroke="currentColor"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    strokeLinecap="round"
                    strokeWidth="6.5"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-label-numeric text-[18px] font-bold text-primary leading-none">
                    {overallScore}%
                  </span>
                  <span className="font-label-sm text-[9px] text-on-surface-variant mt-0.5">
                    Tổng điểm
                  </span>
                </div>
              </div>
            </div>

            {/* 3 Color-Coded Pillar Cards */}
            <div className="grid grid-cols-3 gap-2.5">
              {/* Công việc - Emerald */}
              <Link
                className="p-3 rounded-xl bg-surface-container-lowest/80 hover:bg-surface-container-high border border-primary/20 transition-all active:scale-95 flex flex-col gap-1.5"
                to="/tasks"
              >
                <div className="flex items-center justify-between">
                  <div className="w-7 h-7 rounded-lg bg-primary/15 text-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-[16px]">task_alt</span>
                  </div>
                  <span className="font-label-numeric text-[11px] font-bold text-primary">
                    {taskPercent}%
                  </span>
                </div>
                <div className="mt-0.5">
                  <div className="font-label-numeric text-[15px] font-bold text-on-surface leading-tight">
                    {completedTodayCount}/{totalTodayCount}
                  </div>
                  <span className="font-body-sm text-[11px] text-on-surface-variant">
                    Công việc
                  </span>
                </div>
              </Link>

              {/* Tài chính - Blue */}
              <Link
                className="p-3 rounded-xl bg-surface-container-lowest/80 hover:bg-surface-container-high border border-blue-500/20 transition-all active:scale-95 flex flex-col gap-1.5"
                to="/finance"
              >
                <div className="flex items-center justify-between">
                  <div className="w-7 h-7 rounded-lg bg-blue-500/15 text-blue-400 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[16px]">
                      account_balance_wallet
                    </span>
                  </div>
                  <span className="font-label-numeric text-[11px] font-bold text-blue-400">
                    {financeSpentPct}%
                  </span>
                </div>
                <div className="mt-0.5">
                  <div className="font-label-numeric text-[15px] font-bold text-on-surface leading-tight">
                    {formatCompact(txTotalExpense)}
                  </div>
                  <span className="font-body-sm text-[11px] text-on-surface-variant">
                    Chi tiêu
                  </span>
                </div>
              </Link>

              {/* Mục tiêu - Purple */}
              <Link
                className="p-3 rounded-xl bg-surface-container-lowest/80 hover:bg-surface-container-high border border-purple-500/20 transition-all active:scale-95 flex flex-col gap-1.5"
                to="/goals"
              >
                <div className="flex items-center justify-between">
                  <div className="w-7 h-7 rounded-lg bg-purple-500/15 text-purple-400 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[16px]">flag</span>
                  </div>
                  <span className="font-label-numeric text-[11px] font-bold text-purple-400">
                    {goalsAvgPct}%
                  </span>
                </div>
                <div className="mt-0.5">
                  <div className="font-label-numeric text-[15px] font-bold text-on-surface leading-tight">
                    {activeGoalsCount} mục tiêu
                  </div>
                  <span className="font-body-sm text-[11px] text-on-surface-variant">
                    Đang chạy
                  </span>
                </div>
              </Link>
            </div>
          </section>

          {/* 2. THANH THAO TÁC NHANH 1 CHẠM (4 NÚT NỔI BẬT) */}
          <section className="grid grid-cols-4 gap-2">
            <button
              className="p-2.5 rounded-2xl bg-surface-container hover:bg-surface-container-high border border-outline-variant/20 flex flex-col items-center justify-center gap-1.5 active:scale-95 transition-all shadow-sm"
              onClick={() => navigate('/tasks?view=new-task')}
              type="button"
            >
              <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]">add_task</span>
              </div>
              <span className="font-headline-sm text-[11px] text-on-surface">Thêm việc</span>
            </button>

            <button
              className="p-2.5 rounded-2xl bg-surface-container hover:bg-surface-container-high border border-outline-variant/20 flex flex-col items-center justify-center gap-1.5 active:scale-95 transition-all shadow-sm"
              onClick={() => navigate('/finance')}
              type="button"
            >
              <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-400 flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]">add_card</span>
              </div>
              <span className="font-headline-sm text-[11px] text-on-surface">Ghi tiêu</span>
            </button>

            <button
              className="p-2.5 rounded-2xl bg-surface-container hover:bg-surface-container-high border border-outline-variant/20 flex flex-col items-center justify-center gap-1.5 active:scale-95 transition-all shadow-sm"
              onClick={() => navigate('/goals?view=new-goal')}
              type="button"
            >
              <div className="w-9 h-9 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]">track_changes</span>
              </div>
              <span className="font-headline-sm text-[11px] text-on-surface">Mục tiêu</span>
            </button>

            <button
              className="p-2.5 rounded-2xl bg-surface-container hover:bg-surface-container-high border border-outline-variant/20 flex flex-col items-center justify-center gap-1.5 active:scale-95 transition-all shadow-sm"
              onClick={() => navigate('/calendar')}
              type="button"
            >
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]">calendar_month</span>
              </div>
              <span className="font-headline-sm text-[11px] text-on-surface">Lịch biểu</span>
            </button>
          </section>

          {/* 3. TÀI CHÍNH NỔI BẬT */}
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between px-0.5">
              <div className="flex items-center gap-2">
                <span className="w-2 h-4 rounded-full bg-blue-400"></span>
                <h2 className="font-headline-sm text-[16px] text-on-surface font-bold">
                  {`Tài chính tháng ${today.getMonth() + 1}`}
                </h2>
              </div>
              <Link
                className="flex items-center gap-0.5 font-label-sm text-[12px] text-blue-400 font-semibold"
                to="/finance"
              >
                Ví &amp; Báo cáo
                <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              </Link>
            </div>

            <div
              className="p-4 rounded-2xl bg-surface-container border border-blue-500/20 flex flex-col gap-3.5 shadow-md cursor-pointer hover:bg-surface-container-high/50 transition-colors"
              onClick={() => navigate('/finance')}
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-label-sm text-[11px] text-on-surface-variant uppercase tracking-wider">
                    Tổng tài sản ròng
                  </span>
                  <div className="font-display-lg-mobile text-[24px] font-bold text-on-surface leading-tight mt-0.5">
                    {formatVND(netWorth)}{' '}
                    <span className="text-[13px] font-normal text-on-surface-variant">đ</span>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/15 text-primary font-label-numeric text-[12px] font-bold">
                  <span className="material-symbols-outlined text-[15px]">trending_up</span>
                  {netWorth >= 0 ? 'Ổn định' : 'Cần chú ý'}
                </span>
              </div>

              {/* 2 Ô Thu / Chi đối xứng nổi bật */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-2.5 rounded-xl bg-surface-container-low border border-primary/20 flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[18px]">south_west</span>
                  </div>
                  <div className="min-w-0">
                    <span className="font-label-sm text-[10px] text-on-surface-variant block">
                      Thu nhập
                    </span>
                    <span className="font-label-numeric text-[13px] font-bold text-primary truncate block">
                      +{formatCompact(txTotalIncome)}
                    </span>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-surface-container-low border border-amber-500/20 flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[18px]">north_east</span>
                  </div>
                  <div className="min-w-0">
                    <span className="font-label-sm text-[10px] text-on-surface-variant block">
                      Đã chi ({financeSpentPct}%)
                    </span>
                    <span className="font-label-numeric text-[13px] font-bold text-amber-400 truncate block">
                      -{formatCompact(txTotalExpense)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 4. MỤC TIÊU TRỌNG TÂM */}
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between px-0.5">
              <div className="flex items-center gap-2">
                <span className="w-2 h-4 rounded-full bg-purple-400"></span>
                <h2 className="font-headline-sm text-[16px] text-on-surface font-bold">
                  Mục tiêu trọng tâm
                </h2>
              </div>
              <Link
                className="flex items-center gap-0.5 font-label-sm text-[12px] text-purple-400 font-semibold"
                to="/goals"
              >
                Tất cả
                <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {dashGoals.length > 0 ? (
                dashGoals.map((g) => {
                  const cur = parseFloat(g.currentValue ?? g.current ?? 0) || 0;
                  const tgt = parseFloat(g.targetValue ?? g.target ?? 1) || 1;
                  const pct = Math.min(100, Math.round((cur / tgt) * 100));
                  const accentText = pct >= 80 ? 'text-primary' : 'text-amber-400';
                  const accentBg = pct >= 80 ? 'bg-primary/15' : 'bg-amber-500/15';
                  const accentBorder = pct >= 80 ? 'border-l-primary' : 'border-l-amber-400';
                  const barColor = pct >= 80
                    ? 'bg-gradient-to-r from-secondary-container via-primary to-primary-fixed'
                    : 'bg-gradient-to-r from-amber-600 to-amber-400';

                  return (
                    <div
                      className={`p-3.5 rounded-2xl bg-surface-container border border-outline-variant/20 border-l-[3px] ${accentBorder} flex flex-col gap-2.5 shadow-md cursor-pointer hover:bg-surface-container-high/50 transition-colors`}
                      key={g.id}
                      onClick={() => navigate('/goals')}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-xl ${accentBg} ${accentText} flex items-center justify-center shrink-0`}
                          >
                            <span className="material-symbols-outlined text-[20px]">{g.icon || 'flag'}</span>
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-headline-sm text-[14px] text-on-surface font-semibold truncate">
                              {g.title}
                            </h4>
                            <span className="font-label-numeric text-[12px] text-on-surface-variant">
                              <strong className="text-on-surface">{cur}</strong> / {tgt}{' '}
                              {g.unit || ''}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`font-label-numeric text-[16px] font-bold ${accentText}`}>
                            {pct}%
                          </span>
                        </div>
                      </div>

                      <div className="w-full h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
                        <div
                          className={`h-full rounded-full ${barColor} transition-all duration-500`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="flex flex-col items-center justify-center p-6 rounded-2xl bg-surface-container text-center gap-2">
                  <div className="w-10 h-10 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface-variant">
                    <span className="material-symbols-outlined text-[20px]">flag</span>
                  </div>
                  <span className="font-body-md text-on-surface font-medium">Chưa có mục tiêu trọng tâm</span>
                  <span className="font-body-sm text-on-surface-variant text-xs">Tạo mục tiêu để theo dõi và duy trì kỷ luật bản thân</span>
                  <button
                    onClick={() => navigate('/goals?view=new-goal')}
                    className="mt-1 px-4 py-1.5 rounded-full bg-primary text-on-primary font-label-sm text-xs font-semibold hover:brightness-110 transition-all"
                    type="button"
                  >
                    + Tạo mục tiêu mới
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* 5A. NHẮC NHỞ SẮP TỚI */}
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between px-0.5">
              <div className="flex items-center gap-2">
                <span className="w-2 h-4 rounded-full bg-rose-500"></span>
                <h2 className="font-headline-sm text-[16px] text-on-surface font-bold">
                  Nhắc nhở sắp tới
                </h2>
              </div>
              <Link
                className="flex items-center gap-0.5 font-label-sm text-[12px] text-rose-500 font-semibold"
                to="/reminders"
              >
                Tất cả ({activeReminders.length})
                <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              </Link>
            </div>

            <div className="flex flex-col gap-2">
              {activeReminders.length > 0 ? (
                activeReminders.slice(0, 3).map((rem) => (
                  <div
                    className="flex items-center justify-between p-3.5 rounded-2xl bg-surface-container border border-outline-variant/40 border-l-[3px] border-l-rose-500 shadow-sm cursor-pointer hover:bg-surface-container-high/50 transition-all active:scale-[0.99]"
                    key={rem.id}
                    onClick={() => navigate('/reminders')}
                  >
                    <div className="flex items-center gap-3 min-w-0 pr-2">
                      <div className="w-9 h-9 rounded-xl bg-rose-500/12 text-rose-500 flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[18px]">
                          {rem.urgent ? 'notifications_active' : 'alarm'}
                        </span>
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-headline-sm text-[14px] text-on-surface font-semibold truncate">
                          {rem.title}
                        </span>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-on-surface-variant">
                          <span className="font-label-numeric text-rose-600 font-semibold">
                            {rem.time || 'Trong ngày'}
                          </span>
                          <span>• {rem.dayLabel || rem.category || 'Nhắc nhở'}</span>
                        </div>
                      </div>
                    </div>

                    {rem.urgent && (
                      <span className="font-label-sm text-[10px] px-2 py-0.5 rounded-md font-bold bg-rose-500/15 text-rose-600 shrink-0">
                        Gấp
                      </span>
                    )}
                  </div>
                ))
              ) : (
                <div
                  className="flex items-center justify-between p-4 rounded-2xl bg-surface-container border border-outline-variant/40 cursor-pointer hover:bg-surface-container-high/50 transition-colors"
                  onClick={() => navigate('/reminders')}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-rose-500/12 text-rose-500 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[18px]">notifications_none</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="font-body-md text-on-surface font-medium">Chưa có nhắc nhở nào</span>
                      <span className="font-body-sm text-on-surface-variant text-xs">Chạm để hẹn giờ nhắc nhở quan trọng</span>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-rose-500/12 text-rose-600 font-label-sm text-xs font-semibold shrink-0">
                    + Tạo
                  </span>
                </div>
              )}
            </div>
          </section>

          {/* 5B. LỊCH TRÌNH SẮP TỚI */}
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between px-0.5">
              <div className="flex items-center gap-2">
                <span className="w-2 h-4 rounded-full bg-amber-500"></span>
                <h2 className="font-headline-sm text-[16px] text-on-surface font-bold">
                  Lịch trình
                </h2>
              </div>
              <Link
                className="flex items-center gap-0.5 font-label-sm text-[12px] text-amber-600 font-semibold"
                to="/calendar"
              >
                Xem lịch ({dashSchedules.length})
                <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              </Link>
            </div>

            <div className="flex flex-col gap-2">
              {dashSchedules.length > 0 ? (
                dashSchedules.slice(0, 3).map((sc) => (
                  <div
                    className="flex items-center justify-between p-3.5 rounded-2xl bg-surface-container border border-outline-variant/40 border-l-[3px] border-l-amber-500 shadow-sm cursor-pointer hover:bg-surface-container-high/50 transition-all active:scale-[0.99]"
                    key={sc.id}
                    onClick={() => navigate('/calendar')}
                  >
                    <div className="flex items-center gap-3 min-w-0 pr-2">
                      <div className="w-9 h-9 rounded-xl bg-amber-500/12 text-amber-600 flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[18px]">event</span>
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-headline-sm text-[14px] text-on-surface font-semibold truncate">
                          {sc.title}
                        </span>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-on-surface-variant truncate">
                          <span className="font-label-numeric text-amber-600 font-semibold shrink-0">
                            {sc.startTime && sc.endTime ? `${sc.startTime} - ${sc.endTime}` : sc.startTime || 'Trong ngày'}
                          </span>
                          {sc.location && <span className="truncate">• {sc.location}</span>}
                        </div>
                      </div>
                    </div>

                    <span className="font-label-sm text-[10px] px-2 py-0.5 rounded-md font-semibold bg-amber-500/12 text-amber-700 shrink-0">
                      {sc.category || 'Sự kiện'}
                    </span>
                  </div>
                ))
              ) : (
                <div
                  className="flex items-center justify-between p-4 rounded-2xl bg-surface-container border border-outline-variant/40 cursor-pointer hover:bg-surface-container-high/50 transition-colors"
                  onClick={() => navigate('/calendar')}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-amber-500/12 text-amber-600 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[18px]">calendar_month</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="font-body-md text-on-surface font-medium">Chưa có lịch trình nào</span>
                      <span className="font-body-sm text-on-surface-variant text-xs">Lên lịch cuộc hẹn &amp; sự kiện của bạn</span>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-amber-500/12 text-amber-700 font-label-sm text-xs font-semibold shrink-0">
                    + Thêm
                  </span>
                </div>
              )}
            </div>
          </section>

          {/* 5C. TIỆN ÍCH KHÁC (GHI CHÚ & BÁO CÁO) */}
          <section className="grid grid-cols-2 gap-2.5 pb-2">
            <div
              className="p-3.5 rounded-2xl bg-surface-container border border-outline-variant/40 shadow-sm flex items-center gap-3 cursor-pointer hover:bg-surface-container-high/50 active:scale-[0.98] transition-all"
              onClick={() => navigate('/notes')}
            >
              <div className="w-10 h-10 rounded-xl bg-teal-500/12 text-teal-600 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">sticky_note_2</span>
              </div>
              <div className="min-w-0">
                <span className="font-headline-sm text-[13px] text-on-surface font-bold block truncate">
                  Ghi chú
                </span>
                <span className="text-[11px] text-on-surface-variant block truncate">
                  Lưu ý &amp; ý tưởng
                </span>
              </div>
            </div>

            <div
              className="p-3.5 rounded-2xl bg-surface-container border border-outline-variant/40 shadow-sm flex items-center gap-3 cursor-pointer hover:bg-surface-container-high/50 active:scale-[0.98] transition-all"
              onClick={() => navigate('/reports')}
            >
              <div className="w-10 h-10 rounded-xl bg-indigo-500/12 text-indigo-600 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">bar_chart</span>
              </div>
              <div className="min-w-0">
                <span className="font-headline-sm text-[13px] text-on-surface font-bold block truncate">
                  Báo cáo
                </span>
                <span className="text-[11px] text-on-surface-variant block truncate">
                  Thống kê tiến độ
                </span>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Bottom Navigation Bar */}
      <MobileBottomNav />
    </div>
  );
}

