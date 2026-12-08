import React, { useState, useEffect } from 'react';

export default function NewTransactionModal({ isOpen, onClose, onSaveSuccess, defaultType = 'expense' }) {
  const [txType, setTxType] = useState(defaultType); // 'expense' | 'income' | 'transfer'
  const [amount, setAmount] = useState('');
  const [categoryName, setCategoryName] = useState('Ăn uống');
  const [walletSource, setWalletSource] = useState('Ví Chính');
  const [txDate, setTxDate] = useState(new Date().toISOString().split('T')[0]);
  const [note, setNote] = useState('Cơm trưa văn phòng');
  const [continuous, setContinuous] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAmount('');
      setTxType(defaultType);
    }
  }, [isOpen, defaultType]);

  if (!isOpen) return null;

  const parseNumber = (val) => {
    if (!val) return 0;
    return parseFloat(val.toString().replace(/\./g, '').replace(/,/g, '')) || 0;
  };

  const formatVND = (num) => {
    if (!num && num !== 0) return '0';
    return new Intl.NumberFormat('vi-VN').format(num);
  };

  const categories = [
    { name: 'Ăn uống', icon: 'restaurant' },
    { name: 'Mua sắm', icon: 'shopping_bag' },
    { name: 'Đi lại', icon: 'directions_car' },
    { name: 'Hóa đơn', icon: 'receipt_long' },
    { name: 'Khác', icon: 'category' }
  ];

  const handleAmountChange = (e) => {
    const raw = e.target.value.replace(/[^0-9]/g, '');
    const num = parseInt(raw, 10) || 0;
    setAmount(num > 0 ? formatVND(num) : '');
  };

  const handleAddAmount = (delta) => {
    const cur = parseNumber(amount);
    const next = cur + delta;
    setAmount(formatVND(next));
  };

  const handleResetAmount = () => {
    setAmount('');
  };

  const handleSave = async () => {
    const num = parseNumber(amount);
    if (num <= 0) {
      alert('Vui lòng nhập số tiền hợp lệ lớn hơn 0.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        type: txType,
        amount: num,
        category: categoryName,
        date: txDate,
        notes: note,
        payment_method: walletSource
      };

      if (onSaveSuccess) {
        await onSaveSuccess(payload);
      }

      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 1500);

      if (continuous) {
        setAmount('');
        setNote('');
      } else {
        setTimeout(() => onClose(), 600);
      }
    } catch (err) {
      alert(err.message || 'Lỗi lưu giao dịch.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const glowColor =
    txType === 'expense'
      ? 'bg-error/15'
      : txType === 'income'
      ? 'bg-primary/15'
      : 'bg-secondary/15';

  const amountColor =
    txType === 'expense'
      ? 'text-error'
      : txType === 'income'
      ? 'text-primary'
      : 'text-secondary';

  const amountPrefix = txType === 'expense' ? '-' : txType === 'income' ? '+' : '⇄';

  return (
    <div className="fixed inset-0 z-50 bg-surface-container-lowest/80 backdrop-blur-md flex items-end justify-center transition-opacity duration-300">
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto no-scrollbar bg-surface rounded-t-3xl p-space-md shadow-2xl flex flex-col space-y-4 relative border-t border-surface-container-high/60">
        
        {/* Ambient Glow */}
        <div className={`absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-32 ${glowColor} blur-3xl pointer-events-none rounded-full transition-all duration-500`}></div>

        {/* 1. Header / Modal Controls */}
        <div className="flex items-center justify-between z-10">
          <div className="flex items-center space-x-2">
            <div className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse"></div>
            <span className="font-headline-sm text-headline-sm text-on-surface font-semibold">
              Thêm Giao Dịch
            </span>
          </div>
          <button
            aria-label="Đóng biểu mẫu"
            className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface active:scale-95 transition-transform"
            onClick={onClose}
            type="button"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Transaction Mode Tabs */}
        <div className="grid grid-cols-3 gap-1 bg-surface-container-lowest p-1 rounded-xl z-10 text-center">
          <button
            className={`py-2 rounded-lg font-headline-sm text-headline-sm transition-all font-semibold ${
              txType === 'expense'
                ? 'text-on-error bg-error/90 shadow-md'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
            onClick={() => setTxType('expense')}
            type="button"
          >
            Chi Tiêu
          </button>
          <button
            className={`py-2 rounded-lg font-headline-sm text-headline-sm transition-all font-semibold ${
              txType === 'income'
                ? 'text-on-primary bg-primary shadow-md'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
            onClick={() => setTxType('income')}
            type="button"
          >
            Thu Nhập
          </button>
          <button
            className={`py-2 rounded-lg font-headline-sm text-headline-sm transition-all font-semibold ${
              txType === 'transfer'
                ? 'text-on-secondary bg-secondary shadow-md'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
            onClick={() => setTxType('transfer')}
            type="button"
          >
            Chuyển Quỹ
          </button>
        </div>

        {/* 2. Hero Display: Amount Input */}
        <div className="flex flex-col items-center justify-center py-3 bg-surface-container rounded-2xl z-10 space-y-1">
          <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider font-semibold">
            Số tiền giao dịch
          </span>
          <div className="flex items-center justify-center w-full max-w-xs px-3 py-1.5 my-1 bg-surface-container-high/50 rounded-xl border border-outline/20 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all">
            <span className={`font-display-lg-mobile text-display-lg-mobile font-semibold select-none leading-none mr-1 ${amountColor}`}>
              {amountPrefix}
            </span>
            <input
              aria-label="Số tiền giao dịch"
              autoFocus
              className={`w-full text-center bg-transparent font-display-lg-mobile text-display-lg-mobile tracking-tight font-bold font-label-numeric outline-none border-none p-0 focus:ring-0 placeholder:text-on-surface-variant/30 ${amountColor}`}
              inputMode="numeric"
              placeholder="0"
              type="text"
              value={amount}
              onChange={handleAmountChange}
              onFocus={(e) => e.target.select()}
            />
            <span className="font-label-numeric text-label-numeric text-on-surface-variant ml-1 select-none">đ</span>
            {amount && (
              <button
                type="button"
                onClick={handleResetAmount}
                aria-label="Xóa số tiền"
                className="w-7 h-7 rounded-full bg-surface-container-highest hover:bg-surface-bright flex items-center justify-center text-on-surface-variant hover:text-on-surface active:scale-90 transition-all shrink-0 ml-1"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            )}
          </div>

          {/* Quick Value Booster Chips */}
          <div className="flex items-center space-x-1.5 overflow-x-auto w-full px-2 pt-2 no-scrollbar justify-center">
            {[50000, 100000, 200000, 500000, 1000000].map((delta) => (
              <button
                key={delta}
                className="px-2.5 py-1 rounded-full bg-surface-container-high text-on-surface text-body-sm font-label-numeric shrink-0 active:scale-90 transition-transform hover:bg-surface-container-highest"
                onClick={() => handleAddAmount(delta)}
                type="button"
              >
                +{delta >= 1000000 ? `${delta / 1000000}M` : `${delta / 1000}k`}
              </button>
            ))}
            <button
              aria-label="Đặt lại số tiền"
              className="px-2.5 py-1 rounded-full bg-surface-container-highest text-on-surface-variant text-body-sm font-body-sm shrink-0 active:scale-90 transition-transform flex items-center hover:text-on-surface"
              onClick={handleResetAmount}
              type="button"
            >
              <span className="material-symbols-outlined text-[14px]">backspace</span>
            </button>
          </div>
        </div>

        {/* 3. Core Context Fields */}
        {/* Category Quick Grid */}
        <div className="flex flex-col space-y-2 z-10">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider font-semibold">
              Danh mục
            </span>
            <span className="font-body-sm text-body-sm text-primary font-medium">{categoryName}</span>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {categories.map((c) => {
              const active = categoryName === c.name;
              return (
                <button
                  key={c.name}
                  className={`flex flex-col items-center p-2 rounded-xl active:scale-95 transition-all border ${
                    active
                      ? 'bg-surface-container-highest text-on-surface border-primary/40 font-semibold shadow-[0_0_10px_rgba(78,222,163,0.15)]'
                      : 'bg-surface-container text-on-surface-variant hover:text-on-surface border-transparent'
                  }`}
                  style={active ? { borderColor: 'rgba(78, 222, 163, 0.4)' } : {}}
                  onClick={() => setCategoryName(c.name)}
                  type="button"
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center mb-1 ${
                      active
                        ? txType === 'expense'
                          ? 'bg-error-container text-on-error-container'
                          : 'bg-primary-container text-on-primary-container'
                        : 'bg-surface-container-high text-on-surface-variant'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">{c.icon}</span>
                  </div>
                  <span className="font-body-sm text-body-sm truncate max-w-full">{c.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Date Selector Row */}
        <div className="z-10">
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container border border-outline-variant/40 text-left relative">
            <div className="flex items-center space-x-2.5 min-w-0 flex-1">
              <div className="w-9 h-9 rounded-lg bg-surface-container-high text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[18px]">calendar_today</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-headline-sm text-body-sm text-on-surface-variant">Ngày ghi</div>
                <input
                  className="bg-transparent font-label-numeric text-body-md text-on-surface font-semibold border-none outline-none p-0 w-full cursor-pointer"
                  type="date"
                  value={txDate}
                  onChange={(e) => setTxDate(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        {/* One-Touch Note Tags & Input */}
        <div className="flex flex-col space-y-2 z-10">
          <div className="flex items-center space-x-2 bg-surface-container px-3 py-2 rounded-xl">
            <span className="material-symbols-outlined text-on-surface-variant text-[18px]">edit_note</span>
            <input
              className="bg-transparent text-on-surface font-body-md text-body-md placeholder-on-surface-variant/50 focus:outline-none w-full"
              placeholder="Ghi chú giao dịch..."
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <div className="flex items-center space-x-1.5 overflow-x-auto no-scrollbar py-0.5">
            {['Cafe sáng', 'Cơm trưa văn phòng', 'Siêu thị WinMart', 'Đổ xăng Petrolimex'].map((tag) => (
              <button
                key={tag}
                className={`px-2.5 py-1 rounded-lg text-body-sm whitespace-nowrap active:scale-95 transition-all border ${
                  note === tag
                    ? 'bg-surface-container-high text-primary font-semibold border-primary/40 shadow-[0_0_10px_rgba(78,222,163,0.15)]'
                    : 'bg-surface-container text-on-surface-variant hover:text-on-surface border-transparent'
                }`}
                style={note === tag ? { borderColor: 'rgba(78, 222, 163, 0.4)', color: '#4edea3' } : {}}
                onClick={() => setNote(tag)}
                type="button"
              >
                #{tag.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        {/* 4. Bottom Sticky Action Zone */}
        <div className="flex flex-col space-y-3 pt-2">
          {/* Continuous Input Toggle */}
          <div className="flex items-center justify-between px-2">
            <span className="font-body-sm text-body-sm text-on-surface-variant">
              Tiếp tục thêm giao dịch khác sau khi lưu
            </span>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                checked={continuous}
                className="sr-only peer"
                onChange={(e) => setContinuous(e.target.checked)}
                type="checkbox"
              />
              <div className="w-11 h-6 bg-surface-container-high peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-surface after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-on-surface after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </label>
          </div>

          {/* Primary Action Button */}
          <button
            className="w-full h-13 py-3.5 rounded-2xl bg-primary hover:bg-primary-fixed text-on-primary font-headline-sm text-headline-sm font-semibold flex items-center justify-center space-x-2 shadow-[0_0_24px_-4px_rgba(78,222,163,0.35)] active:scale-[0.99] transition-all disabled:opacity-50"
            disabled={isSubmitting}
            onClick={handleSave}
            type="button"
          >
            <span className="material-symbols-outlined text-[20px]">
              {isSubmitting ? 'progress_activity' : justSaved ? 'done' : 'check_circle'}
            </span>
            <span>
              {isSubmitting ? 'Đang ghi sổ...' : justSaved ? 'Đã Lưu Thành Công!' : 'Lưu Giao Dịch'}
            </span>
          </button>
        </div>

      </div>
    </div>
  );
}
