'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Pin, Wrench, X } from 'lucide-react';
import { EntityTelemetry, MetaComp, StaticEntity } from '@/types/tft';
import { usePreferences } from '@/context/PreferencesContext';
import { Navbar } from './Navbar';
import { CommandPalette } from './CommandPalette';
import { FloatingSettingsOrb } from './FloatingSettingsOrb';
import { StarfieldBackground } from './StarfieldBackground';
import { LeftWing } from '@/components/wings/LeftWing';
import { RightWing } from '@/components/wings/RightWing';
import { EntityTooltipProvider } from '@/contexts/EntityTooltipContext';
import { EntityTooltipPortal } from '@/components/tooltips/EntityTooltipPortal';

export interface AppShellProps {
  children: React.ReactNode;
  staticEntities?: StaticEntity[];
  metaComps?: MetaComp[];
  entityTelemetry?: EntityTelemetry[];
  patchLabel?: string;
}

export const AppShell: React.FC<AppShellProps> = ({
  children,
  staticEntities = [],
  metaComps = [],
  entityTelemetry = [],
  patchLabel = process.env.NEXT_PUBLIC_ACTIVE_SET_ID?.includes('19')
    ? process.env.CURRENT_PATCH || '19.1 PBE'
    : '18.1',
}) => {
  const pathname = usePathname();
  const {
    leftWingOpen,
    rightWingOpen,
    toggleLeftWing,
    toggleRightWing,
    t,
  } = usePreferences();

  const [searchOpen, setSearchOpen] = useState(false);
  const [activeDrawer, setActiveDrawer] = useState<'left' | 'right' | null>(null);

  const isFullWidthRoute = Boolean(
    pathname?.startsWith('/builder') || pathname?.startsWith('/admin')
  );

  // Close open wing drawers when navigating between routes
  useEffect(() => {
    setActiveDrawer(null);
  }, [pathname]);

  // Close wing drawer on Escape
  useEffect(() => {
    if (!activeDrawer) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveDrawer(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeDrawer]);

  const activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19';
  const envSetDigits = activeSetId.replace(/\D/g, '') || '19';
  const patchParts = patchLabel?.split('.') ?? [];
  const patchMajor = patchParts[0] || envSetDigits;
  // Strictly enforce Set number and Patch major version ALWAYS match cleanly
  const setNumber = envSetDigits;
  const cleanPatch =
    patchMajor === setNumber
      ? patchLabel || `${setNumber}.1`
      : `${setNumber}.${patchParts[1] || '1'}`;

  return (
    <EntityTooltipProvider
      staticEntities={staticEntities}
      entityTelemetry={entityTelemetry}
      metaComps={metaComps}
      activeSetId={activeSetId}
    >
      <div className="relative min-h-screen flex flex-col bg-[var(--bg-page)] text-[var(--text-primary)]">
      {/* 60fps Ambient Twinkling Starfield Layer (z-0, pointer-events-none) */}
      <StarfieldBackground />

      {/* Unclipped 56px Sticky Global Header (z-40) */}
      <Navbar
        patchLabel={cleanPatch}
        staticEntities={staticEntities}
        metaComps={metaComps}
        onOpenSearch={() => setSearchOpen(true)}
      />

      {/* Shared Ctrl+K / Cmd+K Command Palette */}
      <CommandPalette
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        staticEntities={staticEntities}
        metaComps={metaComps}
      />

      {/* Adaptive 3-Column Shell */}
      <div className="relative z-10 flex-1 w-full max-w-[1684px] mx-auto px-3 sm:px-5 py-4 flex items-start justify-center gap-4">
        {/* Inline Left Wing (>= 1600px, non-full-width routes) */}
        {!isFullWidthRoute && leftWingOpen && (
          <div className="hidden min-[1600px]:block w-[248px] shrink-0 sticky top-[72px] self-start">
            <LeftWing onCollapse={toggleLeftWing} showCollapseButton />
          </div>
        )}

        {/* Primary Content Column */}
        <main
          className={
            isFullWidthRoute
              ? 'flex-1 min-w-0 w-full max-w-[1440px] mx-auto'
              : 'flex-1 min-w-0 max-w-[1120px] w-full'
          }
        >
          {children}
        </main>

        {/* Inline Right Wing (>= 1280px, non-full-width routes; NO overflow-hidden so W2 left popovers never clip) */}
        {!isFullWidthRoute && rightWingOpen && (
          <div className="hidden xl:block w-[260px] min-[1600px]:w-[268px] shrink-0 sticky top-[72px] self-start z-20">
            <RightWing
              staticEntities={staticEntities}
              entityTelemetry={entityTelemetry}
              onCollapse={toggleRightWing}
              showCollapseButton
            />
          </div>
        )}
      </div>

      {/* Left-Edge Floating Triggers (offset cleanly & yield when drawer is open) */}
      {!activeDrawer && !isFullWidthRoute && !leftWingOpen && (
        <button
          type="button"
          onClick={toggleLeftWing}
          title={t('wing_expand')}
          aria-label={t('wing_left_trigger')}
          className="hidden min-[1600px]:inline-flex fixed left-6 sm:left-14 bottom-5 z-30 h-9 px-3.5 rounded-full bg-[var(--header-bg)] hover:bg-[var(--bg-elevated)] backdrop-blur-md border border-[var(--border-strong)] shadow-sm surface-interactive items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap select-none"
        >
          <Pin className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" strokeWidth={1.75} />
          <span className="whitespace-nowrap">{t('wing_left_trigger')}</span>
        </button>
      )}

      {!activeDrawer && (
        <button
          type="button"
          onClick={() => setActiveDrawer('left')}
          aria-label={t('wing_left_trigger')}
          className={`${
            isFullWidthRoute ? 'inline-flex' : 'inline-flex min-[1600px]:hidden'
          } fixed left-6 sm:left-14 bottom-5 z-30 h-9 px-3.5 rounded-full bg-[var(--header-bg)] hover:bg-[var(--bg-elevated)] backdrop-blur-md border border-[var(--border-strong)] shadow-sm surface-interactive items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap select-none`}
        >
          <Pin className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" strokeWidth={1.75} />
          <span className="whitespace-nowrap">{t('wing_left_trigger')}</span>
        </button>
      )}

      {/* Right-Edge Floating Triggers (spaced cleanly to the left of the 42px Settings Orb at right-5 & yield when drawer is open) */}
      {!activeDrawer && !isFullWidthRoute && !rightWingOpen && (
        <button
          type="button"
          onClick={toggleRightWing}
          title={t('wing_expand')}
          aria-label={t('wing_right_trigger')}
          className="hidden xl:inline-flex fixed right-[74px] bottom-5 z-30 h-9 px-3.5 rounded-full bg-[var(--header-bg)] hover:bg-[var(--bg-elevated)] backdrop-blur-md border border-[var(--border-strong)] shadow-sm surface-interactive items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <Wrench className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" strokeWidth={1.75} />
          <span className="whitespace-nowrap">{t('wing_right_trigger')}</span>
        </button>
      )}

      {!activeDrawer && (
        <button
          type="button"
          onClick={() => setActiveDrawer('right')}
          aria-label={t('wing_right_trigger')}
          className={`${
            isFullWidthRoute ? 'inline-flex' : 'inline-flex xl:hidden'
          } fixed right-[74px] bottom-5 z-30 h-9 px-3.5 rounded-full bg-[var(--header-bg)] hover:bg-[var(--bg-elevated)] backdrop-blur-md border border-[var(--border-strong)] shadow-sm surface-interactive items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]`}
        >
          <Wrench className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" strokeWidth={1.75} />
          <span className="hidden sm:inline whitespace-nowrap">{t('wing_right_trigger')}</span>
        </button>
      )}

      {/* Slide-Over Wing Drawers (Backdrop click + Escape close) */}
      {activeDrawer && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label={
            activeDrawer === 'left' ? t('wing_left_title') : t('wing_right_title')
          }
        >
          {/* Backdrop */}
          <div
            onClick={() => setActiveDrawer(null)}
            className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
            aria-hidden="true"
          />

          {activeDrawer === 'left' && (
            <div
              style={{
                backgroundColor: 'color-mix(in srgb, var(--bg-page) 90%, transparent)',
              }}
              className="relative z-10 h-full w-[300px] max-w-[88vw] bg-[var(--bg-page)]/90 backdrop-blur-md border-r border-[var(--border-strong)] shadow-2xl p-3 overflow-y-auto flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Pin
                    className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0"
                    strokeWidth={1.75}
                  />
                  <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                    {t('wing_left_title')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveDrawer(null)}
                  aria-label={t('btn_close')}
                  className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-transparent hover:border-[var(--border-subtle)] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <LeftWing showCollapseButton={false} />
            </div>
          )}

          {activeDrawer === 'right' && (
            <div
              style={{
                backgroundColor: 'color-mix(in srgb, var(--bg-page) 90%, transparent)',
              }}
              className="relative z-10 ml-auto h-full w-[320px] max-w-[90vw] bg-[var(--bg-page)]/90 backdrop-blur-md border-l border-[var(--border-strong)] shadow-2xl p-3 overflow-y-auto flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Wrench
                    className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0"
                    strokeWidth={1.75}
                  />
                  <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                    {t('wing_right_title')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveDrawer(null)}
                  aria-label={t('btn_close')}
                  className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-transparent hover:border-[var(--border-subtle)] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <RightWing
                inDrawer
                staticEntities={staticEntities}
                entityTelemetry={entityTelemetry}
                showCollapseButton={false}
              />
            </div>
          )}
        </div>
      )}

      {/* Compact Footer */}
      <footer className="relative z-10 w-full bg-[var(--header-bg)] backdrop-blur-md border-t border-[var(--border-subtle)] py-3.5 text-xs text-[var(--text-muted)]">
        <div className="max-w-[1684px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="font-medium tabular-nums">
            TFT.VN — {t('nav_set_patch', { set: setNumber, patch: cleanPatch })}
          </span>
          <span className="text-[11px]">
            Riot Games API &amp; CommunityDragon
          </span>
        </div>
      </footer>

        {/* Global Floating Settings Orb */}
        <FloatingSettingsOrb />
      </div>

      {/* Singleton 60fps Global Rich Tooltip Portal */}
      <EntityTooltipPortal />
    </EntityTooltipProvider>
  );
};
