'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { EntityTelemetry, MetaComp, StaticEntity } from '@/types/tft';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { CommandPalette } from './CommandPalette';
import { UtilityDrawer } from './UtilityDrawer';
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
  const [searchOpen, setSearchOpen] = useState(false);
  const [utilityDrawerOpen, setUtilityDrawerOpen] = useState(false);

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

        {/* Main Tactical Viewport (max-w-[1360px] with generous breathing room) */}
        <main className="relative z-10 flex-1 w-full max-w-[1360px] mx-auto px-4 lg:px-6 pt-6 pb-16 min-w-0">
          {children}
        </main>

        {/* Unified Slide-Over Quick Utilities Drawer */}
        <UtilityDrawer
          isOpen={utilityDrawerOpen}
          onClose={() => setUtilityDrawerOpen(false)}
          staticEntities={staticEntities}
          entityTelemetry={entityTelemetry}
        />

        {/* Compact Footer */}
        <Footer setNumber={setNumber} cleanPatch={cleanPatch} />
      </div>

      {/* Singleton Global Rich Tooltip Portal */}
      <EntityTooltipPortal />
    </EntityTooltipProvider>
  );
};
