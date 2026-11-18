'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search } from 'lucide-react';
import { MetaComp, StaticEntity } from '@/types/tft';
import { usePreferences } from '@/context/PreferencesContext';
import { TranslationKey } from '@/lib/i18n';
import { CommandPalette } from './CommandPalette';

export interface NavbarProps {
  patchLabel?: string;
  staticEntities?: StaticEntity[];
  metaComps?: MetaComp[];
  onOpenSearch?: () => void;
}

interface NavTabDef {
  href: string;
  labelKey: TranslationKey;
}

const NAV_TABS: NavTabDef[] = [
  { href: '/', labelKey: 'nav_comps' },
  { href: '/tier-list', labelKey: 'nav_tier_list' },
  { href: '/items', labelKey: 'nav_items' },
  { href: '/database', labelKey: 'nav_database' },
  { href: '/builder', labelKey: 'nav_builder' },
  { href: '/player', labelKey: 'nav_player' },
];

export const Navbar: React.FC<NavbarProps> = ({
  patchLabel = process.env.NEXT_PUBLIC_ACTIVE_SET_ID?.includes('19') ? (process.env.CURRENT_PATCH || '19.1 PBE') : '18.1',
  staticEntities,
  metaComps,
  onOpenSearch,
}) => {
  const pathname = usePathname();
  const { t } = usePreferences();

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [shortcutLabel, setShortcutLabel] = useState<'Ctrl+K' | '⌘K'>('Ctrl+K');

  const activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19';
  const envSetDigits = activeSetId.replace(/\D/g, '') || '18';
  const patchParts = patchLabel?.split('.') ?? [];
  const patchMajor = patchParts[0] || envSetDigits;
  // Strictly enforce Set number and Patch major version ALWAYS match cleanly
  const setNumber = envSetDigits;
  const cleanPatch =
    patchMajor === setNumber
      ? patchLabel || `${setNumber}.1`
      : `${setNumber}.${patchParts[1] || '1'}`;

  useEffect(() => {
    if (typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform)) {
      setShortcutLabel('⌘K');
    }
  }, []);

  const triggerSearch = useCallback(() => {
    if (onOpenSearch) {
      onOpenSearch();
    } else {
      setIsSearchOpen(true);
    }
  }, [onOpenSearch]);

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (onOpenSearch) {
          onOpenSearch();
        } else {
          setIsSearchOpen((prev) => !prev);
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [onOpenSearch]);

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[var(--header-bg)] backdrop-blur-md border-b border-[var(--border-subtle)] transition-colors">
        <div className="max-w-[1640px] mx-auto h-14 px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Left: TFT.VN Wordmark & Dynamic Set/Patch Pill */}
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/"
              prefetch={true}
              className="flex items-center tracking-tight select-none group"
            >
              <span className="text-base font-black text-[var(--text-primary)] transition-colors">
                TFT
              </span>
              <span className="text-base font-black text-[var(--accent-primary)] transition-colors">
                .VN
              </span>
            </Link>

            <span className="inline-flex items-center px-2 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
              {t('nav_set_patch', { set: setNumber, patch: cleanPatch })}
            </span>
          </div>

          {/* Center: 6 Spacious Fixed-Min-Width Navigation Tabs (Zero Scrollbar on Desktop) */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center justify-center gap-1 h-full"
          >
            {NAV_TABS.map((tab) => {
              const isActive =
                tab.href === '/'
                  ? pathname === '/'
                  : Boolean(pathname?.startsWith(tab.href));

              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  prefetch={true}
                  className={`relative h-full min-w-[92px] px-3 flex items-center justify-center text-[13px] whitespace-nowrap text-center transition-colors ${
                    isActive
                      ? 'font-semibold text-[var(--text-primary)]'
                      : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60'
                  }`}
                >
                  <span className="truncate">{t(tab.labelKey)}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-2 right-2 h-[2px] rounded-full bg-[var(--accent-primary)]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right: Compact Ctrl+K / ⌘K Global Search Trigger */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={triggerSearch}
              className="h-8 px-2.5 rounded-md bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] flex items-center gap-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              aria-label={t('search_trigger')}
            >
              <Search
                className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]"
                strokeWidth={1.75}
              />
              <span className="hidden sm:inline min-w-[64px] text-left truncate">
                {t('search_trigger')}
              </span>
              <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[10px] font-mono font-semibold text-[var(--text-muted)] tabular-nums">
                {shortcutLabel}
              </kbd>
            </button>
          </div>
        </div>

        {/* Mobile Horizontal Navigation Strip */}
        <nav
          aria-label="Mobile Navigation"
          className="lg:hidden flex items-center gap-1 px-3 py-1.5 border-t border-[var(--border-subtle)] overflow-x-auto"
        >
          {NAV_TABS.map((tab) => {
            const isActive =
              tab.href === '/'
                ? pathname === '/'
                : Boolean(pathname?.startsWith(tab.href));

            return (
              <Link
                key={tab.href}
                href={tab.href}
                prefetch={true}
                className={`relative min-w-[76px] px-2.5 py-1.5 rounded text-xs whitespace-nowrap text-center transition-colors ${
                  isActive
                    ? 'font-semibold text-[var(--text-primary)] bg-[var(--bg-elevated)]'
                    : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{t(tab.labelKey)}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-2 right-2 h-[2px] rounded-full bg-[var(--accent-primary)]"
                  />
                )}
              </Link>
            );
          })}
        </nav>
      </header>

      {!onOpenSearch && (
        <CommandPalette
          isOpen={isSearchOpen}
          onClose={() => setIsSearchOpen(false)}
          staticEntities={staticEntities}
          metaComps={metaComps}
        />
      )}
    </>
  );
};
