'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, ChevronDown, Gift, Layers, ListOrdered, Rows3, Search, Shuffle, Swords, UserRound, Wrench, type LucideIcon } from 'lucide-react';
import { IS_SET_19 } from '@/lib/config/set';
import { usePreferences } from '@/context/PreferencesContext';
import { usePinnedComps } from '@/contexts/PinnedCompsContext';
import { TranslationKey } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { NavbarSettingsPopover } from './FloatingSettingsOrb';
import { BrandLogo } from '@/components/ui/BrandLogo';

export interface NavbarProps {
  /** e.g. "19.1" */
  patchLabel: string;
  setNumber: string;
  onOpenSearch: () => void;
  isUtilityDrawerOpen: boolean;
  onToggleUtilityDrawer: () => void;
}

interface NavGroup {
  labelKey: TranslationKey;
  icon: LucideIcon;
  links: Array<{ href: string; labelKey: TranslationKey; mobileOnly?: boolean }>;
  desktopOnly?: boolean;
  /** Extra route prefixes that belong to the group without a link of their own. */
  prefixes?: string[];
  /** Desktop shows the links as a dropdown instead of linking to the first one. */
  menu?: boolean;
}

/** Five mobile groups, with direct desktop links to Rewards, Collab, and Champion Builds. */
const NAV_GROUPS: NavGroup[] = [
  {
    labelKey: 'nav_comps',
    icon: Rows3,
    links: [
      { href: '/', labelKey: 'nav_meta_comps' },
      { href: '/ai-meta', labelKey: 'nav_ai_meta' },
    ],
  },
  { labelKey: 'nav_tier_list', icon: ListOrdered, links: [{ href: '/tier-list', labelKey: 'nav_tier_list' }] },
  ...(IS_SET_19 ? [{
    labelKey: 'nav_rewards', icon: Gift, desktopOnly: true,
    links: [{ href: '/rewards', labelKey: 'nav_rewards' }],
  } satisfies NavGroup] : []),
  {
    labelKey: 'nav_collab', icon: Shuffle, desktopOnly: true,
    links: [{ href: '/collab', labelKey: 'nav_collab' }],
  },
  {
    labelKey: 'nav_tools',
    icon: Wrench,
    menu: true,
    links: [
      { href: '/builder', labelKey: 'nav_builder' },
      ...(IS_SET_19 ? [{ href: '/flex-toc-he', labelKey: 'nav_flex_traits' as const }] : []),
      { href: '/collab', labelKey: 'nav_collab', mobileOnly: true },
      ...(IS_SET_19 ? [{ href: '/rewards', labelKey: 'nav_rewards' as const, mobileOnly: true }] : []),
      { href: '/items', labelKey: 'nav_items' },
      { href: '/builds', labelKey: 'nav_champion_builds', mobileOnly: true },
    ],
  },
  { labelKey: 'nav_database', icon: BookOpen, links: [{ href: '/database', labelKey: 'nav_database' }], prefixes: ['/units'] },
  { labelKey: 'nav_champion_builds', icon: Swords, desktopOnly: true, links: [{ href: '/builds', labelKey: 'nav_champion_builds' }] },
  { labelKey: 'nav_player', icon: UserRound, links: [{ href: '/player', labelKey: 'nav_player' }] },
];

// Vercel can render the home page as /index during revalidation.
const isActivePath = (pathname: string | null, href: string) =>
  href === '/'
    ? pathname === '/' || pathname === '/index'
    : pathname === href || Boolean(pathname?.startsWith(`${href}/`));

const isGroupActive = (pathname: string | null, group: NavGroup, desktop = false) =>
  group.links.some((link) => (!desktop || !link.mobileOnly) && isActivePath(pathname, link.href)) ||
  group.prefixes?.some((href) => isActivePath(pathname, href)) === true;

/** In-page sibling links for the current group (Giáo án / AI Meta, the four tools). Scrolls away with the page. */
export const SectionNav: React.FC = () => {
  const pathname = usePathname();
  const { t } = usePreferences();
  const navRef = useRef<HTMLElement | null>(null);
  const group = NAV_GROUPS.find((g) => !g.desktopOnly && isGroupActive(pathname, g));

  // On narrow screens the current link can sit past the right edge; scroll the bar (never the page) to it.
  useEffect(() => {
    const nav = navRef.current;
    const current = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && current && current.offsetLeft + current.offsetWidth > nav.clientWidth) {
      nav.scrollLeft = current.offsetLeft - 16;
    }
  }, [pathname]);

  if (!group || group.links.length < 2) return null;

  return (
    <div className={cn("border-b border-[var(--border-subtle)] bg-[var(--header-bg)]", !isGroupActive(pathname, group, true) && "lg:hidden")}>
      <nav
        ref={navRef}
        aria-label={t(group.labelKey)}
        className="relative mx-auto flex h-10 w-full max-w-[1440px] items-stretch gap-5 overflow-x-auto px-4 scrollbar-none sm:gap-6 lg:px-6"
      >
        {group.links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            prefetch={true}
            aria-current={isActivePath(pathname, link.href) ? 'page' : undefined}
            className={cn("-mb-px inline-flex shrink-0 items-center whitespace-nowrap border-b-2 border-transparent px-0.5 text-body-sm font-semibold text-[var(--text-secondary)] transition-colors duration-[120ms] hover:text-[var(--text-primary)] aria-[current=page]:border-[var(--season-accent)] aria-[current=page]:text-[var(--text-primary)]", link.mobileOnly && "lg:hidden")}
          >
            {t(link.labelKey)}
          </Link>
        ))}
      </nav>
    </div>
  );
};

export const Navbar: React.FC<NavbarProps> = ({
  patchLabel,
  setNumber,
  onOpenSearch,
  isUtilityDrawerOpen,
  onToggleUtilityDrawer,
}) => {
  const pathname = usePathname();
  const { t, language } = usePreferences();
  const { pinnedComps, isMounted: pinnedMounted } = usePinnedComps();

  const [shortcutLabel, setShortcutLabel] = useState<'Ctrl K' | '⌘K'>('⌘K');
  const [openMenu, setOpenMenu] = useState<TranslationKey | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const pinnedCount = pinnedMounted ? pinnedComps.length : 0;
  const utilitiesLabel = language === 'en' ? 'Quick utilities' : 'Tiện ích nhanh';

  useEffect(() => {
    if (typeof navigator !== 'undefined' && !/mac|iphone|ipad/i.test(navigator.platform)) {
      setShortcutLabel('Ctrl K');
    }
  }, []);

  useEffect(() => {
    setOpenMenu(null);
  }, [pathname]);

  useEffect(() => {
    if (!openMenu) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenu]);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenSearch();
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [onOpenSearch]);

  const groupItemClass = (active: boolean) =>
    cn(
      'inline-flex h-full items-center gap-1 whitespace-nowrap rounded-none border-b-2 px-0.5 text-body-sm font-semibold transition-colors duration-[120ms]',
      active
        ? 'border-[var(--season-accent)] text-[var(--text-primary)]'
        : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
    );

  const iconButtonClass =
    'relative inline-flex h-10 w-10 lg:h-8 lg:w-8 shrink-0 items-center justify-center rounded-md border border-[var(--border-subtle)] text-[var(--text-secondary)] transition-colors duration-[120ms] hover:border-[var(--border-strong)] hover:bg-[var(--bg-container)] hover:text-[var(--text-primary)]';

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[var(--header-bg)] border-b border-[var(--border-subtle)] safe-area-header">
        <div className="max-w-[1440px] w-full mx-auto px-4 xl:px-6 h-12 lg:h-14 flex items-center gap-2 xl:gap-4">
          <div className="flex items-center gap-2 shrink-0">
            <Link href="/" prefetch={true} className="flex items-center rounded-sm py-0.5">
              <BrandLogo size="md" />
            </Link>
            <span
              title={t('nav_set_patch', { set: setNumber, patch: patchLabel })}
              className="hidden sm:inline-flex h-5 items-center rounded-sm border border-[var(--border-strong)] px-1.5 text-caption font-semibold tabular-nums text-[var(--text-secondary)]"
            >
              {patchLabel}
            </span>
          </div>

          <nav
            aria-label={language === 'en' ? 'Primary navigation' : 'Điều hướng chính'}
            className="hidden lg:flex items-stretch self-stretch gap-2 xl:gap-4 xl:ml-2"
          >
            {NAV_GROUPS.map((group) => {
              const active = isGroupActive(pathname, group, true);
              if (!group.menu) {
                const href = group.links[0].href;
                return (
                  <Link
                    key={group.labelKey}
                    href={href}
                    prefetch={href === '/builds' ? false : true}
                    aria-label={group.labelKey === 'nav_champion_builds' ? t(group.labelKey) : undefined}
                    aria-current={isActivePath(pathname, href) ? 'page' : undefined}
                    className={groupItemClass(active)}
                  >
                    {group.desktopOnly && <group.icon className="size-3.5" aria-hidden="true" />}
                    {group.labelKey === 'nav_collab' ? (
                      <>
                        <span className="xl:hidden">Collab</span>
                        <span className="hidden xl:inline">{t(group.labelKey)}</span>
                      </>
                    ) : group.labelKey === 'nav_champion_builds' ? (
                      <>
                        <span className="xl:hidden">{language === 'en' ? 'Builds' : 'Đồ tướng'}</span>
                        <span className="hidden xl:inline">{t(group.labelKey)}</span>
                      </>
                    ) : t(group.labelKey)}
                  </Link>
                );
              }

              const open = openMenu === group.labelKey;
              return (
                <div key={group.labelKey} ref={open ? menuRef : undefined} className="relative flex">
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-haspopup="menu"
                    onClick={() => setOpenMenu(open ? null : group.labelKey)}
                    className={groupItemClass(active || open)}
                  >
                    {t(group.labelKey)}
                    <ChevronDown
                      className={cn('w-3.5 h-3.5 transition-transform duration-[120ms]', open && 'rotate-180')}
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </button>

                  {open && (
                    <div
                      role="menu"
                      aria-label={t(group.labelKey)}
                      className="absolute top-full left-0 z-50 mt-px flex w-52 flex-col rounded-lg border border-[var(--border-strong)] bg-[var(--dropdown-bg)] p-1 shadow-[var(--shadow-popover)]"
                    >
                      {group.links.filter((link) => !link.mobileOnly).map((link) => {
                        const current = isActivePath(pathname, link.href);
                        return (
                          <Link
                            key={link.href}
                            href={link.href}
                            prefetch={true}
                            role="menuitem"
                            onClick={() => setOpenMenu(null)}
                            aria-current={current ? 'page' : undefined}
                            className={cn(
                              'rounded-md px-2.5 py-2 text-body-sm transition-colors duration-[120ms]',
                              current
                                ? 'bg-[var(--bg-container)] font-semibold text-[var(--text-primary)]'
                                : 'font-medium text-[var(--text-primary)] hover:bg-[var(--bg-container)]'
                            )}
                          >
                            {t(link.labelKey)}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0 ml-auto">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label={t('search_trigger')}
              className={cn(
                iconButtonClass,
                'lg:w-40 lg:justify-between lg:gap-2 lg:px-2.5 lg:bg-[var(--bg-surface)] xl:w-56'
              )}
            >
              <span className="inline-flex min-w-0 items-center gap-2">
                <Search className="w-4 h-4 lg:w-3.5 lg:h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span className="hidden lg:inline truncate text-body-sm text-[var(--text-muted)]">
                  {t('search_trigger')}
                </span>
              </span>
              <kbd className="hidden lg:inline-flex h-5 items-center rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-slot)] px-1.5 font-sans text-caption font-semibold tabular-nums text-[var(--text-muted)]">
                {shortcutLabel}
              </kbd>
            </button>

            {/* From md up the utilities live in the reference dock. */}
            <button
              type="button"
              onClick={onToggleUtilityDrawer}
              aria-expanded={isUtilityDrawerOpen}
              aria-label={utilitiesLabel}
              className={cn(iconButtonClass, 'md:hidden')}
            >
              <Layers className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              {pinnedCount > 0 && (
                <span className="absolute -top-1 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-sm bg-[var(--accent-solid)] px-1 text-micro font-semibold tabular-nums text-[var(--on-accent)]">
                  {pinnedCount}
                </span>
              )}
            </button>

            <NavbarSettingsPopover />
          </div>
        </div>
      </header>

      <nav
        aria-label={language === 'en' ? 'Primary navigation' : 'Điều hướng chính'}
        className="lg:hidden fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[var(--border-subtle)] bg-[var(--header-bg)] pb-[env(safe-area-inset-bottom,0px)]"
      >
        {NAV_GROUPS.filter((group) => !group.desktopOnly).map((group) => {
          const active = isGroupActive(pathname, group);
          const Icon = group.icon;
          const href = group.links[0].href;
          return (
            <Link
              key={group.labelKey}
              href={href}
              prefetch={true}
              aria-current={isActivePath(pathname, href) ? 'page' : undefined}
              className={cn(
                'flex h-14 min-w-0 flex-col items-center justify-center gap-1 border-t-2 -mt-px px-1 text-caption font-semibold transition-colors duration-[120ms]',
                active
                  ? 'border-[var(--season-accent)] text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              <Icon className="w-5 h-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="max-w-full truncate">{t(group.labelKey)}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
};
