const { queryAll, queryOne, execute, parseJson } = require('../config/db');

async function getGoals(req, res) {
  try {
    const userId = req.user.id;
    const { status, category, timeframe, priority, search, sortBy, domain } = req.query;

    let sql = 'SELECT * FROM goals WHERE user_id = ?';
    const params = [userId];

    if (domain === 'finance') {
      sql += " AND (category ILIKE '%Tài chính%' OR category ILIKE '%Tiền%' OR annual_breakdown::text ILIKE '%\"target_type\":\"finance\"%')";
    } else if (domain === 'work') {
      sql += " AND (category ILIKE '%Công việc%' OR category ILIKE '%Sự nghiệp%' OR category ILIKE '%Học tập%' OR annual_breakdown::text ILIKE '%\"target_type\":\"work\"%')";
    }

    if (status && status !== 'all') {
      sql += ' AND status = ?';
      params.push(status);
    }
    if (category && category !== 'all') {
      sql += ' AND category = ?';
      params.push(category);
    }
    if (timeframe && timeframe !== 'all') {
      sql += ' AND timeframe = ?';
      params.push(timeframe);
    }
    if (priority && priority !== 'all') {
      sql += ' AND priority = ?';
      params.push(priority);
    }
    if (search) {
      sql += ' AND (title ILIKE ? OR description ILIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    // Dynamic sorting
    if (sortBy === 'priority_asc') {
      sql += ` ORDER BY 
        CASE priority 
          WHEN 'low' THEN 1 
          WHEN 'medium' THEN 2 
          WHEN 'high' THEN 3 
          WHEN 'urgent' THEN 4 
          ELSE 5 
        END ASC, 
        created_at DESC`;
    } else if (sortBy === 'target_date') {
      sql += ' ORDER BY CASE WHEN target_date IS NULL THEN 1 ELSE 0 END, target_date ASC, created_at DESC';
    } else if (sortBy === 'progress_desc') {
      sql += ' ORDER BY progress DESC, created_at DESC';
    } else if (sortBy === 'progress_asc') {
      sql += ' ORDER BY progress ASC, created_at DESC';
    } else if (sortBy === 'latest') {
      sql += ' ORDER BY created_at DESC';
    } else {
      // Default: Priority from high to low (urgent -> high -> medium -> low), then created_at DESC
      sql += ` ORDER BY 
        CASE priority 
          WHEN 'urgent' THEN 1 
          WHEN 'high' THEN 2 
          WHEN 'medium' THEN 3 
          WHEN 'low' THEN 4 
          ELSE 5 
        END ASC, 
        created_at DESC`;
    }

    const rows = await queryAll(sql, params);
    const goals = rows.map(g => ({
      ...g,
      timeframe: g.timeframe || 'short_term',
      priority: g.priority || 'medium',
      milestones: parseJson(g.milestones, []),
      annual_breakdown: parseJson(g.annual_breakdown, null)
    }));

    return res.json({ success: true, data: goals });
  } catch (err) {
    console.error('Lỗi getGoals:', err);
    return res.status(500).json({ success: false, message: 'Lỗi tải danh sách mục tiêu.' });
  }
}

async function createGoal(req, res) {
  try {
    const userId = req.user.id;
    const {
      title,
      description = '',
      category = 'Phát triển bản thân',
      timeframe = 'short_term',
      priority = 'medium',
      progress = 0,
      start_date,
      target_date,
      annual_breakdown = null
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Tên mục tiêu không được để trống.' });
    }

    const goalId = 'gol_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
    const now = new Date().toISOString();
    const finalProgress = Math.min(100, Math.max(0, parseInt(progress, 10) || 0));
    const status = finalProgress === 100 ? 'completed' : 'in_progress';
    const breakdownStr = annual_breakdown ? (typeof annual_breakdown === 'string' ? annual_breakdown : JSON.stringify(annual_breakdown)) : null;

    await execute(`
      INSERT INTO goals (
        id, user_id, title, description, category, timeframe, priority,
        start_date, target_date, status, progress, milestones, annual_breakdown, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]'::jsonb, ?::jsonb, ?, ?)
    `, [
      goalId,
      userId,
      title.trim(),
      description || '',
      category,
      timeframe,
      priority,
      start_date || null,
      target_date || null,
      status,
      finalProgress,
      breakdownStr,
      now,
      now
    ]);

    const created = await queryOne('SELECT * FROM goals WHERE id = ?', [goalId]);
    created.milestones = [];
    created.annual_breakdown = parseJson(created.annual_breakdown, null);

    return res.status(201).json({ success: true, message: 'Tạo mục tiêu thành công!', data: created });
  } catch (err) {
    console.error('Lỗi createGoal:', err);
    return res.status(500).json({ success: false, message: 'Lỗi tạo mục tiêu.' });
  }
}

async function updateGoal(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const existing = await queryOne('SELECT * FROM goals WHERE id = ? AND user_id = ?', [id, userId]);

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy mục tiêu.' });
    }

    const {
      title,
      description,
      category,
      timeframe,
      priority,
      start_date,
      target_date,
      status,
      progress,
      annual_breakdown
    } = req.body;

    const now = new Date().toISOString();

    let finalProgress = existing.progress;
    if (progress !== undefined) {
      finalProgress = Math.min(100, Math.max(0, parseInt(progress, 10) || 0));
    }

    let finalStatus = status || existing.status;
    if (progress !== undefined && status === undefined) {
      if (finalProgress === 100) {
        finalStatus = 'completed';
      } else if (existing.status === 'completed' && finalProgress < 100) {
        finalStatus = 'in_progress';
      }
    }

    let breakdownStr = existing.annual_breakdown ? JSON.stringify(parseJson(existing.annual_breakdown, null)) : null;
    if (annual_breakdown !== undefined) {
      breakdownStr = annual_breakdown ? (typeof annual_breakdown === 'string' ? annual_breakdown : JSON.stringify(annual_breakdown)) : null;
    }

    await execute(`
      UPDATE goals SET
        title = COALESCE(?, title),
        description = COALESCE(?, description),
        category = COALESCE(?, category),
        timeframe = COALESCE(?, timeframe),
        priority = COALESCE(?, priority),
        start_date = COALESCE(?, start_date),
        target_date = COALESCE(?, target_date),
        status = ?,
        progress = ?,
        annual_breakdown = ?::jsonb,
        updated_at = ?
      WHERE id = ? AND user_id = ?
    `, [
      title ? title.trim() : null,
      description !== undefined ? description : null,
      category || null,
      timeframe || null,
      priority || null,
      start_date !== undefined ? start_date : null,
      target_date !== undefined ? target_date : null,
      finalStatus,
      finalProgress,
      breakdownStr,
      now,
      id,
      userId
    ]);

    const updated = await queryOne('SELECT * FROM goals WHERE id = ?', [id]);
    updated.milestones = parseJson(updated.milestones, []);
    updated.annual_breakdown = parseJson(updated.annual_breakdown, null);

    return res.json({ success: true, message: 'Cập nhật mục tiêu thành công!', data: updated });
  } catch (err) {
    console.error('Lỗi updateGoal:', err);
    return res.status(500).json({ success: false, message: 'Lỗi cập nhật mục tiêu.' });
  }
}

async function toggleMilestone(req, res) {
  try {
    const { id, milestoneId } = req.params;
    const userId = req.user.id;
    const goal = await queryOne('SELECT * FROM goals WHERE id = ? AND user_id = ?', [id, userId]);

    if (!goal) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy mục tiêu.' });
    }

    const milestones = parseJson(goal.milestones, []);
    const target = milestones.find(m => m.id === milestoneId);
    if (!target) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy bước này.' });
    }

    target.completed = !target.completed;
    const completedCount = milestones.filter(m => m.completed).length;
    const progress = Math.round((completedCount / milestones.length) * 100);
    const status = progress === 100 ? 'completed' : 'in_progress';
    const now = new Date().toISOString();

    await execute(`
      UPDATE goals SET milestones = ?::jsonb, progress = ?, status = ?, updated_at = ? WHERE id = ? AND user_id = ?
    `, [JSON.stringify(milestones), progress, status, now, id, userId]);

    const updated = await queryOne('SELECT * FROM goals WHERE id = ?', [id]);
    updated.milestones = milestones;

    return res.json({ success: true, message: 'Cập nhật tiến độ thành công!', data: updated });
  } catch (err) {
    console.error('Lỗi toggleMilestone:', err);
    return res.status(500).json({ success: false, message: 'Lỗi cập nhật mốc mục tiêu.' });
  }
}

async function deleteGoal(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const existing = await queryOne('SELECT id FROM goals WHERE id = ? AND user_id = ?', [id, userId]);

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy mục tiêu.' });
    }

    await execute('DELETE FROM goals WHERE id = ? AND user_id = ?', [id, userId]);
    return res.json({ success: true, message: 'Đã xóa mục tiêu thành công.' });
  } catch (err) {
    console.error('Lỗi deleteGoal:', err);
    return res.status(500).json({ success: false, message: 'Lỗi xóa mục tiêu.' });
  }
}

function suggestMilestones(req, res) {
  const { title, category } = req.body;
  if (!title) {
    return res.status(400).json({ success: false, message: 'Vui lòng cung cấp tên mục tiêu.' });
  }

  // Smart suggestions tailored to goal title/category
  const suggestions = [
    { title: `Nghiên cứu yêu cầu và lộ trình cho: ${title}`, completed: false },
    { title: `Thiết lập thói quen thực hành 30-45 phút mỗi ngày`, completed: false },
    { title: `Hoàn thành 50% khối lượng công việc / bài tập trọng tâm`, completed: false },
    { title: `Đánh giá sơ bộ tiến độ và khắc phục điểm yếu`, completed: false },
    { title: `Tổng kết kết quả và nghiệm thu mục tiêu hoàn thành`, completed: false }
  ];

  return res.json({
    success: true,
    data: suggestions
  });
}

// Rule 3 & 5 Evaluation Engine: 30% Maximum Allowed Deficit & 70% Threshold Rule
function evaluateStageMetrics(target, actual) {
  const t = Math.max(0, parseFloat(target) || 0);
  const a = Math.max(0, parseFloat(actual) || 0);
  const minThreshold = parseFloat((t * 0.7).toFixed(2));

  if (t === 0) {
    return {
      target: 0,
      actual: a,
      minThreshold: 0,
      completionRate: 0,
      deficit: 0,
      deficitRate: 0,
      status: a > 0 ? 'ACHIEVED' : 'PENDING',
      isRedAlert: false,
      color: a > 0 ? 'green' : 'gray',
      statusText: a > 0 ? 'Đã đạt' : 'Chưa thiết lập'
    };
  }

  const completionRate = parseFloat(((a / t) * 100).toFixed(2));
  const deficit = a < t ? parseFloat((t - a).toFixed(2)) : 0;
  const deficitRate = a < t ? parseFloat((((t - a) / t) * 100).toFixed(2)) : 0;

  let status = 'PENDING';
  let isRedAlert = false;
  let color = 'gray';
  let statusText = 'Chưa bắt đầu';

  if (a >= t) {
    status = 'ACHIEVED';
    isRedAlert = false;
    color = 'green';
    statusText = 'Đã đạt chỉ tiêu (100%+)';
  } else if (a >= minThreshold) {
    // 70% <= a < 100% (bao gồm cả đúng 70% - KHÔNG kích hoạt báo động đỏ)
    status = 'WARNING';
    isRedAlert = false;
    color = 'orange';
    statusText = `Chưa đạt chỉ tiêu (${completionRate}%, sai lệch ${deficitRate}% <= 30%)`;
  } else {
    // a < minThreshold (< 70%, deficitRate > 30% - KÍCH HOẠT BÁO ĐỘNG ĐỎ)
    status = 'RED_ALERT';
    isRedAlert = true;
    color = 'red';
    statusText = `🚨 BÁO ĐỘNG ĐỎ: Sai lệch không đạt vượt quá 30% (${completionRate}%, hụt ${deficitRate}%)`;
  }

  return {
    target: t,
    actual: a,
    minThreshold,
    completionRate,
    deficit,
    deficitRate,
    status,
    isRedAlert,
    color,
    statusText
  };
}

// Requirement 4: Feasibility Assessment for H2 adjustment
function assessH2Feasibility(originalH2Target, proposedH2Target, unit = '') {
  const orig = Math.max(0, parseFloat(originalH2Target) || 0);
  const prop = Math.max(0, parseFloat(proposedH2Target) || 0);

  if (orig <= 0) {
    return {
      level: 'optimal',
      rate: 0,
      color: 'green',
      text: 'Chưa có chỉ tiêu ban đầu để đối chiếu tính khả thi.'
    };
  }

  const rate = parseFloat((((prop - orig) / orig) * 100).toFixed(1));

  if (prop <= orig) {
    return {
      level: 'optimal',
      rate,
      color: 'green',
      text: 'Chỉ tiêu H2 giữ nguyên hoặc giảm nhẹ so với kế hoạch ban đầu. Áp lực thực hiện ở mức bình thường.'
    };
  } else if (rate <= 25) {
    return {
      level: 'moderate',
      rate,
      color: 'blue',
      text: `Chỉ tiêu H2 tăng +${rate}% so với ban đầu. Khả thi nếu tập trung tối ưu thêm 1-2 giờ làm/ngày hoặc kiểm soát chi tiêu chặt chẽ.`
    };
  } else if (rate <= 45) {
    return {
      level: 'challenging',
      rate,
      color: 'orange',
      text: `Chỉ tiêu H2 tăng +${rate}% so với ban đầu. Áp lực khá cao, cần chiến lược đột phá và theo dõi sát sao từng tuần.`
    };
  } else {
    return {
      level: 'extreme',
      rate,
      color: 'red',
      text: `Chỉ tiêu H2 tăng vọt +${rate}%! Nguy cơ quá tải hoặc bất khả thi. Hệ thống khuyến nghị nên điều chỉnh mục tiêu cả năm về mức thực tế thay vì dồn bù toàn bộ vào H2.`
    };
  }
}

// Requirement 1 & 3: Hierarchical Annual Breakdown Generator
function calculateAnnualBreakdown({
  annualTarget,
  unit = 'VNĐ',
  targetType = 'finance', // 'finance' | 'work' | 'custom'
  categoryName = 'Tài chính & Tiền bạc',
  h1Actual = 0,
  h2Actual = 0,
  year = new Date().getFullYear(),
  strategy = 'compensate', // 'compensate' | 'realistic' | 'custom'
  customH2Target = null,
  adjustmentReason = '',
  existingH1Quarters = null,
  existingH2Quarters = null,
  existingHistory = []
}) {
  const target = Math.max(0, parseFloat(annualTarget) || 0);
  const maxAllowedVariance = 30; // 30% là mức sai lệch tối đa cho phép khi KHÔNG đạt chỉ tiêu

  // 1. Chia 1 năm thành 2 phần: 6 tháng đầu (H1) và 6 tháng cuối (H2)
  const h1Target = Math.round(target / 2);
  const h2OriginalTarget = target - h1Target;

  // 2. Đánh giá 6 tháng đầu (H1) theo quy tắc 30% & 70%
  const actualH1 = Math.max(0, parseFloat(h1Actual) || 0);
  const h1Metrics = evaluateStageMetrics(h1Target, actualH1);

  // 3. Đề xuất chỉ tiêu 6 tháng sau (H2)
  // Nếu vẫn giữ mục tiêu năm, tính phần chỉ tiêu còn lại = mục tiêu năm - kết quả thực tế H1
  const proposedH2Compensate = Math.max(0, target - actualH1);
  const proposedH2Realistic = h2OriginalTarget;

  let adjustedH2Target = h2OriginalTarget;
  if (strategy === 'compensate') {
    adjustedH2Target = proposedH2Compensate;
  } else if (strategy === 'realistic') {
    adjustedH2Target = proposedH2Realistic;
  } else if (strategy === 'custom' && customH2Target !== null && customH2Target !== undefined) {
    adjustedH2Target = Math.max(0, parseFloat(customH2Target) || 0);
  } else if (h1Metrics.isRedAlert) {
    // Mặc định đề xuất dồn bù nếu báo động đỏ
    adjustedH2Target = proposedH2Compensate;
  }

  // Đánh giá tính khả thi của chỉ tiêu H2 mới
  const feasibility = assessH2Feasibility(h2OriginalTarget, adjustedH2Target, unit);

  // Ghi chú rebalance
  let rebalanceNote = '';
  if (h1Metrics.isRedAlert) {
    if (strategy === 'compensate') {
      rebalanceNote = `🚨 BÁO ĐỘNG ĐỎ: 6 tháng đầu (H1) đạt ${h1Metrics.completionRate}%, hụt ${h1Metrics.deficitRate}% (> 30% tối đa cho phép). Đề xuất dồn bù ${h1Metrics.deficit.toLocaleString('vi-VN')} ${unit} sang H2. Chỉ tiêu H2 tăng từ ${h2OriginalTarget.toLocaleString('vi-VN')} lên ${adjustedH2Target.toLocaleString('vi-VN')} ${unit}.`;
    } else if (strategy === 'realistic') {
      rebalanceNote = `🚨 BÁO ĐỘNG ĐỎ: 6 tháng đầu (H1) hụt ${h1Metrics.deficitRate}% (> 30%). Lựa chọn giữ nguyên H2 ở mức an toàn ${h2OriginalTarget.toLocaleString('vi-VN')} ${unit}, điều chỉnh mục tiêu thực tế cả năm về ${(actualH1 + h2OriginalTarget).toLocaleString('vi-VN')} ${unit}.`;
    } else {
      rebalanceNote = `🚨 BÁO ĐỘNG ĐỎ: Điều chỉnh chỉ tiêu H2 thành ${adjustedH2Target.toLocaleString('vi-VN')} ${unit} theo kế hoạch riêng của người dùng.`;
    }
  } else if (h1Metrics.status === 'WARNING') {
    rebalanceNote = `H1 chưa đạt nhưng sai lệch ${h1Metrics.deficitRate}% (nằm trong ngưỡng cho phép <= 30%). Kế hoạch H2 duy trì ổn định.`;
  } else {
    rebalanceNote = `H1 hoàn thành xuất sắc (${h1Metrics.completionRate}%). Kế hoạch H2 sẵn sàng bứt phá về đích!`;
  }

  // 4. Hàm xây dựng Quý (3 tháng), Tháng (1 tháng) và Tuần (W1-W4)
  const buildQuarter = (qId, parentId, qName, qTarget, startMonth, existingQuarterData = null) => {
    const monthTarget = Math.round(qTarget / 3);
    const months = [0, 1, 2].map((idx) => {
      const mNum = startMonth + idx;
      const mTarget = idx === 2 ? qTarget - (monthTarget * 2) : monthTarget;
      const weekTarget = Math.round(mTarget / 4);

      const existingMonth = existingQuarterData?.months?.find(m => m.month === mNum);
      const mActual = existingMonth ? parseFloat(existingMonth.actual) || 0 : 0;

      const weeks = [1, 2, 3, 4].map(wNum => {
        const existingWeek = existingMonth?.weeks?.find(w => w.week === wNum);
        const wActual = existingWeek ? parseFloat(existingWeek.actual) || 0 : 0;
        const wTarget = wNum === 4 ? mTarget - (weekTarget * 3) : weekTarget;
        const wMetrics = evaluateStageMetrics(wTarget, wActual);

        return {
          id: `w${wNum}_m${mNum}`,
          parent_id: `m${mNum}`,
          week: wNum,
          name: `Tuần ${wNum}`,
          period: `Tuần ${wNum} - Tháng ${mNum}`,
          initial_target: wTarget,
          target: wTarget,
          actual: wActual,
          min_threshold: wMetrics.minThreshold,
          completion_rate: wMetrics.completionRate,
          deficit: wMetrics.deficit,
          deficit_rate: wMetrics.deficitRate,
          status: wMetrics.status,
          is_red_alert: wMetrics.isRedAlert,
          color: wMetrics.color,
          status_text: wMetrics.statusText,
          tasks: existingWeek?.tasks || []
        };
      });

      const mMetrics = evaluateStageMetrics(mTarget, mActual);

      return {
        id: `m${mNum}`,
        parent_id: qId,
        month: mNum,
        name: `Tháng ${mNum}`,
        period: `Tháng ${mNum}/${year}`,
        initial_target: mTarget,
        target: mTarget,
        actual: mActual,
        min_threshold: mMetrics.minThreshold,
        completion_rate: mMetrics.completionRate,
        deficit: mMetrics.deficit,
        deficit_rate: mMetrics.deficitRate,
        status: mMetrics.status,
        is_red_alert: mMetrics.isRedAlert,
        color: mMetrics.color,
        status_text: mMetrics.statusText,
        weeks
      };
    });

    const existingQActual = existingQuarterData?.actual !== undefined
      ? parseFloat(existingQuarterData.actual) || 0
      : months.reduce((sum, m) => sum + (m.actual || 0), 0);

    const qMetrics = evaluateStageMetrics(qTarget, existingQActual);

    return {
      id: qId,
      parent_id: parentId,
      name: qName,
      period: qId === 'q1' ? 'T1 - T3' : (qId === 'q2' ? 'T4 - T6' : (qId === 'q3' ? 'T7 - T9' : 'T10 - T12')),
      initial_target: qTarget,
      target: qTarget,
      actual: existingQActual,
      min_threshold: qMetrics.minThreshold,
      completion_rate: qMetrics.completionRate,
      deficit: qMetrics.deficit,
      deficit_rate: qMetrics.deficitRate,
      status: qMetrics.status,
      is_red_alert: qMetrics.isRedAlert,
      color: qMetrics.color,
      status_text: qMetrics.statusText,
      months
    };
  };

  // Chia H1 ra thành 2 Quý (Q1 & Q2: 3 tháng/quý)
  const q1Target = Math.round(h1Target / 2);
  const q2Target = h1Target - q1Target;

  const quartersH1 = [
    buildQuarter('q1', 'h1', 'Quý 1 (T1 - T3)', q1Target, 1, existingH1Quarters?.[0]),
    buildQuarter('q2', 'h1', 'Quý 2 (T4 - T6)', q2Target, 4, existingH1Quarters?.[1])
  ];

  // Chia H2 ra thành 2 Quý (Q3 & Q4: 3 tháng/quý) theo chỉ tiêu H2 sau điều chỉnh
  const q3Target = Math.round(adjustedH2Target / 2);
  const q4Target = adjustedH2Target - q3Target;

  const quartersH2 = [
    buildQuarter('q3', 'h2', 'Quý 3 (T7 - T9)', q3Target, 7, existingH2Quarters?.[0]),
    buildQuarter('q4', 'h2', 'Quý 4 (T10 - T12)', q4Target, 10, existingH2Quarters?.[1])
  ];

  const actualH2 = Math.max(0, parseFloat(h2Actual) || 0);
  const h2Metrics = evaluateStageMetrics(adjustedH2Target, actualH2);

  // Đánh giá tổng năm
  const totalActual = actualH1 + actualH2;
  const yearMetrics = evaluateStageMetrics(target, totalActual);

  return {
    is_annual: true,
    year,
    unit,
    target_type: targetType, // 'finance' | 'work' | 'custom'
    category_name: categoryName,
    annual_target: target,
    max_allowed_variance: maxAllowedVariance, // 30%
    rebalance_strategy: strategy,
    total_actual: totalActual,
    year_metrics: yearMetrics,
    h1: {
      id: 'h1',
      parent_id: 'year',
      name: '6 tháng đầu năm (H1)',
      period: `Tháng 1 - Tháng 6/${year}`,
      initial_target: h1Target,
      target: h1Target,
      actual: actualH1,
      min_threshold: h1Metrics.minThreshold, // 70%
      completion_rate: h1Metrics.completionRate,
      progress: Math.min(100, Math.round(h1Metrics.completionRate)),
      deficit: h1Metrics.deficit,
      deficit_rate: h1Metrics.deficitRate,
      variance: h1Metrics.deficitRate,
      is_red_alert: h1Metrics.isRedAlert,
      status: h1Metrics.status,
      color: h1Metrics.color,
      status_text: h1Metrics.statusText,
      quarters: quartersH1
    },
    h2: {
      id: 'h2',
      parent_id: 'year',
      name: '6 tháng cuối năm (H2)',
      period: `Tháng 7 - Tháng 12/${year}`,
      initial_target: h2OriginalTarget,
      original_target: h2OriginalTarget,
      target: adjustedH2Target,
      adjusted_target: adjustedH2Target,
      proposed_target: proposedH2Compensate,
      actual: actualH2,
      min_threshold: h2Metrics.minThreshold,
      completion_rate: h2Metrics.completionRate,
      progress: Math.min(100, Math.round(h2Metrics.completionRate)),
      deficit: h2Metrics.deficit,
      deficit_rate: h2Metrics.deficitRate,
      is_red_alert: h2Metrics.isRedAlert,
      status: h2Metrics.status,
      color: h2Metrics.color,
      status_text: h2Metrics.statusText,
      is_rebalanced: adjustedH2Target !== h2OriginalTarget || h1Metrics.isRedAlert,
      rebalance_note: rebalanceNote,
      feasibility,
      quarters: quartersH2
    },
    adjustment_history: existingHistory || [],
    updated_at: new Date().toISOString()
  };
}

function generateAnnualBreakdownEndpoint(req, res) {
  try {
    const {
      annualTarget,
      unit,
      targetType,
      categoryName,
      h1Actual,
      h2Actual,
      year,
      strategy,
      customH2Target
    } = req.body;

    if (annualTarget === undefined || annualTarget === null || parseFloat(annualTarget) <= 0) {
      return res.status(400).json({ success: false, message: 'Vui lòng cung cấp chỉ tiêu cả năm hợp lệ (> 0).' });
    }

    const breakdown = calculateAnnualBreakdown({
      annualTarget,
      unit: unit || 'VNĐ',
      targetType: targetType || 'finance',
      categoryName: categoryName || (targetType === 'work' ? 'Sự nghiệp & Công việc' : 'Tài chính & Tiền bạc'),
      h1Actual: h1Actual || 0,
      h2Actual: h2Actual || 0,
      year: year || new Date().getFullYear(),
      strategy: strategy || 'compensate',
      customH2Target: customH2Target
    });

    return res.json({ success: true, data: breakdown });
  } catch (err) {
    console.error('Lỗi generateAnnualBreakdown:', err);
    return res.status(500).json({ success: false, message: 'Lỗi sinh phân rã mục tiêu 1 năm.' });
  }
}

async function saveGoalBreakdown(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { breakdown } = req.body;

    const goal = await queryOne('SELECT * FROM goals WHERE id = ? AND user_id = ?', [id, userId]);
    if (!goal) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy mục tiêu.' });
    }

    if (!breakdown) {
      return res.status(400).json({ success: false, message: 'Dữ liệu phân rã không hợp lệ.' });
    }

    const now = new Date().toISOString();
    const breakdownStr = typeof breakdown === 'string' ? breakdown : JSON.stringify(breakdown);

    await execute('UPDATE goals SET annual_breakdown = ?::jsonb, updated_at = ? WHERE id = ? AND user_id = ?', [
      breakdownStr,
      now,
      id,
      userId
    ]);

    // Nếu kích hoạt Báo động đỏ ở H1 (sai lệch > 30%), tự động tạo thông báo hệ thống nhắc nhở
    if (breakdown.h1 && breakdown.h1.is_red_alert) {
      const recentNotif = await queryOne(
        `SELECT id FROM notifications 
         WHERE user_id = ? AND type = 'goal_red_alert' AND link = ? 
         AND created_at > NOW() - INTERVAL '1 day'`,
        [userId, `/goals?breakdown=${id}`]
      );

      if (!recentNotif) {
        const notifId = 'notif_red_' + Date.now();
        await execute(`
          INSERT INTO notifications (id, user_id, type, title, message, link, is_read, created_at)
          VALUES (?, ?, 'goal_red_alert', ?, ?, ?, FALSE, ?)
        `, [
          notifId,
          userId,
          `🚨 BÁO ĐỘNG ĐỎ: Mục tiêu "${goal.title}" hụt H1 ${breakdown.h1.deficit_rate || breakdown.h1.variance}% (> 30%)`,
          `Chỉ tiêu 6 tháng đầu năm của mục tiêu "${goal.title}" bị hụt vượt quá mức sai lệch 30% cho phép. Bạn cần xem xét nguyên nhân và điều chỉnh lại kế hoạch 6 tháng cuối (H2)!`,
          `/goals?breakdown=${id}`,
          now
        ]);
      }
    }

    const updated = await queryOne('SELECT * FROM goals WHERE id = ?', [id]);
    updated.milestones = parseJson(updated.milestones, []);
    updated.annual_breakdown = parseJson(updated.annual_breakdown, null);

    return res.json({
      success: true,
      message: breakdown.h1?.is_red_alert
        ? 'Đã lưu phân rã mục tiêu. 🚨 CẢNH BÁO: Kích hoạt Báo động đỏ do H1 sai lệch vượt quá 30%!'
        : 'Đã lưu phân rã mục tiêu 1 năm thành công!',
      data: updated
    });
  } catch (err) {
    console.error('Lỗi saveGoalBreakdown:', err);
    return res.status(500).json({ success: false, message: 'Lỗi lưu phân rã mục tiêu.' });
  }
}

// Requirement 4: Xử lý khi báo động đỏ & Lưu lịch sử điều chỉnh
async function rebalanceH2(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const {
      strategy = 'compensate', // 'compensate' | 'realistic' | 'custom' | 'keep_old'
      customH2Target = null,
      reason = 'Điều chỉnh lại kế hoạch 6 tháng cuối do biến động kết quả H1'
    } = req.body;

    const goal = await queryOne('SELECT * FROM goals WHERE id = ? AND user_id = ?', [id, userId]);
    if (!goal) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy mục tiêu.' });
    }

    if (!goal.annual_breakdown) {
      return res.status(400).json({ success: false, message: 'Mục tiêu này chưa có cấu trúc phân rã 1 năm.' });
    }

    const currentBreakdown = parseJson(goal.annual_breakdown, {});
    const oldH2Target = currentBreakdown.h2.target || currentBreakdown.h2.adjusted_target || currentBreakdown.h2.original_target;

    const newBreakdown = calculateAnnualBreakdown({
      annualTarget: currentBreakdown.annual_target,
      unit: currentBreakdown.unit,
      targetType: currentBreakdown.target_type,
      categoryName: currentBreakdown.category_name,
      h1Actual: currentBreakdown.h1.actual,
      h2Actual: currentBreakdown.h2.actual,
      year: currentBreakdown.year,
      strategy: strategy,
      customH2Target: customH2Target,
      existingH1Quarters: currentBreakdown.h1.quarters,
      existingH2Quarters: currentBreakdown.h2.quarters,
      existingHistory: currentBreakdown.adjustment_history || []
    });

    const now = new Date().toISOString();
    const newH2Target = newBreakdown.h2.target;

    // Lưu vào bảng audit logs goal_adjustments
    const adjId = 'adj_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
    await execute(`
      INSERT INTO goal_adjustments (
        id, goal_id, user_id, stage, old_target, new_target, deficit, variance, reason, feasibility_note, strategy, adjusted_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      adjId,
      id,
      userId,
      'H2',
      oldH2Target,
      newH2Target,
      currentBreakdown.h1.deficit || 0,
      currentBreakdown.h1.deficit_rate || currentBreakdown.h1.variance || 0,
      reason.trim(),
      newBreakdown.h2.feasibility?.text || '',
      strategy,
      now
    ]);

    // Thêm vào adjustment_history trong JSON
    const historyItem = {
      id: adjId,
      stage: 'H2 (6 tháng cuối năm)',
      old_target: oldH2Target,
      new_target: newH2Target,
      deficit: currentBreakdown.h1.deficit || 0,
      variance: currentBreakdown.h1.deficit_rate || currentBreakdown.h1.variance || 0,
      reason: reason.trim(),
      feasibility_note: newBreakdown.h2.feasibility?.text || '',
      strategy,
      adjusted_at: now
    };
    newBreakdown.adjustment_history.unshift(historyItem);

    await execute('UPDATE goals SET annual_breakdown = ?::jsonb, updated_at = ? WHERE id = ? AND user_id = ?', [
      JSON.stringify(newBreakdown),
      now,
      id,
      userId
    ]);

    // Tạo thông báo xác nhận điều chỉnh H2
    await execute(`
      INSERT INTO notifications (id, user_id, type, title, message, link, is_read, created_at)
      VALUES (?, ?, 'goal_rebalanced', ?, ?, ?, FALSE, ?)
    `, [
      'notif_reb_' + Date.now(),
      userId,
      `✅ Đã xác nhận điều chỉnh kế hoạch 6 tháng cuối (H2): "${goal.title}"`,
      `Chỉ tiêu H2 cập nhật từ ${oldH2Target.toLocaleString('vi-VN')} sang ${newH2Target.toLocaleString('vi-VN')} ${newBreakdown.unit}. Lý do: ${reason.trim()}`,
      `/goals?breakdown=${id}`,
      now
    ]);

    const updated = await queryOne('SELECT * FROM goals WHERE id = ?', [id]);
    updated.milestones = parseJson(updated.milestones, []);
    updated.annual_breakdown = newBreakdown;

    return res.json({
      success: true,
      message: 'Đã hoàn tất điều chỉnh kế hoạch 6 tháng cuối năm (H2) và lưu lịch sử thành công!',
      data: updated
    });
  } catch (err) {
    console.error('Lỗi rebalanceH2:', err);
    return res.status(500).json({ success: false, message: 'Lỗi tái cân bằng 6 tháng cuối.' });
  }
}

// Lấy lịch sử điều chỉnh kế hoạch mục tiêu
async function getGoalAdjustments(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const goal = await queryOne('SELECT id FROM goals WHERE id = ? AND user_id = ?', [id, userId]);
    if (!goal) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy mục tiêu.' });
    }

    const adjustments = await queryAll(
      'SELECT * FROM goal_adjustments WHERE goal_id = ? AND user_id = ? ORDER BY adjusted_at DESC',
      [id, userId]
    );

    return res.json({ success: true, data: adjustments });
  } catch (err) {
    console.error('Lỗi getGoalAdjustments:', err);
    return res.status(500).json({ success: false, message: 'Lỗi tải lịch sử điều chỉnh mục tiêu.' });
  }
}

// Requirement 5: Cập nhật kết quả thực tế cho từng cấp con (Tuần, Tháng, Quý)
// Có cờ aggregateUp (mặc định false để tránh tính trùng dữ liệu theo yêu cầu)
async function updateSubGoalActual(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const {
      nodeId, // e.g. 'w1_m1', 'm1', 'q1', 'h1'
      actual,
      aggregateUp = false
    } = req.body;

    const goal = await queryOne('SELECT * FROM goals WHERE id = ? AND user_id = ?', [id, userId]);
    if (!goal) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy mục tiêu.' });
    }

    if (!goal.annual_breakdown) {
      return res.status(400).json({ success: false, message: 'Mục tiêu chưa có phân rã 1 năm.' });
    }

    const breakdown = parseJson(goal.annual_breakdown, {});
    const newActualVal = Math.max(0, parseFloat(actual) || 0);

    // Cập nhật node cụ thể trong H1 hoặc H2
    let updatedNode = false;

    const traverseAndSet = (stage) => {
      if (!stage || !stage.quarters) return;
      for (const q of stage.quarters) {
        if (q.id === nodeId) {
          q.actual = newActualVal;
          const qm = evaluateStageMetrics(q.target, newActualVal);
          Object.assign(q, {
            completion_rate: qm.completionRate,
            deficit: qm.deficit,
            deficit_rate: qm.deficitRate,
            status: qm.status,
            is_red_alert: qm.isRedAlert,
            color: qm.color,
            status_text: qm.statusText
          });
          updatedNode = true;
          return;
        }
        for (const m of q.months || []) {
          if (m.id === nodeId) {
            m.actual = newActualVal;
            const mm = evaluateStageMetrics(m.target, newActualVal);
            Object.assign(m, {
              completion_rate: mm.completionRate,
              deficit: mm.deficit,
              deficit_rate: mm.deficitRate,
              status: mm.status,
              is_red_alert: mm.isRedAlert,
              color: mm.color,
              status_text: mm.statusText
            });
            updatedNode = true;
            return;
          }
          for (const w of m.weeks || []) {
            if (w.id === nodeId) {
              w.actual = newActualVal;
              const wm = evaluateStageMetrics(w.target, newActualVal);
              Object.assign(w, {
                completion_rate: wm.completionRate,
                deficit: wm.deficit,
                deficit_rate: wm.deficitRate,
                status: wm.status,
                is_red_alert: wm.isRedAlert,
                color: wm.color,
                status_text: wm.statusText
              });
              updatedNode = true;
              return;
            }
          }
        }
      }
    };

    if (nodeId === 'h1') {
      breakdown.h1.actual = newActualVal;
      const hm = evaluateStageMetrics(breakdown.h1.target, newActualVal);
      Object.assign(breakdown.h1, {
        completion_rate: hm.completionRate,
        progress: Math.min(100, Math.round(hm.completionRate)),
        deficit: hm.deficit,
        deficit_rate: hm.deficitRate,
        variance: hm.deficitRate,
        is_red_alert: hm.isRedAlert,
        status: hm.status,
        color: hm.color,
        status_text: hm.statusText
      });
      updatedNode = true;
    } else if (nodeId === 'h2') {
      breakdown.h2.actual = newActualVal;
      const hm = evaluateStageMetrics(breakdown.h2.target, newActualVal);
      Object.assign(breakdown.h2, {
        completion_rate: hm.completionRate,
        progress: Math.min(100, Math.round(hm.completionRate)),
        deficit: hm.deficit,
        deficit_rate: hm.deficitRate,
        is_red_alert: hm.isRedAlert,
        status: hm.status,
        color: hm.color,
        status_text: hm.statusText
      });
      updatedNode = true;
    } else {
      traverseAndSet(breakdown.h1);
      if (!updatedNode) traverseAndSet(breakdown.h2);
    }

    // Nếu người dùng bật aggregateUp: tự động tính tổng cấp con lên cấp cha
    if (aggregateUp) {
      const rollUpStage = (stage) => {
        if (!stage?.quarters) return;
        for (const q of stage.quarters) {
          for (const m of q.months || []) {
            if (m.weeks && m.weeks.length > 0) {
              m.actual = m.weeks.reduce((acc, w) => acc + (parseFloat(w.actual) || 0), 0);
              const mm = evaluateStageMetrics(m.target, m.actual);
              Object.assign(m, {
                completion_rate: mm.completionRate,
                deficit: mm.deficit,
                deficit_rate: mm.deficitRate,
                status: mm.status,
                is_red_alert: mm.isRedAlert,
                color: mm.color,
                status_text: mm.statusText
              });
            }
          }
          q.actual = (q.months || []).reduce((acc, m) => acc + (parseFloat(m.actual) || 0), 0);
          const qm = evaluateStageMetrics(q.target, q.actual);
          Object.assign(q, {
            completion_rate: qm.completionRate,
            deficit: qm.deficit,
            deficit_rate: qm.deficitRate,
            status: qm.status,
            is_red_alert: qm.isRedAlert,
            color: qm.color,
            status_text: qm.statusText
          });
        }
        stage.actual = (stage.quarters || []).reduce((acc, q) => acc + (parseFloat(q.actual) || 0), 0);
        const sm = evaluateStageMetrics(stage.target, stage.actual);
        Object.assign(stage, {
          completion_rate: sm.completionRate,
          progress: Math.min(100, Math.round(sm.completionRate)),
          deficit: sm.deficit,
          deficit_rate: sm.deficitRate,
          is_red_alert: sm.isRedAlert,
          status: sm.status,
          color: sm.color,
          status_text: sm.statusText
        });
      };

      rollUpStage(breakdown.h1);
      rollUpStage(breakdown.h2);
    }

    breakdown.updated_at = new Date().toISOString();

    await execute('UPDATE goals SET annual_breakdown = ?::jsonb, updated_at = ? WHERE id = ? AND user_id = ?', [
      JSON.stringify(breakdown),
      new Date().toISOString(),
      id,
      userId
    ]);

    const updated = await queryOne('SELECT * FROM goals WHERE id = ?', [id]);
    updated.milestones = parseJson(updated.milestones, []);
    updated.annual_breakdown = breakdown;

    return res.json({
      success: true,
      message: 'Đã cập nhật tiến độ mục tiêu thành công!',
      data: updated
    });
  } catch (err) {
    console.error('Lỗi updateSubGoalActual:', err);
    return res.status(500).json({ success: false, message: 'Lỗi cập nhật tiến độ mục tiêu con.' });
  }
}

async function getRedAlertGoals(req, res) {
  try {
    const userId = req.user.id;
    const goals = await queryAll('SELECT * FROM goals WHERE user_id = ? AND annual_breakdown IS NOT NULL', [userId]);

    const alertGoals = goals
      .map(g => ({
        ...g,
        milestones: parseJson(g.milestones, []),
        annual_breakdown: parseJson(g.annual_breakdown, {})
      }))
      .filter(g => g.annual_breakdown?.h1?.is_red_alert);

    return res.json({
      success: true,
      count: alertGoals.length,
      data: alertGoals
    });
  } catch (err) {
    console.error('Lỗi getRedAlertGoals:', err);
    return res.status(500).json({ success: false, message: 'Lỗi kiểm tra mục tiêu báo động đỏ.' });
  }
}

module.exports = {
  getGoals,
  createGoal,
  updateGoal,
  toggleMilestone,
  deleteGoal,
  suggestMilestones,
  evaluateStageMetrics,
  assessH2Feasibility,
  calculateAnnualBreakdown,
  generateAnnualBreakdownEndpoint,
  saveGoalBreakdown,
  rebalanceH2,
  getGoalAdjustments,
  updateSubGoalActual,
  getRedAlertGoals
};
