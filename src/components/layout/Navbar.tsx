'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutList,
  Shuffle,
  BookOpen,
  Grid3X3,
  User,
  Shield,
  Settings2,
  Moon,
  Sun,
} from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';
import { SettingsModal } from './SettingsModal';

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const {
    t,
    theme,
    toggleTheme,
    language,
    setLanguage,
  } = usePreferences();

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT18';
  const setNumber = activeSetId.replace(/\D/g, '') || '18';

  const navLinks = [
    {
      href: '/',
      labelKey: 'nav_meta_comps' as const,
      icon: LayoutList,
    },
    {
      href: '/items',
      labelKey: 'nav_item_flex' as const,
      icon: Shuffle,
    },
    {
      href: '/database',
      labelKey: 'nav_database' as const,
      icon: BookOpen,
    },
    {
      href: '/builder',
      labelKey: 'nav_builder' as const,
      icon: Grid3X3,
    },
    {
      href: '/player',
      labelKey: 'nav_history' as const,
      icon: User,
    },
    {
      href: '/admin',
      labelKey: 'nav_admin' as const,
      icon: Shield,
    },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-canvas/90 backdrop-blur-md border-b border-border-subtle transition-colors">
        <div className="max-w-7xl mx-auto h-[52px] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-2">
          {/* Left: Brand Wordmark & Set Pill */}
          <div className="flex items-center gap-2.5 shrink-0">
            <Link href="/" prefetch={true} className="flex items-center gap-2 group">
              {/* Geometric Wordmark TFT.VN */}
              <div className="flex items-center tracking-tight">
                <span className="text-base font-black text-primary group-hover:text-sky-400 transition-colors">
                  TFT
                </span>
                <span className="text-base font-black text-sky-400 group-hover:text-primary transition-colors">
                  .VN
                </span>
              </div>
            </Link>

            {/* Active Set Badge */}
            <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-surface border border-border-subtle text-[10px] font-bold text-text-secondary tracking-wider uppercase">
              <span>
                {t('nav_season')} {setNumber}
              </span>
            </div>
          </div>

          {/* Center: Sleek Navigation Tabs */}
          <nav className="hidden md:flex items-center gap-0.5 lg:gap-1 overflow-x-auto">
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
                  className={`flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${
                    isActive
                      ? 'text-primary bg-surface border border-border-default shadow-xs'
                      : 'text-text-muted hover:text-text-primary hover:bg-hover border border-transparent'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? 'text-sky-400' : 'text-text-muted'
                    }`}
                  />
                  <span>{t(item.labelKey)}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: MetaTFT-inspired Utility Cluster */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Live Telemetry Indicator */}
            <div className="hidden xl:flex items-center gap-2 px-2.5 py-1 rounded bg-surface border border-border-subtle text-[11px]">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span className="text-text-secondary font-medium">{t('nav_patch')}</span>
              <span className="inline-block w-px h-3 bg-border-subtle" />
              <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
                {t('nav_live')}
              </span>
            </div>

            {/* Quick VI / EN Language Switcher */}
            <div className="flex items-center p-0.5 rounded bg-surface border border-border-subtle text-[11px]">
              <button
                type="button"
                onClick={() => setLanguage('vi')}
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-colors ${
                  language === 'vi'
                    ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                    : 'text-text-muted hover:text-text-primary'
                }`}
                title="Tiếng Việt"
              >
                VI
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-colors ${
                  language === 'en'
                    ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                    : 'text-text-muted hover:text-text-primary'
                }`}
                title="English"
              >
                EN
              </button>
            </div>

            {/* Quick Theme Toggle (Dark / Light) */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-1.5 rounded bg-surface border border-border-subtle text-text-muted hover:text-text-primary hover:border-border-default transition-colors"
              title={theme === 'dark' ? t('theme_light') : t('theme_dark')}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-sky-500" />
              )}
            </button>

            {/* Settings Button */}
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-surface border border-border-subtle text-text-muted hover:text-text-primary hover:border-border-default text-xs font-semibold transition-colors"
              title={t('settings_title')}
            >
              <Settings2 className="w-3.5 h-3.5 text-sky-400" />
              <span className="hidden lg:inline text-[11px] font-bold">{t('nav_settings')}</span>
            </button>
          </div>
        </div>

        {/* Mobile Horizontal Navigation Strip */}
        <nav className="md:hidden flex items-center gap-1 px-4 py-1.5 border-t border-border-subtle overflow-x-auto">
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
                className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  isActive
                    ? 'text-primary bg-surface border border-border-default'
                    : 'text-text-muted hover:text-text-primary border border-transparent'
                }`}
              >
                <Icon
                  className={`w-3 h-3 shrink-0 ${
                    isActive ? 'text-sky-400' : 'text-text-muted'
                  }`}
                />
                <span>{t(item.labelKey)}</span>
              </Link>
            );
          })}
        </nav>
      </header>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </>
  );
};
