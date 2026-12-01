'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export type TierCrestTier = 'S' | 'A' | 'B' | 'C' | 'D';
export type NormalizedTierCrestTier = TierCrestTier | 'SPECIAL';
export type TierCrestSize = 'xs' | 'sm' | 'md' | 'lg';

export interface TierCrestProps {
  /** Tier grade ('S' | 'A' | 'B' | 'C' | 'D' | 'SPECIAL' or 'Spicy'/'PEAK'/'NEW'/'DI'/'DỊ'; case-insensitive) */
  tier: TierCrestTier | 'SPECIAL' | 'Spicy' | 'PEAK' | 'NEW' | 'DI' | 'DỊ' | string;
  /** Preset size ('xs'=24px, 'sm'=30px, 'md'=40px, 'lg'=48px) or explicit px number */
  size?: TierCrestSize | number;
  className?: string;
  /** Optional inline text label rendered beside the stamp */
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

interface TierStampStyle {
  glyph: string;
  bg: string;
  fg: string;
  labelColor: string;
}

const TIER_STYLES: Record<NormalizedTierCrestTier, TierStampStyle> = {
  S: {
    glyph: 'S',
    bg: 'var(--tier-s)',
    fg: 'var(--tier-s-text)',
    labelColor: 'var(--tier-s)',
  },
  A: {
    glyph: 'A',
    bg: 'var(--tier-a)',
    fg: 'var(--tier-a-text)',
    labelColor: 'var(--tier-a)',
  },
  B: {
    glyph: 'B',
    bg: 'var(--tier-b)',
    fg: 'var(--tier-b-text)',
    labelColor: 'var(--tier-b)',
  },
  C: {
    glyph: 'C',
    bg: 'var(--tier-c)',
    fg: 'var(--tier-c-text)',
    labelColor: 'var(--tier-c)',
  },
  D: {
    glyph: 'D',
    bg: 'var(--tier-d)',
    fg: 'var(--tier-d-text)',
    labelColor: 'var(--tier-d)',
  },
  SPECIAL: {
    glyph: 'DỊ',
    bg: 'var(--tier-special)',
    fg: 'var(--tier-special-text)',
    labelColor: 'var(--tier-special)',
  },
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

/**
 * Unified Stitch 45-degree chamfered monospace Tier Stamp (S / A / B / C / D / DỊ).
 * Guarantees identical Tier colors across all 10 routes with zero bitmap bloat.
 */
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
  const spec = TIER_STYLES[normalized];
  const px = resolvePixelSize(size);

  const defaultLabel =
    normalized === 'SPECIAL' ? 'Bài Dị (SPECIAL)' : `Tier ${spec.glyph}`;
  const resolvedAriaLabel =
    ariaLabel ?? (isCurated ? `${defaultLabel} (Curated)` : defaultLabel);
  const resolvedTitle = title ?? resolvedAriaLabel;

  const fontSize =
    normalized === 'SPECIAL'
      ? Math.max(10, Math.round(px * 0.34))
      : Math.max(11, Math.round(px * 0.42));

  const chamferClass = px >= 40 ? 'chamfer-tier' : 'chamfer-sm';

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
        className={cn(
          chamferClass,
          'inline-flex items-center justify-center shrink-0 font-mono font-bold tabular-nums leading-none tracking-tight'
        )}
        style={{
          width: px,
          height: px,
          backgroundColor: spec.bg,
          color: spec.fg,
          fontSize,
        }}
        aria-hidden="true"
      >
        {spec.glyph}
      </span>

      {isCurated && (
        <span
          className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-[var(--accent-gold)] border border-[var(--bg-page)] pointer-events-none"
          aria-hidden="true"
        />
      )}

      {showLabel && (
        <span
          className="font-mono text-xs font-bold tracking-tight leading-none whitespace-nowrap"
          style={{ color: spec.labelColor }}
        >
          {label ?? defaultLabel}
        </span>
      )}
    </span>
  );
};

export default TierCrest;
