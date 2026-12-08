import React, { useState } from 'react';
import {
  evaluatePhase1Status,
  calculateRebalanceScenarios,
  applyRebalanceToGoal,
  buildTwoPhaseData
} from './twoPhaseUtils';

// Chuyển chuỗi hạn chót (DD/MM/YYYY, YYYY-MM-DD, kèm (+30 ngày)...) về dạng ISO YYYY-MM-DD
function parseDeadline(rawDeadline) {
  if (!rawDeadline) {
    return { iso: new Date().toISOString().split('T')[0], note: '' };
  }

  const str = String(rawDeadline).trim();
  let note = '';
  const noteMatch = str.match(/\s*(\([^)]+\))/);
  if (noteMatch) {
    note = noteMatch[1].trim();
  }
  const cleanStr = str.replace(/\s*\([^)]+\)/, '').trim();

  // Kiểm tra định dạng DD/MM/YYYY hoặc DD-MM-YYYY
  const dmyMatch = cleanStr.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, '0');
    const month = dmyMatch[2].padStart(2, '0');
    const year = dmyMatch[3];
    return { iso: `${year}-${month}-${day}`, note };
  }

  // Kiểm tra định dạng YYYY-MM-DD
  const ymdMatch = cleanStr.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (ymdMatch) {
    const year = ymdMatch[1];
    const month = ymdMatch[2].padStart(2, '0');
    const day = ymdMatch[3].padStart(2, '0');
    return { iso: `${year}-${month}-${day}`, note };
  }

  return { iso: '2026-12-31', note };
}

// Chuyển ISO YYYY-MM-DD thành hiển thị chuẩn DD/MM/YYYY (kèm ghi chú nếu có)
function formatIsoToDisplay(isoStr, note = '') {
  if (!isoStr) return '';
  const parts = isoStr.split('-');
  if (parts.length === 3) {
    const displayDate = `${parts[2]}/${parts[1]}/${parts[0]}`;
    return note ? `${displayDate} ${note}` : displayDate;
  }
  return note ? `${isoStr} ${note}` : isoStr;
}

export default function TwoPhaseGoalModal({
  goal,
  onClose,
  onApplyAdjustment,
  onShowToast
}) {
  if (!goal) return null;

  // Lấy dữ liệu 2 kỳ hạn hiện tại của mục tiêu
  const twoPhaseData = goal.twoPhase;

  // CHỈ BẬT KHI MỤC TIÊU THỰC SỰ CÓ twoPhase VÀ enabled !== false
  const [modalEnableTwoPhase, setModalEnableTwoPhase] = useState(
    Boolean(twoPhaseData && twoPhaseData.enabled !== false)
  );

  const [customTitle, setCustomTitle] = useState(goal.title || '');
  // Single Source of Truth: actual progress ALWAYS comes from real completed tasks / finance (goal.currentValue)
  const realCurrentValue = Math.max(0, parseFloat(goal.currentValue) || 0);
  const [customTotalTarget, setCustomTotalTarget] = useState(goal.targetValue || 100);
  const [customUnit, setCustomUnit] = useState(goal.unit || '%');

  const initialStartDate = goal.startDate ? parseDeadline(goal.startDate) : null;
  const [startDateIso, setStartDateIso] = useState(
    initialStartDate ? initialStartDate.iso : new Date().toISOString().split('T')[0]
  );
  const initialDeadline = parseDeadline(goal.deadline);
  const [deadlineIso, setDeadlineIso] = useState(initialDeadline.iso);
  const [deadlineNote, setDeadlineNote] = useState(initialDeadline.note);
  const [customNote, setCustomNote] = useState('');

  const totalTarget = parseFloat(customTotalTarget) > 0 ? parseFloat(customTotalTarget) : 10;
  const unit = (customUnit || '').trim() || goal.unit || '';
  const p1Target = Math.round(totalTarget * 0.5);

  // Trạng thái chặng đang xem/xử lý: 'phase1' hay 'phase2'
  const [modalPhase, setModalPhase] = useState(
    twoPhaseData?.currentPhase || (realCurrentValue > p1Target ? 'phase2' : 'phase1')
  );

  // Tự động phân bổ số thực tế từ Mục tiêu vào Kỳ 1 và Kỳ 2 (không cho nhập tay lệch số)
  const isP1Locked = Boolean(twoPhaseData?.p1?.isFinalized);
  const syncedP1Actual = isP1Locked
    ? Math.min(realCurrentValue, parseFloat(twoPhaseData?.p1?.actual) || 0)
    : Number(Math.min(p1Target, realCurrentValue).toFixed(2));
  const syncedP2Actual = Number(Math.max(0, realCurrentValue - syncedP1Actual).toFixed(2));

  const [selectedStrategy, setSelectedStrategy] = useState('compensate');
  const [autoCreateTasks, setAutoCreateTasks] = useState(true);

  const handleSelectStrategy = (key) => {
    setSelectedStrategy(key);
    if (key === 'extend') {
      if (!deadlineNote) {
        setDeadlineNote('(+30 ngày)');
      }
    } else {
      if (deadlineNote === '(+30 ngày)') {
        setDeadlineNote('');
      }
    }
  };

  // Tính toán số liệu phân tích theo đúng tiến độ thực tế Kỳ 1
  const p1Metrics = evaluatePhase1Status(p1Target, syncedP1Actual, totalTarget);

  const effectiveTwoPhase =
    twoPhaseData && twoPhaseData.p1
      ? twoPhaseData
      : buildTwoPhaseData({
          totalTarget,
          unit,
          deadline: formatIsoToDisplay(deadlineIso, deadlineNote),
          currentValue: realCurrentValue,
          p1Actual: syncedP1Actual,
          p2Actual: syncedP2Actual,
          currentPhase: modalPhase
        });

  const virtualTwoPhase = {
    ...effectiveTwoPhase,
    enabled: true,
    currentPhase: modalPhase,
    totalTarget,
    unit,
    p1: {
      ...effectiveTwoPhase?.p1,
      target: p1Target,
      actual: syncedP1Actual,
      unit: finalUnitSafe(unit),
      metrics: p1Metrics
    },
    p2: {
      ...effectiveTwoPhase?.p2,
      originalTarget: effectiveTwoPhase?.p2?.originalTarget || (totalTarget - p1Target),
      target: effectiveTwoPhase?.p2?.target || (totalTarget - p1Target),
      actual: syncedP2Actual
    }
  };

  function finalUnitSafe(u) { return u || ''; }

  const scenarios = calculateRebalanceScenarios(virtualTwoPhase);
  const currentScenario = scenarios ? scenarios[selectedStrategy] : null;

  const p2Target = currentScenario ? currentScenario.newP2Target : (totalTarget - p1Target);
  const p2CompletionRate = p2Target > 0 ? Math.min(100, Math.round((syncedP2Actual / p2Target) * 100)) : 0;

  // Tính % cho chế độ đơn kỳ từ đúng số thực tế
  const singlePhasePercent =
    totalTarget > 0 ? Math.min(100, Math.round((realCurrentValue / totalTarget) * 100)) : 0;

  const handleConfirmAdjustment = () => {
    const finalTitle = (customTitle || '').trim() || goal.title;
    const totTarget = Math.max(0.1, parseFloat(customTotalTarget) || 10);
    const finalUnit = (customUnit || '').trim() || goal.unit;
    const finalStartDate = formatIsoToDisplay(startDateIso);
    const finalDeadline = formatIsoToDisplay(deadlineIso, deadlineNote);

    if (!modalEnableTwoPhase) {
      // Chế độ 1 kỳ chuẩn - Chỉ cập nhật kế hoạch (tên, chỉ tiêu, hạn), GIỮ NGUYÊN tiến độ thực tế
      const pct = totTarget > 0 ? Math.min(100, Math.round((realCurrentValue / totTarget) * 100)) : 0;
      const updatedGoal = {
        ...goal,
        title: finalTitle,
        currentValue: realCurrentValue,
        targetValue: totTarget,
        percent: pct,
        progress: pct,
        unit: finalUnit,
        startDate: finalStartDate,
        deadline: finalDeadline,
        footerLeftText: `Hạn: ${finalDeadline}`,
        statusBadge: pct >= 100 ? 'Đã hoàn thành' : 'Đang thực hiện',
        twoPhase: null
      };
      onApplyAdjustment(updatedGoal, false);
      if (onShowToast) {
        onShowToast(`✅ Đã lưu kế hoạch mục tiêu "${finalTitle}"!`);
      }
      onClose();
      return;
    }

    if (!scenarios) return;

    const finalPercent =
      totTarget > 0 ? Math.min(100, Math.round((realCurrentValue / totTarget) * 100)) : 0;
    const targetPhase = modalPhase === 'phase2' || p1Metrics.isRedAlert ? 'phase2' : 'phase1';

    // Cập nhật kế hoạch 2 kỳ hạn, GIỮ NGUYÊN số thực tế đồng bộ từ mục tiêu
    const updatedGoal = applyRebalanceToGoal(
      {
        ...goal,
        title: finalTitle,
        currentValue: realCurrentValue,
        targetValue: totTarget,
        startDate: finalStartDate,
        deadline: finalDeadline,
        footerLeftText: `Hạn: ${finalDeadline}`,
        percent: finalPercent,
        progress: finalPercent,
        unit: finalUnit,
        twoPhase: {
          ...virtualTwoPhase,
          enabled: true,
          currentPhase: targetPhase,
          totalTarget: totTarget,
          unit: finalUnit,
          p1: {
            ...virtualTwoPhase.p1,
            target: p1Target,
            actual: syncedP1Actual,
            unit: finalUnit,
            metrics: p1Metrics,
            isFinalized: targetPhase === 'phase2'
          },
          p2: {
            ...virtualTwoPhase.p2,
            originalTarget: totTarget - p1Target,
            target: p2Target,
            adjustedTarget: p2Target,
            actual: syncedP2Actual,
            status: targetPhase === 'phase2' ? 'ACTIVE' : 'UPCOMING',
            unit: finalUnit
          }
        }
      },
      selectedStrategy,
      scenarios,
      customNote
    );

    onApplyAdjustment(updatedGoal, autoCreateTasks);
    if (onShowToast) {
      onShowToast(`✅ Đã áp dụng giải pháp tái cân bằng Kỳ 2 cho "${finalTitle}"!`);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-surface-dim/80 backdrop-blur-md animate-fadeIn">
      <div
        className="relative w-full max-w-lg bg-surface-container border border-outline-variant/60 rounded-3xl shadow-[0_20px_50px_rgba(15,23,42,0.18)] flex flex-col max-h-[92vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="px-5 pt-5 pb-3 border-b border-outline-variant/20 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[24px]">
                {modalEnableTwoPhase ? 'tune' : 'edit_note'}
              </span>
            </div>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold tracking-wider text-primary uppercase">
                  {modalEnableTwoPhase ? 'Cơ chế 2 Kỳ hạn' : 'Chỉnh sửa mục tiêu'}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-surface-container-highest text-[10px] text-on-surface-variant font-medium">
                  {goal.hashtag || '#MụcTiêu'}
                </span>
              </div>
              <h3 className="font-headline-sm text-[16px] text-on-surface font-bold truncate">
                {customTitle || goal.title}
              </h3>
            </div>
          </div>
          <button
            aria-label="Đóng"
            className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
            onClick={onClose}
            type="button"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Nội dung cuộn mượt mà */}
        <div className="p-5 overflow-y-auto space-y-4 no-scrollbar">
          {/* 1. TÊN MỤC TIÊU */}
          <div className="bg-surface-container/70 rounded-2xl p-3.5 border border-outline-variant/20 space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px] text-primary">edit</span>
              <span className="text-[12px] font-semibold text-on-surface">Tên mục tiêu:</span>
            </div>
            <input
              className="w-full bg-surface-container-high text-on-surface text-[14px] font-semibold px-3 py-2 rounded-xl border border-outline-variant/30 focus:border-primary focus:outline-none placeholder-on-surface-variant/40"
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Nhập tên mục tiêu..."
              type="text"
              value={customTitle}
            />
          </div>

          {/* 2. CHỈ TIÊU & ĐƠN VỊ */}
          <div className="bg-surface-container/70 rounded-2xl p-3 border border-outline-variant/20 flex flex-col gap-1.5">
            <span className="text-[11px] font-medium text-on-surface-variant flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px] text-primary">target</span>
              Chỉ tiêu &amp; Đơn vị:
            </span>
            <div className="flex items-center gap-2">
              <input
                className="w-24 bg-surface-container-high text-primary font-label-numeric font-bold text-[14px] px-2.5 py-1.5 rounded-xl border border-primary/40 focus:outline-none text-center"
                min="0.1"
                onChange={(e) => setCustomTotalTarget(e.target.value)}
                step="any"
                type="number"
                value={customTotalTarget}
              />
              <input
                className="flex-1 min-w-0 bg-surface-container-high text-on-surface text-[12px] px-2.5 py-1.5 rounded-xl border border-outline-variant/30 focus:outline-none text-center"
                onChange={(e) => setCustomUnit(e.target.value)}
                placeholder="Đơn vị"
                type="text"
                value={customUnit}
              />
            </div>
          </div>

          {/* 3. NGÀY BẮT ĐẦU & HẠN CHÓT */}
          <div className="grid grid-cols-2 gap-3">
            {/* Ngày bắt đầu */}
            <div className="bg-surface-container/70 rounded-2xl p-3 border border-outline-variant/20 flex flex-col gap-1.5">
              <span className="text-[11px] font-medium text-on-surface-variant flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px] text-primary">play_circle</span>
                Ngày bắt đầu:
              </span>
              <div className="relative flex items-center">
                <input
                  aria-label="Chọn ngày bắt đầu"
                  className="w-full bg-surface-container-high text-on-surface font-label-numeric font-semibold text-[13px] px-2.5 py-1.5 rounded-xl border border-outline-variant/30 focus:border-primary focus:outline-none cursor-pointer text-center"
                  onChange={(e) => {
                    if (e.target.value) {
                      setStartDateIso(e.target.value);
                    }
                  }}
                  onClick={(e) => {
                    try {
                      e.target.showPicker?.();
                    } catch {}
                  }}
                  style={{ colorScheme: 'dark' }}
                  type="date"
                  value={startDateIso}
                />
              </div>
            </div>

            {/* Hạn chót */}
            <div className="bg-surface-container/70 rounded-2xl p-3 border border-outline-variant/20 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-on-surface-variant flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px] text-primary">flag</span>
                  Hạn chót:
                </span>
                {deadlineNote && (
                  <span className="text-[10px] text-primary font-bold px-1.5 py-0.5 rounded-full bg-primary/15 animate-fadeIn">
                    {deadlineNote}
                  </span>
                )}
              </div>
              <div className="relative flex items-center">
                <input
                  aria-label="Chọn hạn chót mục tiêu"
                  className="w-full bg-surface-container-high text-primary font-label-numeric font-semibold text-[13px] px-2.5 py-1.5 rounded-xl border border-outline-variant/30 focus:border-primary focus:outline-none cursor-pointer text-center"
                  min={startDateIso}
                  onChange={(e) => {
                    if (e.target.value) {
                      setDeadlineIso(e.target.value);
                    }
                  }}
                  onClick={(e) => {
                    try {
                      e.target.showPicker?.();
                    } catch {}
                  }}
                  style={{ colorScheme: 'dark' }}
                  type="date"
                  value={deadlineIso}
                />
              </div>
            </div>
          </div>

          {/* 3. CÔNG TẮC BẬT / TẮT CƠ CHẾ 2 KỲ HẠN CHO MỤC TIÊU NÀY */}
          <div
            className={`p-3.5 rounded-2xl border transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer select-none ${
              modalEnableTwoPhase
                ? 'bg-surface-container-high border-primary/40 ring-1 ring-primary/20'
                : 'bg-surface-container border-outline-variant/30 hover:bg-surface-container-high'
            }`}
            onClick={() => setModalEnableTwoPhase((prev) => !prev)}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  modalEnableTwoPhase
                    ? 'bg-primary/20 text-primary'
                    : 'bg-surface-container-highest text-on-surface-variant'
                }`}
              >
                <span className="material-symbols-outlined text-[20px]">view_week</span>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-headline-sm text-[13px] text-on-surface font-semibold truncate">
                  Chia 2 kỳ hạn (Kỳ 1 &amp; Kỳ 2)
                </span>
                <span className="text-[11px] text-on-surface-variant">
                  {modalEnableTwoPhase
                    ? 'Đang bật • Tự động báo động đỏ khi Kỳ 1 không đạt 25–30%'
                    : 'Đang tắt • Quản lý theo dõi đơn kỳ thông thường'}
                </span>
              </div>
            </div>
            <button
              aria-checked={modalEnableTwoPhase}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full p-0.5 transition-colors duration-200 focus:outline-none ${
                modalEnableTwoPhase ? 'bg-primary' : 'bg-surface-container-highest border border-outline-variant/40'
              }`}
              onClick={(e) => {
                e.stopPropagation();
                setModalEnableTwoPhase((prev) => !prev);
              }}
              role="switch"
              type="button"
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition duration-200 ${
                  modalEnableTwoPhase ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* GIAO DIỆN CHỈNH SỬA KHI TẮT 2 KỲ HẠN (ĐƠN KỲ) */}
          {!modalEnableTwoPhase ? (
            <div className="space-y-4 animate-fadeIn">
              {/* Card hiển thị tiến độ thực tế đồng bộ tự động */}
              <div className="bg-surface-container/70 rounded-2xl p-4 border border-outline-variant/20 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-on-surface flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[18px] text-primary">trending_up</span>
                    Tiến độ thực tế hiện tại:
                  </span>
                  <span className="font-label-numeric font-bold text-primary text-[15px]">
                    {realCurrentValue} / {totalTarget} {unit} ({singlePhasePercent}%)
                  </span>
                </div>

                {/* Thanh tiến độ trực quan */}
                <div className="w-full h-3 rounded-full bg-surface-container-highest overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-primary/80 to-primary transition-all duration-300"
                    style={{ width: `${singlePhasePercent}%` }}
                  />
                </div>

                <p className="text-[11px] text-on-surface-variant m-0">
                  Tiến độ được đồng bộ tự động từ các công việc đã hoàn thành / giao dịch tài chính trong Chi tiết mục tiêu.
                </p>
              </div>

              {/* Ghi chú mục tiêu */}
              <div className="bg-surface-container/70 rounded-2xl p-3.5 border border-outline-variant/20 space-y-1.5">
                <span className="text-[11px] text-on-surface-variant font-medium">Ghi chú mục tiêu:</span>
                <input
                  className="w-full bg-surface-container-high text-on-surface text-[12px] px-3 py-2 rounded-xl outline-none focus:ring-1 focus:ring-primary border border-outline-variant/30 placeholder-on-surface-variant/40"
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder="Ghi chú thêm về mục tiêu này..."
                  type="text"
                  value={customNote}
                />
              </div>
            </div>
          ) : (
            <>
              {/* NỘI DUNG KHI BẬT 2 KỲ HẠN */}
              {/* 1. THANH SO SÁNH 2 KỲ TRỰC QUAN (VISUAL 2-PHASE BAR) */}
              <div className="bg-surface-container/90 rounded-2xl p-4 border border-outline-variant/20 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-headline-sm text-[13px] text-on-surface font-semibold flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px] text-primary">view_week</span>
                    Sơ đồ phân bổ 2 Kỳ hạn
                  </span>
                  <span className="font-label-numeric text-[12px] text-on-surface-variant">
                    Tổng: <strong className="text-on-surface font-bold">{totalTarget} {unit}</strong>
                  </span>
                </div>

                {/* Split Progress Bar */}
                <div className="relative pt-2 pb-1">
                  <div className="grid grid-cols-2 gap-2 h-4 rounded-xl bg-surface-container-highest p-0.5 overflow-hidden">
                    {/* Kỳ 1 Bar */}
                    <div className="relative rounded-lg bg-surface-container-low overflow-hidden flex items-center">
                      <div
                        className={`h-full transition-all duration-500 rounded-lg ${
                          p1Metrics.isRedAlert
                            ? 'bg-gradient-to-r from-rose-600 to-rose-400'
                            : p1Metrics.isWarning
                            ? 'bg-gradient-to-r from-amber-600 to-amber-400'
                            : 'bg-gradient-to-r from-emerald-600 to-emerald-400'
                        }`}
                        style={{ width: `${Math.min(100, p1Metrics.completionRate)}%` }}
                      />
                      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-on-surface drop-shadow">
                        Kỳ 1: {p1Metrics.completionRate}%
                      </span>
                    </div>

                    {/* Kỳ 2 Bar (Dự kiến hoặc Đang chạy) */}
                    <div className="relative rounded-lg bg-surface-container-low overflow-hidden flex items-center">
                      <div
                        className="h-full bg-gradient-to-r from-primary to-emerald-400 transition-all duration-500 rounded-lg"
                        style={{ width: `${Math.min(100, p2CompletionRate)}%` }}
                      />
                      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-on-surface drop-shadow">
                        {modalPhase === 'phase2'
                          ? `Kỳ 2: ${p2CompletionRate}% (Đang chạy)`
                          : syncedP2Actual > 0
                          ? `Kỳ 2: ${p2CompletionRate}%`
                          : 'Kỳ 2: Sắp mở'}
                      </span>
                    </div>
                  </div>

                  {/* Labels bên dưới thanh */}
                  <div className="grid grid-cols-2 gap-2 mt-2 text-[11px]">
                    <div className="flex flex-col">
                      <span className="text-on-surface font-semibold flex items-center gap-1">
                        Chặng 1 (Nửa đầu)
                        {modalPhase === 'phase1' && <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>}
                      </span>
                      <span className="text-on-surface-variant text-[10px]">
                        Đạt: <strong className={p1Metrics.isRedAlert ? 'text-rose-400 font-bold' : 'text-on-surface'}>{syncedP1Actual}</strong> / {p1Target} {unit}
                      </span>
                    </div>
                    <div className="flex flex-col text-right">
                      <span className="text-on-surface font-semibold flex items-center justify-end gap-1">
                        {modalPhase === 'phase2' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>}
                        Chặng 2 (Về đích)
                      </span>
                      <span className="text-on-surface-variant text-[10px]">
                        Đạt: <strong className="text-primary font-bold">{syncedP2Actual}</strong> / {p2Target} {unit}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. BANNER BÁO ĐỘNG KỲ 1 (NẾU HỤT < 25-30%) */}
              {p1Metrics.isRedAlert ? (
                <div className="p-4 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-800 flex items-start gap-3 shadow-sm">
                  <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 mt-0.5">
                    <span className="material-symbols-outlined text-[22px]">emergency_home</span>
                  </div>
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-1.5 font-headline-sm text-[14px] font-bold text-rose-700">
                      <span>🚨 BÁO ĐỘNG ĐỎ KỲ 1: KHÔNG ĐẠT CHỈ TIÊU</span>
                    </div>
                    <p className="text-[12px] text-rose-800 leading-relaxed mt-1">
                      Kỳ 1 chỉ hoàn thành <strong>{p1Metrics.completionRate}%</strong> kế hoạch (mới đóng góp <strong>{p1Metrics.totalShareRate}%</strong> vào tổng mục tiêu — dưới ngưỡng an toàn <strong>25–30%</strong>).
                      <br />
                      Thiếu hụt: <strong className="underline">{p1Metrics.deficit} {unit}</strong>. Bạn có thể chốt số liệu Kỳ 1 và chuyển sang kích hoạt Kỳ 2 để tiếp tục thực hiện.
                    </p>
                    {modalPhase === 'phase1' && (
                      <button
                        className="mt-2.5 px-3.5 py-1.5 rounded-xl bg-rose-600 text-white font-headline-sm text-[12px] font-bold shadow-md hover:bg-rose-700 active:scale-95 transition-all flex items-center gap-1.5 self-start cursor-pointer"
                        onClick={() => setModalPhase('phase2')}
                        type="button"
                      >
                        <span className="material-symbols-outlined text-[16px]">rocket_launch</span>
                        <span>Chốt Kỳ 1 &amp; Kích hoạt Kỳ 2 ngay</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : p1Metrics.isWarning ? (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-800 flex items-start gap-3">
                  <span className="material-symbols-outlined text-[20px] text-amber-600 shrink-0 mt-0.5">warning</span>
                  <p className="text-[12px] text-amber-900 leading-relaxed">
                    Kỳ 1 đạt <strong>{p1Metrics.completionRate}%</strong> (vừa chạm mức an toàn). Kỳ 2 cần tăng nhịp độ nhẹ để đảm bảo hoàn thành.
                  </p>
                </div>
              ) : (
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[20px] text-emerald-600">check_circle</span>
                  <p className="text-[12px] text-emerald-900 leading-relaxed">
                    Xuất sắc! Kỳ 1 đạt <strong>{p1Metrics.completionRate}%</strong>. Kỳ 2 có thể duy trì nhịp độ ổn định.
                  </p>
                </div>
              )}

              {/* TÙY CHỌN CHẶNG ĐANG THỰC HIỆN: KỲ 1 HOẶC KỲ 2 */}
              <div className="flex items-center justify-between bg-surface-container/90 p-1.5 rounded-2xl border border-outline-variant/20 gap-1.5">
                <button
                  className={`flex-1 py-2 px-3 rounded-xl font-headline-sm text-[12px] font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    modalPhase === 'phase1'
                      ? 'bg-surface-container-highest text-primary shadow-sm border border-primary/30'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                  onClick={() => setModalPhase('phase1')}
                  type="button"
                >
                  <span className="material-symbols-outlined text-[16px]">flag</span>
                  <span>Kỳ 1 (Nửa đầu)</span>
                  {modalPhase === 'phase1' && <span className="text-[10px] font-bold text-primary">• Đang chọn</span>}
                </button>
                <button
                  className={`flex-1 py-2 px-3 rounded-xl font-headline-sm text-[12px] font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    modalPhase === 'phase2'
                      ? 'bg-primary text-on-primary shadow-md shadow-primary/20 font-bold'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                  onClick={() => setModalPhase('phase2')}
                  type="button"
                >
                  <span className="material-symbols-outlined text-[16px]">rocket_launch</span>
                  <span>Kỳ 2 (Chặng về đích)</span>
                  {modalPhase === 'phase2' && <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded-full font-bold">Đang chạy</span>}
                </button>
              </div>

              {/* 3. HIỂN THỊ TIẾN ĐỘ THỰC TẾ ĐỒNG BỘ TỰ ĐỘNG TỪ MỤC TIÊU (CHỈ ĐỌC) */}
              <div className="bg-surface-container-high/60 rounded-2xl p-3.5 border border-outline-variant/20 flex flex-col gap-2">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-on-surface font-semibold flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px] text-primary">sync</span>
                    {modalPhase === 'phase1' ? 'Thực tế Kỳ 1 (Đồng bộ tự động):' : 'Thực tế Kỳ 2 (Đồng bộ tự động):'}
                  </span>
                  <span className="font-label-numeric font-bold text-primary">
                    {modalPhase === 'phase1'
                      ? `${syncedP1Actual} / ${p1Target} ${unit} (${p1Metrics.completionRate}%)`
                      : `${syncedP2Actual} / ${p2Target} ${unit} (${p2CompletionRate}%)`}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-300"
                    style={{
                      width: `${modalPhase === 'phase1' ? Math.min(100, p1Metrics.completionRate) : p2CompletionRate}%`
                    }}
                  />
                </div>
                <p className="text-[11px] text-on-surface-variant m-0 leading-relaxed">
                  Số liệu thực tế được lấy trực tiếp từ <strong>Chi tiết mục tiêu</strong> (tổng công việc hoàn thành hoặc tiền Nạp − Chi). Tại đây bạn chỉ cần xem phân tích và chọn giải pháp điều chỉnh kế hoạch Kỳ 2 bên dưới.
                </p>
              </div>

              {/* 4. CHỌN 1 TRONG 3 KỊCH BẢN ĐIỀU CHỈNH KỲ 2 (3 ONE-TAP STRATEGIES) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-headline-sm text-[13px] text-on-surface font-semibold flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px] text-primary">auto_fix_high</span>
                    3 Kịch bản phân tích &amp; điều chỉnh Kỳ 2:
                  </h4>
                  <span className="text-[11px] text-primary font-medium">Bấm chọn 1 phương án</span>
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  {scenarios && Object.values(scenarios).map((s) => {
                    const isSelected = selectedStrategy === s.key;
                    return (
                      <div
                        className={`cursor-pointer rounded-2xl p-3.5 border transition-all duration-200 flex flex-col gap-2 ${
                          isSelected
                            ? 'bg-surface-container-high border-primary ring-1 ring-primary shadow-lg shadow-primary/10'
                            : 'bg-surface-container/70 border-outline-variant/20 hover:bg-surface-container hover:border-outline-variant/40'
                        }`}
                        key={s.key}
                        onClick={() => handleSelectStrategy(s.key)}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-headline-sm text-[14px] font-bold text-on-surface">
                              {s.title}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                s.feasibility.level === 'extreme'
                                  ? 'bg-rose-500/20 text-rose-400'
                                  : s.feasibility.level === 'challenging'
                                  ? 'bg-amber-500/20 text-amber-400'
                                  : 'bg-emerald-500/20 text-emerald-400'
                              }`}
                            >
                              {s.feasibility.badge}
                            </span>
                          </div>
                          <div className="flex items-center">
                            <input
                              checked={isSelected}
                              className="w-4 h-4 accent-primary cursor-pointer"
                              name="strategy"
                              onChange={() => handleSelectStrategy(s.key)}
                              type="radio"
                            />
                          </div>
                        </div>

                        <p className="text-[11px] text-on-surface-variant leading-relaxed">
                          {s.description}
                        </p>

                        <div className="flex items-center justify-between pt-1 border-t border-outline-variant/15 text-[11px]">
                          <span className="text-on-surface-variant">
                            Chỉ tiêu Kỳ 2 cập nhật:
                          </span>
                          <span className="font-label-numeric font-bold text-primary text-[13px]">
                            {s.newP2Target} {unit}
                            {s.key === 'extend' && ' (thêm 30 ngày)'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 5. GHI CHÚ ĐIỀU CHỈNH & CHECKBOX TẠO ACTION PLAN */}
              <div className="bg-surface-container/70 rounded-2xl p-3.5 border border-outline-variant/20 space-y-2.5">
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    checked={autoCreateTasks}
                    className="w-4 h-4 rounded accent-primary cursor-pointer"
                    onChange={(e) => setAutoCreateTasks(e.target.checked)}
                    type="checkbox"
                  />
                  <span className="text-[12px] text-on-surface font-medium">
                    Tự động tạo các công việc nhỏ hàng tuần cho Kỳ 2 trong mục Công việc
                  </span>
                </label>

                <input
                  className="w-full bg-surface-container-high text-on-surface text-[12px] px-3 py-2 rounded-xl outline-none focus:ring-1 focus:ring-primary border border-outline-variant/30 placeholder-on-surface-variant/50"
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder="Ghi chú lý do điều chỉnh (tuỳ chọn)..."
                  type="text"
                  value={customNote}
                />
              </div>
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-4 border-t border-outline-variant/20 bg-surface-container flex items-center justify-between gap-3 shrink-0">
          <button
            className="px-4 py-2.5 rounded-xl text-on-surface-variant hover:text-on-surface font-headline-sm text-[13px] transition-colors"
            onClick={onClose}
            type="button"
          >
            Hủy bỏ
          </button>
          <button
            className="flex-1 max-w-[280px] py-2.5 px-4 rounded-xl bg-primary text-on-primary font-headline-sm text-[13px] font-bold shadow-md shadow-primary/20 hover:bg-surface-tint active:scale-95 transition-all flex items-center justify-center gap-2"
            onClick={handleConfirmAdjustment}
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">done_all</span>
            <span>{modalEnableTwoPhase ? 'Áp dụng cho Kỳ 2' : 'Lưu Thay Đổi'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
