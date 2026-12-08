import React, { useState, useRef } from 'react';
import { NavLink, useNavigate, useOutletContext } from 'react-router-dom';
import MobileBottomNav from '../../components/layout/MobileBottomNav';

const VIEW_MODES = ['Ngày', 'Tuần', 'Tháng', 'Năm'];

const CATEGORY_FILTERS = [
  { key: 'all', label: 'Tất cả', dotClass: 'bg-primary' },
  { key: 'Công việc', label: 'Công việc', dotClass: 'bg-primary-container' },
  { key: 'Học tập', label: 'Học tập', dotClass: 'bg-sky-400' },
  { key: 'Cá nhân', label: 'Cá nhân', dotClass: 'bg-violet-400' },
  { key: 'Gia đình', label: 'Gia đình', dotClass: 'bg-amber-400' },
  { key: 'Giải trí', label: 'Giải trí', dotClass: 'bg-rose-400' }
];

const isSampleSchedule = (s) => {
  if (!s || !s.id) return true;
  const idStr = String(s.id);
  return (
    /^sch-\d{1,2}$/.test(idStr) ||
    idStr.startsWith('mock_') ||
    idStr.startsWith('sample_') ||
    Boolean(s.isMock) ||
    Boolean(s.isSample)
  );
};

const CATEGORY_STYLE_MAP = {
  'Công việc': {
    startTimeClass: 'text-primary',
    locationIcon: 'apartment',
    categoryPillClass: 'bg-primary-container/20 text-primary-fixed',
    categoryDotClass: 'bg-primary-container',
    reminderIconClass: 'text-primary'
  },
  'Học tập': {
    startTimeClass: 'text-on-surface',
    locationIcon: 'local_library',
    categoryPillClass: 'bg-sky-500/20 text-sky-300',
    categoryDotClass: 'bg-sky-400',
    reminderIconClass: 'text-sky-400'
  },
  'Cá nhân': {
    startTimeClass: 'text-violet-300',
    locationIcon: 'person',
    categoryPillClass: 'bg-violet-100 text-violet-700',
    categoryDotClass: 'bg-violet-500',
    reminderIconClass: 'text-violet-600'
  },
  'Gia đình': {
    startTimeClass: 'text-amber-700',
    locationIcon: 'restaurant',
    categoryPillClass: 'bg-amber-100 text-amber-700',
    categoryDotClass: 'bg-amber-500',
    reminderIconClass: 'text-amber-600'
  },
  'Giải trí': {
    startTimeClass: 'text-rose-700',
    locationIcon: 'sports_tennis',
    categoryPillClass: 'bg-rose-100 text-rose-700',
    categoryDotClass: 'bg-rose-500',
    reminderIconClass: 'text-rose-600'
  }
};

export default function CalendarPage() {
  const navigate = useNavigate();
  const outletCtx = useOutletContext();
  const searchInputRef = useRef(null);

  const [schedules, setSchedules] = useState(() => {
    try {
      const stored = localStorage.getItem('lifehub_user_calendar_schedules');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          return parsed.filter(s => !isSampleSchedule(s));
        }
      }
    } catch {}
    return [];
  });

  React.useEffect(() => {
    try {
      localStorage.setItem('lifehub_user_calendar_schedules', JSON.stringify(schedules));
    } catch {}
  }, [schedules]);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('Ngày');
  const [activeCategory, setActiveCategory] = useState('all');

  // Conflict resolution state
  const [conflictResolving, setConflictResolving] = useState(false);
  const [conflictResolved, setConflictResolved] = useState(false);

  // Add button loading feedback & modal state
  const [addBtnLoading, setAddBtnLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formTitle, setFormTitle] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formStartTime, setFormStartTime] = useState('09:00');
  const [formEndTime, setFormEndTime] = useState('10:00');
  const [formCategory, setFormCategory] = useState('Công việc');
  const [formReminder, setFormReminder] = useState('Báo trước 15p');
  const [formRecurrence, setFormRecurrence] = useState('Một lần');

  const handleConflictResolution = () => {
    setConflictResolving(true);
    setTimeout(() => {
      setConflictResolving(false);
      setConflictResolved(true);
    }, 350);
  };

  const handleOpenAddSchedule = () => {
    setAddBtnLoading(true);
    setTimeout(() => {
      setAddBtnLoading(false);
      setEditingId(null);
      setFormTitle('');
      setFormLocation('');
      setFormStartTime('09:00');
      setFormEndTime('10:00');
      setFormCategory('Công việc');
      setFormReminder('Báo trước 15p');
      setFormRecurrence('Một lần');
      setModalOpen(true);
    }, 450);
  };

  const handleOpenEditSchedule = (item) => {
    setEditingId(item.id);
    setFormTitle(item.title);
    setFormLocation(item.location);
    setFormStartTime(item.startTime);
    setFormEndTime(item.endTime);
    setFormCategory(item.category);
    setFormReminder(item.badges?.[0]?.text || 'Báo trước 15p');
    setFormRecurrence(item.badges?.[1]?.text || 'Một lần');
    setModalOpen(true);
  };

  const handleDeleteSchedule = (id) => {
    setSchedules((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSaveSchedule = (e) => {
    e.preventDefault();
    const cleanTitle = formTitle.trim();
    if (!cleanTitle) return;

    const styleMeta = CATEGORY_STYLE_MAP[formCategory] || CATEGORY_STYLE_MAP['Công việc'];
    const badges = [
      {
        icon: 'notifications_active',
        iconClass: styleMeta.reminderIconClass,
        text: formReminder
      }
    ];
    if (formRecurrence && formRecurrence !== 'Một lần') {
      badges.push({
        icon: 'sync',
        iconClass: 'text-secondary',
        text: formRecurrence
      });
    }

    if (editingId) {
      setSchedules((prev) =>
        prev.map((item) =>
          item.id === editingId
            ? {
                ...item,
                title: cleanTitle,
                location: formLocation.trim() || 'Online / Chưa đặt địa điểm',
                startTime: formStartTime,
                endTime: formEndTime,
                category: formCategory,
                startTimeClass: styleMeta.startTimeClass,
                locationIcon: styleMeta.locationIcon,
                categoryPillClass: styleMeta.categoryPillClass,
                categoryDotClass: styleMeta.categoryDotClass,
                badges
              }
            : item
        )
      );
    } else {
      const newSchedule = {
        id: `cal_${Date.now()}`,
        startTime: formStartTime,
        endTime: formEndTime,
        duration: '60p',
        startTimeClass: styleMeta.startTimeClass,
        title: cleanTitle,
        locationIcon: styleMeta.locationIcon,
        location: formLocation.trim() || 'Phòng họp / Online',
        category: formCategory,
        categoryPillClass: styleMeta.categoryPillClass,
        categoryDotClass: styleMeta.categoryDotClass,
        badges
      };
      setSchedules((prev) => [...prev, newSchedule]);
    }

    setModalOpen(false);
  };

  const filteredSchedules = schedules.filter((item) => {
    if (activeCategory !== 'all' && item.category !== activeCategory) {
      return false;
    }
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const haystack = `${item.title} ${item.location} ${item.category} ${item.startTime} ${item.endTime}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="velox-tasks bg-surface text-on-surface antialiased flex flex-col min-h-screen selection:bg-primary selection:text-on-primary w-full">
      {/* Top Sticky Header (Không bao giờ đè lên nội dung bên dưới) */}
      <header className="sticky top-0 w-full z-40 pt-safe bg-surface/90 backdrop-blur-xl shadow-[0_1px_12px_rgba(0,0,0,0.4)]">
        <div className="h-16 px-margin-mobile flex items-center justify-between">
          <div className="flex items-center gap-space-xs">
            <button
              aria-label="Mở menu"
              className="md:hidden w-10 h-10 -ml-2 rounded-xl flex items-center justify-center text-on-surface hover:text-primary active:scale-95 transition-all bg-transparent border-0 outline-none p-0"
              onClick={outletCtx?.openSidebar}
              type="button"
            >
              <span className="material-symbols-outlined text-[24px]">menu</span>
            </button>
            <h1 className="text-headline-md font-headline-md text-on-surface tracking-tight truncate max-w-[150px]">
              Lịch Trình
            </h1>
          </div>
          <div className="flex items-center gap-space-xs">
            <button
              aria-label="Tìm kiếm"
              className="w-11 h-11 flex items-center justify-center rounded-full text-on-surface-variant hover:text-on-surface transition-colors"
              onClick={() => searchInputRef.current?.focus()}
              type="button"
            >
              <span className="material-symbols-outlined text-[22px]">search</span>
            </button>
            <button
              aria-label="Thông báo"
              className="w-11 h-11 flex items-center justify-center rounded-full text-on-surface-variant hover:text-on-surface transition-colors relative"
              onClick={() => navigate('/notifications')}
              type="button"
            >
              <span className="material-symbols-outlined text-[22px]">notifications</span>
              <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-primary-container ring-2 ring-surface"></span>
            </button>
            <div className="pl-space-xs">
              <button
                type="button"
                onClick={() => navigate('/profile')}
                className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shadow-[0_0_12px_rgba(16,185,129,0.3)] hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                title="Xem hồ sơ cá nhân"
                aria-label="Hồ sơ cá nhân"
              >
                <span className="material-symbols-outlined text-on-primary text-[18px]">person</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="flex flex-col relative w-full pt-3 pb-28 bg-surface flex-1">
        <div className="flex flex-col w-full pb-6">
          {/* Top Navigation & Controls Module */}
          <section className="px-margin-mobile pt-1 flex flex-col gap-space-sm">
            {/* Quick Search Pill Bar (Chức năng 10) */}
            <div className="relative flex items-center bg-surface-container-high rounded-full shadow-sm">
              <span className="material-symbols-outlined text-outline ml-3.5 text-[20px] select-none">
                search
              </span>
              <input
                className="w-full bg-transparent py-2.5 pl-2.5 pr-10 text-on-surface placeholder:text-outline text-body-md font-body-md focus:outline-none"
                id="scheduleSearchInput"
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tên sự kiện, phòng họp, địa điểm..."
                ref={searchInputRef}
                type="text"
                value={searchQuery}
              />
              <button
                aria-label="Xóa tìm kiếm"
                className="absolute right-2.5 w-7 h-7 flex items-center justify-center rounded-full text-outline-variant hover:text-on-surface active:bg-surface-variant transition-colors"
                id="clearSearchBtn"
                onClick={() => {
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                type="button"
              >
                <span className="material-symbols-outlined text-[16px]">cancel</span>
              </button>
            </div>

            {/* Date Header & Calendar Selector Button */}
            <div className="flex items-center justify-between mt-1 px-1">
              <div className="flex items-center gap-space-xs">
                <span className="text-on-surface font-headline-md text-headline-md tracking-tight">
                  {`Tháng ${new Date().getMonth() + 1}, ${new Date().getFullYear()}`}
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-primary-container"></span>
              </div>
              <button
                className="flex items-center gap-1.5 px-3 py-1.5 bg-surface-container-high rounded-full text-on-surface text-body-sm font-body-sm active:scale-95 transition-transform"
                type="button"
              >
                <span className="material-symbols-outlined text-primary text-[18px]">
                  calendar_month
                </span>
                <span className="font-label-numeric text-label-numeric">
                  {`${new Date().getDate()} Th ${new Date().getMonth() + 1}`}
                </span>
                <span className="material-symbols-outlined text-outline text-[16px]">
                  expand_more
                </span>
              </button>
            </div>

            {/* View Mode Switcher Pills (Chức năng 1) */}
            <div className="grid grid-cols-4 p-1 bg-surface-container-lowest rounded-full shadow-inner">
              {VIEW_MODES.map((mode) => {
                const isActive = viewMode === mode;
                return (
                  <button
                    className={
                      isActive
                        ? 'py-1.5 rounded-full text-center font-headline-sm text-label-numeric bg-primary text-on-primary font-semibold shadow-[0_2px_10px_rgba(78,222,163,0.25)] transition-all'
                        : 'py-1.5 rounded-full text-center font-headline-sm text-label-numeric text-on-surface-variant hover:text-on-surface transition-all'
                    }
                    key={mode}
                    onClick={() => setViewMode(mode)}
                    type="button"
                  >
                    {mode}
                  </button>
                );
              })}
            </div>

            {/* Horizontal Category Filter Slider (Chức năng 5) */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 -mx-margin-mobile px-margin-mobile">
              {CATEGORY_FILTERS.map((cat) => {
                const isSelected = activeCategory === cat.key;
                return (
                  <button
                    className={`flex-shrink-0 flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-body-sm font-body-sm active:opacity-80 transition-colors ${
                      isSelected
                        ? 'bg-primary/15 text-primary'
                        : 'bg-surface-container text-on-surface-variant'
                    }`}
                    key={cat.key}
                    onClick={() => setActiveCategory(cat.key)}
                    type="button"
                  >
                    <span className={`w-2 h-2 rounded-full ${cat.dotClass}`}></span>
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Timeline Schedule Cards Stream (Chức năng 3, 4, 6, 7, 8) */}
          <section className="px-margin-mobile mt-space-md flex flex-col gap-space-sm">
            <div className="flex items-center justify-between px-1">
              <span className="font-label-sm text-label-sm text-outline uppercase tracking-wider">
                {`Hôm nay • ${new Date().toLocaleDateString('vi-VN', { weekday: 'long' })}`}
              </span>
              <span className="font-label-numeric text-label-sm text-primary">
                {filteredSchedules.length} sự kiện
              </span>
            </div>

            {filteredSchedules.length > 0 ? (
              filteredSchedules.map((card) => (
                <div
                  className="schedule-card relative bg-surface-container rounded-xl p-3.5 flex flex-col gap-2.5 shadow-sm transition-all"
                  key={card.id}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-baseline gap-2">
                      <span
                        className={`font-label-numeric text-headline-sm ${card.startTimeClass}`}
                      >
                        {card.startTime}
                      </span>
                      <span className="font-label-numeric text-label-sm text-outline">
                        - {card.endTime}
                      </span>
                      <span className="font-label-sm text-label-sm text-on-surface-variant bg-surface-container-high px-2 py-0.5 rounded-full">
                        {card.duration}
                      </span>
                    </div>
                    {/* Actions: Sửa (Chức năng 3) & Xóa (Chức năng 4) */}
                    <div className="flex items-center gap-1">
                      <button
                        aria-label="Chỉnh sửa"
                        className="w-8 h-8 rounded-full flex items-center justify-center text-outline hover:text-on-surface active:bg-surface-container-high"
                        onClick={() => handleOpenEditSchedule(card)}
                        type="button"
                      >
                        <span className="material-symbols-outlined text-[18px]">edit</span>
                      </button>
                      <button
                        aria-label="Xóa"
                        className="w-8 h-8 rounded-full flex items-center justify-center text-outline hover:text-error active:bg-surface-container-high"
                        onClick={() => handleDeleteSchedule(card.id)}
                        type="button"
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-headline-sm text-headline-sm text-on-surface">
                      {card.title}
                    </h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-1 mt-0.5">
                      <span className="material-symbols-outlined text-[15px] text-outline">
                        {card.locationIcon}
                      </span>
                      {card.location}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span
                      className={`px-2.5 py-0.5 rounded-full ${card.categoryPillClass} text-label-sm font-label-sm flex items-center gap-1`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${card.categoryDotClass}`}></span>
                      {card.category}
                    </span>
                    {card.badges?.map((b, idx) => (
                      <span
                        className="px-2.5 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant text-label-sm font-label-sm flex items-center gap-1"
                        key={idx}
                      >
                        <span className={`material-symbols-outlined text-[13px] ${b.iconClass}`}>
                          {b.icon}
                        </span>
                        {b.text}
                      </span>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center p-8 rounded-2xl bg-surface-container text-center gap-2">
                <div className="w-12 h-12 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface-variant">
                  <span className="material-symbols-outlined text-[24px]">event_busy</span>
                </div>
                <span className="font-body-md text-on-surface font-medium">Chưa có lịch trình nào</span>
                <span className="font-body-sm text-on-surface-variant text-xs">Thêm lịch trình hoặc cuộc họp để quản lý thời gian hiệu quả</span>
                <button
                  onClick={handleOpenAddSchedule}
                  className="mt-2 px-4 py-1.5 rounded-full bg-primary text-on-primary font-label-sm text-xs font-semibold hover:brightness-110 transition-all"
                  type="button"
                >
                  + Thêm lịch trình
                </button>
              </div>
            )}
          </section>

          {/* One-Handed Primary Floating Action Button (Chức năng 2 - Thêm lịch trình) */}
          <aside className="sticky bottom-20 z-30 px-margin-mobile mt-space-lg w-full flex justify-center">
            <button
              className="w-full max-w-sm h-14 bg-primary text-on-primary font-headline-sm text-headline-sm rounded-full flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(78,222,163,0.35)] active:scale-95 transition-all"
              id="addNewScheduleBtn"
              onClick={handleOpenAddSchedule}
              type="button"
            >
              {addBtnLoading ? (
                <>
                  <span className="material-symbols-outlined animate-spin text-[22px]">
                    progress_activity
                  </span>
                  <span>Đang mở biểu mẫu...</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[24px]">add_circle</span>
                  <span>Thêm lịch trình mới</span>
                </>
              )}
            </button>
          </aside>
        </div>

        {/* Add / Edit Schedule Modal (z-[100] nằm trên thanh điều hướng đáy, không bị che) */}
        {modalOpen && (
          <div
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-background/80 backdrop-blur-sm p-0 sm:p-4"
            onClick={() => setModalOpen(false)}
          >
            <div
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-surface-container-low rounded-t-2xl sm:rounded-2xl p-space-md pb-8 flex flex-col gap-space-md shadow-2xl border-t border-outline-variant/30"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-10 h-1 bg-surface-container-highest rounded-full mx-auto -mt-1 mb-1"></div>
              <div className="flex items-center justify-between">
                <h3 className="font-headline-md text-headline-md text-on-surface">
                  {editingId ? 'Chỉnh sửa lịch trình' : 'Thêm lịch trình mới'}
                </h3>
                <button
                  className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-outline hover:text-on-surface"
                  onClick={() => setModalOpen(false)}
                  type="button"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>
              <form className="flex flex-col gap-3" onSubmit={handleSaveSchedule}>
                <div className="flex flex-col gap-1">
                  <label className="font-label-sm text-label-sm text-on-surface-variant">
                    Tên sự kiện / Lịch trình
                  </label>
                  <input
                    className="w-full bg-surface-container text-on-surface font-body-md text-body-md px-3.5 py-2.5 rounded-xl outline-none border border-transparent focus:border-primary"
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="Ví dụ: Họp chiến lược, Tập thể thao..."
                    required
                    type="text"
                    value={formTitle}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-label-sm text-label-sm text-on-surface-variant">
                    Địa điểm / Phòng họp
                  </label>
                  <input
                    className="w-full bg-surface-container text-on-surface font-body-md text-body-md px-3.5 py-2.5 rounded-xl outline-none border border-transparent focus:border-primary"
                    onChange={(e) => setFormLocation(e.target.value)}
                    placeholder="Ví dụ: Phòng họp A1 / Google Meet"
                    type="text"
                    value={formLocation}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <label className="font-label-sm text-label-sm text-on-surface-variant">
                      Bắt đầu
                    </label>
                    <input
                      className="w-full bg-surface-container text-on-surface font-label-numeric text-label-numeric px-3 py-2.5 rounded-xl outline-none"
                      onChange={(e) => setFormStartTime(e.target.value)}
                      required
                      type="time"
                      value={formStartTime}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="font-label-sm text-label-sm text-on-surface-variant">
                      Kết thúc
                    </label>
                    <input
                      className="w-full bg-surface-container text-on-surface font-label-numeric text-label-numeric px-3 py-2.5 rounded-xl outline-none"
                      onChange={(e) => setFormEndTime(e.target.value)}
                      required
                      type="time"
                      value={formEndTime}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <label className="font-label-sm text-label-sm text-on-surface-variant">
                      Danh mục
                    </label>
                    <select
                      className="w-full bg-surface-container text-on-surface font-body-md text-body-md px-3 py-2.5 rounded-xl outline-none"
                      onChange={(e) => setFormCategory(e.target.value)}
                      value={formCategory}
                    >
                      <option value="Công việc">Công việc</option>
                      <option value="Học tập">Học tập</option>
                      <option value="Cá nhân">Cá nhân</option>
                      <option value="Gia đình">Gia đình</option>
                      <option value="Giải trí">Giải trí</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="font-label-sm text-label-sm text-on-surface-variant">
                      Nhắc trước
                    </label>
                    <select
                      className="w-full bg-surface-container text-on-surface font-body-md text-body-md px-3 py-2.5 rounded-xl outline-none"
                      onChange={(e) => setFormReminder(e.target.value)}
                      value={formReminder}
                    >
                      <option value="Báo trước 10p">Báo trước 10p</option>
                      <option value="Báo trước 15p">Báo trước 15p</option>
                      <option value="Báo trước 30p">Báo trước 30p</option>
                      <option value="Báo trước 1 ngày">Báo trước 1 ngày</option>
                    </select>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2 mt-2">
                  <button
                    className="px-4 py-2.5 rounded-xl text-outline hover:text-on-surface font-headline-sm text-body-md transition-colors"
                    onClick={() => setModalOpen(false)}
                    type="button"
                  >
                    Hủy
                  </button>
                  <button
                    className="px-5 py-2.5 rounded-xl bg-primary text-on-primary font-headline-sm text-body-md hover:bg-primary-fixed shadow-md transition-all active:scale-95"
                    type="submit"
                  >
                    Lưu lịch trình
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Navigation Bar */}
      <MobileBottomNav />
    </div>
  );
}
