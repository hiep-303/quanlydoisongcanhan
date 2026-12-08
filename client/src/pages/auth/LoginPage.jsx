import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

export default function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Tab mode: 'login' | 'register'
  const isRegisterInit =
    location.pathname === '/register' || location.search.includes('tab=register');
  const [activeTab, setActiveTab] = useState(isRegisterInit ? 'register' : 'login');

  useEffect(() => {
    if (location.pathname === '/register' || location.search.includes('tab=register')) {
      setActiveTab('register');
    } else if (location.pathname === '/login') {
      setActiveTab('login');
    }
  }, [location.pathname, location.search]);

  // Login form states
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Register form states
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(true);

  // Common states
  const [error, setError] = useState(() => {
    try {
      const lockMsg = sessionStorage.getItem('lifehub_lock_notice');
      if (lockMsg) {
        sessionStorage.removeItem('lifehub_lock_notice');
        return lockMsg;
      }
    } catch {}
    return '';
  });
  const [loading, setLoading] = useState(false);

  // Contact Admin support modal states
  const [showContactModal, setShowContactModal] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactSubject, setContactSubject] = useState('Yêu cầu mở khóa tài khoản');
  const [contactMessage, setContactMessage] = useState('');
  const [contactLoading, setContactLoading] = useState(false);
  const [contactSuccess, setContactSuccess] = useState('');
  const [contactError, setContactError] = useState('');

  const isLockedError = Boolean(error && /khóa|locked/i.test(error));

  const openContactModal = (defaultSubject = 'Yêu cầu mở khóa tài khoản') => {
    setContactSubject(defaultSubject);
    if (identifier && identifier.includes('@')) {
      setContactEmail(identifier.trim());
    }
    setContactError('');
    setContactSuccess('');
    setShowContactModal(true);
  };

  const handleSubmitContact = async (e) => {
    e.preventDefault();
    if (!contactEmail.trim() || !contactMessage.trim()) {
      setContactError('Vui lòng nhập email tài khoản và nội dung cần hỗ trợ.');
      return;
    }
    setContactLoading(true);
    setContactError('');
    try {
      const res = await api.post('/feedback', {
        name: contactName.trim() || 'Người dùng cần hỗ trợ',
        email: contactEmail.trim(),
        subject: contactSubject.trim() || 'Yêu cầu hỗ trợ tài khoản',
        message: contactMessage.trim()
      });
      if (res.success) {
        setContactSuccess('Yêu cầu của bạn đã được gửi tới Quản trị viên LifeHub. Admin sẽ kiểm tra và phản hồi sớm nhất.');
        setContactMessage('');
      }
    } catch (err) {
      setContactError(err.message || 'Không thể gửi yêu cầu lúc này. Vui lòng thử lại.');
    } finally {
      setContactLoading(false);
    }
  };

  const handleSwitchTab = (tab) => {
    setActiveTab(tab);
    setError('');
  };

  // Password strength calculation for register
  const getPasswordStrength = () => {
    let score = 0;
    if (regPassword.length >= 6) score++;
    if (regPassword.length >= 8 && /[A-Z]/.test(regPassword) && /[0-9]/.test(regPassword)) score++;
    if (regPassword.length >= 10 && /[^A-Za-z0-9]/.test(regPassword)) score++;
    return score;
  };
  const strengthScore = getPasswordStrength();
  const isPasswordMatch = regConfirmPassword.length > 0 && regConfirmPassword === regPassword;

  // Handle Login Submit
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanIdentifier = identifier.trim();
    if (!cleanIdentifier || !loginPassword) {
      setError('Vui lòng nhập đầy đủ Email và Mật khẩu.');
      return;
    }

    try {
      setLoading(true);
      const user = await login(cleanIdentifier, loginPassword);
      if (user.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.message || 'Đăng nhập không thành công.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Register Submit
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanName = regName.trim();
    const cleanEmail = regEmail.trim();

    if (!cleanName || !cleanEmail || !regPassword || !regConfirmPassword) {
      setError('Vui lòng điền đầy đủ tất cả các trường.');
      return;
    }

    if (regPassword.length < 6) {
      setError('Mật khẩu phải có tối thiểu 6 ký tự.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setError('Mật khẩu xác nhận không trùng khớp.');
      return;
    }

    if (!agreedTerms) {
      setError('Vui lòng đồng ý với Điều khoản dịch vụ và Chính sách bảo mật.');
      return;
    }

    try {
      setLoading(true);
      await register(cleanName, cleanEmail, regPassword);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Đăng ký không thành công.');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = { border: 'none', outline: 'none', boxShadow: 'none' };

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#e8f6f0] via-[#f4f7f6] to-[#f8faf9] text-on-surface antialiased flex flex-col pt-safe pb-safe font-body-md select-none relative overflow-x-hidden">
      {/* Soft Decorative Blobs */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-72 overflow-hidden z-0">
        <div className="absolute -top-24 -right-20 w-64 h-64 rounded-full bg-emerald-400/15 blur-3xl"></div>
        <div className="absolute -top-16 -left-20 w-56 h-56 rounded-full bg-teal-400/15 blur-3xl"></div>
      </div>

      {/* Top Navigation */}
      <div className="w-full px-margin-mobile pt-3 flex items-center justify-between max-w-md mx-auto relative z-10">
        <button
          aria-label="Về màn hình chờ"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/90 hover:bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80 shadow-sm text-[12.5px] font-semibold transition-all active:scale-95"
          onClick={() => navigate('/')}
          type="button"
        >
          <span className="material-symbols-outlined text-[17px]">arrow_back</span>
          <span>Màn hình chờ</span>
        </button>
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col justify-center w-full px-margin-mobile max-w-md mx-auto py-4 relative z-10">
        {/* Brand Header */}
        <section className="flex flex-col items-center text-center mb-6">
          <div className="flex items-center justify-center gap-3 mb-2.5">
            <div
              className="w-13 h-13 rounded-2xl flex items-center justify-center shadow-[0_8px_22px_rgba(5,150,105,0.28)] shrink-0"
              style={{
                width: '52px',
                height: '52px',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
              }}
            >
              <span
                className="material-symbols-outlined text-[28px] text-white"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                explore
              </span>
            </div>
            <div className="text-left">
              <span className="text-[28px] font-extrabold tracking-tight text-emerald-700 leading-none block">
                LifeHub
              </span>
              <span className="text-[10.5px] font-bold text-slate-500 tracking-[0.12em] uppercase block mt-1">
                QUẢN LÝ ĐỜI SỐNG
              </span>
            </div>
          </div>

          <p className="text-[14px] text-slate-600 font-medium">
            {activeTab === 'login'
              ? 'Chào mừng trở lại! Đăng nhập để tiếp tục'
              : 'Tạo tài khoản mới để bắt đầu hành trình'}
          </p>
        </section>

        {/* Segmented Switcher */}
        <div className="relative w-full bg-[#e4efea] p-1.5 rounded-2xl flex items-center mb-5 border border-emerald-200/60">
          <div
            className={`absolute top-1.5 bottom-1.5 w-[calc(50%-6px)] bg-white rounded-xl shadow-[0_4px_12px_rgba(15,23,42,0.08)] transition-transform duration-300 ease-out pointer-events-none ${
              activeTab === 'login' ? 'translate-x-0' : 'translate-x-full'
            }`}
          ></div>

          <button
            className={`relative z-10 flex-1 py-2.5 rounded-xl font-headline-sm text-[15px] transition-colors duration-200 flex items-center justify-center gap-1.5 font-bold ${
              activeTab === 'login' ? 'text-emerald-700' : 'text-slate-500 hover:text-slate-800'
            }`}
            id="tab-login"
            onClick={() => handleSwitchTab('login')}
            type="button"
          >
            <span>Đăng nhập</span>
          </button>
          <button
            className={`relative z-10 flex-1 py-2.5 rounded-xl font-headline-sm text-[15px] transition-colors duration-200 flex items-center justify-center gap-1.5 font-bold ${
              activeTab === 'register' ? 'text-emerald-700' : 'text-slate-500 hover:text-slate-800'
            }`}
            id="tab-register"
            onClick={() => handleSwitchTab('register')}
            type="button"
          >
            <span>Đăng ký</span>
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-4 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-[13px] font-medium flex flex-col gap-2 shadow-sm">
            <div className="flex items-start gap-2.5">
              <span className="material-symbols-outlined text-[19px] shrink-0 mt-0.5">error</span>
              <span>{error}</span>
            </div>
            {isLockedError && (
              <button
                type="button"
                onClick={() => openContactModal('Yêu cầu mở khóa tài khoản')}
                className="self-start ml-7 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-red-200 text-red-700 font-bold text-[12px] hover:bg-red-100/60 active:scale-[0.98] transition-all"
              >
                <span className="material-symbols-outlined text-[15px]">support_agent</span>
                <span>Gửi yêu cầu mở khóa tới Quản trị viên</span>
                <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
              </button>
            )}
          </div>
        )}

        {/* Main Card */}
        {activeTab === 'login' ? (
          <div className="flex flex-col gap-5">
            <form
              onSubmit={handleLoginSubmit}
              className="bg-white rounded-3xl p-5 shadow-[0_12px_36px_rgba(15,23,42,0.06)] border border-slate-200/80 flex flex-col gap-4"
            >
              {/* Email / Phone */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-bold text-slate-600 pl-1" htmlFor="input-identifier">
                  Email hoặc Số điện thoại
                </label>
                <div className="flex items-center bg-[#f4f7f6] rounded-2xl px-3.5 py-3 border border-slate-200/90 transition-all focus-within:bg-white focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10">
                  <span className="material-symbols-outlined text-slate-400 text-[20px] mr-2.5 select-none">
                    mail
                  </span>
                  <input
                    autoComplete="username"
                    className="w-full bg-transparent text-[15px] text-slate-900 placeholder:text-slate-400"
                    style={inputStyle}
                    id="input-identifier"
                    placeholder="email@example.com"
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-bold text-slate-600 pl-1" htmlFor="input-password">
                  Mật khẩu
                </label>
                <div className="flex items-center bg-[#f4f7f6] rounded-2xl px-3.5 py-3 border border-slate-200/90 transition-all focus-within:bg-white focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10">
                  <span className="material-symbols-outlined text-slate-400 text-[20px] mr-2.5 select-none">
                    lock
                  </span>
                  <input
                    autoComplete="current-password"
                    className="w-full bg-transparent text-[15px] text-slate-900 placeholder:text-slate-400"
                    style={inputStyle}
                    id="input-password"
                    placeholder="Nhập mật khẩu"
                    type={showLoginPassword ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                  />
                  <button
                    aria-label="Ẩn hiện mật khẩu"
                    className="text-slate-400 hover:text-slate-700 transition-colors p-1 flex items-center justify-center"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[20px] select-none">
                      {showLoginPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Remember & Forgot */}
              <div className="flex items-center justify-between pt-0.5">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded accent-emerald-600 cursor-pointer"
                    id="remember-me"
                    type="checkbox"
                  />
                  <span className="text-[13px] text-slate-600 font-medium">
                    Ghi nhớ đăng nhập
                  </span>
                </label>
                <Link
                  to="/forgot-password"
                  className="text-[13px] font-semibold text-emerald-600 hover:text-emerald-700 transition-colors"
                >
                  Quên mật khẩu?
                </Link>
              </div>

              {/* Submit Button */}
              <button
                className="w-full mt-1 py-3.5 px-4 rounded-2xl text-white font-headline-sm text-[16px] font-bold flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(5,150,105,0.28)] hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-50"
                style={{
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
                }}
                id="btn-submit"
                type="submit"
                disabled={loading}
              >
                <span>{loading ? 'Đang xác thực...' : 'Đăng Nhập'}</span>
                <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
              </button>
            </form>

            {/* Divider */}
            <div className="relative flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full h-px bg-slate-200"></div>
              </div>
              <span className="relative bg-[#f4f7f6] px-3 text-[12.5px] text-slate-500 font-medium">
                Cần hỗ trợ tài khoản?
              </span>
            </div>

            {/* Contact Admin Support Card */}
            <button
              aria-label="Liên hệ Quản trị viên"
              className="w-full bg-white hover:bg-emerald-50/40 rounded-2xl p-3.5 flex items-center justify-between gap-3 transition-all active:scale-[0.98] shadow-sm border border-slate-200 hover:border-emerald-300 text-left"
              type="button"
              onClick={() => openContactModal(isLockedError ? 'Yêu cầu mở khóa tài khoản' : 'Hỗ trợ đăng nhập tài khoản')}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
                  <span className="material-symbols-outlined text-[22px]">support_agent</span>
                </div>
                <div className="min-w-0">
                  <div className="font-headline-sm text-[14px] text-slate-800 font-bold leading-tight">
                    Liên hệ Quản trị viên
                  </div>
                  <div className="text-[12px] text-slate-500 mt-0.5 leading-snug">
                    Tài khoản bị khóa hoặc gặp sự cố? Gửi yêu cầu hỗ trợ ngay
                  </div>
                </div>
              </div>
              <span className="material-symbols-outlined text-slate-400 text-[20px] shrink-0">
                chevron_right
              </span>
            </button>

            {/* Footer Switcher */}
            <p className="text-center text-[14px] text-slate-600 pt-1">
              Chưa có tài khoản?{' '}
              <button
                className="text-emerald-600 font-bold hover:underline"
                onClick={() => handleSwitchTab('register')}
                type="button"
              >
                Đăng ký ngay
              </button>
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <form
              onSubmit={handleRegisterSubmit}
              className="bg-white rounded-3xl p-5 shadow-[0_12px_36px_rgba(15,23,42,0.06)] border border-slate-200/80 flex flex-col gap-3.5"
            >
              {/* Full Name */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-bold text-slate-600 pl-1" htmlFor="fullname-input">
                  Họ và tên
                </label>
                <div className="flex items-center bg-[#f4f7f6] rounded-2xl px-3.5 py-3 border border-slate-200/90 transition-all focus-within:bg-white focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10">
                  <span className="material-symbols-outlined text-slate-400 text-[20px] mr-2.5 select-none">
                    person
                  </span>
                  <input
                    className="w-full bg-transparent text-[15px] text-slate-900 placeholder:text-slate-400"
                    style={inputStyle}
                    id="fullname-input"
                    placeholder="Nguyễn Văn A"
                    type="text"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Email */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-bold text-slate-600 pl-1" htmlFor="email-input">
                  Email cá nhân
                </label>
                <div className="flex items-center bg-[#f4f7f6] rounded-2xl px-3.5 py-3 border border-slate-200/90 transition-all focus-within:bg-white focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10">
                  <span className="material-symbols-outlined text-slate-400 text-[20px] mr-2.5 select-none">
                    mail
                  </span>
                  <input
                    className="w-full bg-transparent text-[15px] text-slate-900 placeholder:text-slate-400"
                    style={inputStyle}
                    id="email-input"
                    placeholder="email@example.com"
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between px-1">
                  <label className="text-[12px] font-bold text-slate-600" htmlFor="password-input">
                    Mật khẩu
                  </label>
                  <span
                    className={`text-[11.5px] font-semibold ${
                      strengthScore === 1
                        ? 'text-amber-600'
                        : strengthScore === 2
                        ? 'text-emerald-600'
                        : strengthScore >= 3
                        ? 'text-teal-600'
                        : 'text-slate-400'
                    }`}
                  >
                    {strengthScore === 0 && regPassword.length > 0
                      ? 'Quá ngắn'
                      : strengthScore === 1
                      ? 'Yếu'
                      : strengthScore === 2
                      ? 'Trung bình'
                      : strengthScore >= 3
                      ? 'Mạnh'
                      : 'Tối thiểu 6 ký tự'}
                  </span>
                </div>
                <div className="flex items-center bg-[#f4f7f6] rounded-2xl px-3.5 py-3 border border-slate-200/90 transition-all focus-within:bg-white focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10">
                  <span className="material-symbols-outlined text-slate-400 text-[20px] mr-2.5 select-none">
                    lock
                  </span>
                  <input
                    className="w-full bg-transparent text-[15px] text-slate-900 placeholder:text-slate-400"
                    style={inputStyle}
                    id="password-input"
                    placeholder="Nhập mật khẩu"
                    type={showRegPassword ? 'text' : 'password'}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    required
                  />
                  <button
                    aria-label="Ẩn hiện mật khẩu"
                    className="text-slate-400 hover:text-slate-700 transition-colors p-1 flex items-center justify-center"
                    onClick={() => setShowRegPassword((prev) => !prev)}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[20px] select-none">
                      {showRegPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>

                {/* Strength Bar */}
                <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                  <div
                    className={`h-1.5 rounded-full transition-colors duration-300 ${
                      strengthScore >= 1 ? 'bg-amber-400' : 'bg-slate-200'
                    }`}
                  ></div>
                  <div
                    className={`h-1.5 rounded-full transition-colors duration-300 ${
                      strengthScore >= 2 ? 'bg-emerald-500' : 'bg-slate-200'
                    }`}
                  ></div>
                  <div
                    className={`h-1.5 rounded-full transition-colors duration-300 ${
                      strengthScore >= 3 ? 'bg-teal-600' : 'bg-slate-200'
                    }`}
                  ></div>
                </div>
              </div>

              {/* Confirm Password */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-bold text-slate-600 pl-1" htmlFor="confirm-password-input">
                  Xác nhận mật khẩu
                </label>
                <div className="flex items-center bg-[#f4f7f6] rounded-2xl px-3.5 py-3 border border-slate-200/90 transition-all focus-within:bg-white focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10">
                  <span className="material-symbols-outlined text-slate-400 text-[20px] mr-2.5 select-none">
                    lock_reset
                  </span>
                  <input
                    className="w-full bg-transparent text-[15px] text-slate-900 placeholder:text-slate-400"
                    style={inputStyle}
                    id="confirm-password-input"
                    placeholder="Nhập lại mật khẩu"
                    type="password"
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    required
                  />
                  {isPasswordMatch && (
                    <span
                      className="material-symbols-outlined text-emerald-600 text-[20px] ml-1 shrink-0"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    >
                      check_circle
                    </span>
                  )}
                </div>
              </div>

              {/* Terms */}
              <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  checked={agreedTerms}
                  onChange={(e) => setAgreedTerms(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded accent-emerald-600 cursor-pointer shrink-0"
                />
                <span className="text-[12.5px] text-slate-600 leading-relaxed">
                  Tôi đồng ý với{' '}
                  <span className="text-emerald-600 font-semibold">Điều khoản dịch vụ</span> &amp;{' '}
                  <span className="text-emerald-600 font-semibold">Chính sách bảo mật</span>.
                </span>
              </label>

              {/* Submit Button */}
              <button
                className="w-full mt-1 py-3.5 px-4 rounded-2xl text-white font-headline-sm text-[16px] font-bold shadow-[0_8px_20px_rgba(5,150,105,0.28)] hover:brightness-105 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                style={{
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
                }}
                id="submit-btn"
                type="submit"
                disabled={loading}
              >
                <span>{loading ? 'Đang tạo tài khoản...' : 'Tạo Tài Khoản'}</span>
                <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
              </button>
            </form>

            {/* Footer Switcher */}
            <p className="text-center text-[14px] text-slate-600">
              Đã có tài khoản?{' '}
              <button
                className="text-emerald-600 font-bold hover:underline"
                onClick={() => handleSwitchTab('login')}
                type="button"
              >
                Đăng nhập ngay
              </button>
            </p>
          </div>
        )}
      </main>

      {/* Contact Admin Modal */}
      {showContactModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowContactModal(false)}
        >
          <div
            className="w-full max-w-[420px] bg-white rounded-3xl p-5 shadow-2xl border border-slate-200 flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[22px]">support_agent</span>
                </div>
                <div>
                  <h3 className="font-headline-sm text-[16px] font-bold text-slate-900">
                    Liên hệ Quản trị viên
                  </h3>
                  <p className="text-[12px] text-slate-500">
                    Gửi yêu cầu mở khóa hoặc hỗ trợ đăng nhập
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setShowContactModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            {contactSuccess ? (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col gap-3">
                <div className="flex items-center gap-2 text-emerald-700 font-bold text-[14px]">
                  <span className="material-symbols-outlined text-[20px]">check_circle</span>
                  <span>Đã gửi yêu cầu thành công!</span>
                </div>
                <p className="text-[13px] text-emerald-900/80 leading-relaxed m-0">
                  {contactSuccess}
                </p>
                <button
                  type="button"
                  onClick={() => setShowContactModal(false)}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-[14px] hover:bg-emerald-700 transition-colors"
                >
                  Quay lại đăng nhập
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitContact} className="flex flex-col gap-3.5">
                {/* Quick topic chips */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-bold text-slate-600">Vấn đề cần hỗ trợ</span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      'Yêu cầu mở khóa tài khoản',
                      'Lỗi đăng nhập tài khoản',
                      'Hỗ trợ khác'
                    ].map((topic) => (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => setContactSubject(topic)}
                        className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition-all ${
                          contactSubject === topic
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {topic}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[12px] font-bold text-slate-600">Email tài khoản *</label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="email@example.com"
                    className="w-full bg-[#f4f7f6] rounded-xl px-3.5 py-2.5 text-[14px] text-slate-900 border border-slate-200 outline-none focus:bg-white focus:border-emerald-500"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[12px] font-bold text-slate-600">Họ và tên</label>
                  <input
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Nhập tên của bạn"
                    className="w-full bg-[#f4f7f6] rounded-xl px-3.5 py-2.5 text-[14px] text-slate-900 border border-slate-200 outline-none focus:bg-white focus:border-emerald-500"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[12px] font-bold text-slate-600">Nội dung chi tiết *</label>
                  <textarea
                    rows={3}
                    required
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    placeholder="Mô tả lý do cần mở khóa tài khoản hoặc sự cố bạn gặp phải..."
                    className="w-full bg-[#f4f7f6] rounded-xl px-3.5 py-2.5 text-[14px] text-slate-900 border border-slate-200 outline-none focus:bg-white focus:border-emerald-500 resize-none"
                  />
                </div>

                {contactError && (
                  <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-[12.5px] font-medium">
                    {contactError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={contactLoading}
                  className="w-full py-3 rounded-2xl text-white font-bold text-[14.5px] flex items-center justify-center gap-2 shadow-[0_6px_16px_rgba(5,150,105,0.25)] disabled:opacity-50"
                  style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}
                >
                  <span className="material-symbols-outlined text-[18px]">send</span>
                  <span>{contactLoading ? 'Đang gửi yêu cầu...' : 'Gửi yêu cầu tới Quản trị viên'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
