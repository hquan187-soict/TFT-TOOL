'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { officialRankArt } from '@/lib/assets/official-art';
import { cn } from '@/lib/utils';
import type { RankTier } from '@/types/tft';

export type { RankTier } from '@/types/tft';

export type RankCrestSize = 'xs' | 'sm' | 'md' | 'lg';

export interface RankCrestProps {
  /** Riot ranked tier string (case-insensitive; e.g. 'CHALLENGER', 'Diamond', 'UNRANKED') */
  tier?: RankTier | string | null;
  /** Alias for `tier` for seamless integration across components */
  rank?: RankTier | string | null;
  /** Preset size ('xs'=18px, 'sm'=24px, 'md'=32px, 'lg'=44px) or explicit px number */
  size?: RankCrestSize | number;
  className?: string;
  title?: string;
  'aria-label'?: string;
}

const SIZE_PX: Record<RankCrestSize, number> = {
  xs: 18,
  sm: 24,
  md: 32,
  lg: 44,
};

const RANK_LABELS: Record<RankTier, string> = {
  CHALLENGER: 'Challenger',
  GRANDMASTER: 'Grandmaster',
  MASTER: 'Master',
  DIAMOND: 'Diamond',
  EMERALD: 'Emerald',
  PLATINUM: 'Platinum',
  GOLD: 'Gold',
  SILVER: 'Silver',
  BRONZE: 'Bronze',
  IRON: 'Iron',
  UNRANKED: 'Unranked',
};

export function normalizeRankTier(raw?: string | null): RankTier {
  const clean = (raw ?? '').trim().toUpperCase();
  if (!clean) return 'UNRANKED';

  if (clean.includes('CHALLENGER') || clean.includes('THÁCH ĐẤU') || clean.includes('THACH DAU')) {
    return 'CHALLENGER';
  }
  if (clean.includes('GRANDMASTER') || clean.includes('ĐẠI CAO THỦ') || clean.includes('DAI CAO THU')) {
    return 'GRANDMASTER';
  }
  if (clean.includes('MASTER') || clean.includes('CAO THỦ') || clean.includes('CAO THU')) {
    return 'MASTER';
  }
  if (clean.includes('DIAMOND') || clean.includes('KIM CƯƠNG') || clean.includes('KIM CUONG')) {
    return 'DIAMOND';
  }
  if (clean.includes('EMERALD') || clean.includes('LỤC BẢO') || clean.includes('LUC BAO')) {
    return 'EMERALD';
  }
  if (clean.includes('PLATINUM') || clean.includes('BẠCH KIM') || clean.includes('BACH KIM')) {
    return 'PLATINUM';
  }
  if (clean.includes('GOLD') || clean === 'VÀNG' || clean === 'VANG') {
    return 'GOLD';
  }
  if (clean.includes('SILVER') || clean === 'BẠC' || clean === 'BAC') {
    return 'SILVER';
  }
  if (clean.includes('BRONZE') || clean === 'ĐỒNG' || clean === 'DONG') {
    return 'BRONZE';
  }
  if (clean.includes('IRON') || clean === 'SẮT' || clean === 'SAT') {
    return 'IRON';
  }
  return 'UNRANKED';
}

function resolvePixelSize(size: RankCrestSize | number | undefined): number {
  if (typeof size === 'number') {
    return Number.isFinite(size) ? Math.max(14, Math.round(size)) : SIZE_PX.md;
  }
  if (size && size in SIZE_PX) {
    return SIZE_PX[size];
  }
  return SIZE_PX.md;
}

export const RankCrest: React.FC<RankCrestProps> = ({
  tier,
  rank,
  size = 'md',
  className,
  title,
  'aria-label': ariaLabel,
}) => {
  const resolvedRank = normalizeRankTier(tier ?? rank);
  const px = resolvePixelSize(size);
  const defaultLabel = RANK_LABELS[resolvedRank];
  const resolvedAriaLabel = ariaLabel ?? defaultLabel;
  const src = officialRankArt(resolvedRank);
  const [failedSrc, setFailedSrc] = useState<string>();

  return (
    <span
      className={cn('inline-flex shrink-0 select-none items-center justify-center', className)}
      style={{ width: px, height: px }}
      role="img"
      aria-label={resolvedAriaLabel}
      title={title ?? resolvedAriaLabel}
      data-rank-crest={resolvedRank}
    >
      {src && failedSrc !== src ? (
        <Image
          src={src}
          alt=""
          width={px}
          height={px}
          className={cn(
            'block size-full scale-[1.15] object-contain',
            (resolvedRank === 'IRON' || resolvedRank === 'UNRANKED') &&
              'dark:drop-shadow-[0_0_1px_var(--text-muted)]'
          )}
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <span aria-hidden="true" className="grid size-full place-items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-caption font-semibold text-[var(--text-secondary)]">
          {defaultLabel[0]}
        </span>
      )}
    </span>
  );
};
