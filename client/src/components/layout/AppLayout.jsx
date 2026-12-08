import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import MobileBottomNav from './MobileBottomNav';

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const isVeloxScreen =
    location.pathname.startsWith('/dashboard') ||
    location.pathname.startsWith('/finance') ||
    location.pathname.startsWith('/tasks') ||
    location.pathname.startsWith('/goals') ||
    location.pathname.startsWith('/reminders') ||
    location.pathname.startsWith('/calendar') ||
    location.pathname.startsWith('/reports');

  return (
    <div className={`app-container ${isVeloxScreen ? 'finance-active-layout' : ''}`}>
      {sidebarOpen && <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="main-content" style={isVeloxScreen ? { backgroundColor: '#0f131c' } : {}}>
        {!isVeloxScreen && <Header onMenuClick={() => setSidebarOpen(prev => !prev)} />}
        <main className={isVeloxScreen ? "finance-fullscreen-body" : "page-body"}>
          <Outlet context={{ openSidebar: () => setSidebarOpen(true) }} />
        </main>
        {!isVeloxScreen && <MobileBottomNav />}
      </div>
    </div>
  );
}

