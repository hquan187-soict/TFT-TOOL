'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export type TierCrestTier = 'S' | 'A' | 'B' | 'C' | 'D';
export type NormalizedTierCrestTier = TierCrestTier | 'SPECIAL';
export type TierCrestSize = 'xs' | 'sm' | 'md' | 'lg';

export interface TierCrestProps {
  /** Tier grade ('S' | 'A' | 'B' | 'C' | 'D' | 'SPECIAL' or 'Spicy'/'PEAK'/'NEW'/'DI'/'DỊ'; case-insensitive) */
  tier: TierCrestTier | 'SPECIAL' | 'Spicy' | 'PEAK' | 'NEW' | 'DI' | 'DỊ' | string;
  /** Preset size ('xs'=24px, 'sm'=30px, 'md'=40px, 'lg'=48px) or explicit px number; renders a tier-token cell. */
  size?: TierCrestSize | number;
  className?: string;
  /** Optional inline text label rendered beside the crest */
  showLabel?: boolean;
  /** Custom label override when showLabel is true */
  label?: string;
  /** Optional curated indicator pip */
  isCurated?: boolean;
  'aria-label'?: string;
  title?: string;
}

const SIZE_PX: Record<TierCrestSize, number> = {
  xs: 24,
  sm: 30,
  md: 40,
  lg: 48,
};

export function normalizeTierCrestTier(raw?: string | null): NormalizedTierCrestTier {
  const clean = (raw ?? '').trim().toUpperCase();
  if (clean === 'S') return 'S';
  if (clean === 'A') return 'A';
  if (clean === 'B') return 'B';
  if (clean === 'C') return 'C';
  if (clean === 'D') return 'D';
  if (
    clean === 'SPECIAL' ||
    clean === 'SPICY' ||
    clean === 'DỊ' ||
    clean === 'DI' ||
    clean === 'PEAK' ||
    clean === 'NEW'
  ) {
    return 'SPECIAL';
  }
  return 'B';
}

function resolvePixelSize(size: TierCrestSize | number | undefined): number {
  if (typeof size === 'number') {
    return Number.isFinite(size) ? Math.max(20, Math.round(size)) : SIZE_PX.md;
  }
  if (size && size in SIZE_PX) {
    return SIZE_PX[size];
  }
  return SIZE_PX.md;
}

export const TierCrest: React.FC<TierCrestProps> = ({
  tier,
  size = 'md',
  className,
  showLabel = false,
  label,
  isCurated = false,
  'aria-label': ariaLabel,
  title,
}) => {
  const normalized = normalizeTierCrestTier(tier);
  const key = normalized.toLowerCase();
  const px = resolvePixelSize(size);

  const defaultLabel =
    normalized === 'SPECIAL' ? 'Bài Dị (SPECIAL)' : `Tier ${normalized}`;
  const resolvedAriaLabel =
    ariaLabel ?? (isCurated ? `${defaultLabel} (Curated)` : defaultLabel);
  const resolvedTitle = title ?? resolvedAriaLabel;

  return (
    <span
      className={cn(
        'relative inline-flex items-center gap-1.5 shrink-0 select-none align-middle',
        className
      )}
      role="img"
      aria-label={resolvedAriaLabel}
      title={resolvedTitle}
      data-tier-crest={normalized}
    >
      <span
        aria-hidden="true"
        className="flex shrink-0 items-center justify-center rounded-md font-bold leading-none"
        style={{
          width: px,
          height: px,
          fontSize: Math.max(11, Math.round(px * 0.46)),
          background: `var(--tier-${key})`,
          color: `var(--tier-${key}-text)`,
        }}
      >
        {normalized === 'SPECIAL' ? 'Dị' : normalized}
      </span>

      {isCurated && (
        <span
          className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-sm bg-[var(--text-primary)] border border-[var(--bg-page)] pointer-events-none"
          aria-hidden="true"
        />
      )}

      {showLabel && (
        <span
          className="tabular-nums text-xs font-bold tracking-tight leading-none whitespace-nowrap"
          style={{ color: `var(--tier-${key})` }}
        >
          {label ?? defaultLabel}
        </span>
      )}
    </span>
  );
};

export default TierCrest;
