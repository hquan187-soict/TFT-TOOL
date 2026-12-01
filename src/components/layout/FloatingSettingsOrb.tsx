'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import {
  Moon,
  Sun,
  Lock,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  usePreferences,
  FontFamily,
  FontScale,
} from '@/context/PreferencesContext';
import { Language } from '@/lib/i18n';

interface SettingsPanelProps {
  onClose: () => void;
}

const SettingsPanelContent: React.FC<SettingsPanelProps> = ({ onClose }) => {
  const {
    theme,
    setTheme,
    language,
    setLanguage,
    fontFamily,
    setFontFamily,
    fontScale,
    setFontScale,
    resetPreferences,
    t,
  } = usePreferences();

  const fontFamilies: Array<{ id: FontFamily; label: string; short: string }> = [
    { id: 'tactical-hud', label: 'Afacad + Instrument', short: 'HUD' },
    { id: 'be-vietnam-pro', label: 'Be Vietnam Pro', short: 'BeVN' },
    { id: 'plus-jakarta-sans', label: 'Plus Jakarta Sans', short: 'Jakarta' },
    { id: 'jetbrains-mono', label: 'Source / JetBrains Mono', short: 'Mono' },
  ];

  const fontScales: Array<{ id: FontScale; label: string; px: string }> = [
    { id: 'sm', label: 'SM', px: '14px' },
    { id: 'md', label: 'MD', px: '16px' },
    { id: 'lg', label: 'LG', px: '18px' },
  ];

  return (
    <div
      role="dialog"
      aria-label={t('orb_title')}
      className="w-[296px] max-w-[calc(100vw-24px)] max-h-[calc(100vh-76px)] overflow-y-auto bg-[var(--dropdown-bg)] border border-[var(--border-strong)] rounded-[2px] overflow-x-hidden"
    >
      {/* Header */}
      <div className="sticky top-0 z-10 flex items-center justify-between px-3.5 py-2.5 border-b border-[var(--divider-hairline)] bg-[var(--dropdown-bg)]">
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[10px] font-semibold text-[var(--accent-primary)]">
            CFG //
          </span>
          <span className="font-headline text-sm font-semibold text-[var(--text-primary)] tracking-tight">
            {t('orb_title')}
          </span>
        </div>
        <button
          type="button"
          onClick={resetPreferences}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] text-[10px] font-mono font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-container)] border border-transparent hover:border-[var(--border-subtle)] transition-colors duration-100"
          title={t('btn_reset')}
        >
          <RotateCcw className="w-3 h-3" strokeWidth={1.75} />
          <span>{t('btn_reset')}</span>
        </button>
      </div>

      {/* Body Controls */}
      <div className="p-3.5 space-y-3 text-xs">
        {/* 1. Theme Toggle */}
        <div className="space-y-1.5">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {t('theme_title')}
          </div>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-[2px] bg-[var(--bg-slot)] border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-[2px] text-[11px] font-semibold transition-colors duration-100 whitespace-nowrap ${
                theme === 'dark'
                  ? 'bg-[var(--bg-container)] text-[var(--text-primary)] border border-[var(--accent-border)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
              }`}
            >
              <Moon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              <span className="truncate">{t('orb_theme_dark')}</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-[2px] text-[11px] font-semibold transition-colors duration-100 whitespace-nowrap ${
                theme === 'light'
                  ? 'bg-[var(--bg-container)] text-[var(--text-primary)] border border-[var(--accent-border)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
              }`}
            >
              <Sun className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              <span className="truncate">{t('orb_theme_light')}</span>
            </button>
          </div>
        </div>

        {/* 2. Language Switch: VI / EN */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--divider-hairline)]">
          <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
            {t('orb_language')}
          </span>
          <div className="grid grid-cols-2 gap-1 p-0.5 rounded-[2px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] w-[112px]">
            {(['vi', 'en'] as Language[]).map((lang) => {
              const active = language === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`py-1 rounded-[2px] font-mono text-[11px] font-semibold uppercase transition-colors duration-100 ${
                    active
                      ? 'bg-[var(--accent-solid)] text-white'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {lang.toUpperCase()}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Font Family Selector */}
        <div className="space-y-1.5 pt-2 border-t border-[var(--divider-hairline)]">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {t('orb_font_family')}
          </div>
          <div className="grid grid-cols-1 gap-1 p-1 rounded-[2px] bg-[var(--bg-slot)] border border-[var(--border-subtle)]">
            {fontFamilies.map((font) => {
              const active = fontFamily === font.id;
              return (
                <button
                  key={font.id}
                  type="button"
                  onClick={() => setFontFamily(font.id)}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-[2px] border text-[11px] transition-colors duration-100 ${
                    active
                      ? 'bg-[var(--accent-subtle)] border-[var(--accent-border)] text-[var(--text-primary)] font-semibold'
                      : 'bg-transparent border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-container)]'
                  }`}
                >
                  <span className="truncate">{font.label}</span>
                  <span className="text-[10px] font-mono text-[var(--text-muted)] shrink-0">
                    {font.short}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Font Scale Selector (sm, md, lg) */}
        <div className="space-y-1.5">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {t('orb_font_scale')}
          </div>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-[2px] bg-[var(--bg-slot)] border border-[var(--border-subtle)]">
            {fontScales.map((scale) => {
              const active = fontScale === scale.id;
              return (
                <button
                  key={scale.id}
                  type="button"
                  onClick={() => setFontScale(scale.id)}
                  className={`py-1 px-1.5 rounded-[2px] text-[11px] transition-colors duration-100 tabular-nums flex items-center justify-center gap-1 ${
                    active
                      ? 'bg-[var(--bg-container)] text-[var(--text-primary)] font-semibold border border-[var(--accent-border)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                  }`}
                >
                  <span className="font-mono">{scale.label}</span>
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                    {scale.px}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer: Discreet /admin Lock Link */}
      <div className="px-3.5 py-2 border-t border-[var(--divider-hairline)] bg-[var(--bg-surface)] flex items-center justify-between">
        <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
          TFT.VN
        </span>
        <Link
          href="/admin"
          prefetch={true}
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-[2px] text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-container)] border border-transparent hover:border-[var(--border-subtle)] transition-colors duration-100"
          title={t('orb_admin_link')}
        >
          <Lock className="w-3 h-3" strokeWidth={1.75} />
          <span>{t('orb_admin_link')}</span>
        </Link>
      </div>
    </div>
  );
};

export const NavbarSettingsPopover: React.FC = () => {
  const { language, t } = usePreferences();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setIsOpen(false), []);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative flex items-center shrink-0">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={t('orb_title')}
        title={t('orb_title')}
        className={`h-9 sm:h-8 px-2.5 rounded-[2px] border inline-flex items-center justify-center gap-1.5 font-mono text-[11px] font-semibold transition-colors duration-100 shrink-0 ${
          isOpen
            ? 'bg-[var(--accent-subtle)] border-[var(--accent-border)] text-[var(--text-primary)]'
            : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-container)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
        }`}
      >
        <span className="uppercase">{language}</span>
        <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={1.75} />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full pt-1.5 z-50 origin-top-right">
          <SettingsPanelContent onClose={close} />
        </div>
      )}
    </div>
  );
};

export const FloatingSettingsOrb: React.FC = NavbarSettingsPopover;
