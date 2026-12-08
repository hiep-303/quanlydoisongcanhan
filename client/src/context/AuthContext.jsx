import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';
import {
  setActiveUserId,
  clearActiveUserId,
  resetUserLocalData
} from '../services/userStorage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('lifehub_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      if (!token) {
        clearActiveUserId();
        setLoading(false);
        return;
      }
      try {
        const res = await api.get('/auth/me');
        if (res.success && res.data) {
          setActiveUserId(res.data.id);
          setUser(res.data);
        } else {
          logout();
        }
      } catch (err) {
        console.warn('Phiên đăng nhập không hợp lệ:', err.message);
        logout();
      } finally {
        setLoading(false);
      }
    }
    loadUser();
  }, [token]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    if (res.success && res.data) {
      setActiveUserId(res.data.user.id);
      localStorage.setItem('lifehub_token', res.data.token);
      setToken(res.data.token);
      setUser(res.data.user);
      return res.data.user;
    }
    throw new Error(res.message || 'Đăng nhập không thành công.');
  };

  const register = async (name, email, password) => {
    const res = await api.post('/auth/register', { name, email, password });
    if (res.success && res.data) {
      resetUserLocalData(res.data.user.id);
      setActiveUserId(res.data.user.id);
      localStorage.setItem('lifehub_token', res.data.token);
      setToken(res.data.token);
      setUser(res.data.user);
      return res.data.user;
    }
    throw new Error(res.message || 'Đăng ký không thành công.');
  };

  const logout = () => {
    localStorage.removeItem('lifehub_token');
    clearActiveUserId();
    setToken(null);
    setUser(null);
  };

  // Force logout immediately when backend reports account is locked
  useEffect(() => {
    const handleAccountLocked = (e) => {
      const msg =
        e?.detail?.message ||
        'Tài khoản của bạn đã bị khóa bởi Quản trị viên. Vui lòng liên hệ hỗ trợ.';
      try {
        sessionStorage.setItem('lifehub_lock_notice', msg);
      } catch {}
      localStorage.removeItem('lifehub_token');
      clearActiveUserId();
      setToken(null);
      setUser(null);
    };

    window.addEventListener('lifehub_account_locked', handleAccountLocked);
    return () => window.removeEventListener('lifehub_account_locked', handleAccountLocked);
  }, []);

  // Periodic & resume check so a locked user is kicked out within seconds even while idle
  useEffect(() => {
    if (!token || !user) return;

    const verifyAccountStatus = async () => {
      try {
        await api.get('/auth/me');
      } catch {
        // 403 ACCOUNT_LOCKED is handled automatically by api.js event
      }
    };

    const intervalId = setInterval(verifyAccountStatus, 8000);
    const handleFocus = () => verifyAccountStatus();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') verifyAccountStatus();
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [token, user]);

  const updateUser = (userData) => {
    setUser(prev => ({ ...prev, ...userData }));
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
