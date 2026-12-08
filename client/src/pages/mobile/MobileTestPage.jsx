import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
import { getApiBase } from '../../services/api';
import {
  Smartphone,
  Wifi,
  Server,
  Bell,
  Vibrate,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  RefreshCw,
  ExternalLink,
  Sliders,
  Layers,
  ArrowLeft
} from 'lucide-react';

export default function MobileTestPage() {
  const navigate = useNavigate();

  // Environment info
  const [platformInfo, setPlatformInfo] = useState({
    platform: 'web',
    isNative: false,
    screenSize: '',
    pixelRatio: 1,
    online: true,
    userAgent: ''
  });

  // API Connectivity Tester state
  const [customApiUrl, setCustomApiUrl] = useState('');
  const [pingStatus, setPingStatus] = useState({ state: 'idle', message: '', latency: null });
  const [currentResolvedBase, setCurrentResolvedBase] = useState('');

  // Notification state
  const [notifCountdown, setNotifCountdown] = useState(0);
  const [notifStatus, setNotifStatus] = useState('');

  // Haptic state
  const [hapticFeedback, setHapticFeedback] = useState('');

  // Safe area simulator state
  const [simulateNotch, setSimulateNotch] = useState(false);

  useEffect(() => {
    const isNative = Capacitor.isNativePlatform();
    const platform = Capacitor.getPlatform();

    setPlatformInfo({
      platform,
      isNative,
      screenSize: `${window.innerWidth} x ${window.innerHeight} px`,
      pixelRatio: window.devicePixelRatio || 1,
      online: navigator.onLine,
      userAgent: navigator.userAgent
    });

    const savedCustomUrl = localStorage.getItem('lifehub_custom_api_url') || '';
    setCustomApiUrl(savedCustomUrl || (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'));
    setCurrentResolvedBase(getApiBase());

    const handleOnline = () => setPlatformInfo(prev => ({ ...prev, online: true }));
    const handleOffline = () => setPlatformInfo(prev => ({ ...prev, online: false }));
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // 1. Ping Backend
  const handlePingServer = async (testUrl) => {
    const targetUrl = testUrl || customApiUrl || 'http://localhost:5000';
    const cleanUrl = targetUrl.replace(/\/+$/, '');
    setPingStatus({ state: 'loading', message: `Đang gửi ping đến ${cleanUrl}/health...`, latency: null });

    const startTime = performance.now();
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const res = await fetch(`${cleanUrl}/health`, { signal: controller.signal });
      clearTimeout(timeoutId);

      const latency = Math.round(performance.now() - startTime);
      if (res.ok) {
        const data = await res.json();
        setPingStatus({
          state: 'success',
          message: `Kết nối thành công! Server: ${data.service || 'LifeHub API'} (${latency}ms)`,
          latency
        });
      } else {
        setPingStatus({
          state: 'error',
          message: `Server phản hồi mã lỗi HTTP: ${res.status}`,
          latency
        });
      }
    } catch (err) {
      const latency = Math.round(performance.now() - startTime);
      setPingStatus({
        state: 'error',
        message: `Không thể kết nối (${err.message || 'Timeout / Network Error'}). Hãy kiểm tra xem server đã bật chưa và đúng địa chỉ IP máy chủ!`,
        latency
      });
    }
  };

  // 2. Save Custom API Base URL
  const handleSaveApiUrl = () => {
    const clean = customApiUrl.trim().replace(/\/+$/, '');
    if (clean) {
      localStorage.setItem('lifehub_custom_api_url', clean);
    } else {
      localStorage.removeItem('lifehub_custom_api_url');
    }
    setCurrentResolvedBase(getApiBase());
    setPingStatus({ state: 'idle', message: 'Đã lưu cấu hình API thành công!', latency: null });
  };

  const handleResetApiUrl = () => {
    localStorage.removeItem('lifehub_custom_api_url');
    setCustomApiUrl(import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000');
    setCurrentResolvedBase(getApiBase());
    setPingStatus({ state: 'idle', message: 'Đã khôi phục cấu hình API mặc định.', latency: null });
  };

  // 3. Test Haptics
  const testHaptic = async (type, style) => {
    try {
      if (type === 'impact') {
        await Haptics.impact({ style });
        setHapticFeedback(`Đã kích hoạt rung va chạm: ${style}`);
      } else if (type === 'notification') {
        await Haptics.notification({ type: style });
        setHapticFeedback(`Đã kích hoạt rung thông báo: ${style}`);
      } else if (type === 'vibrate') {
        await Haptics.vibrate({ duration: 300 });
        setHapticFeedback('Đã rung thiết bị 300ms');
      }
    } catch (e) {
      setHapticFeedback(`Trình duyệt / Nền tảng không hỗ trợ rung phần cứng (${e.message || 'Web'})`);
    }
    setTimeout(() => setHapticFeedback(''), 3000);
  };

  // 4. Test Local Notifications
  const testNotification = async () => {
    try {
      setNotifStatus('Đang xin quyền thông báo...');
      const perm = await LocalNotifications.requestPermissions();
      if (perm.display !== 'granted') {
        setNotifStatus('Quyền thông báo bị từ chối hoặc chưa được cấp!');
        return;
      }

      setNotifStatus('Sẽ kích hoạt thông báo sau 3 giây. Vui lòng bấm khóa màn hình hoặc chuyển tab để kiểm tra...');
      setNotifCountdown(3);

      const interval = setInterval(() => {
        setNotifCountdown(prev => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      await LocalNotifications.schedule({
        notifications: [
          {
            id: Math.floor(Math.random() * 10000),
            title: '🔔 Nhắc nhở LifeHub Mobile',
            body: 'Bạn có 2 nhiệm vụ ưu tiên cao cần hoàn thành trong hôm nay!',
            schedule: { at: new Date(Date.now() + 3000) },
            sound: 'default'
          }
        ]
      });

      setTimeout(() => {
        setNotifStatus('✔ Thông báo đã gửi thành công!');
      }, 3500);
    } catch (e) {
      setNotifStatus(`Lỗi thông báo: ${e.message || 'Không được hỗ trợ trên môi trường hiện tại'}`);
    }
  };

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', position: 'relative' }}>
      {/* Notch simulator overlay if active */}
      {simulateNotch && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: '50%',
          transform: 'translateX(-50%)',
          width: '160px',
          height: '30px',
          backgroundColor: '#000000',
          borderBottomLeftRadius: '16px',
          borderBottomRightRadius: '16px',
          zIndex: 99999,
          pointerEvents: 'none',
          boxShadow: '0 2px 10px rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#ffffff',
          fontSize: '0.65rem'
        }}>
          Dynamic Island Simulator
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button 
            className="btn btn-icon btn-secondary" 
            onClick={() => navigate('/dashboard')}
            title="Quay lại"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Trung Tâm Kiểm Thử Mobile App</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
              Kiểm tra tính tương thích, kết nối máy chủ và các tính năng phần cứng di động
            </p>
          </div>
        </div>

        <button 
          className={`btn btn-sm ${simulateNotch ? 'btn-danger' : 'btn-secondary'}`}
          onClick={() => setSimulateNotch(prev => !prev)}
          title="Bật/Tắt mô phỏng tai thỏ iPhone"
        >
          <Layers size={16} />
          <span>{simulateNotch ? 'Tắt Tai Thỏ' : 'Mô Phỏng Tai Thỏ'}</span>
        </button>
      </div>

      <div className="grid-2" style={{ gap: '16px' }}>
        {/* Card 1: System & Platform Info */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              backgroundColor: 'var(--primary-light)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Smartphone size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Thông Tin Nền Tảng</h2>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Môi trường đang chạy</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.88rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-color)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Nền tảng (Platform):</span>
              <span style={{ fontWeight: 700, textTransform: 'uppercase', color: 'var(--primary)' }}>
                {platformInfo.platform}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-color)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Ứng dụng Native:</span>
              <span style={{
                fontWeight: 700,
                color: platformInfo.isNative ? 'var(--success)' : 'var(--warning)'
              }}>
                {platformInfo.isNative ? '✔ Đang chạy trong App Native' : 'ℹ Đang chạy trên Web / Trình duyệt'}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-color)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Kích thước màn hình:</span>
              <span style={{ fontWeight: 600 }}>{platformInfo.screenSize}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-color)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Tỷ lệ điểm ảnh (DPR):</span>
              <span style={{ fontWeight: 600 }}>{platformInfo.pixelRatio}x</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Trạng thái mạng:</span>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontWeight: 700,
                color: platformInfo.online ? 'var(--success)' : 'var(--danger)'
              }}>
                <Wifi size={15} />
                {platformInfo.online ? 'Online' : 'Offline'}
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: API Connectivity & Host Override */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              backgroundColor: 'var(--info-light)',
              color: 'var(--info)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Server size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Kết Nối Máy Chủ API</h2>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Cấu hình IP Backend cho Mobile</span>
            </div>
          </div>

          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px' }}>
              Địa chỉ Host Backend:
            </label>
            <input
              type="text"
              className="input-field"
              value={customApiUrl}
              onChange={(e) => setCustomApiUrl(e.target.value)}
              placeholder="VD: http://10.0.2.2:5000 hoặc http://192.168.1.15:5000"
              style={{ width: '100%', marginBottom: '8px' }}
            />

            {/* Quick preset chips */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
              <button
                type="button"
                className="btn btn-xs btn-secondary"
                onClick={() => setCustomApiUrl('http://10.0.2.2:5000')}
                title="Android Emulator Alias"
              >
                Máy ảo (10.0.2.2:5000)
              </button>
              <button
                type="button"
                className="btn btn-xs btn-secondary"
                onClick={() => setCustomApiUrl('http://localhost:5000')}
                title="Localhost (Web)"
              >
                Web (localhost:5000)
              </button>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => handlePingServer()}
                disabled={pingStatus.state === 'loading'}
              >
                {pingStatus.state === 'loading' ? <RefreshCw size={14} className="spin" /> : <Wifi size={14} />}
                <span>Ping Thử Nghiệm</span>
              </button>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={handleSaveApiUrl}
              >
                Lưu
              </button>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={handleResetApiUrl}
              >
                Mặc định
              </button>
            </div>
          </div>

          {/* Ping result status box */}
          {pingStatus.state !== 'idle' && (
            <div style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.82rem',
              backgroundColor: pingStatus.state === 'success' ? 'var(--success-light)' : 'var(--danger-light)',
              color: pingStatus.state === 'success' ? 'var(--success)' : 'var(--danger)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '8px',
              marginTop: '10px'
            }}>
              {pingStatus.state === 'success' ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
              <div>{pingStatus.message}</div>
            </div>
          )}

          <div style={{ marginTop: '12px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Đường dẫn API hiện tại: <code>{currentResolvedBase}</code>
          </div>
        </div>

        {/* Card 3: Hardware Haptics (Vibration) */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              backgroundColor: 'var(--purple-light)',
              color: 'var(--purple)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Vibrate size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Xúc Giác & Rung (Haptics)</h2>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Tạo cảm giác bấm chạm tự nhiên</span>
            </div>
          </div>

          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '14px' }}>
            Phản hồi rung phần cứng khi người dùng nhấn nút, hoàn thành mục tiêu, hoặc có thông báo quan trọng.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <button
              className="btn btn-sm btn-secondary"
              onClick={() => testHaptic('impact', ImpactStyle.Light)}
            >
              Rung Nhẹ (Light)
            </button>
            <button
              className="btn btn-sm btn-secondary"
              onClick={() => testHaptic('impact', ImpactStyle.Medium)}
            >
              Rung Vừa (Medium)
            </button>
            <button
              className="btn btn-sm btn-secondary"
              onClick={() => testHaptic('impact', ImpactStyle.Heavy)}
            >
              Rung Mạnh (Heavy)
            </button>
            <button
              className="btn btn-sm btn-secondary"
              onClick={() => testHaptic('notification', NotificationType.Success)}
            >
              Rung Thành Công
            </button>
          </div>

          {hapticFeedback && (
            <div style={{
              marginTop: '12px',
              padding: '8px 10px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.8rem',
              backgroundColor: 'var(--bg-tertiary)',
              color: 'var(--text-primary)'
            }}>
              {hapticFeedback}
            </div>
          )}
        </div>

        {/* Card 4: Local Notifications */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              backgroundColor: 'var(--warning-light)',
              color: 'var(--warning)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Bell size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Thông Báo Cục Bộ (Notifications)</h2>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Nhắc nhở công việc & thói quen</span>
            </div>
          </div>

          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '14px' }}>
            Cho phép ứng dụng phát chuông và hiển thị thông báo trên thanh trạng thái điện thoại ngay cả khi người dùng không mở app.
          </p>

          <button
            className="btn btn-sm btn-primary"
            onClick={testNotification}
            disabled={notifCountdown > 0}
            style={{ width: '100%' }}
          >
            <Bell size={16} />
            <span>
              {notifCountdown > 0 ? `Đang đếm ngược (${notifCountdown}s)...` : 'Gửi Thông Báo Thử Nghiệm Sau 3 Giây'}
            </span>
          </button>

          {notifStatus && (
            <div style={{
              marginTop: '12px',
              padding: '8px 10px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.8rem',
              backgroundColor: 'var(--bg-tertiary)',
              color: 'var(--text-primary)'
            }}>
              {notifStatus}
            </div>
          )}
        </div>
      </div>

      {/* Card 5: Core Screens Quick Validation Matrix */}
      <div className="card" style={{ marginTop: '20px' }}>
        <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '8px' }}>
          Danh Mục Màn Hình Cốt Lõi Để Thử Nghiệm Trên Thiết Bị
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '16px' }}>
          Bấm vào các liên kết bên dưới để kiểm tra trải nghiệm vuốt chạm, bố cục hiển thị và tốc độ phản hồi trên màn hình di động:
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
          {[
            { label: '📊 Dashboard Tổng quan', path: '/dashboard' },
            { label: '✅ Quản lý Công việc', path: '/tasks' },
            { label: '📅 Lịch trình Sự kiện', path: '/calendar' },
            { label: '🎯 Mục tiêu & Lộ trình', path: '/goals' },
            { label: '🔥 Rèn luyện Thói quen', path: '/habits' },
            { label: '💰 Tài chính & Ngân sách', path: '/finance' },
            { label: '📝 Sổ tay Ghi chú', path: '/notes' },
            { label: '🤖 Trợ lý Thông minh AI', path: '/assistant' },
            { label: '⚙️ Cài đặt Hệ thống', path: '/settings' }
          ].map(screen => (
            <div
              key={screen.path}
              onClick={() => navigate(screen.path)}
              style={{
                padding: '12px 14px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-tertiary)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--primary-light)'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)'}
            >
              <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>{screen.label}</span>
              <ExternalLink size={14} color="var(--text-muted)" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
