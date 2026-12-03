'use client';

import React, { useCallback } from 'react';
import {
  CustomTooltipInfoPayload,
  TooltipEntityType,
  useOptionalEntityTooltip,
} from '@/contexts/EntityTooltipContext';
import { cn } from '@/lib/utils';

export interface EntityTriggerProps {
  type: TooltipEntityType;
  id: string;
  activeCount?: number;
  recommendedItemIds?: string[];
  infoData?: CustomTooltipInfoPayload;
  className?: string;
  children: React.ReactNode;
  focusable?: boolean;
  ariaLabel?: string;
  showOnTouch?: boolean;
}

/**
 * Lightweight hover & keyboard-focus trigger for the Singleton Global Entity Tooltip.
 * Pass `focusable={false}` when nested inside an existing `<button>` or `<a>`.
 */
export const EntityTrigger: React.FC<EntityTriggerProps> = ({
  type,
  id,
  activeCount,
  recommendedItemIds,
  infoData,
  className,
  children,
  focusable = true,
  ariaLabel,
  showOnTouch = false,
}) => {
  const tooltipCtx = useOptionalEntityTooltip();

  const triggerOpen = useCallback(
    (target: HTMLElement) => {
      if (!tooltipCtx || !id || !id.trim()) return;
      const anchorRect = target.getBoundingClientRect();
      tooltipCtx.openTooltip({
        entityType: type,
        entityId: id,
        activeCount,
        recommendedItemIds,
        infoData,
        anchorRect,
      });
    },
    [tooltipCtx, type, id, activeCount, recommendedItemIds, infoData]
  );

  const handleMouseEnter = useCallback(
    (event: React.MouseEvent<HTMLSpanElement>) => {
      triggerOpen(event.currentTarget);
    },
    [triggerOpen]
  );

  const handleMouseLeave = useCallback(() => {
    tooltipCtx?.closeTooltip();
  }, [tooltipCtx]);

  const handleFocus = useCallback(
    (event: React.FocusEvent<HTMLSpanElement>) => {
      const targetEl = event.target as HTMLElement | null;
      const closestTrigger = targetEl?.closest('[data-entity-trigger="true"]');
      if (closestTrigger && closestTrigger !== event.currentTarget) return;
      triggerOpen(event.currentTarget);
    },
    [triggerOpen]
  );

  const handleBlur = useCallback(
    (event: React.FocusEvent<HTMLSpanElement>) => {
      const targetEl = event.target as HTMLElement | null;
      const closestTrigger = targetEl?.closest('[data-entity-trigger="true"]');
      if (closestTrigger && closestTrigger !== event.currentTarget) return;
      tooltipCtx?.closeTooltip();
    },
    [tooltipCtx]
  );

  return (
    <span
      data-entity-trigger="true"
      className={cn(
        'inline-flex',
        focusable &&
          'rounded-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-primary)]',
        className
      )}
      tabIndex={focusable ? 0 : undefined}
      role={ariaLabel ? 'group' : undefined}
      aria-label={ariaLabel}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onPointerUp={showOnTouch ? (event) => {
        if (event.pointerType === 'touch') triggerOpen(event.currentTarget);
      } : undefined}
    >
      {children}
    </span>
  );
};

export default EntityTrigger;
