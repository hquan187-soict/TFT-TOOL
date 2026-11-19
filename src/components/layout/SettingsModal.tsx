'use client';

import React, { useEffect, useRef } from 'react';
import {
  X,
  Moon,
  Sun,
  Type,
  Maximize2,
  Globe,
  RotateCcw,
  Check,
  Sparkles,
} from 'lucide-react';
import {
  usePreferences,
  Theme,
  FontScale,
  FontFamily,
} from '@/context/PreferencesContext';
import { Language } from '@/lib/i18n';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    theme,
    setTheme,
    fontScale,
    setFontScale,
    fontFamily,
    setFontFamily,
    language,
    setLanguage,
    resetPreferences,
    t,
  } = usePreferences();

  const modalRef = useRef<HTMLDivElement>(null);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Click outside to close
  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
      onClose();
    }
  };

  if (!isOpen) return null;

  const fontFamilies: Array<{ id: FontFamily; label: string; preview: string; fontClass: string }> = [
    {
      id: 'be-vietnam-pro',
      label: 'Be Vietnam Pro',
      preview: 'Aa Tướng ĐTCL Chuẩn Dấu',
      fontClass: 'font-sans',
    },
    {
      id: 'plus-jakarta-sans',
      label: 'Plus Jakarta Sans',
      preview: 'Aa Modern Telemetry',
      fontClass: 'font-sans',
    },
    {
      id: 'jetbrains-mono',
      label: 'JetBrains Mono',
      preview: 'Aa 012345 #3.82',
      fontClass: 'font-mono',
    },
  ];

  const fontScales: Array<{ id: FontScale; label: string; desc: string; size: string }> = [
    { id: 'sm', label: t('font_size_sm'), desc: '14px', size: 'text-[11px]' },
    { id: 'md', label: t('font_size_md'), desc: '16px', size: 'text-[13px]' },
    { id: 'lg', label: t('font_size_lg'), desc: '18px', size: 'text-[15px]' },
  ];

  return (
    <div
      onClick={handleBackdropClick}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-150"
      aria-modal="true"
      role="dialog"
    >
      <div
        ref={modalRef}
        className="w-full max-w-lg bg-surface border border-border-default rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-border-subtle bg-canvas/60">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-700 dark:text-sky-400">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                {t('settings_title')}
              </h2>
              <p className="text-[11px] text-text-muted">
                {t('settings_desc')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-text-muted hover:text-text-primary hover:bg-[var(--bg-elevated)] transition-colors"
            title={t('btn_close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-5 space-y-5 overflow-y-auto">
          {/* Section 1: Theme */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                <Moon className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
                <span>{t('theme_title')}</span>
              </label>
              <span className="text-[10px] text-text-muted uppercase tracking-wider font-semibold">
                {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {/* Dark Option */}
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`relative flex items-center gap-3 p-2.5 rounded-md border text-left transition-all ${
                  theme === 'dark'
                    ? 'bg-[#131519] border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/40 text-[#ECEEF2]'
                    : 'bg-canvas/50 border-border-subtle hover:border-border-default text-text-secondary'
                }`}
              >
                <div className="w-8 h-8 rounded-[8px] bg-[#1B1E24] border border-white/[0.14] flex items-center justify-center shrink-0 text-[#F5C518]">
                  <Moon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-[var(--text-primary)] flex items-center justify-between">
                    <span>{t('theme_dark')}</span>
                    {theme === 'dark' && <Check className="w-3.5 h-3.5 text-[var(--accent-primary)]" />}
                  </div>
                  <div className="text-[10px] text-text-muted truncate">#131519 Basalt</div>
                </div>
              </button>

              {/* Light Option */}
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`relative flex items-center gap-3 p-2.5 rounded-md border text-left transition-all ${
                  theme === 'light'
                    ? 'bg-[#FAF9F6] border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/40 text-[#18181B] shadow-xs'
                    : 'bg-canvas/50 border-border-subtle hover:border-border-default text-text-secondary'
                }`}
              >
                <div className="w-8 h-8 rounded bg-[#E5E2DC] border border-black/10 flex items-center justify-center shrink-0 text-amber-800">
                  <Sun className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-[var(--text-primary)] flex items-center justify-between">
                    <span>{t('theme_light')}</span>
                    {theme === 'light' && <Check className="w-3.5 h-3.5 text-[var(--accent-primary)]" />}
                  </div>
                  <div className="text-[10px] text-text-muted truncate">#F0EEE9 Cream Stone</div>
                </div>
              </button>
            </div>
          </div>

          {/* Section 2: Language */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
              <span>{t('language_title')}</span>
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {(['vi', 'en'] as Language[]).map((lang) => {
                const isActive = language === lang;
                const isVi = lang === 'vi';
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLanguage(lang)}
                    className={`flex items-center justify-between p-2.5 rounded-md border text-left transition-all ${
                      isActive
                        ? 'bg-sky-500/10 border-sky-500/50 text-[var(--text-primary)] font-bold'
                        : 'bg-canvas/40 border-border-subtle hover:border-border-default text-text-secondary'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-black uppercase px-1.5 py-0.5 rounded bg-surface border border-border-subtle text-[var(--text-primary)]">
                        {lang.toUpperCase()}
                      </span>
                      <span className="text-xs font-semibold">
                        {isVi ? t('lang_vi') : t('lang_en')}
                      </span>
                    </div>
                    {isActive && <Check className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 3: Font Size Scale */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                <Maximize2 className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
                <span>{t('font_size_title')}</span>
              </label>
              <span className="text-[10px] text-text-muted font-mono font-semibold">
                {fontScale.toUpperCase()}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {fontScales.map((scale) => {
                const isActive = fontScale === scale.id;
                return (
                  <button
                    key={scale.id}
                    type="button"
                    onClick={() => setFontScale(scale.id)}
                    className={`flex flex-col items-center justify-center p-2 rounded-md border text-center transition-all ${
                      isActive
                        ? 'bg-sky-500/10 border-sky-500/50 text-[var(--text-primary)] font-bold shadow-xs'
                        : 'bg-canvas/40 border-border-subtle hover:border-border-default text-text-secondary'
                    }`}
                  >
                    <span className="text-xs font-bold">{scale.desc}</span>
                    <span className="text-[10px] text-text-muted font-medium">
                      {scale.id === 'sm' ? 'Compact' : scale.id === 'md' ? 'Default' : 'Large'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 4: Font Family */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
              <Type className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
              <span>{t('font_family_title')}</span>
            </label>
            <div className="space-y-1.5">
              {fontFamilies.map((font) => {
                const isActive = fontFamily === font.id;
                return (
                  <button
                    key={font.id}
                    type="button"
                    onClick={() => setFontFamily(font.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-md border text-left transition-all ${
                      isActive
                        ? 'bg-sky-500/10 border-sky-500/50 text-[var(--text-primary)]'
                        : 'bg-canvas/40 border-border-subtle hover:border-border-default text-text-secondary'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold flex items-center gap-2">
                        <span>{font.label}</span>
                        {font.id === 'be-vietnam-pro' && (
                          <span className="text-[9px] px-1 py-0.2 rounded bg-sky-500/10 dark:bg-white/[0.08] text-sky-700 dark:text-sky-400 uppercase font-black">
                            {language === 'vi' ? 'Khuyên dùng' : 'Recommended'}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-text-muted mt-0.5">
                        {font.preview}
                      </div>
                    </div>
                    {isActive && <Check className="w-4 h-4 text-sky-700 dark:text-sky-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 5: Live Telemetry Preview Strip */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider flex items-center gap-1">
              <span>{t('preview_title')}</span>
            </label>
            <div className="p-3 rounded-md bg-canvas border border-border-default flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-inner">
              <div className="flex items-center gap-2.5">
                {/* Mini Champion Cost Pill */}
                <div className="w-8 h-8 rounded bg-surface border-2 border-amber-500 flex items-center justify-center text-[10px] font-black text-amber-800 dark:text-amber-400">
                  5G
                </div>
                <div>
                  <div className="text-xs font-black text-[var(--text-primary)]">
                    {language === 'vi' ? 'Hoa Linh Sett & Ahri' : 'Spirit Blossom Sett & Ahri'}
                  </div>
                  <div className="text-[10px] text-text-muted flex items-center gap-1.5">
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold">{t('tier')} S</span>
                    <span>•</span>
                    <span>Fast 8</span>
                  </div>
                </div>
              </div>

              {/* Telemetry Numbers */}
              <div className="flex items-center gap-3 text-xs tabular-nums font-semibold self-end sm:self-auto">
                <div className="text-right">
                  <div className="text-[10px] text-text-muted font-normal uppercase">{t('avg_place')}</div>
                  <div className="text-sky-700 dark:text-sky-400 font-bold">#3.82</div>
                </div>
                <div className="w-px h-5 bg-border-subtle" />
                <div className="text-right">
                  <div className="text-[10px] text-text-muted font-normal uppercase">{t('top4_rate')}</div>
                  <div className="text-emerald-700 dark:text-emerald-400 font-bold">61.4%</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-t border-border-subtle bg-canvas/40">
          <button
            type="button"
            onClick={resetPreferences}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium text-text-muted hover:text-text-primary hover:bg-[var(--bg-elevated)] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t('btn_reset')}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-md bg-sky-700 hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white text-xs font-bold transition-colors shadow-xs"
          >
            {t('btn_save')}
          </button>
        </div>
      </div>
    </div>
  );
};
