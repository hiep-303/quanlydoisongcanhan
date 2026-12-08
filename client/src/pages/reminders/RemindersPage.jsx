import React, { useState, useRef } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { LocalNotifications } from '@capacitor/local-notifications';
import MobileBottomNav from '../../components/layout/MobileBottomNav';

const isSampleReminder = (r) => {
  if (!r || !r.id) return true;
  const idStr = String(r.id);
  return (
    /^rem-\d{1,2}$/.test(idStr) ||
    idStr.startsWith('mock_') ||
    idStr.startsWith('sample_') ||
    Boolean(r.isMock) ||
    Boolean(r.isSample)
  );
};

const CATEGORY_ICON_MAP = {
  'Tài chính': { icon: 'account_balance_wallet', box: 'bg-surface-container-high text-primary' },
  'Sức khỏe': { icon: 'medication', box: 'bg-surface-container-high text-primary' },
  'Công việc': { icon: 'work', box: 'bg-surface-container-high text-secondary' },
  'Cá nhân': { icon: 'notifications_active', box: 'bg-surface-container-high text-secondary' }
};

export default function RemindersPage() {
  const navigate = useNavigate();
  const outletCtx = useOutletContext();
  const searchInputRef = useRef(null);
  const toastTimerRef = useRef(null);

  const [reminders, setReminders] = useState(() => {
    try {
      const stored = localStorage.getItem('lifehub_user_reminders');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          return parsed.filter(r => !isSampleReminder(r));
        }
      }
    } catch {}
    return [];
  });

  React.useEffect(() => {
    try {
      localStorage.setItem('lifehub_user_reminders', JSON.stringify(reminders));
    } catch {}
  }, [reminders]);
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'unread' | 'urgent' | 'recurring' | 'disabled'
  const [searchQuery, setSearchQuery] = useState('');
  const [deletingIds, setDeletingIds] = useState({});
  const [toastMsg, setToastMsg] = useState('');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editCardId, setEditCardId] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formTime, setFormTime] = useState('09:00');
  const [formCategory, setFormCategory] = useState('Tài chính');
  const [formRecurrence, setFormRecurrence] = useState('Một lần');
  const [formUrgent, setFormUrgent] = useState(false);

  const showToast = (msg) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg('');
    }, 2200);
  };

  const matchesReminder = (item) => {
    // Filter check
    if (activeFilter === 'unread' && !item.unread) return false;
    if (activeFilter === 'urgent' && !item.urgent) return false;
    if (activeFilter === 'recurring' && item.group !== 'recurring') return false;
    if (activeFilter === 'disabled' && item.enabled) return false;

    // Search query check
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const haystack = `${item.title} ${item.category} ${item.time} ${item.dayLabel} ${item.recurrenceBadge || ''}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  };

  const upcomingList = reminders.filter((r) => r.group === 'upcoming' && matchesReminder(r));
  const recurringList = reminders.filter((r) => r.group === 'recurring' && matchesReminder(r));
  const totalVisible = upcomingList.length + recurringList.length;

  const totalUpcomingCount = reminders.filter((r) => r.group === 'upcoming').length;
  const totalRecurringCount = reminders.filter((r) => r.group === 'recurring').length;
  const unreadCount = reminders.filter((r) => r.unread).length;
  const activeTodayCount = reminders.filter((r) => r.enabled && r.group === 'upcoming').length;

  const markReadSingle = (id) => {
    setReminders((prev) =>
      prev.map((r) => (r.id === id ? { ...r, unread: false } : r))
    );
  };

  const markAllRemindersRead = () => {
    setReminders((prev) => prev.map((r) => ({ ...r, unread: false })));
    showToast('Đã đánh dấu tất cả là đã đọc!');
  };

  const toggleReminderState = (id) => {
    setReminders((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const nextEnabled = !r.enabled;
        return {
          ...r,
          enabled: nextEnabled,
          dayLabel:
            r.id === 'rem-5'
              ? nextEnabled
                ? 'Hàng ngày'
                : 'Đã tạm dừng'
              : r.dayLabel
        };
      })
    );
  };

  const deleteReminder = (id) => {
    setDeletingIds((prev) => ({ ...prev, [id]: true }));
    setTimeout(() => {
      setReminders((prev) => prev.filter((r) => r.id !== id));
      setDeletingIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }, 200);
  };

  const openAddModal = () => {
    setEditCardId('');
    setFormTitle('');
    setFormTime('09:00');
    setFormCategory('Tài chính');
    setFormRecurrence('Một lần');
    setFormUrgent(false);
    setModalOpen(true);
  };

  const openEditModal = (rem) => {
    setEditCardId(rem.id);
    setFormTitle(rem.title || '');
    setFormTime(rem.editTime || rem.time || '09:00');
    setFormCategory(rem.category || 'Công việc');
    setFormRecurrence(rem.recurrence || 'Một lần');
    setFormUrgent(Boolean(rem.urgent));
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    const cleanTitle = formTitle.trim();
    if (!cleanTitle) return;

    if (editCardId) {
      setReminders((prev) =>
        prev.map((r) => {
          if (r.id !== editCardId) return r;
          const isRecurring = formRecurrence !== 'Một lần';
          return {
            ...r,
            title: cleanTitle,
            time: formTime,
            editTime: formTime,
            category: formCategory,
            recurrence: formRecurrence,
            urgent: formUrgent,
            recurrenceBadge: isRecurring ? formRecurrence : r.recurrenceBadge
          };
        })
      );
      showToast('Đã cập nhật nhắc nhở!');
    } else {
      const catMeta = CATEGORY_ICON_MAP[formCategory] || CATEGORY_ICON_MAP['Cá nhân'];
      const isRecurring = formRecurrence !== 'Một lần';
      const newReminder = {
        id: `rem-${Date.now()}`,
        group: isRecurring ? 'recurring' : 'upcoming',
        title: cleanTitle,
        category: formCategory,
        categoryClass: formUrgent ? 'text-error' : 'text-primary',
        icon: catMeta.icon,
        iconBoxClass: formUrgent ? 'bg-error-container/30 text-error' : catMeta.box,
        urgent: formUrgent,
        unread: true,
        enabled: true,
        time: formTime,
        editTime: formTime,
        dayLabel: isRecurring ? formRecurrence : 'Hôm nay',
        timeHighlight: true,
        recurrence: formRecurrence,
        recurrenceBadge: isRecurring ? formRecurrence : null,
        recurrenceIcon: isRecurring ? 'sync' : null,
        recurrenceBadgeClass: 'bg-secondary-container/40 text-secondary-fixed-dim'
      };

      setReminders((prev) => [newReminder, ...prev]);

      // Schedule native local notification if supported
      try {
        await LocalNotifications.requestPermissions();
        const [hour, minute] = formTime.split(':').map(Number);
        const now = new Date();
        const scheduleDate = new Date();
        scheduleDate.setHours(hour || 9, minute || 0, 0, 0);
        if (scheduleDate <= now) {
          scheduleDate.setDate(scheduleDate.getDate() + 1);
        }
        await LocalNotifications.schedule({
          notifications: [
            {
              id: Math.floor(Math.random() * 100000),
              title: `Nhắc nhở: ${cleanTitle}`,
              body: `Danh mục: ${formCategory} • ${formRecurrence}`,
              schedule: { at: scheduleDate, repeats: isRecurring }
            }
          ]
        });
      } catch {
        // Web fallback
      }

      showToast('Đã tạo nhắc nhở mới!');
    }

    closeModal();
  };

  return (
    <div className="velox-tasks bg-surface text-on-surface font-body-md text-body-md antialiased min-h-screen flex flex-col w-full">
      {/* Top Sticky Header (Không đè lên thanh tìm kiếm bên dưới) */}
      <header className="sticky top-0 w-full z-40 pt-safe bg-surface/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.12)]">
        <div className="h-16 px-margin-mobile flex items-center justify-between">
          <div className="flex items-center gap-space-sm">
            <button
              aria-label="Mở menu"
              className="md:hidden w-10 h-10 -ml-2 rounded-xl flex items-center justify-center text-on-surface hover:text-primary active:scale-95 transition-all bg-transparent border-0 outline-none p-0"
              onClick={outletCtx?.openSidebar}
              type="button"
            >
              <span className="material-symbols-outlined text-[24px]">menu</span>
            </button>
            <h1 className="font-headline-md text-headline-md text-on-surface tracking-tight select-none">
              Nhắc Nhở
            </h1>
          </div>
          <div className="flex items-center gap-space-xs">
            <button
              aria-label="Đánh dấu đã đọc tất cả"
              className="w-11 h-11 flex items-center justify-center rounded-full text-on-surface-variant hover:text-primary transition-colors"
              onClick={markAllRemindersRead}
              type="button"
            >
              <span className="material-symbols-outlined text-[22px]">mark_email_read</span>
            </button>
            <button
              aria-label="Tìm kiếm hoặc lọc"
              className="w-11 h-11 flex items-center justify-center rounded-full text-on-surface-variant hover:text-primary transition-colors"
              onClick={() => searchInputRef.current?.focus()}
              type="button"
            >
              <span className="material-symbols-outlined text-[22px]">tune</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="w-8 h-8 rounded-full bg-primary flex items-center justify-center ml-space-xs hover:opacity-90 active:scale-95 transition-all cursor-pointer"
              title="Xem hồ sơ cá nhân"
              aria-label="Hồ sơ cá nhân"
            >
              <span className="material-symbols-outlined text-on-primary text-[18px]">person</span>
            </button>
          </div>
        </div>
      </header>

      {/* Toast Feedback */}
      {toastMsg && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 bg-primary text-on-primary px-4 py-2 rounded-full font-headline-sm text-label-numeric shadow-lg z-50 animate-bounce">
          {toastMsg}
        </div>
      )}

      <main className="flex-1 flex flex-col relative w-full pt-3 pb-28 bg-surface">
        <div className="flex flex-col w-full pb-8">
          {/* Search & Quick Filters Bar */}
          <section className="px-gutter-mobile pt-1 pb-space-sm flex flex-col gap-space-sm">
            {/* Search Field */}
            <div className="relative w-full flex items-center">
              <span className="material-symbols-outlined absolute left-3.5 text-on-surface-variant pointer-events-none text-[20px]">
                search
              </span>
              <input
                className="w-full bg-surface-container-low text-on-surface font-body-md text-body-md pl-11 pr-10 py-2.5 rounded-xl outline-none placeholder:text-outline transition-all duration-200 focus:bg-surface-container"
                id="reminderSearchInput"
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm kiếm nhắc nhở..."
                ref={searchInputRef}
                type="text"
                value={searchQuery}
              />
              {searchQuery.trim().length > 0 && (
                <button
                  className="absolute right-3 text-outline hover:text-on-surface p-1 flex items-center justify-center"
                  id="clearSearchBtn"
                  onClick={() => setSearchQuery('')}
                  type="button"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              )}
            </div>

            {/* Filter Chips Carousel & Mark-as-read shortcut */}
            <div className="flex items-center gap-space-xs overflow-x-auto no-scrollbar py-0.5 -mx-gutter-mobile px-gutter-mobile">
              <button
                className={`filter-chip flex items-center gap-1.5 px-3 py-1.5 rounded-full font-headline-sm text-label-numeric shrink-0 transition-transform active:scale-95 ${
                  activeFilter === 'all'
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
                }`}
                onClick={() => setActiveFilter('all')}
                type="button"
              >
                <span>Tất cả</span>
                <span className="px-1.5 py-0.2 rounded-full bg-on-primary-container text-primary-fixed text-label-sm font-label-sm">
                  {reminders.length}
                </span>
              </button>

              <button
                className={`filter-chip flex items-center gap-1.5 px-3 py-1.5 rounded-full font-headline-sm text-label-numeric shrink-0 transition-transform active:scale-95 ${
                  activeFilter === 'unread'
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
                }`}
                onClick={() => setActiveFilter('unread')}
                type="button"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
                <span>Chưa đọc</span>
                <span className="text-label-sm text-outline font-label-sm">{unreadCount}</span>
              </button>

              <button
                className={`filter-chip flex items-center gap-1.5 px-3 py-1.5 rounded-full font-headline-sm text-label-numeric shrink-0 transition-transform active:scale-95 ${
                  activeFilter === 'urgent'
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
                }`}
                onClick={() => setActiveFilter('urgent')}
                type="button"
              >
                <span className="material-symbols-outlined text-error text-[16px]">
                  priority_high
                </span>
                <span>Khẩn cấp</span>
              </button>

              <button
                className={`filter-chip flex items-center gap-1.5 px-3 py-1.5 rounded-full font-headline-sm text-label-numeric shrink-0 transition-transform active:scale-95 ${
                  activeFilter === 'recurring'
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
                }`}
                onClick={() => setActiveFilter('recurring')}
                type="button"
              >
                <span className="material-symbols-outlined text-secondary text-[16px]">
                  autorenew
                </span>
                <span>Định kỳ</span>
              </button>

              <button
                className={`filter-chip flex items-center gap-1.5 px-3 py-1.5 rounded-full font-headline-sm text-label-numeric shrink-0 transition-transform active:scale-95 ${
                  activeFilter === 'disabled'
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
                }`}
                onClick={() => setActiveFilter('disabled')}
                type="button"
              >
                <span>Đã tắt</span>
              </button>

              <div className="h-4 w-px bg-outline-variant shrink-0 mx-0.5"></div>

              {/* Quick 'Mark All Read' action inline */}
              <button
                className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface-container-low text-primary hover:bg-surface-container font-label-numeric text-label-numeric shrink-0 transition-all active:scale-95"
                id="markAllReadBtn"
                onClick={markAllRemindersRead}
                title="Đánh dấu tất cả đã đọc"
                type="button"
              >
                <span className="material-symbols-outlined text-[16px]">done_all</span>
                <span>Đã đọc</span>
              </button>
            </div>
          </section>

          {/* Summary Metric Pill Shelf */}
          <section className="px-gutter-mobile py-space-xs">
            <div className="w-full bg-surface-container-low rounded-xl p-3 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-[22px]">
                    notifications_active
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="font-label-sm text-label-sm text-outline tracking-wider uppercase">
                    Hôm nay
                  </span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-display-lg-mobile text-headline-lg-mobile text-on-surface">
                      {activeTodayCount}
                    </span>
                    <span className="font-body-sm text-body-sm text-on-surface-variant">
                      nhắc nhở kích hoạt
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container text-secondary font-label-numeric text-label-numeric">
                <span className="material-symbols-outlined text-[15px]">schedule</span>
                <span>{reminders.find(r => r.enabled)?.time ? `Kế tiếp: ${reminders.find(r => r.enabled).time}` : 'Không có'}</span>
              </div>
            </div>
          </section>

          {/* Group 1: Cần làm & Sắp tới */}
          {upcomingList.length > 0 && (
            <section
              className="mt-space-md px-gutter-mobile flex flex-col gap-space-xs"
              id="section-upcoming"
            >
              <div className="flex items-center justify-between px-1 py-1">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-primary"></span>
                  <h2 className="font-headline-sm text-headline-sm text-on-surface tracking-tight">
                    Cần làm &amp; Sắp tới
                  </h2>
                </div>
                <span className="font-label-numeric text-label-sm text-outline" id="upcomingCount">
                  {totalUpcomingCount} mục
                </span>
              </div>

              {upcomingList.map((rem) => {
                const isDeleting = deletingIds[rem.id];
                return (
                  <div
                    className={`reminder-card group relative w-full bg-surface-container-low rounded-xl p-3.5 transition-all duration-200 hover:bg-surface-container shadow-sm flex flex-col gap-3 ${
                      !rem.enabled ? 'opacity-60' : ''
                    }`}
                    key={rem.id}
                    style={
                      isDeleting
                        ? { transform: 'translateX(60px)', opacity: 0 }
                        : undefined
                    }
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="relative shrink-0 mt-0.5">
                          <div
                            className={`w-10 h-10 rounded-xl ${rem.iconBoxClass} flex items-center justify-center`}
                          >
                            <span className="material-symbols-outlined text-[22px]">
                              {rem.icon}
                            </span>
                          </div>
                          {rem.unread && (
                            <span className="unread-dot absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-primary ring-2 ring-surface-container-low"></span>
                          )}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`px-2 py-0.5 rounded bg-surface-container-high ${rem.categoryClass} font-label-sm text-label-sm`}
                            >
                              {rem.category}
                            </span>
                            {rem.urgent && (
                              <span className="px-2 py-0.5 rounded bg-error/15 text-error font-label-sm text-label-sm flex items-center gap-0.5">
                                <span className="material-symbols-outlined text-[12px]">bolt</span>
                                <span>Khẩn</span>
                              </span>
                            )}
                          </div>
                          <h3 className="font-headline-sm text-headline-sm text-on-surface truncate mt-1">
                            {rem.title}
                          </h3>
                        </div>
                      </div>

                      {/* Toggle Switch */}
                      <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
                        <input
                          checked={rem.enabled}
                          className="sr-only peer"
                          onChange={() => toggleReminderState(rem.id)}
                          type="checkbox"
                        />
                        <div className="w-11 h-6 bg-surface-container-highest peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-surface peer-checked:bg-primary after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-on-surface after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
                      </label>
                    </div>

                    {/* Time and Quick Controls Bottom Row */}
                    <div className="flex items-center justify-between pt-1 border-t border-surface-container-high/40">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-label-numeric text-headline-sm ${
                            rem.timeHighlight ? 'text-primary' : 'text-on-surface'
                          } tracking-tight`}
                        >
                          {rem.time}
                        </span>
                        <span className="text-outline text-label-sm font-label-sm">
                          {rem.dayLabel}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        {rem.unread && (
                          <button
                            className="mark-read-btn p-2 rounded-lg text-outline hover:text-primary hover:bg-surface-container-high transition-colors"
                            onClick={() => markReadSingle(rem.id)}
                            title="Đánh dấu đã đọc"
                            type="button"
                          >
                            <span className="material-symbols-outlined text-[19px]">
                              check_circle
                            </span>
                          </button>
                        )}
                        <button
                          className="p-2 rounded-lg text-outline hover:text-on-surface hover:bg-surface-container-high transition-colors"
                          onClick={() => openEditModal(rem)}
                          title="Chỉnh sửa nhắc nhở"
                          type="button"
                        >
                          <span className="material-symbols-outlined text-[19px]">edit</span>
                        </button>
                        <button
                          className="p-2 rounded-lg text-outline hover:text-error hover:bg-error-container/20 transition-colors"
                          onClick={() => deleteReminder(rem.id)}
                          title="Xóa nhắc nhở"
                          type="button"
                        >
                          <span className="material-symbols-outlined text-[19px]">delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {/* Group 2: Lặp lại / Định kỳ */}
          {recurringList.length > 0 && (
            <section
              className="mt-space-lg px-gutter-mobile flex flex-col gap-space-xs"
              id="section-recurring"
            >
              <div className="flex items-center justify-between px-1 py-1">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-secondary"></span>
                  <h2 className="font-headline-sm text-headline-sm text-on-surface tracking-tight">
                    Lặp lại / Định kỳ
                  </h2>
                </div>
                <span className="font-label-numeric text-label-sm text-outline" id="recurringCount">
                  {totalRecurringCount} mục
                </span>
              </div>

              {recurringList.map((rem) => {
                const isDeleting = deletingIds[rem.id];
                return (
                  <div
                    className={`reminder-card group relative w-full bg-surface-container-low rounded-xl p-3.5 transition-all duration-200 hover:bg-surface-container shadow-sm flex flex-col gap-3 ${
                      !rem.enabled ? 'opacity-60' : ''
                    }`}
                    key={rem.id}
                    style={
                      isDeleting
                        ? { transform: 'translateX(60px)', opacity: 0 }
                        : undefined
                    }
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="relative shrink-0 mt-0.5">
                          <div
                            className={`w-10 h-10 rounded-xl ${rem.iconBoxClass} flex items-center justify-center`}
                          >
                            <span className="material-symbols-outlined text-[22px]">
                              {rem.icon}
                            </span>
                          </div>
                          {rem.unread && (
                            <span className="unread-dot absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-primary ring-2 ring-surface-container-low"></span>
                          )}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`px-2 py-0.5 rounded bg-surface-container-high ${rem.categoryClass} font-label-sm text-label-sm`}
                            >
                              {rem.category}
                            </span>
                            {rem.recurrenceBadge && (
                              <span
                                className={`px-2 py-0.5 rounded ${rem.recurrenceBadgeClass} font-label-sm text-label-sm flex items-center gap-1`}
                              >
                                <span className="material-symbols-outlined text-[13px]">
                                  {rem.recurrenceIcon || 'sync'}
                                </span>
                                <span>{rem.recurrenceBadge}</span>
                              </span>
                            )}
                          </div>
                          <h3 className="font-headline-sm text-headline-sm text-on-surface truncate mt-1">
                            {rem.title}
                          </h3>
                        </div>
                      </div>

                      <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
                        <input
                          checked={rem.enabled}
                          className="sr-only peer"
                          onChange={() => toggleReminderState(rem.id)}
                          type="checkbox"
                        />
                        <div className="w-11 h-6 bg-surface-container-highest peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-surface peer-checked:bg-primary after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-on-surface after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
                      </label>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-surface-container-high/40">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-label-numeric text-headline-sm ${
                            !rem.enabled ? 'text-outline' : 'text-on-surface'
                          } tracking-tight`}
                        >
                          {rem.time}
                        </span>
                        <span className="text-outline text-label-sm font-label-sm">
                          {rem.dayLabel}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        {rem.unread && (
                          <button
                            className="mark-read-btn p-2 rounded-lg text-outline hover:text-primary hover:bg-surface-container-high transition-colors"
                            onClick={() => markReadSingle(rem.id)}
                            title="Đánh dấu đã đọc"
                            type="button"
                          >
                            <span className="material-symbols-outlined text-[19px]">
                              check_circle
                            </span>
                          </button>
                        )}
                        <button
                          className="p-2 rounded-lg text-outline hover:text-on-surface hover:bg-surface-container-high transition-colors"
                          onClick={() => openEditModal(rem)}
                          title="Chỉnh sửa nhắc nhở"
                          type="button"
                        >
                          <span className="material-symbols-outlined text-[19px]">edit</span>
                        </button>
                        <button
                          className="p-2 rounded-lg text-outline hover:text-error hover:bg-error-container/20 transition-colors"
                          onClick={() => deleteReminder(rem.id)}
                          title="Xóa nhắc nhở"
                          type="button"
                        >
                          <span className="material-symbols-outlined text-[19px]">delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {/* Empty State */}
          {totalVisible === 0 && (
            <div
              className="flex flex-col items-center justify-center py-16 px-gutter text-center"
              id="emptyRemindersState"
            >
              <div className="w-16 h-16 rounded-full bg-surface-container-low flex items-center justify-center text-outline mb-3">
                <span className="material-symbols-outlined text-[32px]">event_available</span>
              </div>
              <p className="font-headline-sm text-headline-sm text-on-surface">
                Không có nhắc nhở nào
              </p>
              <p className="font-body-sm text-body-sm text-outline mt-1 max-w-xs">
                Tuyệt vời, bạn đã hoàn tất hoặc không có lịch báo cho bộ lọc hiện tại.
              </p>
            </div>
          )}

          {/* Ergonomic Bottom Floating CTA Button (+ Thêm nhắc nhở) */}
          <div className="fixed bottom-20 right-4 left-4 z-40 flex items-center justify-end pointer-events-none">
            <button
              className="pointer-events-auto flex items-center gap-2 bg-primary text-on-primary font-headline-sm text-headline-sm px-5 py-3.5 rounded-full shadow-[0_12px_24px_-6px_rgba(78,222,163,0.4)] hover:bg-primary-fixed transition-all duration-200 active:scale-95"
              onClick={openAddModal}
              type="button"
            >
              <span className="material-symbols-outlined text-[22px]">add</span>
              <span>Thêm nhắc nhở</span>
            </button>
          </div>

          {/* Shared Add/Edit Bottom Sheet Modal */}
          {modalOpen && (
            <div
              className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-background/80 backdrop-blur-sm transition-opacity p-0 sm:p-4"
              id="reminderModal"
              onClick={closeModal}
            >
              <div
                className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-surface-container-low rounded-t-2xl sm:rounded-2xl p-space-md pb-8 flex flex-col gap-space-md shadow-2xl animate-in slide-in-from-bottom duration-200 border-t border-outline-variant/30"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Drag handle */}
                <div className="w-10 h-1 bg-surface-container-highest rounded-full mx-auto -mt-1 mb-1"></div>
                <div className="flex items-center justify-between">
                  <h3 className="font-headline-md text-headline-md text-on-surface" id="modalTitle">
                    {editCardId ? 'Chỉnh sửa nhắc nhở' : 'Thêm nhắc nhở'}
                  </h3>
                  <button
                    className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-outline hover:text-on-surface"
                    onClick={closeModal}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[18px]">close</span>
                  </button>
                </div>
                <form className="flex flex-col gap-3" id="reminderForm" onSubmit={handleFormSubmit}>
                  {/* Title Input */}
                  <div className="flex flex-col gap-1">
                    <label className="font-label-sm text-label-sm text-on-surface-variant">
                      Tên nhắc nhở
                    </label>
                    <input
                      className="w-full bg-surface-container text-on-surface font-body-md text-body-md px-3.5 py-2.5 rounded-xl outline-none border border-transparent focus:border-primary"
                      id="formTitle"
                      onChange={(e) => setFormTitle(e.target.value)}
                      placeholder="Ví dụ: Họp hội đồng quản trị, Uống thuốc..."
                      required
                      type="text"
                      value={formTitle}
                    />
                  </div>
                  {/* Grid: Time & Category */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <label className="font-label-sm text-label-sm text-on-surface-variant">
                        Thời gian
                      </label>
                      <input
                        className="w-full bg-surface-container text-on-surface font-label-numeric text-label-numeric px-3 py-2.5 rounded-xl outline-none"
                        id="formTime"
                        onChange={(e) => setFormTime(e.target.value)}
                        required
                        type="time"
                        value={formTime}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="font-label-sm text-label-sm text-on-surface-variant">
                        Danh mục
                      </label>
                      <select
                        className="w-full bg-surface-container text-on-surface font-body-md text-body-md px-3 py-2.5 rounded-xl outline-none"
                        id="formCategory"
                        onChange={(e) => setFormCategory(e.target.value)}
                        value={formCategory}
                      >
                        <option value="Tài chính">Tài chính</option>
                        <option value="Sức khỏe">Sức khỏe</option>
                        <option value="Công việc">Công việc</option>
                        <option value="Cá nhân">Cá nhân</option>
                      </select>
                    </div>
                  </div>
                  {/* Recurrence selector */}
                  <div className="flex flex-col gap-1.5">
                    <label className="font-label-sm text-label-sm text-on-surface-variant flex items-center gap-1">
                      <span className="material-symbols-outlined text-[15px] text-secondary">
                        autorenew
                      </span>
                      <span>Thiết lập lặp lại / định kỳ</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        className="w-full bg-surface-container text-on-surface font-body-md text-body-md px-3 py-2.5 rounded-xl outline-none"
                        id="formRecurrence"
                        onChange={(e) => setFormRecurrence(e.target.value)}
                        value={formRecurrence}
                      >
                        <option value="Một lần">Một lần (Không lặp)</option>
                        <option value="Hàng ngày">Hàng ngày</option>
                        <option value="T2 - T6">T2 - T6 (Ngày làm việc)</option>
                        <option value="Ngày 25 hàng tháng">Ngày 25 hàng tháng</option>
                        <option value="Mỗi 2h">Mỗi 2h</option>
                      </select>
                      <div className="flex items-center gap-2 px-3 py-2.5 bg-surface-container rounded-xl">
                        <input
                          checked={formUrgent}
                          className="w-4 h-4 rounded text-primary accent-primary"
                          id="formUrgent"
                          onChange={(e) => setFormUrgent(e.target.checked)}
                          type="checkbox"
                        />
                        <label
                          className="font-body-sm text-body-sm text-on-surface cursor-pointer select-none"
                          htmlFor="formUrgent"
                        >
                          Khẩn cấp
                        </label>
                      </div>
                    </div>
                  </div>
                  {/* Action Buttons */}
                  <div className="flex items-center justify-end gap-2 mt-3">
                    <button
                      className="px-4 py-2.5 rounded-xl text-outline hover:text-on-surface font-headline-sm text-body-md transition-colors"
                      onClick={closeModal}
                      type="button"
                    >
                      Hủy
                    </button>
                    <button
                      className="px-5 py-2.5 rounded-xl bg-primary text-on-primary font-headline-sm text-body-md hover:bg-primary-fixed shadow-md transition-all active:scale-95"
                      type="submit"
                    >
                      Lưu nhắc nhở
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Bottom Navigation Bar */}
      <MobileBottomNav />
    </div>
  );
}
