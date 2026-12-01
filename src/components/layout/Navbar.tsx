'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, Layers, Search } from 'lucide-react';
import { MetaComp, StaticEntity } from '@/types/tft';
import { ACTIVE_SET_DIGITS } from '@/lib/config/set';
import { usePreferences } from '@/context/PreferencesContext';
import { usePinnedComps } from '@/contexts/PinnedCompsContext';
import { TranslationKey } from '@/lib/i18n';
import { CommandPalette } from './CommandPalette';
import { NavbarSettingsPopover } from './FloatingSettingsOrb';
import { BrandLogo } from '@/components/ui/BrandLogo';

export interface NavbarProps {
  patchLabel?: string;
  staticEntities?: StaticEntity[];
  metaComps?: MetaComp[];
  onOpenSearch?: () => void;
  isUtilityDrawerOpen?: boolean;
  onToggleUtilityDrawer?: () => void;
  // Legacy optional props kept for signature compatibility
  activeDrawer?: 'left' | 'right' | null;
  onToggleLeftWing?: () => void;
  onToggleRightWing?: () => void;
  isLeftWingInlineOpen?: boolean;
  isRightWingInlineOpen?: boolean;
  isFullWidthRoute?: boolean;
}

interface ToolLinkDef {
  href: string;
  labelKey: TranslationKey;
  indexCode?: string;
  badgeText?: string;
}

const TOOL_LINKS: ToolLinkDef[] = [
  { href: '/builder', labelKey: 'nav_builder', indexCode: '01' },
  { href: '/items', labelKey: 'nav_items', indexCode: '02' },
  { href: '/collab', labelKey: 'nav_collab', indexCode: '03' },
  { href: '/database', labelKey: 'nav_set19', indexCode: '04' },
  { href: '/ai-meta', labelKey: 'nav_ai_meta', badgeText: 'BETA' },
];

const MOBILE_NAV_TABS: Array<{ href: string; labelKey: TranslationKey }> = [
  { href: '/', labelKey: 'nav_comps' },
  { href: '/tier-list', labelKey: 'nav_tier_list' },
  { href: '/builder', labelKey: 'nav_builder' },
  { href: '/items', labelKey: 'nav_items' },
  { href: '/collab', labelKey: 'nav_collab' },
  { href: '/database', labelKey: 'nav_set19' },
  { href: '/ai-meta', labelKey: 'nav_ai_meta' },
  { href: '/player', labelKey: 'nav_player' },
];

export const Navbar: React.FC<NavbarProps> = ({
  patchLabel = process.env.NEXT_PUBLIC_ACTIVE_SET_ID?.includes('19')
    ? process.env.CURRENT_PATCH || '19.1 PBE'
    : '18.1',
  staticEntities,
  metaComps,
  onOpenSearch,
  isUtilityDrawerOpen = false,
  onToggleUtilityDrawer,
  onToggleLeftWing,
  onToggleRightWing,
}) => {
  const pathname = usePathname();
  const { t, language } = usePreferences();
  const { pinnedComps, isMounted: pinnedMounted } = usePinnedComps();

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [shortcutLabel, setShortcutLabel] = useState<'Ctrl+K' | '⌘K'>('⌘K');
  const [toolsOpen, setToolsOpen] = useState(false);
  const toolsRef = useRef<HTMLDivElement | null>(null);

  const pinnedCount = pinnedMounted ? pinnedComps.length : 0;

  const setNumber = ACTIVE_SET_DIGITS;
  const patchParts = patchLabel?.split('.') ?? [];
  const cleanPatch =
    (patchParts[0] || setNumber) === setNumber
      ? patchLabel || `${setNumber}.1`
      : `${setNumber}.${patchParts[1] || '1'}`;

  useEffect(() => {
    if (typeof navigator !== 'undefined' && !/mac|iphone|ipad/i.test(navigator.platform)) {
      setShortcutLabel('Ctrl+K');
    }
  }, []);

  useEffect(() => {
    setToolsOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!toolsOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (toolsRef.current && !toolsRef.current.contains(e.target as Node)) {
        setToolsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setToolsOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [toolsOpen]);

  const triggerSearch = useCallback(() => {
    if (onOpenSearch) {
      onOpenSearch();
    } else {
      setIsSearchOpen(true);
    }
  }, [onOpenSearch]);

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

  const handleUtilityTrigger = onToggleUtilityDrawer ?? onToggleLeftWing ?? onToggleRightWing;

  const isCompsActive = pathname === '/';
  const isTierListActive = Boolean(pathname?.startsWith('/tier-list'));
  const isToolsActive = Boolean(
    pathname?.startsWith('/builder') ||
      pathname?.startsWith('/items') ||
      pathname?.startsWith('/collab') ||
      pathname?.startsWith('/database') ||
      pathname?.startsWith('/ai-meta')
  );
  const isPlayerActive = Boolean(pathname?.startsWith('/player'));

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[var(--header-bg)] border-b border-[var(--border-subtle)] safe-area-header">
        <div className="max-w-[1360px] w-full mx-auto px-4 lg:px-6 h-14 flex items-center justify-between gap-4">
          {/* Left: Angular Geometric TFT.VN Emblem + S19 Stamp */}
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/"
              prefetch={true}
              className="flex items-center gap-2 rounded-[2px] py-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-solid)]"
            >
              <BrandLogo size="md" />
            </Link>
            <span
              title={cleanPatch}
              className="font-mono text-[11px] font-semibold px-1.5 py-0.5 bg-[var(--bg-container)] border border-[var(--border-strong)] text-[var(--accent-gold)] rounded-[2px] tabular-nums"
            >
              S{setNumber}
            </span>
          </div>

          {/* Center: 4 Clean Navigation Items (Meta Comps, Xếp Hạng, Công Cụ, Hồ Sơ) */}
          <nav
            aria-label={language === 'en' ? 'Primary Navigation' : 'Điều hướng chính'}
            className="hidden md:flex items-center h-full gap-6 lg:gap-7"
          >
            <Link
              href="/"
              prefetch={true}
              className={`h-full inline-flex items-center border-b-2 px-1 text-[13px] font-semibold tracking-[0.25px] whitespace-nowrap transition-colors duration-100 ${
                isCompsActive
                  ? 'border-[var(--accent-solid)] text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t('nav_comps')}
            </Link>

            <Link
              href="/tier-list"
              prefetch={true}
              className={`h-full inline-flex items-center border-b-2 px-1 text-[13px] font-semibold tracking-[0.25px] whitespace-nowrap transition-colors duration-100 ${
                isTierListActive
                  ? 'border-[var(--accent-solid)] text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t('nav_tier_list')}
            </Link>

            <div ref={toolsRef} className="relative h-full flex items-center">
              <button
                type="button"
                aria-expanded={toolsOpen}
                aria-haspopup="menu"
                onClick={() => setToolsOpen((prev) => !prev)}
                className={`h-full inline-flex items-center gap-1 border-b-2 px-1 text-[13px] font-semibold tracking-[0.25px] whitespace-nowrap transition-colors duration-100 ${
                  isToolsActive || toolsOpen
                    ? 'border-[var(--accent-solid)] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{t('nav_tools')}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-100 ${
                    toolsOpen ? 'rotate-180' : ''
                  }`}
                  strokeWidth={2}
                />
              </button>

              {toolsOpen && (
                <div
                  role="menu"
                  aria-label={t('nav_tools')}
                  className="absolute top-full left-0 mt-px w-56 bg-[var(--dropdown-bg)] border border-[var(--border-strong)] rounded-[2px] z-50 py-1 flex flex-col"
                >
                  {TOOL_LINKS.map((tool, idx) => {
                    const active = Boolean(pathname?.startsWith(tool.href));
                    const isAiMeta = tool.href === '/ai-meta';
                    return (
                      <Link
                        key={tool.href}
                        href={tool.href}
                        prefetch={true}
                        role="menuitem"
                        onClick={() => setToolsOpen(false)}
                        className={`px-3.5 py-2 text-[13px] font-medium flex items-center justify-between transition-colors duration-100 ${
                          isAiMeta && idx > 0
                            ? 'border-t border-[var(--divider-hairline)] mt-1 pt-2'
                            : ''
                        } ${
                          active
                            ? 'bg-[var(--accent-subtle)] text-[var(--text-primary)] font-semibold'
                            : 'text-[var(--text-primary)] hover:bg-[var(--bg-container)]'
                        }`}
                      >
                        <span>{t(tool.labelKey)}</span>
                        {tool.badgeText ? (
                          <span className="font-mono text-[10px] font-semibold text-[var(--accent-primary)]">
                            {tool.badgeText}
                          </span>
                        ) : (
                          <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                            {tool.indexCode}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            <Link
              href="/player"
              prefetch={true}
              className={`h-full inline-flex items-center border-b-2 px-1 text-[13px] font-semibold tracking-[0.25px] whitespace-nowrap transition-colors duration-100 ${
                isPlayerActive
                  ? 'border-[var(--accent-solid)] text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t('nav_player')}
            </Link>
          </nav>

          {/* Right Utility Cluster: Search ⌘K, Unified Tiện Ích Drawer, VI/Settings */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={triggerSearch}
              aria-label={t('search_trigger')}
              title={t('search_trigger')}
              className="inline-flex items-center justify-center gap-1.5 h-9 sm:h-8 w-9 sm:w-auto sm:px-2.5 bg-[var(--bg-surface)] hover:bg-[var(--bg-container)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] rounded-[2px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-100"
            >
              <Search className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              <span className="font-mono text-[11px] font-semibold hidden sm:inline tabular-nums">
                {shortcutLabel}
              </span>
            </button>

            {handleUtilityTrigger && (
              <button
                type="button"
                onClick={handleUtilityTrigger}
                aria-expanded={isUtilityDrawerOpen}
                aria-label={language === 'en' ? 'Quick Utilities' : 'Tiện Ích'}
                className={`inline-flex items-center gap-1.5 h-9 sm:h-8 px-2.5 sm:px-3 border rounded-[2px] text-[13px] font-semibold transition-colors duration-100 whitespace-nowrap ${
                  isUtilityDrawerOpen
                    ? 'bg-[var(--accent-subtle)] border-[var(--accent-solid)] text-[var(--text-primary)]'
                    : 'bg-[var(--bg-container)] border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--accent-solid)]'
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" strokeWidth={1.75} />
                <span className="hidden sm:inline">
                  {language === 'en' ? 'Utilities' : 'Tiện Ích'}
                </span>
                <span className="inline-flex items-center justify-center px-1 min-w-[16px] h-4 bg-[var(--accent-solid)] text-white font-mono text-[10px] font-semibold tabular-nums rounded-none">
                  {pinnedCount}
                </span>
              </button>
            )}

            <NavbarSettingsPopover />
          </div>
        </div>

        {/* Mobile Horizontal Navigation Strip */}
        <div className="md:hidden relative border-t border-[var(--divider-hairline)] bg-[var(--header-bg)]">
          <nav
            aria-label="Mobile Navigation"
            className="flex items-center gap-1 px-3 py-1 pr-8 overflow-x-auto scrollbar-none"
          >
            {MOBILE_NAV_TABS.map((tab) => {
              const isActive =
                tab.href === '/'
                  ? pathname === '/'
                  : Boolean(pathname?.startsWith(tab.href));

              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  prefetch={true}
                  className={`relative shrink-0 min-h-[38px] inline-flex items-center justify-center px-2.5 py-1 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors duration-100 ${
                    isActive
                      ? 'border-[var(--accent-solid)] text-[var(--text-primary)]'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span>{t(tab.labelKey)}</span>
                </Link>
              );
            })}
          </nav>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-[var(--header-bg)] to-transparent"
          />
        </div>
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
