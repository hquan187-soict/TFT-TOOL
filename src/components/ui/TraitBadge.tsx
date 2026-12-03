'use client';

import React, { useMemo } from 'react';
import { CompTraitInfo } from '@/types/tft';
import { cn } from '@/lib/utils';
import {
  createEntityResolverIndex,
  resolveTrait,
} from '@/lib/adapters/entity-resolver';
import { useOptionalEntityTooltip } from '@/contexts/EntityTooltipContext';
import { usePreferences } from '@/context/PreferencesContext';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import {
  TraitIcon,
  TraitIconTone,
  TraitVisualStyle,
} from '@/components/ui/TraitIcon';

export type TraitBadgeSize = 'compact' | 'md' | 'lg';

export interface TraitBadgeTraitInput {
  trait_id?: string;
  name: string;
  count?: number;
  style?: TraitVisualStyle | null;
  icon_url?: string;
}

export interface TraitBadgeProps {
  trait: TraitBadgeTraitInput;
  activeCount?: number;
  size?: TraitBadgeSize;
  showCount?: boolean;
  /** Hide the name for dense rows; the tooltip and aria-label still carry it. */
  showName?: boolean;
  interactive?: boolean;
  focusable?: boolean;
  tone?: TraitIconTone;
  className?: string;
}

const SIZE_CONFIG: Record<TraitBadgeSize, { hexPx: number; chipClasses: string }> = {
  compact: { hexPx: 18, chipClasses: 'h-6 gap-1 pl-0.5 pr-1.5 text-label' },
  md: { hexPx: 20, chipClasses: 'h-7 gap-1.5 pl-1 pr-2 text-label' },
  lg: { hexPx: 24, chipClasses: 'h-8 gap-1.5 pl-1 pr-2.5 text-body-sm' },
};

/**
 * Trait chip: a hexagon tinted by the activation tier (bronze / silver / gold /
 * prismatic, grey when inactive), then the unit count and the name, on a quiet
 * neutral chip. Color sits only on the hexagon, where it carries meaning.
 */
export const TraitBadge: React.FC<TraitBadgeProps> = ({
  trait,
  activeCount,
  size = 'compact',
  showCount = true,
  showName = true,
  interactive = true,
  focusable = true,
  tone = 'adaptive',
  className,
}) => {
  const tooltipCtx = useOptionalEntityTooltip();
  const { language } = usePreferences();

  const fallbackIndex = useMemo(() => createEntityResolverIndex(), []);
  const resolverIndex = tooltipCtx?.resolverIndex ?? fallbackIndex;

  const resolved = useMemo(() => {
    return (
      (trait.trait_id
        ? resolveTrait(trait.trait_id, { index: resolverIndex, lang: language })
        : null) ??
      resolveTrait(trait.name, { index: resolverIndex, lang: language })
    );
  }, [trait.trait_id, trait.name, resolverIndex, language]);

  const count = activeCount ?? trait.count;
  const hasCount = showCount && typeof count === 'number' && count > 0;
  const displayName = resolved?.name || trait.name;
  const iconUrl = resolved?.iconUrl || trait.icon_url || '';
  const triggerId = resolved?.id || trait.trait_id || trait.name;
  const effectiveStyle: TraitVisualStyle =
    trait.style ?? (hasCount ? 'bronze' : 'neutral');
  const sizeCfg = SIZE_CONFIG[size];
  const isActive = effectiveStyle !== 'neutral';

  // White silhouettes: dark glyph on the light metals, white on bronze, theme-aware when inactive.
  const iconTone: TraitIconTone =
    effectiveStyle === 'bronze'
      ? 'light'
      : effectiveStyle === 'neutral'
        ? tone
        : 'dark';

  const badgePill = (
    <span
      className={cn(
        'inline-flex items-center rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-container)] select-none whitespace-nowrap',
        sizeCfg.chipClasses,
        !showName && !hasCount && 'pr-0.5',
        !interactive && className
      )}
    >
      <TraitIcon
        iconUrl={iconUrl}
        name={displayName}
        size={sizeCfg.hexPx}
        style={effectiveStyle}
        variant="hex"
        tone={iconTone}
      />
      {hasCount && (
        <span
          className={cn(
            'font-semibold tabular-nums leading-none',
            isActive ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
          )}
        >
          {count}
        </span>
      )}
      {showName && (
        <span
          className={cn(
            'font-medium leading-none',
            isActive ? 'text-[var(--text-secondary)]' : 'text-[var(--text-muted)]'
          )}
        >
          {displayName}
        </span>
      )}
    </span>
  );

  if (!interactive) {
    return badgePill;
  }

  return (
    <EntityTrigger
      type="trait"
      id={triggerId}
      activeCount={typeof count === 'number' ? count : undefined}
      focusable={focusable}
      ariaLabel={hasCount ? `${displayName} (${count})` : displayName}
      className={cn('align-middle', className)}
    >
      {badgePill}
    </EntityTrigger>
  );
};

export type { CompTraitInfo };
export default TraitBadge;
