import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function TransactionsHistoryView({
  onBack,
  onAddTransaction,
  onExportCsv,
  transactions = [],
  analytics = {}
}) {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all'); // 'all' | 'income' | 'expense' | 'transfer'
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState('all'); // 'all' | '1'..'12'
  const filterMonth =
    selectedMonth === 'all'
      ? `Tất cả (${now.getFullYear()})`
      : `Tháng ${selectedMonth}/${now.getFullYear()}`;

  const formatVND = (val) => new Intl.NumberFormat('vi-VN').format(val || 0);

  // Real transactions list mapped for view
  const combinedList = transactions.map(t => {
    const d = new Date(t.date || t.created_at || Date.now());
    const dayStr = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
    return {
      id: t.id,
      dateGroup: t.date === now.toISOString().split('T')[0] ? 'Hôm nay' : dayStr,
      dateSub: t.date,
      title: t.notes || t.category || (t.type === 'income' ? 'Thu nhập' : 'Chi tiêu'),
      category: t.category || 'Chung',
      subtext: `${t.payment_method || 'Chuyển khoản'} • ${t.category || ''}`,
      type: t.type,
      amount: parseFloat(t.amount) || 0,
      icon: t.type === 'income' ? 'account_balance' : t.type === 'transfer' ? 'swap_horiz' : 'shopping_bag',
      badge: t.type === 'income' ? 'Thu nhập' : t.type === 'transfer' ? 'Chuyển quỹ' : 'Chi tiêu'
    };
  });

  // Filter list by type, month, and search term
  const monthScopedList = combinedList.filter((item) => {
    if (selectedMonth === 'all') return true;
    const rawDate = String(item.dateSub || '');
    if (/^\d{4}-\d{2}/.test(rawDate)) {
      return Number(rawDate.slice(5, 7)) === Number(selectedMonth);
    }
    return true;
  });

  const filteredList = monthScopedList.filter(item => {
    if (filterType !== 'all' && item.type !== filterType) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.amount.toString().includes(q)
      );
    }
    return true;
  });

  // Group by dateGroup
  const grouped = filteredList.reduce((acc, tx) => {
    const grp = tx.dateGroup || 'Giao dịch khác';
    if (!acc[grp]) acc[grp] = [];
    acc[grp].push(tx);
    return acc;
  }, {});

  const calcIncome = monthScopedList.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const calcExpense = monthScopedList.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const totalIncome = selectedMonth === 'all' && analytics?.totalIncome !== undefined ? analytics.totalIncome : calcIncome;
  const totalExpense = selectedMonth === 'all' && analytics?.totalExpense !== undefined ? analytics.totalExpense : calcExpense;
  const netSavings = totalIncome - totalExpense;

  return (
    <div className="bg-surface font-body-md text-on-surface flex flex-col min-h-screen">
      {/* Header */}
      <header className="fixed top-0 w-full z-50 pt-safe bg-surface/85 backdrop-blur-xl shadow-[0_1px_12px_rgba(0,0,0,0.45)]">
        <div className="h-16 px-margin-mobile flex items-center justify-between">
          <button
            aria-label="Quay lại"
            className="w-11 h-11 -ml-space-xs flex items-center justify-center rounded-full bg-transparent border-0 outline-none text-on-surface hover:text-primary active:scale-95 transition-all p-0"
            onClick={onBack}
            type="button"
          >
            <span className="material-symbols-outlined text-[24px]">arrow_back</span>
          </button>
          <h1 className="font-headline-sm text-headline-sm text-on-surface tracking-tight text-center flex-1 px-space-xs truncate font-semibold">
            Lịch Sử Giao Dịch
          </h1>
          <div className="flex items-center justify-end gap-space-xs -mr-space-xs">
            <button
              aria-label="Tìm kiếm giao dịch"
              className="w-11 h-11 flex items-center justify-center rounded-full bg-transparent border-0 outline-none text-on-surface-variant hover:text-primary active:scale-95 transition-all p-0"
              onClick={() => {
                const el = document.getElementById('tx-search-input');
                if (el) el.focus();
              }}
              type="button"
            >
              <span className="material-symbols-outlined text-[22px]">search</span>
            </button>
            <button
              aria-label="Lọc loại giao dịch"
              title="Đổi nhanh bộ lọc Tất cả / Thu nhập / Chi tiêu"
              className="w-11 h-11 flex items-center justify-center rounded-full bg-transparent border-0 outline-none text-on-surface-variant hover:text-primary active:scale-95 transition-all p-0"
              onClick={() =>
                setFilterType((prev) =>
                  prev === 'all' ? 'income' : prev === 'income' ? 'expense' : 'all'
                )
              }
              type="button"
            >
              <span className="material-symbols-outlined text-[22px]">tune</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="w-8 h-8 rounded-full bg-primary flex items-center justify-center ml-space-xs text-on-primary hover:opacity-90 active:scale-95 transition-all cursor-pointer"
              title="Xem hồ sơ cá nhân"
              aria-label="Hồ sơ cá nhân"
            >
              <span className="material-symbols-outlined text-[18px]">person</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Body */}
      <main className="flex-1 flex flex-col relative w-full finance-main-content bg-surface px-margin-mobile pb-safe">
        <div className="flex flex-col w-full pb-24">
          
          {/* Search & Filter Controls */}
          <section className="flex flex-col gap-space-sm pt-space-xs mb-space-md">
            {/* Search Field Canvas */}
            <div className="relative w-full flex items-center bg-surface-container-low rounded-xl px-space-md py-space-sm shadow-sm transition-all focus-within:bg-surface-container">
              <span className="material-symbols-outlined text-outline text-[20px] mr-space-sm select-none">search</span>
              <input
                id="tx-search-input"
                aria-label="Tìm kiếm giao dịch"
                className="bg-transparent border-0 outline-none text-on-surface placeholder:text-on-surface-variant font-body-md text-body-md w-full"
                placeholder="Tìm kiếm giao dịch, người nhận, số tiền..."
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button
                  aria-label="Xóa tìm kiếm"
                  className="text-on-surface-variant hover:text-on-surface p-space-xs transition-opacity opacity-70 hover:opacity-100"
                  onClick={() => setSearchTerm('')}
                  type="button"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              )}
            </div>

            {/* Scrollable Filter Chips */}
            <div className="flex items-center gap-space-xs overflow-x-auto no-scrollbar -mx-margin-mobile px-margin-mobile py-space-xs">
              <button
                className={`whitespace-nowrap px-space-md py-space-xs rounded-full font-headline-sm text-body-sm shadow-sm flex items-center gap-1.5 transition-transform active:scale-95 ${
                  filterType === 'all'
                    ? 'bg-secondary-container text-primary'
                    : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                }`}
                onClick={() => setFilterType('all')}
                type="button"
              >
                {filterType === 'all' && <span className="w-1.5 h-1.5 rounded-full bg-primary inline-block"></span>}
                Tất cả
              </button>
              <button
                className={`whitespace-nowrap px-space-md py-space-xs rounded-full font-body-md text-body-sm transition-transform active:scale-95 ${
                  filterType === 'income'
                    ? 'bg-secondary-container text-primary font-semibold'
                    : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                }`}
                onClick={() => setFilterType('income')}
                type="button"
              >
                Thu nhập
              </button>
              <button
                className={`whitespace-nowrap px-space-md py-space-xs rounded-full font-body-md text-body-sm transition-transform active:scale-95 ${
                  filterType === 'expense'
                    ? 'bg-secondary-container text-primary font-semibold'
                    : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                }`}
                onClick={() => setFilterType('expense')}
                type="button"
              >
                Chi tiêu
              </button>
              <button
                className={`whitespace-nowrap px-space-md py-space-xs rounded-full font-body-md text-body-sm transition-transform active:scale-95 ${
                  filterType === 'transfer'
                    ? 'bg-secondary-container text-primary font-semibold'
                    : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                }`}
                onClick={() => setFilterType('transfer')}
                type="button"
              >
                Chuyển quỹ
              </button>
              <label className="whitespace-nowrap px-space-sm py-space-xs rounded-full bg-surface-container-high text-on-surface font-label-sm text-label-sm flex items-center gap-1 cursor-pointer">
                <span className="material-symbols-outlined text-[16px] text-tertiary">calendar_today</span>
                <select
                  aria-label="Chọn tháng"
                  className="bg-transparent text-on-surface font-label-sm text-label-sm outline-none cursor-pointer"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                >
                  <option value="all">Tất cả tháng</option>
                  {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                    <option key={m} value={String(m)}>
                      Tháng {m}/{now.getFullYear()}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          {/* Monthly Cash Flow Summary Card */}
          <section className="w-full bg-surface-container-low rounded-2xl p-space-md shadow-md mb-space-lg relative overflow-hidden">
            <div className="absolute -top-16 -right-16 w-36 h-36 bg-primary/10 rounded-full blur-2xl pointer-events-none"></div>
            <div className="flex items-center justify-between mb-space-md relative z-10">
              <div className="flex items-center gap-space-xs">
                <span className="material-symbols-outlined text-primary text-[20px]">account_balance_wallet</span>
                <span className="font-headline-sm text-body-md text-on-surface tracking-tight font-semibold">
                  {selectedMonth === 'all' ? `Dòng tiền năm ${now.getFullYear()}` : `Dòng tiền Tháng ${selectedMonth}`}
                </span>
              </div>
              <div className="flex items-center gap-1.5 bg-surface-container px-space-sm py-0.5 rounded-full">
                {totalIncome === 0 && totalExpense === 0 ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-outline-variant"></span>
                    <span className="font-label-sm text-label-sm text-on-surface-variant font-semibold">Chưa có dữ liệu</span>
                  </>
                ) : netSavings >= 0 ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
                    <span className="font-label-sm text-label-sm text-primary font-semibold">Khỏe mạnh</span>
                  </>
                ) : (
                  <>
                    <span className="w-2 h-2 rounded-full bg-error"></span>
                    <span className="font-label-sm text-label-sm text-error font-semibold">Bội chi</span>
                  </>
                )}
              </div>
            </div>

            {/* Income / Expense Balance Cluster */}
            <div className="grid grid-cols-2 gap-space-sm mb-space-md relative z-10">
              <div className="bg-surface-container rounded-xl p-space-sm flex flex-col justify-between">
                <div className="flex items-center gap-1 mb-1">
                  <span className="material-symbols-outlined text-primary text-[16px]">arrow_outward</span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">Tổng Thu</span>
                </div>
                <span className="font-label-numeric text-headline-sm text-primary font-semibold tracking-tight">
                  +{formatVND(totalIncome)}<span className="text-body-sm font-normal ml-0.5">đ</span>
                </span>
              </div>
              <div className="bg-surface-container rounded-xl p-space-sm flex flex-col justify-between">
                <div className="flex items-center gap-1 mb-1">
                  <span className="material-symbols-outlined text-error text-[16px]">arrow_downward</span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">Tổng Chi</span>
                </div>
                <span className="font-label-numeric text-headline-sm text-error font-semibold tracking-tight">
                  -{formatVND(totalExpense)}<span className="text-body-sm font-normal ml-0.5">đ</span>
                </span>
              </div>
            </div>

            {/* Net Balance Strip */}
            <div className="flex items-center justify-between pt-space-xs bg-surface-container/60 rounded-xl px-space-md py-space-sm relative z-10">
              <span className="font-body-md text-body-sm text-on-surface-variant">Dòng tiền ròng tích lũy</span>
              <div className="flex items-center gap-1">
                <span className="font-label-numeric text-headline-sm text-on-surface font-bold tracking-tight">
                  {(netSavings >= 0 ? '+' : '') + formatVND(netSavings)} đ
                </span>
                <span className="text-primary material-symbols-outlined text-[18px]">verified</span>
              </div>
            </div>
          </section>

          {/* Grouped Transaction History Stream */}
          <section className="flex flex-col gap-space-lg w-full">
            {Object.keys(grouped).length > 0 ? (
              Object.keys(grouped).map((groupName) => (
                <div key={groupName} className="flex flex-col gap-space-xs">
                  <div className="flex items-center justify-between px-space-xs mb-space-xs">
                    <div className="flex items-center gap-space-xs">
                      <span className="font-headline-sm text-headline-sm text-on-surface font-semibold">{groupName}</span>
                      <span className="font-label-sm text-label-sm text-on-surface-variant">
                        {grouped[groupName][0]?.dateSub || ''}
                      </span>
                    </div>
                    <span className="font-label-numeric text-body-sm text-on-surface-variant">
                      {formatVND(
                        grouped[groupName].reduce((s, it) => s + (it.type === 'income' ? it.amount : -it.amount), 0)
                      )} đ
                    </span>
                  </div>

                  {grouped[groupName].map((item) => (
                    <article
                      key={item.id}
                      className="w-full bg-surface-container-low hover:bg-surface-container transition-colors rounded-2xl p-space-md flex items-center justify-between gap-space-sm shadow-sm"
                    >
                      <div className="flex items-center gap-space-md min-w-0">
                        <div
                          className={`w-12 h-12 rounded-xl bg-surface-container-high flex items-center justify-center flex-shrink-0 ${
                            item.type === 'income'
                              ? 'text-primary'
                              : item.type === 'transfer'
                              ? 'text-secondary'
                              : 'text-on-surface'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[24px]">{item.icon}</span>
                        </div>
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-2">
                            <h2 className="font-headline-sm text-body-md text-on-surface truncate font-semibold">
                              {item.title}
                            </h2>
                            <span className="px-1.5 py-0.2 rounded bg-secondary-container text-primary font-label-sm text-label-sm flex-shrink-0">
                              {item.category}
                            </span>
                          </div>
                          <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5 truncate">
                            {item.subtext}
                          </p>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p
                          className={`font-label-numeric text-headline-sm font-semibold tracking-tight ${
                            item.type === 'income'
                              ? 'text-primary'
                              : item.type === 'transfer'
                              ? 'text-secondary'
                              : 'text-on-surface'
                          }`}
                        >
                          {item.type === 'income' ? '+' : item.type === 'expense' ? '-' : ''}
                          {formatVND(item.amount)} đ
                        </p>
                        <span className="font-label-sm text-label-sm text-on-surface-variant">
                          {item.badge}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center p-8 rounded-2xl bg-surface-container text-center gap-2">
                <div className="w-12 h-12 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface-variant">
                  <span className="material-symbols-outlined text-[24px]">receipt_long</span>
                </div>
                <span className="font-body-md text-on-surface font-medium">Chưa có giao dịch nào</span>
                <span className="font-body-sm text-on-surface-variant text-xs">Hãy ghi nhận thu chi để bắt đầu quản lý tài chính</span>
                <button
                  onClick={onAddTransaction}
                  className="mt-2 px-4 py-1.5 rounded-full bg-primary text-on-primary font-label-sm text-xs font-semibold hover:brightness-110 transition-all"
                  type="button"
                >
                  + Thêm giao dịch mới
                </button>
              </div>
            )}
          </section>

          {/* Luxury Empty / Complete State Sparkle */}
          <div className="flex flex-col items-center justify-center py-space-xl opacity-60">
            <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center text-outline mb-space-xs">
              <span className="material-symbols-outlined text-[20px]">inventory_2</span>
            </div>
            <span className="font-label-sm text-label-sm text-on-surface-variant tracking-wider uppercase">
              Đã hiển thị tất cả giao dịch gần đây
            </span>
          </div>

          {/* Bottom Floating Executive Dock Action Bar */}
          <nav aria-label="Tác vụ giao dịch nhanh" className="fixed bottom-4 left-0 right-0 px-margin-mobile z-40 max-w-md mx-auto pointer-events-none">
            <div className="bg-surface-container-high/90 backdrop-blur-xl rounded-full p-1.5 shadow-xl flex items-center justify-between gap-space-xs pointer-events-auto border border-surface-container">
              {/* Xuất sao kê Button */}
              <button
                className="flex-1 py-2.5 px-space-md rounded-full bg-surface-container hover:bg-surface-bright text-on-surface transition-all flex items-center justify-center gap-space-xs active:scale-95 text-body-sm font-headline-sm"
                onClick={onExportCsv}
                type="button"
              >
                <span className="material-symbols-outlined text-[18px] text-tertiary">ios_share</span>
                <span>Xuất sao kê</span>
              </button>
              {/* Thêm giao dịch Button */}
              <button
                className="flex-1 py-2.5 px-space-md rounded-full bg-primary hover:bg-tertiary text-on-primary font-headline-sm text-body-sm shadow-[0_0_16px_rgba(16,185,129,0.35)] transition-all flex items-center justify-center gap-1 active:scale-95 font-semibold"
                onClick={onAddTransaction}
                type="button"
              >
                <span className="material-symbols-outlined text-[20px]">add</span>
                <span>Thêm giao dịch</span>
              </button>
            </div>
          </nav>

        </div>
      </main>
    </div>
  );
}
