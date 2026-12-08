import React, { useState, useEffect } from 'react';
import {
  Target,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  DollarSign,
  Briefcase,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Sparkles,
  Zap,
  Info,
  Clock,
  ShieldAlert,
  Save,
  X,
  Layers,
  ArrowRight,
  History,
  Edit3,
  RefreshCw,
  PlusCircle,
  HelpCircle
} from 'lucide-react';
import { api } from '../../services/api';

export default function AnnualBreakdownModal({
  isOpen,
  onClose,
  goal,
  onSaved,
  defaultDomain = 'finance' // 'finance' | 'work'
}) {
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'tree' | 'h2' | 'history' | 'generator'
  const [loading, setLoading] = useState(false);
  const [breakdown, setBreakdown] = useState(null);

  // Generator form state
  const [genTitle, setGenTitle] = useState('');
  const [genTargetType, setGenTargetType] = useState(defaultDomain); // 'finance' | 'work' | 'custom'
  const [genCategoryName, setGenCategoryName] = useState(defaultDomain === 'work' ? 'Sự nghiệp & Công việc' : 'Tài chính & Tiền bạc');
  const [genSubCategory, setGenSubCategory] = useState(defaultDomain === 'work' ? 'Hoàn thành dự án' : 'Tiết kiệm');
  const [genAnnualTarget, setGenAnnualTarget] = useState(defaultDomain === 'work' ? 24 : 120000000);
  const [genUnit, setGenUnit] = useState(defaultDomain === 'work' ? 'Dự án' : 'VNĐ');
  const [genH1Actual, setGenH1Actual] = useState(defaultDomain === 'work' ? 7 : 38000000);
  const [genStrategy, setGenStrategy] = useState('compensate');

  // Interactive quick tester state
  const [testH1Actual, setTestH1Actual] = useState('');
  const [testH2Actual, setTestH2Actual] = useState('');

  // H2 adjustment state
  const [h2Strategy, setH2Strategy] = useState('compensate');
  const [h2CustomTarget, setH2CustomTarget] = useState('');
  const [h2AdjustmentReason, setH2AdjustmentReason] = useState('');
  const [adjustmentHistory, setAdjustmentHistory] = useState([]);

  // Sub-goal inline edit state
  const [editingNodeId, setEditingNodeId] = useState(null);
  const [editingNodeActual, setEditingNodeActual] = useState('');
  const [autoAggregate, setAutoAggregate] = useState(false);

  // Tree accordion state
  const [expandedQuarters, setExpandedQuarters] = useState({
    q1: true,
    q2: true,
    q3: true,
    q4: true
  });
  const [expandedMonths, setExpandedMonths] = useState({});

  const generatePreviewBreakdown = async (params) => {
    try {
      setLoading(true);
      const res = await api.post('/goals/generate-breakdown', {
        annualTarget: params.annualTarget,
        unit: params.unit,
        targetType: params.targetType,
        categoryName: params.categoryName,
        h1Actual: params.h1Actual,
        year: 2026,
        strategy: params.strategy || 'compensate'
      });
      if (res.success && res.data) {
        setBreakdown(res.data);
        setTestH1Actual(params.h1Actual);
        setTestH2Actual(res.data.h2?.actual || 0);
        setAdjustmentHistory(res.data.adjustment_history || []);
        setActiveTab('overview');
      }
    } catch (err) {
      console.warn('Lỗi auto-generate preview breakdown:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    if (goal && goal.annual_breakdown) {
      const raw = goal.annual_breakdown;
      const b = typeof raw === 'string' ? JSON.parse(raw) : raw;
      setBreakdown(b);
      setTestH1Actual(b.h1?.actual || 0);
      setTestH2Actual(b.h2?.actual || 0);
      setAdjustmentHistory(b.adjustment_history || []);
      setH2Strategy(b.rebalance_strategy || 'compensate');
      setGenTargetType(b.target_type || defaultDomain);
      setActiveTab('overview');
    } else {
      const isWork = defaultDomain === 'work' || (goal?.category || '').toLowerCase().includes('công việc') || (goal?.category || '').toLowerCase().includes('sự nghiệp');
      const title = goal?.title || (isWork ? 'Kế hoạch công việc 1 năm (Dự án & OKRs)' : 'Kế hoạch tài chính 1 năm (Tích lũy & Ngân sách)');
      const targetType = isWork ? 'work' : 'finance';
      const categoryName = goal?.category || (isWork ? 'Sự nghiệp & Công việc' : 'Tài chính & Tiền bạc');
      const subCategory = isWork ? 'Hoàn thành dự án' : 'Tiết kiệm';
      const unit = isWork ? 'Dự án' : 'VNĐ';
      const annualTarget = isWork ? 24 : 120000000;
      const h1Actual = isWork ? 7 : 38000000;

      setGenTitle(title);
      setGenTargetType(targetType);
      setGenCategoryName(categoryName);
      setGenSubCategory(subCategory);
      setGenUnit(unit);
      setGenAnnualTarget(annualTarget);
      setGenH1Actual(h1Actual);

      generatePreviewBreakdown({
        annualTarget,
        unit,
        targetType,
        categoryName,
        h1Actual,
        strategy: 'compensate'
      });
    }
  }, [isOpen, goal, defaultDomain]);

  if (!isOpen) return null;

  const toggleQuarter = (qId) => {
    setExpandedQuarters(prev => ({ ...prev, [qId]: !prev[qId] }));
  };

  const toggleMonth = (mId) => {
    setExpandedMonths(prev => ({ ...prev, [mId]: !prev[mId] }));
  };

  const formatNumber = (num, unit = '') => {
    if (num === null || num === undefined) return '0';
    return Number(num).toLocaleString('vi-VN') + (unit ? ` ${unit}` : '');
  };

  // Generate breakdown using backend
  const handleGenerateBreakdown = async (e) => {
    if (e) e.preventDefault();
    try {
      setLoading(true);
      const res = await api.post('/goals/generate-breakdown', {
        annualTarget: genAnnualTarget,
        unit: genUnit,
        targetType: genTargetType,
        categoryName: genCategoryName,
        h1Actual: genH1Actual,
        year: 2026,
        strategy: genStrategy
      });

      if (res.success && res.data) {
        setBreakdown(res.data);
        setTestH1Actual(genH1Actual);
        setAdjustmentHistory(res.data.adjustment_history || []);
        setActiveTab('overview');
      }
    } catch (err) {
      alert(err.message || 'Lỗi tạo phân rã 1 năm.');
    } finally {
      setLoading(false);
    }
  };

  // Interactive H1 actual adjuster (simulates live 30% check)
  const handleRecalculateH1Actual = (newActualVal) => {
    const val = Math.max(0, parseFloat(newActualVal) || 0);
    setTestH1Actual(val);

    if (!breakdown) return;

    const targetH1 = breakdown.h1.target;
    const minThreshold = parseFloat((targetH1 * 0.7).toFixed(2));
    const completionRate = targetH1 > 0 ? parseFloat(((val / targetH1) * 100).toFixed(2)) : 0;
    const deficit = val < targetH1 ? targetH1 - val : 0;
    const deficitRate = targetH1 > 0 && val < targetH1 ? parseFloat((((targetH1 - val) / targetH1) * 100).toFixed(2)) : 0;

    // Rule 3: Exact 70% threshold
    const isRedAlert = val < minThreshold;
    const status = val >= targetH1 ? 'ACHIEVED' : (val >= minThreshold ? 'WARNING' : 'RED_ALERT');

    const h2Original = breakdown.h2.original_target || Math.round(breakdown.annual_target / 2);
    const proposedH2Compensate = Math.max(0, breakdown.annual_target - val);
    const h2Adjusted = isRedAlert && breakdown.rebalance_strategy === 'compensate'
      ? proposedH2Compensate
      : h2Original;

    // Update quarters in H2
    const q3Target = Math.round(h2Adjusted / 2);
    const q4Target = h2Adjusted - q3Target;

    const updateQuarter = (q, newTarget) => {
      const mTarget = Math.round(newTarget / 3);
      const months = (q.months || []).map((m, idx) => {
        const curMTarget = idx === 2 ? newTarget - (mTarget * 2) : mTarget;
        const wTarget = Math.round(curMTarget / 4);
        const weeks = (m.weeks || []).map((w, wIdx) => ({
          ...w,
          target: wIdx === 3 ? curMTarget - (wTarget * 3) : wTarget
        }));
        return {
          ...m,
          target: curMTarget,
          weeks
        };
      });
      return {
        ...q,
        target: newTarget,
        months
      };
    };

    setBreakdown(prev => ({
      ...prev,
      h1: {
        ...prev.h1,
        actual: val,
        min_threshold: minThreshold,
        completion_rate: completionRate,
        progress: Math.min(100, Math.round(completionRate)),
        deficit,
        deficit_rate: deficitRate,
        variance: deficitRate,
        is_red_alert: isRedAlert,
        status,
        color: status === 'ACHIEVED' ? 'green' : (status === 'WARNING' ? 'orange' : 'red'),
        status_text: isRedAlert
          ? `🚨 BÁO ĐỘNG ĐỎ: Sai lệch không đạt vượt quá 30% (${completionRate}%, hụt ${deficitRate}%)`
          : (status === 'WARNING'
              ? `Chưa đạt chỉ tiêu (${completionRate}%, sai lệch ${deficitRate}% <= 30%)`
              : 'Đã đạt chỉ tiêu (100%+)')
      },
      h2: {
        ...prev.h2,
        adjusted_target: h2Adjusted,
        target: h2Adjusted,
        proposed_target: proposedH2Compensate,
        is_rebalanced: isRedAlert,
        rebalance_note: isRedAlert
          ? `🚨 BÁO ĐỘNG ĐỎ (Sai lệch H1 ${deficitRate}% > 30%): Đề xuất dồn bù ${deficit.toLocaleString('vi-VN')} ${prev.unit} sang H2.`
          : `H1 đạt ${completionRate}% (trong ngưỡng kiểm soát sai lệch <= 30%).`,
        quarters: [
          updateQuarter(prev.h2.quarters[0], q3Target),
          updateQuarter(prev.h2.quarters[1], q4Target)
        ]
      }
    }));
  };

  // Interactive H2 actual adjuster (simulates live 30% check for 6 months last)
  const handleRecalculateH2Actual = (newActualVal) => {
    const val = Math.max(0, parseFloat(newActualVal) || 0);
    setTestH2Actual(val);

    if (!breakdown) return;

    const targetH2 = breakdown.h2.target || breakdown.h2.adjusted_target || breakdown.h2.original_target || 0;
    const minThreshold = parseFloat((targetH2 * 0.7).toFixed(2));
    const completionRate = targetH2 > 0 ? parseFloat(((val / targetH2) * 100).toFixed(2)) : 0;
    const deficit = val < targetH2 ? targetH2 - val : 0;
    const deficitRate = targetH2 > 0 && val < targetH2 ? parseFloat((((targetH2 - val) / targetH2) * 100).toFixed(2)) : 0;

    const isH2RedAlert = val < minThreshold;
    const status = val >= targetH2 ? 'ACHIEVED' : (val >= minThreshold ? 'WARNING' : 'RED_ALERT');

    setBreakdown(prev => ({
      ...prev,
      h2: {
        ...prev.h2,
        actual: val,
        min_threshold: minThreshold,
        completion_rate: completionRate,
        progress: Math.min(100, Math.round(completionRate)),
        deficit,
        deficit_rate: deficitRate,
        is_red_alert: isH2RedAlert,
        status,
        color: status === 'ACHIEVED' ? 'green' : (status === 'WARNING' ? 'orange' : 'red'),
        status_text: isH2RedAlert
          ? `🚨 BÁO ĐỘNG ĐỎ H2: Sai lệch không đạt vượt quá 30% (${completionRate}%, hụt ${deficitRate}%)`
          : (status === 'WARNING'
              ? `H2 Chưa đạt chỉ tiêu (${completionRate}%, sai lệch ${deficitRate}% <= 30%)`
              : 'H2 Đã đạt chỉ tiêu (100%+)')
      }
    }));
  };

  // Confirm H2 Adjustment with Reason & Audit Log (Requirement 4)
  const handleConfirmH2Adjustment = async () => {
    if (!breakdown) return;

    const reason = h2AdjustmentReason.trim() ||
      (breakdown.h1.is_red_alert
        ? `Tái cân bằng do 6 tháng đầu hụt ${breakdown.h1.deficit_rate}% (vượt ngưỡng 30% cho phép)`
        : 'Điều chỉnh kế hoạch định kỳ cho 6 tháng cuối năm');

    if (goal && goal.id) {
      try {
        setLoading(true);
        const res = await api.post(`/goals/${goal.id}/rebalance-h2`, {
          strategy: h2Strategy,
          customH2Target: h2Strategy === 'custom' ? parseFloat(h2CustomTarget) || 0 : null,
          reason
        });

        if (res.success && res.data) {
          setBreakdown(res.data.annual_breakdown);
          setAdjustmentHistory(res.data.annual_breakdown.adjustment_history || []);
          if (onSaved) onSaved(res.data);
          alert('✅ Đã xác nhận điều chỉnh kế hoạch 6 tháng cuối (H2) và lưu lịch sử thành công!');
          setActiveTab('overview');
        }
      } catch (err) {
        alert(err.message || 'Lỗi điều chỉnh kế hoạch H2.');
      } finally {
        setLoading(false);
      }
    } else {
      // Offline local mode
      const oldH2Target = breakdown.h2.target;
      let newH2Target = oldH2Target;
      if (h2Strategy === 'compensate') {
        newH2Target = breakdown.h2.proposed_target || (breakdown.h2.original_target + breakdown.h1.deficit);
      } else if (h2Strategy === 'realistic') {
        newH2Target = breakdown.h2.original_target;
      } else if (h2Strategy === 'custom') {
        newH2Target = parseFloat(h2CustomTarget) || oldH2Target;
      }

      const newHistoryItem = {
        id: 'adj_local_' + Date.now(),
        stage: 'H2 (6 tháng cuối năm)',
        old_target: oldH2Target,
        new_target: newH2Target,
        deficit: breakdown.h1.deficit || 0,
        variance: breakdown.h1.deficit_rate || 0,
        reason,
        feasibility_note: `Chiến lược: ${h2Strategy}`,
        strategy: h2Strategy,
        adjusted_at: new Date().toISOString()
      };

      setAdjustmentHistory(prev => [newHistoryItem, ...prev]);
      setBreakdown(prev => ({
        ...prev,
        h2: {
          ...prev.h2,
          target: newH2Target,
          adjusted_target: newH2Target,
          is_rebalanced: true
        },
        adjustment_history: [newHistoryItem, ...(prev.adjustment_history || [])]
      }));
      alert('✅ Đã cập nhật kế hoạch H2!');
      setActiveTab('overview');
    }
  };

  // Inline Sub-Goal actual updater (Requirement 5)
  const handleSaveSubGoalActual = async (nodeId) => {
    const val = Math.max(0, parseFloat(editingNodeActual) || 0);

    if (goal && goal.id) {
      try {
        setLoading(true);
        const res = await api.patch(`/goals/${goal.id}/sub-goal`, {
          nodeId,
          actual: val,
          aggregateUp: autoAggregate
        });
        if (res.success && res.data) {
          setBreakdown(res.data.annual_breakdown);
          if (onSaved) onSaved(res.data);
          setEditingNodeId(null);
        }
      } catch (err) {
        alert(err.message || 'Lỗi cập nhật tiến độ mục tiêu con.');
      } finally {
        setLoading(false);
      }
    } else {
      // Local breakdown update
      setEditingNodeId(null);
    }
  };

  // Save whole breakdown to Goal in DB
  const handleSaveToGoal = async () => {
    if (!breakdown) return;

    try {
      setLoading(true);
      let savedGoal = null;
      if (goal && goal.id) {
        const res = await api.post(`/goals/${goal.id}/breakdown`, { breakdown });
        if (res.success) savedGoal = res.data;
      } else {
        const res = await api.post('/goals', {
          title: genTitle || 'Mục tiêu 1 năm',
          category: genCategoryName,
          timeframe: 'year',
          priority: breakdown.h1?.is_red_alert ? 'urgent' : 'high',
          annual_breakdown: breakdown,
          progress: breakdown.h1?.progress ? Math.round(breakdown.h1.progress / 2) : 0,
          target_date: '2026-12-31'
        });
        if (res.success) savedGoal = res.data;
      }

      if (onSaved && savedGoal) onSaved(savedGoal);
      onClose();
    } catch (err) {
      alert(err.message || 'Lỗi lưu phân rã mục tiêu.');
    } finally {
      setLoading(false);
    }
  };

  const isRedAlert = breakdown?.h1?.is_red_alert;
  const h1Status = breakdown?.h1?.status || 'PENDING';
  const varianceVal = breakdown?.h1?.deficit_rate !== undefined ? breakdown.h1.deficit_rate : (breakdown?.h1?.variance || 0);
  const deficitVal = breakdown?.h1?.deficit || 0;
  const h1Target = breakdown?.h1?.target || 0;
  const minThreshold70 = breakdown?.h1?.min_threshold || (h1Target * 0.7);

  // Status badge renderer helper (Green, Orange, Red)
  const renderStatusBadge = (nodeStatus, completionRate, isAlert) => {
    if (isAlert || nodeStatus === 'RED_ALERT') {
      return (
        <span className="badge badge-red" style={{ fontSize: '0.72rem', padding: '3px 8px' }}>
          🚨 Báo động đỏ (&lt; 70%)
        </span>
      );
    }
    if (nodeStatus === 'ACHIEVED') {
      return (
        <span className="badge badge-green" style={{ fontSize: '0.72rem', padding: '3px 8px' }}>
          ✓ Đạt ({completionRate}%)
        </span>
      );
    }
    if (nodeStatus === 'WARNING') {
      return (
        <span className="badge badge-orange" style={{ fontSize: '0.72rem', padding: '3px 8px' }}>
          ⚠️ Chưa đạt ({completionRate}%)
        </span>
      );
    }
    return (
      <span className="badge" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-muted)', fontSize: '0.72rem' }}>
        Chưa bắt đầu
      </span>
    );
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 2100 }}>
      <div
        className="modal-content modal-content-wide"
        onClick={(e) => e.stopPropagation()}
        style={{
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '94vh',
          overflow: 'hidden',
          padding: 0
        }}
      >
        {/* Modal Header */}
        <div className="modal-header" style={{
          backgroundColor: isRedAlert ? 'rgba(239, 68, 68, 0.08)' : 'var(--bg-secondary)',
          borderBottom: isRedAlert ? '2px solid var(--danger)' : '1px solid var(--border-color)',
          padding: '16px 20px',
          flexShrink: 0
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              backgroundColor: isRedAlert ? 'var(--danger-light)' : 'var(--primary-light)',
              color: isRedAlert ? 'var(--danger)' : 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              {isRedAlert ? <ShieldAlert size={24} className="red-pulse" /> : <Target size={24} />}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  Phân Rã Mục Tiêu 1 Năm
                </h3>
                {isRedAlert ? (
                  <span className="badge badge-red" style={{ fontWeight: 800, fontSize: '0.72rem', padding: '2px 6px' }}>
                    🚨 Báo động đỏ (Lệch {varianceVal}%)
                  </span>
                ) : h1Status === 'WARNING' ? (
                  <span className="badge badge-orange" style={{ fontWeight: 700, fontSize: '0.72rem', padding: '2px 6px' }}>
                    ⚠️ Cảnh báo ({breakdown?.h1?.completion_rate}%)
                  </span>
                ) : breakdown ? (
                  <span className="badge badge-green" style={{ fontSize: '0.72rem', padding: '2px 6px' }}>
                    ✓ Đạt ({breakdown?.h1?.completion_rate}%)
                  </span>
                ) : null}
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '2px 0 0 0' }}>
                {goal ? goal.title : genTitle} • 1 Năm &rarr; H1/H2 &rarr; Quý &rarr; Tháng &rarr; Tuần
              </p>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-icon btn-secondary btn-sm"
            onClick={onClose}
            style={{ width: '32px', height: '32px', minWidth: '32px', minHeight: '32px', padding: 0 }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div style={{
          display: 'flex',
          borderBottom: '1px solid var(--border-color)',
          backgroundColor: 'var(--bg-tertiary)',
          padding: '4px 12px 0',
          gap: '4px',
          overflowX: 'auto',
          flexShrink: 0
        }}>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'overview' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ borderRadius: '6px 6px 0 0', minHeight: '30px', fontSize: '0.76rem', padding: '4px 10px' }}
            onClick={() => setActiveTab('overview')}
            disabled={!breakdown}
          >
            📊 Tổng quan
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'tree' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ borderRadius: '6px 6px 0 0', minHeight: '30px', fontSize: '0.76rem', padding: '4px 10px' }}
            onClick={() => setActiveTab('tree')}
            disabled={!breakdown}
          >
            🌳 Cây mục tiêu
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'h2' ? (isRedAlert ? 'btn-danger' : 'btn-primary') : 'btn-secondary'}`}
            style={{
              borderRadius: '6px 6px 0 0',
              minHeight: '30px',
              fontSize: '0.76rem',
              padding: '4px 10px',
              backgroundColor: activeTab === 'h2' && isRedAlert ? 'var(--danger)' : undefined,
              borderColor: activeTab === 'h2' && isRedAlert ? 'var(--danger)' : undefined
            }}
            onClick={() => setActiveTab('h2')}
            disabled={!breakdown}
          >
            🚀 Cân bằng H2
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'history' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ borderRadius: '6px 6px 0 0', minHeight: '30px', fontSize: '0.76rem', padding: '4px 10px' }}
            onClick={() => setActiveTab('history')}
            disabled={!breakdown}
          >
            📜 Lịch sử {adjustmentHistory.length > 0 && `(${adjustmentHistory.length})`}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'generator' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ borderRadius: '6px 6px 0 0', minHeight: '30px', fontSize: '0.76rem', padding: '4px 10px', marginLeft: 'auto' }}
            onClick={() => setActiveTab('generator')}
          >
            ⚡ Thiết lập
          </button>
        </div>

        {/* Modal Body */}
        <div className="modal-body" style={{ flex: '1 1 auto', overflowY: 'auto', padding: '18px 20px' }}>
          {/* ============================================================ */}
          {/* TAB 1: OVERVIEW & RED ALERT */}
          {/* ============================================================ */}
          {activeTab === 'overview' && breakdown && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Emergency Red Alert Callout Banner */}
              {isRedAlert ? (
                <div className="red-alert-card" style={{
                  padding: '16px 18px',
                  borderRadius: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                    <div style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '10px',
                      backgroundColor: 'var(--danger)',
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <AlertTriangle size={24} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span>BÁO ĐỘNG ĐỎ: CHỈ TIÊU 6 THÁNG ĐẦU (H1) KHÔNG ĐẠT VƯỢT QUÁ 30%</span>
                      </div>
                      <p style={{ fontSize: '0.86rem', color: 'var(--text-primary)', marginTop: '4px', lineHeight: 1.5 }}>
                        Quy tắc hệ thống: <strong>Mức không đạt chỉ tiêu tối đa cho phép là 30%</strong> so với kế hoạch.
                        Ngưỡng tối thiểu 70% là <strong>{formatNumber(minThreshold70, breakdown.unit)}</strong>.
                        Thực tế 6 tháng đầu mới đạt <strong>{formatNumber(breakdown.h1.actual, breakdown.unit)}</strong> ({breakdown.h1.completion_rate}%),
                        thiếu hụt <strong>{formatNumber(deficitVal, breakdown.unit)}</strong> (Mức sai lệch: <strong>{varianceVal}%</strong>).
                      </p>
                      <div style={{
                        marginTop: '8px',
                        padding: '10px 12px',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(239, 68, 68, 0.12)',
                        borderLeft: '4px solid var(--danger)',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        color: 'var(--danger)'
                      }}>
                        💡 CƠ CHẾ ĐIỀU CHỈNH 6 THÁNG SAU (H2): Hệ thống đề xuất dồn phần thiếu hụt ({formatNumber(deficitVal, breakdown.unit)}) sang H2 hoặc điều chỉnh kỳ vọng cả năm. Hệ thống không tự ý thay đổi khi bạn chưa xác nhận.
                      </div>
                    </div>
                  </div>

                  {/* Immediate Action Buttons for Red Alert */}
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', paddingTop: '8px', borderTop: '1px dashed rgba(239, 68, 68, 0.3)' }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => {
                        setH2Strategy('compensate');
                        setActiveTab('h2');
                      }}
                      style={{
                        backgroundColor: 'var(--danger)',
                        borderColor: 'var(--danger)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <Zap size={15} />
                      <span>Xem Đề Xuất Dồn Bù Sang H2 (+{formatNumber(deficitVal, breakdown.unit)})</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      onClick={() => {
                        setH2Strategy('realistic');
                        setActiveTab('h2');
                      }}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                    >
                      <RotateCcw size={15} />
                      <span>Tái Cơ Sở Thực Tế (Giữ H2 An Toàn)</span>
                    </button>
                  </div>
                </div>
              ) : h1Status === 'WARNING' ? (
                <div style={{
                  padding: '14px 18px',
                  borderRadius: '12px',
                  backgroundColor: 'rgba(245, 158, 11, 0.12)',
                  border: '1px solid #f59e0b',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px'
                }}>
                  <AlertTriangle size={24} color="#d97706" style={{ flexShrink: 0 }} />
                  <div>
                    <div style={{ fontWeight: 800, color: '#b45309', fontSize: '0.92rem' }}>
                      CẢNH BÁO: CHƯA ĐẠT CHỈ TIÊU 6 THÁNG ĐẦU ({breakdown.h1.completion_rate}%)
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      Thực tế đạt {formatNumber(breakdown.h1.actual, breakdown.unit)} (tỷ lệ không đạt là {varianceVal}%, nằm trong mức sai lệch tối đa 30% cho phép).
                      Chưa kích hoạt báo động đỏ vì vẫn đạt từ ngưỡng 70% trở lên.
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{
                  padding: '14px 18px',
                  borderRadius: '12px',
                  backgroundColor: 'var(--success-light)',
                  border: '1px solid var(--success)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px'
                }}>
                  <CheckCircle2 size={24} color="var(--success)" style={{ flexShrink: 0 }} />
                  <div>
                    <div style={{ fontWeight: 800, color: 'var(--success)', fontSize: '0.92rem' }}>
                      XUẤT SẮC: KẾ HOẠCH ĐÃ ĐẠT CHỈ TIÊU ({breakdown.h1.completion_rate}%)
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      Thực tế 6 tháng đầu đạt {formatNumber(breakdown.h1.actual, breakdown.unit)} / {formatNumber(breakdown.h1.target, breakdown.unit)}. Tiến độ rất tốt!
                    </div>
                  </div>
                </div>
              )}

              {/* 3 Metric Cards: 1 Year vs H1 vs H2 */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
                {/* 1. Year Card */}
                <div className="card" style={{ padding: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                      CHỈ TIÊU CẢ NĂM (12 THÁNG)
                    </span>
                    <Target size={18} color="var(--purple)" />
                  </div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                    {formatNumber(breakdown.annual_target, breakdown.unit)}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '6px' }}>
                    Lĩnh vực: <strong>{breakdown.category_name || (breakdown.target_type === 'finance' ? 'Tài chính' : 'Công việc')}</strong>
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    Ngưỡng sai lệch tối đa: <strong>30%</strong> (Ngưỡng 70%)
                  </div>
                </div>

                {/* 2. H1 Card */}
                <div className="card" style={{
                  padding: '16px',
                  borderColor: isRedAlert ? 'var(--danger)' : (h1Status === 'WARNING' ? '#f59e0b' : undefined),
                  backgroundColor: isRedAlert ? 'rgba(239, 68, 68, 0.03)' : undefined
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '0.74rem', fontWeight: 700, color: isRedAlert ? 'var(--danger)' : 'var(--text-muted)', textTransform: 'uppercase' }}>
                      6 THÁNG ĐẦU (H1: T1 - T6)
                    </span>
                    {renderStatusBadge(h1Status, breakdown.h1.completion_rate, isRedAlert)}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <div style={{ fontSize: '1.35rem', fontWeight: 800, color: isRedAlert ? 'var(--danger)' : (h1Status === 'WARNING' ? '#d97706' : 'var(--primary)') }}>
                      {formatNumber(breakdown.h1.actual, breakdown.unit)}
                    </div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      / {formatNumber(breakdown.h1.target, breakdown.unit)}
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div style={{ height: '6px', backgroundColor: 'var(--border-color)', borderRadius: '99px', overflow: 'hidden', margin: '8px 0 6px' }}>
                    <div style={{
                      height: '100%',
                      width: `${breakdown.h1.progress}%`,
                      backgroundColor: isRedAlert ? 'var(--danger)' : (h1Status === 'WARNING' ? '#f59e0b' : 'var(--success)'),
                      borderRadius: '99px'
                    }} />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem' }}>
                    <span>Ngưỡng 70%: <strong>{formatNumber(minThreshold70, breakdown.unit)}</strong></span>
                    <span style={{ color: isRedAlert ? 'var(--danger)' : (h1Status === 'WARNING' ? '#b45309' : 'var(--success)'), fontWeight: 700 }}>
                      Hụt: {varianceVal}% {isRedAlert ? '(> 30%!)' : '(<= 30%)'}
                    </span>
                  </div>
                </div>

                {/* 3. H2 Card */}
                <div className="card" style={{ padding: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                      6 THÁNG CUỐI (H2: T7 - T12)
                    </span>
                    <TrendingUp size={18} color="var(--primary)" />
                  </div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--primary)' }}>
                    {formatNumber(breakdown.h2.target || breakdown.h2.adjusted_target, breakdown.unit)}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '6px' }}>
                    Chỉ tiêu gốc: <strong>{formatNumber(breakdown.h2.original_target, breakdown.unit)}</strong>
                  </div>
                  {breakdown.h2.is_rebalanced && (
                    <div style={{ fontSize: '0.74rem', color: 'var(--primary)', fontWeight: 700, marginTop: '2px' }}>
                      ✓ Kế hoạch H2 đã được cập nhật
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Interactive Tester: Testing 30% Variance & 70% Threshold Rule for BOTH H1 and H2 */}
              <div className="card" style={{ padding: '16px 18px', backgroundColor: 'var(--bg-card)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                  <div>
                    <div style={{ fontSize: '0.92rem', fontWeight: 800 }}>
                      🧪 Công Cụ Kiểm Thử Trực Quan Quy Tắc Sai Lệch 30% (6 Tháng Đầu & Cuối)
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      Quy tắc bắt buộc: Mức không đạt chỉ tiêu tối đa cho phép là 30%. Nếu hụt &gt; 30% (tức đạt &lt; 70%) ở H1 hoặc H2 sẽ kích hoạt ngay 🚨 Báo Động Đỏ!
                    </div>
                  </div>
                </div>

                {/* H1 Simulator */}
                <div style={{ padding: '12px', borderRadius: '8px', backgroundColor: 'var(--bg-tertiary)', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.84rem' }}>1. Mô phỏng Thực Tế 6 Tháng Đầu (H1):</span>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() => handleRecalculateH1Actual(breakdown.h1.target * 0.58)}
                        style={{ fontSize: '0.72rem', padding: '3px 8px' }}
                      >
                        Thử 58% (🚨 Báo động đỏ H1)
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() => handleRecalculateH1Actual(breakdown.h1.target * 0.70)}
                        style={{ fontSize: '0.72rem', padding: '3px 8px' }}
                      >
                        Thử Đúng 70% (⚠️ Cảnh báo)
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() => handleRecalculateH1Actual(breakdown.h1.target * 0.75)}
                        style={{ fontSize: '0.72rem', padding: '3px 8px' }}
                      >
                        Thử 75% (⚠️ Cảnh báo)
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() => handleRecalculateH1Actual(breakdown.h1.target * 1.05)}
                        style={{ fontSize: '0.72rem', padding: '3px 8px' }}
                      >
                        Thử 105% (✓ Đạt H1)
                      </button>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <input
                      type="number"
                      className="form-input"
                      value={testH1Actual}
                      onChange={(e) => handleRecalculateH1Actual(e.target.value)}
                      style={{ maxWidth: '180px' }}
                      placeholder="Nhập số thực tế H1..."
                    />
                    <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{breakdown.unit}</span>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      Chỉ tiêu: <strong>{formatNumber(breakdown.h1.target, breakdown.unit)}</strong> • Ngưỡng 70%: <strong>{formatNumber(minThreshold70, breakdown.unit)}</strong>
                    </div>
                  </div>
                </div>

                {/* H2 Simulator */}
                <div style={{ padding: '12px', borderRadius: '8px', backgroundColor: 'var(--bg-tertiary)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.84rem' }}>2. Mô phỏng Thực Tế 6 Tháng Cuối (H2):</span>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() => handleRecalculateH2Actual((breakdown.h2.target || breakdown.h2.original_target) * 0.55)}
                        style={{ fontSize: '0.72rem', padding: '3px 8px' }}
                      >
                        Thử 55% (🚨 Báo động đỏ H2)
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() => handleRecalculateH2Actual((breakdown.h2.target || breakdown.h2.original_target) * 0.70)}
                        style={{ fontSize: '0.72rem', padding: '3px 8px' }}
                      >
                        Thử Đúng 70% (⚠️ Cảnh báo)
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() => handleRecalculateH2Actual((breakdown.h2.target || breakdown.h2.original_target) * 1.0)}
                        style={{ fontSize: '0.72rem', padding: '3px 8px' }}
                      >
                        Thử 100% (✓ Đạt H2)
                      </button>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <input
                      type="number"
                      className="form-input"
                      value={testH2Actual}
                      onChange={(e) => handleRecalculateH2Actual(e.target.value)}
                      style={{ maxWidth: '180px' }}
                      placeholder="Nhập số thực tế H2..."
                    />
                    <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{breakdown.unit}</span>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      Chỉ tiêu H2: <strong>{formatNumber(breakdown.h2.target || breakdown.h2.adjusted_target || breakdown.h2.original_target, breakdown.unit)}</strong> • 
                      Trạng thái H2: <strong style={{ color: breakdown.h2?.is_red_alert ? 'var(--danger)' : breakdown.h2?.status === 'WARNING' ? '#d97706' : 'var(--success)' }}>
                        {breakdown.h2?.is_red_alert ? `🚨 Báo Động Đỏ (${breakdown.h2.completion_rate}%, lệch > 30%)` : breakdown.h2?.status === 'WARNING' ? `⚠️ Cảnh Báo (${breakdown.h2.completion_rate}%)` : (breakdown.h2?.actual > 0 ? `✓ Đạt (${breakdown.h2.completion_rate}%)` : 'Chưa nhập')}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================ */}
          {/* TAB 2: HIERARCHICAL TREE VIEW (YEAR -> 6M -> 3M -> M -> W)  */}
          {/* ============================================================ */}
          {activeTab === 'tree' && breakdown && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
                padding: '12px 16px',
                backgroundColor: 'var(--bg-tertiary)',
                borderRadius: '10px'
              }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.92rem' }}>
                    🌳 Cây Phân Cấp Mục Tiêu: 1 Năm &rarr; 6 Tháng &rarr; 3 Tháng (Quý) &rarr; Tháng &rarr; Tuần
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    Nhập và theo dõi kết quả thực tế ở từng cấp độ để phát hiện nguy cơ sớm
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <label style={{ fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={autoAggregate}
                      onChange={(e) => setAutoAggregate(e.target.checked)}
                    />
                    <span>Tự động cộng dồn Tuần &rarr; Tháng &rarr; Quý</span>
                  </label>
                  <span title="Mặc định tắt để tránh tính trùng dữ liệu theo yêu cầu 5">
                    <HelpCircle size={15} color="var(--text-muted)" />
                  </span>
                </div>
              </div>

              {/* Tree Container */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* ROOT: YEAR */}
                <div className="card" style={{ padding: '14px 16px', borderLeft: '5px solid var(--purple)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span className="badge badge-primary">MỤC TIÊU NĂM</span>
                        <span style={{ fontWeight: 800, fontSize: '1rem' }}>{goal ? goal.title : genTitle}</span>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                        Chỉ tiêu cả năm: <strong>{formatNumber(breakdown.annual_target, breakdown.unit)}</strong> • Thực tế tổng: <strong>{formatNumber((breakdown.h1?.actual || 0) + (breakdown.h2?.actual || 0), breakdown.unit)}</strong>
                      </div>
                    </div>
                  </div>

                  {/* BRANCH: H1 & H2 */}
                  <div className="tree-branch" style={{ marginTop: '14px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {/* H1 Node */}
                    <div className="card tree-node-item" style={{
                      padding: '12px 14px',
                      borderLeft: `4px solid ${isRedAlert ? 'var(--danger)' : (h1Status === 'WARNING' ? '#f59e0b' : 'var(--primary)')}`,
                      backgroundColor: isRedAlert ? 'rgba(239, 68, 68, 0.02)' : undefined
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontWeight: 800, fontSize: '0.9rem' }}>🌱 {breakdown.h1.name}</span>
                            <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>({breakdown.h1.period})</span>
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                            Chỉ tiêu: <strong>{formatNumber(breakdown.h1.target, breakdown.unit)}</strong> •
                            Ngưỡng tối thiểu 70%: <strong>{formatNumber(minThreshold70, breakdown.unit)}</strong> •
                            Thực tế: <strong>{formatNumber(breakdown.h1.actual, breakdown.unit)}</strong>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          {renderStatusBadge(h1Status, breakdown.h1.completion_rate, isRedAlert)}
                          {editingNodeId === 'h1' ? (
                            <div style={{ display: 'flex', gap: '4px' }}>
                              <input
                                type="number"
                                className="form-input"
                                value={editingNodeActual}
                                onChange={(e) => setEditingNodeActual(e.target.value)}
                                style={{ width: '120px', padding: '2px 6px', fontSize: '0.8rem' }}
                              />
                              <button
                                type="button"
                                className="btn btn-sm btn-primary"
                                onClick={() => handleSaveSubGoalActual('h1')}
                                style={{ padding: '2px 8px' }}
                              >
                                Lưu
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-sm btn-secondary"
                              onClick={() => {
                                setEditingNodeId('h1');
                                setEditingNodeActual(breakdown.h1.actual);
                              }}
                              style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                            >
                              <Edit3 size={12} /> Cập nhật
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Quarters in H1 */}
                      <div className="tree-branch" style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {breakdown.h1.quarters.map((q) => {
                          const isQExpanded = expandedQuarters[q.id];
                          return (
                            <div key={q.id} className="card tree-node-item" style={{ padding: '10px 12px', backgroundColor: 'var(--bg-tertiary)' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={() => toggleQuarter(q.id)}>
                                <div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <span style={{ fontWeight: 800, fontSize: '0.86rem' }}>📊 {q.name}</span>
                                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>({q.period})</span>
                                  </div>
                                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                                    Chỉ tiêu: <strong>{formatNumber(q.target, breakdown.unit)}</strong> • Thực tế: <strong>{formatNumber(q.actual, breakdown.unit)}</strong>
                                  </div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }} onClick={(e) => e.stopPropagation()}>
                                  {renderStatusBadge(q.status, q.completion_rate, q.is_red_alert)}
                                  {editingNodeId === q.id ? (
                                    <div style={{ display: 'flex', gap: '4px' }}>
                                      <input
                                        type="number"
                                        className="form-input"
                                        value={editingNodeActual}
                                        onChange={(e) => setEditingNodeActual(e.target.value)}
                                        style={{ width: '100px', padding: '2px 6px', fontSize: '0.78rem' }}
                                      />
                                      <button
                                        type="button"
                                        className="btn btn-sm btn-primary"
                                        onClick={() => handleSaveSubGoalActual(q.id)}
                                        style={{ padding: '2px 6px' }}
                                      >
                                        Lưu
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-secondary"
                                      onClick={() => {
                                        setEditingNodeId(q.id);
                                        setEditingNodeActual(q.actual);
                                      }}
                                      style={{ padding: '2px 6px', fontSize: '0.7rem' }}
                                    >
                                      Sửa
                                    </button>
                                  )}
                                  <div onClick={() => toggleQuarter(q.id)} style={{ cursor: 'pointer', padding: '2px 4px' }}>
                                    {isQExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                  </div>
                                </div>
                              </div>

                              {/* Months in Quarter */}
                              {isQExpanded && (
                                <div className="tree-branch" style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                  {q.months.map((m) => {
                                    const isMExpanded = expandedMonths[m.id];
                                    return (
                                      <div key={m.id} className="card tree-node-item" style={{ padding: '8px 10px', backgroundColor: 'var(--bg-card)' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                          <div onClick={() => toggleMonth(m.id)} style={{ cursor: 'pointer', flex: 1 }}>
                                            <span style={{ fontWeight: 700, fontSize: '0.82rem' }}>📅 {m.name}</span>
                                            <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginLeft: '8px' }}>
                                              Chỉ tiêu: {formatNumber(m.target, breakdown.unit)} • Thực tế: {formatNumber(m.actual, breakdown.unit)}
                                            </span>
                                          </div>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            {renderStatusBadge(m.status, m.completion_rate, m.is_red_alert)}
                                            {editingNodeId === m.id ? (
                                              <div style={{ display: 'flex', gap: '4px' }}>
                                                <input
                                                  type="number"
                                                  className="form-input"
                                                  value={editingNodeActual}
                                                  onChange={(e) => setEditingNodeActual(e.target.value)}
                                                  style={{ width: '90px', padding: '2px 6px', fontSize: '0.76rem' }}
                                                />
                                                <button
                                                  type="button"
                                                  className="btn btn-sm btn-primary"
                                                  onClick={() => handleSaveSubGoalActual(m.id)}
                                                  style={{ padding: '2px 6px' }}
                                                >
                                                  Lưu
                                                </button>
                                              </div>
                                            ) : (
                                              <button
                                                type="button"
                                                className="btn btn-sm btn-secondary"
                                                onClick={() => {
                                                  setEditingNodeId(m.id);
                                                  setEditingNodeActual(m.actual);
                                                }}
                                                style={{ padding: '2px 6px', fontSize: '0.68rem' }}
                                              >
                                                Sửa
                                              </button>
                                            )}
                                            <div onClick={() => toggleMonth(m.id)} style={{ cursor: 'pointer', padding: '2px' }}>
                                              {isMExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                            </div>
                                          </div>
                                        </div>

                                        {/* Weeks in Month */}
                                        {isMExpanded && (
                                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '6px', marginTop: '8px' }}>
                                            {m.weeks.map(w => (
                                              <div key={w.id} style={{
                                                padding: '6px 8px',
                                                borderRadius: '6px',
                                                border: '1px solid var(--border-color)',
                                                backgroundColor: 'var(--bg-secondary)',
                                                fontSize: '0.74rem'
                                              }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                  <span style={{ fontWeight: 700 }}>{w.name}</span>
                                                  <span style={{
                                                    fontSize: '0.68rem',
                                                    color: w.status === 'ACHIEVED' ? 'var(--success)' : (w.status === 'WARNING' ? '#d97706' : 'var(--text-muted)')
                                                  }}>
                                                    {w.completion_rate}%
                                                  </span>
                                                </div>
                                                <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem', marginTop: '2px' }}>
                                                  Chỉ tiêu: {formatNumber(w.target)}
                                                </div>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                                                  <span>TT: <strong>{formatNumber(w.actual)}</strong></span>
                                                  {editingNodeId === w.id ? (
                                                    <div style={{ display: 'flex', gap: '2px' }}>
                                                      <input
                                                        type="number"
                                                        className="form-input"
                                                        value={editingNodeActual}
                                                        onChange={(e) => setEditingNodeActual(e.target.value)}
                                                        style={{ width: '60px', padding: '1px 4px', fontSize: '0.7rem' }}
                                                      />
                                                      <button
                                                        type="button"
                                                        className="btn btn-sm btn-primary"
                                                        onClick={() => handleSaveSubGoalActual(w.id)}
                                                        style={{ padding: '1px 4px', fontSize: '0.65rem' }}
                                                      >
                                                        ✓
                                                      </button>
                                                    </div>
                                                  ) : (
                                                    <button
                                                      type="button"
                                                      className="btn btn-sm btn-secondary"
                                                      onClick={() => {
                                                        setEditingNodeId(w.id);
                                                        setEditingNodeActual(w.actual);
                                                      }}
                                                      style={{ padding: '1px 5px', fontSize: '0.65rem' }}
                                                    >
                                                      Sửa
                                                    </button>
                                                  )}
                                                </div>
                                              </div>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* H2 Node */}
                    <div className="card tree-node-item" style={{ padding: '12px 14px', borderLeft: '4px solid var(--purple)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontWeight: 800, fontSize: '0.9rem' }}>🚀 {breakdown.h2.name}</span>
                            <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>({breakdown.h2.period})</span>
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                            Chỉ tiêu điều chỉnh: <strong>{formatNumber(breakdown.h2.target || breakdown.h2.adjusted_target, breakdown.unit)}</strong> •
                            Gốc: {formatNumber(breakdown.h2.original_target, breakdown.unit)} •
                            Thực tế: <strong>{formatNumber(breakdown.h2.actual, breakdown.unit)}</strong>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          onClick={() => setActiveTab('h2')}
                          style={{ fontSize: '0.76rem', padding: '4px 10px' }}
                        >
                          Cấu Hình H2 &rarr;
                        </button>
                      </div>

                      {/* Quarters in H2 */}
                      <div className="tree-branch" style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {breakdown.h2.quarters.map((q) => (
                          <div key={q.id} className="card tree-node-item" style={{ padding: '10px 12px', backgroundColor: 'var(--bg-tertiary)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <div>
                                <span style={{ fontWeight: 800, fontSize: '0.86rem' }}>📊 {q.name}</span>
                                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginLeft: '8px' }}>
                                  Chỉ tiêu: <strong>{formatNumber(q.target, breakdown.unit)}</strong>
                                </span>
                              </div>
                              <span className="badge badge-primary" style={{ backgroundColor: 'var(--purple-light)', color: 'var(--purple)' }}>
                                Quý H2
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================ */}
          {/* TAB 3: H2 REVIEW & ADJUSTMENT (REQUIREMENT 4)                */}
          {/* ============================================================ */}
          {activeTab === 'h2' && breakdown && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{
                padding: '14px 18px',
                borderRadius: '12px',
                backgroundColor: isRedAlert ? 'rgba(239, 68, 68, 0.08)' : 'var(--purple-light)',
                border: isRedAlert ? '2px solid var(--danger)' : '1px solid var(--purple)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ShieldAlert size={22} color={isRedAlert ? 'var(--danger)' : 'var(--purple)'} />
                  <span style={{ fontWeight: 800, fontSize: '1rem', color: isRedAlert ? 'var(--danger)' : 'var(--purple)' }}>
                    QUY TRÌNH XEM XÉT & ĐIỀU CHỈNH KẾ HOẠCH 6 THÁNG CUỐI NĂM (H2)
                  </span>
                </div>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-primary)', margin: 0, lineHeight: 1.5 }}>
                  Quy định bắt buộc: <strong>Hệ thống không tự ý thay đổi mục tiêu đã được xác nhận</strong>.
                  Người dùng xem xét nguyên nhân, lựa chọn chiến lược phù hợp và xác nhận kế hoạch mới để hệ thống lưu vào lịch sử.
                </p>
              </div>

              {/* Strategy Selection */}
              <div className="card" style={{ padding: '16px' }}>
                <h4 style={{ fontSize: '0.92rem', fontWeight: 800, marginBottom: '12px' }}>
                  1. Chọn Phương Án Điều Chỉnh Chỉ Tiêu 6 Tháng Cuối (H2)
                </h4>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '10px' }}>
                  {/* Option 1: Compensate */}
                  <div
                    onClick={() => setH2Strategy('compensate')}
                    style={{
                      padding: '12px',
                      borderRadius: '10px',
                      border: '2px solid',
                      borderColor: h2Strategy === 'compensate' ? 'var(--primary)' : 'var(--border-color)',
                      backgroundColor: h2Strategy === 'compensate' ? 'var(--primary-light)' : 'var(--bg-tertiary)',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 800, fontSize: '0.88rem' }}>
                      <Zap size={16} color="var(--primary)" />
                      <span>Giữ Mục Tiêu Năm & Dồn Bù H2</span>
                    </div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--primary)', marginTop: '4px' }}>
                      {formatNumber(breakdown.h2.proposed_target || (breakdown.h2.original_target + deficitVal), breakdown.unit)}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                      Lấy Tổng Mục Tiêu Năm ({formatNumber(breakdown.annual_target)}) trừ đi Thực Tế H1 ({formatNumber(breakdown.h1.actual)})
                    </div>
                  </div>

                  {/* Option 2: Realistic */}
                  <div
                    onClick={() => setH2Strategy('realistic')}
                    style={{
                      padding: '12px',
                      borderRadius: '10px',
                      border: '2px solid',
                      borderColor: h2Strategy === 'realistic' ? 'var(--primary)' : 'var(--border-color)',
                      backgroundColor: h2Strategy === 'realistic' ? 'var(--primary-light)' : 'var(--bg-tertiary)',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 800, fontSize: '0.88rem' }}>
                      <RotateCcw size={16} color="var(--primary)" />
                      <span>Giữ Kế Hoạch H2 Ban Đầu (Thực Tế Hóa)</span>
                    </div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '4px' }}>
                      {formatNumber(breakdown.h2.original_target, breakdown.unit)}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                      Giữ H2 ở mức an toàn ban đầu, điều chỉnh kỳ vọng cả năm về {formatNumber((breakdown.h1.actual || 0) + breakdown.h2.original_target, breakdown.unit)}
                    </div>
                  </div>

                  {/* Option 3: Custom */}
                  <div
                    onClick={() => setH2Strategy('custom')}
                    style={{
                      padding: '12px',
                      borderRadius: '10px',
                      border: '2px solid',
                      borderColor: h2Strategy === 'custom' ? 'var(--primary)' : 'var(--border-color)',
                      backgroundColor: h2Strategy === 'custom' ? 'var(--primary-light)' : 'var(--bg-tertiary)',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 800, fontSize: '0.88rem' }}>
                      <Edit3 size={16} color="var(--primary)" />
                      <span>Tự Đặt Chỉ Tiêu H2 Tùy Chỉnh</span>
                    </div>
                    <input
                      type="number"
                      className="form-input"
                      value={h2CustomTarget}
                      onChange={(e) => {
                        setH2Strategy('custom');
                        setH2CustomTarget(e.target.value);
                      }}
                      placeholder="Nhập số chỉ tiêu H2..."
                      style={{ marginTop: '6px', padding: '4px 8px', fontSize: '0.84rem' }}
                    />
                  </div>
                </div>
              </div>

              {/* Feasibility Assessment Widget (Requirement 4) */}
              <div className="card" style={{ padding: '16px' }}>
                <h4 style={{ fontSize: '0.92rem', fontWeight: 800, marginBottom: '8px' }}>
                  2. Đánh Giá Tính Khả Thi Dựa Trên Thời Gian Còn Lại & Năng Lực
                </h4>
                {breakdown.h2.feasibility && (
                  <div style={{
                    padding: '12px 14px',
                    borderRadius: '8px',
                    backgroundColor: breakdown.h2.feasibility.level === 'extreme' ? 'rgba(239, 68, 68, 0.1)' : 'var(--bg-tertiary)',
                    borderLeft: `4px solid ${breakdown.h2.feasibility.level === 'extreme' ? 'var(--danger)' : 'var(--primary)'}`,
                    fontSize: '0.84rem'
                  }}>
                    <div style={{ fontWeight: 700, color: breakdown.h2.feasibility.level === 'extreme' ? 'var(--danger)' : 'var(--text-primary)' }}>
                      Tăng tải kế hoạch: {breakdown.h2.feasibility.rate > 0 ? `+${breakdown.h2.feasibility.rate}%` : 'Không tăng'}
                    </div>
                    <div style={{ color: 'var(--text-secondary)', marginTop: '4px' }}>
                      {breakdown.h2.feasibility.text}
                    </div>
                  </div>
                )}
              </div>

              {/* Reason Input & Confirmation */}
              <div className="card" style={{ padding: '16px' }}>
                <h4 style={{ fontSize: '0.92rem', fontWeight: 800, marginBottom: '8px' }}>
                  3. Lý Do Điều Chỉnh Kế Hoạch (Lưu Vào Hồ Sơ Lịch Sử) *
                </h4>
                <textarea
                  className="form-input"
                  rows={2}
                  value={h2AdjustmentReason}
                  onChange={(e) => setH2AdjustmentReason(e.target.value)}
                  placeholder="Ví dụ: 6 tháng đầu gặp gián đoạn công việc, 6 tháng cuối tập trung dự án ngoài giờ để bù đắp..."
                  style={{ resize: 'vertical' }}
                />

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleConfirmH2Adjustment}
                    disabled={loading}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '10px 18px',
                      fontWeight: 800
                    }}
                  >
                    <Save size={16} />
                    <span>Xác Nhận Điều Chỉnh Kế Hoạch H2</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================ */}
          {/* TAB 4: ADJUSTMENT HISTORY AUDIT TRAIL (REQUIREMENT 4)        */}
          {/* ============================================================ */}
          {activeTab === 'history' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ fontWeight: 800, fontSize: '0.94rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <History size={18} color="var(--primary)" />
                <span>Lịch Sử Điều Chỉnh Kế Hoạch Mục Tiêu</span>
              </div>

              {adjustmentHistory.length === 0 ? (
                <div className="card" style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  Chưa có lần điều chỉnh nào được ghi nhận. Kế hoạch hiện vẫn theo thiết lập ban đầu.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {adjustmentHistory.map((item, idx) => (
                    <div key={item.id || idx} className="card" style={{ padding: '14px 16px', borderLeft: '4px solid var(--primary)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                        <span style={{ fontWeight: 800, fontSize: '0.88rem' }}>
                          Lần {adjustmentHistory.length - idx}: {item.stage || '6 tháng cuối (H2)'}
                        </span>
                        <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {item.adjusted_at ? new Date(item.adjusted_at).toLocaleString('vi-VN') : 'Vừa xong'}
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '6px', fontSize: '0.82rem' }}>
                        <span>Chỉ tiêu cũ: <strong>{formatNumber(item.old_target, breakdown?.unit)}</strong></span>
                        <ArrowRight size={14} color="var(--text-muted)" />
                        <span style={{ color: 'var(--primary)', fontWeight: 800 }}>
                          Chỉ tiêu mới: {formatNumber(item.new_target, breakdown?.unit)}
                        </span>
                      </div>

                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '6px' }}>
                        <strong>Lý do điều chỉnh:</strong> {item.reason}
                      </div>

                      {item.feasibility_note && (
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                          <em>Đánh giá:</em> {item.feasibility_note}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ============================================================ */}
          {/* TAB 5: GENERATOR / DOMAIN CONFIGURATION                      */}
          {/* ============================================================ */}
          {activeTab === 'generator' && (
            <form onSubmit={handleGenerateBreakdown} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ padding: '12px 14px', borderRadius: '10px', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', fontSize: '0.84rem' }}>
                💡 <strong>Thuật toán phân rã 1 năm:</strong> 1 Năm &rarr; 6 Tháng (50% - 50%) &rarr; 3 Tháng (Quý: 25%) &rarr; 1 Tháng &rarr; Tuần.
                Quy tắc bắt buộc: Sai lệch tối đa cho phép là 30%. Nếu kết quả H1 &lt; 70% sẽ kích hoạt BÁO ĐỘNG ĐỎ!
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontWeight: 700 }}>Tên mục tiêu 1 năm *</label>
                <input
                  type="text"
                  className="form-input"
                  value={genTitle}
                  onChange={(e) => setGenTitle(e.target.value)}
                  placeholder="Ví dụ: Tích lũy quỹ tài chính 120 triệu, Hoàn thành 24 dự án công việc..."
                  required
                />
              </div>

              {/* Requirement 2: Domain support */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontWeight: 700 }}>Lĩnh vực mục tiêu *</label>
                  <select
                    className="form-select"
                    value={genTargetType}
                    onChange={(e) => {
                      const t = e.target.value;
                      setGenTargetType(t);
                      if (t === 'finance') {
                        setGenCategoryName('Tài chính & Tiền bạc');
                        setGenSubCategory('Tiết kiệm');
                        setGenUnit('VNĐ');
                        setGenAnnualTarget(120000000);
                        setGenH1Actual(38000000);
                      } else if (t === 'work') {
                        setGenCategoryName('Sự nghiệp & Công việc');
                        setGenSubCategory('Hoàn thành dự án');
                        setGenUnit('Dự án');
                        setGenAnnualTarget(24);
                        setGenH1Actual(8);
                      } else {
                        setGenCategoryName('Tùy chỉnh');
                        setGenUnit('Mục');
                        setGenAnnualTarget(100);
                        setGenH1Actual(30);
                      }
                    }}
                  >
                    <option value="finance">💰 Tài chính (Tiết kiệm, Thu nhập, Chi tiêu, Trả nợ, Ngân sách)</option>
                    <option value="work">💼 Công việc (Học tập, Kỹ năng, Dự án, Nhiệm vụ, Tiến độ)</option>
                    <option value="custom">✨ Lĩnh vực tùy chỉnh khác</option>
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontWeight: 700 }}>Phân loại chi tiết</label>
                  {genTargetType === 'finance' ? (
                    <select
                      className="form-select"
                      value={genSubCategory}
                      onChange={(e) => setGenSubCategory(e.target.value)}
                    >
                      <option value="Tiết kiệm">Tiết kiệm quỹ tích lũy</option>
                      <option value="Thu nhập">Thu nhập cá nhân / kinh doanh</option>
                      <option value="Chi tiêu">Hạn mức chi tiêu sinh hoạt</option>
                      <option value="Trả nợ">Kế hoạch trả nợ / thanh toán</option>
                      <option value="Quản lý ngân sách">Quản lý ngân sách đầu tư</option>
                    </select>
                  ) : genTargetType === 'work' ? (
                    <select
                      className="form-select"
                      value={genSubCategory}
                      onChange={(e) => setGenSubCategory(e.target.value)}
                    >
                      <option value="Học tập">Học tập & Chứng chỉ</option>
                      <option value="Phát triển kỹ năng">Phát triển kỹ năng nghề nghiệp</option>
                      <option value="Hoàn thành dự án">Hoàn thành dự án khách hàng</option>
                      <option value="Nhiệm vụ">Nhiệm vụ trọng tâm</option>
                      <option value="Tiến độ công việc">Tiến độ công việc / OKRs</option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      className="form-input"
                      value={genSubCategory}
                      onChange={(e) => setGenSubCategory(e.target.value)}
                      placeholder="Nhập loại mục tiêu tự tạo..."
                    />
                  )}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontWeight: 700 }}>Tổng chỉ tiêu 1 năm *</label>
                  <input
                    type="number"
                    className="form-input"
                    value={genAnnualTarget}
                    onChange={(e) => setGenAnnualTarget(e.target.value)}
                    required
                  />
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    H1 (6 tháng đầu): {formatNumber(Math.round(genAnnualTarget / 2), genUnit)}
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontWeight: 700 }}>Đơn vị đo</label>
                  <input
                    type="text"
                    className="form-input"
                    value={genUnit}
                    onChange={(e) => setGenUnit(e.target.value)}
                    placeholder="VNĐ, Dự án, Giờ học, Khách hàng..."
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontWeight: 700 }}>Thực tế 6 tháng đầu đã đạt</label>
                  <input
                    type="number"
                    className="form-input"
                    value={genH1Actual}
                    onChange={(e) => setGenH1Actual(e.target.value)}
                  />
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    Dùng để hệ thống tự động kiểm tra ngưỡng 30% và kích hoạt cảnh báo
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontWeight: 700 }}>Chiến lược xử lý H2 mặc định</label>
                  <select
                    className="form-select"
                    value={genStrategy}
                    onChange={(e) => setGenStrategy(e.target.value)}
                  >
                    <option value="compensate">⚡ Dồn bù thiếu hụt sang H2 (Compensate)</option>
                    <option value="realistic">⚖️ Giữ H2 an toàn, tái cơ sở thực tế (Realistic)</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', padding: '12px', fontWeight: 800, marginTop: '8px' }}
                disabled={loading}
              >
                {loading ? 'Đang tính toán...' : '⚡ Khởi Tạo Phân Rã 1 Năm Hoàn Chỉnh'}
              </button>
            </form>
          )}
        </div>

        {/* Modal Footer */}
        <div className="modal-footer" style={{
          padding: '14px 20px',
          borderTop: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: 'var(--bg-secondary)',
          flexShrink: 0
        }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onClose}
          >
            Đóng
          </button>

          {breakdown && (
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleSaveToGoal}
                disabled={loading}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: isRedAlert ? 'var(--danger)' : undefined,
                  borderColor: isRedAlert ? 'var(--danger)' : undefined
                }}
              >
                <Save size={16} />
                <span>{goal ? 'Lưu Phân Rã Vào Cơ Sở Dữ Liệu' : 'Lưu Thành Mục Tiêu Mới'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
