'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, Boxes, Gift, Hexagon, House, Layers, ListOrdered, Moon, Rows3, Search, Shuffle, SquareStack, Sun, Swords, UserRound, Wrench, Zap, type LucideIcon } from 'lucide-react';
import { IS_SET_19 } from '@/lib/config/set';
import { usePreferences } from '@/context/PreferencesContext';
import { usePinnedComps } from '@/contexts/PinnedCompsContext';
import { TranslationKey } from '@/lib/i18n';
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

const pages = [
  { href: '/', labelKey: 'nav_home', icon: House },
  { href: '/tier-list', labelKey: 'nav_tier_list', icon: ListOrdered },
  { href: '/builder', labelKey: 'nav_builder', icon: Hexagon },
  { href: '/ai-meta', labelKey: 'nav_ai_meta', icon: Zap },
  { href: '/rewards', labelKey: 'nav_rewards', icon: Gift },
  { href: '/collab', labelKey: 'nav_collab', icon: Shuffle },
  { href: '/flex-toc-he', labelKey: 'nav_flex_traits', icon: Boxes },
  { href: '/items', labelKey: 'nav_items', icon: SquareStack },
  { href: '/database', labelKey: 'nav_database', icon: BookOpen },
  { href: '/builds', labelKey: 'nav_champion_builds', icon: Swords },
  { href: '/player', labelKey: 'nav_player', icon: UserRound },
] as const;

type PagePath = typeof pages[number]['href'];

const mobileGroups: { label: TranslationKey; icon: LucideIcon; links: PagePath[] }[] = [
  { label: 'nav_comps', icon: Rows3, links: ['/', '/ai-meta'] },
  { label: 'nav_tier_list', icon: ListOrdered, links: ['/tier-list'] },
  { label: 'nav_tools', icon: Wrench, links: ['/builder', '/flex-toc-he', '/collab', '/rewards', '/items', '/builds'] },
  { label: 'nav_database', icon: BookOpen, links: ['/database'] },
  { label: 'nav_player', icon: UserRound, links: ['/player'] },
];

const available = (href: PagePath) => IS_SET_19 || (href !== '/rewards' && href !== '/flex-toc-he');

// Vercel can render the home page as /index during revalidation.
const isActivePath = (pathname: string, href: PagePath) =>
  href === '/'
    ? pathname === '/' || pathname === '/index'
    : pathname === href || pathname.startsWith(`${href}/`) ||
      (href === '/database' && pathname.startsWith('/units/'));

function MenuLinks({ links, label }: { links?: PagePath[]; label: string }) {
  const pathname = usePathname();
  const { t, language, fontScale, fontFamily } = usePreferences();
  const navRef = useRef<HTMLElement>(null);
  const entries = links ? links.map(href => pages.find(page => page.href === href)!) : pages;

  useEffect(() => {
    const nav = navRef.current;
    const current = nav?.querySelector<HTMLElement>('[aria-current]');
    if (!nav || !current) return;
    // Scroll just this rail, including after a font swap or breakpoint change.
    const observer = new ResizeObserver(() => {
      nav.scrollLeft = current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2;
    });
    observer.observe(nav);
    observer.observe(current);
    return () => observer.disconnect();
  }, [pathname, language, fontScale, fontFamily]);

  return (
    <nav ref={navRef} aria-label={label}
      className={`station-nav scrollbar-none ${links ? 'mobile-links lg:hidden' : 'hidden lg:flex'}`}>
      {entries.filter(page => available(page.href)).map(({ href, labelKey, icon: Icon }) => (
        <Link key={href} href={href} prefetch={href !== '/builds'}
          aria-current={isActivePath(pathname, href) ? 'page' : undefined}>
          {!links && <Icon className="hidden xl:block" size={19} strokeWidth={1.9} aria-hidden />}
          {t(links && href === '/' ? 'nav_meta_comps' : labelKey)}
        </Link>
      ))}
    </nav>
  );
}

export const Navbar: React.FC<NavbarProps> = ({
  patchLabel,
  setNumber,
  onOpenSearch,
  isUtilityDrawerOpen,
  onToggleUtilityDrawer,
}) => {
  const pathname = usePathname();
  const { t, language, theme, toggleTheme } = usePreferences();
  const group = mobileGroups.find(g => g.links.some(href => isActivePath(pathname, href)));
  const ThemeIcon = theme === 'light' ? Moon : Sun;
  const { pinnedComps, isMounted: pinnedMounted } = usePinnedComps();

  const [shortcutLabel, setShortcutLabel] = useState<'Ctrl K' | '⌘K'>('⌘K');
  const pinnedCount = pinnedMounted ? pinnedComps.length : 0;
  const utilitiesLabel = language === 'en' ? 'Quick utilities' : 'Tiện ích nhanh';

  useEffect(() => {
    if (typeof navigator !== 'undefined' && !/mac|iphone|ipad/i.test(navigator.platform)) {
      setShortcutLabel('Ctrl K');
    }
  }, []);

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

  return (
    <>
      <header className="station-header sticky top-0 z-40 bg-[var(--header-bg)] safe-area-header">
        <div className="station-mast">
          <Link href="/" prefetch aria-label="TFT Tool" className="flex items-center min-h-[44px]">
            <BrandLogo size="md" />
          </Link>
          <span className="season-tag" title={t('nav_set_patch', { set: setNumber, patch: patchLabel })}>
            {t('nav_set', { set: setNumber })}
          </span>
          <button type="button" className="mast-button ml-auto" onClick={onOpenSearch} aria-label={t('search_trigger')}>
            <Search size={19} aria-hidden />
            <span className="hidden sm:inline">{t('search_trigger')}</span>
            <kbd className="hidden sm:inline font-sans ml-2">{shortcutLabel}</kbd>
          </button>
          <button type="button" className="mast-button relative" onClick={onToggleUtilityDrawer}
            aria-expanded={isUtilityDrawerOpen} aria-label={utilitiesLabel}>
            <Layers size={19} aria-hidden />
            {pinnedCount > 0 && (
              <span className="absolute -top-1 -right-1 rounded-full bg-[var(--action)] px-1 text-micro text-[var(--on-action)]">
                {pinnedCount}
              </span>
            )}
          </button>
          <button type="button" className="mast-button" onClick={toggleTheme}
            aria-label={t(theme === 'light' ? 'orb_theme_dark' : 'orb_theme_light')}>
            <ThemeIcon size={19} aria-hidden />
          </button>
          <NavbarSettingsPopover />
        </div>
        <MenuLinks label={t('nav_main')} />
        {group && group.links.length > 1 && <MenuLinks links={group.links} label={t(group.label)} />}
      </header>

      <nav aria-label={t('nav_main')} className="station-bottom lg:hidden fixed inset-x-0 bottom-0 z-40 grid grid-cols-5">
        {mobileGroups.map(({ label, icon: Icon, links }) => (
          <Link key={label} href={links[0]} prefetch
            aria-current={group?.label === label ? 'true' : undefined}>
            <Icon size={23} strokeWidth={1.9} aria-hidden />
            {t(label)}
          </Link>
        ))}
      </nav>
    </>
  );
};
