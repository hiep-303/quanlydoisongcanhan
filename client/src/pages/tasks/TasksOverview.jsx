import React, { useState, useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import MobileBottomNav from '../../components/layout/MobileBottomNav';
import {
  WEEKDAY_SHORT,
  formatFullViDate,
  getDateTaskMeta,
  getMonthCalendarCells,
  getWeekDaysForDate,
  isSameDate,
  parseTaskDateParts
} from './dateUtils';

const AVAILABLE_YEARS = [2024, 2025, 2026, 2027, 2028, 2029, 2030];

export default function TasksOverview({
  tasks = [],
  selectedDateObj = { year: 2026, month: 10, day: 24 },
  onSelectDate,
  onToggleTask,
  onChangeTaskStatus,
  onDeleteTask,
  onToggleSubtask,
  onAddSubtask,
  onOpenNewTask,
  onOpenSchedule,
  onOpenSidebar
}) {
  const [calendarMode, setCalendarMode] = useState('week'); // 'week' | 'month'
  const [viewYear, setViewYear] = useState(selectedDateObj.year);
  const [viewMonth, setViewMonth] = useState(selectedDateObj.month);
  const [showMonthYearPicker, setShowMonthYearPicker] = useState(false);

  const [viewMode, setViewMode] = useState('list'); // 'list' | 'kanban'
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'p1' | 'today' | 'project'
  const [expandedTaskIds, setExpandedTaskIds] = useState({ ov_2: true });
  const [newSubtaskInputs, setNewSubtaskInputs] = useState({});

  const toggleExpandTask = (taskId) => {
    setExpandedTaskIds((prev) => ({
      ...prev,
      [taskId]: !prev[taskId]
    }));
  };

  const handleAddSubtaskSubmit = (e, taskId) => {
    e.stopPropagation();
    const val = (newSubtaskInputs[taskId] || '').trim();
    if (!val || !onAddSubtask) return;
    onAddSubtask(taskId, val);
    setNewSubtaskInputs((prev) => ({ ...prev, [taskId]: '' }));
  };

  const renderSubtasksDropdown = (task) => {
    const subtasks = task.subtasks || [];
    const totalSubs = subtasks.length;
    const doneSubs = subtasks.filter((s) => s.completed).length;
    const sharePct = totalSubs > 0 ? Number((100 / totalSubs).toFixed(1)) : 0;
    const calcPct = totalSubs > 0 ? Math.round((doneSubs / totalSubs) * 100) : task.progress || 0;

    return (
      <div
        className="mt-2.5 pt-2.5 border-t border-outline-variant/30 space-y-2"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Thống kê phần trăm công việc đang làm */}
        <div className="p-2 rounded-lg bg-surface-container-lowest/90 border border-primary/20">
          <div className="flex items-center justify-between text-label-sm font-label-sm mb-1">
            <span className="text-on-surface-variant flex items-center gap-1">
              <span className="material-symbols-outlined text-[13px] text-primary">
                pie_chart
              </span>
              Thống kê việc con: <strong className="text-on-surface">{doneSubs}/{totalSubs}</strong>
            </span>
            <span className="text-primary font-label-numeric font-bold">
              Đạt {calcPct}% / 100% ({sharePct}%/việc)
            </span>
          </div>
          {/* Thanh chia đoạn phần trăm theo từng công việc con */}
          <div className="flex gap-1 h-1.5 w-full">
            {subtasks.map((s) => (
              <div
                key={s.id}
                className={`flex-1 rounded-full transition-all duration-300 ${
                  s.completed ? 'bg-primary shadow-[0_0_6px_rgba(78,222,163,0.5)]' : 'bg-surface-container-highest'
                }`}
              ></div>
            ))}
          </div>
        </div>

        {/* Danh sách công việc con */}
        <div className="space-y-1.5">
          {subtasks.map((sub) => (
            <button
              key={sub.id}
              onClick={(e) => {
                e.stopPropagation();
                if (onToggleSubtask) onToggleSubtask(task.id, sub.id);
              }}
              type="button"
              className={`w-full flex items-center justify-between gap-2 p-2 rounded-lg text-left transition-all ${
                sub.completed
                  ? 'bg-primary/10 border border-primary/30 text-on-surface'
                  : 'bg-surface-container-lowest/60 hover:bg-surface-container-high text-on-surface-variant'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`material-symbols-outlined text-[17px] shrink-0 ${
                    sub.completed ? 'text-primary' : 'text-outline'
                  }`}
                  style={sub.completed ? { fontVariationSettings: "'FILL' 1" } : {}}
                >
                  {sub.completed ? 'check_circle' : 'radio_button_unchecked'}
                </span>
                <span
                  className={`font-body-sm text-body-sm truncate ${
                    sub.completed ? 'text-on-surface font-medium' : 'text-on-surface-variant'
                  }`}
                >
                  {sub.title}
                </span>
              </div>
              <span
                className={`px-2 py-0.5 rounded font-label-numeric text-label-sm shrink-0 ${
                  sub.completed
                    ? 'bg-primary text-on-primary font-bold'
                    : 'bg-surface-container text-outline'
                }`}
              >
                {sub.completed ? `+${sharePct}%` : `${sharePct}%`}
              </span>
            </button>
          ))}
        </div>

        {/* Ô thêm nhanh công việc con */}
        <div className="flex items-center gap-1.5 pt-0.5">
          <input
            className="flex-1 bg-surface-container-lowest text-on-surface placeholder:text-outline font-body-sm text-body-sm px-2.5 py-1.5 rounded-lg outline-none border border-outline-variant/30 focus:border-primary/50"
            onChange={(e) =>
              setNewSubtaskInputs((prev) => ({ ...prev, [task.id]: e.target.value }))
            }
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAddSubtaskSubmit(e, task.id);
            }}
            placeholder="Thêm công việc con (tự chia %)..."
            type="text"
            value={newSubtaskInputs[task.id] || ''}
          />
          <button
            className="px-2.5 py-1.5 rounded-lg bg-surface-container-high hover:bg-primary hover:text-on-primary text-primary font-label-sm text-label-sm font-semibold transition-colors shrink-0"
            onClick={(e) => handleAddSubtaskSubmit(e, task.id)}
            type="button"
          >
            + Thêm
          </button>
        </div>
      </div>
    );
  };

  useEffect(() => {
    setViewYear(selectedDateObj.year);
    setViewMonth(selectedDateObj.month);
  }, [selectedDateObj.year, selectedDateObj.month]);

  const handlePickDate = (dateItem) => {
    const nextDate = {
      year: dateItem.year,
      month: dateItem.month,
      day: dateItem.day
    };
    setViewYear(nextDate.year);
    setViewMonth(nextDate.month);
    if (onSelectDate) {
      onSelectDate(nextDate);
    }
  };

  const handleShiftWeek = (deltaWeeks) => {
    const d = new Date(
      selectedDateObj.year,
      selectedDateObj.month - 1,
      selectedDateObj.day + deltaWeeks * 7
    );
    handlePickDate({
      year: d.getFullYear(),
      month: d.getMonth() + 1,
      day: d.getDate()
    });
  };

  const handleShiftMonth = (deltaMonths) => {
    const d = new Date(viewYear, viewMonth - 1 + deltaMonths, 1);
    const nextY = d.getFullYear();
    const nextM = d.getMonth() + 1;
    setViewYear(nextY);
    setViewMonth(nextM);
  };

  const weekDays = getWeekDaysForDate(selectedDateObj, tasks);
  const monthCells = getMonthCalendarCells(viewYear, viewMonth, tasks);
  const selectedMeta = getDateTaskMeta(
    selectedDateObj.year,
    selectedDateObj.month,
    selectedDateObj.day,
    tasks
  );

  const totalCount = tasks.length;
  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const displayCompleted = completedCount;
  const displayTotal = totalCount;
  const completionPct = displayTotal > 0 ? Math.round((displayCompleted / displayTotal) * 100) : 0;
  const circumference = 188.4;
  const dashOffset = circumference - (circumference * completionPct) / 100;

  const p1Count = tasks.filter((t) => t.priority === 'p1' && t.status !== 'completed').length;
  const todayCount = tasks.filter((t) => t.isToday).length;

  // Real focus hours & consecutive completion streak (0 when no completed tasks)
  const completedTasks = tasks.filter((t) => t.status === 'completed');
  const focusHours = completedTasks.length > 0
    ? Number(
        completedTasks.reduce((sum, t) => {
          const hrs = Number(t.durationHours || t.estimatedHours || 0);
          return sum + (hrs > 0 ? hrs : 1.5);
        }, 0).toFixed(1)
      )
    : 0;

  const streakDays = (() => {
    if (completedTasks.length === 0) return 0;
    const completedDateKeys = new Set();
    completedTasks.forEach((t) => {
      const raw = t.completedAt || t.completed_at || t.dueDate || t.due_date || t.date;
      if (!raw) return;
      const d = new Date(raw);
      if (!Number.isNaN(d.getTime())) {
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        completedDateKeys.add(key);
      }
    });
    if (completedDateKeys.size === 0) return 1;
    let streak = 0;
    const cursor = new Date();
    cursor.setHours(0, 0, 0, 0);
    const todayKey = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
    if (!completedDateKeys.has(todayKey)) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (true) {
      const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
      if (completedDateKeys.has(key)) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  })();

  const getTaskSortTimestamp = (task) => {
    const parts = parseTaskDateParts(task);
    const y = parts ? parts.year : 9999;
    const m = parts ? parts.month : 12;
    const d = parts ? parts.day : 31;
    let hh = 23;
    let mm = 59;
    const timeSource = String(task.timeLabel || task.due_date || '');
    const timeMatch = timeSource.match(/(\d{1,2}):(\d{2})/);
    if (timeMatch) {
      hh = Number(timeMatch[1]);
      mm = Number(timeMatch[2]);
    }
    return new Date(y, m - 1, d, hh, mm).getTime();
  };

  const formatTaskDateTimeLabel = (task, withYear = false) => {
    const parts = parseTaskDateParts(task);
    const datePrefix = parts
      ? withYear
        ? `${String(parts.day).padStart(2, '0')}/${String(parts.month).padStart(2, '0')}/${parts.year}`
        : `${String(parts.day).padStart(2, '0')}/${String(parts.month).padStart(2, '0')}`
      : '';
    const timeStr = task.timeLabel && task.timeLabel !== 'Trong ngày' ? task.timeLabel : '';
    if (datePrefix && timeStr) return `${datePrefix} · ${timeStr}`;
    if (datePrefix) return datePrefix;
    return task.timeLabel || task.completedTime || 'Hôm nay';
  };

  const handleOpenTaskDate = (task) => {
    const parts = parseTaskDateParts(task);
    const targetDate = parts || selectedDateObj || {
      year: new Date().getFullYear(),
      month: new Date().getMonth() + 1,
      day: new Date().getDate()
    };
    const targetFilter = task.status === 'completed' ? 'completed' : 'all';
    handlePickDate(targetDate);
    if (onOpenSchedule) {
      onOpenSchedule(targetDate, targetFilter);
    }
  };

  const filteredTasks = tasks
    .filter((t) => {
      if (activeFilter === 'p1') return t.priority === 'p1';
      if (activeFilter === 'today') return t.isToday;
      if (activeFilter === 'project') return t.tag === '#Dự_án' || t.tag === '#Công_việc';
      return true;
    })
    .sort((a, b) => {
      const aDone = a.status === 'completed' ? 1 : 0;
      const bDone = b.status === 'completed' ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;
      return getTaskSortTimestamp(a) - getTaskSortTimestamp(b);
    });

  const now = new Date();
  const isDefaultTodaySelected =
    selectedDateObj.year === now.getFullYear() &&
    selectedDateObj.month === (now.getMonth() + 1) &&
    selectedDateObj.day === now.getDate();

  // Compute real weekly productivity metrics from actual tasks
  const weekDayStats = weekDays.map((dayItem) => {
    const count = dayItem.tasksCount || 0;
    const done = dayItem.completed || 0;
    const isSelected = isSameDate(selectedDateObj, dayItem);
    return { ...dayItem, count, done, isSelected };
  });
  const maxDayCount = Math.max(1, ...weekDayStats.map((d) => d.count));
  const totalWeekTasks = weekDayStats.reduce((sum, d) => sum + d.count, 0);
  const totalWeekDone = weekDayStats.reduce((sum, d) => sum + d.done, 0);
  const weeklyHours = totalWeekDone > 0 ? Number((totalWeekDone * 1.5).toFixed(1)) : 0;

  // Real category distribution (0% across all when no tasks)
  const totalForDist = tasks.length;
  const projectTaskCount = tasks.filter((t) => {
    const tag = String(t.tag || '').toLowerCase();
    return tag.includes('dự_án') || tag.includes('công_việc') || tag.includes('sựnghiệp') || tag.includes('tàichính');
  }).length;
  const skillTaskCount = tasks.filter((t) => {
    const tag = String(t.tag || '').toLowerCase();
    return tag.includes('học') || tag.includes('kỹ_năng') || tag.includes('sách');
  }).length;
  const personalTaskCount = Math.max(0, totalForDist - projectTaskCount - skillTaskCount);

  const projectPct = totalForDist > 0 ? Math.round((projectTaskCount / totalForDist) * 100) : 0;
  const skillPct = totalForDist > 0 ? Math.round((skillTaskCount / totalForDist) * 100) : 0;
  const personalPct = totalForDist > 0 ? Math.max(0, 100 - projectPct - skillPct) : 0;
  const distTotalPct = totalForDist > 0 ? 100 : 0;

  return (
    <div className="bg-surface font-body-md text-on-surface antialiased flex flex-col min-h-screen selection:bg-primary/20 selection:text-primary">
      {/* Top Fixed Header */}
      <header className="fixed top-0 inset-x-0 z-50 bg-surface/85 backdrop-blur-xl pt-safe shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
        <div className="h-16 px-margin-mobile flex items-center justify-between gap-space-sm">
          <div className="flex items-center gap-space-sm min-w-0">
            <button
              aria-label="Mở menu"
              className="md:hidden w-10 h-10 -ml-2 rounded-xl flex items-center justify-center text-on-surface hover:text-primary active:scale-95 transition-all bg-transparent border-0 outline-none p-0"
              onClick={onOpenSidebar}
              type="button"
            >
              <span className="material-symbols-outlined text-[24px]">menu</span>
            </button>
            <div className="flex flex-col min-w-0">
              <h1 className="font-headline-sm text-headline-sm text-on-surface truncate font-bold">
                Công Việc
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-space-xs flex-shrink-0">
            <Link
              to="/notifications"
              aria-label="Thông báo"
              title="Trung tâm thông báo"
              className="w-11 h-11 flex items-center justify-center text-on-surface-variant hover:text-on-surface active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined text-[22px]">notifications</span>
            </Link>
            <Link
              to="/profile"
              className="w-8 h-8 rounded-full bg-primary flex items-center justify-center ml-space-xs hover:opacity-90 active:scale-95 transition-all cursor-pointer"
              title="Xem hồ sơ cá nhân"
              aria-label="Hồ sơ cá nhân"
            >
              <span className="material-symbols-outlined text-on-primary text-[18px]">person</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative w-full finance-main-content pb-36 bg-surface px-margin-mobile">
        <div className="flex flex-col w-full pb-12">
          {/* 1. TỔNG QUAN CÔNG VIỆC (Daily Overview & Focus Status) */}
          <section className="w-full mb-space-md">
            <div className="relative overflow-hidden rounded-xl bg-surface-container-low p-space-md shadow-lg">
              <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-primary/10 blur-3xl pointer-events-none"></div>
              {/* Top Row: Date & Greeting */}
              <div className="flex items-center justify-between mb-space-sm relative z-10">
                <div>
                  <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                    {isDefaultTodaySelected ? 'Hôm nay' : `Năm ${selectedDateObj.year}`}
                  </span>
                  <h2 className="font-headline-md text-headline-md text-on-surface">
                    {formatFullViDate(selectedDateObj).replace(`, ${selectedDateObj.year}`, '')}
                  </h2>
                </div>
                <div className="flex items-center gap-1.5 px-space-xs py-1 rounded-full bg-surface-container text-tertiary">
                  <span className="w-2 h-2 rounded-full bg-primary animate-ping"></span>
                  <span className="font-label-sm text-label-sm font-medium">Nhịp tập trung</span>
                </div>
              </div>

              {/* Center & Progress: Donut Gauge & Metrics */}
              <div className="flex items-center justify-between gap-space-md py-space-xs relative z-10">
                {/* Circular Gauge */}
                <div className="relative w-24 h-24 flex-shrink-0 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 72 72">
                    <circle
                      className="text-surface-container-highest"
                      cx="36"
                      cy="36"
                      fill="transparent"
                      r="30"
                      stroke="currentColor"
                      strokeWidth="6"
                    ></circle>
                    <circle
                      className="text-primary transition-all duration-700 ease-out"
                      cx="36"
                      cy="36"
                      fill="transparent"
                      r="30"
                      stroke="currentColor"
                      strokeDasharray={circumference}
                      strokeDashoffset={dashOffset}
                      strokeLinecap="round"
                      strokeWidth="6.5"
                    ></circle>
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="font-display-lg-mobile text-headline-lg-mobile font-bold text-on-surface leading-none">
                      {completionPct}%
                    </span>
                    <span className="font-label-sm text-label-sm text-on-surface-variant mt-0.5">
                      {displayCompleted}/{displayTotal} việc
                    </span>
                  </div>
                </div>

                {/* 3 Micro Metrics */}
                <div className="grid grid-cols-1 gap-2 flex-1 min-w-0">
                  <div className="flex items-center justify-between p-2 rounded-lg bg-surface-container/70">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px] text-error">
                        priority_high
                      </span>
                      <span className="font-body-sm text-body-sm text-on-surface-variant">
                        Khẩn cấp P1
                      </span>
                    </div>
                    <span className="font-label-numeric text-label-numeric font-bold text-error">
                      {String(p1Count || 0).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-surface-container/70">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px] text-secondary">
                        timelapse
                      </span>
                      <span className="font-body-sm text-body-sm text-on-surface-variant">
                        Tập trung
                      </span>
                    </div>
                    <span className="font-label-numeric text-label-numeric font-bold text-on-surface">
                      {focusHours}h
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-surface-container/70">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px] text-tertiary">
                        local_fire_department
                      </span>
                      <span className="font-body-sm text-body-sm text-on-surface-variant">
                        Chuỗi liên tục
                      </span>
                    </div>
                    <span className="font-label-numeric text-label-numeric font-bold text-tertiary">
                      {streakDays} ngày
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 3. LỊCH CÔNG VIỆC (Interactive Week & Month/Year Schedule) */}
          <section className="w-full mb-space-md">
            <div className="rounded-xl bg-surface-container-low p-space-md">
              {/* Calendar Header & View Switcher */}
              <div className="flex items-center justify-between mb-space-sm">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-secondary text-[20px]">
                    calendar_today
                  </span>
                  <button
                    className="flex items-center gap-1 text-left group"
                    onClick={() => {
                      if (calendarMode === 'week') {
                        setCalendarMode('month');
                        setShowMonthYearPicker(true);
                      } else {
                        setShowMonthYearPicker((prev) => !prev);
                      }
                    }}
                    title="Chọn Tháng & Năm"
                    type="button"
                  >
                    <h3 className="font-headline-sm text-headline-sm text-on-surface group-hover:text-primary transition-colors">
                      {calendarMode === 'week'
                        ? 'Lịch tuần'
                        : `Tháng ${viewMonth}, ${viewYear}`}
                    </h3>
                    <span className="material-symbols-outlined text-[16px] text-on-surface-variant group-hover:text-primary transition-colors">
                      expand_more
                    </span>
                  </button>
                </div>

                <div className="flex items-center p-0.5 rounded-lg bg-surface-container">
                  <button
                    className={`px-2.5 py-1 rounded font-label-sm text-label-sm transition-all ${
                      calendarMode === 'week'
                        ? 'bg-primary text-on-primary font-semibold shadow-sm'
                        : 'text-on-surface-variant hover:text-on-surface font-medium'
                    }`}
                    onClick={() => {
                      setCalendarMode('week');
                      setShowMonthYearPicker(false);
                    }}
                    type="button"
                  >
                    Tuần này
                  </button>
                  <button
                    className={`px-2.5 py-1 rounded font-label-sm text-label-sm transition-all ${
                      calendarMode === 'month'
                        ? 'bg-primary text-on-primary font-semibold shadow-sm'
                        : 'text-on-surface-variant hover:text-on-surface font-medium'
                    }`}
                    onClick={() => setCalendarMode('month')}
                    type="button"
                  >
                    Tháng {selectedDateObj.month}/{String(selectedDateObj.year).slice(-2)}
                  </button>
                </div>
              </div>

              {/* Quick Month & Year Selector Drawer */}
              {showMonthYearPicker && (
                <div className="mb-space-sm p-space-sm rounded-xl bg-surface-container border border-outline-variant/40 space-y-2.5">
                  {/* Year Selector Row */}
                  <div className="flex items-center justify-between">
                    <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                      Chọn năm
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        className="w-7 h-7 rounded-lg bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-primary"
                        onClick={() => setViewYear((y) => y - 1)}
                        type="button"
                      >
                        <span className="material-symbols-outlined text-[16px]">chevron_left</span>
                      </button>
                      <span className="font-label-numeric text-body-md font-bold text-primary px-2">
                        {viewYear}
                      </span>
                      <button
                        className="w-7 h-7 rounded-lg bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-primary"
                        onClick={() => setViewYear((y) => y + 1)}
                        type="button"
                      >
                        <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                      </button>
                    </div>
                  </div>

                  {/* Quick Year Chips */}
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {AVAILABLE_YEARS.map((yr) => (
                      <button
                        key={yr}
                        onClick={() => setViewYear(yr)}
                        type="button"
                        className={`px-2.5 py-1 rounded-lg font-label-numeric text-label-sm shrink-0 transition-all ${
                          viewYear === yr
                            ? 'bg-primary text-on-primary font-bold shadow-sm'
                            : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                        }`}
                      >
                        {yr}
                      </button>
                    ))}
                  </div>

                  {/* 12 Months Grid */}
                  <div>
                    <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider block mb-1.5">
                      Chọn tháng
                    </span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                        <button
                          key={m}
                          onClick={() => {
                            setViewMonth(m);
                            setCalendarMode('month');
                            setShowMonthYearPicker(false);
                          }}
                          type="button"
                          className={`py-1.5 px-2 rounded-lg font-body-sm text-body-sm transition-all ${
                            viewMonth === m
                              ? 'bg-primary text-on-primary font-semibold shadow-sm'
                              : 'bg-surface-container-low text-on-surface hover:bg-surface-container-high'
                          }`}
                        >
                          Tháng {m}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {calendarMode === 'week' ? (
                /* WEEK VIEW: 7-day interactive strip + week navigation */
                <div>
                  <div className="flex items-center justify-between mb-2 px-0.5">
                    <span className="font-label-sm text-label-sm text-on-surface-variant">
                      Tháng {selectedDateObj.month}, Năm {selectedDateObj.year}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        aria-label="Tuần trước"
                        className="w-6 h-6 rounded bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-primary active:scale-95"
                        onClick={() => handleShiftWeek(-1)}
                        type="button"
                      >
                        <span className="material-symbols-outlined text-[15px]">chevron_left</span>
                      </button>
                      <button
                        className="px-2 py-0.5 rounded bg-surface-container text-primary font-label-sm text-label-sm hover:bg-surface-container-high"
                        onClick={() =>
                          handlePickDate({ year: 2026, month: 10, day: 24 })
                        }
                        type="button"
                      >
                        Hôm nay
                      </button>
                      <button
                        aria-label="Tuần sau"
                        className="w-6 h-6 rounded bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-primary active:scale-95"
                        onClick={() => handleShiftWeek(1)}
                        type="button"
                      >
                        <span className="material-symbols-outlined text-[15px]">chevron_right</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-7 gap-1.5 text-center">
                    {weekDays.map((item) => {
                      const isSelected = isSameDate(selectedDateObj, item);
                      return (
                        <div
                          key={`${item.year}-${item.month}-${item.day}`}
                          onClick={() => handlePickDate(item)}
                          className={
                            isSelected
                              ? 'flex flex-col items-center py-2 px-1 rounded-lg bg-primary text-on-primary shadow-md cursor-pointer transform scale-[1.03] transition-all'
                              : `flex flex-col items-center py-2 px-1 rounded-lg bg-surface-container/60 hover:bg-surface-container transition-colors cursor-pointer ${
                                  item.opacity || ''
                                }`
                          }
                        >
                          <span
                            className={`font-label-sm text-label-sm mb-1 ${
                              isSelected ? 'text-on-primary/80 font-bold' : 'text-on-surface-variant'
                            }`}
                          >
                            {item.dayLabel}
                          </span>
                          <span
                            className={`font-label-numeric text-label-numeric mb-1 ${
                              isSelected ? 'font-bold text-on-primary' : 'text-on-surface font-medium'
                            }`}
                          >
                            {item.dateStr}
                          </span>
                          <div className="flex gap-0.5">
                            {item.dots.map((dotClass, idx) => (
                              <span
                                key={idx}
                                className={`w-1 h-1 rounded-full ${
                                  isSelected ? 'bg-on-primary' : dotClass
                                }`}
                              ></span>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* MONTH & YEAR VIEW: Full interactive monthly calendar */
                <div>
                  {/* Month & Year Navigation Bar */}
                  <div className="flex items-center justify-between mb-2 px-1 py-1.5 rounded-lg bg-surface-container/70">
                    <div className="flex items-center gap-1">
                      <button
                        aria-label="Năm trước"
                        className="w-7 h-7 rounded-lg bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-primary active:scale-95"
                        onClick={() => setViewYear((y) => y - 1)}
                        title="Năm trước"
                        type="button"
                      >
                        <span className="material-symbols-outlined text-[15px]">
                          keyboard_double_arrow_left
                        </span>
                      </button>
                      <button
                        aria-label="Tháng trước"
                        className="w-7 h-7 rounded-lg bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-primary active:scale-95"
                        onClick={() => handleShiftMonth(-1)}
                        title="Tháng trước"
                        type="button"
                      >
                        <span className="material-symbols-outlined text-[16px]">chevron_left</span>
                      </button>
                    </div>

                    <button
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-surface-container-high transition-colors"
                      onClick={() => setShowMonthYearPicker((prev) => !prev)}
                      type="button"
                    >
                      <span className="font-headline-sm text-body-md text-primary font-bold">
                        Tháng {viewMonth}, Năm {viewYear}
                      </span>
                      <span className="material-symbols-outlined text-[16px] text-primary">
                        {showMonthYearPicker ? 'expand_less' : 'expand_more'}
                      </span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        aria-label="Tháng sau"
                        className="w-7 h-7 rounded-lg bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-primary active:scale-95"
                        onClick={() => handleShiftMonth(1)}
                        title="Tháng sau"
                        type="button"
                      >
                        <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                      </button>
                      <button
                        aria-label="Năm sau"
                        className="w-7 h-7 rounded-lg bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-primary active:scale-95"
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

                  {/* Weekday Header (T2 - CN) */}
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

                  {/* Month Days Grid */}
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
                              ? 'flex flex-col items-center justify-center py-1.5 px-1 rounded-lg bg-primary text-on-primary shadow-md transform scale-[1.03] transition-all'
                              : cell.inCurrentMonth
                              ? 'flex flex-col items-center justify-center py-1.5 px-1 rounded-lg bg-surface-container/60 hover:bg-surface-container text-on-surface transition-colors'
                              : 'flex flex-col items-center justify-center py-1.5 px-1 rounded-lg bg-surface-container/25 text-outline opacity-50 hover:opacity-80 transition-opacity'
                          }
                        >
                          <span
                            className={`font-label-numeric text-body-sm ${
                              isSelected ? 'font-bold text-on-primary' : 'font-medium'
                            }`}
                          >
                            {cell.day}
                          </span>
                          <div className="flex gap-0.5 mt-0.5 h-1 items-center">
                            {cell.dots.slice(0, 3).map((dotClass, dIdx) => (
                              <span
                                key={dIdx}
                                className={`w-1 h-1 rounded-full ${
                                  isSelected ? 'bg-on-primary' : dotClass
                                }`}
                              ></span>
                            ))}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Bottom Summary Row */}
              <div className="flex items-center justify-between mt-3 pt-2 text-on-surface-variant font-label-sm text-label-sm">
                <span className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
                  {isDefaultTodaySelected
                    ? `Hôm nay có ${displayTotal} tác vụ cần xử lý`
                    : `${formatFullViDate(selectedDateObj)}: ${selectedMeta.tasksCount} tác vụ`}
                </span>
                <button
                  className="text-primary font-medium flex items-center gap-0.5 hover:underline shrink-0"
                  onClick={() => onOpenSchedule(selectedDateObj)}
                  type="button"
                >
                  Chi tiết ngày{' '}
                  <span className="material-symbols-outlined text-[14px]">chevron_right</span>
                </button>
              </div>
            </div>
          </section>

          {/* 4. TIẾN ĐỘ VÀ THỐNG KÊ (Real Productivity Analytics) */}
          <section className="w-full mb-space-md">
            <div className="rounded-xl bg-surface-container-low p-space-md">
              <div className="flex items-center justify-between mb-space-sm">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[20px]">
                    bar_chart
                  </span>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface">
                    Hiệu suất tuần
                  </h3>
                </div>
                <span className="font-label-numeric text-label-numeric text-primary font-semibold">
                  {weeklyHours} giờ
                </span>
              </div>

              {/* Mini Bar Chart (7 Days T2-CN — Real Data) */}
              <div className="flex items-end justify-between gap-2 h-20 pt-2 px-1 mb-space-sm">
                {weekDayStats.map((day) => {
                  const barHeightPct = day.count > 0 ? Math.max(15, Math.round((day.count / maxDayCount) * 100)) : 4;
                  const hasActivity = day.count > 0;
                  return (
                    <div
                      key={`${day.year}-${day.month}-${day.day}`}
                      className="flex-1 flex flex-col items-center h-full justify-end group"
                    >
                      <div
                        className={`w-full max-w-[20px] rounded-t transition-all ${
                          hasActivity && day.isSelected
                            ? 'bg-primary shadow-[0_0_10px_rgba(78,222,163,0.4)]'
                            : hasActivity
                            ? 'bg-primary/60'
                            : 'bg-surface-container-high/60'
                        }`}
                        style={{ height: `${barHeightPct}%` }}
                        title={`${day.dayLabel}: ${day.done}/${day.count} việc`}
                      ></div>
                      <span
                        className={`font-label-sm text-label-sm mt-1.5 ${
                          day.isSelected ? 'text-primary font-bold' : 'text-on-surface-variant'
                        }`}
                      >
                        {day.dayLabel}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Segmented Distribution Bar (Real Data) */}
              <div className="mt-2">
                <div className="flex justify-between items-center text-label-sm font-label-sm text-on-surface-variant mb-1">
                  <span>Phân bổ thời gian</span>
                  <span className="text-on-surface font-medium">{distTotalPct}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-surface-container flex overflow-hidden">
                  {projectPct > 0 && (
                    <div className="bg-primary h-full transition-all" style={{ width: `${projectPct}%` }} title={`Dự án: ${projectPct}%`}></div>
                  )}
                  {skillPct > 0 && (
                    <div className="bg-secondary h-full transition-all" style={{ width: `${skillPct}%` }} title={`Kỹ năng: ${skillPct}%`}></div>
                  )}
                  {personalPct > 0 && (
                    <div
                      className="bg-tertiary-container h-full transition-all"
                      style={{ width: `${personalPct}%` }}
                      title={`Cá nhân: ${personalPct}%`}
                    ></div>
                  )}
                </div>
                <div className="flex items-center justify-between mt-2 text-label-sm font-label-sm">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-primary"></span>
                    <span className="text-on-surface">Dự án {projectPct}%</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-secondary"></span>
                    <span className="text-on-surface">Kỹ năng {skillPct}%</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-tertiary-container"></span>
                    <span className="text-on-surface">Cá nhân {personalPct}%</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 5. DANH SÁCH CÔNG VIỆC (Prioritized Task Stream) */}
          <section className="w-full mb-space-lg">
            {/* Filter Pills */}
            <div className="flex flex-col gap-2 mb-space-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 p-0.5 rounded-lg bg-surface-container-low">
                  <button
                    className={`px-2.5 py-1 rounded font-label-sm text-label-sm flex items-center gap-1 transition-all ${
                      viewMode === 'list'
                        ? 'bg-primary text-on-primary font-semibold shadow-sm'
                        : 'text-on-surface-variant hover:text-on-surface font-medium'
                    }`}
                    onClick={() => setViewMode('list')}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      format_list_bulleted
                    </span>
                    <span>Danh sách</span>
                  </button>
                  <button
                    className={`px-2.5 py-1 rounded font-label-sm text-label-sm flex items-center gap-1 transition-all ${
                      viewMode === 'kanban'
                        ? 'bg-primary text-on-primary font-semibold shadow-sm'
                        : 'text-on-surface-variant hover:text-on-surface font-medium'
                    }`}
                    onClick={() => setViewMode('kanban')}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[16px]">view_kanban</span>
                    <span>Kanban</span>
                  </button>
                </div>
                <span className="font-label-sm text-label-sm text-on-surface-variant">
                  {displayTotal} việc cần làm
                </span>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-space-xs">
                <button
                  className={`flex-shrink-0 px-3 py-1.5 rounded-full font-headline-sm text-body-sm transition-all ${
                    activeFilter === 'all'
                      ? 'bg-primary text-on-primary font-semibold shadow-sm'
                      : 'bg-surface-container text-on-surface hover:bg-surface-container-high font-medium'
                  }`}
                  onClick={() => setActiveFilter('all')}
                  type="button"
                >
                  Tất cả ({displayTotal})
                </button>
                <button
                  className={`flex-shrink-0 px-3 py-1.5 rounded-full font-headline-sm text-body-sm flex items-center gap-1 transition-all ${
                    activeFilter === 'p1'
                      ? 'bg-error-container text-on-error-container font-semibold shadow-sm'
                      : 'bg-surface-container text-error hover:bg-surface-container-high font-medium'
                  }`}
                  onClick={() => setActiveFilter('p1')}
                  type="button"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-error"></span>
                  Khẩn cấp P1 ({p1Count})
                </button>
                <button
                  className={`flex-shrink-0 px-3 py-1.5 rounded-full font-headline-sm text-body-sm transition-all ${
                    activeFilter === 'today'
                      ? 'bg-primary text-on-primary font-semibold shadow-sm'
                      : 'bg-surface-container text-on-surface hover:bg-surface-container-high font-medium'
                  }`}
                  onClick={() => setActiveFilter('today')}
                  type="button"
                >
                  Hôm nay ({todayCount})
                </button>
                <button
                  className={`flex-shrink-0 px-3 py-1.5 rounded-full font-headline-sm text-body-sm transition-all ${
                    activeFilter === 'project'
                      ? 'bg-primary text-on-primary font-semibold shadow-sm'
                      : 'bg-surface-container text-on-surface hover:bg-surface-container-high font-medium'
                  }`}
                  onClick={() => setActiveFilter('project')}
                  type="button"
                >
                  Dự án
                </button>
              </div>
            </div>

            {/* Tasks Stack */}
            {viewMode === 'list' ? (
              <div className="space-y-space-xs">
                {filteredTasks.length > 0 ? (
                  filteredTasks.map((task) => {
                  const isCompleted = task.status === 'completed';
                  const isInProgress = task.status === 'in_progress';
                  const isExpanded = !!expandedTaskIds[task.id];
                  const subtasks = task.subtasks || [];
                  const doneSubCount = subtasks.filter((s) => s.completed).length;
                  const currentProgress =
                    subtasks.length > 0
                      ? Math.round((doneSubCount / subtasks.length) * 100)
                      : task.progress || 0;

                  if (isCompleted) {
                    return (
                      <div
                        key={task.id}
                        onClick={() => handleOpenTaskDate(task)}
                        className="flex items-center gap-space-sm p-space-sm rounded-xl bg-surface-container-lowest/80 border border-outline-variant/30 hover:bg-surface-container transition-all select-none cursor-pointer"
                        title="Nhấn để xem ngày thực hiện công việc này"
                      >
                        <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-on-primary flex-shrink-0 opacity-75">
                          <span className="material-symbols-outlined text-[16px]">done</span>
                        </div>
                        <div className="flex-1 min-w-0 opacity-70">
                          <div className="flex items-center justify-between gap-1 mb-0.5">
                            <span className="font-label-sm text-label-sm text-on-surface-variant bg-surface-container-high px-2 py-0.5 rounded">
                              {task.tag || '#Công_việc'}
                            </span>
                            <span className="font-label-numeric text-label-numeric text-primary font-medium flex items-center gap-1">
                              <span className="material-symbols-outlined text-[12px]">lock</span>
                              {formatTaskDateTimeLabel(task, true)}
                            </span>
                          </div>
                          <h4 className="font-headline-sm text-headline-sm text-on-surface line-through truncate">
                            {task.title}
                          </h4>
                        </div>
                        {onDeleteTask && (
                          <button
                            aria-label="Xóa công việc"
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:text-error hover:bg-error/10 active:scale-90 transition-all shrink-0 cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteTask(task.id);
                            }}
                            title="Xóa công việc"
                            type="button"
                          >
                            <span className="material-symbols-outlined text-[19px]">delete</span>
                          </button>
                        )}
                      </div>
                    );
                  }

                  if (task.priority === 'p1' && !isInProgress) {
                    return (
                      <div
                        key={task.id}
                        onClick={() => handleOpenTaskDate(task)}
                        className="flex items-start gap-space-sm p-space-sm rounded-xl bg-surface-container-low hover:bg-surface-container transition-all relative overflow-hidden group cursor-pointer"
                        title="Nhấn để xem ngày thực hiện công việc này"
                      >
                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-error"></div>
                        <button
                          className="w-6 h-6 rounded-full border-0 bg-surface-container-highest flex items-center justify-center text-transparent hover:text-primary transition-all flex-shrink-0 mt-0.5"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleTask(task.id);
                          }}
                          title="Đánh dấu hoàn thành"
                          type="button"
                        >
                          <span className="material-symbols-outlined text-[16px]">check</span>
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <span className="px-1.5 py-0.5 rounded bg-error-container text-on-error-container font-label-sm text-label-sm font-semibold flex items-center gap-1">
                              <span className="material-symbols-outlined text-[12px]">warning</span>
                              P1 • Khẩn cấp
                            </span>
                            <div className="flex items-center gap-1">
                              <span className="font-label-numeric text-label-numeric font-medium text-error">
                                {formatTaskDateTimeLabel(task)}
                              </span>
                              {onDeleteTask && (
                                <button
                                  aria-label="Xóa công việc"
                                  className="w-7 h-7 rounded-lg flex items-center justify-center text-on-surface-variant hover:text-error hover:bg-error/10 active:scale-90 transition-all shrink-0 cursor-pointer"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteTask(task.id);
                                  }}
                                  title="Xóa công việc"
                                  type="button"
                                >
                                  <span className="material-symbols-outlined text-[18px]">delete</span>
                                </button>
                              )}
                            </div>
                          </div>
                          <h4 className="font-headline-sm text-headline-sm text-on-surface truncate mb-1">
                            {task.title}
                          </h4>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-label-sm text-label-sm text-secondary bg-surface-container px-2 py-0.5 rounded">
                                {task.tag || '#Công_việc'}
                              </span>
                              <span className="font-body-sm text-body-sm text-on-surface-variant truncate">
                                {task.subtitle || 'Công việc ưu tiên'}
                              </span>
                            </div>
                            <button
                              className="px-2 py-0.5 rounded bg-primary/15 text-primary hover:bg-primary hover:text-on-primary font-label-sm text-label-sm font-semibold shrink-0 transition-colors"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (onChangeTaskStatus) onChangeTaskStatus(task.id, 'in_progress');
                              }}
                              type="button"
                            >
                              Làm ngay
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={task.id}
                      onClick={() => handleOpenTaskDate(task)}
                      className="flex flex-col p-space-sm rounded-xl bg-surface-container-low hover:bg-surface-container transition-all relative overflow-hidden cursor-pointer"
                      title="Nhấn để xem ngày thực hiện công việc này"
                    >
                      <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary"></div>
                      <div className="flex items-start gap-space-sm">
                        <button
                          className="w-6 h-6 rounded-full bg-surface-container-highest flex items-center justify-center text-transparent hover:text-primary transition-all flex-shrink-0 mt-0.5"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleTask(task.id);
                          }}
                          title="Hoàn thành công việc"
                          type="button"
                        >
                          <span className="material-symbols-outlined text-[16px]">check</span>
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <div className="flex items-center gap-1.5">
                              <span className="px-1.5 py-0.5 rounded bg-surface-container-high text-primary font-label-sm text-label-sm font-semibold flex items-center gap-1">
                                <span className="material-symbols-outlined text-[12px]">
                                  {task.badgeIcon || 'timelapse'}
                                </span>
                                {isInProgress ? 'Đang thực hiện' : task.badgeText || 'Công việc'}
                              </span>
                              <span className="font-label-sm text-label-sm text-tertiary bg-surface-container px-2 py-0.5 rounded">
                                {task.tag || '#Dự_án'}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="font-label-numeric text-label-numeric text-on-surface-variant font-medium">
                                {formatTaskDateTimeLabel(task)}
                              </span>
                              {onDeleteTask && (
                                <button
                                  aria-label="Xóa công việc"
                                  className="w-7 h-7 rounded-lg flex items-center justify-center text-on-surface-variant hover:text-error hover:bg-error/10 active:scale-90 transition-all shrink-0 cursor-pointer"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteTask(task.id);
                                  }}
                                  title="Xóa công việc"
                                  type="button"
                                >
                                  <span className="material-symbols-outlined text-[18px]">delete</span>
                                </button>
                              )}
                            </div>
                          </div>
                          <h4 className="font-headline-sm text-headline-sm text-on-surface truncate">
                            {task.title}
                          </h4>
                          {task.subtitle && (
                            <p className="text-label-sm font-label-sm text-on-surface-variant mt-1 truncate">
                              {task.subtitle}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="flex flex-col items-center justify-center p-8 rounded-2xl bg-surface-container-low text-center gap-2">
                  <div className="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant">
                    <span className="material-symbols-outlined text-[24px]">task_alt</span>
                  </div>
                  <span className="font-body-md text-on-surface font-medium">Chưa có công việc nào</span>
                  <span className="font-body-sm text-on-surface-variant text-xs">Tạo công việc mới để bắt đầu sắp xếp và theo dõi tiến độ</span>
                  <button
                    onClick={onOpenNewTask}
                    className="mt-2 px-4 py-1.5 rounded-full bg-primary text-on-primary font-label-sm text-xs font-semibold hover:brightness-110 transition-all"
                    type="button"
                  >
                    + Thêm công việc
                  </button>
                </div>
              )}
            </div>
            ) : (
              /* Kanban View: Cần thực hiện | Đang thực hiện | Đã hoàn thành */
              <div className="grid grid-cols-1 gap-space-sm">
                {/* 1. Cần thực hiện */}
                <div className="rounded-xl bg-surface-container-low p-space-sm">
                  <div className="flex items-center justify-between mb-space-xs px-1">
                    <span className="font-headline-sm text-body-md text-on-surface flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-outline"></span>
                      Cần thực hiện (
                      {
                        filteredTasks.filter(
                          (t) => t.status === 'pending' || t.status === 'todo'
                        ).length
                      }
                      )
                    </span>
                    {filteredTasks.some(
                      (t) => t.status === 'pending' || t.status === 'todo'
                    ) && (
                      <span className="font-label-sm text-label-sm text-on-surface-variant">
                        Chờ xử lý
                      </span>
                    )}
                  </div>
                  <div className="space-y-space-xs">
                    {filteredTasks
                      .filter((t) => t.status === 'pending' || t.status === 'todo')
                      .map((t) => (
                        <div
                          key={t.id}
                          className="p-space-sm rounded-lg bg-surface-container hover:bg-surface-container-high transition-all relative overflow-hidden"
                        >
                          {t.priority === 'p1' && (
                            <div className="absolute left-0 top-0 bottom-0 w-1 bg-error"></div>
                          )}
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-label-sm text-label-sm text-secondary bg-surface-container-low px-2 py-0.5 rounded">
                              {t.tag || '#Dự_án'}
                            </span>
                            <span
                              className={`font-label-numeric text-label-sm ${
                                t.priority === 'p1'
                                  ? 'text-error font-bold'
                                  : 'text-on-surface-variant'
                              }`}
                            >
                              {t.timeLabel || 'Hôm nay'}
                            </span>
                          </div>
                          <h4 className="font-headline-sm text-body-md text-on-surface mb-1.5">
                            {t.title}
                          </h4>
                          <div className="flex items-center justify-between pt-1 border-t border-outline-variant/20">
                            <span className="font-body-sm text-body-sm text-on-surface-variant truncate max-w-[60%]">
                              {t.subtitle || 'Sẵn sàng thực hiện'}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                className="px-2 py-1 rounded bg-primary/15 text-primary hover:bg-primary hover:text-on-primary font-label-sm text-label-sm font-semibold flex items-center gap-0.5 transition-colors"
                                onClick={() => {
                                  if (onChangeTaskStatus) {
                                    onChangeTaskStatus(t.id, 'in_progress');
                                  } else {
                                    onToggleTask(t.id);
                                  }
                                }}
                                type="button"
                              >
                                <span className="material-symbols-outlined text-[13px]">
                                  play_arrow
                                </span>
                                Bắt đầu
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>

                {/* 2. Đang thực hiện */}
                <div className="rounded-xl bg-surface-container-low p-space-sm border border-primary/20">
                  <div className="flex items-center justify-between mb-space-xs px-1">
                    <span className="font-headline-sm text-body-md text-primary flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
                      Đang thực hiện (
                      {filteredTasks.filter((t) => t.status === 'in_progress').length})
                    </span>
                  </div>
                  <div className="space-y-space-xs">
                    {filteredTasks
                      .filter((t) => t.status === 'in_progress')
                      .map((t) => {
                        return (
                          <div
                            key={t.id}
                            className="p-space-sm rounded-lg bg-surface-container hover:bg-surface-container-high transition-all relative overflow-hidden"
                          >
                            <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary"></div>
                            <div className="flex items-center justify-between mb-1 pl-1">
                              <span className="font-label-sm text-label-sm text-primary bg-surface-container-low px-2 py-0.5 rounded">
                                {t.tag || '#Dự_án'}
                              </span>
                              <div className="flex items-center gap-1">
                                <span className="font-label-numeric text-label-sm text-on-surface">
                                  {t.timeLabel || 'Đang chạy'}
                                </span>
                              </div>
                            </div>
                            <h4 className="font-headline-sm text-body-md text-on-surface mb-1.5 pl-1">
                              {t.title}
                            </h4>

                            <div
                              className="flex items-center justify-between pt-2 mt-1 pl-1 border-t border-outline-variant/20"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="flex items-center gap-1.5">
                                <button
                                  className="px-2 py-0.5 rounded bg-surface-container-lowest text-on-surface-variant hover:text-on-surface font-label-sm text-label-sm transition-colors"
                                  onClick={() =>
                                    onChangeTaskStatus && onChangeTaskStatus(t.id, 'pending')
                                  }
                                  type="button"
                                >
                                  Tạm dừng
                                </button>
                              </div>
                              <button
                                className="px-2.5 py-1 rounded bg-primary text-on-primary font-label-sm text-label-sm font-semibold flex items-center gap-1 active:scale-95 transition-transform"
                                onClick={() =>
                                  onChangeTaskStatus
                                    ? onChangeTaskStatus(t.id, 'completed')
                                    : onToggleTask(t.id)
                                }
                                type="button"
                              >
                                <span className="material-symbols-outlined text-[13px]">check</span>
                                Hoàn thành
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>

                {/* 3. Đã hoàn thành (Đã khóa - Không thể chỉnh sửa) */}
                <div className="rounded-xl bg-surface-container-low p-space-sm">
                  <div className="flex items-center justify-between mb-space-xs px-1">
                    <span className="font-headline-sm text-body-md text-on-surface-variant flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-secondary"></span>
                      Đã hoàn thành (
                      {filteredTasks.filter((t) => t.status === 'completed').length})
                    </span>
                    {filteredTasks.some((t) => t.status === 'completed') && (
                      <span className="font-label-sm text-label-sm text-outline flex items-center gap-1">
                        <span className="material-symbols-outlined text-[13px]">lock</span>
                        Đã khóa chỉnh sửa
                      </span>
                    )}
                  </div>
                  <div className="space-y-space-xs">
                    {filteredTasks
                      .filter((t) => t.status === 'completed')
                      .map((t) => (
                        <div
                          key={t.id}
                          className="p-space-sm rounded-lg bg-surface-container-lowest/60 opacity-60 flex items-center justify-between gap-2 cursor-default select-none"
                          title="Công việc đã hoàn thành (Không thể chỉnh sửa)"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="material-symbols-outlined text-[16px] text-primary shrink-0">
                              check_circle
                            </span>
                            <h4 className="font-headline-sm text-body-md text-on-surface line-through truncate">
                              {t.title}
                            </h4>
                          </div>
                          <span className="font-label-numeric text-label-sm text-primary shrink-0 flex items-center gap-0.5">
                            <span className="material-symbols-outlined text-[12px]">lock</span>
                            {formatTaskDateTimeLabel(t, true)}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* 6. FLOATING ACTION BUTTON (CÔNG THÁI HỌC VỪA TẦM VỚI NGÓN TAY CÁI) */}
          <div
            className="fixed right-4 z-[60]"
            style={{
              bottom: 'calc(5.25rem + max(env(safe-area-inset-bottom, 0px), var(--safe-area-bottom, 0px)))'
            }}
          >
            <button
              aria-label="Thêm việc mới"
              className="flex items-center gap-2 px-4 py-3 rounded-full bg-primary text-on-primary font-headline-sm text-body-md font-bold shadow-[0_10px_25px_rgba(78,222,163,0.4)] active:scale-95 transition-transform"
              onClick={() => onOpenNewTask(selectedDateObj)}
              type="button"
            >
              <span className="material-symbols-outlined text-[24px]">add</span>
              <span>Thêm việc</span>
            </button>
          </div>
        </div>
      </main>

      {/* Fixed Bottom Navigation */}
      <MobileBottomNav />
    </div>
  );
}
