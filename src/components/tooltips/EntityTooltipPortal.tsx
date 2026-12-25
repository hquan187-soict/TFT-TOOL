'use client';

import type { StationLine } from '@/components/ui/StationArt';

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  computeTooltipPosition,
  TooltipEntityType,
  TooltipPosition,
  useEntityTooltip,
} from '@/contexts/EntityTooltipContext';
import { usePreferences } from '@/context/PreferencesContext';
import { cn } from '@/lib/utils';
import { UnitTooltipCard } from './UnitTooltipCard';
import { ItemTooltipCard } from './ItemTooltipCard';
import { TraitTooltipCard } from './TraitTooltipCard';
import { AugmentTooltipCard } from './AugmentTooltipCard';
import { InfoTooltipCard } from './InfoTooltipCard';

const FALLBACK_CARD_DIMENSIONS: Record<
  TooltipEntityType,
  { width: number; height: number }
> = {
  unit: { width: 325, height: 390 },
  item: { width: 315, height: 350 },
  trait: { width: 300, height: 280 },
  augment: { width: 280, height: 180 },
  info: { width: 310, height: 220 },
};

/**
 * Strips residual CommunityDragon template/placeholder tokens (`@Variable@`, `@Variable*100@`,
 * `{8-hex}` hashes, `{{...}}` keyword macros, `<br>`/`<[^>]+>` tags, and `%i:...%` icons)
 * so raw engine tokens never surface in rendered tooltip text.
 */
export function sanitizeTooltipText(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '';

  const text = raw
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/%i:[^%\s]+%/gi, '')
    .replace(/\{\{[^}]*\}\}/g, '')
    .replace(/@[^@\n]+@%?/g, '')
    .replace(/\{[0-9a-fA-F]{6,12}\}/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\[\s*\]/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .trim();

  if (!text || text === 'null' || text === 'undefined') {
    return '';
  }

  return text;
}

/**
 * Shared placement color helper for Challenger telemetry footers.
 */
export function getAvgPlaceColorClass(avgPlacement: number): string {
  if (avgPlacement <= 3.8) return 'text-[var(--green-text)]';
  if (avgPlacement <= 4.3) return 'text-[var(--text-primary)]';
  return 'text-[var(--orange-text)]';
}

export const EntityTooltipPortal: React.FC<{ line: StationLine }> = ({ line }) => {
  const { activeTooltip, isVisible } = useEntityTooltip();
  const { language } = usePreferences();

  const [isMounted, setIsMounted] = useState(false);
  const [entered, setEntered] = useState(false);
  const [measuredPosition, setMeasuredPosition] = useState<TooltipPosition | null>(
    null
  );

  const cardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const hasActiveTooltip = activeTooltip !== null;

  useLayoutEffect(() => {
    if (!hasActiveTooltip) {
      setEntered(false);
      setMeasuredPosition(null);
      return;
    }

    const raf = requestAnimationFrame(() => {
      setEntered(true);
    });
    return () => cancelAnimationFrame(raf);
  }, [hasActiveTooltip]);

  useLayoutEffect(() => {
    if (!activeTooltip || typeof window === 'undefined') return;

    const fallback = FALLBACK_CARD_DIMENSIONS[activeTooltip.entityType];
    const rect = cardRef.current?.getBoundingClientRect();
    const tooltipWidth = rect && rect.width > 0 ? rect.width : fallback.width;
    const tooltipHeight = rect && rect.height > 0 ? rect.height : fallback.height;

    const nextPos = computeTooltipPosition({
      anchorRect: activeTooltip.anchorRect,
      tooltipWidth,
      tooltipHeight,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
    });

    setMeasuredPosition(nextPos);
  }, [activeTooltip, language]);

  const fallbackPosition = useMemo<TooltipPosition>(() => {
    if (!activeTooltip || typeof window === 'undefined') {
      return { top: 12, left: 12, placement: 'bottom' };
    }
    const fallback = FALLBACK_CARD_DIMENSIONS[activeTooltip.entityType];
    return computeTooltipPosition({
      anchorRect: activeTooltip.anchorRect,
      tooltipWidth: fallback.width,
      tooltipHeight: fallback.height,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
    });
  }, [activeTooltip]);

  const position = measuredPosition ?? fallbackPosition;

  if (!isMounted || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div
      data-entity-tooltip-portal="true"
      data-line={line}
      className="fixed top-0 left-0 z-[100] pointer-events-none"
      aria-hidden={!activeTooltip}
    >
      {activeTooltip ? (
        <div
          ref={cardRef}
          role="tooltip"
          style={{
            position: 'fixed',
            top: `${position.top}px`,
            left: `${position.left}px`,
            transformOrigin:
              position.placement === 'top' ? 'bottom center' : 'top center',
          }}
          className={cn(
            'pointer-events-none tooltip-portal-surface overflow-hidden',
            'transition-[opacity,transform] duration-[120ms] ease-out',
            isVisible && entered
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-[4px]'
          )}
        >
          {activeTooltip.entityType === 'unit' && (
            <UnitTooltipCard entityId={activeTooltip.entityId} recommendedItemIds={activeTooltip.recommendedItemIds} />
          )}
          {activeTooltip.entityType === 'item' && (
            <ItemTooltipCard entityId={activeTooltip.entityId} />
          )}
          {activeTooltip.entityType === 'trait' && (
            <TraitTooltipCard
              entityId={activeTooltip.entityId}
              activeCount={activeTooltip.activeCount}
            />
          )}
          {activeTooltip.entityType === 'augment' && (
            <AugmentTooltipCard entityId={activeTooltip.entityId} />
          )}
          {activeTooltip.entityType === 'info' && activeTooltip.infoData && (
            <InfoTooltipCard infoData={activeTooltip.infoData} />
          )}
        </div>
      ) : null}
    </div>,
    document.body
  );
};

export default EntityTooltipPortal;
