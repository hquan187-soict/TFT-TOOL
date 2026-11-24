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
  interactive?: boolean;
  focusable?: boolean;
  tone?: TraitIconTone;
  className?: string;
}

interface BadgeStyleTokens {
  pill: string;
  countText: string;
}

function getBadgeStyleTokens(style?: TraitVisualStyle): BadgeStyleTokens {
  switch (style) {
    case 'prismatic':
      return {
        pill: 'bg-sky-500/15 border-sky-500/45 text-sky-900 dark:text-sky-100',
        countText: 'text-sky-800 dark:text-sky-200',
      };
    case 'gold':
      return {
        pill: 'bg-amber-500/15 border-amber-500/45 text-amber-950 dark:text-amber-100',
        countText: 'text-amber-800 dark:text-amber-200',
      };
    case 'silver':
      return {
        pill: 'bg-[var(--bg-slot)] border-[var(--border-strong)] text-[var(--text-primary)]',
        countText: 'text-[var(--text-primary)]',
      };
    case 'bronze':
      return {
        pill: 'bg-orange-500/15 border-orange-600/40 text-orange-950 dark:text-orange-100',
        countText: 'text-orange-800 dark:text-orange-200',
      };
    case 'unique':
      return {
        pill: 'bg-purple-500/15 border-purple-500/40 text-purple-950 dark:text-purple-100',
        countText: 'text-purple-800 dark:text-purple-200',
      };
    case 'neutral':
    default:
      return {
        pill: 'bg-[var(--bg-slot)] border-[var(--border-subtle)] text-[var(--text-primary)]',
        countText: 'text-[var(--text-secondary)]',
      };
  }
}

const SIZE_CONFIG: Record<
  TraitBadgeSize,
  { iconPx: number; pillClasses: string }
> = {
  compact: {
    iconPx: 28,
    pillClasses: 'gap-1.5 px-1.5 py-[1px] text-[11px]',
  },
  md: {
    iconPx: 30,
    pillClasses: 'gap-1.5 px-2 py-0.5 text-xs',
  },
  lg: {
    iconPx: 34,
    pillClasses: 'gap-2 px-2.5 py-1 text-xs',
  },
};

/**
 * Unified single-border trait pill badge.
 * Uses `<TraitIcon variant="bare" />` so there is at most 1 outer border
 * (zero nested boxes) and crisp 28px–34px telemetry icon sizing.
 */
export const TraitBadge: React.FC<TraitBadgeProps> = ({
  trait,
  activeCount,
  size = 'compact',
  showCount = true,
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
  const tokens = getBadgeStyleTokens(effectiveStyle);
  const sizeCfg = SIZE_CONFIG[size];

  const badgePill = (
    <span
      className={cn(
        'inline-flex items-center rounded-md border select-none transition-colors',
        sizeCfg.pillClasses,
        tokens.pill,
        !interactive && className
      )}
    >
      <TraitIcon
        iconUrl={iconUrl}
        name={displayName}
        size={sizeCfg.iconPx}
        style={effectiveStyle}
        variant="bare"
        tone={tone}
      />
      {hasCount && (
        <span className={cn('font-bold tabular-nums leading-none', tokens.countText)}>
          {count}
        </span>
      )}
      <span className="font-semibold leading-none whitespace-nowrap">
        {displayName}
      </span>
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
