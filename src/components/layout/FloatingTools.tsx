'use client';

import type { StationLine } from '@/components/ui/StationArt';

import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { GripHorizontal, Minimize2, PanelsTopLeft, X } from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';
import { ACTIVE_SET_ID, IS_SET_19 } from '@/lib/config/set';
import type { FloatingToolsData } from '@/app/api/floating-tools/route';
import { FlexClient } from '@/components/flex/FlexClient';
import { makeFlexCatalog } from '@/lib/flex/catalog';
import { CollabFlexClient } from '@/components/collab/CollabFlexClient';
import { AugmentDirectoryTab } from '@/components/database/AugmentDirectoryTab';
import { Set19RewardsTab } from '@/components/database/Set19RewardsTab';
import { ChampionBuildLookup } from '@/components/items/ChampionBuildLookup';
import {
  findFloatingToolsDock,
  fitFloatingTools,
  FLOATING_TOOLS_DOCK_MIN_WIDTH,
  FLOATING_TOOLS_MIN_WIDTH,
  type FloatingToolsBounds,
  type FloatingToolsSide,
} from './floating-tools-bounds';
import { floatingTools, type FloatingTool } from './FloatingToolLauncher';

type Gesture = 'move' | 'resize';
interface ActiveGesture {
  mode: Gesture;
  pointer: number;
  x: number;
  y: number;
  bounds: FloatingToolsBounds;
  restoreFromDock: boolean;
  snap: FloatingToolsSide | null;
}
const emptyUnits: string[] = [];

function FloatingFlex() {
  const [catalog] = useState(makeFlexCatalog);
  return <FlexClient catalog={catalog} setId={ACTIVE_SET_ID} />;
}

function viewportSize() {
  return { width: document.documentElement.clientWidth, height: window.innerHeight };
}

function initialBounds() {
  const viewport = viewportSize();
  const width = 480;
  return fitFloatingTools({
    x: viewport.width - Math.min(760, width + 120) - 8,
    y: (document.querySelector('.station-header')?.getBoundingClientRect().bottom ?? 0) + 12,
    width,
    height: Math.min(560, Math.round(viewport.height * 0.66)),
  }, viewport);
}

export default function FloatingTools({ line, active, dockSide, onDockChange, onSelect, onClose }: {
  line: StationLine;
  active: FloatingTool;
  dockSide: FloatingToolsSide | null;
  onDockChange: (side: FloatingToolsSide | null) => void;
  onSelect: (tool: FloatingTool) => void;
  onClose: () => void;
}) {
  const { language, t } = usePreferences();
  const isEn = language === 'en';
  const titleId = useId();
  const [bounds, setBounds] = useState(initialBounds);
  const [snapSide, setSnapSide] = useState<FloatingToolsSide | null>(null);
  const [visited, setVisited] = useState(() => new Set([active]));
  const [data, setData] = useState<Partial<Record<FloatingToolsData['source'], FloatingToolsData>>>({});
  const [failed, setFailed] = useState<FloatingToolsData['source'] | null>(null);
  const [retry, setRetry] = useState(0);
  const [showAugmentOdds, setShowAugmentOdds] = useState(false);
  const gesture = useRef<ActiveGesture | null>(null);
  const moveHandle = useRef<HTMLButtonElement>(null);
  const activeButton = useRef<HTMLButtonElement>(null);
  const source = active === 'flex' ? null : active === 'collab' ? 'collab' : 'reference';

  useEffect(() => {
    setVisited((previous) => previous.has(active) ? previous : new Set([...previous, active]));
    activeButton.current?.focus({ preventScroll: true });
  }, [active]);

  useEffect(() => {
    if (!source) return;
    const controller = new AbortController();
    const requestedAt = Date.now();
    function refreshWhenFocused() {
      if (Date.now() - requestedAt >= 5 * 60 * 1000) setRetry((value) => value + 1);
    }
    window.addEventListener('focus', refreshWhenFocused);
    setFailed(null);
    fetch(`/api/floating-tools?source=${source}`, { signal: controller.signal, cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Floating tools response: ${response.status}`);
        const result: FloatingToolsData = await response.json();
        if (result.source !== source) throw new Error('Unexpected floating tools source');
        if (!controller.signal.aborted) setData((previous) => ({ ...previous, [source]: result }));
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(source);
      });
    return () => {
      controller.abort();
      window.removeEventListener('focus', refreshWhenFocused);
    };
  }, [source, retry]);

  useEffect(() => {
    function keepInViewport() {
      setBounds((previous) => fitFloatingTools(previous, viewportSize()));
    }
    window.addEventListener('resize', keepInViewport);
    return () => window.removeEventListener('resize', keepInViewport);
  }, []);

  function startGesture(event: PointerEvent<HTMLButtonElement>, mode: Gesture) {
    if (event.button !== 0 || gesture.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const start = { ...bounds };
    if (dockSide) {
      const handle = event.currentTarget.getBoundingClientRect();
      const horizontalAnchor = (event.clientX - handle.left) / handle.width;
      start.x = event.clientX - Math.round(horizontalAnchor * bounds.width);
      start.y = handle.top;
    }
    gesture.current = {
      mode, pointer: event.pointerId, x: event.clientX, y: event.clientY, bounds: start,
      restoreFromDock: Boolean(dockSide), snap: null,
    };
  }

  function adjust(start: FloatingToolsBounds, mode: Gesture, dx: number, dy: number) {
    const next = mode === 'move'
      ? { ...start, x: start.x + dx, y: start.y + dy }
      : { ...start, width: start.width + dx, height: start.height + dy };
    setBounds(fitFloatingTools(next, viewportSize()));
  }

  function moveGesture(event: PointerEvent<HTMLButtonElement>) {
    const start = gesture.current;
    if (start?.pointer !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (start.restoreFromDock) {
      if (Math.hypot(dx, dy) < 6) return;
      start.restoreFromDock = false;
      onDockChange(null);
    }
    if (start.mode === 'move') {
      start.snap = findFloatingToolsDock(start.bounds, dx, window.innerWidth);
      setSnapSide(start.snap);
    }
    adjust(start.bounds, start.mode, dx, dy);
  }

  function stopGesture(event: PointerEvent<HTMLButtonElement>, commit = false) {
    const start = gesture.current;
    if (start?.pointer !== event.pointerId) return;
    gesture.current = null;
    setSnapSide(null);
    if (commit && start.snap && window.innerWidth >= FLOATING_TOOLS_DOCK_MIN_WIDTH) {
      setBounds(fitFloatingTools(start.bounds, viewportSize()));
      onDockChange(start.snap);
    }
  }

  function adjustWithKeys(event: KeyboardEvent<HTMLButtonElement>, mode: Gesture) {
    if (mode === 'move' && window.innerWidth >= FLOATING_TOOLS_DOCK_MIN_WIDTH && (event.key === 'Home' || event.key === 'End')) {
      event.preventDefault();
      onDockChange(event.key === 'Home' ? 'left' : 'right');
      return;
    }
    const step = event.shiftKey ? 48 : 16;
    const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
    const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
    if (!dx && !dy) return;
    event.preventDefault();
    if (dockSide) onDockChange(null);
    adjust(bounds, mode, dx, dy);
  }

  const pointerHandlers = {
    onPointerMove: moveGesture,
    onPointerUp: (event: PointerEvent<HTMLButtonElement>) => stopGesture(event, true),
    onPointerCancel: stopGesture,
    onLostPointerCapture: stopGesture,
  };
  const collab = data.collab?.source === 'collab' ? data.collab.payload : null;
  const reference = data.reference?.source === 'reference' ? data.reference.payload : null;
  const title = isEn ? 'Floating reference' : 'Cửa sổ tra cứu';
  const moveLabel = isEn ? 'Move window (arrow keys)' : 'Di chuyển cửa sổ (phím mũi tên)';
  const mobile = window.innerWidth < FLOATING_TOOLS_MIN_WIDTH;
  const dockingAvailable = window.innerWidth >= FLOATING_TOOLS_DOCK_MIN_WIDTH;
  const dockHint = isEn ? 'Drag to either edge to dock. Keyboard: Home or End.' : 'Kéo sát mép để ghim. Bàn phím: Home hoặc End.';
  const resizeLabel = isEn ? 'Resize window (arrow keys)' : 'Đổi kích thước (phím mũi tên)';
  const closeLabel = isEn ? 'Close reference window' : 'Đóng cửa sổ tra cứu';
  const restoreLabel = isEn ? 'Restore floating window' : 'Trở về cửa sổ nổi';

  return createPortal(
    <>
      {snapSide && <div aria-hidden data-reference-preview={snapSide} />}
      <section
        id="floating-tools"
        data-line={line}
        data-reference-dock={dockSide ?? undefined}
        role="dialog"
        aria-labelledby={titleId}
        aria-modal={mobile}
        className={`floating-tools-window fixed z-[90] flex flex-col overflow-hidden border-[var(--border-strong)] bg-[var(--bg-surface)] ${dockSide ? '' : 'rounded-lg border-2'}`}
        style={dockSide || mobile ? undefined : { left: bounds.x, top: bounds.y, width: bounds.width, height: bounds.height }}
      >
        <header className="flex min-h-12 shrink-0 items-center border-b border-[var(--border-subtle)] bg-[var(--route-tint)] text-[var(--route-text)] px-1.5">
          {mobile ? <span id={titleId} className="flex-1 px-2 text-body font-bold">{title}</span> : <button
            ref={moveHandle}
            type="button"
            aria-label={moveLabel}
            title={dockingAvailable ? dockHint : moveLabel}
            aria-keyshortcuts={dockingAvailable ? 'Home End' : undefined}
            className="flex min-h-11 min-w-0 flex-1 touch-none select-none items-center gap-2 px-2 text-left hover:bg-[var(--bg-slot)] cursor-grab active:cursor-grabbing focus-visible:outline focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            onPointerDown={(event) => startGesture(event, 'move')}
            onKeyDown={(event) => adjustWithKeys(event, 'move')}
            {...pointerHandlers}
          >
            <PanelsTopLeft size={16} className="shrink-0 text-[var(--accent-primary)]" aria-hidden />
            <span id={titleId} className="min-w-0 flex-1 text-body font-bold">{title}</span>
            <GripHorizontal size={18} className="text-[var(--text-muted)]" aria-hidden />
          </button>}
          {dockSide && <button
            type="button"
            onClick={() => {
              onDockChange(null);
              moveHandle.current?.focus({ preventScroll: true });
            }}
            aria-label={restoreLabel}
            title={restoreLabel}
            className="station-target grid shrink-0 place-items-center rounded-sm text-[var(--text-secondary)] hover:bg-[var(--bg-slot)] hover:text-[var(--text-primary)] focus-visible:outline focus-visible:outline-[var(--accent-primary)]"
          >
            <Minimize2 size={15} aria-hidden />
          </button>}
          <button type="button" onClick={onClose} aria-label={closeLabel} title={t('btn_close')} className="station-target grid shrink-0 place-items-center rounded-sm text-[var(--text-secondary)] hover:bg-[var(--bg-slot)] hover:text-[var(--text-primary)] focus-visible:outline focus-visible:outline-[var(--accent-primary)]">
            <X size={17} aria-hidden />
          </button>
        </header>
        <div role="group" aria-label={isEn ? 'Reference tools' : 'Nhóm tra cứu'} className="grid shrink-0 grid-cols-5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1">
          {floatingTools.map(({ id, icon: Icon, ...labels }) => (
            <button
              key={id}
              ref={id === active ? activeButton : undefined}
              type="button"
              onClick={() => onSelect(id)}
              aria-pressed={id === active}
              className="flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 border-b-2 border-transparent px-0.5 py-1 text-center text-caption font-semibold leading-tight [overflow-wrap:anywhere] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] aria-pressed:bg-[var(--route-tint)] aria-pressed:border-[var(--accent-primary)] aria-pressed:text-[var(--accent-primary)] focus-visible:outline focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            >
              <Icon size={14} aria-hidden />
              {labels[language]}
            </button>
          ))}
        </div>

        {source && !data[source] && (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 overflow-auto p-3 text-center text-sm text-[var(--text-secondary)]" role="status">
            {failed === source
              ? (isEn ? 'Unable to load the reference.' : 'Không tải được dữ liệu tra cứu.')
              : (isEn ? 'Loading reference…' : 'Đang tải dữ liệu…')}
            {failed === source && <button type="button" onClick={() => setRetry((value) => value + 1)} className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-slot)] px-3 py-2 font-semibold text-[var(--accent-primary)]">{isEn ? 'Try again' : 'Thử lại'}</button>}
          </div>
        )}

        {visited.has('flex') && (
          <div hidden={active !== 'flex'} className="floating-tool-content min-h-0 flex-1 overflow-y-auto overscroll-contain p-2.5">
            <FloatingFlex />
          </div>
        )}
        {collab && visited.has('collab') && (
          <div hidden={active !== 'collab'} className="floating-tool-content min-h-0 flex-1 overflow-y-auto overscroll-contain p-2.5">
            <CollabFlexClient {...collab} activeSetId={ACTIVE_SET_ID} initialUnitIds={emptyUnits} embedded />
          </div>
        )}
        {reference && visited.has('rewards') && (
          <div hidden={active !== 'rewards'} className="floating-tool-content min-h-0 flex-1 overflow-y-auto overscroll-contain p-2.5">
            <Set19RewardsTab items={reference.items} champions={reference.champions} section="traits" />
          </div>
        )}
        {reference && visited.has('augments') && (
          <div hidden={active !== 'augments'} className="floating-tool-content min-h-0 flex-1 overflow-y-auto overscroll-contain p-2.5">
            {IS_SET_19 && <button type="button" onClick={() => setShowAugmentOdds(!showAugmentOdds)} aria-pressed={showAugmentOdds} className="station-button station-secondary mb-2 rounded-md px-2.5 text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]">
              {showAugmentOdds ? (isEn ? 'Back to augment search' : 'Trở lại tra lõi') : (isEn ? 'Augment reward odds' : 'Tỉ lệ thưởng từ lõi')}
            </button>}
            <div hidden={showAugmentOdds}><AugmentDirectoryTab augments={reference.augments} initialSearch="" embedded /></div>
            {showAugmentOdds && <>
              <p className="mb-2 text-caption text-[var(--text-muted)]">{t('db_source_rewards')}</p>
              <Set19RewardsTab items={reference.items} champions={reference.champions} section="augments" />
            </>}
          </div>
        )}
        {reference && visited.has('items') && (
          <div hidden={active !== 'items'} className="floating-tool-content min-h-0 flex-1 overflow-y-auto overscroll-contain p-2.5">
            <ChampionBuildLookup {...reference} />
          </div>
        )}

        {!dockSide && !mobile && <footer className="flex h-[var(--target)] shrink-0 justify-end border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <button type="button" aria-label={resizeLabel} title={resizeLabel} className="grid h-full w-11 touch-none cursor-nwse-resize place-items-center bg-[var(--bg-slot)] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] focus-visible:outline focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent-primary)]" onPointerDown={(event) => startGesture(event, 'resize')} onKeyDown={(event) => adjustWithKeys(event, 'resize')} {...pointerHandlers}>
            <span aria-hidden className="floating-resize-mark" />
          </button>
        </footer>}
      </section>
    </>,
    document.body,
  );
}
