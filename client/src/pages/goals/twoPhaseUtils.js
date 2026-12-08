/**
 * twoPhaseUtils.js
 * Quản lý logic chia 2 kỳ hạn (Kỳ 1 & Kỳ 2) của mục tiêu
 * Tính toán ngưỡng báo động đỏ (25% - 30%) và thuật toán tái cân bằng Kỳ 2
 */

// Đánh giá trạng thái của Kỳ 1 theo các ngưỡng 25% - 30%
export function evaluatePhase1Status(phase1Target, phase1Actual, totalTarget = null) {
  const p1Target = Math.max(0, parseFloat(phase1Target) || 0);
  const p1Actual = Math.max(0, parseFloat(phase1Actual) || 0);
  const totTarget = totalTarget ? Math.max(0, parseFloat(totalTarget) || 0) : p1Target * 2;

  if (p1Target <= 0) {
    return {
      completionRate: 0,
      totalShareRate: 0,
      isRedAlert: false,
      isWarning: false,
      status: 'NORMAL',
      statusText: 'Chưa có chỉ tiêu',
      color: 'slate',
      deficit: 0
    };
  }

  // Tỷ lệ hoàn thành so với chỉ tiêu riêng Kỳ 1 (Ví dụ: 8 / 25km = 32%)
  const completionRate = Math.round((p1Actual / p1Target) * 100);
  // Tỷ lệ thực hiện so với tổng mục tiêu cả kỳ (Ví dụ: 8 / 50km = 16%)
  const totalShareRate = totTarget > 0 ? Math.round((p1Actual / totTarget) * 100) : completionRate;

  const deficit = Math.max(0, p1Target - p1Actual);
  const deficitRate = Math.round((deficit / p1Target) * 100);

  // Ngưỡng báo động đỏ:
  // 1. Tỷ lệ đóng góp vào tổng mục tiêu < 25% (hoặc < 30%)
  // 2. Hoặc hoàn thành chỉ tiêu Kỳ 1 dưới 60% (hụt hơn 40%)
  const isRedAlert = totalShareRate < 25 || completionRate < 60;
  const isWarning = !isRedAlert && (totalShareRate < 35 || completionRate < 80);

  let status = 'NORMAL';
  let statusText = 'Tiến độ bình thường';
  let color = 'emerald';

  if (isRedAlert) {
    status = 'RED_ALERT';
    statusText = `🚨 BÁO ĐỘNG ĐỎ: Kỳ 1 chỉ đạt ${completionRate}% chỉ tiêu (${totalShareRate}% tổng mục tiêu). Hụt ${deficitRate}%!`;
    color = 'rose';
  } else if (isWarning) {
    status = 'WARNING';
    statusText = `⚠️ CẢNH BÁO: Kỳ 1 đạt ${completionRate}%, cần tăng tốc nhẹ để đảm bảo Kỳ 2`;
    color = 'amber';
  } else {
    status = 'OPTIMAL';
    statusText = `✅ TỐT: Kỳ 1 hoàn thành xuất sắc ${completionRate}% kế hoạch!`;
    color = 'emerald';
  }

  return {
    completionRate,
    totalShareRate,
    deficit,
    deficitRate,
    isRedAlert,
    isWarning,
    status,
    statusText,
    color
  };
}

// Khởi tạo cấu trúc 2 kỳ hạn mặc định cho bất kỳ mục tiêu nào
export function buildTwoPhaseData({
  totalTarget = 100,
  unit = 'đơn vị',
  deadline = '31/12/2026',
  currentValue = 0,
  p1Actual = null,
  p2Actual = null,
  p1TargetRatio = 0.5, // 50% cho Kỳ 1, 50% cho Kỳ 2
  currentPhase = 'phase1'
}) {
  const target = Math.max(0, parseFloat(totalTarget) || 0);
  const p1Target = Math.round(target * p1TargetRatio);
  const p2OriginalTarget = target - p1Target;

  // Nếu chưa truyền p1Actual, tự suy ra từ currentValue
  const actual1 = p1Actual !== null ? parseFloat(p1Actual) : Math.min(p1Target, parseFloat(currentValue) || 0);
  const actual2 = p2Actual !== null ? parseFloat(p2Actual) : Math.max(0, (parseFloat(currentValue) || 0) - actual1);

  const p1Metrics = evaluatePhase1Status(p1Target, actual1, target);

  return {
    enabled: true,
    totalTarget: target,
    unit,
    deadline,
    minThresholdPct: 30, // Ngưỡng báo động
    currentPhase: actual2 > 0 ? 'phase2' : currentPhase,
    p1: {
      title: 'Kỳ 1 (Nửa đầu chặng)',
      period: 'Chặng 1',
      target: p1Target,
      actual: actual1,
      unit,
      metrics: p1Metrics
    },
    p2: {
      title: 'Kỳ 2 (Chặng về đích)',
      period: 'Chặng 2',
      originalTarget: p2OriginalTarget,
      target: p2OriginalTarget,
      adjustedTarget: p2OriginalTarget,
      actual: actual2,
      unit,
      strategy: 'original',
      feasibility: { level: 'optimal', text: 'Chỉ tiêu theo đúng kế hoạch ban đầu' },
      isRebalanced: false,
      status: actual2 > 0 ? 'ACTIVE' : 'UPCOMING'
    },
    adjustmentHistory: []
  };
}

// Tính toán các kịch bản điều chỉnh thông minh cho Kỳ 2
export function calculateRebalanceScenarios(twoPhase) {
  if (!twoPhase || !twoPhase.p1) return null;

  const totalTarget = twoPhase.totalTarget || (twoPhase.p1.target + twoPhase.p2.target);
  const p1Actual = twoPhase.p1.actual || 0;
  const p1Target = twoPhase.p1.target || 0;
  const p2Orig = twoPhase.p2.originalTarget || twoPhase.p2.target;
  const unit = twoPhase.unit || '';

  // Kịch bản 1: Bù đắp toàn bộ (Compensate)
  // Kỳ 2 = Tổng mục tiêu - Thực tế Kỳ 1
  const compensateP2Target = Math.max(0, totalTarget - p1Actual);
  const compIncreaseRate = p2Orig > 0 ? Math.round(((compensateP2Target - p2Orig) / p2Orig) * 100) : 0;

  let compensateFeasibility = {
    level: 'optimal',
    color: 'emerald',
    badge: 'Khả thi cao',
    text: `Chỉ tiêu Kỳ 2 giữ nguyên hoặc tăng nhẹ. Có thể đạt được với nhịp độ hiện tại.`
  };

  if (compIncreaseRate > 40) {
    compensateFeasibility = {
      level: 'extreme',
      color: 'rose',
      badge: '🚨 Áp lực cực cao (+ ' + compIncreaseRate + '%)',
      text: `Chỉ tiêu Kỳ 2 phải tăng vọt lên ${compensateP2Target} ${unit} (+${compIncreaseRate}%). Nguy cơ quá tải rất cao!`
    };
  } else if (compIncreaseRate > 15) {
    compensateFeasibility = {
      level: 'challenging',
      color: 'amber',
      badge: 'Thử thách (+ ' + compIncreaseRate + '%)',
      text: `Kỳ 2 cần tăng nhịp độ làm việc thêm khoảng ${compIncreaseRate}% so với dự kiến ban đầu.`
    };
  }

  // Kịch bản 2: Thực tế hóa chỉ tiêu (Realistic Downscale)
  // Ước tính nếu Kỳ 2 chạy với cùng tốc độ hoặc nhích hơn 1 chút:
  const realisticP2Target = p2Orig;
  const realisticNewTotal = p1Actual + realisticP2Target;
  const realisticDownscaleRate = totalTarget > 0 ? Math.round(((totalTarget - realisticNewTotal) / totalTarget) * 100) : 0;

  // Kịch bản 3: Gia hạn thêm thời gian cho Kỳ 2 (Extend)
  const extendDays = 30; // Gia hạn thêm 30 ngày
  const extendP2Target = compensateP2Target; // Vẫn đạt tổng mục tiêu nhưng giãn ngày

  return {
    compensate: {
      key: 'compensate',
      title: '🚀 Bù đắp toàn bộ',
      subtitle: 'Giữ nguyên 100% mục tiêu ban đầu',
      description: `Dồn ${Math.max(0, p1Target - p1Actual)} ${unit} còn thiếu của Kỳ 1 sang Kỳ 2.`,
      newP2Target: compensateP2Target,
      newTotalTarget: totalTarget,
      increaseRate: compIncreaseRate,
      feasibility: compensateFeasibility
    },
    realistic: {
      key: 'realistic',
      title: '🎯 Thực tế hóa chỉ tiêu',
      subtitle: 'Tránh kiệt sức & nản lòng',
      description: `Giảm mục tiêu tổng từ ${totalTarget} xuống ${realisticNewTotal} ${unit} dựa trên sức chạy thực tế.`,
      newP2Target: realisticP2Target,
      newTotalTarget: realisticNewTotal,
      downscaleRate: realisticDownscaleRate,
      feasibility: {
        level: 'safe',
        color: 'sky',
        badge: 'Bền vững & Vừa sức',
        text: `Giúp bạn duy trì thói quen thực hiện mà không bị áp lực đè nặng tâm lý.`
      }
    },
    extend: {
      key: 'extend',
      title: '⏳ Gia hạn thêm Kỳ 2',
      subtitle: 'Kéo dài hạn chót thêm 30 ngày',
      description: `Giữ nguyên mục tiêu nhưng gia hạn thêm 30 ngày để giảm áp lực chia đều mỗi ngày.`,
      newP2Target: compensateP2Target,
      newTotalTarget: totalTarget,
      extendDays,
      feasibility: {
        level: 'balanced',
        color: 'purple',
        badge: 'Giãn nhịp độ',
        text: `Đạt trọn vẹn mục tiêu với tiến độ hợp lý hơn nhờ thêm thời gian thực hiện.`
      }
    }
  };
}

// Áp dụng điều chỉnh kịch bản vào cấu trúc 2 Kỳ hạn
export function applyRebalanceToGoal(goal, strategyKey, scenarios, customNote = '') {
  const currentTwoPhase = goal.twoPhase || buildTwoPhaseData({
    totalTarget: goal.targetValue,
    unit: goal.unit,
    deadline: goal.deadline,
    currentValue: goal.currentValue
  });

  const scenario = scenarios[strategyKey] || scenarios.compensate;
  const nowStr = new Date().toLocaleDateString('vi-VN');

  const historyEntry = {
    id: `adj_${Date.now()}`,
    date: nowStr,
    strategy: strategyKey,
    strategyTitle: scenario.title,
    oldP2Target: currentTwoPhase.p2.target,
    newP2Target: scenario.newP2Target,
    oldTotal: currentTwoPhase.totalTarget,
    newTotal: scenario.newTotalTarget,
    note: customNote || scenario.description
  };

  const updatedTwoPhase = {
    ...currentTwoPhase,
    ...(goal.twoPhase || {}),
    currentPhase: 'phase2',
    totalTarget: scenario.newTotalTarget,
    p1: {
      ...(currentTwoPhase.p1 || {}),
      ...(goal.twoPhase?.p1 || {}),
      isFinalized: true
    },
    p2: {
      ...(currentTwoPhase.p2 || {}),
      ...(goal.twoPhase?.p2 || {}),
      target: scenario.newP2Target,
      adjustedTarget: scenario.newP2Target,
      strategy: strategyKey,
      feasibility: scenario.feasibility,
      isRebalanced: true,
      status: 'ACTIVE',
      rebalanceNote: scenario.description
    },
    adjustmentHistory: [historyEntry, ...(currentTwoPhase.adjustmentHistory || [])]
  };

  const finalCurrentVal = goal.currentValue !== undefined
    ? parseFloat(goal.currentValue)
    : (updatedTwoPhase.p1.actual || 0) + (updatedTwoPhase.p2.actual || 0);
  const finalTotalTarget = scenario.newTotalTarget || goal.targetValue;
  const finalPercent = finalTotalTarget > 0 ? Math.min(100, Math.round((finalCurrentVal / finalTotalTarget) * 100)) : 0;

  // Cập nhật lại targetValue và deadline nếu chọn kịch bản realistic hoặc extend
  const updatedGoal = {
    ...goal,
    currentValue: finalCurrentVal,
    targetValue: finalTotalTarget,
    percent: finalPercent,
    statusBadge: 'Đã tái cơ cấu Kỳ 2',
    twoPhase: updatedTwoPhase
  };

  if (strategyKey === 'extend' && goal.deadline) {
    if (!goal.deadline.includes('(+30 ngày)')) {
      updatedGoal.deadline = `${goal.deadline} (+30 ngày)`;
    }
    updatedGoal.footerLeftText = `Hạn: ${updatedGoal.deadline}`;
  }

  return updatedGoal;
}
