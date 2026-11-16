'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Trophy,
  Shuffle,
  Search,
  Grid,
  Shield,
  Layers,
  Sparkles,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT18';

  const navLinks = [
    {
      href: '/',
      label: 'Đội Hình Meta',
      icon: Trophy,
      badge: 'HOT',
    },
    {
      href: '/item-builder',
      label: 'Xoay Bài Theo Đồ',
      icon: Shuffle,
    },
    {
      href: '/database',
      label: 'Tra Cứu',
      icon: Search,
    },
    {
      href: '/team-builder',
      label: 'Xếp Đội Hình',
      icon: Grid,
    },
    {
      href: '/admin',
      label: 'Admin',
      icon: Shield,
    },
  ];

  return (
    <header className="sticky top-0 z-50 w-full bg-[#0B0F19]/90 backdrop-blur-md border-b border-[#1E293B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo & Set Badge */}
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-sky-500/20 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <span className="text-lg font-black tracking-wider text-slate-100 group-hover:text-white">
                TFT<span className="text-sky-400">TOOL</span>
              </span>
              <span className="block text-[10px] text-slate-500 font-semibold tracking-tight uppercase">
                Meta Analytics VN
              </span>
            </div>
          </Link>

          {/* Active Set Badge */}
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-800/80 border border-slate-700/80 text-[11px] text-slate-300">
            <Layers className="w-3.5 h-3.5 text-sky-400" />
            <span className="font-semibold text-sky-300">{activeSetId}</span>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all duration-150 ${
                  isActive
                    ? 'text-white bg-slate-800/80 border border-slate-700 shadow-sm'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-sky-400' : 'text-slate-400'}`} />
                <span>{item.label}</span>
                {item.badge && (
                  <span className="text-[9px] bg-rose-500/20 text-rose-400 border border-rose-500/40 px-1 py-0.2 rounded font-bold">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Global Patch Pill */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-[#131B2E] border border-[#1E293B] text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="text-slate-400">Bản Cập Nhật:</span>
            <span className="text-slate-200 font-bold">14.23 (Việt Nam)</span>
          </div>
        </div>
      </div>
    </header>
  );
};
