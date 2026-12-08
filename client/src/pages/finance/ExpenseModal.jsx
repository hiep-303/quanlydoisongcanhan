import React, { useState, useEffect } from 'react';

export default function ExpenseModal({ isOpen, onClose, onSwitchToIncome, onSaveSuccess, currentBudgets = [] }) {
  const [amount, setAmount] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('dining');
  const [budgetType, setBudgetType] = useState('needs'); // 'needs' | 'wants'
  const [deductWeekly, setDeductWeekly] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAmount('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const categories = [
    { id: 'dining', name: 'Ăn uống & Cafe', icon: 'restaurant', dbName: 'Ăn uống' },
    { id: 'shopping', name: 'Mua sắm', icon: 'shopping_bag', dbName: 'Mua sắm & Gia dụng' },
    { id: 'bills', name: 'Hóa đơn điện nước', icon: 'receipt_long', dbName: 'Nhà ở & Tiện ích' },
    { id: 'commute', name: 'Di chuyển', icon: 'local_gas_station', dbName: 'Đi lại & Xăng xe' },
    { id: 'leisure', name: 'Giải trí', icon: 'sports_esports', dbName: 'Giải trí' },
  ];

  const presets = [
    { label: '+50k', val: 50000 },
    { label: '+100k', val: 100000 },
    { label: '+200k', val: 200000 },
    { label: '+500k', val: 500000 },
    { label: '+1M', val: 1000000 },
    { label: '+2M', val: 2000000 },
  ];

  const parseNumber = (val) => {
    if (!val) return 0;
    return parseFloat(val.toString().replace(/\./g, '').replace(/,/g, '')) || 0;
  };

  const formatVND = (num) => {
    if (!num && num !== 0) return '0';
    return new Intl.NumberFormat('vi-VN').format(num);
  };

  const handleAmountChange = (e) => {
    const raw = e.target.value.replace(/[^0-9]/g, '');
    const num = parseInt(raw, 10) || 0;
    setAmount(num > 0 ? formatVND(num) : '');
  };

  const handleAddPreset = (val) => {
    const cur = parseNumber(amount);
    const next = cur + val;
    setAmount(formatVND(next));
  };

  const handleClearAmount = () => {
    setAmount('');
  };

  const selectedCategoryObj = categories.find(c => c.id === selectedCategory) || categories[0];
  const numericAmount = parseNumber(amount);

  // Budget calculations
  const categoryBudget = currentBudgets.find(b => b.category === selectedCategoryObj.dbName) || {
    monthly_limit: 8000000,
    spent: 5200000
  };

  const currentSpent = categoryBudget.spent || 5200000;
  const currentLimit = categoryBudget.monthly_limit || 8000000;
  const baselinePct = Math.min(100, (currentSpent / currentLimit) * 100);
  const projectedIncrementPct = Math.min(100 - baselinePct, (numericAmount / currentLimit) * 100);
  const totalProjectedPct = Math.min(100, ((currentSpent + numericAmount) / currentLimit) * 100);

  const handleConfirm = async () => {
    if (numericAmount <= 0) {
      alert('Vui lòng chọn hoặc nhập số tiền chi tiêu lớn hơn 0.');
      return;
    }

    setIsSubmitting(true);
    try {
      const catLabel = selectedCategoryObj?.name || selectedCategoryObj?.title || selectedCategoryObj?.dbName || 'Chi tiêu';
      const payload = {
        type: 'expense',
        amount: numericAmount,
        category: selectedCategoryObj?.dbName || 'Khác',
        date: new Date().toISOString().split('T')[0],
        notes: `${catLabel} [${budgetType === 'needs' ? 'Thiết yếu' : 'Lối sống'}]${deductWeekly ? ' (Trừ hạn mức tuần)' : ''}`,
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

  return (
    <div className="fixed inset-0 z-50 bg-surface-container-lowest/80 backdrop-blur-md flex items-end justify-center transition-opacity duration-300">
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto no-scrollbar bg-surface rounded-t-3xl p-space-md shadow-2xl flex flex-col space-y-space-md border-t border-surface-container-high/60">
        
        {/* Top Segmented Switcher & Close */}
        <div className="flex items-center justify-between gap-space-sm pt-space-xs">
          <div className="flex items-center bg-surface-container-low p-1 rounded-xl shadow-inner flex-1 max-w-[280px]">
            <button
              className="flex-1 py-1.5 px-3 rounded-lg text-center font-headline-sm text-body-sm text-on-surface-variant hover:text-on-surface transition-all active:scale-95"
              type="button"
              onClick={() => {
                onClose();
                if (onSwitchToIncome) onSwitchToIncome();
              }}
            >
              Thu nhập
            </button>
            <button
              className="flex-1 py-1.5 px-3 rounded-lg text-center font-headline-sm text-body-sm bg-gradient-to-r from-error/90 to-error-container text-on-error shadow-sm font-semibold transition-all"
              type="button"
            >
              Chi tiêu
            </button>
          </div>
          <button
            aria-label="Đóng giao diện"
            className="w-10 h-10 rounded-full bg-surface-container-low text-on-surface-variant flex items-center justify-center hover:text-on-surface hover:bg-surface-container active:scale-90 transition-all shadow-sm"
            type="button"
            onClick={onClose}
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Hero Amount Card */}
        <section className="flex flex-col bg-surface-container-low rounded-2xl p-space-md shadow-md relative overflow-hidden">
          <div className="flex items-center justify-between mb-space-xs">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
              SỐ TIỀN CHI TIÊU
            </span>
            <span className="font-label-numeric text-label-sm text-error bg-error-container/40 px-2 py-0.5 rounded-full">
              VND (đ)
            </span>
          </div>

          {/* Main Live Amount Display & Custom Input */}
          <div className="flex items-center gap-2 my-2 bg-surface-container/60 px-3 py-2 rounded-xl border border-error/20 focus-within:border-error focus-within:ring-2 focus-within:ring-error/20 transition-all">
            <span className="font-display-lg-mobile text-display-lg-mobile text-error font-bold select-none leading-none">-</span>
            <input
              aria-label="Số tiền chi tiêu"
              autoFocus
              className="w-full bg-transparent font-display-lg-mobile text-display-lg-mobile text-on-surface tracking-tight font-bold font-label-numeric outline-none border-none p-0 focus:ring-0 placeholder:text-on-surface-variant/30"
              inputMode="numeric"
              placeholder="0"
              type="text"
              value={amount}
              onChange={handleAmountChange}
              onFocus={(e) => e.target.select()}
            />
            <span className="font-headline-sm text-headline-sm text-on-surface-variant font-label-numeric select-none">đ</span>
            {amount && (
              <button
                type="button"
                onClick={handleClearAmount}
                aria-label="Xóa số tiền"
                className="w-8 h-8 rounded-full bg-surface-container-high hover:bg-surface-bright flex items-center justify-center text-on-surface-variant hover:text-on-surface active:scale-90 transition-all shrink-0"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            )}
          </div>

          {/* Instant Limit Meter Pill */}
          <div className="flex items-center gap-2 mt-1">
            <div className="flex items-center gap-1 bg-surface-container px-2.5 py-1 rounded-full text-body-sm text-on-surface-variant">
              <span className="w-1.5 h-1.5 rounded-full bg-tertiary"></span>
              <span className="font-body-sm text-body-sm font-label-numeric">
                Chiếm {((numericAmount / 25000000) * 100).toFixed(1)}% hạn mức tháng
              </span>
            </div>
            <div className={`flex items-center gap-1 bg-surface-container px-2.5 py-1 rounded-full text-body-sm ${numericAmount > 0 && totalProjectedPct > 90 ? 'text-error' : 'text-primary'}`}>
              <span className="material-symbols-outlined text-[14px]">
                {numericAmount > 0 && totalProjectedPct > 90 ? 'warning' : 'verified'}
              </span>
              <span className="font-body-sm text-body-sm">
                {numericAmount > 0 && totalProjectedPct > 90 ? 'Vượt ngưỡng an toàn' : 'Trong ngân sách'}
              </span>
            </div>
          </div>

          {/* Numeric Quick Presets */}
          <div className="grid grid-cols-6 gap-1.5 mt-space-md pt-space-xs">
            {presets.map((p) => (
              <button
                key={p.val}
                className="py-2 px-1 rounded-lg bg-surface-container text-center font-label-numeric text-label-sm text-on-surface hover:bg-surface-container-high active:scale-95 transition-all font-medium"
                onClick={() => handleAddPreset(p.val)}
                type="button"
              >
                {p.label}
              </button>
            ))}
          </div>
        </section>

        {/* Expense Categories Grid */}
        <section className="flex flex-col">
          <div className="flex items-center justify-between mb-space-xs px-0.5">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">Danh mục chi tiêu</h2>
            <span className="font-label-numeric text-label-sm text-on-surface-variant">5 mục khả dụng</span>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  className={`relative flex flex-col items-center justify-center p-3 rounded-2xl shadow-sm active:scale-95 transition-all cursor-pointer group border ${
                    isSelected
                      ? 'bg-surface-container text-on-surface border-error/50 shadow-[0_0_12px_rgba(255,180,171,0.15)]'
                      : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface border-transparent'
                  }`}
                  style={isSelected ? { borderColor: 'rgba(255, 180, 171, 0.5)' } : {}}
                  onClick={() => setSelectedCategory(cat.id)}
                  type="button"
                >
                  {isSelected && (
                    <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-error flex items-center justify-center text-on-error">
                      <span className="material-symbols-outlined text-[12px] font-bold">check</span>
                    </span>
                  )}
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center mb-1.5 transition-transform group-hover:scale-105 ${
                      isSelected
                        ? 'bg-error-container/30 text-error'
                        : 'bg-surface-container text-on-surface-variant'
                    }`}
                  >
                    <span
                      className="material-symbols-outlined text-[24px]"
                      style={isSelected ? { fontVariationSettings: "'FILL' 1" } : {}}
                    >
                      {cat.icon}
                    </span>
                  </div>
                  <span className="font-headline-sm text-body-sm text-center line-clamp-1">
                    {cat.name}
                  </span>
                </button>
              );
            })}
            {/* Create category pill */}
            <button
              className="flex flex-col items-center justify-center p-3 rounded-2xl bg-surface-container-lowest text-primary hover:bg-surface-container-low active:scale-95 transition-all cursor-pointer group"
              type="button"
              onClick={() => {
                const name = prompt('Nhập tên danh mục chi tiêu mới:');
                if (name && name.trim()) {
                  setSelectedCategory('shopping');
                }
              }}
            >
              <div className="w-11 h-11 rounded-xl bg-surface-container-high text-primary flex items-center justify-center mb-1.5 transition-transform group-hover:scale-110">
                <span className="material-symbols-outlined text-[22px]">add</span>
              </div>
              <span className="font-headline-sm text-body-sm text-primary text-center">Thêm mới</span>
            </button>
          </div>
        </section>

        {/* Budget Impact & Allocation Panel */}
        <section className="flex flex-col bg-surface-container-low rounded-2xl p-space-md shadow-md mb-space-lg">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-error">monitoring</span>
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
                TÌNH TRẠNG NGÂN SÁCH DANH MỤC
              </span>
            </div>
            <span className="font-label-numeric text-label-sm text-primary">
              {totalProjectedPct > 90 ? 'Cảnh báo' : 'An toàn'}
            </span>
          </div>

          <div className="flex items-baseline justify-between mb-1.5">
            <span className="font-headline-sm text-body-md text-on-surface font-semibold">
              {selectedCategoryObj.name}
            </span>
            <div className="flex items-baseline gap-1 font-label-numeric">
              <span className="font-label-numeric text-body-md text-on-surface font-semibold">
                {((currentSpent + numericAmount) / 1000000).toFixed(2)}M
              </span>
              <span className="font-label-numeric text-label-sm text-on-surface-variant">
                / {(currentLimit / 1000000).toFixed(1)}M đ
              </span>
              <span className="font-label-numeric text-body-sm text-error ml-1">
                ({totalProjectedPct.toFixed(1)}%)
              </span>
            </div>
          </div>

          {/* Dual-layer visual progress track */}
          <div className="w-full bg-surface-container h-2 rounded-full overflow-hidden relative mb-3">
            {/* Baseline spent */}
            <div
              className="bg-surface-bright h-full absolute left-0 top-0 rounded-full transition-all duration-300"
              style={{ width: `${baselinePct}%` }}
            ></div>
            {/* Projected increment */}
            <div
              className="bg-gradient-to-r from-error to-error-container h-full absolute top-0 rounded-r-full transition-all duration-300"
              style={{ left: `${baselinePct}%`, width: `${projectedIncrementPct}%` }}
            ></div>
          </div>

          {/* Smart Budget Split Switches */}
          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-1.5">
              <button
                className={`px-2.5 py-1 rounded-lg font-headline-sm text-body-sm transition-all active:scale-95 ${
                  budgetType === 'needs'
                    ? 'bg-surface-container text-primary font-semibold'
                    : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface'
                }`}
                onClick={() => setBudgetType('needs')}
                type="button"
              >
                Cần thiết (Needs)
              </button>
              <button
                className={`px-2.5 py-1 rounded-lg font-headline-sm text-body-sm transition-all active:scale-95 ${
                  budgetType === 'wants'
                    ? 'bg-surface-container text-primary font-semibold'
                    : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface'
                }`}
                onClick={() => setBudgetType('wants')}
                type="button"
              >
                Mong muốn (Wants)
              </button>
            </div>
            <div
              className="flex items-center gap-1 text-on-surface-variant cursor-pointer select-none"
              onClick={() => setDeductWeekly((prev) => !prev)}
            >
              <span className="font-label-sm text-label-sm">Trừ hạn mức tuần</span>
              <span
                className={`material-symbols-outlined text-[18px] transition-colors ${
                  deductWeekly ? 'text-primary' : 'text-outline'
                }`}
                style={deductWeekly ? { fontVariationSettings: "'FILL' 1" } : {}}
              >
                {deductWeekly ? 'toggle_on' : 'toggle_off'}
              </span>
            </div>
          </div>
        </section>

        {/* Sticky Confirmation CTA Section */}
        <div className="flex flex-col gap-2 mt-auto pt-2">
          <button
            className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-error to-[#b3261e] text-on-error font-headline-md text-headline-sm font-semibold shadow-lg shadow-error/20 flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50"
            disabled={isSubmitting}
            onClick={handleConfirm}
            type="button"
          >
            <span className="material-symbols-outlined text-[22px]">
              {isSubmitting ? 'progress_activity' : 'arrow_downward'}
            </span>
            <span>
              {isSubmitting
                ? 'Đang cập nhật...'
                : numericAmount > 0
                ? `Xác nhận Chi tiêu (- ${formatVND(numericAmount)} đ)`
                : 'Xác nhận Chi tiêu'}
            </span>
          </button>
          <p className="font-body-sm text-body-sm text-on-surface-variant text-center select-none">
            Tự động cập nhật tức thời vào hạn mức ngân sách tháng
          </p>
        </div>

      </div>
    </div>
  );
}
