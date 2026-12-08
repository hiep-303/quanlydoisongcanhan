import React, { useState, useEffect, useRef } from 'react';

export default function IncomeModal({
  isOpen,
  onClose,
  initialType = 'income',
  onSaveSuccess,
  currentBudgets = []
}) {
  const [modalType, setModalType] = useState(initialType); // 'income' | 'expense'
  const scrollContainerRef = useRef(null);

  // Income States
  const [incomeAmount, setIncomeAmount] = useState('');
  const [selectedIncomeCategory, setSelectedIncomeCategory] = useState('salary');
  const [allocatedAmount, setAllocatedAmount] = useState('');
  const [allocationPercent, setAllocationPercent] = useState(30);

  // Expense States
  const [expenseAmount, setExpenseAmount] = useState('');
  const [selectedExpenseCategory, setSelectedExpenseCategory] = useState('dining');
  const [budgetType, setBudgetType] = useState('needs'); // 'needs' | 'wants'
  const [deductWeekly, setDeductWeekly] = useState(true);

  // Common State
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setModalType(initialType);
      setIncomeAmount('');
      setAllocatedAmount('');
      setExpenseAmount('');
    }
  }, [isOpen, initialType]);

  if (!isOpen) return null;

  // Categories definition
  const incomeCategories = [
    { id: 'salary', title: 'Lương', icon: 'payments' },
    { id: 'bonus', title: 'Thưởng', icon: 'military_tech' },
    { id: 'investment', title: 'Đầu tư', icon: 'trending_up' },
    { id: 'freelance', title: 'Freelance', icon: 'work' },
    { id: 'other', title: 'Khác', icon: 'featured_seasonal_and_gifts' }
  ];

  const incomeCategoryNameMap = {
    salary: 'Lương chính thức',
    bonus: 'Thưởng & Bonus',
    investment: 'Đầu tư & Cổ tức',
    freelance: 'Freelance & Dự án ngoài',
    other: 'Khác'
  };

  const expenseCategories = [
    { id: 'dining', title: 'Ăn uống', sub: 'Cơm, Cafe', icon: 'restaurant', dbName: 'Ăn uống' },
    { id: 'shopping', title: 'Mua sắm', sub: 'Gia dụng, đồ', icon: 'shopping_bag', dbName: 'Mua sắm & Gia dụng' },
    { id: 'bills', title: 'Hóa đơn', sub: 'Điện, nước, net', icon: 'receipt_long', dbName: 'Nhà ở & Tiện ích' },
    { id: 'commute', title: 'Di chuyển', sub: 'Xăng xe, grab', icon: 'local_gas_station', dbName: 'Đi lại & Xăng xe' },
    { id: 'leisure', title: 'Giải trí', sub: 'Xem phim, game', icon: 'sports_esports', dbName: 'Giải trí' },
    { id: 'other', title: 'Chi khác', sub: 'Tùy biến', icon: 'category', dbName: 'Khác' }
  ];

  const expensePresets = [
    { label: '+50k', val: 50000 },
    { label: '+100k', val: 100000 },
    { label: '+200k', val: 200000 },
    { label: '+500k', val: 500000 },
    { label: '+1M', val: 1000000 },
    { label: '+2M', val: 2000000 }
  ];

  const parseNumber = (val) => {
    if (!val) return 0;
    return parseFloat(val.toString().replace(/\./g, '').replace(/,/g, '')) || 0;
  };

  const formatVND = (num) => {
    if (!num && num !== 0) return '0';
    return new Intl.NumberFormat('vi-VN').format(num);
  };

  // Income helpers
  const handleIncomeAmountChange = (e) => {
    const raw = e.target.value.replace(/[^0-9]/g, '');
    const num = parseInt(raw, 10) || 0;
    setIncomeAmount(num > 0 ? formatVND(num) : '');
  };

  const setQuickIncomeAmount = (valStr) => {
    setIncomeAmount(valStr);
    const totalNum = parseNumber(valStr);
    if (allocationPercent > 0) {
      const allocated = Math.round((totalNum * allocationPercent) / 100);
      setAllocatedAmount(formatVND(allocated));
    }
  };

  const handleSelectPercentage = (percent) => {
    setAllocationPercent(percent);
    const totalNum = parseNumber(incomeAmount);
    if (percent === 0) {
      setAllocatedAmount('0');
    } else {
      const allocated = Math.round((totalNum * percent) / 100);
      setAllocatedAmount(formatVND(allocated));
    }
  };

  const handleAdjustAllocated = (delta) => {
    const cur = parseNumber(allocatedAmount);
    const next = Math.max(0, cur + delta);
    setAllocatedAmount(formatVND(next));
  };

  // Expense helpers
  const handleExpenseAmountChange = (e) => {
    const raw = e.target.value.replace(/[^0-9]/g, '');
    const num = parseInt(raw, 10) || 0;
    setExpenseAmount(num > 0 ? formatVND(num) : '');
  };

  const handleAddExpensePreset = (val) => {
    const cur = parseNumber(expenseAmount);
    const next = Math.max(0, cur + val);
    setExpenseAmount(formatVND(next));
  };

  const setQuickExpenseAmount = (valStr) => {
    setExpenseAmount(valStr);
  };

  const selectedExpenseCategoryObj =
    expenseCategories.find((c) => c.id === selectedExpenseCategory) || expenseCategories[0];
  const numericExpenseAmount = parseNumber(expenseAmount);

  // Budget calculations
  const categoryBudget = currentBudgets.find(
    (b) => b.category === selectedExpenseCategoryObj.dbName
  ) || {
    monthly_limit: 8000000,
    spent: 5200000
  };

  const currentSpent = categoryBudget.spent || 5200000;
  const currentLimit = categoryBudget.monthly_limit || 8000000;
  const baselinePct = Math.min(100, (currentSpent / currentLimit) * 100);
  const projectedIncrementPct = Math.min(100 - baselinePct, (numericExpenseAmount / currentLimit) * 100);
  const totalProjectedPct = Math.min(100, ((currentSpent + numericExpenseAmount) / currentLimit) * 100);

  // Submits
  const handleIncomeConfirm = async () => {
    const num = parseNumber(incomeAmount);
    if (num <= 0) {
      alert('Vui lòng nhập số tiền thu nhập hợp lệ.');
      return;
    }

    setIsSubmitting(true);
    try {
      const catName = incomeCategoryNameMap[selectedIncomeCategory] || 'Khác';
      const payload = {
        type: 'income',
        amount: num,
        category: catName,
        date: new Date().toISOString().split('T')[0],
        notes: `Ghi nhận thu nhập: ${catName}`,
        payment_method: 'Chuyển khoản'
      };

      if (onSaveSuccess) {
        await onSaveSuccess(payload);
      }

      onClose();
    } catch (err) {
      alert(err.message || 'Lỗi ghi nhận thu nhập.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExpenseConfirm = async () => {
    if (numericExpenseAmount <= 0) {
      alert('Vui lòng chọn hoặc nhập số tiền chi tiêu lớn hơn 0.');
      return;
    }

    setIsSubmitting(true);
    try {
      const catLabel = selectedExpenseCategoryObj?.title || selectedExpenseCategoryObj?.dbName || 'Chi tiêu';
      const payload = {
        type: 'expense',
        amount: numericExpenseAmount,
        category: selectedExpenseCategoryObj?.dbName || 'Khác',
        date: new Date().toISOString().split('T')[0],
        notes: `${catLabel} [${
          budgetType === 'needs' ? 'Thiết yếu' : 'Lối sống'
        }]${deductWeekly ? ' (Trừ hạn mức tuần)' : ''}`,
        payment_method: 'Thẻ ghi nợ'
      };

      if (onSaveSuccess) {
        await onSaveSuccess(payload);
      }
      onClose();
    } catch (err) {
      alert(err.message || 'Lỗi ghi nhận chi tiêu.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isIncome = modalType === 'income';

  const handleSwitchTab = (type) => {
    setModalType(type);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-surface-container-lowest/80 backdrop-blur-md flex items-end justify-center transition-opacity duration-300">
      <div
        ref={scrollContainerRef}
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto overflow-x-hidden no-scrollbar bg-surface rounded-t-3xl p-space-md shadow-2xl flex flex-col space-y-space-md border-t border-surface-container-high/60 relative"
      >
        {/* Mode Switcher & Quick Close Bar */}
        <div className="flex items-center justify-between gap-space-sm pt-space-xs shrink-0">
          {/* Segmented Switcher with Smooth Hardware-Accelerated Sliding Indicator */}
          <div className="relative flex p-1 bg-surface-container rounded-full max-w-[270px] w-full flex-1 overflow-hidden border border-outline-variant/15 select-none h-[42px] items-center">
            {/* Sliding Pill Indicator */}
            <div
              className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full shadow-md pointer-events-none transition-all duration-300 ease-out ${
                isIncome
                  ? 'left-1 bg-primary text-on-primary'
                  : 'left-1 translate-x-full bg-gradient-to-r from-red-500 to-rose-600 text-white'
              }`}
            ></div>

            <button
              className={`relative z-10 flex-1 h-full py-1.5 px-3 rounded-full font-headline-sm text-body-sm text-center transition-colors duration-200 flex items-center justify-center gap-1 font-semibold ${
                isIncome ? 'text-white' : 'text-on-surface-variant hover:text-on-surface'
              }`}
              type="button"
              onClick={() => handleSwitchTab('income')}
            >
              <span className="material-symbols-outlined text-[17px]">south_west</span>
              <span>Thu nhập</span>
            </button>

            <button
              className={`relative z-10 flex-1 h-full py-1.5 px-3 rounded-full font-headline-sm text-body-sm text-center transition-colors duration-200 flex items-center justify-center gap-1 font-semibold ${
                !isIncome ? 'text-white' : 'text-on-surface-variant hover:text-on-surface'
              }`}
              type="button"
              onClick={() => handleSwitchTab('expense')}
            >
              <span className="material-symbols-outlined text-[17px]">north_east</span>
              <span>Chi tiêu</span>
            </button>
          </div>

          <button
            aria-label="Đóng giao dịch"
            className="w-10 h-10 rounded-full bg-surface-container-high hover:bg-surface-bright text-on-surface-variant hover:text-on-surface flex items-center justify-center transition-transform active:scale-90 shrink-0"
            type="button"
            onClick={onClose}
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Dynamic Animated Content Container (Chuyển động mượt mà không lệch màn hình) */}
        <div className="w-full">
          {isIncome ? (
            /* =================== TAB 1: GIAO DIỆN THU NHẬP (GỌN NHẸ, ÍT CHỮ) =================== */
            <div key="income" className="flex flex-col space-y-space-md animate-tab-content">
              {/* Hero Amount Card */}
              <div className="relative overflow-hidden rounded-2xl bg-surface-container p-space-md border border-outline-variant/40 shadow-sm">
                <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary font-semibold block mb-1">
                  Số tiền
                </span>

                {/* Numerical Big Input Display */}
                <div className="flex items-baseline gap-space-xs py-1">
                  <span className="font-display-lg-mobile text-display-lg-mobile text-primary font-bold select-none">
                    +
                  </span>
                  <input
                    aria-label="Số tiền thu nhập"
                    className="w-full bg-transparent font-display-lg-mobile text-display-lg-mobile text-primary font-bold tracking-tight outline-none border-none p-0 focus:ring-0 placeholder:text-primary/30"
                    inputMode="numeric"
                    placeholder="0"
                    type="text"
                    value={incomeAmount}
                    onChange={handleIncomeAmountChange}
                    autoFocus
                  />
                  <span className="font-headline-md text-headline-md text-on-surface-variant select-none">
                    đ
                  </span>
                </div>

                {/* Quick Pill Selector - 4 nút vừa khít */}
                <div className="grid grid-cols-4 gap-2 mt-3">
                  {['500.000', '1.000.000', '5.000.000', '10.000.000'].map((val) => {
                    const isActive = incomeAmount === val;
                    return (
                      <button
                        key={val}
                        className={`py-2 rounded-xl font-label-numeric text-label-sm text-center active:scale-95 transition-all border ${
                          isActive
                            ? 'bg-primary/15 text-primary font-bold border-primary/50'
                            : 'bg-surface-container-high hover:bg-surface-variant text-on-surface border-transparent'
                        }`}
                        onClick={() => setQuickIncomeAmount(val)}
                        type="button"
                      >
                        +{val.includes('000.000') ? val.replace('.000.000', 'M') : val.replace('.000', 'k')}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Income Category Grid - Icon + 1 dòng tên gọn gàng */}
              <div className="flex flex-col space-y-2.5">
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  Danh mục
                </h2>
                <div className="grid grid-cols-3 gap-2.5">
                  {incomeCategories.map((cat) => {
                    const isSelected = selectedIncomeCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-2 h-22 transition-all relative active:scale-95 border ${
                          isSelected
                            ? 'bg-primary/12 text-primary border-primary/60 shadow-sm'
                            : 'bg-surface-container hover:bg-surface-container-high text-on-surface border-outline-variant/40'
                        }`}
                        onClick={() => setSelectedIncomeCategory(cat.id)}
                        type="button"
                      >
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                            isSelected
                              ? 'bg-primary text-on-primary'
                              : 'bg-surface-container-high text-on-surface-variant'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[20px]">
                            {cat.icon}
                          </span>
                        </div>
                        <span
                          className={`font-headline-sm text-[13px] truncate max-w-full leading-tight ${
                            isSelected ? 'text-primary font-bold' : 'text-on-surface font-medium'
                          }`}
                        >
                          {cat.title}
                        </span>
                      </button>
                    );
                  })}
                  <button
                    className="p-3 rounded-2xl bg-surface-container-low hover:bg-surface-container border border-dashed border-outline-variant flex flex-col items-center justify-center gap-2 h-22 transition-all group"
                    type="button"
                    onClick={() => {
                      const name = prompt('Nhập tên nguồn thu nhập mới:');
                      if (name && name.trim()) {
                        setSelectedIncomeCategory('other');
                      }
                    }}
                  >
                    <div className="w-9 h-9 rounded-xl bg-surface-container-high text-on-surface-variant group-hover:text-primary flex items-center justify-center">
                      <span className="material-symbols-outlined text-[20px]">add</span>
                    </div>
                    <span className="font-body-sm text-[13px] text-on-surface-variant font-medium">
                      Thêm
                    </span>
                  </button>
                </div>
              </div>

              {/* Confirmation CTA */}
              <button
                className="w-full py-3.5 px-space-md rounded-2xl bg-primary text-on-primary font-headline-sm text-headline-sm font-bold flex items-center justify-center gap-2 shadow-md hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-50"
                disabled={isSubmitting}
                onClick={handleIncomeConfirm}
                type="button"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {isSubmitting ? 'progress_activity' : 'check_circle'}
                </span>
                <span>
                  {isSubmitting ? 'Đang lưu...' : `Lưu Thu nhập (+${incomeAmount || '0'} đ)`}
                </span>
              </button>
            </div>
          ) : (
            /* =================== TAB 2: GIAO DIỆN CHI TIÊU (GỌN NHẸ, ÍT CHỮ) =================== */
            <div key="expense" className="flex flex-col space-y-space-md animate-tab-content">
              {/* Hero Amount Card */}
              <div className="relative overflow-hidden rounded-2xl bg-surface-container p-space-md border border-outline-variant/40 shadow-sm">
                <span className="font-label-sm text-label-sm uppercase tracking-wider text-error font-semibold block mb-1">
                  Số tiền
                </span>

                {/* Numerical Big Input Display */}
                <div className="flex items-baseline gap-space-xs py-1">
                  <span className="font-display-lg-mobile text-display-lg-mobile text-error font-bold select-none">
                    -
                  </span>
                  <input
                    aria-label="Số tiền chi tiêu"
                    className="w-full bg-transparent font-display-lg-mobile text-display-lg-mobile text-error font-bold tracking-tight outline-none border-none p-0 focus:ring-0 placeholder:text-error/30"
                    inputMode="numeric"
                    placeholder="0"
                    type="text"
                    value={expenseAmount}
                    onChange={handleExpenseAmountChange}
                  />
                  <span className="font-headline-md text-headline-md text-on-surface-variant select-none">
                    đ
                  </span>
                </div>

                {/* Quick Pill Selector - 4 nút vừa khít */}
                <div className="grid grid-cols-4 gap-2 mt-3">
                  {['50.000', '100.000', '500.000', '1.000.000'].map((val) => {
                    const isActive = expenseAmount === val;
                    return (
                      <button
                        key={val}
                        className={`py-2 rounded-xl font-label-numeric text-label-sm text-center active:scale-95 transition-all border ${
                          isActive
                            ? 'bg-error/15 text-error font-bold border-error/50'
                            : 'bg-surface-container-high hover:bg-surface-variant text-on-surface border-transparent'
                        }`}
                        onClick={() => setQuickExpenseAmount(val)}
                        type="button"
                      >
                        +{val.includes('000.000') ? val.replace('.000.000', 'M') : val.replace('.000', 'k')}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Expense Category Grid - Icon + 1 dòng tên gọn gàng */}
              <div className="flex flex-col space-y-2.5">
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  Danh mục
                </h2>
                <div className="grid grid-cols-3 gap-2.5">
                  {expenseCategories.slice(0, 5).map((cat) => {
                    const isSelected = selectedExpenseCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-2 h-22 transition-all relative active:scale-95 border ${
                          isSelected
                            ? 'bg-error/12 text-error border-error/60 shadow-sm'
                            : 'bg-surface-container hover:bg-surface-container-high text-on-surface border-outline-variant/40'
                        }`}
                        onClick={() => setSelectedExpenseCategory(cat.id)}
                        type="button"
                      >
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                            isSelected
                              ? 'bg-error text-white'
                              : 'bg-surface-container-high text-on-surface-variant'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[20px]">
                            {cat.icon}
                          </span>
                        </div>
                        <span
                          className={`font-headline-sm text-[13px] truncate max-w-full leading-tight ${
                            isSelected ? 'text-error font-bold' : 'text-on-surface font-medium'
                          }`}
                        >
                          {cat.title}
                        </span>
                      </button>
                    );
                  })}
                  <button
                    className="p-3 rounded-2xl bg-surface-container-low hover:bg-surface-container border border-dashed border-outline-variant flex flex-col items-center justify-center gap-2 h-22 transition-all group"
                    type="button"
                    onClick={() => {
                      const name = prompt('Nhập tên danh mục chi tiêu mới:');
                      if (name && name.trim()) {
                        setSelectedExpenseCategory('other');
                      }
                    }}
                  >
                    <div className="w-9 h-9 rounded-xl bg-surface-container-high text-on-surface-variant group-hover:text-error flex items-center justify-center">
                      <span className="material-symbols-outlined text-[20px]">add</span>
                    </div>
                    <span className="font-body-sm text-[13px] text-on-surface-variant font-medium">
                      Thêm
                    </span>
                  </button>
                </div>
              </div>

              {/* Compact Expense Type */}
              <div className="rounded-2xl bg-surface-container p-space-md border border-outline-variant/40 space-y-2.5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="font-headline-sm text-[14px] text-on-surface font-semibold">
                    Phân loại
                  </span>
                  <span className="font-label-numeric text-[13px] text-on-surface-variant">
                    Còn lại: <strong className="text-error">{formatVND(Math.max(0, currentLimit - (currentSpent + numericExpenseAmount)))} đ</strong>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'needs', label: 'Thiết yếu' },
                    { id: 'wants', label: 'Cá nhân' }
                  ].map((item) => {
                    const active = budgetType === item.id;
                    return (
                      <button
                        key={item.id}
                        className={`py-2 rounded-xl font-headline-sm text-label-sm active:scale-95 transition-all border ${
                          active
                            ? 'bg-error/15 text-error font-bold border-error/50'
                            : 'bg-surface-container-high hover:bg-surface-variant text-on-surface-variant border-transparent'
                        }`}
                        onClick={() => setBudgetType(item.id)}
                        type="button"
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Confirmation CTA */}
              <button
                className="w-full py-3.5 px-space-md rounded-2xl bg-red-600 hover:bg-red-700 text-white font-headline-sm text-headline-sm font-bold flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-all disabled:opacity-50"
                disabled={isSubmitting}
                onClick={handleExpenseConfirm}
                type="button"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {isSubmitting ? 'progress_activity' : 'check_circle'}
                </span>
                <span>
                  {isSubmitting
                    ? 'Đang lưu...'
                    : `Lưu Chi tiêu (-${expenseAmount || '0'} đ)`}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
