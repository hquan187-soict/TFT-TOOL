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
        pill: 'bg-[#4FD1C5] border-[#4FD1C5] text-[#161310]',
        countText: 'text-[#161310]',
      };
    case 'gold':
      return {
        pill: 'bg-[#D9A441] border-[#D9A441] text-[#161310]',
        countText: 'text-[#161310]',
      };
    case 'silver':
      return {
        pill: 'bg-[#8E969D] border-[#8E969D] text-[#161310]',
        countText: 'text-[#161310]',
      };
    case 'bronze':
      return {
        pill: 'bg-[#9E6B47] border-[#9E6B47] text-white',
        countText: 'text-white',
      };
    case 'unique':
      return {
        pill: 'bg-[#38290C] border-[#D9A441] text-[#FFDEAA]',
        countText: 'text-[#FFDEAA]',
      };
    case 'neutral':
    default:
      return {
        pill: 'bg-[var(--bg-container)] border-[var(--border-strong)] text-[var(--text-primary)]',
        countText: 'text-[var(--text-secondary)]',
      };
  }
}

const SIZE_CONFIG: Record<
  TraitBadgeSize,
  { iconPx: number; pillClasses: string }
> = {
  compact: {
    iconPx: 18,
    pillClasses: 'gap-1 px-1.5 py-0.5 text-[11px]',
  },
  md: {
    iconPx: 20,
    pillClasses: 'gap-1.5 px-2 py-0.5 text-xs',
  },
  lg: {
    iconPx: 24,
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

  const iconTone: TraitIconTone =
    effectiveStyle === 'bronze'
      ? 'light'
      : effectiveStyle === 'silver' ||
          effectiveStyle === 'gold' ||
          effectiveStyle === 'prismatic'
        ? 'dark'
        : tone;

  const badgePill = (
    <span
      className={cn(
        'inline-flex items-center rounded-[2px] border font-mono select-none transition-colors duration-100',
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
        tone={iconTone}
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
