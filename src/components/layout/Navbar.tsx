'use client';

import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useCallback,
  useRef,
} from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, Search } from 'lucide-react';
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

type NavKey = 'comps' | 'tier-list' | 'tools' | 'set19' | 'player';

interface DropdownLinkDef {
  href: string;
  labelKey: TranslationKey;
}

interface DesktopNavItem {
  key: NavKey;
  labelKey: TranslationKey;
  href?: string;
  items?: DropdownLinkDef[];
}

interface MobileNavTab {
  href: string;
  labelKey: TranslationKey;
}

const DESKTOP_NAV_ITEMS: DesktopNavItem[] = [
  {
    key: 'comps',
    labelKey: 'nav_comps',
    href: '/',
  },
  {
    key: 'tier-list',
    labelKey: 'nav_tier_list',
    href: '/tier-list',
    items: [
      { href: '/tier-list?tab=comps', labelKey: 'nav_dd_tier_comps' },
      { href: '/tier-list?tab=units', labelKey: 'nav_dd_tier_units' },
      { href: '/tier-list?tab=items', labelKey: 'nav_dd_tier_items' },
      { href: '/tier-list?tab=traits', labelKey: 'nav_dd_tier_traits' },
      { href: '/tier-list?tab=augments', labelKey: 'nav_dd_tier_augments' },
    ],
  },
  {
    key: 'tools',
    labelKey: 'nav_tools',
    items: [
      { href: '/items', labelKey: 'nav_dd_tool_items' },
      { href: '/builder', labelKey: 'nav_dd_tool_builder' },
      { href: '/database#roll-calculator', labelKey: 'nav_dd_tool_roll' },
    ],
  },
  {
    key: 'set19',
    labelKey: 'nav_set19',
    href: '/database',
    items: [
      { href: '/database?tab=odds', labelKey: 'nav_dd_set_odds' },
      { href: '/database?tab=matrix', labelKey: 'nav_dd_set_matrix' },
      { href: '/database?tab=unlocks', labelKey: 'nav_dd_set_unlocks' },
      { href: '/database?tab=traits', labelKey: 'nav_dd_set_traits' },
    ],
  },
  {
    key: 'player',
    labelKey: 'nav_player',
    href: '/player',
  },
];

const MOBILE_NAV_TABS: MobileNavTab[] = [
  { href: '/', labelKey: 'nav_comps' },
  { href: '/tier-list', labelKey: 'nav_tier_list' },
  { href: '/items', labelKey: 'nav_items' },
  { href: '/builder', labelKey: 'nav_builder' },
  { href: '/database', labelKey: 'nav_set19' },
  { href: '/player', labelKey: 'nav_player' },
];

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function resolveActiveKey(pathname: string | null): NavKey | null {
  if (!pathname) return null;
  if (pathname === '/') return 'comps';
  if (pathname.startsWith('/tier-list')) return 'tier-list';
  if (pathname.startsWith('/items') || pathname.startsWith('/builder')) return 'tools';
  if (pathname.startsWith('/database')) return 'set19';
  if (pathname.startsWith('/player')) return 'player';
  return null;
}

export const Navbar: React.FC<NavbarProps> = ({
  patchLabel = process.env.NEXT_PUBLIC_ACTIVE_SET_ID?.includes('19')
    ? process.env.CURRENT_PATCH || '19.1 PBE'
    : '18.1',
  staticEntities,
  metaComps,
  onOpenSearch,
}) => {
  const pathname = usePathname();
  const { t, language, fontScale, fontFamily } = usePreferences();

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [shortcutLabel, setShortcutLabel] = useState<'Ctrl+K' | '⌘K'>('Ctrl+K');

  const [hoveredKey, setHoveredKey] = useState<NavKey | null>(null);
  const [openMenuKey, setOpenMenuKey] = useState<NavKey | null>(null);
  const [pinnedMenuKey, setPinnedMenuKey] = useState<NavKey | null>(null);

  const railRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Partial<Record<NavKey, HTMLDivElement | null>>>({});
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [pillMetrics, setPillMetrics] = useState<{
    left: number;
    width: number;
    visible: boolean;
  }>({ left: 0, width: 0, visible: false });
  const [canAnimatePill, setCanAnimatePill] = useState(false);

  const activeKey = resolveActiveKey(pathname);
  const targetKey: NavKey | null = hoveredKey ?? openMenuKey ?? activeKey;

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

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const closeAllMenus = useCallback(() => {
    clearCloseTimer();
    setHoveredKey(null);
    setOpenMenuKey(null);
    setPinnedMenuKey(null);
  }, [clearCloseTimer]);

  // Cleanup hover-intent timer on unmount
  useEffect(() => {
    return () => clearCloseTimer();
  }, [clearCloseTimer]);

  // Dismiss dropdowns on route navigation
  useEffect(() => {
    closeAllMenus();
  }, [pathname, closeAllMenus]);

  // Dismiss dropdowns on Escape or outside pointer click
  useEffect(() => {
    if (!openMenuKey && !pinnedMenuKey) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeAllMenus();
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      const targetNode = e.target as Node | null;
      if (railRef.current && targetNode && !railRef.current.contains(targetNode)) {
        closeAllMenus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [openMenuKey, pinnedMenuKey, closeAllMenus]);

  const measurePill = useCallback(() => {
    if (!targetKey) {
      setPillMetrics((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }
    const tabEl = tabRefs.current[targetKey];
    if (!tabEl) return;

    const nextLeft = tabEl.offsetLeft;
    const nextWidth = tabEl.offsetWidth;

    setPillMetrics((prev) => {
      if (prev.left === nextLeft && prev.width === nextWidth && prev.visible) {
        return prev;
      }
      return {
        left: nextLeft,
        width: nextWidth,
        visible: nextWidth > 0,
      };
    });
  }, [targetKey]);

  // Re-measure on route, hover/menu target, language, font scale, or font family changes
  useIsomorphicLayoutEffect(() => {
    measurePill();
  }, [measurePill, language, fontScale, fontFamily]);

  // Enable smooth glide transitions only after initial measurement lands
  useEffect(() => {
    if (!pillMetrics.visible || canAnimatePill) return;
    const rafId = requestAnimationFrame(() => {
      setCanAnimatePill(true);
    });
    return () => cancelAnimationFrame(rafId);
  }, [pillMetrics.visible, canAnimatePill]);

  // Observe rail & tab size changes + font readiness
  useEffect(() => {
    let cancelled = false;

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (!cancelled) measurePill();
          })
        : null;

    if (observer) {
      if (railRef.current) observer.observe(railRef.current);
      DESKTOP_NAV_ITEMS.forEach((item) => {
        const el = tabRefs.current[item.key];
        if (el) observer.observe(el);
      });
    }

    const handleResize = () => measurePill();
    window.addEventListener('resize', handleResize);

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) measurePill();
      });
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, [measurePill]);

  const handleItemMouseEnter = useCallback(
    (item: DesktopNavItem) => {
      clearCloseTimer();
      setHoveredKey(item.key);
      if (item.items && item.items.length > 0) {
        setPinnedMenuKey((prev) => (prev === item.key ? prev : null));
        setOpenMenuKey(item.key);
      } else {
        setOpenMenuKey(null);
        setPinnedMenuKey(null);
      }
    },
    [clearCloseTimer]
  );

  const handleRailMouseLeave = useCallback(() => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setHoveredKey(null);
      setOpenMenuKey(pinnedMenuKey ?? null);
      closeTimerRef.current = null;
    }, 120);
  }, [clearCloseTimer, pinnedMenuKey]);

  const handleToolsToggle = useCallback(() => {
    clearCloseTimer();
    if (pinnedMenuKey === 'tools') {
      setPinnedMenuKey(null);
      setOpenMenuKey(null);
      setHoveredKey(null);
    } else {
      setPinnedMenuKey('tools');
      setOpenMenuKey('tools');
      setHoveredKey('tools');
    }
  }, [clearCloseTimer, pinnedMenuKey]);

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
        <div className="max-w-[1640px] w-full mx-auto h-14 px-3 sm:px-5 flex items-center justify-between gap-2 xl:gap-4">
          {/* Left: TFT.VN Wordmark & Dynamic Set/Patch Pill */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/"
              prefetch={true}
              className="flex items-center tracking-tight select-none group rounded-[8px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]/60"
            >
              <span className="text-base font-black text-[var(--text-primary)] transition-colors">
                TFT
              </span>
              <span className="text-base font-black text-[var(--accent-primary)] transition-colors">
                .VN
              </span>
            </Link>

            <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
              {t('nav_set_patch', { set: setNumber, patch: cleanPatch })}
            </span>
          </div>

          {/* Center: TFTAcademy-Style Pill Rail with Smooth Gliding Gold Highlight & Dropdowns */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center justify-center min-w-0 flex-1"
          >
            <div
              ref={railRef}
              onMouseEnter={clearCloseTimer}
              onMouseLeave={handleRailMouseLeave}
              style={{
                backgroundColor: 'color-mix(in srgb, var(--bg-slot) 82%, transparent)',
              }}
              className="relative inline-flex items-center gap-0.5 rounded-full bg-[var(--bg-slot)] border border-[var(--border-subtle)] p-1"
            >
              {/* Gliding Solid Gold Highlight Pill */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute top-1 bottom-1 left-0 z-0 rounded-full bg-[var(--accent-gold)] motion-reduce:transition-none ${
                  canAnimatePill
                    ? 'transition-[transform,width] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
                    : 'transition-none'
                }`}
                style={{
                  transform: `translate3d(${pillMetrics.left}px, 0, 0)`,
                  width: `${pillMetrics.width}px`,
                  opacity: pillMetrics.visible ? 1 : 0,
                  boxShadow: 'var(--accent-gold-glow)',
                }}
              />

              {DESKTOP_NAV_ITEMS.map((item) => {
                const hasDropdown = Boolean(item.items && item.items.length > 0);
                const isOpen = openMenuKey === item.key;
                const isHighlighted = targetKey === item.key;

                const triggerClassName = `relative z-10 inline-flex items-center justify-center gap-1.5 px-2.5 xl:px-3.5 py-1.5 rounded-full text-[13px] whitespace-nowrap transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]/60 ${
                  isHighlighted
                    ? 'text-[var(--accent-gold-text)] font-bold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-semibold'
                }`;

                return (
                  <div
                    key={item.key}
                    ref={(el) => {
                      tabRefs.current[item.key] = el;
                    }}
                    onMouseEnter={() => handleItemMouseEnter(item)}
                    className="relative flex items-center"
                  >
                    {item.href ? (
                      <Link
                        href={item.href}
                        prefetch={true}
                        onClick={closeAllMenus}
                        onKeyDown={(e) => {
                          if (hasDropdown && e.key === 'ArrowDown') {
                            e.preventDefault();
                            setPinnedMenuKey(item.key);
                            setOpenMenuKey(item.key);
                            setHoveredKey(item.key);
                          }
                        }}
                        aria-haspopup={hasDropdown ? 'menu' : undefined}
                        aria-expanded={hasDropdown ? isOpen : undefined}
                        className={triggerClassName}
                      >
                        <span>{t(item.labelKey)}</span>
                        {hasDropdown && (
                          <ChevronDown
                            className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                            strokeWidth={2}
                          />
                        )}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={handleToolsToggle}
                        onKeyDown={(e) => {
                          if (e.key === 'ArrowDown' && !isOpen) {
                            e.preventDefault();
                            setPinnedMenuKey(item.key);
                            setOpenMenuKey(item.key);
                            setHoveredKey(item.key);
                          }
                        }}
                        aria-haspopup="menu"
                        aria-expanded={isOpen}
                        className={triggerClassName}
                      >
                        <span>{t(item.labelKey)}</span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                          strokeWidth={2}
                        />
                      </button>
                    )}

                    {/* Opaque Crisp TFTAcademy-Style Dropdown Menu (ZERO bleed-through, edge-to-edge items) */}
                    {hasDropdown && item.items && (
                      <div
                        className={`absolute left-1/2 -translate-x-1/2 top-full pt-2 z-50 ${
                          isOpen ? 'pointer-events-auto' : 'pointer-events-none'
                        }`}
                        aria-hidden={!isOpen}
                      >
                        <div
                          role="menu"
                          aria-label={t(item.labelKey)}
                          className={`min-w-[210px] rounded-[10px] p-0 overflow-hidden bg-[#FAF9F6] dark:bg-[#0E1014] border border-zinc-900/[0.15] dark:border-white/[0.15] shadow-[0_12px_28px_rgba(24,24,27,0.14)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.55)] transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none ${
                            isOpen
                              ? 'opacity-100 translate-y-0'
                              : 'opacity-0 -translate-y-1.5'
                          }`}
                        >
                          {item.items.map((subItem) => {
                            const subBasePath = subItem.href.split('?')[0].split('#')[0];
                            const isDirectSubMatch =
                              (subBasePath === '/items' || subBasePath === '/builder') &&
                              pathname?.startsWith(subBasePath);

                            return (
                              <Link
                                key={subItem.href}
                                href={subItem.href}
                                prefetch={true}
                                role="menuitem"
                                tabIndex={isOpen ? 0 : -1}
                                onClick={closeAllMenus}
                                className={`block w-full px-5 py-3 text-[14px] font-semibold tracking-tight whitespace-nowrap transition-colors focus:outline-none focus-visible:outline-none ${
                                  isDirectSubMatch
                                    ? 'bg-amber-500/[0.10] dark:bg-white/[0.08] text-[#B45309] dark:text-[#F5C518]'
                                    : 'text-[#18181B] dark:text-[#F4F4F5] hover:bg-amber-500/[0.10] dark:hover:bg-white/[0.08] hover:text-[#B45309] dark:hover:text-[#F5C518] focus-visible:bg-amber-500/[0.10] dark:focus-visible:bg-white/[0.08] focus-visible:text-[#B45309] dark:focus-visible:text-[#F5C518]'
                                }`}
                              >
                                {t(subItem.labelKey)}
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </nav>

          {/* Right: Compact Ctrl+K / ⌘K Global Search Trigger (zero right-edge clipping) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={triggerSearch}
              style={{
                backgroundColor: 'color-mix(in srgb, var(--bg-slot) 82%, transparent)',
              }}
              className="h-8 px-2.5 xl:px-3 rounded-full bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] flex items-center gap-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]/60"
              aria-label={t('search_trigger')}
            >
              <Search
                className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]"
                strokeWidth={1.75}
              />
              <span className="hidden sm:inline text-left whitespace-nowrap">
                {t('search_trigger')}
              </span>
              <kbd className="px-1.5 py-0.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[10px] font-mono font-semibold text-[var(--text-muted)] tabular-nums">
                {shortcutLabel}
              </kbd>
            </button>
          </div>
        </div>

        {/* Mobile Horizontal Navigation Strip */}
        <nav
          aria-label="Mobile Navigation"
          className="lg:hidden flex items-center gap-1.5 px-3 py-2 border-t border-[var(--border-subtle)] overflow-x-auto"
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
                className={`min-w-[76px] px-3 py-1.5 rounded-full text-xs whitespace-nowrap text-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]/60 ${
                  isActive
                    ? 'bg-[var(--accent-gold)] text-[var(--accent-gold-text)] font-bold'
                    : 'font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60'
                }`}
                style={isActive ? { boxShadow: 'var(--accent-gold-glow)' } : undefined}
              >
                <span>{t(tab.labelKey)}</span>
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
