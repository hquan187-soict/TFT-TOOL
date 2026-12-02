'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { EntityTelemetry, MetaComp, StaticEntity } from '@/types/tft';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { CommandPalette } from './CommandPalette';
import { UtilityDrawer } from './UtilityDrawer';
import { EntityTooltipProvider } from '@/contexts/EntityTooltipContext';
import { EntityTooltipPortal } from '@/components/tooltips/EntityTooltipPortal';
import { FloatingToolLauncher, type FloatingTool } from './FloatingToolLauncher';
import { FLOATING_TOOLS_DOCK_MIN_WIDTH, FLOATING_TOOLS_MIN_WIDTH, type FloatingToolsSide } from './floating-tools-bounds';

const FloatingTools = dynamic(() => import('./FloatingTools'), { ssr: false });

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
  const [searchOpen, setSearchOpen] = useState(false);
  const [utilityDrawerOpen, setUtilityDrawerOpen] = useState(false);
  const [floatingTool, setFloatingTool] = useState<FloatingTool | null>(null);
  const [dockSide, setDockSide] = useState<FloatingToolsSide | null>(null);
  const floatingToolLauncher = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const floatingAllowed = window.matchMedia(`(min-width: ${FLOATING_TOOLS_MIN_WIDTH}px)`);
    const dockingAllowed = window.matchMedia(`(min-width: ${FLOATING_TOOLS_DOCK_MIN_WIDTH}px)`);
    function fitReferenceToScreen() {
      if (!floatingAllowed.matches) setFloatingTool(null);
      if (!dockingAllowed.matches) setDockSide(null);
    }
    floatingAllowed.addEventListener('change', fitReferenceToScreen);
    dockingAllowed.addEventListener('change', fitReferenceToScreen);
    return () => {
      floatingAllowed.removeEventListener('change', fitReferenceToScreen);
      dockingAllowed.removeEventListener('change', fitReferenceToScreen);
    };
  }, []);

  // Close drawer on route navigation
  useEffect(() => {
    setUtilityDrawerOpen(false);
  }, [pathname]);

  // Close drawer on Escape
  useEffect(() => {
    if (!utilityDrawerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setUtilityDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [utilityDrawerOpen]);

  const handleToggleUtilityDrawer = useCallback(() => {
    setUtilityDrawerOpen((prev) => !prev);
  }, []);

  const handleToggleSearch = useCallback(() => {
    setSearchOpen((prev) => !prev);
  }, []);

  const handleCloseSearch = useCallback(() => {
    setSearchOpen(false);
  }, []);

  const activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19';
  const envSetDigits = activeSetId.replace(/\D/g, '') || '19';
  const patchParts = patchLabel?.split('.') ?? [];
  const patchMajor = patchParts[0] || envSetDigits;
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
        {/* 56px Opaque Global Header */}
        <Navbar
          patchLabel={cleanPatch}
          staticEntities={staticEntities}
          metaComps={metaComps}
          onOpenSearch={handleToggleSearch}
          isUtilityDrawerOpen={utilityDrawerOpen}
          onToggleUtilityDrawer={handleToggleUtilityDrawer}
        />

        {/* Shared Ctrl+K / Cmd+K Command Palette */}
        <CommandPalette
          isOpen={searchOpen}
          onClose={handleCloseSearch}
          staticEntities={staticEntities}
          metaComps={metaComps}
        />

        <div data-reference-page={dockSide ?? undefined} className="flex min-w-0 flex-1 flex-col">
          <div className={`relative z-10 mx-auto grid w-full max-w-[1536px] flex-1 content-start gap-3 px-4 pb-16 pt-4 lg:pt-6 ${dockSide ? '' : 'lg:px-6 xl:grid-cols-[10rem_minmax(0,1fr)] xl:gap-4'}`}>
            <FloatingToolLauncher
              active={floatingTool}
              compact={dockSide !== null}
              onOpen={(tool, launcher) => {
                if (window.innerWidth < FLOATING_TOOLS_MIN_WIDTH) return;
                floatingToolLauncher.current = launcher;
                setFloatingTool(tool);
              }}
            />
            <main className="min-w-0">{children}</main>
          </div>
          <Footer setNumber={setNumber} cleanPatch={cleanPatch} />
        </div>

        {/* Unified Slide-Over Quick Utilities Drawer */}
        <UtilityDrawer
          isOpen={utilityDrawerOpen}
          onClose={() => setUtilityDrawerOpen(false)}
          staticEntities={staticEntities}
          entityTelemetry={entityTelemetry}
        />
      </div>

      {floatingTool && (
        <FloatingTools
          active={floatingTool}
          dockSide={dockSide}
          onDockChange={setDockSide}
          onSelect={setFloatingTool}
          onClose={() => {
            setFloatingTool(null);
            setDockSide(null);
            floatingToolLauncher.current?.focus({ preventScroll: true });
          }}
        />
      )}

      {/* Singleton Global Rich Tooltip Portal */}
      <EntityTooltipPortal />
    </EntityTooltipProvider>
  );
};
