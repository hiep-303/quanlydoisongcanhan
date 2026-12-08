import React, { useState } from 'react';
import {
  BarChart3,
  List,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  TrendingDown,
  Info,
  DollarSign,
  Utensils,
  Car,
  Home,
  ShoppingBag,
  Film,
  BookOpen,
  HeartPulse,
  Package
} from 'lucide-react';

// Format compact money for column charts (e.g. 890k, 2tr)
function formatCompactMoney(amount) {
  if (amount == null) return '0';
  const num = Number(amount);
  if (num >= 1000000) {
    const tr = num / 1000000;
    return (tr % 1 === 0 ? tr.toString() : tr.toFixed(1)) + 'tr';
  }
  if (num >= 1000) {
    return Math.round(num / 1000) + 'k';
  }
  return num.toString();
}

// Get appropriate category icon
function getCategoryIcon(catName = '') {
  const lower = catName.toLowerCase();
  if (lower.includes('ăn')) return <Utensils size={14} />;
  if (lower.includes('đi') || lower.includes('xe') || lower.includes('xăng')) return <Car size={14} />;
  if (lower.includes('nhà') || lower.includes('tiện ích')) return <Home size={14} />;
  if (lower.includes('mua sắm') || lower.includes('gia dụng')) return <ShoppingBag size={14} />;
  if (lower.includes('giải trí')) return <Film size={14} />;
  if (lower.includes('học') || lower.includes('sách')) return <BookOpen size={14} />;
  if (lower.includes('sức khỏe') || lower.includes('y tế')) return <HeartPulse size={14} />;
  return <Package size={14} />;
}

// Shorten category name for mobile column axis
function shortenCategory(catName = '') {
  if (!catName) return '';
  const parts = catName.split('&');
  if (parts.length > 1) return parts[0].trim();
  if (catName.length > 12) return catName.slice(0, 10) + '...';
  return catName;
}

export default function BudgetColumnChart({
  budgets = [],
  onDeleteBudget,
  onOpenBudgetModal
}) {
  const [viewMode, setViewMode] = useState('chart'); // 'chart' | 'list'
  const [selectedBudgetId, setSelectedBudgetId] = useState(() => (budgets.length > 0 ? budgets[0].id : null));

  // Compute total aggregates
  const totalLimit = budgets.reduce((sum, b) => sum + (Number(b.monthly_limit) || 0), 0);
  const totalSpent = budgets.reduce((sum, b) => sum + (Number(b.spent) || 0), 0);
  const totalRemaining = Math.max(0, totalLimit - totalSpent);
  const overallPercentage = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;
  const isOverallExceeded = totalSpent > totalLimit;

  // Selected item
  const selectedBudget = budgets.find(b => b.id === selectedBudgetId) || (budgets.length > 0 ? budgets[0] : null);

  // Determine scaling for column chart
  // Find max value between spent and monthly_limit across all categories
  const maxVal = Math.max(...budgets.map(b => Math.max(Number(b.spent) || 0, Number(b.monthly_limit) || 0)), 1000000);
  const chartHeightPx = 150; // Maximum height of columns in pixels

  return (
    <div className="card" style={{ padding: '14px', borderLeft: '4px solid var(--primary)' }}>
      {/* Header with Title and Mode Switcher */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <BarChart3 size={18} color="var(--primary)" />
            <h3 style={{ fontSize: '1rem', fontWeight: 800 }}>Hạn Mức Ngân Sách</h3>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.73rem', margin: '2px 0 0 0' }}>
            Biểu đồ cột so sánh chi tiêu thực tế vs hạn mức định mức
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {/* View mode toggle */}
          <div style={{ display: 'flex', backgroundColor: 'var(--bg-tertiary)', borderRadius: '6px', padding: '2px' }}>
            <button
              type="button"
              className={`btn btn-sm ${viewMode === 'chart' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setViewMode('chart')}
              style={{ fontSize: '0.72rem', padding: '3px 8px', minHeight: '26px' }}
              title="Biểu đồ cột"
            >
              <BarChart3 size={13} style={{ marginRight: '4px' }} />
              <span>Biểu đồ cột</span>
            </button>
            <button
              type="button"
              className={`btn btn-sm ${viewMode === 'list' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setViewMode('list')}
              style={{ fontSize: '0.72rem', padding: '3px 8px', minHeight: '26px' }}
              title="Danh sách thẻ"
            >
              <List size={13} style={{ marginRight: '4px' }} />
              <span>Danh sách</span>
            </button>
          </div>

          <button
            className="btn btn-secondary btn-sm"
            onClick={onOpenBudgetModal}
            id="set-budget-btn"
            style={{ fontSize: '0.74rem', padding: '4px 8px', minHeight: '26px' }}
          >
            <Plus size={13} />
            <span>Thêm hạn mức</span>
          </button>
        </div>
      </div>

      {budgets.length === 0 ? (
        <div className="empty-state" style={{ padding: '20px 0' }}>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Chưa thiết lập ngân sách cho tháng này. Hãy đặt hạn mức cho các khoản chi thiết yếu!
          </div>
          <button
            className="btn btn-primary btn-sm"
            onClick={onOpenBudgetModal}
            style={{ marginTop: '10px', fontSize: '0.76rem' }}
          >
            <Plus size={13} /> Thiết lập ngay
          </button>
        </div>
      ) : (
        <div>
          {/* Top Summary Banner: 4 mini metrics */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '6px',
            marginBottom: '12px',
            backgroundColor: 'var(--bg-tertiary)',
            padding: '8px 10px',
            borderRadius: '8px',
            border: '1px solid var(--border-color)'
          }}>
            <div>
              <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
                Tổng hạn mức
              </div>
              <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                {formatCompactMoney(totalLimit)}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
                Đã chi tiêu
              </div>
              <div style={{
                fontSize: '0.85rem',
                fontWeight: 800,
                color: isOverallExceeded ? 'var(--danger)' : overallPercentage >= 80 ? 'var(--warning)' : 'var(--primary)'
              }}>
                {formatCompactMoney(totalSpent)}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
                Còn lại
              </div>
              <div style={{ fontSize: '0.85rem', fontWeight: 800, color: totalRemaining > 0 ? 'var(--success)' : 'var(--danger)' }}>
                {formatCompactMoney(totalRemaining)}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
                Tỷ lệ dùng
              </div>
              <div style={{
                fontSize: '0.85rem',
                fontWeight: 800,
                color: isOverallExceeded ? 'var(--danger)' : overallPercentage >= 80 ? 'var(--warning)' : 'var(--success)'
              }}>
                {overallPercentage}%
              </div>
            </div>
          </div>

          {/* MODE 1: COLUMN CHART VIEW */}
          {viewMode === 'chart' && (
            <div>
              {/* Legend row */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '10px', fontSize: '0.68rem', marginBottom: '8px', color: 'var(--text-muted)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ width: '9px', height: '9px', borderRadius: '2px', backgroundColor: 'var(--primary)', display: 'inline-block' }} />
                  <span>Đã chi</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ width: '9px', height: '9px', borderRadius: '2px', border: '1px dashed rgba(78, 222, 163, 0.6)', backgroundColor: 'rgba(78, 222, 163, 0.15)', display: 'inline-block' }} />
                  <span>Hạn mức</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ width: '9px', height: '9px', borderRadius: '2px', backgroundColor: 'var(--danger)', display: 'inline-block' }} />
                  <span>Vượt mức</span>
                </div>
              </div>

              {/* Scrollable Column Chart Container */}
              <div style={{
                position: 'relative',
                overflowX: 'auto',
                overflowY: 'hidden',
                paddingBottom: '8px',
                WebkitOverflowScrolling: 'touch'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  minWidth: `${Math.max(budgets.length * 76, 280)}px`,
                  height: `${chartHeightPx + 70}px`,
                  padding: '24px 8px 10px 8px',
                  position: 'relative',
                  borderBottom: '2px solid var(--border-color)',
                  gap: '8px',
                  justifyContent: budgets.length <= 4 ? 'space-around' : 'flex-start'
                }}>
                  {/* Subtle Grid reference line (50% and 100%) */}
                  <div style={{
                    position: 'absolute',
                    top: '24px',
                    left: 0,
                    right: 0,
                    borderTop: '1px dashed var(--border-color)',
                    pointerEvents: 'none',
                    opacity: 0.5
                  }}>
                    <span style={{ position: 'absolute', left: '4px', top: '-14px', fontSize: '0.58rem', color: 'var(--text-muted)' }}>
                      Max {formatCompactMoney(maxVal)}
                    </span>
                  </div>

                  {budgets.map((b) => {
                    const spentVal = Number(b.spent) || 0;
                    const limitVal = Number(b.monthly_limit) || 0;
                    const spentHeight = Math.max(6, Math.round((spentVal / maxVal) * chartHeightPx));
                    const limitHeight = Math.max(6, Math.round((limitVal / maxVal) * chartHeightPx));
                    const isExceeded = b.is_exceeded || spentVal > limitVal;
                    const isWarning = !isExceeded && b.percentage >= (b.alert_threshold || 80);
                    const isSelected = selectedBudget?.id === b.id;

                    const barColor = isExceeded
                      ? 'var(--danger)'
                      : isWarning
                      ? 'var(--warning)'
                      : 'var(--primary)';

                    return (
                      <div
                        key={b.id}
                        onClick={() => setSelectedBudgetId(b.id)}
                        style={{
                          flex: '1 0 68px',
                          maxWidth: '90px',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          cursor: 'pointer',
                          padding: '4px',
                          borderRadius: '8px',
                          backgroundColor: isSelected ? 'rgba(78, 222, 163, 0.08)' : 'transparent',
                          border: isSelected ? '1px solid var(--primary)' : '1px solid transparent',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        {/* % Tag on top of group */}
                        <div style={{
                          fontSize: '0.65rem',
                          fontWeight: 800,
                          padding: '1px 5px',
                          borderRadius: '99px',
                          backgroundColor: isExceeded ? 'rgba(239, 68, 68, 0.15)' : isWarning ? 'rgba(245, 158, 11, 0.15)' : 'rgba(78, 222, 163, 0.12)',
                          color: barColor,
                          marginBottom: '4px',
                          whiteSpace: 'nowrap'
                        }}>
                          {isExceeded ? '🚨 ' : ''}{b.percentage}%
                        </div>

                        {/* Dual Column Bars Area (Spent vs Limit) */}
                        <div style={{
                          display: 'flex',
                          alignItems: 'flex-end',
                          gap: '3px',
                          height: `${chartHeightPx}px`,
                          width: '100%',
                          justifyContent: 'center',
                          position: 'relative'
                        }}>
                          {/* Column 1: Spent (Đã chi) */}
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '22px' }}>
                            <span style={{
                              fontSize: '0.58rem',
                              fontWeight: 700,
                              color: barColor,
                              marginBottom: '2px',
                              whiteSpace: 'nowrap'
                            }}>
                              {formatCompactMoney(spentVal)}
                            </span>
                            <div
                              style={{
                                width: '100%',
                                height: `${spentHeight}px`,
                                backgroundColor: barColor,
                                borderRadius: '4px 4px 0 0',
                                boxShadow: isExceeded ? '0 0 8px rgba(239, 68, 68, 0.4)' : undefined,
                                transition: 'height 0.3s ease'
                              }}
                            />
                          </div>

                          {/* Column 2: Limit (Hạn mức) */}
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '22px' }}>
                            <span style={{
                              fontSize: '0.58rem',
                              fontWeight: 600,
                              color: 'var(--text-muted)',
                              marginBottom: '2px',
                              whiteSpace: 'nowrap'
                            }}>
                              {formatCompactMoney(limitVal)}
                            </span>
                            <div
                              style={{
                                width: '100%',
                                height: `${limitHeight}px`,
                                backgroundColor: 'rgba(78, 222, 163, 0.12)',
                                border: '1px dashed rgba(78, 222, 163, 0.45)',
                                borderBottom: 'none',
                                borderRadius: '4px 4px 0 0',
                                transition: 'height 0.3s ease'
                              }}
                            />
                          </div>
                        </div>

                        {/* Category Label & Icon under baseline */}
                        <div style={{
                          marginTop: '6px',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '2px',
                          width: '100%'
                        }}>
                          <div style={{ color: isSelected ? 'var(--primary)' : 'var(--text-muted)' }}>
                            {getCategoryIcon(b.category)}
                          </div>
                          <div style={{
                            fontSize: '0.68rem',
                            fontWeight: isSelected ? 800 : 600,
                            color: isSelected ? 'var(--primary)' : 'var(--text-primary)',
                            textAlign: 'center',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            maxWidth: '100%'
                          }}>
                            {shortenCategory(b.category)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Selected Category Detail Card (Interactive on tap) */}
              {selectedBudget && (
                <div style={{
                  marginTop: '10px',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--bg-tertiary)',
                  border: '1px solid',
                  borderColor: selectedBudget.is_exceeded
                    ? 'var(--danger)'
                    : selectedBudget.percentage >= (selectedBudget.alert_threshold || 80)
                    ? 'var(--warning)'
                    : 'var(--border-color)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '8px'
                }}>
                  <div style={{ flex: '1 1 200px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                      <span style={{ fontWeight: 800, fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                        {selectedBudget.category}
                      </span>
                      <span style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        padding: '1px 6px',
                        borderRadius: '99px',
                        backgroundColor: selectedBudget.is_exceeded
                          ? 'rgba(239, 68, 68, 0.15)'
                          : selectedBudget.percentage >= 80
                          ? 'rgba(245, 158, 11, 0.15)'
                          : 'rgba(16, 185, 129, 0.15)',
                        color: selectedBudget.is_exceeded
                          ? 'var(--danger)'
                          : selectedBudget.percentage >= 80
                          ? 'var(--warning)'
                          : 'var(--success)'
                      }}>
                        {selectedBudget.percentage}% hạn mức
                      </span>
                    </div>

                    <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                      <span>Đã chi: <strong style={{ color: 'var(--text-primary)' }}>{Number(selectedBudget.spent).toLocaleString('vi-VN')} đ</strong></span>
                      <span>Hạn mức: <strong>{Number(selectedBudget.monthly_limit).toLocaleString('vi-VN')} đ</strong></span>
                      <span style={{ color: selectedBudget.is_exceeded ? 'var(--danger)' : 'var(--success)', fontWeight: 700 }}>
                        {selectedBudget.is_exceeded
                          ? `⚠️ Lố ${(selectedBudget.spent - selectedBudget.monthly_limit).toLocaleString('vi-VN')} đ`
                          : `Còn lại: ${Number(selectedBudget.remaining).toLocaleString('vi-VN')} đ`}
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="progress-bar-container" style={{ height: '6px', marginTop: '6px' }}>
                      <div
                        className="progress-bar-fill"
                        style={{
                          width: `${Math.min(100, selectedBudget.percentage)}%`,
                          background: selectedBudget.is_exceeded
                            ? 'var(--danger)'
                            : selectedBudget.percentage >= (selectedBudget.alert_threshold || 80)
                            ? 'var(--warning)'
                            : 'var(--primary)'
                        }}
                      />
                    </div>
                  </div>

                  {/* Actions for selected budget */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      className="btn btn-icon btn-secondary btn-sm"
                      onClick={() => onDeleteBudget(selectedBudget.id)}
                      title="Xóa hạn mức"
                      style={{ color: 'var(--danger)', width: '30px', height: '30px' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* MODE 2: CLASSIC LIST CARDS VIEW (Optional switch) */}
          {viewMode === 'list' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '10px', marginTop: '4px' }}>
              {budgets.map(b => (
                <div
                  key={b.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--bg-tertiary)',
                    border: '1px solid',
                    borderColor: b.is_exceeded ? 'var(--danger)' : b.percentage >= (b.alert_threshold || 80) ? 'var(--warning)' : 'var(--border-color)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {getCategoryIcon(b.category)}
                      <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>{b.category}</span>
                    </div>
                    <button className="btn btn-icon btn-sm" onClick={() => onDeleteBudget(b.id)} title="Xóa hạn mức" style={{ width: '26px', height: '26px', padding: 0 }}>
                      <Trash2 size={13} color="var(--text-muted)" />
                    </button>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '4px' }}>
                    <span>Đã chi: <strong>{Number(b.spent).toLocaleString('vi-VN')} đ</strong></span>
                    <span>Hạn mức: <strong>{Number(b.monthly_limit).toLocaleString('vi-VN')} đ</strong></span>
                  </div>

                  <div className="progress-bar-container" style={{ height: '6px' }}>
                    <div
                      className="progress-bar-fill"
                      style={{
                        width: `${Math.min(100, b.percentage)}%`,
                        background: b.is_exceeded ? 'var(--danger)' : b.percentage >= (b.alert_threshold || 80) ? 'var(--warning)' : 'var(--primary)'
                      }}
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', marginTop: '4px', color: b.is_exceeded ? 'var(--danger)' : 'var(--text-muted)' }}>
                    <span>{b.percentage}% hạn mức</span>
                    <span>{b.is_exceeded ? '⚠️ ĐÃ VƯỢT NGÂN SÁCH' : `Còn lại: ${Number(b.remaining).toLocaleString('vi-VN')} đ`}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
