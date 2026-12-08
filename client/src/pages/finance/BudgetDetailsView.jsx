import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';

export default function BudgetDetailsView({
  onBack,
  onAddExpense,
  budgets = [],
  analytics = {},
  transactions = []
}) {
  const navigate = useNavigate();
  const now = new Date();
  const toIsoDate = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const [filterMode, setFilterMode] = useState('month'); // 'month' | 'day'
  const [selectedDateIso, setSelectedDateIso] = useState(() => toIsoDate(now));
  const [isEditingLimit, setIsEditingLimit] = useState(false);

  const selectedDateObj = (() => {
    const [y, m, d] = (selectedDateIso || toIsoDate(now)).split('-').map(Number);
    return new Date(y || now.getFullYear(), (m || now.getMonth() + 1) - 1, d || now.getDate());
  })();
  const selYear = selectedDateObj.getFullYear();
  const selMonth = selectedDateObj.getMonth() + 1;
  const selMonthKey = `${selYear}-${String(selMonth).padStart(2, '0')}`;
  const selDayDisplay = `${String(selectedDateObj.getDate()).padStart(2, '0')}/${String(selMonth).padStart(2, '0')}/${selYear}`;

  const shiftPeriod = (delta) => {
    const next = new Date(selectedDateObj);
    if (filterMode === 'day') {
      next.setDate(next.getDate() + delta);
    } else {
      next.setMonth(next.getMonth() + delta);
    }
    setSelectedDateIso(toIsoDate(next));
  };

  const formatVND = (val) => new Intl.NumberFormat('vi-VN').format(Math.round(val || 0));
  const formatCompact = (val) => {
    const n = Math.abs(val || 0);
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
    if (n >= 1000) return `${Math.round(n / 1000)}k`;
    return `${Math.round(n)}đ`;
  };

  // Filter transactions by selected month or specific day
  const periodTransactions = transactions.filter((t) => {
    const dStr = String(t.date || t.created_at || '');
    if (filterMode === 'day') return dStr.startsWith(selectedDateIso);
    return dStr.startsWith(selMonthKey);
  });

  const periodIncome = periodTransactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);
  const periodExpense = periodTransactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);

  // Derive from real backend budgets or period transactions
  const totalLimit = budgets.reduce((sum, b) => sum + (parseFloat(b.monthly_limit || b.amount || b.limit) || 0), 0);
  const isCurrentMonth = selMonthKey === `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const budgetSpentSum = budgets.reduce((sum, b) => sum + (parseFloat(b.spent || b.spent_amount) || 0), 0);
  const totalSpent =
    filterMode === 'day'
      ? periodExpense
      : periodExpense > 0
      ? periodExpense
      : isCurrentMonth
      ? budgetSpentSum || analytics?.totalExpense || 0
      : 0;

  const remaining = Math.max(0, totalLimit - totalSpent);
  const spentPercent = totalLimit > 0 ? Math.min(100, Math.round((totalSpent / totalLimit) * 100)) : 0;
  const remainingPercent = 100 - spentPercent;

  // Days in selected month calculation
  const lastDay = new Date(selYear, selMonth, 0).getDate();
  const daysRemaining = isCurrentMonth ? Math.max(1, lastDay - now.getDate()) : lastDay;
  const dailyBudget = totalLimit > 0 ? Math.round(remaining / daysRemaining) : 0;

  // Dynamic 50/30/20 breakdown from real period income & expenses
  const baseForRule = totalLimit > 0 ? totalLimit : periodIncome;
  const needsLimit = Math.round(baseForRule * 0.5);
  const wantsLimit = Math.round(baseForRule * 0.3);
  const savingsLimit = Math.round(baseForRule * 0.2);

  const needsSpent = periodTransactions
    .filter((t) => t.type === 'expense' && t.budget_type !== 'wants')
    .reduce((s, t) => s + (parseFloat(t.amount) || 0), 0);
  const wantsSpent = periodTransactions
    .filter((t) => t.type === 'expense' && t.budget_type === 'wants')
    .reduce((s, t) => s + (parseFloat(t.amount) || 0), 0);
  const savingsActual = Math.max(0, periodIncome - periodExpense);

  const needsPct = needsLimit > 0 ? Math.min(100, Math.round((needsSpent / needsLimit) * 100)) : 0;
  const wantsPct = wantsLimit > 0 ? Math.min(100, Math.round((wantsSpent / wantsLimit) * 100)) : 0;
  const savingsPct = savingsLimit > 0 ? Math.min(100, Math.round((savingsActual / savingsLimit) * 100)) : 0;

  const categories = budgets.map((b) => {
    const lim = parseFloat(b.monthly_limit || b.amount || b.limit) || 0;
    const sp = parseFloat(b.spent || b.spent_amount) || 0;
    const pct = lim > 0 ? Math.min(100, Math.round((sp / lim) * 100)) : 0;
    return {
      name: b.category || b.name || 'Hạng mục',
      icon: b.icon || 'category',
      spent: sp,
      limit: lim,
      pct,
      status: pct >= 80 ? 'Sát ngưỡng cảnh báo' : 'Chi tiêu ổn định',
      colorClass: pct >= 80 ? 'bg-error text-error' : 'bg-primary text-primary',
      iconColor: pct >= 80 ? 'text-error' : 'text-primary'
    };
  });

  // Circumference for stroke-dasharray (r = 50 => C = 2 * PI * 50 = 314.15)
  const strokeDashoffset = 314.15 * (1 - spentPercent / 100);

  return (
    <div className="bg-surface font-body-md text-on-surface flex flex-col min-h-screen">
      {/* Header */}
      <header className="fixed top-0 w-full z-50 bg-surface/85 backdrop-blur-xl pt-safe shadow-[0_1px_8px_rgba(0,0,0,0.25)] border-b border-surface-container-high/20">
        <div className="h-16 px-gutter flex items-center justify-between">
          <div className="flex items-center gap-space-sm">
            <button
              aria-label="Quay lại"
              className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-transparent border-0 outline-none text-on-surface hover:text-primary active:scale-95 transition-all p-0"
              onClick={onBack}
              type="button"
            >
              <span className="material-symbols-outlined text-[24px]">arrow_back</span>
            </button>
            <h1 className="font-headline-sm text-headline-sm text-on-surface tracking-tight truncate max-w-[220px] font-semibold">
              Chi Tiết Ngân Sách
            </h1>
          </div>
          <div className="flex items-center gap-space-xs">
            <button
              aria-label="Xuất báo cáo CSV"
              title="Xuất báo cáo giao dịch CSV"
              className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-transparent border-0 outline-none text-on-surface-variant hover:text-on-surface active:scale-95 transition-all p-0"
              type="button"
              onClick={() => {
                api
                  .downloadCsv('/reports/export/csv?type=transactions', 'bao_cao_ngan_sach.csv')
                  .catch((err) => alert(err.message || 'Lỗi xuất báo cáo CSV.'));
              }}
            >
              <span className="material-symbols-outlined text-[20px]">download</span>
            </button>
            <button
              aria-label="Cài đặt hạn mức"
              className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-transparent border-0 outline-none text-on-surface-variant hover:text-on-surface active:scale-95 transition-all p-0"
              type="button"
              onClick={() => setIsEditingLimit(true)}
            >
              <span className="material-symbols-outlined text-[20px]">tune</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shrink-0 ml-space-xs text-on-primary hover:opacity-90 active:scale-95 transition-all cursor-pointer"
              title="Xem hồ sơ cá nhân"
              aria-label="Hồ sơ cá nhân"
            >
              <span className="material-symbols-outlined text-[18px]">person</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex flex-col relative w-full finance-main-content bg-surface min-h-screen">
        <div className="flex flex-col w-full pb-28">
          
          {/* Section 1: Date & Month Picker Navigator */}
          <div className="px-gutter-mobile py-space-sm flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              {/* Toggle Theo tháng / Theo ngày */}
              <div className="flex items-center p-1 bg-surface-container rounded-full border border-outline-variant/40">
                <button
                  type="button"
                  onClick={() => setFilterMode('month')}
                  className={`px-3 py-1 rounded-full text-label-sm font-semibold transition-all ${
                    filterMode === 'month'
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Theo tháng
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode('day')}
                  className={`px-3 py-1 rounded-full text-label-sm font-semibold transition-all ${
                    filterMode === 'day'
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Theo ngày
                </button>
              </div>

              <button
                aria-label="Tùy chỉnh cấu hình"
                className="w-10 h-10 rounded-full bg-surface-container border border-outline-variant/40 flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors p-0 active:scale-90 shrink-0"
                onClick={() => setIsEditingLimit(true)}
                type="button"
              >
                <span className="material-symbols-outlined text-[20px]">tune</span>
              </button>
            </div>

            {/* Interactive Date/Month Selector Bar */}
            <div className="flex items-center justify-between gap-2 p-1.5 bg-surface-container rounded-2xl border border-outline-variant/40 shadow-sm">
              <button
                aria-label="Kỳ trước"
                type="button"
                onClick={() => shiftPeriod(-1)}
                className="w-9 h-9 rounded-xl bg-surface-container-high hover:bg-surface-variant flex items-center justify-center text-on-surface active:scale-95 transition-all shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]">chevron_left</span>
              </button>

              <label className="flex-1 flex items-center justify-center gap-2 py-1.5 px-3 rounded-xl bg-surface-container-low hover:bg-surface-container-high cursor-pointer transition-colors relative">
                <span className="material-symbols-outlined text-[18px] text-primary">calendar_month</span>
                <span className="font-headline-sm text-body-md text-on-surface font-semibold">
                  {filterMode === 'day' ? `Ngày ${selDayDisplay}` : `Tháng ${selMonth}/${selYear}`}
                </span>
                <input
                  aria-label="Chọn ngày tháng"
                  type={filterMode === 'day' ? 'date' : 'month'}
                  value={filterMode === 'day' ? selectedDateIso : selMonthKey}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) return;
                    if (filterMode === 'month') {
                      setSelectedDateIso(`${val}-01`);
                    } else {
                      setSelectedDateIso(val);
                    }
                  }}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                />
              </label>

              <button
                aria-label="Kỳ sau"
                type="button"
                onClick={() => shiftPeriod(1)}
                className="w-9 h-9 rounded-xl bg-surface-container-high hover:bg-surface-variant flex items-center justify-center text-on-surface active:scale-95 transition-all shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]">chevron_right</span>
              </button>
            </div>
          </div>

          {/* Section 2: Main Monthly Budget Ring & Cadence */}
          <div className="px-gutter-mobile pt-space-xs">
            <div className="bg-surface-container rounded-xl p-space-md shadow-md flex flex-col gap-space-md relative overflow-hidden">
              <div className="absolute -top-16 -right-16 w-44 h-44 rounded-full bg-primary/10 blur-3xl pointer-events-none"></div>
              
              <div className="flex items-center justify-between z-10">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse"></span>
                  <span className="font-headline-sm text-body-sm text-on-surface uppercase tracking-wider font-semibold">
                    {filterMode === 'day' ? `CHI TIÊU ${selDayDisplay}` : `HẠN MỨC THÁNG ${selMonth}/${selYear}`}
                  </span>
                </div>
                <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-label-sm">
                  <span className="material-symbols-outlined text-[14px]">verified</span>
                  <span>Tiến độ an toàn</span>
                </div>
              </div>

              {/* Ring visual + Core Numbers */}
              <div className="flex items-center justify-between gap-space-md z-10">
                <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
                  <svg aria-hidden="true" className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                    <circle cx="60" cy="60" fill="none" r="50" stroke="#e2ebe7" strokeWidth="11"></circle>
                    <circle
                      cx="60"
                      cy="60"
                      fill="none"
                      r="50"
                      stroke="#059669"
                      strokeDasharray="314.15"
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                      strokeWidth="11"
                    ></circle>
                    <circle cx="60" cy="60" fill="none" r="39" stroke="#cbd5e1" strokeDasharray="4 4" strokeWidth="2.5"></circle>
                  </svg>
                  <div className="absolute flex flex-col items-center justify-center text-center">
                    <span className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface leading-none font-bold">
                      {spentPercent}
                      <span className="text-body-sm font-normal text-on-surface-variant">%</span>
                    </span>
                    <span className="font-label-sm text-label-sm text-on-surface-variant uppercase mt-0.5">Đã tiêu</span>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 flex-1 min-w-0">
                  <div className="bg-surface-container-low rounded-lg p-2.5">
                    <div className="flex items-center justify-between text-on-surface-variant font-label-sm text-label-sm mb-0.5">
                      <span>Còn lại khả dụng</span>
                      <span className="text-primary font-semibold">{remainingPercent}%</span>
                    </div>
                    <div className="font-headline-md text-headline-md text-primary font-bold tracking-tight">
                      {formatVND(remaining)} <span className="font-body-sm text-body-sm font-normal">đ</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between px-1 text-on-surface-variant font-body-sm text-body-sm">
                    <span>Đã dùng:</span>
                    <span className="font-label-numeric text-label-numeric text-on-surface font-medium">
                      {formatVND(totalSpent)} đ
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-1 text-on-surface-variant font-body-sm text-body-sm">
                    <span>Tổng hạn mức:</span>
                    <span className="font-label-numeric text-label-numeric text-on-surface font-medium">
                      {formatVND(totalLimit)} đ
                    </span>
                  </div>
                </div>
              </div>

              {/* Burn-rate Strip */}
              <div className="bg-surface-container-lowest rounded-lg p-3 flex items-center justify-between gap-space-sm z-10">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-secondary-container flex items-center justify-center text-on-secondary-container shrink-0">
                    <span className="material-symbols-outlined text-[18px]">speed</span>
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-body-sm text-body-sm text-on-surface-variant truncate">Hạn mức chi mỗi ngày</span>
                    <span className="font-headline-sm text-headline-sm text-on-surface truncate">
                      {formatVND(dailyBudget)} đ
                      <span className="text-on-surface-variant font-normal font-body-sm text-body-sm">/ngày</span>
                    </span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="px-2 py-0.5 rounded bg-surface-variant font-label-numeric text-label-sm text-on-surface">
                    {daysRemaining} ngày còn lại
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Financial Framework (50/30/20 Distribution) */}
          <div className="px-gutter-mobile pt-space-md">
            <div className="bg-surface-container rounded-xl p-space-md shadow-md flex flex-col gap-space-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-headline-sm text-headline-sm text-on-surface">Phân bổ 50/30/20</h2>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">Tối ưu hóa sức khỏe tài chính tháng</p>
                </div>
                <span className="material-symbols-outlined text-primary text-[20px]">pie_chart</span>
              </div>

              {/* Multi-segment progress visual */}
              <div className="w-full h-3 bg-surface-container-lowest rounded-full overflow-hidden flex gap-0.5 mt-1">
                <div className="h-full bg-primary rounded-l-full transition-all" style={{ width: '54%' }} title="Thiết yếu"></div>
                <div className="h-full bg-tertiary-fixed-dim transition-all" style={{ width: '26%' }} title="Lối sống"></div>
                <div className="h-full bg-secondary-fixed transition-all rounded-r-full" style={{ width: '20%' }} title="Tích lũy"></div>
              </div>

              {/* Segment Detail Breakdown */}
              <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                <div className="bg-surface-container-low rounded-lg p-2 flex flex-col gap-0.5">
                  <div className="flex items-center justify-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-primary"></span>
                    <span className="font-body-sm text-body-sm text-on-surface truncate">Thiết yếu</span>
                  </div>
                  <span className="font-headline-sm text-body-sm text-on-surface font-semibold">{formatCompact(needsSpent)}</span>
                  <span className="font-label-sm text-label-sm text-primary">/ {formatCompact(needsLimit)} ({needsPct}%)</span>
                </div>
                <div className="bg-surface-container-low rounded-lg p-2 flex flex-col gap-0.5">
                  <div className="flex items-center justify-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-tertiary"></span>
                    <span className="font-body-sm text-body-sm text-on-surface truncate">Lối sống</span>
                  </div>
                  <span className="font-headline-sm text-body-sm text-on-surface font-semibold">{formatCompact(wantsSpent)}</span>
                  <span className="font-label-sm text-label-sm text-secondary">/ {formatCompact(wantsLimit)} ({wantsPct}%)</span>
                </div>
                <div className="bg-surface-container-low rounded-lg p-2 flex flex-col gap-0.5">
                  <div className="flex items-center justify-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-secondary"></span>
                    <span className="font-body-sm text-body-sm text-on-surface truncate">Tích lũy</span>
                  </div>
                  <span className="font-headline-sm text-body-sm text-on-surface font-semibold">{formatCompact(savingsActual)}</span>
                  <span className="font-label-sm text-label-sm text-tertiary">/ {formatCompact(savingsLimit)} ({savingsPct}%)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: Visual Category Breakdown */}
          <div className="px-gutter-mobile pt-space-md flex flex-col gap-space-sm">
            <div className="flex items-center justify-between px-1">
              <h3 className="font-headline-sm text-headline-sm text-on-surface">Danh mục chi tiêu</h3>
              <span className="font-label-sm text-label-sm text-on-surface-variant">
                {categories.length > 0 ? `${categories.length} danh mục hoạt động` : 'Chưa có danh mục'}
              </span>
            </div>
            <div className="flex flex-col gap-2.5">
              {categories.length > 0 ? (
                categories.map((cat, idx) => (
                  <div key={idx} className="bg-surface-container rounded-xl p-3.5 flex flex-col gap-2.5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl bg-surface-container-high flex items-center justify-center ${cat.iconColor} shrink-0`}>
                          <span className="material-symbols-outlined text-[20px]">{cat.icon}</span>
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="font-headline-sm text-body-md text-on-surface truncate">{cat.name}</span>
                          <span className={`font-body-sm text-body-sm ${cat.pct >= 80 ? 'text-error' : 'text-on-surface-variant'}`}>
                            {cat.status}
                          </span>
                        </div>
                      </div>
                      <div className="text-right flex flex-col items-end">
                        <div className="font-label-numeric text-label-numeric text-on-surface font-semibold">
                          {formatVND(cat.spent)} đ
                        </div>
                        <div className="font-label-sm text-label-sm text-on-surface-variant">
                          / {formatVND(cat.limit)} đ
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-2 bg-surface-container-lowest rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${cat.pct >= 80 ? 'bg-error' : 'bg-primary'}`}
                          style={{ width: `${Math.min(100, cat.pct)}%` }}
                        ></div>
                      </div>
                      <span className={`font-label-numeric text-label-sm font-medium w-9 text-right ${cat.pct >= 80 ? 'text-error' : 'text-primary'}`}>
                        {cat.pct}%
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 rounded-xl bg-surface-container flex flex-col items-center justify-center text-center gap-2">
                  <span className="material-symbols-outlined text-[28px] text-on-surface-variant">account_balance_wallet</span>
                  <span className="font-body-md text-on-surface font-medium">Chưa có danh mục ngân sách</span>
                  <span className="font-body-sm text-on-surface-variant text-xs">Hãy thiết lập hạn mức để bắt đầu quản lý chi tiêu theo danh mục</span>
                  <button
                    onClick={() => setIsEditingLimit(true)}
                    className="mt-2 px-4 py-1.5 rounded-full bg-primary text-on-primary font-label-sm text-xs font-semibold hover:brightness-110 transition-all"
                    type="button"
                  >
                    + Thiết lập ngân sách
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Section 5: Sticky Bottom Actions */}
          <div className="fixed bottom-0 left-0 right-0 p-gutter-mobile bg-surface/90 backdrop-blur-xl z-40 pb-safe shadow-[0_-4px_24px_rgba(0,0,0,0.45)]">
            <div className="flex items-center gap-3 max-w-md mx-auto w-full">
              <button
                className="w-1/3 py-3 px-2 rounded-xl bg-surface-container-high hover:bg-surface-variant text-on-surface font-headline-sm text-body-sm flex items-center justify-center gap-1 transition-colors active:scale-95"
                type="button"
                onClick={() => setIsEditingLimit(true)}
              >
                <span className="material-symbols-outlined text-[18px]">tune</span>
                <span>Hạn mức</span>
              </button>
              <button
                className="flex-1 py-3 px-4 rounded-xl bg-primary hover:bg-tertiary text-on-primary font-headline-sm text-body-md flex items-center justify-center gap-2 shadow-lg shadow-primary/20 transition-all active:scale-[0.98] font-semibold"
                type="button"
                onClick={onAddExpense}
              >
                <span className="material-symbols-outlined text-[20px]">add</span>
                <span>Thêm khoản chi</span>
              </button>
            </div>
          </div>

        </div>
      </main>

      {/* Mini Edit Limit Dialog */}
      {isEditingLimit && (
        <div className="fixed inset-0 z-50 bg-surface-container-lowest/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-surface-container-low rounded-2xl p-5 shadow-2xl flex flex-col gap-4 border border-surface-container-high">
            <div className="flex items-center justify-between">
              <h3 className="font-headline-sm text-on-surface font-semibold">Cài đặt hạn mức tháng</h3>
              <button
                className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant"
                onClick={() => setIsEditingLimit(false)}
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
            <p className="font-body-sm text-on-surface-variant">
              Điều chỉnh hạn mức chi tiêu tổng thể trong tháng để nhận cảnh báo thông minh khi chi vượt ngưỡng.
            </p>
            <div className="flex items-center px-3 py-2.5 rounded-xl bg-surface-container border border-surface-container-high">
              <span className="text-primary font-bold mr-2">₫</span>
              <input
                className="w-full bg-transparent font-label-numeric text-on-surface outline-none"
                defaultValue="25.000.000"
                type="text"
              />
            </div>
            <div className="flex gap-2">
              <button
                className="flex-1 py-2.5 rounded-xl bg-surface-container text-on-surface font-headline-sm text-body-sm"
                onClick={() => setIsEditingLimit(false)}
              >
                Hủy
              </button>
              <button
                className="flex-1 py-2.5 rounded-xl bg-primary text-on-primary font-headline-sm text-body-sm font-semibold"
                onClick={() => {
                  alert('Đã cập nhật hạn mức tháng!');
                  setIsEditingLimit(false);
                }}
              >
                Cập nhật
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
