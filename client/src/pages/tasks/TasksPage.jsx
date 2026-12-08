import React, { useState, useEffect } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { api } from '../../services/api';
import TasksOverview from './TasksOverview';
import NewTaskView from './NewTaskView';
import DailyScheduleView from './DailyScheduleView';

function formatCompletedDateTime(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${hh}:${mm} · ${dd}/${mo}/${yyyy}`;
}

function calculateProgressFromSubtasks(subtasks = []) {
  if (!subtasks || subtasks.length === 0) return 0;
  const doneCount = subtasks.filter((s) => s.completed).length;
  return Math.round((doneCount / subtasks.length) * 100);
}

const dedupeById = (items) => {
  if (!Array.isArray(items)) return [];
  const seen = new Set();
  return items.filter((item) => {
    if (!item || item.id == null) return false;
    const key = String(item.id);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const isSampleTask = (t) => {
  if (!t || !t.id) return true;
  const idStr = String(t.id);
  return (
    idStr.startsWith('ov_') ||
    idStr.startsWith('sch_') ||
    idStr.startsWith('mock_') ||
    idStr.startsWith('sample_') ||
    Boolean(t.isMock) ||
    Boolean(t.isSample)
  );
};

export default function TasksPage() {
  const outletCtx = useOutletContext();
  const [searchParams, setSearchParams] = useSearchParams();

  const normalizeView = (v) => {
    if (v === 'new' || v === 'new_task' || v === 'add' || v === 'new-task') return 'new-task';
    if (v === 'schedule') return 'schedule';
    return 'overview';
  };

  // View state: 'overview' | 'schedule' | 'new-task'
  const initialView = normalizeView(searchParams.get('view'));
  const [currentView, setCurrentView] = useState(initialView);
  const [previousView, setPreviousView] = useState('overview');

  const now = new Date();
  const [selectedDateObj, setSelectedDateObj] = useState({
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate()
  });

  const [overviewTasks, setOverviewTasks] = useState(() => {
    try {
      const stored = localStorage.getItem('lifehub_user_tasks');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          return dedupeById(parsed.filter((t) => !isSampleTask(t)));
        }
      }
    } catch {}
    return [];
  });

  const [scheduleTasks, setScheduleTasks] = useState(() => {
    try {
      const stored = localStorage.getItem('lifehub_user_schedules');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          return dedupeById(parsed.filter((s) => !isSampleTask(s)));
        }
      }
    } catch {}
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('lifehub_user_tasks', JSON.stringify(dedupeById(overviewTasks)));
    } catch {}
  }, [overviewTasks]);

  useEffect(() => {
    try {
      localStorage.setItem('lifehub_user_schedules', JSON.stringify(dedupeById(scheduleTasks)));
    } catch {}
  }, [scheduleTasks]);

  useEffect(() => {
    const viewParam = normalizeView(searchParams.get('view'));
    setCurrentView(viewParam);
  }, [searchParams]);

  const [scheduleInitialFilter, setScheduleInitialFilter] = useState('all');

  const switchView = (viewName, dateCandidate, initialFilter = 'all') => {
    if (dateCandidate && typeof dateCandidate === 'object' && dateCandidate.day) {
      setSelectedDateObj(dateCandidate);
    }
    if (viewName === 'schedule') {
      setScheduleInitialFilter(initialFilter || 'all');
    }
    if (viewName === 'new-task') {
      setPreviousView(currentView);
    }
    setCurrentView(viewName);
    if (viewName === 'overview') {
      setSearchParams({});
    } else {
      setSearchParams({ view: viewName });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Load any user-created tasks from backend to merge if needed
  useEffect(() => {
    const loadBackendTasks = async () => {
      try {
        const res = await api.get('/tasks');
        if (res.success && Array.isArray(res.data) && res.data.length > 0) {
          const customTasks = res.data.filter(t => !isSampleTask(t)).map((t) => ({
            id: t.id,
            title: t.title,
            subtitle: t.description || 'Tác vụ cá nhân',
            tag: `#${(t.category || 'Công_việc').replace(/\s+/g, '_')}`,
            badgeIcon: 'task_alt',
            badgeText: t.category || 'Công việc',
            priority: t.priority === 'urgent' ? 'p1' : t.priority === 'high' ? 'p2' : 'p3',
            due_date: t.due_date || null,
            date: t.due_date && String(t.due_date).length >= 10 ? String(t.due_date).slice(0, 10) : null,
            dateObj:
              t.due_date && /^\d{4}-\d{2}-\d{2}/.test(String(t.due_date))
                ? {
                    year: Number(String(t.due_date).slice(0, 4)),
                    month: Number(String(t.due_date).slice(5, 7)),
                    day: Number(String(t.due_date).slice(8, 10))
                  }
                : null,
            timeLabel: t.due_date ? (t.due_date.includes('T') ? t.due_date.substring(11, 16) : t.due_date) : 'Trong ngày',
            completedAt: t.completed_at || null,
            completedTime: t.completed_at
              ? formatCompletedDateTime(t.completed_at)
              : t.status === 'completed'
              ? formatCompletedDateTime(t.updated_at || new Date())
              : '',
            progress: t.status === 'completed' ? 100 : 0,
            status:
              t.status === 'completed'
                ? 'completed'
                : t.status === 'in_progress'
                ? 'in_progress'
                : 'pending',
            isToday: (() => {
              if (!t.due_date || !/^\d{4}-\d{2}-\d{2}/.test(String(t.due_date))) return false;
              const n = new Date();
              const todayStr = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
              return String(t.due_date).slice(0, 10) === todayStr;
            })(),
            subtasks: t.subtasks || []
          }));

          setOverviewTasks((prev) => {
            const backendIds = new Set(customTasks.map((item) => item.id));
            const backendTitles = new Set(
              customTasks.map((item) => String(item.title || '').trim().toLowerCase())
            );
            // Remove stale local duplicates that already exist in PostgreSQL (same id OR same title with temp local id)
            const localOnly = prev.filter((item) => {
              if (backendIds.has(item.id)) return false;
              const normTitle = String(item.title || '').trim().toLowerCase();
              const isTempLocalId = /^tsk_\d{13}$/.test(String(item.id || ''));
              if (isTempLocalId && backendTitles.has(normTitle)) return false;
              return true;
            });
            // Merge metadata (like timeLabel / tag / goalTitle) from local copy into matching backend task if present
            const localByTitle = new Map();
            prev.forEach((item) => {
              const key = String(item.title || '').trim().toLowerCase();
              if (key && !localByTitle.has(key)) localByTitle.set(key, item);
            });
            const mergedBackend = customTasks.map((bt) => {
              const match = prev.find((p) => p.id === bt.id) || localByTitle.get(String(bt.title || '').trim().toLowerCase());
              if (!match) return bt;
              return {
                ...bt,
                tag: match.tag || bt.tag,
                timeLabel: match.timeLabel && match.timeLabel.includes('-') ? match.timeLabel : bt.timeLabel,
                goalId: match.goalId || bt.goalId,
                goalTitle: match.goalTitle || bt.goalTitle
              };
            });
            return [...mergedBackend, ...localOnly];
          });
        }
      } catch (err) {
        // Fallback to local state seamlessly
      }
    };
    loadBackendTasks();
  }, []);

  // Completed tasks are locked and cannot be edited or reopened
  const handleToggleOverviewTask = async (taskId) => {
    const targetTask = overviewTasks.find((t) => t.id === taskId);
    if (!targetTask || targetTask.status === 'completed') {
      return;
    }

    const completedNow = new Date();
    const completedStr = formatCompletedDateTime(completedNow);
    setOverviewTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId || t.status === 'completed') return t;
        return {
          ...t,
          status: 'completed',
          done: true,
          progress: 100,
          completedAt: completedNow.toISOString(),
          completedTime: completedStr,
          subtasks: (t.subtasks || []).map((s) => ({ ...s, completed: true }))
        };
      })
    );
    setScheduleTasks((prev) =>
      prev.map((s) => {
        const match =
          s.taskId === taskId ||
          s.id === taskId ||
          (targetTask.title && s.title === targetTask.title);
        if (!match) return s;
        return { ...s, status: 'completed', completedTime: completedStr };
      })
    );

    if (String(taskId).startsWith('tsk_')) {
      try {
        await api.patch(`/tasks/${taskId}/toggle`, {});
      } catch {
        // Ignore network errors for smooth UX
      }
    }
  };

  const handleChangeTaskStatus = async (taskId, nextStatus) => {
    const targetTask = overviewTasks.find((t) => t.id === taskId);
    if (!targetTask || targetTask.status === 'completed') {
      return;
    }

    const completedNow = new Date();
    const completedStr = formatCompletedDateTime(completedNow);
    setOverviewTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId || t.status === 'completed') return t;
        return {
          ...t,
          status: nextStatus,
          subtasks: [],
          progress: nextStatus === 'completed' ? 100 : 0,
          completedAt: nextStatus === 'completed' ? completedNow.toISOString() : t.completedAt,
          completedTime: nextStatus === 'completed' ? completedStr : t.completedTime
        };
      })
    );
    if (nextStatus === 'completed') {
      setScheduleTasks((prev) =>
        prev.map((s) => {
          const match =
            s.taskId === taskId ||
            s.id === taskId ||
            (targetTask.title && s.title === targetTask.title);
          if (!match) return s;
          return { ...s, status: 'completed', completedTime: completedStr };
        })
      );
    }

    if (String(taskId).startsWith('tsk_')) {
      try {
        const apiStatus = nextStatus === 'pending' ? 'todo' : nextStatus;
        await api.patch(`/tasks/${taskId}`, { status: apiStatus });
      } catch {
        // Ignore network errors for smooth UX
      }
    }
  };

  const handleToggleSubtask = (taskId, subtaskId) => {
    setOverviewTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId || t.status === 'completed') return t;
        const nextSubtasks = (t.subtasks || []).map((s) =>
          s.id === subtaskId ? { ...s, completed: !s.completed } : s
        );
        const nextProgress = calculateProgressFromSubtasks(nextSubtasks);
        return {
          ...t,
          subtasks: nextSubtasks,
          progress: nextProgress
        };
      })
    );
  };

  const handleAddSubtask = (taskId, subtaskTitle) => {
    if (!subtaskTitle || !subtaskTitle.trim()) return;
    setOverviewTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId || t.status === 'completed') return t;
        const nextSubtasks = [
          ...(t.subtasks || []),
          {
            id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            title: subtaskTitle.trim(),
            completed: false
          }
        ];
        const nextProgress = calculateProgressFromSubtasks(nextSubtasks);
        return {
          ...t,
          subtasks: nextSubtasks,
          progress: nextProgress
        };
      })
    );
  };

  const handleToggleScheduleTask = (taskId) => {
    const completedNow = new Date();
    const completedStr = formatCompletedDateTime(completedNow);
    const targetSch = scheduleTasks.find((s) => s.id === taskId || s.taskId === taskId);
    setScheduleTasks((prev) =>
      prev.map((t) => {
        if ((t.id !== taskId && t.taskId !== taskId) || t.status === 'completed') return t;
        return { ...t, status: 'completed', completedTime: completedStr };
      })
    );
    setOverviewTasks((prev) =>
      prev.map((t) => {
        const match =
          t.id === taskId ||
          (targetSch?.taskId && t.id === targetSch.taskId) ||
          (targetSch?.title && t.title === targetSch.title);
        if (!match || t.status === 'completed') return t;
        return {
          ...t,
          status: 'completed',
          done: true,
          progress: 100,
          completedAt: completedNow.toISOString(),
          completedTime: completedStr
        };
      })
    );
    const backendId = targetSch?.taskId || taskId;
    if (String(backendId).startsWith('tsk_')) {
      api.patch(`/tasks/${backendId}/toggle`, {}).catch(() => {});
    }
  };

  const handleCreateTask = async (taskPayload) => {
    const newId = `tsk_${Date.now()}`;
    const targetDateObj = taskPayload.dateObj || selectedDateObj || {
      year: new Date().getFullYear(),
      month: new Date().getMonth() + 1,
      day: new Date().getDate()
    };
    const dateKey = `${targetDateObj.year}-${String(targetDateObj.month).padStart(2, '0')}-${String(targetDateObj.day).padStart(2, '0')}`;
    const nowLocal = new Date();
    const isTaskToday =
      targetDateObj.year === nowLocal.getFullYear() &&
      targetDateObj.month === nowLocal.getMonth() + 1 &&
      targetDateObj.day === nowLocal.getDate();

    const newOvItem = {
      id: newId,
      goalId: taskPayload.goalId || null,
      goalTitle: taskPayload.goalTitle || null,
      title: taskPayload.title,
      subtitle: taskPayload.goalTitle ? `🎯 Mục tiêu: ${taskPayload.goalTitle}` : `Khung giờ tập trung (${taskPayload.durationMinutes} phút)`,
      tag: taskPayload.tag || '#Công_việc',
      badgeIcon: taskPayload.priority === 'p1' ? 'warning' : 'bolt',
      badgeText: taskPayload.priority === 'p1' ? 'P1 • Khẩn cấp' : (taskPayload.goalTitle || 'Phiên tập trung'),
      priority: taskPayload.priority,
      date: dateKey,
      due_date: `${dateKey}T${taskPayload.startTime || '09:00'}:00`,
      dateObj: targetDateObj,
      timeLabel: `${taskPayload.startTime} - ${taskPayload.endTime}`,
      progress: 0,
      status: 'in_progress',
      isToday: isTaskToday,
      subtasks: []
    };

    const newSchItem = {
      id: `sch_${Date.now()}`,
      goalId: taskPayload.goalId || null,
      goalTitle: taskPayload.goalTitle || null,
      date: dateKey,
      due_date: `${dateKey}T${taskPayload.startTime || '09:00'}:00`,
      dateObj: targetDateObj,
      startTime: taskPayload.startTime,
      endTime: taskPayload.endTime,
      title: taskPayload.title,
      description: taskPayload.goalTitle ? `Công việc thuộc mục tiêu: ${taskPayload.goalTitle}` : `Phiên làm việc tập trung ${taskPayload.durationMinutes} phút.`,
      durationLabel: `${taskPayload.durationMinutes} phút`,
      tag: taskPayload.tag || '#Công_việc',
      priority: taskPayload.priority,
      status: 'pending'
    };

    let savedTaskId = newId;
    try {
      const apiRes = await api.post('/tasks', {
        title: taskPayload.title,
        description: `Khung giờ: ${taskPayload.startTime} - ${taskPayload.endTime}`,
        due_date: `${dateKey}T${taskPayload.startTime || '09:00'}:00`,
        priority:
          taskPayload.priority === 'p1'
            ? 'urgent'
            : taskPayload.priority === 'p2'
            ? 'high'
            : 'medium',
        category: (taskPayload.tag || 'Công việc').replace(/^#/, '').replace(/_/g, ' '),
        status: 'in_progress'
      });
      if (apiRes?.data?.id) {
        savedTaskId = apiRes.data.id;
      }
    } catch {
      // Offline / local state fallback
    }

    const finalOvItem = { ...newOvItem, id: savedTaskId };
    const finalSchItem = { ...newSchItem, taskId: savedTaskId };

    setSelectedDateObj(targetDateObj);
    setOverviewTasks((prev) => [finalOvItem, ...prev.filter((t) => t.id !== savedTaskId)]);
    setScheduleTasks((prev) => [...prev, finalSchItem]);

    switchView(previousView || 'overview');
  };

  const handleDeleteOverviewTask = async (taskId) => {
    const targetTask = overviewTasks.find((t) => t.id === taskId);
    setOverviewTasks((prev) => prev.filter((t) => t.id !== taskId));
    setScheduleTasks((prev) =>
      prev.filter(
        (s) =>
          s.taskId !== taskId &&
          s.id !== taskId &&
          !(targetTask?.title && s.title === targetTask.title)
      )
    );
    try {
      await api.delete(`/tasks/${taskId}`);
    } catch {
      // Local-only task or offline fallback
    }
  };

  // Unified schedule list: combine scheduleTasks with any overviewTasks not yet represented
  const unifiedScheduleTasks = (() => {
    const representedIds = new Set();
    const representedKeys = new Set();
    const syncedSchedule = scheduleTasks.map((s) => {
      const ov = overviewTasks.find(
        (o) => o.id === s.taskId || o.id === s.id || (o.title === s.title && o.date === s.date)
      );
      if (ov) {
        representedIds.add(ov.id);
        representedKeys.add(`${String(ov.title || '').trim().toLowerCase()}|${ov.date || ''}`);
        return {
          ...s,
          taskId: ov.id,
          date: ov.date || s.date,
          dateObj: ov.dateObj || s.dateObj,
          due_date: ov.due_date || s.due_date,
          status: ov.status === 'completed' ? 'completed' : s.status,
          completedTime: ov.completedTime || s.completedTime || ''
        };
      }
      representedKeys.add(`${String(s.title || '').trim().toLowerCase()}|${s.date || ''}`);
      return s;
    });

    const extraFromOverview = overviewTasks
      .filter((ov) => {
        if (representedIds.has(ov.id)) return false;
        const k = `${String(ov.title || '').trim().toLowerCase()}|${ov.date || ''}`;
        return !representedKeys.has(k);
      })
      .map((ov) => {
        const rangeMatch = String(ov.timeLabel || '').match(/(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/);
        const singleMatch = String(ov.timeLabel || '').match(/(\d{1,2}:\d{2})/);
        const startT = rangeMatch ? rangeMatch[1] : singleMatch ? singleMatch[1] : '09:00';
        const endT = rangeMatch ? rangeMatch[2] : '';
        return {
          id: ov.id,
          taskId: ov.id,
          goalId: ov.goalId || null,
          goalTitle: ov.goalTitle || null,
          date: ov.date || null,
          due_date: ov.due_date || null,
          dateObj: ov.dateObj || null,
          startTime: startT,
          endTime: endT || startT,
          title: ov.title,
          description: ov.subtitle || 'Tác vụ cá nhân',
          durationLabel: '60 phút',
          tag: ov.tag || '#Công_việc',
          priority: ov.priority || 'p3',
          status: ov.status === 'completed' ? 'completed' : 'pending',
          completedTime: ov.completedTime || ''
        };
      });

    return [...syncedSchedule, ...extraFromOverview];
  })();

  return (
    <div className="velox-tasks w-full min-h-screen bg-surface text-on-surface">
      {currentView === 'new-task' ? (
        <NewTaskView
          onClose={() => switchView(previousView || 'overview')}
          onSaveTask={handleCreateTask}
          onSelectDate={setSelectedDateObj}
          selectedDateObj={selectedDateObj}
        />
      ) : currentView === 'schedule' ? (
        <DailyScheduleView
          initialFilter={scheduleInitialFilter}
          onBack={() => switchView('overview')}
          onOpenNewTask={(dateVal) => switchView('new-task', dateVal)}
          onSelectDate={setSelectedDateObj}
          onToggleScheduleTask={handleToggleScheduleTask}
          scheduleTasks={unifiedScheduleTasks}
          selectedDateObj={selectedDateObj}
        />
      ) : (
        <TasksOverview
          onAddSubtask={handleAddSubtask}
          onChangeTaskStatus={handleChangeTaskStatus}
          onDeleteTask={handleDeleteOverviewTask}
          onOpenNewTask={(dateVal) => switchView('new-task', dateVal)}
          onOpenSchedule={(dateVal, filterMode) => switchView('schedule', dateVal, filterMode)}
          onOpenSidebar={outletCtx?.openSidebar}
          onSelectDate={setSelectedDateObj}
          onToggleSubtask={handleToggleSubtask}
          onToggleTask={handleToggleOverviewTask}
          selectedDateObj={selectedDateObj}
          tasks={overviewTasks}
        />
      )}
    </div>
  );
}
