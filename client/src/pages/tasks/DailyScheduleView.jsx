import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  WEEKDAY_SHORT,
  formatFullViDate,
  getMonthCalendarCells,
  getWeekDaysForDate,
  isSameDate,
  isTaskOnDate
} from './dateUtils';

export default function DailyScheduleView({
  selectedDateObj = {
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
    day: new Date().getDate()
  },
  initialFilter = 'all',
  onSelectDate,
  scheduleTasks = [],
  onToggleScheduleTask,
  onBack,
  onOpenNewTask
}) {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState('timeline'); // 'timeline' | 'list'
  const [activeFilter, setActiveFilter] = useState(initialFilter || 'all'); // 'all' | 'pending' | 'p1' | 'completed'
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setActiveFilter(initialFilter || 'all');
  }, [initialFilter]);

  // Optional Month/Year picker inside DailyScheduleView
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [viewYear, setViewYear] = useState(selectedDateObj.year);
  const [viewMonth, setViewMonth] = useState(selectedDateObj.month);

  useEffect(() => {
    setViewYear(selectedDateObj.year);
    setViewMonth(selectedDateObj.month);
  }, [selectedDateObj.year, selectedDateObj.month]);

  const handlePickDate = (dateItem) => {
    if (onSelectDate) {
      onSelectDate({
        year: dateItem.year,
        month: dateItem.month,
        day: dateItem.day
      });
    }
    setShowCalendarModal(false);
  };

  const weekChips = getWeekDaysForDate(selectedDateObj, scheduleTasks);
  const monthCells = getMonthCalendarCells(viewYear, viewMonth, scheduleTasks);

  // Strictly show only tasks belonging to the currently selected date
  const dayTasks = scheduleTasks.filter((task) => isTaskOnDate(task, selectedDateObj));

  const filteredTasks = dayTasks
    .filter((task) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = task.title?.toLowerCase().includes(q);
        const matchDesc = task.description?.toLowerCase().includes(q);
        const matchTag = task.tag?.toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchTag) return false;
      }
      if (activeFilter === 'pending') return task.status === 'pending';
      if (activeFilter === 'completed') return task.status === 'completed';
      if (activeFilter === 'p1') return task.priority === 'p1';
      return true;
    })
    .sort((a, b) => {
      const aDone = a.status === 'completed' ? 1 : 0;
      const bDone = b.status === 'completed' ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;
      return String(a.startTime || '').localeCompare(String(b.startTime || ''));
    });

  const totalTasksCount = dayTasks.length;
  const completedTasksCount = dayTasks.filter((t) => t.status === 'completed').length;
  const pendingTasksCount = dayTasks.filter((t) => t.status === 'pending').length;
  const p1TasksCount = dayTasks.filter(
    (t) => t.priority === 'p1' && t.status !== 'completed'
  ).length;
  const totalMinutes = dayTasks.reduce((sum, t) => {
    const m = parseInt(String(t.durationLabel || '0').replace(/[^\d]/g, ''), 10);
    return sum + (Number.isFinite(m) ? m : 0);
  }, 0);
  const totalHoursDisplay = totalMinutes > 0 ? Number((totalMinutes / 60).toFixed(1)) : 0;

  const progressPct =
    totalTasksCount > 0 ? Math.round((completedTasksCount / totalTasksCount) * 100) : 0;

  const today = new Date();
  const isDefaultToday =
    selectedDateObj.year === today.getFullYear() &&
    selectedDateObj.month === (today.getMonth() + 1) &&
    selectedDateObj.day === today.getDate();

  return (
    <div className="bg-surface font-body-md text-body-md text-on-surface flex flex-col min-h-screen selection:bg-primary selection:text-on-primary">
      {/* Top Fixed Header */}
      <header className="fixed top-0 w-full z-50 pt-safe bg-surface/80 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
        <div className="h-16 px-margin-mobile flex items-center justify-between">
          <div className="flex items-center gap-space-xs">
            <button
              aria-label="Quay lại"
              className="w-11 h-11 flex items-center justify-center text-on-surface hover:text-primary transition-colors"
              onClick={onBack}
              type="button"
            >
              <span className="material-symbols-outlined text-[24px]">arrow_back</span>
            </button>
            <div className="flex flex-col">
              <h1 className="font-headline-sm text-headline-sm text-on-surface leading-tight">
                Lịch Trình Ngày
              </h1>
              <button
                className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary flex items-center gap-1 transition-colors text-left"
                onClick={() => setShowCalendarModal((prev) => !prev)}
                type="button"
              >
                <span className="material-symbols-outlined text-[13px] text-primary">
                  calendar_today
                </span>
                <span>
                  {isDefaultToday
                    ? `Hôm nay, ${String(today.getDate()).padStart(2, '0')} Tháng ${today.getMonth() + 1}, ${today.getFullYear()}`
                    : `${String(selectedDateObj.day).padStart(2, '0')} Tháng ${
                        selectedDateObj.month
                      }, ${selectedDateObj.year}`}
                </span>
                <span className="material-symbols-outlined text-[14px]">expand_more</span>
              </button>
            </div>
          </div>
          <div className="flex items-center gap-space-xs">
            <button
              aria-label="Tìm kiếm"
              className={`w-11 h-11 flex items-center justify-center transition-colors ${
                searchOpen ? 'text-primary' : 'text-on-surface-variant hover:text-primary'
              }`}
              onClick={() => setSearchOpen((prev) => !prev)}
              type="button"
            >
              <span className="material-symbols-outlined text-[22px]">search</span>
            </button>
            <button
              aria-label="Bộ lọc"
              className="w-11 h-11 flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors"
              onClick={() =>
                setActiveFilter((prev) =>
                  prev === 'all' ? 'pending' : prev === 'pending' ? 'p1' : 'all'
                )
              }
              type="button"
            >
              <span className="material-symbols-outlined text-[22px]">filter_list</span>
            </button>
            <button
              aria-label="Xem hồ sơ cá nhân"
              className="w-8 h-8 rounded-full bg-primary flex items-center justify-center ml-space-xs shadow-[0_0_12px_rgba(78,222,163,0.3)] hover:opacity-90 active:scale-95 transition-all cursor-pointer"
              onClick={() => navigate('/profile')}
              title="Xem hồ sơ cá nhân"
              type="button"
            >
              <span className="material-symbols-outlined text-on-primary text-[18px]">person</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex flex-col relative w-full finance-main-content bg-surface min-h-screen">
        <div className="flex flex-col w-full pb-safe">
          {/* Expandable Month/Year Calendar Picker */}
          {showCalendarModal && (
            <div className="px-margin-mobile pt-space-xs pb-space-sm">
              <div className="rounded-xl bg-surface-container-low p-space-md border border-outline-variant/40 shadow-lg">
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
                    const isSelected = isSameDate(selectedDateObj, cell);
                    return (
                      <button
                        key={`${cell.year}-${cell.month}-${cell.day}-${idx}`}
                        onClick={() => handlePickDate(cell)}
                        type="button"
                        className={
                          isSelected
                            ? 'flex flex-col items-center justify-center py-1.5 px-1 rounded-lg bg-primary text-on-primary font-bold shadow-md'
                            : cell.inCurrentMonth
                            ? 'flex flex-col items-center justify-center py-1.5 px-1 rounded-lg bg-surface-container/60 hover:bg-surface-container text-on-surface'
                            : 'flex flex-col items-center justify-center py-1.5 px-1 rounded-lg bg-surface-container/25 text-outline opacity-50'
                        }
                      >
                        <span className="font-label-numeric text-body-sm">{cell.day}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Optional Search Input Drawer */}
          {searchOpen && (
            <div className="px-margin-mobile pt-space-xs pb-space-xs">
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/40">
                <span className="material-symbols-outlined text-[18px] text-primary">search</span>
                <input
                  autoFocus
                  className="w-full bg-transparent text-on-surface placeholder:text-outline font-body-sm text-body-sm outline-none"
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm kiếm công việc trong ngày..."
                  type="text"
                  value={searchQuery}
                />
                {searchQuery && (
                  <button
                    className="text-on-surface-variant hover:text-on-surface"
                    onClick={() => setSearchQuery('')}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[16px]">close</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 1. Dải Lịch Tuần Tương Tác Nhanh (Mini Week Strip) */}
          <section className="w-full pt-space-xs pb-space-sm px-margin-mobile">
            <div
              className="flex items-center justify-between gap-space-xs overflow-x-auto no-scrollbar py-1"
              id="week-carousel"
            >
              {weekChips.map((chip) => {
                const isSelected = isSameDate(selectedDateObj, chip);
                const countDisplay = isSelected ? `${totalTasksCount} việc` : String(chip.tasksCount);

                return (
                  <button
                    key={`${chip.year}-${chip.month}-${chip.day}`}
                    onClick={() => handlePickDate(chip)}
                    type="button"
                    className={
                      isSelected
                        ? 'day-chip relative flex flex-col items-center justify-center min-w-[50px] py-2.5 px-2 rounded-xl bg-surface-container-high shadow-lg transition-all ring-emerald-active'
                        : 'day-chip flex flex-col items-center justify-center min-w-[48px] py-2 px-1.5 rounded-xl bg-surface-container hover:bg-surface-container-high transition-all'
                    }
                  >
                    {isSelected && (
                      <span className="absolute -top-1 w-2 h-2 rounded-full bg-primary shadow-[0_0_8px_#10b981]"></span>
                    )}
                    <span
                      className={`font-body-sm text-body-sm ${
                        isSelected ? 'text-primary font-bold' : 'text-on-surface-variant font-medium'
                      }`}
                    >
                      {chip.dayLabel}
                    </span>
                    <span
                      className={`font-label-numeric text-label-numeric ${
                        isSelected ? 'font-bold' : 'font-semibold'
                      } text-on-surface mt-0.5`}
                    >
                      {chip.dateStr}
                    </span>
                    <span
                      className={
                        isSelected
                          ? 'mt-1 px-1.5 py-0.5 rounded-full bg-primary-container text-[10px] font-label-sm text-on-primary font-semibold'
                          : 'mt-1 px-1.5 py-0.2 rounded-full bg-surface-container-highest text-[10px] font-label-sm text-on-surface-variant'
                      }
                    >
                      {countDisplay}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Thẻ Tóm Tắt & Chỉ Số Nhanh Ngày Đã Chọn */}
          <section className="px-margin-mobile mb-space-md">
            <div className="rounded-xl bg-surface-container-low p-space-md relative overflow-hidden shadow-md">
              <div className="absolute -right-10 -top-10 w-36 h-36 rounded-full bg-primary/10 blur-2xl pointer-events-none"></div>
              <div className="flex items-center justify-between mb-space-sm relative z-10">
                <div>
                  <span className="font-body-sm text-body-sm text-primary uppercase tracking-wider font-semibold">
                    Lịch Trình Trọng Tâm
                  </span>
                  <h2 className="font-headline-md text-headline-md text-on-surface mt-0.5 font-bold">
                    {formatFullViDate(selectedDateObj)}
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container-high text-primary font-label-sm text-label-sm font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
                  {isDefaultToday
                    ? `Hôm nay • ${totalTasksCount} việc`
                    : `${String(selectedDateObj.day).padStart(2, '0')}/${selectedDateObj.month} • ${totalTasksCount} việc`}
                </span>
              </div>

              {/* Thanh tiến độ ngày */}
              <div className="my-space-sm relative z-10">
                <div className="flex items-center justify-between text-body-sm font-body-sm mb-1.5">
                  <span className="text-on-surface-variant">Tiến độ hoàn thành mục tiêu</span>
                  <span className="font-label-numeric text-label-numeric font-semibold text-primary">
                    {completedTasksCount}/{totalTasksCount} ({progressPct}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-container-highest overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-secondary-container via-primary-container to-primary transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  ></div>
                </div>
              </div>

              {/* 3 Metrics Badges */}
              <div className="grid grid-cols-3 gap-2 mt-space-sm pt-space-xs relative z-10">
                <div className="flex flex-col p-2.5 rounded-lg bg-surface-container">
                  <span className="font-label-sm text-label-sm text-error flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px]">warning</span>
                    P1 Cấp bách
                  </span>
                  <span className="font-label-numeric text-headline-sm font-bold text-on-surface mt-1">
                    {String(p1TasksCount || 0).padStart(2, '0')}
                  </span>
                </div>
                <div className="flex flex-col p-2.5 rounded-lg bg-surface-container">
                  <span className="font-label-sm text-label-sm text-on-surface-variant flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px] text-secondary">
                      schedule
                    </span>
                    Tổng lượng
                  </span>
                  <span className="font-label-numeric text-headline-sm font-bold text-on-surface mt-1">
                    {totalHoursDisplay}<span className="text-body-sm font-normal text-on-surface-variant">h</span>
                  </span>
                </div>
                <div className="flex flex-col p-2.5 rounded-lg bg-surface-container">
                  <span className="font-label-sm text-label-sm text-primary flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px]">offline_bolt</span>
                    Tập trung
                  </span>
                  <span className="font-label-numeric text-headline-sm font-bold text-primary mt-1">
                    {progressPct}%
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* 3. Bộ Lọc Trạng Thái & Switcher Chế Độ Xem */}
          <section className="px-margin-mobile mb-space-sm flex flex-col gap-space-xs">
            <div className="flex items-center justify-between">
              <span className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                Kế Hoạch Thực Hiện
              </span>
              <div className="inline-flex p-0.5 rounded-lg bg-surface-container-high" role="group">
                <button
                  className={
                    viewMode === 'timeline'
                      ? 'flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-primary text-on-primary font-label-sm text-label-sm transition-all shadow-sm'
                      : 'flex items-center gap-1 px-2.5 py-1 rounded-[6px] text-on-surface-variant hover:text-on-surface font-label-sm text-label-sm transition-all'
                  }
                  onClick={() => setViewMode('timeline')}
                  type="button"
                >
                  <span className="material-symbols-outlined text-[15px]">timeline</span>
                  <span>Timeline</span>
                </button>
                <button
                  className={
                    viewMode === 'list'
                      ? 'flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-primary text-on-primary font-label-sm text-label-sm transition-all shadow-sm'
                      : 'flex items-center gap-1 px-2.5 py-1 rounded-[6px] text-on-surface-variant hover:text-on-surface font-label-sm text-label-sm transition-all'
                  }
                  onClick={() => setViewMode('list')}
                  type="button"
                >
                  <span className="material-symbols-outlined text-[15px]">
                    format_list_bulleted
                  </span>
                  <span>Ưu tiên</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
              <button
                className={`filter-chip px-3 py-1 rounded-full font-body-sm text-body-sm shrink-0 transition-colors ${
                  activeFilter === 'all'
                    ? 'bg-primary text-on-primary font-semibold'
                    : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
                }`}
                onClick={() => setActiveFilter('all')}
                type="button"
              >
                Tất cả ({totalTasksCount})
              </button>
              <button
                className={`filter-chip px-3 py-1 rounded-full font-body-sm text-body-sm shrink-0 transition-colors ${
                  activeFilter === 'pending'
                    ? 'bg-primary text-on-primary font-semibold'
                    : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
                }`}
                onClick={() => setActiveFilter('pending')}
                type="button"
              >
                Chưa làm ({pendingTasksCount})
              </button>
              <button
                className={`filter-chip px-3 py-1 rounded-full font-body-sm text-body-sm shrink-0 transition-colors flex items-center gap-1 ${
                  activeFilter === 'p1'
                    ? 'bg-primary text-on-primary font-semibold'
                    : 'bg-surface-container-high text-error hover:bg-error-container/20'
                }`}
                onClick={() => setActiveFilter('p1')}
                type="button"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-error"></span>Ưu tiên P1
              </button>
              <button
                className={`filter-chip px-3 py-1 rounded-full font-body-sm text-body-sm shrink-0 transition-colors ${
                  activeFilter === 'completed'
                    ? 'bg-primary text-on-primary font-semibold'
                    : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
                }`}
                onClick={() => setActiveFilter('completed')}
                type="button"
              >
                Đã xong ({completedTasksCount})
              </button>
            </div>
          </section>

          {/* 4. Chi Tiết Danh Sách Công Việc Theo Khung Giờ (Timeline Flow) */}
          <section className="px-margin-mobile flex flex-col gap-space-sm mb-24" id="task-container">
            {filteredTasks.length > 0 ? (
              filteredTasks.map((task, idx) => {
                const isCompleted = task.status === 'completed';
                const isLast = idx === filteredTasks.length - 1;

                return (
                  <div
                    key={task.id}
                    className={`task-card flex gap-space-sm items-start transition-all ${
                      isCompleted ? 'opacity-75' : ''
                    }`}
                  >
                  {viewMode === 'timeline' && (
                    <div className="flex flex-col items-center w-14 shrink-0 pt-1">
                      <span
                        className={`font-label-numeric text-label-numeric ${
                          task.priority === 'p1' && !isCompleted
                            ? 'font-bold text-primary'
                            : isCompleted
                            ? 'font-medium text-on-surface-variant'
                            : 'font-medium text-on-surface'
                        }`}
                      >
                        {task.startTime}
                      </span>
                      <span
                        className={`font-label-sm text-label-sm ${
                          task.priority === 'p1' && !isCompleted
                            ? 'text-on-surface-variant'
                            : 'text-outline'
                        }`}
                      >
                        {task.endTime}
                      </span>
                      {task.priority === 'p1' && !isCompleted ? (
                        <div className="w-2.5 h-2.5 rounded-full bg-error ring-4 ring-error/20 mt-2 animate-pulse"></div>
                      ) : (
                        <div
                          className={`w-2 h-2 rounded-full mt-2 ${
                            isCompleted ? 'bg-primary' : 'bg-secondary'
                          }`}
                        ></div>
                      )}
                      {!isLast && (
                        <div
                          className={`w-0.5 ${
                            task.priority === 'p1' && !isCompleted
                              ? 'h-24'
                              : task.progress !== undefined
                              ? 'h-20'
                              : 'h-16'
                          } bg-surface-container-highest my-1`}
                        ></div>
                      )}
                    </div>
                  )}

                  {task.priority === 'p1' && !isCompleted ? (
                    <div className="flex-1 rounded-xl bg-surface-container p-space-sm flex flex-col gap-2 relative shadow-md">
                      <div className="absolute left-0 top-3 bottom-3 w-1 bg-error rounded-r"></div>
                      <div className="flex items-start justify-between gap-2 pl-2">
                        <div className="flex items-start gap-2">
                          <button
                            onClick={() => onToggleScheduleTask(task.id)}
                            type="button"
                            className="w-5 h-5 rounded-md bg-surface-container-highest flex items-center justify-center shrink-0 mt-0.5 cursor-pointer hover:bg-primary-container transition-colors"
                          >
                            <span className="material-symbols-outlined text-[16px] text-transparent hover:text-on-primary">
                              check
                            </span>
                          </button>
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="px-1.5 py-0.2 rounded bg-error-container text-on-error-container font-label-sm text-label-sm font-bold flex items-center gap-0.5">
                                <span className="material-symbols-outlined text-[11px]">
                                  priority_high
                                </span>
                                P1 Cấp bách
                              </span>
                              <span className="font-label-sm text-label-sm text-error font-medium">
                                Hạn chót {task.endTime}
                              </span>
                            </div>
                            <h3 className="font-headline-sm text-headline-sm text-on-surface font-semibold mt-1">
                              {task.title}
                            </h3>
                          </div>
                        </div>
                        <button
                          className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors"
                          onClick={() => onToggleScheduleTask(task.id)}
                          type="button"
                        >
                          <span className="material-symbols-outlined text-[18px]">more_vert</span>
                        </button>
                      </div>
                      {task.description && (
                        <p className="font-body-sm text-body-sm text-on-surface-variant pl-9">
                          {task.description}
                        </p>
                      )}
                      <div className="flex items-center justify-between pl-9 pt-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-label-sm text-label-sm text-on-surface bg-surface-container-highest px-2 py-0.5 rounded font-mono">
                            {task.tag || '#Công_việc'}
                          </span>
                          {task.peopleCount && (
                            <span className="font-label-sm text-label-sm text-on-surface-variant bg-surface-container-highest px-2 py-0.5 rounded flex items-center gap-1">
                              <span className="material-symbols-outlined text-[12px]">group</span>
                              {task.peopleCount}
                            </span>
                          )}
                        </div>
                        <button
                          className="font-body-sm text-body-sm font-semibold text-primary flex items-center gap-0.5 hover:underline"
                          onClick={() => onToggleScheduleTask(task.id)}
                          type="button"
                        >
                          Chi tiết
                          <span className="material-symbols-outlined text-[15px]">
                            arrow_forward
                          </span>
                        </button>
                      </div>
                    </div>
                  ) : !isCompleted && task.progress !== undefined ? (
                    <div className="flex-1 rounded-xl bg-surface-container-low p-space-sm flex flex-col gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => onToggleScheduleTask(task.id)}
                            type="button"
                            className="w-5 h-5 rounded-md bg-surface-container-high flex items-center justify-center shrink-0 cursor-pointer hover:bg-primary transition-colors"
                          >
                            <span className="material-symbols-outlined text-[15px] text-transparent hover:text-on-primary">
                              check
                            </span>
                          </button>
                          <h3 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                            {task.title}
                          </h3>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-surface-container-high text-secondary font-label-sm text-label-sm font-medium">
                          {task.categoryBadge || 'Học tập'}
                        </span>
                      </div>
                      <div className="pl-7">
                        <div className="flex items-center justify-between font-label-sm text-label-sm text-on-surface-variant mb-1">
                          <span>{task.progressLabel || 'Tiến độ chương 4/5'}</span>
                          <span className="text-primary font-label-numeric font-semibold">
                            {task.progress}%
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full"
                            style={{ width: `${task.progress}%` }}
                          ></div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 pl-7 pt-0.5">
                        <span className="font-label-sm text-label-sm text-on-surface-variant bg-surface-container px-2 py-0.5 rounded font-mono">
                          {task.tag || '#AWS_Cert'}
                        </span>
                        <span className="font-label-sm text-label-sm text-outline">
                          {task.durationLabel || '90 phút'}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`flex-1 rounded-xl bg-surface-container-low p-space-sm flex flex-col gap-1.5 ${
                        isCompleted ? 'cursor-default select-none' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <button
                            disabled={isCompleted}
                            onClick={() => !isCompleted && onToggleScheduleTask(task.id)}
                            type="button"
                            className={`flex items-center justify-center ${
                              isCompleted ? 'cursor-default' : ''
                            }`}
                          >
                            <span
                              className={`material-symbols-outlined text-[20px] ${
                                isCompleted ? 'text-primary' : 'text-outline hover:text-primary'
                              }`}
                              style={isCompleted ? { fontVariationSettings: "'FILL' 1" } : {}}
                            >
                              {isCompleted ? 'check_circle' : 'radio_button_unchecked'}
                            </span>
                          </button>
                          <span
                            className={`font-body-md text-body-md font-semibold ${
                              isCompleted
                                ? 'text-on-surface-variant line-through'
                                : 'text-on-surface'
                            }`}
                          >
                            {task.title}
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded-md bg-secondary-container text-on-secondary-container font-label-sm text-label-sm shrink-0 flex items-center gap-1">
                          {isCompleted && (
                            <span className="material-symbols-outlined text-[11px]">lock</span>
                          )}
                          {isCompleted ? 'Đã xong' : 'Cần làm'}
                        </span>
                      </div>

                      {task.description && (
                        <p className="font-body-sm text-body-sm text-outline pl-7">
                          {task.description}
                        </p>
                      )}

                      {task.financeLink ? (
                        <div className="flex items-center justify-between pl-7 pt-1">
                          <span className="font-label-sm text-label-sm text-on-surface-variant bg-surface-container px-2 py-0.5 rounded">
                            {task.financeCategory || 'Tài chính cá nhân'}
                          </span>
                          <span className="font-label-numeric text-label-numeric text-secondary font-semibold">
                            {task.financeLink}
                          </span>
                        </div>
                      ) : task.attachment ? (
                        <div className="flex items-center gap-2 pl-7 pt-1">
                          <span className="font-label-sm text-label-sm text-on-surface-variant bg-surface-container px-2 py-0.5 rounded font-mono">
                            {task.tag}
                          </span>
                          <span className="font-label-sm text-label-sm text-primary flex items-center gap-1 bg-surface-container px-2 py-0.5 rounded">
                            <span className="material-symbols-outlined text-[13px]">
                              attach_file
                            </span>
                            {task.attachment}
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 pl-7 pt-0.5">
                          <span className="font-label-sm text-label-sm text-on-surface-variant bg-surface-container px-2 py-0.5 rounded">
                            {task.durationLabel || '30 phút'}
                          </span>
                          <span className="font-label-sm text-label-sm text-primary">
                            {task.tag || '#CashFlow'}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="flex flex-col items-center justify-center p-8 rounded-2xl bg-surface-container text-center gap-2">
              <div className="w-12 h-12 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface-variant">
                <span className="material-symbols-outlined text-[24px]">event_available</span>
              </div>
              <span className="font-body-md text-on-surface font-medium">Chưa có lịch trình cho ngày này</span>
              <span className="font-body-sm text-on-surface-variant text-xs">Thêm việc cần làm vào lịch trình để quản lý theo mốc giờ</span>
              <button
                onClick={() => onOpenNewTask(selectedDateObj)}
                className="mt-2 px-4 py-1.5 rounded-full bg-primary text-on-primary font-label-sm text-xs font-semibold hover:brightness-110 transition-all"
                type="button"
              >
                + Thêm tác vụ lịch trình
              </button>
            </div>
          )}
          </section>

          {/* 5. Tác Vụ Nhanh Ở Đáy Màn Hình (Sticky Bottom Action Bar) */}
          <div
            className="fixed left-0 right-0 px-margin-mobile z-50 max-w-lg mx-auto flex items-center gap-2"
            style={{
              bottom: 'calc(1rem + max(env(safe-area-inset-bottom, 0px), var(--safe-area-bottom, 0px)))'
            }}
          >
            <button
              className="flex-1 h-12 rounded-xl bg-primary text-on-primary font-headline-sm text-headline-sm font-semibold flex items-center justify-center gap-2 shadow-[0_4px_20px_rgba(16,185,129,0.35)] active:scale-[0.98] transition-transform"
              onClick={() => onOpenNewTask(selectedDateObj)}
              type="button"
            >
              <span className="material-symbols-outlined text-[22px]">add</span>
              <span>Thêm việc ngày này</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
