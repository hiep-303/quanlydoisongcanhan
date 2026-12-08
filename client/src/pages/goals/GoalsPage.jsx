import React, { useState, useEffect, useRef } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { api } from '../../services/api';
import GoalsOverview from './GoalsOverview';
import NewGoalView from './NewGoalView';
import { buildTwoPhaseData, evaluatePhase1Status } from './twoPhaseUtils';

const MOCK_GOAL_IDS = new Set(['goal_long_1', 'goal_short_1', 'goal_long_2', 'goal_short_2']);

const isSampleOrMockGoal = (g) => {
  if (!g || !g.id) return true;
  const idStr = String(g.id);
  return (
    MOCK_GOAL_IDS.has(idStr) ||
    idStr.startsWith('goal_long_') ||
    idStr.startsWith('goal_short_') ||
    idStr.startsWith('mock_') ||
    idStr.startsWith('sample_') ||
    Boolean(g.isMock) ||
    Boolean(g.isSample)
  );
};

export default function GoalsPage() {
  const outletCtx = useOutletContext();
  const [searchParams, setSearchParams] = useSearchParams();

  // View state: 'overview' | 'new-goal'
  const initialView = searchParams.get('view') || 'overview';
  const [currentView, setCurrentView] = useState(initialView);

  // Khởi tạo danh sách mục tiêu từ localStorage, lọc bỏ hoàn toàn các mục tiêu mẫu cũ
  const [goals, setGoals] = useState(() => {
    try {
      const stored = localStorage.getItem('lifehub_user_goals');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          return parsed.filter((g) => !isSampleOrMockGoal(g));
        }
      }
    } catch {
      // ignore
    }
    return [];
  });

  // Tự động lưu mục tiêu vào localStorage mỗi khi có cập nhật
  useEffect(() => {
    try {
      localStorage.setItem('lifehub_user_goals', JSON.stringify(goals));
    } catch {
      // ignore
    }
  }, [goals]);

  // Toast micro-interaction state
  const [toastMessage, setToastMessage] = useState('');
  const toastTimerRef = useRef(null);

  useEffect(() => {
    const viewParam = searchParams.get('view') || 'overview';
    setCurrentView(viewParam);
  }, [searchParams]);

  const showToast = (msg) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage('');
    }, 2200);
  };

  const switchView = (viewName) => {
    setCurrentView(viewName);
    if (viewName === 'overview') {
      setSearchParams({});
    } else {
      setSearchParams({ view: viewName });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickIncrement = (goalId, stepAmount, customToastMsg) => {
    let customToast = customToastMsg;
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== goalId) return g;

        let updatedTwoPhase = g.twoPhase;
        let nextVal = g.currentValue;

        if (updatedTwoPhase && updatedTwoPhase.enabled) {
          const isPhase2 = updatedTwoPhase.currentPhase === 'phase2';
          const p1Target = updatedTwoPhase.p1?.target || Math.round(g.targetValue * 0.5);
          const p2Target = updatedTwoPhase.p2?.target || (g.targetValue - p1Target);

          if (isPhase2) {
            // ĐANG Ở KỲ 2: Tiến độ cộng thẳng vào Kỳ 2!
            const oldP2Act = parseFloat(updatedTwoPhase.p2?.actual) || 0;
            const newP2Act = Math.min(p2Target, Number((oldP2Act + stepAmount).toFixed(1)));
            const p1Act = parseFloat(updatedTwoPhase.p1?.actual) || 0;
            const p1Metrics = evaluatePhase1Status(p1Target, p1Act, g.targetValue);
            nextVal = Number((p1Act + newP2Act).toFixed(1));

            updatedTwoPhase = {
              ...updatedTwoPhase,
              currentPhase: 'phase2',
              p1: {
                ...updatedTwoPhase.p1,
                actual: p1Act,
                metrics: p1Metrics
              },
              p2: {
                ...updatedTwoPhase.p2,
                status: 'ACTIVE',
                actual: newP2Act
              }
            };
            customToast = `Đã cộng +${stepAmount} ${g.unit} vào Kỳ 2 cho "${g.title}"! (Kỳ 2: ${newP2Act}/${p2Target} ${g.unit})`;
          } else {
            // ĐANG Ở KỲ 1: Tiến độ cộng vào Kỳ 1
            const oldP1Act = parseFloat(updatedTwoPhase.p1?.actual) || 0;
            const newP1Act = Math.min(p1Target, Number((oldP1Act + stepAmount).toFixed(1)));
            const p2Act = parseFloat(updatedTwoPhase.p2?.actual) || 0;
            const p1Metrics = evaluatePhase1Status(p1Target, newP1Act, g.targetValue);
            nextVal = Number((newP1Act + p2Act).toFixed(1));

            // Nếu Kỳ 1 đạt 100%, tự động chuyển sang Kỳ 2
            const shouldSwitchToP2 = newP1Act >= p1Target;

            updatedTwoPhase = {
              ...updatedTwoPhase,
              currentPhase: shouldSwitchToP2 ? 'phase2' : 'phase1',
              p1: {
                ...updatedTwoPhase.p1,
                actual: newP1Act,
                metrics: p1Metrics
              },
              p2: {
                ...updatedTwoPhase.p2,
                actual: p2Act,
                status: shouldSwitchToP2 ? 'ACTIVE' : (updatedTwoPhase.p2?.status || 'UPCOMING')
              }
            };
            customToast = `Đã cộng +${stepAmount} ${g.unit} cho "${g.title}"!`;
          }
        } else {
          nextVal = Math.min(
            g.targetValue,
            Number((g.currentValue + stepAmount).toFixed(1))
          );
        }

        const pct = g.targetValue > 0 ? Math.min(100, Math.round((nextVal / g.targetValue) * 100)) : 0;
        return {
          ...g,
          currentValue: nextVal,
          percent: pct,
          twoPhase: updatedTwoPhase
        };
      })
    );
    showToast(customToast || customToastMsg || 'Đã cập nhật tiến độ mục tiêu!');
  };

  const handleTogglePhase = (goalId) => {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== goalId || !g.twoPhase) return g;
        const newPhase = g.twoPhase.currentPhase === 'phase2' ? 'phase1' : 'phase2';
        return {
          ...g,
          twoPhase: {
            ...g.twoPhase,
            currentPhase: newPhase,
            p2: {
              ...g.twoPhase.p2,
              status: newPhase === 'phase2' ? 'ACTIVE' : 'UPCOMING'
            }
          }
        };
      })
    );
    showToast('Đã chuyển đổi trạng thái chặng Kỳ 1 ↔ Kỳ 2!');
  };

  const handleCreateGoal = async (newGoalData) => {
    const newGoalItem = {
      id: `goal_${Date.now()}`,
      title: newGoalData.title,
      category: newGoalData.category || 'finance',
      hashtag: newGoalData.hashtag || '#TàiChính',
      termType: newGoalData.termType || 'long',
      swatch: newGoalData.swatch || 'emerald',
      icon: newGoalData.icon || 'savings',
      statusIcon: 'trending_up',
      statusBadge: 'Mới khởi tạo',
      currentValue: newGoalData.currentValue || 0,
      targetValue: newGoalData.targetValue || 100,
      unit: newGoalData.unit || 'triệu',
      startDate: newGoalData.startDate || new Date().toLocaleDateString('vi-VN'),
      deadline: newGoalData.deadline || '31/12/2026',
      footerLeftIcon: 'event',
      footerLeftText:
        newGoalData.footerLeftText || `Hạn: ${newGoalData.deadline || '31/12/2026'}`,
      twoPhase: newGoalData.twoPhase ? newGoalData.twoPhase : null
    };

    setGoals((prev) => [newGoalItem, ...prev]);

    // Sync to backend if available
    try {
      const progressPct =
        newGoalItem.targetValue > 0
          ? Math.min(100, Math.round((newGoalItem.currentValue / newGoalItem.targetValue) * 100))
          : 0;
      await api.post('/goals', {
        title: newGoalItem.title,
        description: `Chỉ tiêu: ${newGoalItem.targetValue} ${newGoalItem.unit}`,
        category:
          newGoalItem.category === 'finance'
            ? 'Tài chính & Tiền bạc'
            : newGoalItem.category === 'career'
            ? 'Sự nghiệp & Công việc'
            : newGoalItem.category === 'health'
            ? 'Sức khỏe & Thể chất'
            : 'Phát triển cá nhân',
        timeframe: newGoalItem.termType === 'long' ? 'long_term' : 'short_term',
        start_date: newGoalData.startDate ? newGoalData.startDate.split('/').reverse().join('-') : null,
        target_date: newGoalData.deadline ? newGoalData.deadline.split(' ')[0].split('/').reverse().join('-') : null,
        priority:
          newGoalData.priority === 'p1'
            ? 'urgent'
            : newGoalData.priority === 'p2'
            ? 'high'
            : 'medium',
        progress: progressPct,
        status: 'in_progress'
      });
    } catch {
      // Offline / local state fallback
    }

    switchView('overview');
    setTimeout(() => {
      showToast(`Đã tạo mục tiêu "${newGoalItem.title}"!`);
    }, 150);
  };

  const handleDeleteGoal = (goalId) => {
    setGoals((prev) => prev.filter((g) => g.id !== goalId));
    showToast('Đã xóa mục tiêu!');
  };

  const handleChangeGoalSwatch = (goalId, swatchKey, swatchLabel) => {
    setGoals((prev) =>
      prev.map((g) => (g.id === goalId ? { ...g, swatch: swatchKey } : g))
    );
    showToast(`Đã đổi sang huy hiệu màu ${swatchLabel}!`);
  };

  const handleUpdateGoal = (updatedGoal, messageOrFlag = null) => {
    setGoals((prev) =>
      prev.map((g) => (g.id === updatedGoal.id ? updatedGoal : g))
    );
    if (typeof messageOrFlag === 'string') {
      showToast(messageOrFlag);
    } else if (messageOrFlag === true) {
      showToast('Đã lưu điều chỉnh Kỳ 2 & tạo công việc hành động mới!');
    } else if (messageOrFlag === false) {
      showToast('Đã lưu kế hoạch điều chỉnh Kỳ 2!');
    }
  };

  return (
    <div className="velox-tasks w-full min-h-screen bg-surface text-on-surface">
      {currentView === 'overview' && (
        <GoalsOverview
          goals={goals}
          onChangeSwatch={handleChangeGoalSwatch}
          onDeleteGoal={handleDeleteGoal}
          onOpenNewGoal={() => switchView('new-goal')}
          onOpenSidebar={outletCtx?.openSidebar}
          onShowToast={showToast}
          onTogglePhase={handleTogglePhase}
          onUpdateGoal={handleUpdateGoal}
          toastMessage={toastMessage}
        />
      )}

      {currentView === 'new-goal' && (
        <NewGoalView
          onClose={() => switchView('overview')}
          onSaveGoal={handleCreateGoal}
          onShowToast={showToast}
        />
      )}
    </div>
  );
}
