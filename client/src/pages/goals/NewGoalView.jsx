import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { buildTwoPhaseData } from './twoPhaseUtils';

const DOMAIN_DATA = {
  finance: {
    name: 'Tài Chính',
    hashtag: '#TàiChính',
    icon: 'account_balance_wallet',
    iconBoxClass: 'bg-primary/20 text-primary',
    subtitle: 'Tài sản & Tiết kiệm',
    placeholder: 'Ví dụ: Tích lũy quỹ tự do tài chính 300 triệu...',
    defaultTitle: 'Tích lũy quỹ tự do tài chính 300 triệu',
    defaultTarget: 300,
    defaultUnit: 'triệu',
    defaultSwatch: 'emerald'
  },
  career: {
    name: 'Sự Nghiệp',
    hashtag: '#SựNghiệp',
    icon: 'work',
    iconBoxClass: 'bg-blue-500/20 text-blue-400',
    subtitle: 'Vị trí & Dự án',
    placeholder: 'Ví dụ: Thăng cấp Lead Solution Architect Q4/2025...',
    defaultTitle: 'Thăng cấp Lead / Principal Architect',
    defaultTarget: 4,
    defaultUnit: 'cột mốc',
    defaultSwatch: 'cobalt'
  },
  health: {
    name: 'Sức Khỏe',
    hashtag: '#SứcKhỏe',
    icon: 'directions_run',
    iconBoxClass: 'bg-amber-500/20 text-amber-400',
    subtitle: 'Thể lực & Thói quen',
    placeholder: 'Ví dụ: Chinh phục cự ly chạy 42km và duy trì thể lực...',
    defaultTitle: 'Chạy bộ Marathon 42km',
    defaultTarget: 42,
    defaultUnit: 'km',
    defaultSwatch: 'amber'
  },
  growth: {
    name: 'Phát Triển',
    hashtag: '#PhátTriển',
    icon: 'school',
    iconBoxClass: 'bg-purple-500/20 text-purple-400',
    subtitle: 'Kỹ năng & Tri thức',
    placeholder: 'Ví dụ: Đạt chứng chỉ IELTS 7.5 & Đọc 24 cuốn sách...',
    defaultTitle: 'Đạt chứng chỉ IELTS 7.5 & Đọc sách',
    defaultTarget: 24,
    defaultUnit: 'quyển',
    defaultSwatch: 'purple'
  }
};

const DURATION_OPTIONS = [
  { key: '3_months', label: '3 Tháng', months: 3, termType: 'short' },
  { key: '6_months', label: '6 Tháng', months: 6, termType: 'short' },
  { key: '1_year', label: '1 Năm', months: 12, termType: 'long' },
  { key: '2_years', label: '2 Năm', months: 24, termType: 'long' },
  { key: 'custom', label: 'Tùy chỉnh', months: null, termType: 'custom', icon: 'tune' }
];

function getTodayIso() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addMonthsToDate(dateIsoStr, months) {
  try {
    const [y, m, d] = dateIsoStr.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    date.setMonth(date.getMonth() + months);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  } catch {
    return dateIsoStr;
  }
}

function formatIsoToDisplay(isoStr) {
  if (!isoStr) return '';
  const parts = isoStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return isoStr;
}

function getDurationSummary(startIso, endIso) {
  if (!startIso || !endIso) return '';
  const dStart = new Date(startIso);
  const dEnd = new Date(endIso);
  const diffTime = dEnd - dStart;
  if (isNaN(diffTime) || diffTime < 0) return 'Hạn chót phải sau ngày bắt đầu';
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'Trong ngày (0 ngày)';
  if (diffDays < 30) return `${diffDays} ngày`;
  const diffMonths = Math.round((diffDays / 30.417) * 10) / 10;
  if (diffDays < 365) return `${diffDays} ngày (~${diffMonths} tháng)`;
  const years = (diffDays / 365.25).toFixed(1).replace('.0', '');
  return `${diffDays} ngày (~${years} năm)`;
}

export const COLOR_SWATCHES = [
  {
    key: 'emerald',
    label: 'Xanh Emerald',
    hex: '#4edea3',
    bgClass: 'bg-primary',
    ringClass: 'ring-primary',
    textClass: 'text-primary',
    softBgClass: 'bg-primary/15',
    borderClass: 'border-primary',
    barGradient: 'from-secondary-container via-primary to-primary-fixed',
    btnTextClass: 'text-on-primary'
  },
  {
    key: 'cobalt',
    label: 'Xanh Cobalt',
    hex: '#3b82f6',
    bgClass: 'bg-blue-500',
    ringClass: 'ring-blue-400',
    textClass: 'text-blue-400',
    softBgClass: 'bg-blue-500/15',
    borderClass: 'border-blue-500',
    barGradient: 'from-blue-900 via-blue-500 to-blue-300',
    btnTextClass: 'text-white'
  },
  {
    key: 'purple',
    label: 'Tím Thạch Anh',
    hex: '#a855f7',
    bgClass: 'bg-purple-500',
    ringClass: 'ring-purple-400',
    textClass: 'text-purple-400',
    softBgClass: 'bg-purple-500/15',
    borderClass: 'border-purple-500',
    barGradient: 'from-purple-900 via-purple-500 to-purple-300',
    btnTextClass: 'text-white'
  },
  {
    key: 'amber',
    label: 'Cam Hổ Phách',
    hex: '#f59e0b',
    bgClass: 'bg-amber-500',
    ringClass: 'ring-amber-400',
    textClass: 'text-amber-400',
    softBgClass: 'bg-amber-500/15',
    borderClass: 'border-amber-500',
    barGradient: 'from-amber-900 via-amber-500 to-amber-300',
    btnTextClass: 'text-slate-950'
  },
  {
    key: 'rose',
    label: 'Hồng Ruby',
    hex: '#f43f5e',
    bgClass: 'bg-rose-500',
    ringClass: 'ring-rose-400',
    textClass: 'text-rose-400',
    softBgClass: 'bg-rose-500/15',
    borderClass: 'border-rose-500',
    barGradient: 'from-rose-900 via-rose-500 to-rose-300',
    btnTextClass: 'text-white'
  }
];

function extractNumberAndUnitFromText(text) {
  if (!text) return null;
  const match = text.match(/(\d+(?:[.,]\d+)?)\s*(tr|triệu|trieu|k|m|km|cuốn|cuon|quyển|quyen|giờ|gio|cột mốc|mốc)?/i);
  if (match) {
    const num = parseFloat(match[1].replace(',', '.'));
    let extractedUnit = match[2] ? match[2].toLowerCase() : null;
    if (extractedUnit === 'tr' || extractedUnit === 'trieu') extractedUnit = 'triệu';
    if (extractedUnit === 'cuon' || extractedUnit === 'quyen') extractedUnit = 'cuốn';
    return { num, extractedUnit };
  }
  return null;
}

export default function NewGoalView({ onClose, onSaveGoal, onShowToast }) {
  const navigate = useNavigate();
  const [selectedDomain, setSelectedDomain] = useState('finance');
  const [title, setTitle] = useState('');
  const [targetValue, setTargetValue] = useState(10);
  const [unit, setUnit] = useState('triệu');
  const [targetTouched, setTargetTouched] = useState(false);

  const today = getTodayIso();
  const [startDate, setStartDate] = useState(today);
  const [selectedDuration, setSelectedDuration] = useState('3_months');
  const [endDate, setEndDate] = useState(addMonthsToDate(today, 3));
  const [priority, setPriority] = useState('p1');
  const [selectedSwatch, setSelectedSwatch] = useState('emerald');
  const [enableTwoPhase, setEnableTwoPhase] = useState(true);

  const domainConfig = DOMAIN_DATA[selectedDomain] || DOMAIN_DATA.finance;
  const activeSwatchObj =
    COLOR_SWATCHES.find((s) => s.key === selectedSwatch) || COLOR_SWATCHES[0];

  const handleSelectDomain = (domainKey) => {
    const nextDomain = DOMAIN_DATA[domainKey];
    if (!nextDomain) return;
    setSelectedDomain(domainKey);
    if (!targetTouched) {
      setTargetValue(nextDomain.defaultTarget);
      setUnit(nextDomain.defaultUnit);
    }
  };

  const handleSelectDuration = (durKey) => {
    setSelectedDuration(durKey);
    const durObj = DURATION_OPTIONS.find((d) => d.key === durKey);
    if (durObj && durObj.months) {
      setEndDate(addMonthsToDate(startDate, durObj.months));
    }
  };

  const handleStartDateChange = (newStart) => {
    setStartDate(newStart);
    const durObj = DURATION_OPTIONS.find((d) => d.key === selectedDuration);
    if (durObj && durObj.months) {
      setEndDate(addMonthsToDate(newStart, durObj.months));
    } else if (newStart > endDate) {
      setEndDate(addMonthsToDate(newStart, 1));
    }
  };

  const handleEndDateChange = (newEnd) => {
    setEndDate(newEnd);
    setSelectedDuration('custom');
  };

  const handleTitleChange = (e) => {
    const val = e.target.value;
    setTitle(val);
    if (!targetTouched) {
      const parsed = extractNumberAndUnitFromText(val);
      if (parsed && !isNaN(parsed.num)) {
        setTargetValue(parsed.num);
        if (parsed.extractedUnit) {
          setUnit(parsed.extractedUnit);
        }
      }
    }
  };

  const handleSubmit = () => {
    const finalTitle = title.trim() || domainConfig.defaultTitle;
    const startDateStr = formatIsoToDisplay(startDate);
    const deadlineStr = formatIsoToDisplay(endDate);

    const diffDays = Math.round((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24));
    const termType = diffDays > 180 ? 'long' : 'short';

    const finalTarget = parseFloat(targetValue) > 0 ? parseFloat(targetValue) : 10;
    const finalUnit = (unit || '').trim() || domainConfig.defaultUnit;

    const twoPhaseData = enableTwoPhase
      ? buildTwoPhaseData({
          totalTarget: finalTarget,
          unit: finalUnit,
          deadline: deadlineStr,
          currentValue: 0
        })
      : null;

    onSaveGoal({
      title: finalTitle,
      category: selectedDomain === 'growth' ? 'development' : selectedDomain,
      hashtag: domainConfig.hashtag,
      termType,
      currentValue: 0,
      targetValue: finalTarget,
      unit: finalUnit,
      startDate: startDateStr,
      deadline: deadlineStr,
      priority,
      swatch: selectedSwatch,
      icon: domainConfig.icon,
      footerLeftText: `Hạn: ${deadlineStr}`,
      twoPhase: twoPhaseData
    });
  };

  return (
    <div className="bg-surface font-body-md text-body-md text-on-surface flex flex-col min-h-screen">
      {/* Top Sticky Header */}
      <header className="sticky top-0 w-full z-40 pt-safe bg-surface/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.15)]">
        <div className="h-16 px-margin-mobile flex items-center justify-between gap-space-sm">
          <div className="flex items-center gap-space-xs">
            <button
              aria-label="Quay lại"
              className="w-11 h-11 rounded-full flex items-center justify-center text-on-surface hover:text-primary transition-colors"
              onClick={onClose}
              type="button"
            >
              <span className="material-symbols-outlined text-[24px]">arrow_back</span>
            </button>
            <h1 className="font-headline-sm text-headline-sm text-on-surface tracking-tight select-none">
              Tạo Mục Tiêu Mới
            </h1>
          </div>
          <div className="flex items-center gap-space-xs">
            <button
              aria-label="Trợ giúp"
              className="w-11 h-11 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors"
              onClick={() =>
                onShowToast &&
                onShowToast(`Thiết lập mục tiêu ${domainConfig.name} của bạn!`)
              }
              type="button"
            >
              <span className="material-symbols-outlined text-[20px]">help_outline</span>
            </button>
            <button
              aria-label="Xem hồ sơ cá nhân"
              className="w-8 h-8 rounded-full bg-primary flex items-center justify-center select-none shadow-[0_0_12px_rgba(78,222,163,0.3)] hover:opacity-90 active:scale-95 transition-all cursor-pointer"
              onClick={() => navigate('/profile')}
              title="Xem hồ sơ cá nhân"
              type="button"
            >
              <span className="material-symbols-outlined text-on-primary text-[18px]">person</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex flex-col relative w-full pt-2 pb-safe bg-surface flex-1">
        <div className="flex flex-col w-full pt-4 pb-36 space-y-6">
          {/* Section 1: 4 Domain Cards (Crucial 2x2 Grid) */}
          <div className="px-margin-mobile space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">
                1. Chọn Lĩnh Vực Mục Tiêu
              </h2>
              <span className={`font-label-sm text-label-sm ${activeSwatchObj.textClass} font-semibold`}>
                Bắt buộc
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3" id="category-selector-group">
              {['finance', 'career', 'health', 'growth'].map((key) => {
                const item = DOMAIN_DATA[key];
                const isSelected = selectedDomain === key;
                return (
                  <button
                    className={
                      isSelected
                        ? `category-card relative flex flex-col items-start p-3.5 rounded-xl bg-surface-container-high text-left transition-all duration-200 shadow-md ring-2 ${activeSwatchObj.ringClass} bg-gradient-to-br from-surface-container-high to-surface-container cursor-pointer`
                        : 'category-card relative flex flex-col items-start p-3.5 rounded-xl bg-surface-container text-left transition-all duration-200 hover:bg-surface-container-high cursor-pointer'
                    }
                    id={`category-card-${key}`}
                    key={key}
                    onClick={() => handleSelectDomain(key)}
                    type="button"
                  >
                    <div
                      className={`w-10 h-10 rounded-lg ${item.iconBoxClass} flex items-center justify-center mb-2.5 transition-colors`}
                      id={`icon-${key}`}
                    >
                      <span className="material-symbols-outlined text-[22px]">{item.icon}</span>
                    </div>
                    <span className="font-headline-sm text-body-lg font-semibold text-on-surface leading-tight">
                      {item.name === 'Tài Chính'
                        ? 'Tài chính'
                        : item.name === 'Sự Nghiệp'
                        ? 'Sự nghiệp'
                        : item.name === 'Sức Khỏe'
                        ? 'Sức khỏe'
                        : 'Phát triển'}
                    </span>
                    <span className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                      {item.subtitle}
                    </span>
                    <div
                      className={`absolute top-3 right-3 w-5 h-5 rounded-full ${activeSwatchObj.bgClass} ${activeSwatchObj.btnTextClass} items-center justify-center shadow ${
                        isSelected ? 'flex' : 'hidden'
                      }`}
                      id={`badge-${key}`}
                    >
                      <span className="material-symbols-outlined text-[14px] font-bold">
                        check
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 2: Goal Title */}
          <div className="px-margin-mobile space-y-3">
            <div className="flex items-center justify-between">
              <label
                className="block font-headline-sm text-headline-sm text-on-surface"
                htmlFor="goal-title-input"
              >
                2. Tên mục tiêu cụ thể
              </label>
              <span className="text-on-surface-variant font-label-sm text-label-sm">
                <span className={`${activeSwatchObj.textClass} font-semibold`} id="char-count">
                  {title.length}
                </span>
                /120
              </span>
            </div>
            <div className="relative">
              <textarea
                className="w-full bg-surface-container-high text-on-surface rounded-xl p-3.5 font-body-lg text-body-lg placeholder-on-surface-variant/40 focus:outline-none focus:ring-2 focus:ring-primary shadow-inner resize-none transition-all border border-outline-variant/30"
                id="goal-title-input"
                onChange={handleTitleChange}
                placeholder={domainConfig.placeholder}
                rows="2"
                value={title}
              ></textarea>
            </div>
          </div>

          {/* Section 3: Chỉ tiêu số lượng & Đơn vị (Có thể tùy chỉnh linh hoạt, không cố định) */}
          <div className="px-margin-mobile space-y-3">
            <div className="flex items-center justify-between">
              <label className="block font-headline-sm text-headline-sm text-on-surface">
                3. Chỉ tiêu số lượng &amp; Đơn vị
              </label>
              <span className={`font-label-sm text-label-sm ${activeSwatchObj.textClass} font-semibold`}>
                Tùy chỉnh số lượng
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-on-surface-variant font-medium">Số lượng mục tiêu:</span>
                <input
                  className="w-full bg-surface-container-high text-primary rounded-xl p-3 font-label-numeric text-[18px] font-bold focus:outline-none focus:ring-2 focus:ring-primary border border-outline-variant/30 text-center"
                  min="0.1"
                  onChange={(e) => {
                    setTargetTouched(true);
                    setTargetValue(e.target.value);
                  }}
                  placeholder="10"
                  step="any"
                  type="number"
                  value={targetValue}
                />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-on-surface-variant font-medium">Đơn vị:</span>
                <input
                  className="w-full bg-surface-container-high text-on-surface rounded-xl p-3 font-body-md text-[14px] font-medium focus:outline-none focus:ring-2 focus:ring-primary border border-outline-variant/30 text-center"
                  onChange={(e) => {
                    setTargetTouched(true);
                    setUnit(e.target.value);
                  }}
                  placeholder="triệu, km, cuốn..."
                  type="text"
                  value={unit}
                />
              </div>
            </div>
            {/* Quick unit suggestion chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              <span className="text-[10px] text-on-surface-variant/70 shrink-0">Chọn nhanh đơn vị:</span>
              {['triệu', 'VNĐ', 'km', 'cuốn', 'dự án', 'cột mốc', 'giờ', '%'].map((u) => (
                <button
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-medium transition-colors ${
                    unit === u
                      ? 'bg-primary text-on-primary font-bold shadow-sm'
                      : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
                  }`}
                  key={u}
                  onClick={() => {
                    setTargetTouched(true);
                    setUnit(u);
                  }}
                  type="button"
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          {/* Section 4: Timeline & Breakdown */}
          <div className="px-margin-mobile space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">
                4. Thời hạn &amp; Kế hoạch phân rã
              </h2>
              {/* Badge tổng thời gian */}
              <span className={`font-label-sm text-[11px] font-bold px-2.5 py-0.5 rounded-full ${activeSwatchObj.softBgClass} ${activeSwatchObj.textClass} shadow-sm`}>
                {getDurationSummary(startDate, endDate)}
              </span>
            </div>

            {/* Quick duration selector */}
            <div className="grid grid-cols-5 gap-2" id="duration-tabs">
              {DURATION_OPTIONS.map((dur) => {
                const isSelected = selectedDuration === dur.key;
                return (
                  <button
                    className={`duration-btn py-2 px-1 text-center rounded-lg font-label-numeric text-label-numeric transition-colors flex items-center justify-center gap-0.5 cursor-pointer ${
                      isSelected
                        ? `${activeSwatchObj.softBgClass} ${activeSwatchObj.textClass} font-semibold ring-1 ${activeSwatchObj.ringClass}`
                        : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                    }`}
                    key={dur.key}
                    onClick={() => handleSelectDuration(dur.key)}
                    type="button"
                  >
                    {dur.icon && (
                      <span className="material-symbols-outlined text-[13px]">{dur.icon}</span>
                    )}
                    <span>{dur.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Hai ô chọn ngày: Ngày bắt đầu & Ngày kết thúc */}
            <div className="grid grid-cols-2 gap-3">
              {/* 1. Ngày bắt đầu */}
              <div className="bg-surface-container-high p-3 rounded-2xl border border-outline-variant/30 flex flex-col gap-1.5 focus-within:border-primary transition-all">
                <span className="text-[11px] font-medium text-on-surface-variant flex items-center gap-1">
                  <span className="material-symbols-outlined text-[15px] text-primary">play_circle</span>
                  Ngày bắt đầu:
                </span>
                <input
                  aria-label="Chọn ngày bắt đầu mục tiêu"
                  className="w-full bg-surface-container-lowest text-on-surface font-label-numeric font-bold text-[13px] px-2.5 py-2 rounded-xl border border-outline-variant/40 focus:border-primary focus:outline-none cursor-pointer text-center"
                  onChange={(e) => handleStartDateChange(e.target.value)}
                  onClick={(e) => {
                    try {
                      e.target.showPicker?.();
                    } catch {}
                  }}
                  style={{ colorScheme: 'dark' }}
                  type="date"
                  value={startDate}
                />
              </div>

              {/* 2. Ngày kết thúc */}
              <div className="bg-surface-container-high p-3 rounded-2xl border border-outline-variant/30 flex flex-col gap-1.5 focus-within:border-primary transition-all">
                <span className="text-[11px] font-medium text-on-surface-variant flex items-center gap-1">
                  <span className="material-symbols-outlined text-[15px] text-primary">flag</span>
                  Ngày kết thúc:
                </span>
                <input
                  aria-label="Chọn ngày kết thúc mục tiêu"
                  className="w-full bg-surface-container-lowest text-primary font-label-numeric font-bold text-[13px] px-2.5 py-2 rounded-xl border border-outline-variant/40 focus:border-primary focus:outline-none cursor-pointer text-center"
                  min={startDate}
                  onChange={(e) => handleEndDateChange(e.target.value)}
                  onClick={(e) => {
                    try {
                      e.target.showPicker?.();
                    } catch {}
                  }}
                  style={{ colorScheme: 'dark' }}
                  type="date"
                  value={endDate}
                />
              </div>
            </div>

            {/* Cảnh báo nếu ngày kết thúc trước ngày bắt đầu */}
            {endDate < startDate && (
              <p className="text-[11px] text-rose-400 font-medium px-1 flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">warning</span>
                Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu!
              </p>
            )}

            {/* 2-PHASE CHECKPOINT & ALARM TOGGLE */}
            <div
              className={`p-3.5 rounded-2xl border transition-all duration-200 space-y-2.5 ${
                enableTwoPhase
                  ? 'bg-surface-container-high border-primary/40 ring-1 ring-primary/20'
                  : 'bg-surface-container border-outline-variant/30 hover:bg-surface-container-high'
              }`}
            >
              <div
                className="flex items-center justify-between gap-3 cursor-pointer select-none"
                onClick={() => setEnableTwoPhase((prev) => !prev)}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      enableTwoPhase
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
                      {enableTwoPhase
                        ? 'Đang bật • Tự động báo động đỏ khi Kỳ 1 không đạt 25–30%'
                        : 'Đang tắt • Không chia chặng & không phát cảnh báo Kỳ 1'}
                    </span>
                  </div>
                </div>
                <button
                  aria-checked={enableTwoPhase}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full p-0.5 transition-colors duration-200 focus:outline-none ${
                    enableTwoPhase ? 'bg-primary' : 'bg-surface-container-highest border border-outline-variant/40'
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setEnableTwoPhase((prev) => !prev);
                  }}
                  role="switch"
                  type="button"
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition duration-200 ${
                      enableTwoPhase ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {enableTwoPhase && (
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-outline-variant/20 text-[11px] animate-fadeIn">
                  <div className="p-2 rounded-xl bg-surface-container/80 flex flex-col gap-0.5">
                    <span className="text-on-surface font-semibold flex items-center gap-1">
                      🏁 Kỳ 1 (Nửa đầu)
                    </span>
                    <span className="text-on-surface-variant text-[10px]">
                      Chỉ tiêu: 50% ({Math.round((parseFloat(targetValue) || 10) * 0.5)} {unit})
                    </span>
                    <span className="text-rose-400 text-[9px] font-semibold">
                      Báo động nếu &lt; 30% ({((parseFloat(targetValue) || 10) * 0.15).toFixed(1)} {unit})
                    </span>
                  </div>
                  <div className="p-2 rounded-xl bg-surface-container/80 flex flex-col gap-0.5">
                    <span className="text-on-surface font-semibold flex items-center gap-1">
                      🎯 Kỳ 2 (Về đích)
                    </span>
                    <span className="text-on-surface-variant text-[10px]">
                      Chỉ tiêu: 50% ({Math.round((parseFloat(targetValue) || 10) * 0.5)} {unit})
                    </span>
                    <span className="text-primary text-[9px] font-semibold">
                      Gợi ý kịch bản khi hụt
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Section 5: Priority & Visual Customization */}
          <div className="px-margin-mobile space-y-4">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">
              5. Mức độ ưu tiên &amp; Nhận diện
            </h2>
            {/* Priority Level Chips */}
            <div className="grid grid-cols-3 gap-2.5" id="priority-group">
              <button
                className={
                  priority === 'p1'
                    ? 'priority-btn py-2.5 px-2 rounded-xl bg-error/15 text-error flex flex-col items-center justify-center ring-2 ring-error shadow-sm transition-all'
                    : 'priority-btn py-2.5 px-2 rounded-xl bg-surface-container text-on-surface-variant hover:bg-surface-container-high flex flex-col items-center justify-center transition-all'
                }
                onClick={() => setPriority('p1')}
                type="button"
              >
                <span className="material-symbols-outlined text-[18px]">priority_high</span>
                <span
                  className={`${
                    priority === 'p1' ? 'font-headline-sm font-semibold' : 'font-body-sm'
                  } text-body-sm mt-1`}
                >
                  P1 - Trọng tâm
                </span>
              </button>

              <button
                className={
                  priority === 'p2'
                    ? 'priority-btn py-2.5 px-2 rounded-xl bg-amber-500/15 text-amber-400 flex flex-col items-center justify-center ring-2 ring-amber-500 shadow-sm transition-all'
                    : 'priority-btn py-2.5 px-2 rounded-xl bg-surface-container text-on-surface-variant hover:bg-surface-container-high flex flex-col items-center justify-center transition-all'
                }
                onClick={() => setPriority('p2')}
                type="button"
              >
                <span className="material-symbols-outlined text-[18px]">flag</span>
                <span
                  className={`${
                    priority === 'p2' ? 'font-headline-sm font-semibold' : 'font-body-sm'
                  } text-body-sm mt-1`}
                >
                  P2 - Quan trọng
                </span>
              </button>

              <button
                className={
                  priority === 'p3'
                    ? 'priority-btn py-2.5 px-2 rounded-xl bg-primary/15 text-primary flex flex-col items-center justify-center ring-2 ring-primary shadow-sm transition-all'
                    : 'priority-btn py-2.5 px-2 rounded-xl bg-surface-container text-on-surface-variant hover:bg-surface-container-high flex flex-col items-center justify-center transition-all'
                }
                onClick={() => setPriority('p3')}
                type="button"
              >
                <span className="material-symbols-outlined text-[18px]">low_priority</span>
                <span
                  className={`${
                    priority === 'p3' ? 'font-headline-sm font-semibold' : 'font-body-sm'
                  } text-body-sm mt-1`}
                >
                  P3 - Duy trì
                </span>
              </button>
            </div>

            {/* Visual Identification Swatches */}
            <div className="p-3.5 rounded-xl bg-surface-container flex items-center justify-between border border-outline-variant/20">
              <div className="flex flex-col">
                <span className="font-body-md text-body-md text-on-surface font-medium">
                  Huy hiệu màu sắc
                </span>
                <span className={`font-label-sm text-label-sm ${activeSwatchObj.textClass} mt-0.5`}>
                  Đang chọn: {activeSwatchObj.label}
                </span>
              </div>
              <div className="flex items-center gap-2.5" id="color-swatches">
                {COLOR_SWATCHES.map((sw) => {
                  const isSelected = selectedSwatch === sw.key;
                  return (
                    <button
                      aria-label={sw.label}
                      className={`color-dot w-7 h-7 rounded-full ${sw.bgClass} flex items-center justify-center transition-all ${
                        isSelected
                          ? `ring-2 ring-offset-2 ring-offset-surface ${sw.ringClass} scale-110 opacity-100`
                          : 'opacity-60 hover:opacity-100'
                      }`}
                      key={sw.key}
                      onClick={() => setSelectedSwatch(sw.key)}
                      title={sw.label}
                      type="button"
                    >
                      {isSelected && (
                        <span
                          className={`material-symbols-outlined text-[14px] font-bold ${sw.btnTextClass}`}
                        >
                          check
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Sticky Bottom Actions Bar */}
          <div className="fixed bottom-0 left-0 right-0 z-40 bg-surface/90 backdrop-blur-xl px-margin-mobile py-3.5 pb-safe space-y-2 border-t border-outline-variant/30 shadow-2xl">
            <div className="max-w-md mx-auto flex flex-col gap-2">
              <button
                className={`w-full h-12 py-3 px-6 rounded-xl ${activeSwatchObj.bgClass} active:scale-[0.98] ${activeSwatchObj.btnTextClass} font-headline-sm text-headline-sm flex items-center justify-center gap-2 shadow-lg transition-all font-semibold`}
                id="cta-submit-btn"
                onClick={handleSubmit}
                type="button"
              >
                <span className="material-symbols-outlined text-[20px]">add_task</span>
                <span id="cta-submit-text">Tạo Mục Tiêu {domainConfig.name}</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
