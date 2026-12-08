// Helper functions for Vietnamese Calendar (Day, Month, Year)

export const WEEKDAY_SHORT = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
export const WEEKDAY_FULL = [
  'Thứ Hai',
  'Thứ Ba',
  'Thứ Tư',
  'Thứ Năm',
  'Thứ Sáu',
  'Thứ Bảy',
  'Chủ Nhật'
];

/**
 * Convert JS Date.getDay() (0=Sun..6=Sat) to Monday-based index (0=Mon..6=Sun)
 */
export function getMondayBasedDayIndex(year, month, day) {
  const jsDay = new Date(year, month - 1, day).getDay();
  return jsDay === 0 ? 6 : jsDay - 1;
}

export function getDaysInMonth(year, month) {
  return new Date(year, month, 0).getDate();
}

export function formatFullViDate({ year, month, day }) {
  const idx = getMondayBasedDayIndex(year, month, day);
  const dayName = WEEKDAY_FULL[idx];
  return `${dayName}, ${String(day).padStart(2, '0')} Tháng ${month}, ${year}`;
}

export function formatShortViDate({ year, month, day }) {
  const idx = getMondayBasedDayIndex(year, month, day);
  const dayName = WEEKDAY_FULL[idx];
  return `${dayName}, ${String(day).padStart(2, '0')} Th${month} ${year}`;
}

export function isSameDate(a, b) {
  if (!a || !b) return false;
  return a.year === b.year && a.month === b.month && a.day === b.day;
}

/**
 * Compute real task metadata for a specific date from the user's actual tasks.
 * Returns empty (0 tasks, no dots) when no tasks match — never fabricates mock dots.
 */
export function parseTaskDateParts(task) {
  if (!task) return null;
  if (task.dateObj && task.dateObj.year && task.dateObj.month && task.dateObj.day) {
    return {
      year: Number(task.dateObj.year),
      month: Number(task.dateObj.month),
      day: Number(task.dateObj.day)
    };
  }
  const raw = task.due_date || task.date || task.start_time || task.createdAt || task.created_at;
  if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}/.test(raw)) {
    return {
      year: Number(raw.slice(0, 4)),
      month: Number(raw.slice(5, 7)),
      day: Number(raw.slice(8, 10))
    };
  }
  if (task.isToday) {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
  }
  return null;
}

export function isTaskOnDate(task, targetDateObj) {
  if (!task || !targetDateObj) return false;
  const parts = parseTaskDateParts(task);
  if (!parts) return false;
  return (
    parts.year === Number(targetDateObj.year) &&
    parts.month === Number(targetDateObj.month) &&
    parts.day === Number(targetDateObj.day)
  );
}

export function getDateTaskMeta(year, month, day, tasks = []) {
  if (!Array.isArray(tasks) || tasks.length === 0) {
    return { tasksCount: 0, completed: 0, dots: [] };
  }

  const dayTasks = tasks.filter((t) => {
    const parts = parseTaskDateParts(t);
    return parts && parts.year === year && parts.month === month && parts.day === day;
  });

  const tasksCount = dayTasks.length;
  if (tasksCount === 0) {
    return { tasksCount: 0, completed: 0, dots: [] };
  }

  const completed = dayTasks.filter((t) => t.status === 'completed' || t.done).length;
  const hasP1 = dayTasks.some((t) => (t.priority === 'p1' || t.priority === 'urgent') && t.status !== 'completed');
  const hasActive = dayTasks.some((t) => t.status !== 'completed');

  const dots = [];
  if (completed > 0) dots.push('bg-primary');
  if (hasActive) dots.push('bg-tertiary');
  if (hasP1) dots.push('bg-error');

  return { tasksCount, completed, dots };
}

/**
 * Get the 7 days (Monday -> Sunday) of the week containing { year, month, day }
 */
export function getWeekDaysForDate({ year, month, day }, tasks = []) {
  const baseDate = new Date(year, month - 1, day);
  const mondayOffset = getMondayBasedDayIndex(year, month, day);
  const monday = new Date(baseDate);
  monday.setDate(baseDate.getDate() - mondayOffset);

  const result = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const dayNum = d.getDate();
    const meta = getDateTaskMeta(y, m, dayNum, tasks);

    result.push({
      dayLabel: WEEKDAY_SHORT[i],
      dayFull: WEEKDAY_FULL[i],
      year: y,
      month: m,
      day: dayNum,
      dateStr: String(dayNum).padStart(2, '0'),
      fullDate: formatFullViDate({ year: y, month: m, day: dayNum }),
      dots: meta.dots,
      tasksCount: meta.tasksCount,
      completed: meta.completed,
      opacity: i >= 5 ? (i === 5 ? 'opacity-80' : 'opacity-60') : ''
    });
  }
  return result;
}

/**
 * Generate calendar grid cells for a given (year, month)
 * Monday-first (T2..CN)
 */
export function getMonthCalendarCells(year, month, tasks = []) {
  const firstDayOffset = getMondayBasedDayIndex(year, month, 1);
  const daysInCurrMonth = getDaysInMonth(year, month);

  const prevMonth = month === 1 ? 12 : month - 1;
  const prevYear = month === 1 ? year - 1 : year;
  const daysInPrevMonth = getDaysInMonth(prevYear, prevMonth);

  const cells = [];

  // Leading days from previous month
  for (let i = firstDayOffset - 1; i >= 0; i--) {
    const d = daysInPrevMonth - i;
    const meta = getDateTaskMeta(prevYear, prevMonth, d, tasks);
    cells.push({
      year: prevYear,
      month: prevMonth,
      day: d,
      inCurrentMonth: false,
      ...meta
    });
  }

  // Current month days
  for (let d = 1; d <= daysInCurrMonth; d++) {
    const meta = getDateTaskMeta(year, month, d, tasks);
    cells.push({
      year,
      month,
      day: d,
      inCurrentMonth: true,
      ...meta
    });
  }

  // Trailing days from next month to fill complete weeks (multiple of 7)
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  const remainder = cells.length % 7;
  if (remainder !== 0) {
    const fillCount = 7 - remainder;
    for (let d = 1; d <= fillCount; d++) {
      const meta = getDateTaskMeta(nextYear, nextMonth, d, tasks);
      cells.push({
        year: nextYear,
        month: nextMonth,
        day: d,
        inCurrentMonth: false,
        ...meta
      });
    }
  }

  return cells;
}

