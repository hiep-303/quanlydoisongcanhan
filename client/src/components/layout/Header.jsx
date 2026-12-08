import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { api } from '../../services/api';
import {
  Menu,
  Sun,
  Moon,
  Bell,
  Sparkles,
  Calendar as CalendarIcon
} from 'lucide-react';

export default function Header({ onMenuClick }) {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [notifItems, setNotifItems] = useState([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);

  const fetchNotifList = async () => {
    try {
      setLoadingNotifs(true);
      const res = await api.get('/notifications?limit=15');
      if (res.success) {
        setNotifItems(res.data || []);
        setUnreadCount(res.unreadCount ?? (res.data || []).filter((n) => !n.is_read).length);
      }
    } catch {
      // ignore
    } finally {
      setLoadingNotifs(false);
    }
  };

  const handleToggleNotifs = () => {
    const next = !showNotifMenu;
    setShowNotifMenu(next);
    if (next) {
      fetchNotifList();
      if (location.pathname === '/help') {
        window.dispatchEvent(new CustomEvent('lifehub:open-feedback-replies'));
      }
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all', {});
      setNotifItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const handleClickNotif = async (notif) => {
    try {
      if (!notif.is_read) {
        await api.patch(`/notifications/${notif.id}/read`, {});
        setNotifItems((prev) => prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n)));
        setUnreadCount((c) => Math.max(0, c - 1));
      }
    } catch {
      // ignore
    }
    setShowNotifMenu(false);
    if (notif.link) {
      navigate(notif.link);
      if (notif.link === '/help') {
        setTimeout(() => window.dispatchEvent(new CustomEvent('lifehub:open-feedback-replies')), 120);
      }
    }
  };

  useEffect(() => {
    let mounted = true;
    async function fetchUnread() {
      try {
        const res = await api.get('/notifications?is_read=0&limit=1');
        if (mounted && res.success) {
          setUnreadCount(res.unreadCount || 0);
        }
      } catch (e) {
        // quiet error on header polling
      }
    }
    fetchUnread();
    const interval = setInterval(fetchUnread, 30000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [location.pathname]);

  const titles = {
    '/dashboard': 'Tổng quan',
    '/goals': 'Mục tiêu',
    '/tasks': 'Công việc',
    '/finance': 'Tài chính',
    '/reminders': 'Nhắc nhở',
    '/calendar': 'Lịch trình',
    '/notes': 'Ghi chú',
    '/reports': 'Báo cáo',
    '/profile': 'Hồ sơ',
    '/settings': 'Cài đặt',
    '/mobile-test': 'Kiểm thử',
    '/help': 'Đánh giá & Phản hồi',
    '/admin': 'Quản trị',
    '/admin/users': 'Người dùng',
    '/admin/feedback': 'Phản hồi người dùng'
  };

  const currentTitle = titles[location.pathname] || 'LifeHub';

  const todayFormatted = new Intl.DateTimeFormat('vi-VN', {
    weekday: 'short',
    day: 'numeric',
    month: 'numeric',
    year: 'numeric'
  }).format(new Date());

  return (
    <header className="header-bar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
        <button
          className="btn btn-icon btn-secondary mobile-menu-trigger"
          onClick={onMenuClick}
          title="Mở menu"
          style={{ width: '38px', height: '38px', minWidth: '38px', minHeight: '38px', padding: 0 }}
        >
          <Menu size={22} strokeWidth={2.2} />
        </button>

        <div style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <h1 style={{
            fontSize: '1.15rem',
            fontWeight: 800,
            lineHeight: 1.3,
            margin: 0,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}>
            {currentTitle}
          </h1>
          <div className="header-date" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            <CalendarIcon size={14} />
            <span style={{ textTransform: 'capitalize' }}>{todayFormatted}</span>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0, position: 'relative' }}>
        {/* Reminders / Notifications Icon with Badge & Popover */}
        <button
          className="btn btn-icon btn-secondary"
          onClick={handleToggleNotifs}
          style={{ width: '38px', height: '38px', minWidth: '38px', minHeight: '38px', padding: 0, position: 'relative' }}
          title="Thông báo & Phản hồi từ Admin"
          id="notifications-btn"
        >
          <Bell size={20} strokeWidth={2.2} />
          {unreadCount > 0 && (
            <span style={{
              position: 'absolute',
              top: '3px',
              right: '3px',
              width: '16px',
              height: '16px',
              borderRadius: '50%',
              backgroundColor: 'var(--danger)',
              color: '#fff',
              fontSize: '0.62rem',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid var(--bg-card)'
            }}>
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        {showNotifMenu && (
          <div style={{
            position: 'absolute',
            top: '46px',
            right: 0,
            width: '320px',
            maxWidth: 'calc(100vw - 24px)',
            maxHeight: '420px',
            overflowY: 'auto',
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            borderRadius: '14px',
            boxShadow: '0 14px 36px rgba(15, 23, 42, 0.16)',
            zIndex: 1200,
            padding: '12px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '8px', marginBottom: '8px', borderBottom: '1px solid var(--border-color)' }}>
              <strong style={{ fontSize: '0.9rem' }}>Thông báo ({unreadCount} mới)</strong>
              {unreadCount > 0 ? (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
                >
                  Đánh dấu đã đọc
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowNotifMenu(false)}
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  Đóng
                </button>
              )}
            </div>
            {loadingNotifs ? (
              <div style={{ padding: '16px', textAlign: 'center', fontSize: '0.84rem', color: 'var(--text-muted)' }}>Đang tải thông báo...</div>
            ) : notifItems.length === 0 ? (
              <div style={{ padding: '16px', textAlign: 'center', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>Chưa có thông báo nào.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {notifItems.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleClickNotif(n)}
                    style={{
                      textAlign: 'left',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: n.is_read ? '1px solid var(--border-color)' : '1px solid rgba(16, 185, 129, 0.45)',
                      backgroundColor: n.is_read ? 'var(--bg-tertiary)' : '#ecfdf5',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '3px' }}>
                      {!n.is_read && <span style={{ color: 'var(--primary)', marginRight: '5px' }}>●</span>}
                      {n.title}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.45, whiteSpace: 'pre-wrap' }}>
                      {n.message}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Profile Avatar click */}
        <div
          onClick={() => navigate('/profile')}
          style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '38px', height: '38px', flexShrink: 0 }}
          title="Xem hồ sơ cá nhân"
          id="header-profile-link"
        >
          <img
            src={user?.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'}
            alt={user?.name}
            style={{ width: '38px', height: '38px', borderRadius: '50%', border: '2px solid var(--primary)', objectFit: 'cover' }}
          />
        </div>
      </div>
    </header>
  );
}
