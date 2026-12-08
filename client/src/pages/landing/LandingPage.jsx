import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const ORBIT_PILLARS = [
  {
    id: 'goals',
    label: 'Mục tiêu',
    val: '94%',
    icon: 'target',
    color: '#4edea3',
    glow: 'rgba(78,222,163,0.4)',
    angle: 0
  },
  {
    id: 'tasks',
    label: 'Công việc',
    val: '5/6',
    icon: 'task_alt',
    color: '#34d399',
    glow: 'rgba(52,211,153,0.4)',
    angle: 90
  },
  {
    id: 'finance',
    label: 'Tài chính',
    val: '+65M',
    icon: 'account_balance_wallet',
    color: '#60a5fa',
    glow: 'rgba(96,165,250,0.4)',
    angle: 180
  },
  {
    id: 'habits',
    label: 'Kỷ luật',
    val: '18 ngày',
    icon: 'local_fire_department',
    color: '#f59e0b',
    glow: 'rgba(245,158,11,0.4)',
    angle: 270
  }
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [pulseActive, setPulseActive] = useState(false);
  const [activePillar, setActivePillar] = useState(0);

  useEffect(() => {
    const pulseTimer = setTimeout(() => setPulseActive(true), 300);
    const interval = setInterval(() => {
      setActivePillar((prev) => (prev + 1) % ORBIT_PILLARS.length);
    }, 2400);

    return () => {
      clearTimeout(pulseTimer);
      clearInterval(interval);
    };
  }, []);

  const handleStart = () => {
    navigate('/login');
  };

  return (
    <div className="bg-surface text-on-surface antialiased min-h-screen flex flex-col justify-between pt-safe pb-safe selection:bg-primary-container selection:text-on-primary-container font-body-md select-none overflow-hidden relative">
      {/* Background Cybernetic Aura Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] bg-primary/10 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute top-1/4 right-10 w-44 h-44 bg-blue-500/10 rounded-full blur-[80px] pointer-events-none"></div>

      {/* Top Floating Logo Brand */}
      <header className="w-full px-margin-mobile pt-5 flex items-center justify-between max-w-md mx-auto relative z-20">
        <div className="flex items-center gap-2.5">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shadow-[0_2px_12px_rgba(78,222,163,0.35)] shrink-0"
            style={{
              background: 'linear-gradient(135deg, #4edea3 0%, #10b981 100%)'
            }}
          >
            <span
              className="material-symbols-outlined text-[20px] text-[#003824]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              explore
            </span>
          </div>
          <div>
            <span className="text-[19px] font-extrabold tracking-tight text-primary leading-none block">
              LifeHub
            </span>
            <span className="text-[8.5px] font-bold text-on-surface-variant tracking-[0.08em] uppercase block">
              QUẢN LÝ ĐỜI SỐNG
            </span>
          </div>
        </div>

        <button
          className="text-on-surface-variant hover:text-primary font-headline-sm text-[12.5px] font-semibold px-2.5 py-1 rounded-full bg-surface-container/60 border border-outline-variant/15 transition-all active:scale-95"
          onClick={handleStart}
          type="button"
        >
          Vào ngay
        </button>
      </header>

      {/* Centerpiece: Dynamic Life Orbit Ecosystem (Mới lạ, độc đáo, ít chữ) */}
      <main className="flex-1 flex flex-col items-center justify-center relative w-full px-margin-mobile max-w-md mx-auto py-4">
        {/* Orbit Visualization Container */}
        <div className="relative w-[280px] h-[280px] sm:w-[310px] sm:h-[310px] flex items-center justify-center">
          {/* Concentric Orbital Rings */}
          <div className="absolute inset-0 rounded-full border border-dashed border-outline-variant/30 animate-[spin_60s_linear_infinite]"></div>
          <div className="absolute inset-6 rounded-full border border-outline-variant/15"></div>
          <div className="absolute inset-14 rounded-full border border-primary/20 animate-[spin_30s_linear_infinite_reverse]"></div>

          {/* Central Core Gauge: Balance Score */}
          <div className="relative z-10 w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-surface-container-low border border-primary/40 shadow-[0_0_30px_rgba(78,222,163,0.2)] flex flex-col items-center justify-center transition-all duration-500">
            {/* SVG Ring Progress */}
            <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="44"
                fill="none"
                stroke="#1c2028"
                strokeWidth="5"
              />
              <circle
                cx="50"
                cy="50"
                r="44"
                fill="none"
                stroke="url(#coreGradient)"
                strokeWidth="5.5"
                strokeDasharray="276"
                strokeDashoffset="38"
                strokeLinecap="round"
                className="transition-all duration-1000"
              />
              <defs>
                <linearGradient id="coreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#4edea3" />
                  <stop offset="100%" stopColor="#10b981" />
                </linearGradient>
              </defs>
            </svg>

            {/* Core Score Display */}
            <span className="font-label-numeric text-[28px] sm:text-[32px] font-extrabold text-on-surface leading-none tracking-tight">
              88
            </span>
            <span className="font-label-sm text-[10px] text-primary font-bold tracking-wider uppercase mt-0.5">
              Tuyệt vời
            </span>
          </div>

          {/* 4 Orbiting Satellite Nodes (4 Trụ Cột Đời Sống) */}
          {/* Node 1: Mục tiêu (Top) */}
          <div
            className={`absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 p-2 sm:p-2.5 rounded-2xl bg-surface-container border transition-all duration-300 flex items-center gap-2 cursor-pointer shadow-lg ${
              activePillar === 0
                ? 'border-primary ring-2 ring-primary/40 scale-105 bg-surface-container-high'
                : 'border-outline-variant/20 hover:border-primary/40'
            }`}
            onClick={() => setActivePillar(0)}
          >
            <div className="w-7 h-7 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[16px]">target</span>
            </div>
            <div className="pr-1">
              <div className="text-[10px] text-on-surface-variant font-medium">Mục tiêu</div>
              <div className="font-label-numeric text-[12px] font-bold text-primary">94%</div>
            </div>
          </div>

          {/* Node 2: Công việc (Right) */}
          <div
            className={`absolute right-0 top-1/2 translate-x-1/2 -translate-y-1/2 p-2 sm:p-2.5 rounded-2xl bg-surface-container border transition-all duration-300 flex items-center gap-2 cursor-pointer shadow-lg ${
              activePillar === 1
                ? 'border-[#34d399] ring-2 ring-[#34d399]/40 scale-105 bg-surface-container-high'
                : 'border-outline-variant/20 hover:border-[#34d399]/40'
            }`}
            onClick={() => setActivePillar(1)}
          >
            <div className="w-7 h-7 rounded-xl bg-[#34d399]/15 text-[#34d399] flex items-center justify-center">
              <span className="material-symbols-outlined text-[16px]">task_alt</span>
            </div>
            <div className="pr-1">
              <div className="text-[10px] text-on-surface-variant font-medium">Việc làm</div>
              <div className="font-label-numeric text-[12px] font-bold text-[#34d399]">5/6</div>
            </div>
          </div>

          {/* Node 3: Tài chính (Bottom) */}
          <div
            className={`absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 p-2 sm:p-2.5 rounded-2xl bg-surface-container border transition-all duration-300 flex items-center gap-2 cursor-pointer shadow-lg ${
              activePillar === 2
                ? 'border-blue-400 ring-2 ring-blue-400/40 scale-105 bg-surface-container-high'
                : 'border-outline-variant/20 hover:border-blue-400/40'
            }`}
            onClick={() => setActivePillar(2)}
          >
            <div className="w-7 h-7 rounded-xl bg-blue-500/15 text-blue-400 flex items-center justify-center">
              <span className="material-symbols-outlined text-[16px]">account_balance_wallet</span>
            </div>
            <div className="pr-1">
              <div className="text-[10px] text-on-surface-variant font-medium">Tài chính</div>
              <div className="font-label-numeric text-[12px] font-bold text-blue-400">+65M</div>
            </div>
          </div>

          {/* Node 4: Kỷ luật (Left) */}
          <div
            className={`absolute left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 p-2 sm:p-2.5 rounded-2xl bg-surface-container border transition-all duration-300 flex items-center gap-2 cursor-pointer shadow-lg ${
              activePillar === 3
                ? 'border-amber-400 ring-2 ring-amber-400/40 scale-105 bg-surface-container-high'
                : 'border-outline-variant/20 hover:border-amber-400/40'
            }`}
            onClick={() => setActivePillar(3)}
          >
            <div className="w-7 h-7 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
              <span className="material-symbols-outlined text-[16px]">local_fire_department</span>
            </div>
            <div className="pr-1">
              <div className="text-[10px] text-on-surface-variant font-medium">Kỷ luật</div>
              <div className="font-label-numeric text-[12px] font-bold text-amber-400">18 ngày</div>
            </div>
          </div>
        </div>

        {/* Minimal Hero Tagline (Cực ít chữ, cô đọng) */}
        <div className="text-center mt-12 space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/25 text-primary text-[11px] font-bold tracking-wider uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
            Hệ sinh thái số cá nhân
          </div>

          <h1 className="text-[22px] sm:text-[24px] font-extrabold text-on-surface tracking-tight">
            Cân Bằng Cuộc Sống Toàn Diện
          </h1>
        </div>
      </main>

      {/* Bottom Action Section: 1 Tap Experience */}
      <footer className="w-full px-margin-mobile pb-6 max-w-md mx-auto space-y-3 relative z-20">
        <button
          className="w-full py-4 px-5 bg-primary text-on-primary font-headline-sm text-[16px] rounded-2xl font-bold flex items-center justify-center gap-2.5 shadow-[0_6px_25px_rgba(78,222,163,0.35)] active:scale-[0.98] transition-all group"
          onClick={handleStart}
          type="button"
        >
          <span>Khám Phá Ngay</span>
          <span className="material-symbols-outlined text-[20px] group-hover:translate-x-1 transition-transform">
            arrow_forward
          </span>
        </button>

        <div className="text-center">
          <button
            className="text-on-surface-variant hover:text-on-surface text-[12.5px] transition-colors"
            onClick={handleStart}
            type="button"
          >
            Đã có tài khoản? <strong className="text-primary hover:underline font-bold">Đăng nhập</strong>
          </button>
        </div>
      </footer>
    </div>
  );
}
