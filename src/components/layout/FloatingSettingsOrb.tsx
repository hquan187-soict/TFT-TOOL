'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import {
  SlidersHorizontal,
  Moon,
  Sun,
  Sparkles,
  Layers,
  Lock,
  RotateCcw,
  PanelLeft,
  PanelRight,
} from 'lucide-react';
import {
  usePreferences,
  FontFamily,
  FontScale,
} from '@/context/PreferencesContext';
import { Language } from '@/lib/i18n';

const HOVER_GRACE_MS = 150;

export const FloatingSettingsOrb: React.FC = () => {
  const {
    theme,
    setTheme,
    language,
    setLanguage,
    fontFamily,
    setFontFamily,
    fontScale,
    setFontScale,
    leftWingOpen,
    rightWingOpen,
    starfieldEnabled,
    surfaceClarity,
    setSurfaceClarity,
    toggleLeftWing,
    toggleRightWing,
    toggleStarfield,
    resetPreferences,
    t,
  } = usePreferences();

  const CLARITY_OPTIONS = [
    { value: 'solid', labelKey: 'orb_clarity_solid' },
    { value: 'frosted', labelKey: 'orb_clarity_frosted' },
    { value: 'translucent', labelKey: 'orb_clarity_translucent' },
  ] as const;

  const [isHoverOpen, setIsHoverOpen] = useState(false);
  const [isPinnedOpen, setIsPinnedOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isOpen = isHoverOpen || isPinnedOpen;

  const clearGraceTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const closeAll = useCallback(() => {
    clearGraceTimer();
    setIsHoverOpen(false);
    setIsPinnedOpen(false);
  }, [clearGraceTimer]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => clearGraceTimer();
  }, [clearGraceTimer]);

  // Click outside & Escape key dismissal
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        closeAll();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeAll();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, closeAll]);

  const handleMouseEnter = () => {
    clearGraceTimer();
    setIsHoverOpen(true);
  };

  const handleMouseLeave = () => {
    clearGraceTimer();
    closeTimerRef.current = setTimeout(() => {
      setIsHoverOpen(false);
    }, HOVER_GRACE_MS);
  };

  const handleOrbClick = () => {
    clearGraceTimer();
    if (isPinnedOpen) {
      setIsPinnedOpen(false);
      setIsHoverOpen(false);
    } else {
      setIsPinnedOpen(true);
    }
  };

  const fontFamilies: Array<{ id: FontFamily; label: string; short: string }> = [
    { id: 'be-vietnam-pro', label: 'Be Vietnam Pro', short: 'BeVN' },
    { id: 'plus-jakarta-sans', label: 'Plus Jakarta Sans', short: 'Jakarta' },
    { id: 'jetbrains-mono', label: 'JetBrains Mono', short: 'Mono' },
  ];

  const fontScales: Array<{ id: FontScale; label: string; px: string }> = [
    { id: 'sm', label: 'SM', px: '14px' },
    { id: 'md', label: 'MD', px: '16px' },
    { id: 'lg', label: 'LG', px: '18px' },
  ];

  return (
    <div
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="fixed bottom-5 right-5 z-50 flex flex-col items-end"
    >
      {/* Popover Panel (origin-bottom-right, bridged over pb-2.5 gap so mouse never leaves wrapper) */}
      {isOpen && (
        <div className="pb-2.5 origin-bottom-right">
          <div
            role="dialog"
            aria-label={t('orb_title')}
            className="w-[292px] bg-[#FAF9F6] dark:bg-[#0E1014] border border-zinc-900/[0.15] dark:border-white/[0.15] rounded-[12px] shadow-[0_12px_28px_rgba(24,24,27,0.14)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.55)] overflow-hidden origin-bottom-right transition-all duration-150"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
              <span className="text-xs font-bold text-[var(--text-primary)] tracking-tight">
                {t('orb_title')}
              </span>
              <button
                type="button"
                onClick={resetPreferences}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-slot)] transition-colors"
                title={t('btn_reset')}
              >
                <RotateCcw className="w-3 h-3" strokeWidth={1.75} />
                <span>{t('btn_reset')}</span>
              </button>
            </div>

            {/* Body Controls */}
            <div className="p-3.5 space-y-3 text-xs">
              {/* 1. Theme Toggle: Dark (Đá Bazan) / Light (Xám Đá Kem) */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {t('theme_title')}
                </div>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-[10px] bg-[var(--bg-slot)] border border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => setTheme('dark')}
                    className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-[8px] text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      theme === 'dark'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--accent-border)] shadow-xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                    <span className="truncate">{t('orb_theme_dark')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme('light')}
                    className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-[8px] text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      theme === 'light'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--accent-border)] shadow-xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                    <span className="truncate">{t('orb_theme_light')}</span>
                  </button>
                </div>
              </div>

              {/* 2. Ambient Starfield Switch */}
              <button
                type="button"
                role="switch"
                aria-checked={starfieldEnabled}
                onClick={toggleStarfield}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[10px] bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] transition-colors text-left"
              >
                <span className="flex items-center gap-2 min-w-0 text-[11px] font-semibold text-[var(--text-primary)]">
                  <Sparkles
                    className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                      starfieldEnabled
                        ? 'text-[var(--accent-primary)]'
                        : 'text-[var(--text-muted)]'
                    }`}
                    strokeWidth={1.75}
                  />
                  <span className="truncate">{t('orb_starfield')}</span>
                </span>
                <span
                  className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full border transition-colors ${
                    starfieldEnabled
                      ? 'bg-[var(--accent-gold)] border-[var(--accent-gold)]'
                      : 'bg-[var(--bg-surface)] border-[var(--border-strong)]'
                  }`}
                >
                  <span
                    className={`inline-block h-3 w-3 rounded-full transition-transform ${
                      starfieldEnabled
                        ? 'translate-x-3.5 bg-[var(--accent-gold-text)]'
                        : 'translate-x-0.5 bg-[var(--text-muted)]'
                    }`}
                  />
                </span>
              </button>

              {/* 2b. Surface Clarity (glass transparency) segmented selector */}
              <div className="w-full px-2.5 py-2 rounded-[10px] bg-[var(--bg-slot)] border border-[var(--border-subtle)]">
                <div className="flex items-center gap-2 mb-1.5 text-[11px] font-semibold text-[var(--text-primary)]">
                  <Layers className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" strokeWidth={1.75} />
                  <span className="truncate">{t('orb_clarity')}</span>
                </div>
                <div
                  role="radiogroup"
                  aria-label={t('orb_clarity')}
                  className="grid grid-cols-3 gap-1 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-1"
                >
                  {CLARITY_OPTIONS.map((opt) => {
                    const active = surfaceClarity === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setSurfaceClarity(opt.value)}
                        className={`px-1 py-1 rounded-[6px] text-[10.5px] font-bold tracking-tight transition-colors ${
                          active
                            ? 'bg-[var(--accent-gold)] text-[var(--accent-gold-text)]'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                        }`}
                      >
                        {t(opt.labelKey)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Quick Wing Visibility Switches */}
              <div className="space-y-1.5 pt-1 border-t border-[var(--border-subtle)]">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {t('orb_wings_section')}
                </div>

                <div className="rounded-[10px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] p-1 space-y-0.5">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={leftWingOpen}
                    onClick={toggleLeftWing}
                    className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-[8px] hover:bg-[var(--bg-elevated)] transition-colors text-left"
                  >
                    <span className="flex items-center gap-2 min-w-0 text-[11px] font-medium text-[var(--text-secondary)]">
                      <PanelLeft className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" strokeWidth={1.75} />
                      <span className="truncate">{t('orb_left_wing')}</span>
                    </span>
                    <span
                      className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full border transition-colors ${
                        leftWingOpen
                          ? 'bg-[var(--accent-gold)] border-[var(--accent-gold)]'
                          : 'bg-[var(--bg-surface)] border-[var(--border-strong)]'
                      }`}
                    >
                      <span
                        className={`inline-block h-3 w-3 rounded-full transition-transform ${
                          leftWingOpen
                            ? 'translate-x-3.5 bg-[var(--accent-gold-text)]'
                            : 'translate-x-0.5 bg-[var(--text-muted)]'
                        }`}
                      />
                    </span>
                  </button>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={rightWingOpen}
                    onClick={toggleRightWing}
                    className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-[8px] hover:bg-[var(--bg-elevated)] transition-colors text-left"
                  >
                    <span className="flex items-center gap-2 min-w-0 text-[11px] font-medium text-[var(--text-secondary)]">
                      <PanelRight className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" strokeWidth={1.75} />
                      <span className="truncate">{t('orb_right_wing')}</span>
                    </span>
                    <span
                      className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full border transition-colors ${
                        rightWingOpen
                          ? 'bg-[var(--accent-gold)] border-[var(--accent-gold)]'
                          : 'bg-[var(--bg-surface)] border-[var(--border-strong)]'
                      }`}
                    >
                      <span
                        className={`inline-block h-3 w-3 rounded-full transition-transform ${
                          rightWingOpen
                            ? 'translate-x-3.5 bg-[var(--accent-gold-text)]'
                            : 'translate-x-0.5 bg-[var(--text-muted)]'
                        }`}
                      />
                    </span>
                  </button>
                </div>
              </div>

              {/* 4. Language Switch: VI / EN */}
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--border-subtle)]">
                <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  {t('orb_language')}
                </span>
                <div className="grid grid-cols-2 gap-1 p-0.5 rounded-[10px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] w-[112px]">
                  {(['vi', 'en'] as Language[]).map((lang) => {
                    const active = language === lang;
                    return (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => setLanguage(lang)}
                        className={`py-1 rounded-[8px] text-[11px] font-bold uppercase transition-colors ${
                          active
                            ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
                        }`}
                      >
                        {lang.toUpperCase()}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 5. Font Family Selector */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {t('orb_font_family')}
                </div>
                <div className="grid grid-cols-1 gap-1 p-1 rounded-[10px] bg-[var(--bg-slot)] border border-[var(--border-subtle)]">
                  {fontFamilies.map((font) => {
                    const active = fontFamily === font.id;
                    return (
                      <button
                        key={font.id}
                        type="button"
                        onClick={() => setFontFamily(font.id)}
                        className={`flex items-center justify-between px-2.5 py-1.5 rounded-[8px] border text-[11px] transition-colors ${
                          active
                            ? 'bg-[var(--accent-subtle)] border-[var(--accent-border)] text-[var(--text-primary)] font-semibold'
                            : 'bg-transparent border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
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

              {/* 6. Capped Font Scale Selector (sm, md, lg) */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {t('orb_font_scale')}
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-[10px] bg-[var(--bg-slot)] border border-[var(--border-subtle)]">
                  {fontScales.map((scale) => {
                    const active = fontScale === scale.id;
                    return (
                      <button
                        key={scale.id}
                        type="button"
                        onClick={() => setFontScale(scale.id)}
                        className={`py-1 px-1.5 rounded-[8px] text-[11px] transition-colors tabular-nums flex items-center justify-center gap-1 ${
                          active
                            ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-bold border border-[var(--accent-border)] shadow-xs'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                        }`}
                      >
                        <span>{scale.label}</span>
                        <span className="text-[10px] text-[var(--text-muted)]">
                          {scale.px}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer: Discreet /admin Lock Link */}
            <div className="px-3.5 py-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between">
              <span className="text-[10px] text-[var(--text-muted)] tabular-nums">
                TFT.VN
              </span>
              <Link
                href="/admin"
                prefetch={true}
                onClick={closeAll}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-slot)] transition-colors"
                title={t('orb_admin_link')}
              >
                <Lock className="w-3 h-3" strokeWidth={1.75} />
                <span>{t('orb_admin_link')}</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Sleek 42px Circular Trigger Button */}
      <button
        type="button"
        onClick={handleOrbClick}
        aria-expanded={isOpen}
        aria-label={t('orb_title')}
        title={t('orb_title')}
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg-elevated) 90%, transparent)',
        }}
        className={`w-[42px] h-[42px] rounded-full bg-[var(--bg-elevated)]/90 backdrop-blur-md border shadow-md flex items-center justify-center transition-colors ${
          isOpen
            ? 'border-[var(--accent-gold)] text-[var(--accent-gold)]'
            : 'border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-gold)]'
        }`}
      >
        <SlidersHorizontal className="w-[18px] h-[18px]" strokeWidth={1.75} />
      </button>
    </div>
  );
};
