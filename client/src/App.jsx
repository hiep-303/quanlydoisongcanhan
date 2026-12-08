import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Capacitor } from '@capacitor/core';

import AppLayout from './components/layout/AppLayout';

// Public pages
import LandingPage from './pages/landing/LandingPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import HelpPage from './pages/help/HelpPage';

// Authenticated pages
import DashboardPage from './pages/dashboard/DashboardPage';
import GoalsPage from './pages/goals/GoalsPage';
import TasksPage from './pages/tasks/TasksPage';
import FinancePage from './pages/finance/FinancePage';
import RemindersPage from './pages/reminders/RemindersPage';
import CalendarPage from './pages/calendar/CalendarPage';
import NotesPage from './pages/notes/NotesPage';
import ReportsPage from './pages/reports/ReportsPage';
import ProfilePage from './pages/profile/ProfilePage';
import SettingsPage from './pages/settings/SettingsPage';
import MobileTestPage from './pages/mobile/MobileTestPage';

import NotFoundPage from './pages/NotFoundPage';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <div style={{ textAlign: 'center', padding: '100px 0' }}>Đang tải LifeHub...</div>;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <React.Fragment key={user.id}>{children}</React.Fragment>;
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();

  // Configure Android status bar & safe area insets
  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      try {
        document.documentElement.style.setProperty('--safe-area-top', '28px');
        document.documentElement.style.setProperty('--safe-area-bottom', '16px');
        StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});
        StatusBar.setStyle({ style: Style.Light }).catch(() => {});
        StatusBar.setBackgroundColor({ color: '#f4f7f6' }).catch(() => {});
      } catch {
        // Ignored
      }
    }
  }, [location.pathname]);

  // Listen to physical Android Back button
  useEffect(() => {
    let backListener;
    async function setupBack() {
      try {
        backListener = await CapApp.addListener('backButton', ({ canGoBack }) => {
          if (location.pathname === '/dashboard' || location.pathname === '/' || location.pathname === '/login') {
            CapApp.exitApp();
          } else if (canGoBack) {
            window.history.back();
          } else {
            navigate('/dashboard');
          }
        });
      } catch {
        // Ignored on web
      }
    }
    setupBack();

    return () => {
      if (backListener) {
        backListener.remove();
      }
    };
  }, [location.pathname, navigate]);

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* Authenticated user routes inside AppLayout */}
      <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/goals" element={<GoalsPage />} />
        <Route path="/tasks" element={<TasksPage />} />
        <Route path="/finance" element={<FinancePage />} />
        <Route path="/reminders" element={<RemindersPage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/notes" element={<NotesPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/habits" element={<Navigate to="/reminders" replace />} />
        <Route path="/notifications" element={<Navigate to="/reminders" replace />} />
        <Route path="/assistant" element={<Navigate to="/dashboard" replace />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/help" element={<HelpPage />} />
        <Route path="/mobile-test" element={<MobileTestPage />} />

      </Route>

      {/* 404 Catch-all */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
