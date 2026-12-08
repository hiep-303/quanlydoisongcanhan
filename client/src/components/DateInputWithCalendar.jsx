import React, { useState, useEffect, useRef } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Check, X } from 'lucide-react';

/**
 * Reusable Date & Month Input with:
 * 1. Direct keyboard text entry (Ngày/Tháng/Năm or Tháng/Năm) with auto-formatting
 * 2. Visual interactive calendar popup
 * 3. Fallback / optional native OS date picker trigger
 */
export default function DateInputWithCalendar({
  value, // ISO format: 'YYYY-MM-DD' or 'YYYY-MM'
  onChange, // Callback returning 'YYYY-MM-DD' or 'YYYY-MM'
  mode = 'date', // 'date' | 'month'
  placeholder,
  className = 'form-input',
  style = {},
  required = false,
  id,
  showQuickPresets = true
}) {
  const isMonthMode = mode === 'month';

  // Format ISO (YYYY-MM-DD or YYYY-MM) to display format (DD/MM/YYYY or MM/YYYY)
  const isoToDisplay = (isoStr) => {
    if (!isoStr) return '';
    const parts = isoStr.split('-');
    if (isMonthMode) {
      if (parts.length >= 2) return `${parts[1]}/${parts[0]}`;
      return isoStr;
    } else {
      if (parts.length >= 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
      return isoStr;
    }
  };

  // Convert display format (DD/MM/YYYY or MM/YYYY) to ISO (YYYY-MM-DD or YYYY-MM)
  const displayToIso = (dispStr) => {
    if (!dispStr) return null;
    const clean = dispStr.trim();
    if (isMonthMode) {
      const match = clean.match(/^(\d{1,2})\/(\d{4})$/);
      if (match) {
        const m = parseInt(match[1], 10);
        const y = parseInt(match[2], 10);
        if (m >= 1 && m <= 12 && y >= 1970 && y <= 2100) {
          return `${y}-${String(m).padStart(2, '0')}`;
        }
      }
    } else {
      const match = clean.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      if (match) {
        const d = parseInt(match[1], 10);
        const m = parseInt(match[2], 10);
        const y = parseInt(match[3], 10);
        if (m >= 1 && m <= 12 && d >= 1 && d <= 31 && y >= 1970 && y <= 2100) {
          return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        }
      }
    }
    return null;
  };

  const [textValue, setTextValue] = useState(() => isoToDisplay(value));
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  // Sync internal text when external value changes
  useEffect(() => {
    setTextValue(isoToDisplay(value));
  }, [value, mode]);

  // Calendar navigation state
  const initialDate = value ? new Date(value) : new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear() || new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState((initialDate.getMonth() !== undefined ? initialDate.getMonth() : new Date().getMonth()) + 1);

  // Close calendar popup on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
      document.addEventListener('touchstart', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, [isOpen]);

  // Handle direct keyboard typing with auto-masking
  const handleInputChange = (e) => {
    let input = e.target.value;
    // Allow digits and slashes
    input = input.replace(/[^\d/]/g, '');

    // Auto slash formatting for date mode (DD/MM/YYYY)
    if (!isMonthMode) {
      // If user is adding numbers without slash
      const rawDigits = input.replace(/\//g, '');
      if (rawDigits.length <= 2) {
        input = rawDigits;
      } else if (rawDigits.length <= 4) {
        input = `${rawDigits.slice(0, 2)}/${rawDigits.slice(2)}`;
      } else {
        input = `${rawDigits.slice(0, 2)}/${rawDigits.slice(2, 4)}/${rawDigits.slice(4, 8)}`;
      }
    } else {
      // Month mode (MM/YYYY)
      const rawDigits = input.replace(/\//g, '');
      if (rawDigits.length <= 2) {
        input = rawDigits;
      } else {
        input = `${rawDigits.slice(0, 2)}/${rawDigits.slice(2, 6)}`;
      }
    }

    setTextValue(input);

    // If matches complete format, notify parent immediately
    const parsedIso = displayToIso(input);
    if (parsedIso) {
      onChange(parsedIso);
      const parts = parsedIso.split('-');
      setViewYear(parseInt(parts[0], 10));
      setViewMonth(parseInt(parts[1], 10));
    }
  };

  // On blur, if valid format, update; if invalid, revert to previous valid
  const handleBlur = () => {
    const parsedIso = displayToIso(textValue);
    if (parsedIso) {
      onChange(parsedIso);
    } else if (textValue.trim() === '') {
      // if empty and not required
      if (!required) onChange('');
      else setTextValue(isoToDisplay(value));
    } else {
      // Reset back to previous value
      setTextValue(isoToDisplay(value));
    }
  };

  // Quick preset actions
  const selectToday = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const iso = isMonthMode ? `${y}-${m}` : `${y}-${m}-${d}`;
    onChange(iso);
    setTextValue(isoToDisplay(iso));
    setViewYear(y);
    setViewMonth(now.getMonth() + 1);
    setIsOpen(false);
  };

  const selectYesterday = () => {
    const now = new Date();
    now.setDate(now.getDate() - 1);
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const iso = `${y}-${m}-${d}`;
    onChange(iso);
    setTextValue(isoToDisplay(iso));
    setViewYear(y);
    setViewMonth(now.getMonth() + 1);
    setIsOpen(false);
  };

  // Calendar day calculation
  const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth - 1, 1).getDay(); // 0 is Sunday
  // Convert Sunday (0) to 6, Monday (1) to 0
  const startOffset = (firstDayOfWeek + 6) % 7;

  const handleDaySelect = (dayNum) => {
    const m = String(viewMonth).padStart(2, '0');
    const d = String(dayNum).padStart(2, '0');
    const iso = `${viewYear}-${m}-${d}`;
    onChange(iso);
    setTextValue(isoToDisplay(iso));
    setIsOpen(false);
  };

  const handleMonthSelect = (mNum) => {
    const m = String(mNum).padStart(2, '0');
    const iso = `${viewYear}-${m}`;
    onChange(iso);
    setTextValue(isoToDisplay(iso));
    setIsOpen(false);
  };

  const prevMonth = () => {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear(y => y - 1);
    } else {
      setViewMonth(m => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear(y => y + 1);
    } else {
      setViewMonth(m => m + 1);
    }
  };

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', ...style }}>
      {/* Input row: Text typing field + Calendar icon trigger */}
      <div style={{ display: 'flex', alignItems: 'center', position: 'relative', width: '100%' }}>
        <input
          id={id}
          type="text"
          className={className}
          placeholder={placeholder || (isMonthMode ? 'MM/YYYY (Nhập tháng/năm)' : 'DD/MM/YYYY (Nhập ngày/tháng/năm)')}
          value={textValue}
          onChange={handleInputChange}
          onBlur={handleBlur}
          required={required}
          style={{
            paddingRight: '36px',
            fontVariantNumeric: 'tabular-nums',
            fontSize: '0.85rem'
          }}
        />

        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          title="Mở lịch chọn"
          style={{
            position: 'absolute',
            right: '4px',
            top: '50%',
            transform: 'translateY(-50%)',
            background: 'none',
            border: 'none',
            padding: '6px',
            color: isOpen ? 'var(--primary)' : 'var(--text-muted)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '4px'
          }}
        >
          <CalendarIcon size={16} />
        </button>
      </div>

      {/* Interactive Calendar Popup Dropdown */}
      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: 0,
            zIndex: 1050,
            backgroundColor: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: '12px',
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.2)',
            padding: '12px',
            width: isMonthMode ? '260px' : '290px',
            maxWidth: '92vw'
          }}
        >
          {/* Header: Month/Year navigation */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <button
              type="button"
              className="btn btn-icon btn-sm"
              onClick={prevMonth}
              style={{ width: '28px', height: '28px', padding: 0 }}
            >
              <ChevronLeft size={16} />
            </button>

            <div style={{ fontWeight: 800, fontSize: '0.88rem', color: 'var(--text-primary)' }}>
              {isMonthMode ? `Năm ${viewYear}` : `Tháng ${viewMonth} / ${viewYear}`}
            </div>

            <button
              type="button"
              className="btn btn-icon btn-sm"
              onClick={nextMonth}
              style={{ width: '28px', height: '28px', padding: 0 }}
            >
              <ChevronRight size={16} />
            </button>
          </div>

          {/* Quick Year Steppers */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginBottom: '8px' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setViewYear(y => y - 1)}
              style={{ fontSize: '0.7rem', padding: '2px 8px' }}
            >
              « {viewYear - 1}
            </button>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, alignSelf: 'center', color: 'var(--primary)' }}>
              Năm {viewYear}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setViewYear(y => y + 1)}
              style={{ fontSize: '0.7rem', padding: '2px 8px' }}
            >
              {viewYear + 1} »
            </button>
          </div>

          {/* MONTH MODE: 12 Month Grid */}
          {isMonthMode ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', margin: '8px 0' }}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(m => {
                const isSelected = value === `${viewYear}-${String(m).padStart(2, '0')}`;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleMonthSelect(m)}
                    style={{
                      padding: '8px 4px',
                      borderRadius: '8px',
                      border: '1px solid',
                      borderColor: isSelected ? 'var(--primary)' : 'var(--border-color)',
                      backgroundColor: isSelected ? 'var(--primary)' : 'var(--bg-tertiary)',
                      color: isSelected ? '#fff' : 'var(--text-primary)',
                      fontWeight: isSelected ? 800 : 600,
                      fontSize: '0.78rem',
                      cursor: 'pointer'
                    }}
                  >
                    Thg {m}
                  </button>
                );
              })}
            </div>
          ) : (
            /* DATE MODE: Calendar Grid */
            <div>
              {/* Day of Week Headers */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', textAlign: 'center', marginBottom: '4px' }}>
                {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((dw, i) => (
                  <span key={dw} style={{ fontSize: '0.68rem', fontWeight: 700, color: i >= 5 ? 'var(--danger)' : 'var(--text-muted)' }}>
                    {dw}
                  </span>
                ))}
              </div>

              {/* Day cells */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '3px' }}>
                {/* Empty cells for start offset */}
                {Array.from({ length: startOffset }).map((_, idx) => (
                  <div key={`empty_${idx}`} style={{ height: '30px' }} />
                ))}

                {/* Day numbers */}
                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const dayNum = idx + 1;
                  const currentIso = `${viewYear}-${String(viewMonth).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                  const isSelected = value === currentIso;
                  const isToday = currentIso === new Date().toISOString().split('T')[0];

                  return (
                    <button
                      key={dayNum}
                      type="button"
                      onClick={() => handleDaySelect(dayNum)}
                      style={{
                        height: '30px',
                        borderRadius: '6px',
                        border: isSelected ? '1px solid var(--primary)' : isToday ? '1px dashed var(--primary)' : 'none',
                        backgroundColor: isSelected ? 'var(--primary)' : isToday ? 'rgba(78, 222, 163, 0.14)' : 'transparent',
                        color: isSelected ? '#003824' : isToday ? 'var(--primary)' : 'var(--text-primary)',
                        fontWeight: isSelected || isToday ? 800 : 500,
                        fontSize: '0.76rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: 0
                      }}
                    >
                      {dayNum}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quick preset bottom bar */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: '10px',
            paddingTop: '8px',
            borderTop: '1px solid var(--border-color)',
            fontSize: '0.72rem'
          }}>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={selectToday}
                style={{ fontSize: '0.7rem', padding: '3px 8px' }}
              >
                {isMonthMode ? 'Tháng này' : 'Hôm nay'}
              </button>
              {!isMonthMode && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={selectYesterday}
                  style={{ fontSize: '0.7rem', padding: '3px 8px' }}
                >
                  Hôm qua
                </button>
              )}
            </div>

            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setIsOpen(false)}
              style={{ fontSize: '0.7rem', padding: '3px 8px', color: 'var(--text-muted)' }}
            >
              Đóng
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
