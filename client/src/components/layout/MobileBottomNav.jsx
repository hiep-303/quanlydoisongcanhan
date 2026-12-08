import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

export default function MobileBottomNav() {
  const location = useLocation();

  const handleTabClick = async () => {
    try {
      await Haptics.impact({ style: ImpactStyle.Light });
    } catch {
      // Graceful fallback on web
    }
  };

  const navItems = [
    {
      to: '/dashboard',
      label: 'Tổng quan',
      icon: 'grid_view',
      isActive: location.pathname === '/dashboard' || location.pathname === '/'
    },
    {
      to: '/finance',
      label: 'Tài chính',
      icon: 'account_balance_wallet',
      isActive: location.pathname.startsWith('/finance')
    },
    {
      to: '/tasks',
      label: 'Công việc',
      icon: 'business_center',
      isActive: location.pathname.startsWith('/tasks')
    },
    {
      to: '/goals',
      label: 'Mục tiêu',
      icon: 'track_changes',
      isActive: location.pathname.startsWith('/goals')
    },
    {
      to: '/settings',
      label: 'Cài đặt',
      icon: 'tune',
      isActive: location.pathname.startsWith('/settings') || location.pathname.startsWith('/profile')
    }
  ];

  return (
    <nav
      aria-label="Điều hướng chính"
      className="fixed bottom-0 inset-x-0 z-50 pb-safe bg-surface-container/95 backdrop-blur-xl shadow-[0_-4px_20px_rgba(15,23,42,0.06)] border-t border-outline-variant/60 select-none"
    >
      <div className="flex items-center justify-around h-16 px-space-xs max-w-lg mx-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={handleTabClick}
            className={`flex flex-col items-center justify-center min-w-[56px] min-h-[44px] py-1 active:scale-95 transition-all ${
              item.isActive
                ? 'text-primary font-semibold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span
              className="material-symbols-outlined text-[24px]"
              style={item.isActive ? { fontVariationSettings: "'FILL' 1" } : {}}
            >
              {item.icon}
            </span>
            <span className="font-label-sm text-[11.5px] leading-tight mt-0.5">{item.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
