import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  WEEKDAY_SHORT,
  formatFullViDate,
  getMonthCalendarCells,
  isSameDate
} from './dateUtils';

const SESSION_PRESETS = [
  { id: 'morning', label: 'Sáng (08:30)', start: '08:30' },
  { id: 'afternoon', label: 'Chiều (13:30)', start: '13:30' },
  { id: 'evening', label: 'Tối (20:00)', start: '20:00' }
];

const DURATION_OPTIONS = [
  { id: '15p', label: '15p', minutes: 15 },
  { id: '30p', label: '30p', minutes: 30 },
  { id: '45p', label: '45p', minutes: 45 },
  { id: '1h', label: '1h', minutes: 60 },
  { id: '1.5h', label: '1.5h', minutes: 90 }
];

function parseTimeToMinutes(timeStr) {
  if (!timeStr || !timeStr.includes(':')) return 0;
  const [hh, mm] = timeStr.split(':').map(Number);
  return (hh || 0) * 60 + (mm || 0);
}

function computeEndTime(startStr, addMinutes) {
  const totalMinutes = parseTimeToMinutes(startStr) + addMinutes;
  const endH = Math.floor(totalMinutes / 60) % 24;
  const endM = totalMinutes % 60;
  return `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
}

function computeDurationMinutes(startStr, endStr) {
  const startMin = parseTimeToMinutes(startStr);
  const endMin = parseTimeToMinutes(endStr);
  const diff = endMin >= startMin ? endMin - startMin : 24 * 60 - startMin + endMin;
  return Math.max(5, diff);
}

function getTodayDateObj() {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

export default function NewTaskView({
  selectedDateObj = getTodayDateObj(),
  onSelectDate,
  onClose,
  onSaveTask
}) {
  const navigate = useNavigate();
  const [dateObj, setDateObj] = useState(selectedDateObj);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [viewYear, setViewYear] = useState(selectedDateObj.year);
  const [viewMonth, setViewMonth] = useState(selectedDateObj.month);

  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('p1'); // 'p1' | 'p2' | 'p3'
  const [sessionPreset, setSessionPreset] = useState('afternoon');
  const [startTime, setStartTime] = useState('13:30');
  const [endTime, setEndTime] = useState(computeEndTime('13:30', 90));
  const [durationId, setDurationId] = useState('1.5h');
  const [submitting, setSubmitting] = useState(false);

  // Load existing goals to enable linking task to a goal
  const [userGoals] = useState(() => {
    try {
      const stored = localStorage.getItem('lifehub_user_goals');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });
  const [selectedGoalId, setSelectedGoalId] = useState('');

  useEffect(() => {
    setDateObj(selectedDateObj);
    setViewYear(selectedDateObj.year);
    setViewMonth(selectedDateObj.month);
  }, [selectedDateObj]);

  const durationMinutes = computeDurationMinutes(startTime, endTime);
  const monthCells = getMonthCalendarCells(viewYear, viewMonth);

  const handleStartTimeChange = (nextStart) => {
    if (!nextStart) return;
    setStartTime(nextStart);
    const matchedPreset = SESSION_PRESETS.find((p) => p.start === nextStart);
    setSessionPreset(matchedPreset ? matchedPreset.id : 'custom');
    const keepMins = DURATION_OPTIONS.find((d) => d.id === durationId)?.minutes || durationMinutes;
    setEndTime(computeEndTime(nextStart, keepMins));
  };

  const handleEndTimeChange = (nextEnd) => {
    if (!nextEnd) return;
    setEndTime(nextEnd);
    const nextMins = computeDurationMinutes(startTime, nextEnd);
    const matchedDur = DURATION_OPTIONS.find((d) => d.minutes === nextMins);
    setDurationId(matchedDur ? matchedDur.id : 'custom');
  };

  const handlePickDate = (cell) => {
    const nextDate = { year: cell.year, month: cell.month, day: cell.day };
    setDateObj(nextDate);
    setViewYear(nextDate.year);
    setViewMonth(nextDate.month);
    if (onSelectDate) onSelectDate(nextDate);
    setShowDatePicker(false);
  };

  const handleResetDraft = () => {
    setTitle('');
    setPriority('p1');
    setSessionPreset('afternoon');
    setStartTime('13:30');
    setEndTime(computeEndTime('13:30', 90));
    setDurationId('1.5h');
    setSelectedGoalId('');
  };

  const handleSubmit = async () => {
    const finalTitle = title.trim() || 'Công việc mới';
    setSubmitting(true);
    const chosenGoal = userGoals.find((g) => g.id === selectedGoalId);
    try {
      await onSaveTask({
        title: finalTitle,
        priority,
        startTime,
        endTime,
        durationMinutes,
        dateObj,
        tag: chosenGoal?.hashtag || '#Công_việc',
        goalId: chosenGoal?.id || null,
        goalTitle: chosenGoal?.title || null
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-surface font-body-md text-on-surface antialiased min-h-screen flex flex-col">
      {/* Top Header */}
      <header className="fixed top-0 inset-x-0 z-50 bg-surface/80 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] pt-safe">
        <div className="h-16 px-margin-mobile flex items-center justify-between">
          <button
            aria-label="Đóng"
            className="w-11 h-11 flex items-center justify-center rounded-full text-on-surface-variant hover:text-on-surface active:bg-surface-container transition-colors"
            onClick={onClose}
            type="button"
          >
            <span className="material-symbols-outlined text-[24px]">close</span>
          </button>
          <h1 className="font-headline-md text-headline-md text-on-surface tracking-tight truncate max-w-[200px] text-center">
            Tạo Tác Vụ Mới
          </h1>
          <div className="flex items-center gap-space-xs">
            <button
              aria-label="Xóa bản nháp"
              className="w-11 h-11 flex items-center justify-center rounded-full text-on-surface-variant hover:text-error active:bg-surface-container transition-colors"
              onClick={handleResetDraft}
              title="Đặt lại bản nháp"
              type="button"
            >
              <span className="material-symbols-outlined text-[22px]">restart_alt</span>
            </button>
            <button
              aria-label="Xem hồ sơ cá nhân"
              className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(78,222,163,0.3)] hover:opacity-90 active:scale-95 transition-all cursor-pointer"
              onClick={() => navigate('/profile')}
              title="Xem hồ sơ cá nhân"
              type="button"
            >
              <span className="material-symbols-outlined text-on-primary text-[18px]">person</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative w-full finance-main-content pb-safe bg-surface px-margin-mobile">
        <div className="flex flex-col w-full pb-28 space-y-space-md">
          {/* Target Context Banner */}
          <div className="flex flex-col bg-surface-container-low rounded-xl shadow-sm overflow-hidden">
            <div className="flex items-center justify-between p-space-sm">
              <div className="flex items-center gap-space-xs min-w-0">
                <div className="w-8 h-8 rounded-lg bg-secondary-container flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-primary text-[18px]">
                    calendar_today
                  </span>
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                    Ngày thực hiện
                  </span>
                  <span className="font-headline-sm text-headline-sm text-on-surface truncate">
                    {formatFullViDate(dateObj)}
                  </span>
                </div>
              </div>
              <button
                className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface-container hover:bg-surface-container-high active:scale-95 transition-all text-primary font-body-sm text-body-sm shrink-0"
                onClick={() => setShowDatePicker((prev) => !prev)}
                type="button"
              >
                <span>Đổi ngày</span>
                <span className="material-symbols-outlined text-[16px]">
                  {showDatePicker ? 'expand_less' : 'expand_more'}
                </span>
              </button>
            </div>

            {showDatePicker && (
              <div className="px-space-md pb-space-md pt-1 border-t border-outline-variant/30">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1">
                    <button
                      className="w-7 h-7 rounded-lg bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-primary"
                      onClick={() => setViewYear((y) => y - 1)}
                      title="Năm trước"
                      type="button"
                    >
                      <span className="material-symbols-outlined text-[15px]">
                        keyboard_double_arrow_left
                      </span>
                    </button>
                    <button
                      className="w-7 h-7 rounded-lg bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-primary"
                      onClick={() => {
                        const d = new Date(viewYear, viewMonth - 2, 1);
                        setViewYear(d.getFullYear());
                        setViewMonth(d.getMonth() + 1);
                      }}
                      title="Tháng trước"
                      type="button"
                    >
                      <span className="material-symbols-outlined text-[16px]">chevron_left</span>
                    </button>
                  </div>

                  <span className="font-headline-sm text-body-md text-primary font-bold">
                    Tháng {viewMonth}, Năm {viewYear}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      className="w-7 h-7 rounded-lg bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-primary"
                      onClick={() => {
                        const d = new Date(viewYear, viewMonth, 1);
                        setViewYear(d.getFullYear());
                        setViewMonth(d.getMonth() + 1);
                      }}
                      title="Tháng sau"
                      type="button"
                    >
                      <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                    </button>
                    <button
                      className="w-7 h-7 rounded-lg bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-primary"
                      onClick={() => setViewYear((y) => y + 1)}
                      title="Năm sau"
                      type="button"
                    >
                      <span className="material-symbols-outlined text-[15px]">
                        keyboard_double_arrow_right
                      </span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center mb-1">
                  {WEEKDAY_SHORT.map((wd) => (
                    <span
                      key={wd}
                      className="font-label-sm text-label-sm text-on-surface-variant py-1"
                    >
                      {wd}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1 text-center">
                  {monthCells.map((cell, idx) => {
                    const isSelected = isSameDate(dateObj, cell);
                    return (
                      <button
                        key={`${cell.year}-${cell.month}-${cell.day}-${idx}`}
                        onClick={() => handlePickDate(cell)}
                        type="button"
                        className={
                          isSelected
                            ? 'flex flex-col items-center justify-center py-1.5 px-1 rounded-lg bg-primary text-on-primary font-bold shadow-md'
                            : cell.inCurrentMonth
                            ? 'flex flex-col items-center justify-center py-1.5 px-1 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface'
                            : 'flex flex-col items-center justify-center py-1.5 px-1 rounded-lg bg-surface-container/30 text-outline opacity-50'
                        }
                      >
                        <span className="font-label-numeric text-body-sm">{cell.day}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Task Title Input Section */}
          <div className="flex flex-col p-space-md bg-surface-container-low rounded-xl shadow-sm space-y-space-sm">
            <div className="flex items-center justify-between">
              <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                Tên công việc &amp; Mục tiêu
              </span>
            </div>
            <div className="relative">
              <textarea
                className="w-full bg-surface-container-lowest text-on-surface placeholder:text-outline font-body-lg text-body-lg p-space-sm rounded-lg resize-none outline-none focus:bg-surface-container transition-colors border border-outline-variant/40"
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Nhập tên công việc..."
                rows="2"
                value={title}
              ></textarea>
            </div>
          </div>

          {/* Linked Goal Selector */}
          {userGoals.length > 0 && (
            <div className="flex flex-col p-space-md bg-surface-container-low rounded-xl shadow-sm space-y-space-xs">
              <div className="flex items-center justify-between">
                <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[15px] text-primary">flag</span>
                  Liên kết với Mục tiêu
                </span>
                {selectedGoalId && (
                  <button
                    type="button"
                    onClick={() => setSelectedGoalId('')}
                    className="text-[11px] text-on-surface-variant hover:text-error cursor-pointer"
                  >
                    Bỏ chọn
                  </button>
                )}
              </div>
              <select
                className="w-full bg-surface-container text-on-surface text-[13px] px-3 py-2 rounded-lg border border-outline-variant/30 outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                value={selectedGoalId}
                onChange={(e) => setSelectedGoalId(e.target.value)}
              >
                <option value="">-- Không liên kết mục tiêu cụ thể --</option>
                {userGoals.map((g) => (
                  <option key={g.id} value={g.id}>
                    🎯 {g.title} ({g.hashtag || '#MụcTiêu'})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Priority Selection */}
          <div className="flex flex-col p-space-md bg-surface-container-low rounded-xl shadow-sm space-y-space-sm">
            <div className="flex items-center justify-between">
              <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                Mức độ ưu tiên
              </span>
              {priority === 'p1' && (
                <span className="font-label-sm text-label-sm text-error flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-error animate-pulse"></span>
                  Cao nhất
                </span>
              )}
              {priority === 'p2' && (
                <span className="font-label-sm text-label-sm text-tertiary flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-tertiary"></span>
                  Quan trọng
                </span>
              )}
              {priority === 'p3' && (
                <span className="font-label-sm text-label-sm text-secondary flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
                  Tiêu chuẩn
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-space-xs">
              <button
                className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-lg active:scale-95 transition-all ${
                  priority === 'p1'
                    ? 'bg-error-container text-on-error-container shadow-sm'
                    : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                }`}
                onClick={() => setPriority('p1')}
                type="button"
              >
                <div className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">priority_high</span>
                  <span className="font-headline-sm text-headline-sm">P1</span>
                </div>
                <span className="font-body-sm text-body-sm mt-0.5">Khẩn cấp</span>
              </button>
              <button
                className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-lg active:scale-95 transition-all ${
                  priority === 'p2'
                    ? 'bg-secondary-container text-primary shadow-sm'
                    : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                }`}
                onClick={() => setPriority('p2')}
                type="button"
              >
                <div className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px] text-tertiary">flag</span>
                  <span className="font-headline-sm text-headline-sm">P2</span>
                </div>
                <span className="font-body-sm text-body-sm mt-0.5">Quan trọng</span>
              </button>
              <button
                className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-lg active:scale-95 transition-all ${
                  priority === 'p3'
                    ? 'bg-primary-container text-on-primary-container shadow-sm'
                    : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                }`}
                onClick={() => setPriority('p3')}
                type="button"
              >
                <div className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">check_circle</span>
                  <span className="font-headline-sm text-headline-sm">P3</span>
                </div>
                <span className="font-body-sm text-body-sm mt-0.5">Bình thường</span>
              </button>
            </div>
          </div>

          {/* Time & Work Session Selector */}
          <div className="flex flex-col p-space-md bg-surface-container-low rounded-xl shadow-sm space-y-space-md">
            <div className="flex items-center justify-between">
              <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                Khung giờ làm việc
              </span>
              <span className="font-label-sm text-label-sm text-primary">
                {durationMinutes} phút tập trung
              </span>
            </div>
            <div className="flex items-center justify-between gap-space-sm bg-surface-container-lowest p-space-sm rounded-lg border border-outline-variant/30">
              <label className="flex flex-col flex-1 text-center cursor-pointer rounded-lg py-1 hover:bg-surface-container/60 transition-colors">
                <span className="font-body-sm text-body-sm text-on-surface-variant mb-0.5">Bắt đầu</span>
                <input
                  aria-label="Giờ bắt đầu"
                  className="w-full bg-transparent text-center font-label-numeric text-headline-md text-on-surface font-semibold tracking-tight outline-none cursor-pointer"
                  onChange={(e) => handleStartTimeChange(e.target.value)}
                  type="time"
                  value={startTime}
                />
              </label>
              <div className="flex flex-col items-center px-2">
                <span className="material-symbols-outlined text-outline text-[20px]">
                  arrow_forward
                </span>
              </div>
              <label className="flex flex-col flex-1 text-center cursor-pointer rounded-lg py-1 hover:bg-surface-container/60 transition-colors">
                <span className="font-body-sm text-body-sm text-on-surface-variant mb-0.5">Kết thúc</span>
                <input
                  aria-label="Giờ kết thúc"
                  className="w-full bg-transparent text-center font-label-numeric text-headline-md text-primary font-semibold tracking-tight outline-none cursor-pointer"
                  onChange={(e) => handleEndTimeChange(e.target.value)}
                  type="time"
                  value={endTime}
                />
              </label>
            </div>

            <div className="flex flex-col space-y-space-xs">
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                Phiên làm việc khuyến nghị
              </span>
              <div className="flex gap-space-xs overflow-x-auto pb-1">
                {SESSION_PRESETS.map((preset) => {
                  const isActive = sessionPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      className={`shrink-0 px-3 py-1.5 rounded-full font-body-sm text-body-sm active:scale-95 transition-all ${
                        isActive
                          ? 'bg-secondary-container text-primary'
                          : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                      }`}
                      onClick={() => {
                        setSessionPreset(preset.id);
                        setStartTime(preset.start);
                        const mins = DURATION_OPTIONS.find((d) => d.id === durationId)?.minutes || durationMinutes;
                        setEndTime(computeEndTime(preset.start, mins));
                      }}
                      type="button"
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col space-y-space-xs">
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                Thời lượng ước tính
              </span>
              <div className="flex gap-space-xs overflow-x-auto pb-1">
                {DURATION_OPTIONS.map((opt) => {
                  const isActive = durationId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      className={`shrink-0 px-3 py-1 rounded-lg font-label-numeric text-body-sm transition-all ${
                        isActive
                          ? 'bg-primary-container text-on-primary-container font-semibold'
                          : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                      }`}
                      onClick={() => {
                        setDurationId(opt.id);
                        setEndTime(computeEndTime(startTime, opt.minutes));
                      }}
                      type="button"
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Ergonomic Sticky Bottom CTA Container */}
          <div className="fixed bottom-0 inset-x-0 p-space-md bg-surface/90 backdrop-blur-xl pb-safe shadow-[0_-8px_24px_rgba(0,0,0,0.4)] z-40">
            <div className="max-w-[480px] mx-auto flex flex-col space-y-space-xs">
              <button
                className="w-full py-3.5 px-space-md rounded-full bg-primary hover:bg-surface-tint text-on-primary font-headline-sm text-headline-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-all shadow-[0_4px_20px_rgba(78,222,163,0.3)]"
                disabled={submitting}
                onClick={handleSubmit}
                type="button"
              >
                <span
                  className="material-symbols-outlined text-[20px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  check_circle
                </span>
                <span>{submitting ? 'Đang lưu...' : 'Tạo Tác Vụ Mới'}</span>
              </button>
              <button
                className="w-full py-2 rounded-full text-on-surface-variant hover:text-on-surface font-body-sm text-body-sm text-center transition-colors"
                onClick={onClose}
                type="button"
              >
                Lưu tạm vào bản nháp
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
