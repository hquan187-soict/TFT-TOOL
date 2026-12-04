'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Lock } from 'lucide-react';
import { SupportedLanguage } from '@/types/tft';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { TraitIcon } from '@/components/ui/TraitIcon';
import { useOptionalEntityTooltip } from '@/contexts/EntityTooltipContext';
import { TierCompRow } from '@/lib/tier-list/tier-data';
import { localizePlaystyle } from '@/lib/comps/comp-display';
import { cn, getCostBorderColor } from '@/lib/utils';

export interface TierCompTileProps {
  comp: TierCompRow;
  language: SupportedLanguage;
  adminMode?: boolean;
  isSelectedForAdmin?: boolean;
  onAdminSelect?: () => void;
  className?: string;
}

const TRAIT_STYLE_RANK = { prismatic: 0, gold: 1, silver: 2, bronze: 3 } as const;

/** Compact tier-grid tile: the carry's portrait, its main trait, the name; the full board and figures sit in the hover card. */
export const TierCompTile: React.FC<TierCompTileProps> = ({
  comp,
  language,
  adminMode = false,
  isSelectedForAdmin = false,
  onAdminSelect,
  className,
}) => {
  const isEn = language === 'en';
  const tooltipCtx = useOptionalEntityTooltip();
  const displayName = isEn ? comp.nameEn : comp.nameVi;
  const unlockChainTag = isEn ? comp.unlockChainTagEn : comp.unlockChainTagVi;
  const carry =
    comp.coreUnits.find((unit) => unit.isCarry) ??
    [...comp.coreUnits].sort((a, b) => b.cost - a.cost)[0];
  const mainTrait = [...comp.coreTraits].sort(
    (a, b) => TRAIT_STYLE_RANK[a.style] - TRAIT_STYLE_RANK[b.style] || b.count - a.count
  )[0];
  const hasRankData = comp.gamesCount > 0;

  const [imgError, setImgError] = useState(false);
  useEffect(() => setImgError(false), [carry?.iconUrl]);

  const infoData = {
    id: comp.id,
    title: displayName,
    subtitle: localizePlaystyle(comp.playstyle, language),
    badge: `Tier ${comp.tier}`,
    rows: [
      {
        label: isEn ? 'Units' : 'Tướng',
        value: comp.coreUnits.map((unit) => (isEn ? unit.nameEn : unit.nameVi)).join(', '),
      },
      ...(hasRankData
        ? [
            { label: isEn ? 'Avg place' : 'Hạng TB', value: comp.avgPlacement.toFixed(2) },
            { label: 'Top 4', value: `${comp.top4Rate.toFixed(1)}%` },
            { label: isEn ? 'Games' : 'Trận', value: comp.gamesCount.toLocaleString(isEn ? 'en-US' : 'vi-VN') },
          ]
        : []),
      ...(unlockChainTag ? [{ label: isEn ? 'Unlock' : 'Mở khóa', value: unlockChainTag }] : []),
    ],
    note: hasRankData ? undefined : isEn ? 'Curated guide · no ranked data yet' : 'Giáo án · chưa có dữ liệu rank',
  };

  const body = (
    <>
      <span className="relative h-14 w-14">
        <span
          className={cn(
            'flex h-full w-full items-center justify-center overflow-hidden rounded-md border-2 bg-[var(--bg-slot)]',
            carry?.cost === 7 && 'cost-7-prismatic'
          )}
          style={carry && carry.cost !== 7 ? { borderColor: getCostBorderColor(carry.cost) } : undefined}
        >
          {carry && !imgError && carry.iconUrl ? (
            <Image
              src={carry.iconUrl}
              alt=""
              width={56}
              height={56}
              className="h-full w-full object-cover"
              unoptimized
              onError={() => setImgError(true)}
            />
          ) : (
            <span className="text-label font-bold text-on-surface-muted">{displayName.slice(0, 2)}</span>
          )}
        </span>
        {mainTrait && (
          <span className="absolute -bottom-1 -right-1 rounded-md bg-[var(--bg-page)] p-px">
            <TraitIcon iconUrl={mainTrait.iconUrl} name={isEn ? mainTrait.nameEn : mainTrait.nameVi} size={20} style={mainTrait.style} variant="hex" />
          </span>
        )}
        {comp.unlockCount > 0 && (
          <span
            className="absolute -left-1 -top-1 inline-flex items-center gap-0.5 rounded-sm border border-hairline-strong bg-[var(--bg-page)] px-0.5 text-caption font-semibold leading-none text-on-surface-muted"
            aria-label={isEn ? `${comp.unlockCount} unlocks` : `${comp.unlockCount} tướng mở khóa`}
          >
            <Lock className="h-2.5 w-2.5" strokeWidth={2} aria-hidden="true" />
            {comp.unlockCount}
          </span>
        )}
      </span>
      <span className="line-clamp-2 w-full text-center text-caption font-semibold leading-tight text-on-surface">
        {displayName}
      </span>
    </>
  );

  const tileClass = cn(
    'flex w-[4.75rem] flex-col items-center gap-1.5 rounded-md p-1.5 transition-colors duration-[120ms] hover:bg-[var(--bg-container)]',
    adminMode && isSelectedForAdmin && 'bg-[var(--bg-elevated)] ring-2 ring-[var(--text-primary)]',
    className
  );

  return (
    <EntityTrigger type="info" id={comp.id} infoData={infoData} focusable={false} ariaLabel={displayName}>
      {adminMode ? (
        <button type="button" onClick={onAdminSelect} aria-pressed={isSelectedForAdmin} className={tileClass}>
          {body}
        </button>
      ) : (
        <Link
          href={`/?search=${encodeURIComponent(displayName)}`}
          prefetch={false}
          onClick={() => tooltipCtx?.closeImmediately()}
          className={tileClass}
        >
          {body}
        </Link>
      )}
    </EntityTrigger>
  );
};

export default TierCompTile;
