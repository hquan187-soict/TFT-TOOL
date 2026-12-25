'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { EntityTelemetry, MetaComp, StaticEntity } from '@/types/tft';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { CommandPalette } from './CommandPalette';
import { UtilityDrawer } from './UtilityDrawer';
import { usePinnedComps } from '@/contexts/PinnedCompsContext';
import { EntityTooltipProvider } from '@/contexts/EntityTooltipContext';
import { EntityTooltipPortal } from '@/components/tooltips/EntityTooltipPortal';
import { FloatingToolLauncher, type FloatingTool } from './FloatingToolLauncher';
import { FLOATING_TOOLS_DOCK_MIN_WIDTH, FLOATING_TOOLS_MIN_WIDTH, type FloatingToolsSide } from './floating-tools-bounds';

const FloatingTools = dynamic(() => import('./FloatingTools'), { ssr: false });

interface LazyShellPayload {
  patchLabel: string;
  staticEntities: StaticEntity[];
  metaComps: MetaComp[];
  entityTelemetry: EntityTelemetry[];
}

let cachedLazyShellPayload: LazyShellPayload | null = null;
let pendingLazyShellFetch: Promise<LazyShellPayload | null> | null = null;

async function fetchShellCatalogOnce(): Promise<LazyShellPayload | null> {
  if (cachedLazyShellPayload) return cachedLazyShellPayload;
  if (pendingLazyShellFetch) return pendingLazyShellFetch;
  pendingLazyShellFetch = fetch('/api/floating-tools?source=shell')
    .then(async (res) => {
      if (!res.ok) return null;
      const json = (await res.json()) as { source?: string; payload?: LazyShellPayload };
      if (json.source === 'shell' && json.payload) {
        cachedLazyShellPayload = {
          patchLabel: json.payload.patchLabel,
          staticEntities: json.payload.staticEntities ?? [],
          metaComps: json.payload.metaComps ?? [],
          entityTelemetry: json.payload.entityTelemetry ?? [],
        };
        return cachedLazyShellPayload;
      }
      return null;
    })
    .catch(() => null)
    .finally(() => {
      pendingLazyShellFetch = null;
    });
  return pendingLazyShellFetch;
}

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
  patchLabel,
}) => {
  const pathname = usePathname();
  const route = pathname.split('/')[1];
  const line = ['', 'index', 'ai-meta'].includes(route) ? 'green'
    : ['builder', 'flex-toc-he', 'items', 'collab'].includes(route) ? 'orange' : 'blue';
  const [searchOpen, setSearchOpen] = useState(false);
  const [utilityDrawerOpen, setUtilityDrawerOpen] = useState(false);
  const [floatingTool, setFloatingTool] = useState<FloatingTool | null>(null);
  const [dockSide, setDockSide] = useState<FloatingToolsSide | null>(null);
  const floatingToolLauncher = useRef<HTMLButtonElement | null>(null);
  const { pinnedComps, isMounted: pinnedMounted } = usePinnedComps();
  const [lazyShellData, setLazyShellData] = useState<LazyShellPayload | null>(() => cachedLazyShellPayload);

  const hasExplicitProps = staticEntities.length > 0 || metaComps.length > 0;
  useEffect(() => {
    if (hasExplicitProps || lazyShellData) return;
    let cancelled = false;
    fetchShellCatalogOnce().then((payload) => {
      if (!cancelled && payload) setLazyShellData(payload);
    });
    return () => {
      cancelled = true;
    };
  }, [hasExplicitProps, lazyShellData]);

  const effectiveStaticEntities = staticEntities.length > 0 ? staticEntities : (lazyShellData?.staticEntities ?? staticEntities);
  const effectiveMetaComps = metaComps.length > 0 ? metaComps : (lazyShellData?.metaComps ?? metaComps);
  const effectiveTelemetry = entityTelemetry.length > 0 ? entityTelemetry : (lazyShellData?.entityTelemetry ?? entityTelemetry);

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
      staticEntities={effectiveStaticEntities}
      entityTelemetry={effectiveTelemetry}
      metaComps={effectiveMetaComps}
      activeSetId={activeSetId}
    >
      {/* Bottom padding clears the fixed mobile tab bar (below lg). */}
      <div data-line={line} className="relative min-h-screen flex flex-col bg-[var(--bg-page)] text-[var(--text-primary)] pb-[calc(68px+env(safe-area-inset-bottom,0px))] lg:pb-0">
        <Navbar
          patchLabel={cleanPatch}
          setNumber={setNumber}
          onOpenSearch={handleToggleSearch}
          isUtilityDrawerOpen={utilityDrawerOpen}
          onToggleUtilityDrawer={handleToggleUtilityDrawer}
        />

        {/* Shared Ctrl+K / Cmd+K Command Palette */}
        <CommandPalette
          dataPatch={lazyShellData?.patchLabel}
          isOpen={searchOpen}
          onClose={handleCloseSearch}
          staticEntities={effectiveStaticEntities}
          metaComps={effectiveMetaComps}
        />

        <div data-reference-page={dockSide ?? undefined} className="flex min-w-0 flex-1 flex-col">
          <div className="station-page relative z-10 mx-auto grid w-full flex-1 content-start">
            <FloatingToolLauncher
              active={floatingTool}
              onOpen={(tool, launcher) => {
                if (window.innerWidth < FLOATING_TOOLS_MIN_WIDTH) return;
                floatingToolLauncher.current = launcher;
                setFloatingTool(tool);
              }}
              utilityOpen={utilityDrawerOpen}
              onToggleUtility={handleToggleUtilityDrawer}
              pinnedCount={pinnedMounted ? pinnedComps.length : 0}
            />
            <main className="min-w-0">{children}</main>
          </div>
          <Footer setNumber={setNumber} cleanPatch={cleanPatch} />
        </div>

        {/* Unified Slide-Over Quick Utilities Drawer */}
        <UtilityDrawer
          isOpen={utilityDrawerOpen}
          onOpenTool={(tool) => {
            setUtilityDrawerOpen(false);
            setFloatingTool(tool);
          }}
          onClose={() => setUtilityDrawerOpen(false)}
          staticEntities={effectiveStaticEntities}
          entityTelemetry={effectiveTelemetry}
        />
      </div>

      {floatingTool && (
        <FloatingTools
          line={line}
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
      <EntityTooltipPortal line={line} />
    </EntityTooltipProvider>
  );
};
