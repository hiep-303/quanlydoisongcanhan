import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const formatVND = (val) => new Intl.NumberFormat('vi-VN').format(Math.round(val || 0));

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

export default function GoalDetailModal({
  goal: initialGoal,
  onClose,
  onUpdateGoal,
  onOpenTwoPhaseModal,
  onShowToast
}) {
  const navigate = useNavigate();

  // Internal reactive state for the goal being viewed and modified
  const [goal, setGoal] = useState(initialGoal);

  useEffect(() => {
    setGoal(initialGoal);
  }, [initialGoal]);

  // Auto-detect goal type: Finance goal shows Finance view, others show Action Tasks view
  const isFinanceGoal =
    goal.category === 'finance' ||
    ['triệu', 'đ', 'vnd', 'k', 'tỷ'].includes((goal.unit || '').toLowerCase());

  // Load linked tasks from localStorage (strictly matched by goalId & deduplicated)
  const [linkedTasks, setLinkedTasks] = useState(() => {
    try {
      const stored = localStorage.getItem('lifehub_user_tasks');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          const cleanAll = dedupeById(parsed);
          if (cleanAll.length !== parsed.length) {
            localStorage.setItem('lifehub_user_tasks', JSON.stringify(cleanAll));
          }
          return cleanAll.filter((t) => t.goalId === goal.id);
        }
      }
    } catch {
      // ignore
    }
    return dedupeById(goal.tasks || []);
  });

  // Load linked transactions from localStorage (strictly matched by goalId & deduplicated)
  const [linkedTransactions, setLinkedTransactions] = useState(() => {
    try {
      const stored = localStorage.getItem('lifehub_user_transactions');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          const cleanAll = dedupeById(parsed);
          if (cleanAll.length !== parsed.length) {
            localStorage.setItem('lifehub_user_transactions', JSON.stringify(cleanAll));
          }
          return cleanAll.filter((tx) => tx.goalId === goal.id);
        }
      }
    } catch {
      // ignore
    }
    return dedupeById(goal.transactions || []);
  });

  // Form states for adding a new task
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState('p2');
  const [newTaskDueDate, setNewTaskDueDate] = useState(() => {
    const today = new Date().toISOString().split('T')[0];
    return today;
  });

  // Form states for adding a new finance transaction
  const [txType, setTxType] = useState('income'); // 'income' (nạp quỹ / tích lũy) | 'expense' (chi phí)
  const [txAmount, setTxAmount] = useState('');
  const [txNotes, setTxNotes] = useState('');

  // Auto-reconcile goal progress on open (both non-finance tasks AND finance net balance)
  useEffect(() => {
    if (isFinanceGoal) {
      if (linkedTransactions.length === 0) return;
      const contrib = linkedTransactions
        .filter((tx) => tx.type === 'income')
        .reduce((sum, tx) => sum + (parseFloat(tx.amount) || 0), 0);
      const spent = linkedTransactions
        .filter((tx) => tx.type === 'expense')
        .reduce((sum, tx) => sum + (parseFloat(tx.amount) || 0), 0);
      const netVND = Math.max(0, contrib - spent);
      const expectedVal =
        goal.unit === 'triệu' ? Number((netVND / 1000000).toFixed(2)) : netVND;
      const expectedPct =
        goal.targetValue > 0 ? Math.min(100, Math.round((expectedVal / goal.targetValue) * 100)) : 0;

      if (goal.currentValue !== expectedVal || goal.percent !== expectedPct) {
        const reconciled = {
          ...goal,
          currentValue: expectedVal,
          percent: expectedPct,
          progress: expectedPct
        };
        setGoal(reconciled);
        if (onUpdateGoal) onUpdateGoal(reconciled);
      }
      return;
    }

    if (linkedTasks.length === 0) return;
    const completedCount = linkedTasks.filter((t) => t.status === 'completed' || t.done).length;
    const expectedVal =
      goal.unit === '%' || goal.isMilestoneStyle
        ? Math.round((completedCount / linkedTasks.length) * 100)
        : completedCount;
    const expectedPct =
      goal.targetValue > 0 ? Math.min(100, Math.round((expectedVal / goal.targetValue) * 100)) : 0;

    if (goal.currentValue !== expectedVal) {
      const reconciled = {
        ...goal,
        currentValue: expectedVal,
        percent: expectedPct,
        progress: expectedPct
      };
      setGoal(reconciled);
      if (onUpdateGoal) onUpdateGoal(reconciled);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-sync tasks to localStorage and update goal
  const syncTasks = (updatedTasks) => {
    const cleanUpdated = dedupeById(updatedTasks).map((t) => ({
      ...t,
      goalId: goal.id
    }));
    setLinkedTasks(cleanUpdated);
    try {
      const stored = localStorage.getItem('lifehub_user_tasks');
      let allTasks = stored ? JSON.parse(stored) : [];
      if (!Array.isArray(allTasks)) allTasks = [];

      const updatedIds = new Set(cleanUpdated.map((t) => String(t.id)));
      // Remove existing tasks belonging to this goal or matching updated IDs
      const otherTasks = dedupeById(allTasks).filter(
        (t) => t.goalId !== goal.id && !updatedIds.has(String(t.id))
      );
      const newAllTasks = dedupeById([...cleanUpdated, ...otherTasks]);
      localStorage.setItem('lifehub_user_tasks', JSON.stringify(newAllTasks));
    } catch {}

    const completedCount = cleanUpdated.filter((t) => t.status === 'completed' || t.done).length;
    const totalCount = cleanUpdated.length;

    let updatedGoal = {
      ...goal,
      tasks: cleanUpdated
    };

    // For non-finance goals (e.g. work, career, study, health, projects), advance goal progress directly from action tasks
    if (!isFinanceGoal) {
      let nextVal = completedCount;
      if (goal.unit === '%' || goal.isMilestoneStyle) {
        nextVal = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
      } else if (goal.targetValue > 0) {
        nextVal = completedCount;
      }

      const nextPct =
        goal.targetValue > 0
          ? Math.min(100, Math.round((nextVal / goal.targetValue) * 100))
          : totalCount > 0
          ? Math.round((completedCount / totalCount) * 100)
          : 0;

      updatedGoal.currentValue = nextVal;
      updatedGoal.percent = nextPct;

      // Sync two-phase if enabled
      if (updatedGoal.twoPhase && updatedGoal.twoPhase.enabled) {
        const p1Target = updatedGoal.twoPhase.p1?.target || Math.round(updatedGoal.targetValue * 0.5);
        const isPhase2 = updatedGoal.twoPhase.currentPhase === 'phase2';
        if (isPhase2) {
          const p1Act = updatedGoal.twoPhase.p1?.actual || 0;
          const newP2Act = Math.max(0, nextVal - p1Act);
          updatedGoal.twoPhase = {
            ...updatedGoal.twoPhase,
            p2: {
              ...updatedGoal.twoPhase.p2,
              actual: newP2Act
            }
          };
        } else {
          const newP1Act = Math.min(p1Target, nextVal);
          updatedGoal.twoPhase = {
            ...updatedGoal.twoPhase,
            p1: {
              ...updatedGoal.twoPhase.p1,
              actual: newP1Act
            }
          };
        }
      }
    }

    setGoal(updatedGoal);

    if (onUpdateGoal) {
      onUpdateGoal(updatedGoal);
    }
  };

  // Auto-sync transactions to localStorage and recalculate net goal balance & progress
  const syncTransactions = (updatedTxs) => {
    const cleanUpdated = dedupeById(updatedTxs).map((tx) => ({
      ...tx,
      goalId: goal.id
    }));
    setLinkedTransactions(cleanUpdated);
    try {
      const stored = localStorage.getItem('lifehub_user_transactions');
      let allTxs = stored ? JSON.parse(stored) : [];
      if (!Array.isArray(allTxs)) allTxs = [];

      const updatedIds = new Set(cleanUpdated.map((tx) => String(tx.id)));
      const otherTxs = dedupeById(allTxs).filter(
        (tx) => tx.goalId !== goal.id && !updatedIds.has(String(tx.id))
      );
      const newAllTxs = dedupeById([...cleanUpdated, ...otherTxs]);
      localStorage.setItem('lifehub_user_transactions', JSON.stringify(newAllTxs));
    } catch {}

    const nextContributed = cleanUpdated
      .filter((tx) => tx.type === 'income')
      .reduce((sum, tx) => sum + (parseFloat(tx.amount) || 0), 0);
    const nextSpent = cleanUpdated
      .filter((tx) => tx.type === 'expense')
      .reduce((sum, tx) => sum + (parseFloat(tx.amount) || 0), 0);
    const nextNetVND = Math.max(0, nextContributed - nextSpent);
    const nextVal =
      goal.unit === 'triệu' ? Number((nextNetVND / 1000000).toFixed(2)) : nextNetVND;
    const nextPct =
      goal.targetValue > 0
        ? Math.min(100, Math.max(0, Math.round((nextVal / goal.targetValue) * 100)))
        : 0;

    const updatedGoal = {
      ...goal,
      transactions: cleanUpdated,
      currentValue: nextVal,
      percent: nextPct,
      progress: nextPct
    };

    setGoal(updatedGoal);

    if (onUpdateGoal) {
      onUpdateGoal(updatedGoal);
    }
  };

  // Toggle task completion
  const handleToggleTask = (taskId) => {
    const updated = linkedTasks.map((t) => {
      if (t.id !== taskId) return t;
      const isDone = !(t.status === 'completed' || t.done);
      const nowDone = new Date();
      const formattedTime = `${String(nowDone.getHours()).padStart(2, '0')}:${String(nowDone.getMinutes()).padStart(2, '0')} · ${String(nowDone.getDate()).padStart(2, '0')}/${String(nowDone.getMonth() + 1).padStart(2, '0')}/${nowDone.getFullYear()}`;
      return {
        ...t,
        status: isDone ? 'completed' : 'pending',
        done: isDone,
        progress: isDone ? 100 : 0,
        completedAt: isDone ? nowDone.toISOString() : undefined,
        completedTime: isDone ? formattedTime : undefined
      };
    });
    syncTasks(updated);

    const target = updated.find((t) => t.id === taskId);
    if (onShowToast) {
      onShowToast(
        target?.done ? `Đã hoàn thành công việc: "${target.title}"` : `Đã mở lại công việc: "${target?.title}"`
      );
    }
  };

  // Delete task
  const handleDeleteTask = (taskId) => {
    const updated = linkedTasks.filter((t) => t.id !== taskId);
    syncTasks(updated);
    if (onShowToast) onShowToast('Đã xóa công việc khỏi mục tiêu');
  };

  // Add new task
  const handleAddTask = (e) => {
    e?.preventDefault();
    if (!newTaskTitle.trim()) return;

    const newId = `task_goal_${Date.now()}`;
    const newTaskItem = {
      id: newId,
      goalId: goal.id,
      goalTitle: goal.title,
      title: newTaskTitle.trim(),
      subtitle: `Thuộc mục tiêu: ${goal.title}`,
      tag: goal.hashtag || '#MụcTiêu',
      priority: newTaskPriority,
      badgeIcon: newTaskPriority === 'p1' ? 'priority_high' : 'task_alt',
      badgeText: newTaskPriority === 'p1' ? 'P1 • Khẩn cấp' : 'Mục tiêu liên kết',
      timeLabel: newTaskDueDate
        ? newTaskDueDate.split('-').reverse().join('/')
        : 'Hôm nay',
      dueDate: newTaskDueDate,
      status: 'pending',
      done: false,
      progress: 0,
      isToday: true
    };

    const nextList = [newTaskItem, ...linkedTasks];
    syncTasks(nextList);
    setNewTaskTitle('');
    if (onShowToast) {
      onShowToast(`Đã thêm công việc mới cho mục tiêu "${goal.title}"!`);
    }
  };

  // Add new finance transaction
  const handleAddTransaction = (e) => {
    e?.preventDefault();
    const parsedAmount = parseFloat(txAmount.replace(/[^0-9]/g, ''));
    if (!parsedAmount || parsedAmount <= 0) {
      if (onShowToast) onShowToast('Vui lòng nhập số tiền hợp lệ!');
      return;
    }

    const newTxId = `tx_goal_${Date.now()}`;
    const dateStr = new Date().toISOString().split('T')[0];
    const newTxItem = {
      id: newTxId,
      goalId: goal.id,
      goalTitle: goal.title,
      title: txNotes.trim() || (txType === 'income' ? `Tích lũy: ${goal.title}` : `Chi phí: ${goal.title}`),
      description: `Giao dịch liên kết mục tiêu: ${goal.title}`,
      amount: parsedAmount,
      type: txType,
      category: goal.hashtag ? goal.hashtag.replace('#', '') : 'Mục tiêu',
      date: dateStr,
      notes: txNotes.trim()
    };

    const nextList = [newTxItem, ...linkedTransactions];
    syncTransactions(nextList);
    setTxAmount('');
    setTxNotes('');
    if (onShowToast) {
      onShowToast(
        txType === 'income'
          ? `Đã nạp quỹ +${formatVND(parsedAmount)}đ vào mục tiêu "${goal.title}"!`
          : `Đã ghi nhận chi phí -${formatVND(parsedAmount)}đ cho mục tiêu!`
      );
    }
  };

  // Delete transaction
  const handleDeleteTransaction = (txId) => {
    const updated = linkedTransactions.filter((tx) => tx.id !== txId);
    syncTransactions(updated);
    if (onShowToast) onShowToast('Đã xóa giao dịch khỏi mục tiêu');
  };

  // Calculate task statistics
  const completedTasksCount = linkedTasks.filter((t) => t.status === 'completed' || t.done).length;
  const totalTasksCount = linkedTasks.length;
  const taskProgressPct =
    totalTasksCount > 0 ? Math.round((completedTasksCount / totalTasksCount) * 100) : 0;

  // Calculate finance statistics
  const totalContributed = linkedTransactions
    .filter((tx) => tx.type === 'income')
    .reduce((sum, tx) => sum + (parseFloat(tx.amount) || 0), 0);
  const totalSpent = linkedTransactions
    .filter((tx) => tx.type === 'expense')
    .reduce((sum, tx) => sum + (parseFloat(tx.amount) || 0), 0);
  const netAccumulated = Math.max(0, totalContributed - totalSpent);

  // Derive target money if applicable
  let targetMoneyVND = null;
  if (goal.unit === 'triệu') {
    targetMoneyVND = (parseFloat(goal.targetValue) || 0) * 1000000;
  } else if (goal.unit === 'đ' || (goal.unit || '').toLowerCase() === 'vnd') {
    targetMoneyVND = parseFloat(goal.targetValue) || 0;
  } else if (goal.financialTarget) {
    targetMoneyVND = parseFloat(goal.financialTarget) || 0;
  }

  const overallPercent =
    goal.targetValue > 0
      ? Math.min(100, Math.round(((goal.currentValue || 0) / goal.targetValue) * 100))
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/45 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[92vh] sm:max-h-[88vh] bg-surface-container rounded-t-3xl sm:rounded-3xl border border-outline-variant/30 flex flex-col shadow-2xl overflow-hidden animate-slideUp"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="relative p-5 pb-4 border-b border-outline-variant/20 bg-surface-container-high/40">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-primary/20 text-primary flex items-center justify-center shrink-0 shadow-sm">
                <span className="material-symbols-outlined text-[24px]">
                  {goal.icon || 'flag'}
                </span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 rounded-md bg-primary/15 text-primary text-[10px] font-bold">
                    {goal.hashtag || '#MụcTiêu'}
                  </span>
                  {goal.twoPhase?.enabled && (
                    <span className="px-2 py-0.5 rounded-md bg-secondary-container text-on-secondary-container text-[10px] font-semibold flex items-center gap-1">
                      <span className="material-symbols-outlined text-[11px]">view_week</span>
                      Cơ chế 2 Kỳ
                    </span>
                  )}
                </div>
                <h3 className="font-headline-sm text-[16px] text-on-surface font-bold truncate mt-1">
                  {goal.title}
                </h3>
                <span className="text-[11px] text-on-surface-variant flex items-center gap-1 mt-0.5">
                  <span className="material-symbols-outlined text-[13px]">calendar_today</span>
                  {goal.startDate ? `${goal.startDate} → ${goal.deadline}` : goal.deadline}
                </span>
              </div>
            </div>

            <button
              aria-label="Đóng"
              className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest transition-colors cursor-pointer shrink-0"
              onClick={onClose}
              type="button"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>

          {/* Goal Overall Progress Card */}
          <div className="mt-4 p-3 rounded-2xl bg-surface-container-lowest/80 border border-outline-variant/20 flex flex-col gap-2">
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-on-surface-variant flex items-center gap-1 font-medium">
                <span className="material-symbols-outlined text-[15px] text-primary">trending_up</span>
                Tiến độ mục tiêu:
              </span>
              <span className="font-label-numeric font-bold text-primary">
                {goal.currentValue || 0} / {goal.targetValue} {goal.unit} ({overallPercent}%)
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-surface-container-highest overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary/80 to-primary transition-all duration-500"
                style={{ width: `${overallPercent}%` }}
              />
            </div>
            <div className="flex items-center justify-between pt-0.5">
              <span className="text-[11px] text-on-surface-variant">
                Còn lại: {Math.max(0, Number(((goal.targetValue || 0) - (goal.currentValue || 0)).toFixed(1)))}{' '}
                {goal.unit}
              </span>
              {onOpenTwoPhaseModal && (
                <button
                  className="text-primary hover:underline text-[11px] font-semibold flex items-center gap-0.5 cursor-pointer"
                  onClick={() => {
                    onClose();
                    onOpenTwoPhaseModal(goal);
                  }}
                  type="button"
                >
                  <span className="material-symbols-outlined text-[13px]">tune</span>
                  Chỉnh sửa mục tiêu
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Scrollable Content (Auto by Goal Type) */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* CÔNG VIỆC LIÊN KẾT (Mục tiêu phi tài chính) */}
          {!isFinanceGoal && (
            <div className="space-y-4 animate-fadeIn">
              {/* Task Progress Summary */}
              <div className="p-3.5 rounded-2xl bg-surface-container-high/60 border border-outline-variant/20 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[12px] text-on-surface-variant font-medium block">
                      Tiến độ hoàn thành công việc
                    </span>
                    <div className="font-headline-sm text-[14px] text-on-surface font-bold mt-0.5">
                      {completedTasksCount} / {totalTasksCount} việc đã xong ({taskProgressPct}%)
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center font-label-numeric font-bold text-[13px]">
                    {taskProgressPct}%
                  </div>
                </div>

                {/* Visual Progress Bar for Action Tasks */}
                <div className="w-full h-2 rounded-full bg-surface-container-highest overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-primary/80 to-primary transition-all duration-300"
                    style={{ width: `${taskProgressPct}%` }}
                  />
                </div>
              </div>

              {/* Quick Add Task Form */}
              <form
                className="p-3.5 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 space-y-3 shadow-sm"
                onSubmit={handleAddTask}
              >
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-primary">add_task</span>
                  <span className="text-[12px] font-bold text-on-surface">
                    Thêm việc cần làm để đạt mục tiêu này
                  </span>
                </div>

                <div className="space-y-2">
                  <input
                    className="w-full bg-surface-container px-3.5 py-2.5 rounded-xl text-on-surface text-[13px] outline-none focus:ring-1 focus:ring-primary border border-outline-variant/30 placeholder-on-surface-variant/50"
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="VD: Đăng ký học, Nộp hồ sơ, Chạy 5km..."
                    type="text"
                    value={newTaskTitle}
                  />

                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Priority Selector */}
                    <div className="flex items-center gap-1 bg-surface-container p-1 rounded-xl border border-outline-variant/20">
                      {[
                        { key: 'p1', label: 'P1 Khẩn cấp', color: 'text-error' },
                        { key: 'p2', label: 'P2 Quan trọng', color: 'text-amber-400' },
                        { key: 'p3', label: 'P3 Duy trì', color: 'text-primary' }
                      ].map((p) => (
                        <button
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                            newTaskPriority === p.key
                              ? 'bg-surface-container-highest ' + p.color
                              : 'text-on-surface-variant opacity-60'
                          }`}
                          key={p.key}
                          onClick={() => setNewTaskPriority(p.key)}
                          type="button"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>

                    {/* Due Date Input */}
                    <div className="flex items-center gap-1 bg-surface-container px-2 py-1 rounded-xl border border-outline-variant/20 text-[11px] text-on-surface-variant">
                      <span className="material-symbols-outlined text-[14px]">event</span>
                      <input
                        className="bg-transparent text-on-surface text-[11px] outline-none cursor-pointer"
                        onChange={(e) => setNewTaskDueDate(e.target.value)}
                        type="date"
                        value={newTaskDueDate}
                      />
                    </div>

                    <button
                      className="ml-auto px-4 py-2 rounded-xl bg-primary text-on-primary font-headline-sm text-[12px] font-bold hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                      type="submit"
                    >
                      + Thêm việc
                    </button>
                  </div>
                </div>
              </form>

              {/* Task List */}
              <div className="space-y-2">
                <span className="text-[12px] font-semibold text-on-surface-variant block">
                  Danh sách việc hành động ({linkedTasks.length}):
                </span>

                {linkedTasks.length > 0 ? (
                  linkedTasks.map((task) => {
                    const isDone = task.status === 'completed' || task.done;
                    return (
                      <div
                        className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                          isDone
                            ? 'bg-surface-container-lowest/50 border-outline-variant/15 opacity-75'
                            : 'bg-surface-container-high/50 border-outline-variant/30 hover:bg-surface-container-high'
                        }`}
                        key={task.id}
                      >
                        <div
                          className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
                          onClick={() => handleToggleTask(task.id)}
                        >
                          <div
                            className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-all ${
                              isDone
                                ? 'bg-primary text-on-primary shadow-sm'
                                : 'border-2 border-outline-variant bg-surface-container-lowest hover:border-primary'
                            }`}
                          >
                            {isDone && (
                              <span className="material-symbols-outlined text-[15px] font-bold">
                                check
                              </span>
                            )}
                          </div>

                          <div className="min-w-0">
                            <span
                              className={`text-[13px] block truncate ${
                                isDone
                                  ? 'line-through text-on-surface-variant'
                                  : 'text-on-surface font-semibold'
                              }`}
                            >
                              {task.title}
                            </span>
                            <div className="flex items-center gap-2 text-[10px] text-on-surface-variant mt-0.5">
                              <span
                                className={`font-bold ${
                                  task.priority === 'p1'
                                    ? 'text-error'
                                    : task.priority === 'p2'
                                    ? 'text-amber-400'
                                    : 'text-primary'
                                }`}
                              >
                                {task.priority ? task.priority.toUpperCase() : 'P2'}
                              </span>
                              <span>•</span>
                              <span>{task.timeLabel || task.dueDate || 'Trong kỳ'}</span>
                            </div>
                          </div>
                        </div>

                        <button
                          aria-label="Xóa việc"
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-on-surface-variant hover:text-error hover:bg-error/10 transition-colors cursor-pointer shrink-0"
                          onClick={() => handleDeleteTask(task.id)}
                          type="button"
                        >
                          <span className="material-symbols-outlined text-[16px]">delete</span>
                        </button>
                      </div>
                    );
                  })
                ) : (
                  <div className="p-6 rounded-2xl bg-surface-container-lowest border border-dashed border-outline-variant/40 text-center space-y-1.5">
                    <span className="material-symbols-outlined text-[28px] text-on-surface-variant/60 block">
                      task
                    </span>
                    <p className="text-[12px] font-medium text-on-surface">
                      Chưa có công việc nào gắn với mục tiêu này
                    </p>
                    <p className="text-[11px] text-on-surface-variant">
                      Hãy chia nhỏ mục tiêu thành các việc cụ thể ở form trên để từng bước hoàn thành!
                    </p>
                  </div>
                )}
              </div>

              {/* Nút Hoàn thành */}
              <button
                className="w-full py-3 px-4 rounded-2xl bg-primary hover:brightness-110 active:scale-[0.98] text-on-primary font-headline-sm text-[13px] font-bold flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
                onClick={() => {
                  const realVal =
                    goal.unit === '%' || goal.isMilestoneStyle
                      ? totalTasksCount > 0
                        ? Math.round((completedTasksCount / totalTasksCount) * 100)
                        : 0
                      : completedTasksCount;
                  const realPct =
                    goal.targetValue > 0
                      ? Math.min(100, Math.round((realVal / goal.targetValue) * 100))
                      : 0;
                  const updatedGoal = {
                    ...goal,
                    currentValue: realVal,
                    percent: realPct
                  };
                  if (onUpdateGoal) {
                    onUpdateGoal(updatedGoal);
                  }
                  onClose();
                  if (onShowToast) {
                    if (realPct >= 100) {
                      onShowToast(`Chúc mừng! Bạn đã hoàn thành mục tiêu "${goal.title}"! 🎉`);
                    } else {
                      onShowToast(
                        `Đã lưu tiến độ: ${realVal}/${goal.targetValue} ${goal.unit} (${realPct}%)`
                      );
                    }
                  }
                }}
                type="button"
              >
                <span className="material-symbols-outlined text-[19px]">check_circle</span>
                <span>Hoàn thành</span>
              </button>
            </div>
          )}

          {/* TÀI CHÍNH LIÊN KẾT (Mục tiêu tài chính) */}
          {isFinanceGoal && (
            <div className="space-y-4 animate-fadeIn">
              {/* Financial Balance Summary */}
              <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] text-blue-700 font-medium block">
                      Số dư tích lũy thực tế (Nạp − Chi)
                    </span>
                    <div className="font-display-lg-mobile text-[20px] font-bold text-slate-900 mt-0.5">
                      {formatVND(netAccumulated)} <span className="text-[13px] font-normal text-slate-600">đ</span>
                    </div>
                    <span className="text-[11px] text-emerald-700 font-medium block mt-0.5">
                      Đã nạp: +{formatVND(totalContributed)} đ
                    </span>
                  </div>
                  {totalSpent > 0 && (
                    <div className="text-right">
                      <span className="text-[11px] text-amber-700 font-medium block">
                        Tổng chi phí đã trừ
                      </span>
                      <div className="font-headline-sm text-[15px] font-bold text-amber-700 mt-0.5">
                        -{formatVND(totalSpent)} đ
                      </div>
                    </div>
                  )}
                </div>

                {targetMoneyVND && (
                  <div className="space-y-1 pt-1 border-t border-blue-200">
                    <div className="flex items-center justify-between text-[11px] text-blue-800">
                      <span>Chỉ tiêu tài chính mục tiêu:</span>
                      <strong>{formatVND(targetMoneyVND)} đ</strong>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-blue-200/80 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-600 transition-all duration-500"
                        style={{
                          width: `${Math.min(100, Math.round((netAccumulated / targetMoneyVND) * 100))}%`
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Quick Add Financial Transaction Form */}
              <form
                className="p-3.5 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 space-y-3 shadow-sm"
                onSubmit={handleAddTransaction}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[18px] text-blue-400">add_card</span>
                    <span className="text-[12px] font-bold text-on-surface">
                      Ghi nhận giao dịch cho mục tiêu
                    </span>
                  </div>

                  {/* Transaction Type Selector */}
                  <div className="flex items-center gap-1 bg-surface-container p-0.5 rounded-xl border border-outline-variant/20">
                    <button
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                        txType === 'income'
                          ? 'bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/40'
                          : 'text-on-surface-variant opacity-60'
                      }`}
                      onClick={() => setTxType('income')}
                      type="button"
                    >
                      + Nạp quỹ
                    </button>
                    <button
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                        txType === 'expense'
                          ? 'bg-amber-500/20 text-amber-400 ring-1 ring-amber-500/40'
                          : 'text-on-surface-variant opacity-60'
                      }`}
                      onClick={() => setTxType('expense')}
                      type="button"
                    >
                      - Chi phí
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="relative">
                    <input
                      className="w-full bg-surface-container px-3.5 py-2.5 rounded-xl text-on-surface text-[14px] font-bold outline-none focus:ring-1 focus:ring-blue-400 border border-outline-variant/30 placeholder-on-surface-variant/50"
                      onChange={(e) => setTxAmount(e.target.value)}
                      placeholder="Nhập số tiền (VD: 500000 hoặc 5 triệu)..."
                      type="text"
                      value={txAmount}
                    />
                    <span className="absolute right-3.5 top-2.5 text-on-surface-variant text-[12px] font-semibold">
                      VND
                    </span>
                  </div>

                  {/* Quick Preset Buttons */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[100000, 500000, 1000000, 2000000, 5000000].map((preset) => (
                      <button
                        className="px-2 py-0.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-[10px] font-semibold text-on-surface-variant transition-colors cursor-pointer"
                        key={preset}
                        onClick={() => setTxAmount(String(preset))}
                        type="button"
                      >
                        +{preset >= 1000000 ? `${preset / 1000000}tr` : `${preset / 1000}k`}
                      </button>
                    ))}
                  </div>

                  <input
                    className="w-full bg-surface-container px-3.5 py-2 rounded-xl text-on-surface text-[12px] outline-none focus:ring-1 focus:ring-blue-400 border border-outline-variant/30 placeholder-on-surface-variant/50"
                    onChange={(e) => setTxNotes(e.target.value)}
                    placeholder="Ghi chú (VD: Trích lương tháng 11, Mua sách ôn thi...)"
                    type="text"
                    value={txNotes}
                  />

                  <button
                    className="w-full py-2.5 rounded-xl bg-blue-500 hover:bg-blue-600 text-white font-headline-sm text-[12px] font-bold active:scale-[0.98] transition-all cursor-pointer shadow-md"
                    type="submit"
                  >
                    {txType === 'income' ? '✓ Lưu khoản nạp quỹ mục tiêu' : '✓ Lưu khoản chi phí mục tiêu'}
                  </button>
                </div>
              </form>

              {/* Linked Transactions List */}
              <div className="space-y-2">
                <span className="text-[12px] font-semibold text-on-surface-variant block">
                  Lịch sử tài chính liên kết ({linkedTransactions.length}):
                </span>

                {linkedTransactions.length > 0 ? (
                  linkedTransactions.map((tx) => (
                    <div
                      className="p-3 rounded-2xl bg-surface-container-high/40 border border-outline-variant/20 flex items-center justify-between gap-3"
                      key={tx.id}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            tx.type === 'income'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-amber-500/15 text-amber-400'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[18px]">
                            {tx.type === 'income' ? 'savings' : 'shopping_bag'}
                          </span>
                        </div>

                        <div className="min-w-0">
                          <span className="text-[13px] font-semibold text-on-surface block truncate">
                            {tx.title || tx.description || 'Giao dịch mục tiêu'}
                          </span>
                          <span className="text-[10px] text-on-surface-variant block mt-0.5">
                            {tx.date ? tx.date.split('-').reverse().join('/') : 'Hôm nay'}
                            {tx.notes && ` • ${tx.notes}`}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`font-label-numeric font-bold text-[13px] ${
                            tx.type === 'income' ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : '-'}
                          {formatVND(tx.amount)} đ
                        </span>

                        <button
                          aria-label="Xóa giao dịch"
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-on-surface-variant hover:text-error hover:bg-error/10 transition-colors cursor-pointer"
                          onClick={() => handleDeleteTransaction(tx.id)}
                          type="button"
                        >
                          <span className="material-symbols-outlined text-[16px]">delete</span>
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-6 rounded-2xl bg-surface-container-lowest border border-dashed border-outline-variant/40 text-center space-y-1.5">
                    <span className="material-symbols-outlined text-[28px] text-on-surface-variant/60 block">
                      payments
                    </span>
                    <p className="text-[12px] font-medium text-on-surface">
                      Chưa có giao dịch tài chính nào cho mục tiêu này
                    </p>
                    <p className="text-[11px] text-on-surface-variant">
                      Ghi nhận các khoản tích lũy hoặc chi phí đầu tư ở form trên để theo dõi dòng tiền!
                    </p>
                  </div>
                )}
              </div>

              {/* Nút Hoàn thành */}
              <button
                className="w-full py-3 px-4 rounded-2xl bg-blue-500 hover:bg-blue-600 active:scale-[0.98] text-white font-headline-sm text-[13px] font-bold flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
                onClick={() => {
                  if (onUpdateGoal) {
                    onUpdateGoal(goal);
                  }
                  onClose();
                  if (onShowToast) {
                    onShowToast(`Đã lưu tiến độ mục tiêu "${goal.title}"!`);
                  }
                }}
                type="button"
              >
                <span className="material-symbols-outlined text-[19px]">check_circle</span>
                <span>Hoàn thành</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
