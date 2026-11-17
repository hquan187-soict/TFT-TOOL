'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutList,
  Shuffle,
  Grid3X3,
  User,
  Shield,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT18';
  const setNumber = activeSetId.replace(/\D/g, '') || '18';

  const navLinks = [
    {
      href: '/',
      label: 'Đội Hình Meta',
      icon: LayoutList,
    },
    {
      href: '/items',
      label: 'Xoay Bài & Tra Cứu',
      icon: Shuffle,
    },
    {
      href: '/builder',
      label: 'Xếp Đội Hình',
      icon: Grid3X3,
    },
    {
      href: '/player',
      label: 'Lịch Sử Đấu',
      icon: User,
    },
    {
      href: '/admin',
      label: 'Admin',
      icon: Shield,
    },
  ];

  return (
    <header className="sticky top-0 z-50 w-full h-[52px] bg-[#090B10]/95 backdrop-blur-md border-b border-white/[0.07]">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        {/* Left: Brand Wordmark & Set Pill */}
        <div className="flex items-center gap-3">
          <Link href="/" prefetch={true} className="flex items-center gap-2 group">
            {/* Geometric Wordmark TFT.VN */}
            <div className="flex items-center tracking-tight">
              <span className="text-base font-black text-white group-hover:text-sky-400 transition-colors">
                TFT
              </span>
              <span className="text-base font-black text-sky-400 group-hover:text-white transition-colors">
                .VN
              </span>
            </div>
          </Link>

          {/* Active Set Badge */}
          <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] text-[10px] font-bold text-slate-300 tracking-wider uppercase">
            <span>MÙA {setNumber}</span>
          </div>
        </div>

        {/* Center: Sleek Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors duration-150 ${
                  isActive
                    ? 'text-white bg-white/[0.08] border border-white/[0.12] shadow-xs'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.03] border border-transparent'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-sky-400' : 'text-slate-500'}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right: Live Telemetry Indicator */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2 px-2.5 py-1 rounded bg-[#11141D] border border-white/[0.08] text-[11px]">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-slate-400 font-medium">Bản 14.23</span>
            <span className="hidden sm:inline-block w-px h-3 bg-white/[0.08]" />
            <span className="hidden sm:inline-block text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
              Trực Tiếp
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
