import React, { useState } from 'react';

export default function TransferModal({ isOpen, onClose, onSaveSuccess }) {
  const [sourceIndex, setSourceIndex] = useState(0);
  const [targetIndex, setTargetIndex] = useState(1);
  const [transferAmount, setTransferAmount] = useState(2000000);
  const [isSwapping, setIsSwapping] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const pockets = [
    { id: 'spending', name: 'Tiêu Dùng & Sinh Hoạt', balance: 12450000, target: null, icon: 'account_balance_wallet', color: 'primary' },
    { id: 'emergency', name: 'Tích Lũy Khẩn Cấp', balance: 36000000, target: 120000000, icon: 'shield', color: 'secondary' },
    { id: 'invest', name: 'Đầu Tư Tăng Trưởng', balance: 25000000, target: 80000000, icon: 'trending_up', color: 'tertiary' },
    { id: 'travel', name: 'Quỹ Du Lịch Hè', balance: 9000000, target: 15000000, icon: 'flight_takeoff', color: 'primary' },
    { id: 'learning', name: 'Học Tập & Phát Triển', balance: 4500000, target: 10000000, icon: 'menu_book', color: 'secondary' }
  ];

  const sourcePocket = pockets[sourceIndex] || pockets[0];
  const targetPocket = pockets[targetIndex] || pockets[1];

  const formatVND = (val) => new Intl.NumberFormat('vi-VN').format(val);

  const handleSwap = () => {
    setIsSwapping(true);
    const temp = sourceIndex;
    setSourceIndex(targetIndex);
    setTargetIndex(temp);
    setTimeout(() => setIsSwapping(false), 300);
  };

  const handlePreset = (val) => {
    if (val === 'all') {
      setTransferAmount(sourcePocket.balance);
    } else {
      setTransferAmount(val);
    }
  };

  const handleTransferAmountChange = (e) => {
    const raw = e.target.value.replace(/[^0-9]/g, '');
    const num = parseInt(raw, 10) || 0;
    setTransferAmount(num);
  };

  const remainingSource = Math.max(0, sourcePocket.balance - transferAmount);
  const targetNewBalance = targetPocket.balance + transferAmount;
  const targetGoal = targetPocket.target || 120000000;
  const initialTargetPct = (targetPocket.balance / targetGoal) * 100;
  const newTargetPct = Math.min(100, (targetNewBalance / targetGoal) * 100);
  const deltaPct = (newTargetPct - initialTargetPct).toFixed(1);

  const handleConfirm = async () => {
    if (transferAmount <= 0) {
      alert('Vui lòng chọn số tiền cần chuyển.');
      return;
    }
    if (transferAmount > sourcePocket.balance) {
      alert('Số dư nguồn không đủ để thực hiện chuyển quỹ.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        type: 'transfer',
        amount: transferAmount,
        category: 'Chuyển quỹ nội bộ',
        date: new Date().toISOString().split('T')[0],
        notes: `Chuyển từ "${sourcePocket.name}" sang "${targetPocket.name}"`,
        payment_method: 'Nội bộ'
      };

      if (onSaveSuccess) {
        await onSaveSuccess(payload);
      }
      onClose();
    } catch (err) {
      alert(err.message || 'Lỗi chuyển quỹ.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-surface-container-lowest/80 backdrop-blur-md flex items-end justify-center transition-opacity duration-300">
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto no-scrollbar bg-surface rounded-t-3xl p-space-md shadow-2xl flex flex-col space-y-space-md border-t border-surface-container-high/60">
        
        {/* Screen Navigation Bar */}
        <div className="flex items-center justify-between py-space-xs">
          <div className="flex items-center gap-space-sm">
            <div className="w-10 h-10 rounded-xl bg-surface-container-high flex items-center justify-center text-primary shadow-sm">
              <span className="material-symbols-outlined text-[20px]">swap_horiz</span>
            </div>
            <div>
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Chuyển Quỹ Phân Bổ</h2>
            </div>
          </div>
          <button
            aria-label="Đóng"
            className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:text-on-surface active:scale-90 transition-transform"
            type="button"
            onClick={onClose}
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* From / To Tactical Card Pair */}
        <div className="relative bg-surface-container-low rounded-2xl p-space-md shadow-md space-y-space-sm flex-shrink-0">
          <div className="absolute -top-10 -right-10 w-36 h-36 bg-primary/10 rounded-full blur-3xl pointer-events-none"></div>
          
          {/* FROM Pocket Card */}
          <div className="relative bg-surface-container rounded-xl p-space-md transition-all duration-200">
            <div className="flex items-center justify-between mb-space-xs">
              <div className="flex items-center gap-1.5 text-on-surface-variant">
                <span className="material-symbols-outlined text-[15px] text-primary">arrow_circle_up</span>
                <span className="font-label-sm text-label-sm uppercase tracking-wider font-semibold">Từ nguồn quỹ</span>
              </div>
              <span className="font-label-numeric text-label-sm text-primary bg-primary/10 px-2 py-0.5 rounded-full">Khả dụng</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-space-sm min-w-0">
                <div className="w-11 h-11 rounded-xl bg-surface-container-high flex items-center justify-center flex-shrink-0 text-primary">
                  <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                    {sourcePocket.icon}
                  </span>
                </div>
                <div className="min-w-0">
                  <h3 className="font-headline-sm text-headline-sm text-on-surface truncate">{sourcePocket.name}</h3>
                  <p className="font-label-numeric text-label-numeric text-on-surface-variant">{formatVND(sourcePocket.balance)} ₫</p>
                </div>
              </div>
              <button
                aria-label="Đổi ví nguồn"
                className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors flex-shrink-0"
                onClick={() => setSourceIndex((prev) => (prev + 1) % pockets.length)}
                type="button"
              >
                <span className="material-symbols-outlined text-[18px]">expand_more</span>
              </button>
            </div>
          </div>

          {/* Swap Center Pivot Button */}
          <div className="relative flex items-center justify-center my-[-10px] z-10">
            <button
              aria-label="Hoán đổi nguồn và đích"
              className="group w-11 h-11 rounded-full bg-primary-container text-on-primary flex items-center justify-center shadow-lg active:scale-90 transition-transform"
              onClick={handleSwap}
              type="button"
            >
              <span className={`material-symbols-outlined text-[20px] transition-transform duration-300 ${isSwapping ? 'rotate-180' : ''}`}>
                swap_vert
              </span>
            </button>
          </div>

          {/* TO Pocket Card */}
          <div className="relative bg-surface-container rounded-xl p-space-md transition-all duration-200">
            <div className="flex items-center justify-between mb-space-xs">
              <div className="flex items-center gap-1.5 text-on-surface-variant">
                <span className="material-symbols-outlined text-[15px] text-secondary">arrow_circle_down</span>
                <span className="font-label-sm text-label-sm uppercase tracking-wider font-semibold">Đến quỹ mục tiêu</span>
              </div>
              <span className="font-label-numeric text-label-sm text-secondary bg-secondary-container/40 px-2 py-0.5 rounded-full">
                Tiến độ {initialTargetPct.toFixed(0)}%
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-space-sm min-w-0">
                <div className="w-11 h-11 rounded-xl bg-surface-container-high flex items-center justify-center flex-shrink-0 text-secondary">
                  <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                    {targetPocket.icon}
                  </span>
                </div>
                <div className="min-w-0">
                  <h3 className="font-headline-sm text-headline-sm text-on-surface truncate">{targetPocket.name}</h3>
                  <p className="font-label-numeric text-label-numeric text-on-surface-variant">
                    <span>{formatVND(targetPocket.balance)} ₫</span>
                    {targetPocket.target && (
                      <span className="text-outline"> / {(targetPocket.target / 1000000).toFixed(0)}M ₫</span>
                    )}
                  </p>
                </div>
              </div>
              <button
                aria-label="Đổi ví đích"
                className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors flex-shrink-0"
                onClick={() => setTargetIndex((prev) => (prev + 1) % pockets.length)}
                type="button"
              >
                <span className="material-symbols-outlined text-[18px]">expand_more</span>
              </button>
            </div>
          </div>

          {/* Pocket Select Carousel */}
          <div className="pt-space-xs">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
              {pockets.map((p, idx) => {
                const isSelected = idx === sourceIndex || idx === targetIndex;
                return (
                  <button
                    key={p.id}
                    className={`finance-pocket-chip ${isSelected ? 'active' : ''}`}
                    onClick={() => {
                      if (sourceIndex !== idx) setTargetIndex(idx);
                    }}
                    type="button"
                  >
                    {p.name.split(' ')[0]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Hero Amount Module */}
        <div className="bg-surface-container-low rounded-2xl p-4 pb-4 shadow-md text-center space-y-3 relative overflow-hidden flex-shrink-0">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-60"></div>
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
            Số tiền chuyển điều phối
          </span>
          <div className="flex items-center justify-center gap-1.5 py-1 max-w-xs mx-auto bg-surface-container/60 px-3 py-1.5 rounded-xl border border-primary/20 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all">
            <input
              aria-label="Số tiền chuyển"
              className="w-full text-center bg-transparent font-headline-lg-mobile text-headline-lg-mobile text-primary font-bold outline-none border-none p-0 focus:ring-0 placeholder:text-primary/30 font-label-numeric"
              inputMode="numeric"
              placeholder="0"
              type="text"
              value={transferAmount > 0 ? formatVND(transferAmount) : ''}
              onChange={handleTransferAmountChange}
              onFocus={(e) => e.target.select()}
            />
            <span className="font-headline-sm text-headline-sm text-primary/80 font-medium select-none">₫</span>
          </div>

          {/* Dynamic Status Info Bar */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container text-on-surface-variant">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
            <span className="font-label-sm text-label-sm">Số dư nguồn sau chuyển:</span>
            <span className="font-label-numeric text-label-sm text-on-surface font-semibold">
              {formatVND(remainingSource)} ₫
            </span>
          </div>

          {/* Fast Preset Pills Grid */}
          <div className="grid grid-cols-6 gap-1.5 pt-2 pb-1">
            {[
              { label: '+200k', val: 200000 },
              { label: '+500k', val: 500000 },
              { label: '+1M', val: 1000000 },
              { label: '+2M', val: 2000000 },
              { label: '+5M', val: 5000000 },
              { label: 'Toàn bộ', val: 'all' }
            ].map((item) => {
              const isSelected = item.val === 'all'
                ? transferAmount === sourcePocket.balance
                : transferAmount === item.val;
              return (
                <button
                  key={item.label}
                  className={`finance-preset-btn ${isSelected ? 'active' : ''}`}
                  onClick={() => handlePreset(item.val)}
                  type="button"
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Visual Impact Card */}
        <div className="bg-surface-container-low rounded-2xl p-space-md shadow-md space-y-space-sm relative flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-tertiary">analytics</span>
              <h4 className="font-headline-sm text-headline-sm text-on-surface">Tác Động Mục Tiêu Quỹ</h4>
            </div>
            <span className="font-label-numeric text-label-sm text-primary font-medium flex items-center gap-0.5">
              <span className="material-symbols-outlined text-[14px]">trending_up</span>
              +{deltaPct}%
            </span>
          </div>

          {/* Impact Delta Numbers */}
          <div className="flex items-center justify-between text-on-surface-variant font-label-numeric text-label-sm py-0.5">
            <span>{formatVND(targetPocket.balance)} ₫ ({initialTargetPct.toFixed(1)}%)</span>
            <span className="text-primary font-semibold">→ {formatVND(targetNewBalance)} ₫ ({newTargetPct.toFixed(1)}%)</span>
          </div>

          {/* Dual Segment Neon Progress Bar */}
          <div className="w-full h-3 rounded-full bg-surface-container-high p-0.5 overflow-hidden flex relative">
            <div
              className="h-full rounded-l-full bg-secondary-container transition-all duration-300"
              style={{ width: `${initialTargetPct}%` }}
            ></div>
            <div
              className="h-full bg-gradient-to-r from-primary-container to-primary shadow-[0_0_12px_rgba(78,222,163,0.6)] transition-all duration-300"
              style={{ width: `${Math.max(1, newTargetPct - initialTargetPct)}%` }}
            ></div>
          </div>
          <div className="flex items-center justify-between font-label-sm text-label-sm text-outline pt-0.5">
            <span>Mốc hiện tại</span>
            <span>Mục tiêu: {formatVND(targetGoal)} ₫</span>
          </div>
        </div>

        {/* Primary Ergonomic Action Anchor */}
        <div className="pt-space-xs flex-shrink-0 pb-6">
          <button
            className="w-full h-14 rounded-2xl bg-gradient-to-r from-secondary-container via-primary-container to-primary text-on-primary font-headline-sm text-headline-sm flex items-center justify-center gap-2 shadow-[0_10px_25px_-5px_rgba(16,185,129,0.3)] active:scale-[0.98] transition-transform disabled:opacity-50"
            disabled={isSubmitting}
            onClick={handleConfirm}
            type="button"
          >
            <span className="material-symbols-outlined text-[20px]">
              {isSubmitting ? 'progress_activity' : 'bolt'}
            </span>
            <span>
              {isSubmitting ? 'Đang thực hiện chuyển...' : `Xác Nhận Chuyển ${formatVND(transferAmount)} ₫`}
            </span>
          </button>
        </div>

      </div>
    </div>
  );
}
