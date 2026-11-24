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
import { ChevronDown, Pin, Search, SlidersHorizontal } from 'lucide-react';
import { MetaComp, StaticEntity } from '@/types/tft';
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
  activeDrawer?: 'left' | 'right' | null;
  onToggleLeftWing?: () => void;
  onToggleRightWing?: () => void;
  isLeftWingInlineOpen?: boolean;
  isRightWingInlineOpen?: boolean;
  isFullWidthRoute?: boolean;
}

type NavKey = 'comps' | 'tier-list' | 'tools' | 'set19' | 'player';

interface DropdownLinkDef {
  href: string;
  labelKey: TranslationKey;
  badgeKey?: TranslationKey;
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
      { href: '/collab', labelKey: 'nav_dd_tool_collab', badgeKey: 'nav_badge_set19' },
      { href: '/ai-meta', labelKey: 'nav_ai_meta' },
      { href: '/database#roll-calculator', labelKey: 'nav_dd_tool_roll' },
    ],
  },
  {
    key: 'set19',
    labelKey: 'nav_set19',
    href: '/database',
    items: [
      { href: '/database?tab=odds', labelKey: 'nav_dd_set_odds' },
      { href: '/database?tab=rewards', labelKey: 'db_tab_rewards' },
      { href: '/database?tab=matrix', labelKey: 'nav_dd_set_matrix' },
      { href: '/database?tab=unlocks', labelKey: 'nav_dd_set_unlocks' },
      { href: '/database?tab=traits', labelKey: 'nav_dd_set_traits' },
      { href: '/database?tab=specials', labelKey: 'db_tab_specials' },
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
  { href: '/collab', labelKey: 'nav_collab' },
  { href: '/ai-meta', labelKey: 'nav_ai_meta' },
  { href: '/database', labelKey: 'nav_set19' },
  { href: '/player', labelKey: 'nav_player' },
];

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function resolveActiveKey(pathname: string | null): NavKey | null {
  if (!pathname) return null;
  if (pathname === '/') return 'comps';
  if (pathname.startsWith('/tier-list')) return 'tier-list';
  if (
    pathname.startsWith('/items') ||
    pathname.startsWith('/builder') ||
    pathname.startsWith('/collab') ||
    pathname.startsWith('/ai-meta')
  ) {
    return 'tools';
  }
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
  activeDrawer = null,
  onToggleLeftWing,
  onToggleRightWing,
  isLeftWingInlineOpen = true,
  isRightWingInlineOpen = true,
  isFullWidthRoute = false,
}) => {
  const pathname = usePathname();
  const { t, language, fontScale, fontFamily, isMounted: prefsMounted } = usePreferences();
  const { pinnedComps, isMounted: pinnedMounted } = usePinnedComps();

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [shortcutLabel, setShortcutLabel] = useState<'Ctrl+K' | '⌘K'>('Ctrl+K');
  const [isUltraWide, setIsUltraWide] = useState(false);

  const [hoveredKey, setHoveredKey] = useState<NavKey | null>(null);
  const [openMenuKey, setOpenMenuKey] = useState<NavKey | null>(null);
  const [pinnedMenuKey, setPinnedMenuKey] = useState<NavKey | null>(null);

  const railRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Partial<Record<NavKey, HTMLDivElement | null>>>({});
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [indicatorMetrics, setIndicatorMetrics] = useState<{
    left: number;
    width: number;
    visible: boolean;
  }>({ left: 0, width: 0, visible: false });
  const [canAnimateIndicator, setCanAnimateIndicator] = useState(false);

  const activeKey = resolveActiveKey(pathname);
  const pinnedCount = pinnedMounted ? pinnedComps.length : 0;
  const isHydrated = prefsMounted && pinnedMounted;

  const isLeftTriggerActive =
    isHydrated &&
    (isUltraWide && !isFullWidthRoute
      ? isLeftWingInlineOpen
      : activeDrawer === 'left');

  const isRightTriggerActive =
    isHydrated &&
    (isUltraWide && !isFullWidthRoute
      ? isRightWingInlineOpen
      : activeDrawer === 'right');

  const pinnedShortLabel = language === 'en' ? 'Pinned' : 'Ghim';
  const pinnedTriggerLabel = t('wing_left_title');
  const toolsWingTriggerLabel = t('wing_right_trigger');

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

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(min-width: 1680px)');
    const update = () => setIsUltraWide(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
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

  const measureIndicator = useCallback(() => {
    if (!activeKey) {
      setIndicatorMetrics((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }
    const tabEl = tabRefs.current[activeKey];
    if (!tabEl) return;

    const nextLeft = tabEl.offsetLeft + 6;
    const nextWidth = Math.max(0, tabEl.offsetWidth - 12);

    setIndicatorMetrics((prev) => {
      if (prev.left === nextLeft && prev.width === nextWidth && prev.visible) {
        return prev;
      }
      return {
        left: nextLeft,
        width: nextWidth,
        visible: nextWidth > 0,
      };
    });
  }, [activeKey]);

  // Re-measure on route, language, font scale, or font family changes
  useIsomorphicLayoutEffect(() => {
    measureIndicator();
  }, [measureIndicator, language, fontScale, fontFamily]);

  // Enable smooth glide transitions only after initial measurement lands
  useEffect(() => {
    if (!indicatorMetrics.visible || canAnimateIndicator) return;
    const rafId = requestAnimationFrame(() => {
      setCanAnimateIndicator(true);
    });
    return () => cancelAnimationFrame(rafId);
  }, [indicatorMetrics.visible, canAnimateIndicator]);

  // Observe rail & tab size changes + font readiness
  useEffect(() => {
    let cancelled = false;

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (!cancelled) measureIndicator();
          })
        : null;

    if (observer) {
      if (railRef.current) observer.observe(railRef.current);
      DESKTOP_NAV_ITEMS.forEach((item) => {
        const el = tabRefs.current[item.key];
        if (el) observer.observe(el);
      });
    }

    const handleResize = () => measureIndicator();
    window.addEventListener('resize', handleResize);

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) measureIndicator();
      });
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, [measureIndicator]);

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
        <div className="max-w-[1684px] w-full mx-auto h-14 px-3 sm:px-5 flex items-center justify-between gap-2 xl:gap-3">
          {/* Left: Pengu Brand Lockup, 1px Hairline Divider & Dynamic Set/Patch Pill */}
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/"
              prefetch={true}
              className="inline-flex items-center shrink-0 select-none group rounded-[8px] py-0.5 pr-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]/60"
            >
              <BrandLogo size="md" />
            </Link>

            <span
              aria-hidden="true"
              className="hidden xl:block h-4 w-px bg-[var(--border-subtle)] shrink-0"
            />

            <span className="hidden xl:inline-flex items-center px-2 py-0.5 rounded-full bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
              {t('nav_set_patch', { set: setNumber, patch: cleanPatch })}
            </span>
          </div>

          {/* Center: Restrained Warm Gold Bottom-Indicator Rail & Opaque Dropdowns */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center justify-center min-w-0 flex-1"
          >
            <div
              ref={railRef}
              onMouseEnter={clearCloseTimer}
              onMouseLeave={handleRailMouseLeave}
              className="relative h-14 inline-flex items-center gap-0.5 xl:gap-1"
            >
              {/* Gliding 2px Warm Gold Bottom Hairline Indicator */}
              <span
                aria-hidden="true"
                className={`nav-tab-indicator pointer-events-none absolute bottom-0 left-0 z-20 rounded-t-full motion-reduce:transition-none ${
                  canAnimateIndicator
                    ? 'transition-[transform,width,opacity] duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
                    : 'transition-none'
                }`}
                style={{
                  transform: `translate3d(${indicatorMetrics.left}px, 0, 0)`,
                  width: `${indicatorMetrics.width}px`,
                  opacity: indicatorMetrics.visible ? 1 : 0,
                }}
              />

              {DESKTOP_NAV_ITEMS.map((item) => {
                const hasDropdown = Boolean(item.items && item.items.length > 0);
                const isOpen = openMenuKey === item.key;
                const isActive = activeKey === item.key;
                const isHoveredOrOpen = hoveredKey === item.key || isOpen;

                const triggerClassName = `relative z-10 h-9 min-w-0 xl:min-w-[92px] inline-flex items-center justify-center gap-1 px-2 xl:px-3 rounded-[8px] text-[12.5px] xl:text-[13px] whitespace-nowrap transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]/60 ${
                  isActive
                    ? isHoveredOrOpen
                      ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] font-bold'
                      : 'text-[var(--accent-primary)] hover:bg-[var(--accent-subtle)] font-bold'
                    : isHoveredOrOpen
                      ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--accent-subtle)] hover:text-[var(--accent-primary)] font-semibold'
                }`;

                return (
                  <div
                    key={item.key}
                    ref={(el) => {
                      tabRefs.current[item.key] = el;
                    }}
                    onMouseEnter={() => handleItemMouseEnter(item)}
                    className="relative h-14 flex items-center"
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
                        <span className="truncate">{t(item.labelKey)}</span>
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
                        <span className="truncate">{t(item.labelKey)}</span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                          strokeWidth={2}
                        />
                      </button>
                    )}

                    {/* Opaque Crisp Dropdown Menu (ZERO bleed-through) */}
                    {hasDropdown && item.items && (
                      <div
                        className={`absolute left-1/2 -translate-x-1/2 top-full pt-1.5 z-50 ${
                          isOpen ? 'pointer-events-auto' : 'pointer-events-none'
                        }`}
                        aria-hidden={!isOpen}
                      >
                        <div
                          role="menu"
                          aria-label={t(item.labelKey)}
                          className={`min-w-[232px] rounded-[10px] p-1 overflow-hidden bg-[var(--dropdown-bg)] border border-[var(--border-strong)] shadow-[0_12px_28px_rgba(24,24,27,0.14)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.55)] transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none ${
                            isOpen
                              ? 'opacity-100 translate-y-0'
                              : 'opacity-0 -translate-y-1.5'
                          }`}
                        >
                          {item.items.map((subItem) => {
                            const subBasePath = subItem.href.split('?')[0].split('#')[0];
                            const isDirectSubMatch =
                              (subBasePath === '/items' ||
                                subBasePath === '/builder' ||
                                subBasePath === '/collab' ||
                                subBasePath === '/ai-meta') &&
                              pathname?.startsWith(subBasePath);

                            return (
                              <Link
                                key={subItem.href}
                                href={subItem.href}
                                prefetch={true}
                                role="menuitem"
                                tabIndex={isOpen ? 0 : -1}
                                onClick={closeAllMenus}
                                className={`flex items-center justify-between gap-2.5 w-full px-3.5 py-2.5 rounded-[7px] text-[13.5px] font-semibold tracking-tight whitespace-nowrap transition-colors focus:outline-none focus-visible:outline-none ${
                                  isDirectSubMatch
                                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
                                    : 'text-[var(--text-primary)] hover:bg-[var(--accent-subtle)] hover:text-[var(--accent-primary)] focus-visible:bg-[var(--accent-subtle)] focus-visible:text-[var(--accent-primary)]'
                                }`}
                              >
                                <span>{t(subItem.labelKey)}</span>
                                {subItem.badgeKey && (
                                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-[5px] text-[10px] font-bold tracking-wide bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]">
                                    {t(subItem.badgeKey)}
                                  </span>
                                )}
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

          {/* Right Utility Cluster: Search + Docked Wing Triggers (Ghim & Mở Khóa (N), Đồ & Roll) + Settings Gear */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={triggerSearch}
              className="h-10 w-10 sm:w-auto sm:h-8 px-0 sm:px-2 xl:px-2.5 rounded-[8px] bg-[var(--bg-slot)] hover:bg-[var(--accent-subtle)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] flex items-center justify-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]/60"
              aria-label={t('search_trigger')}
              title={t('search_trigger')}
            >
              <Search
                className="w-3.5 h-3.5 shrink-0"
                strokeWidth={1.75}
              />
              <span className="hidden xl:inline text-left whitespace-nowrap">
                {t('search_trigger')}
              </span>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded-[5px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[10px] font-mono font-semibold text-[var(--text-muted)] tabular-nums">
                {shortcutLabel}
              </kbd>
            </button>

            {onToggleLeftWing && (
              <button
                type="button"
                onClick={onToggleLeftWing}
                aria-expanded={isLeftTriggerActive}
                aria-label={`${pinnedTriggerLabel} (${pinnedCount})`}
                title={`${pinnedTriggerLabel} (${pinnedCount})`}
                className={`h-10 sm:h-8 px-2.5 sm:px-2.5 rounded-[8px] border flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]/60 ${
                  isLeftTriggerActive
                    ? 'bg-[var(--accent-subtle)] border-[var(--accent-border)] text-[var(--accent-primary)]'
                    : 'bg-[var(--bg-slot)] hover:bg-[var(--accent-subtle)] border-[var(--border-subtle)] hover:border-[var(--accent-border)] text-[var(--text-secondary)] hover:text-[var(--accent-primary)]'
                }`}
              >
                <Pin
                  className="w-3.5 h-3.5 shrink-0 text-[var(--accent-primary)]"
                  strokeWidth={1.75}
                />
                <span className="hidden sm:inline md:hidden whitespace-nowrap">
                  {pinnedShortLabel}
                </span>
                <span className="hidden md:inline whitespace-nowrap">
                  {pinnedTriggerLabel}
                </span>
                <span className="tabular-nums whitespace-nowrap">
                  ({pinnedCount})
                </span>
              </button>
            )}

            {onToggleRightWing && (
              <button
                type="button"
                onClick={onToggleRightWing}
                aria-expanded={isRightTriggerActive}
                aria-label={t('wing_right_trigger')}
                title={t('wing_right_trigger')}
                className={`h-10 sm:h-8 px-2.5 sm:min-w-[104px] rounded-[8px] border flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]/60 ${
                  isRightTriggerActive
                    ? 'bg-[var(--accent-subtle)] border-[var(--accent-border)] text-[var(--accent-primary)]'
                    : 'bg-[var(--bg-slot)] hover:bg-[var(--accent-subtle)] border-[var(--border-subtle)] hover:border-[var(--accent-border)] text-[var(--text-secondary)] hover:text-[var(--accent-primary)]'
                }`}
              >
                <SlidersHorizontal
                  className="w-3.5 h-3.5 shrink-0 text-[var(--accent-primary)]"
                  strokeWidth={1.75}
                />
                <span className="sm:hidden whitespace-nowrap">
                  {language === 'en' ? 'Tools' : 'Đồ'}
                </span>
                <span className="hidden sm:inline whitespace-nowrap">
                  {toolsWingTriggerLabel}
                </span>
              </button>
            )}

            <NavbarSettingsPopover />
          </div>
        </div>

        {/* Mobile Horizontal Navigation Strip (with subtle right-edge scroll cue) */}
        <div className="lg:hidden relative border-t border-[var(--divider-hairline)]">
          <nav
            aria-label="Mobile Navigation"
            className="flex items-center gap-1 px-3 py-1.5 pr-8 overflow-x-auto scrollbar-none"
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
                  className={`relative shrink-0 min-w-[60px] min-h-[36px] inline-flex items-center justify-center px-2.5 py-1.5 rounded-[8px] text-xs whitespace-nowrap text-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]/60 ${
                    isActive
                      ? 'text-[var(--accent-primary)] font-bold bg-[var(--accent-subtle)]'
                      : 'font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:bg-[var(--accent-subtle)]'
                  }`}
                >
                  <span>{t(tab.labelKey)}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="nav-tab-indicator pointer-events-none absolute bottom-0 left-2 right-2 rounded-t-full"
                    />
                  )}
                </Link>
              );
            })}
          </nav>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-[var(--bg-page)] to-transparent"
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
