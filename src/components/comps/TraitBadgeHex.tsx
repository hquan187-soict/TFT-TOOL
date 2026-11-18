'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { CompTraitInfo } from '@/types/tft';
import { cn } from '@/lib/utils';
import {
  createEntityResolverIndex,
  resolveTrait,
} from '@/lib/adapters/entity-resolver';
import { useOptionalEntityTooltip } from '@/contexts/EntityTooltipContext';
import { usePreferences } from '@/context/PreferencesContext';
import { EntityTrigger } from '@/components/ui/EntityTrigger';

export interface TraitBadgeHexProps {
  trait: CompTraitInfo;
  activeCount?: number;
  compact?: boolean;
  className?: string;
}

const HEX_CLIP_PATH =
  'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)';

interface TraitStyleTokens {
  pill: string;
  hexBorder: string;
  hexFill: string;
  countText: string;
  dotColor: string;
}

function getTraitStyleTokens(style: CompTraitInfo['style']): TraitStyleTokens {
  switch (style) {
    case 'prismatic':
      return {
        pill: 'bg-sky-500/12 border-sky-500/40 text-sky-900 dark:text-sky-100',
        hexBorder: 'bg-sky-500/60',
        hexFill: 'bg-sky-500/20',
        countText: 'text-sky-800 dark:text-sky-200',
        dotColor: 'bg-sky-400',
      };
    case 'gold':
      return {
        pill: 'bg-amber-500/12 border-amber-500/40 text-amber-950 dark:text-amber-100',
        hexBorder: 'bg-amber-500/65',
        hexFill: 'bg-amber-500/20',
        countText: 'text-amber-800 dark:text-amber-200',
        dotColor: 'bg-amber-400',
      };
    case 'silver':
      return {
        pill: 'bg-[var(--bg-slot)] border-[var(--border-strong)] text-[var(--text-primary)]',
        hexBorder: 'bg-[var(--border-strong)]',
        hexFill: 'bg-[var(--bg-elevated)]',
        countText: 'text-[var(--text-primary)]',
        dotColor: 'bg-zinc-400',
      };
    case 'bronze':
    default:
      return {
        pill: 'bg-orange-500/10 border-orange-600/35 text-orange-950 dark:text-orange-100',
        hexBorder: 'bg-orange-600/55',
        hexFill: 'bg-orange-500/15',
        countText: 'text-orange-800 dark:text-orange-200',
        dotColor: 'bg-amber-700',
      };
  }
}

export const TraitBadgeHex: React.FC<TraitBadgeHexProps> = ({
  trait,
  activeCount,
  compact = false,
  className,
}) => {
  const tooltipCtx = useOptionalEntityTooltip();
  const { language } = usePreferences();
  const [imgErr, setImgErr] = useState(false);

  const fallbackIndex = useMemo(() => createEntityResolverIndex(), []);
  const resolverIndex = tooltipCtx?.resolverIndex ?? fallbackIndex;

  const resolved = useMemo(() => {
    return (
      resolveTrait(trait.trait_id, { index: resolverIndex, lang: language }) ??
      resolveTrait(trait.name, { index: resolverIndex, lang: language })
    );
  }, [trait.trait_id, trait.name, resolverIndex, language]);

  const count = activeCount ?? trait.count;
  const displayName = resolved?.name || trait.name;
  const iconUrl = resolved?.iconUrl || trait.icon_url || '';
  const triggerId = resolved?.id || trait.trait_id || trait.name;
  const tokens = getTraitStyleTokens(trait.style);

  return (
    <EntityTrigger
      type="trait"
      id={triggerId}
      activeCount={count}
      ariaLabel={`${displayName} (${count})`}
      className={cn('align-middle', className)}
    >
      <span
        className={cn(
          'inline-flex items-center rounded-md border select-none transition-colors',
          compact ? 'gap-1 px-1.5 py-0.5 text-[10px]' : 'gap-1.5 px-2 py-0.5 text-[11px]',
          tokens.pill
        )}
      >
        {/* Hexagonal Trait Icon Badge */}
        <span
          className={cn(
            'inline-flex items-center justify-center shrink-0',
            compact ? 'w-[14px] h-[16px]' : 'w-[16px] h-[18px]',
            tokens.hexBorder
          )}
          style={{ clipPath: HEX_CLIP_PATH }}
        >
          <span
            className={cn(
              'inline-flex items-center justify-center',
              compact ? 'w-[12px] h-[14px]' : 'w-[14px] h-[16px]',
              tokens.hexFill
            )}
            style={{ clipPath: HEX_CLIP_PATH }}
          >
            {!imgErr && iconUrl ? (
              <Image
                src={iconUrl}
                alt={displayName}
                width={compact ? 9 : 11}
                height={compact ? 9 : 11}
                className="object-contain invert dark:invert-0"
                unoptimized
                onError={() => setImgErr(true)}
              />
            ) : (
              <span className={cn('w-1.5 h-1.5 rounded-full', tokens.dotColor)} />
            )}
          </span>
        </span>

        <span className={cn('font-bold tabular-nums leading-none', tokens.countText)}>
          {count}
        </span>
        <span className="font-semibold leading-none whitespace-nowrap">
          {displayName}
        </span>
      </span>
    </EntityTrigger>
  );
};

export default TraitBadgeHex;
