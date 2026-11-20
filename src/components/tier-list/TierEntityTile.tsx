'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Hexagon, Lock } from 'lucide-react';
import { SupportedLanguage } from '@/types/tft';
import { useOptionalEntityTooltip } from '@/contexts/EntityTooltipContext';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { EmblemCompositeIcon } from '@/components/ui/EmblemCompositeIcon';
import { normalizeEntitySlug } from '@/lib/adapters/entity-resolver';
import { getSet19EmblemVisual } from '@/lib/adapters/item-resolver';
import {
  TierAugmentRow,
  TierItemRow,
  TierTraitRow,
  TierUnitRow,
  getTierFrameClasses,
} from '@/lib/tier-list/tier-data';
import { cn, getCostBorderColor } from '@/lib/utils';

interface TierEntityTileBaseProps {
  language: SupportedLanguage;
  adminMode?: boolean;
  isSelectedForAdmin?: boolean;
  onAdminSelect?: () => void;
  className?: string;
}

export type TierEntityTileProps =
  | (TierEntityTileBaseProps & {
      entityType: 'unit';
      item: TierUnitRow;
    })
  | (TierEntityTileBaseProps & {
      entityType: 'item';
      item: TierItemRow;
    })
  | (TierEntityTileBaseProps & {
      entityType: 'trait';
      item: TierTraitRow;
    })
  | (TierEntityTileBaseProps & {
      entityType: 'augment';
      item: TierAugmentRow;
    });

function getMonogram(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return '--';
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0].charAt(0)}${words[1].charAt(0)}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

function getDeltaDotColor(delta: number): string {
  if (delta <= -0.15) return 'var(--accent-primary)';
  if (delta >= 0.15) return 'var(--tier-s)';
  return 'var(--text-muted)';
}

function getAugmentBorderClass(category: TierAugmentRow['category']): string {
  switch (category) {
    case 'prismatic_quest':
      return 'border-2 border-[var(--accent-primary)]';
    case 'hero_augment':
      return 'border-2 border-[var(--tier-a)]';
    case 'prismatic':
      return 'border-2 border-purple-400/70';
    case 'gold':
      return 'border-2 border-[var(--tier-b)]/75';
    case 'silver':
    default:
      return 'border-2 border-[var(--border-strong)]';
  }
}

function getItemBorderClass(filterCategory: TierItemRow['filterCategory']): string {
  switch (filterCategory) {
    case 'emblem':
      return 'border border-[var(--accent-primary)]/60';
    case 'artifact':
      return 'border border-[var(--tier-a)]/60';
    case 'radiant_special':
      return 'border border-[var(--tier-b)]/70';
    case 'craftable':
    default:
      return 'border border-[var(--border-strong)]';
  }
}

export const TierEntityTile: React.FC<TierEntityTileProps> = (props) => {
  const {
    entityType,
    item,
    language,
    adminMode = false,
    isSelectedForAdmin = false,
    onAdminSelect,
    className,
  } = props;

  const isEn = language === 'en';
  const displayName = isEn ? item.nameEn : item.nameVi;
  const tooltipCtx = useOptionalEntityTooltip();
  const { borderVar, solidVar } = getTierFrameClasses(item.tier);

  const [imgError, setImgError] = useState(false);
  const [bisImgError, setBisImgError] = useState(false);

  const unitTopBis =
    props.entityType === 'unit' && props.item.topBisItems.length > 0
      ? props.item.topBisItems[0]
      : null;

  useEffect(() => {
    setImgError(false);
  }, [item.iconUrl]);

  useEffect(() => {
    setBisImgError(false);
  }, [unitTopBis?.iconUrl]);

  const isUnit = props.entityType === 'unit';
  const isCost7 = isUnit && props.item.cost === 7;
  const isLockedUnit = isUnit && props.item.isLocked;
  const isTrait = props.entityType === 'trait';
  const isAugment = props.entityType === 'augment';
  const emblemVisual =
    props.entityType === 'item'
      ? getSet19EmblemVisual(props.item.id, displayName)
      : null;

  const unitSlug = isUnit
    ? normalizeEntitySlug(item.id, 'unit') || encodeURIComponent(item.id)
    : '';
  const unitHref = isUnit ? `/units/${unitSlug}` : '';

  let frameClassName =
    'w-full h-full rounded-xl overflow-hidden bg-[var(--bg-slot)] flex items-center justify-center transition-shadow duration-150';
  let frameStyle: React.CSSProperties | undefined;
  let hoverRingColor = solidVar;
  let hoverGlowColor = borderVar;

  if (props.entityType === 'unit') {
    const costColor = getCostBorderColor(props.item.cost);
    if (isCost7) {
      frameClassName = cn(
        frameClassName,
        'border-2 cost-7-prismatic champion-cost-7'
      );
      hoverRingColor = 'var(--cost-7)';
      hoverGlowColor = 'var(--cost-7-glow)';
    } else {
      frameClassName = cn(frameClassName, 'border-2');
      frameStyle = {
        borderColor: costColor,
        boxShadow: `0 0 10px ${costColor}38`,
      };
      hoverRingColor = costColor;
      hoverGlowColor = `${costColor}66`;
    }
  } else if (props.entityType === 'item') {
    frameClassName = cn(
      frameClassName,
      getItemBorderClass(props.item.filterCategory)
    );
  } else if (props.entityType === 'trait') {
    frameClassName = cn(frameClassName, 'border border-[var(--border-strong)]');
    frameStyle = { borderColor: borderVar };
  } else if (props.entityType === 'augment') {
    frameClassName = cn(
      frameClassName,
      getAugmentBorderClass(props.item.category)
    );
  }

  const bisName = unitTopBis
    ? isEn
      ? unitTopBis.nameEn
      : unitTopBis.nameVi
    : '';

  const showDeltaDot =
    !isAugment &&
    (!isUnit || !unitTopBis) &&
    (props.entityType === 'unit' ||
      props.entityType === 'item' ||
      props.entityType === 'trait');

  const deltaValue =
    props.entityType === 'unit' ||
    props.entityType === 'item' ||
    props.entityType === 'trait'
      ? props.item.delta
      : 0;

  const tileBody = (
    <>
      <div className="relative w-[52px] h-[52px] sm:w-14 sm:h-14 shrink-0 transition-transform duration-150 ease-out group-hover:scale-[1.07] motion-reduce:group-hover:scale-100">
        {/* Luminous Tier / Cost Hover Ring */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[2px] z-[2] rounded-[14px] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150"
          style={{
            boxShadow: `0 0 0 2px ${hoverRingColor}, 0 0 12px ${hoverGlowColor}`,
          }}
        />
        {emblemVisual ? (
          <EmblemCompositeIcon
            emblemIdOrName={emblemVisual.id}
            fallbackName={displayName}
            iconUrl={item.iconUrl}
            size={56}
            roundedClassName="rounded-xl"
            className="!w-full !h-full"
          />
        ) : (
          <div className={frameClassName} style={frameStyle}>
            {!imgError && item.iconUrl ? (
              isTrait ? (
                <Image
                  src={item.iconUrl}
                  alt={displayName}
                  width={32}
                  height={32}
                  className="w-8 h-8 object-contain invert dark:invert-0"
                  unoptimized
                  onError={() => setImgError(true)}
                />
              ) : (
                <Image
                  src={item.iconUrl}
                  alt={displayName}
                  width={56}
                  height={56}
                  className="w-full h-full object-cover"
                  unoptimized
                  onError={() => setImgError(true)}
                />
              )
            ) : isTrait ? (
              <Hexagon className="w-6 h-6 text-[var(--text-secondary)]" />
            ) : (
              <span className="text-[11px] font-bold uppercase tracking-tight text-[var(--text-secondary)] select-none">
                {getMonogram(displayName)}
              </span>
            )}
          </div>
        )}

        {/* Unlockable Champion Lock Badge */}
        {isLockedUnit && (
          <span
            className="absolute -top-1 -left-1 z-10 w-4 h-4 rounded-[6px] bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-center shadow-sm pointer-events-none"
            aria-label={isEn ? 'Unlockable champion' : 'Tướng mở khóa'}
          >
            <Lock
              className="w-2.5 h-2.5 text-[var(--tier-a)]"
              strokeWidth={2.25}
              aria-hidden="true"
            />
          </span>
        )}

        {/* 7-Cost Prismatic Diamond Pip */}
        {isCost7 && (
          <span
            className="absolute -top-1 -right-1 z-10 inline-flex items-center gap-0.5 px-1 py-[1px] rounded-[6px] bg-[var(--bg-elevated)] border border-[var(--cost-7)] text-[8px] font-black leading-none text-[var(--cost-7)] tabular-nums shadow-sm pointer-events-none"
            aria-label="7g"
          >
            <span
              className="w-1 h-1 rotate-45 bg-[var(--cost-7)] inline-block shrink-0"
              aria-hidden="true"
            />
            7g
          </span>
        )}

        {/* Augment Quest / Hero Pips */}
        {props.entityType === 'augment' &&
          (props.item.category === 'prismatic_quest' || props.item.isPrismaticQuest) && (
            <span
              className="absolute -top-1 -right-1 z-10 px-1 py-[1px] rounded-[6px] bg-[var(--bg-elevated)] border border-[var(--accent-primary)] text-[8px] font-black leading-none text-[var(--accent-primary)] shadow-sm pointer-events-none"
              aria-label={isEn ? 'Prismatic Quest' : 'Nhiệm Vụ Kim Cương'}
            >
              Q
            </span>
          )}
        {props.entityType === 'augment' &&
          !(props.item.category === 'prismatic_quest' || props.item.isPrismaticQuest) &&
          (props.item.category === 'hero_augment' || props.item.isHeroAugment) && (
            <span
              className="absolute -top-1 -right-1 z-10 px-1 py-[1px] rounded-[6px] bg-[var(--bg-elevated)] border border-[var(--tier-a)] text-[8px] font-black leading-none text-[var(--tier-a)] shadow-sm pointer-events-none"
              aria-label={isEn ? 'Hero Augment' : 'Lõi Anh Hùng'}
            >
              H
            </span>
          )}

        {/* Unit #1 BiS Mini-Icon */}
        {isUnit && unitTopBis && (
          <div className="absolute -bottom-1 -right-1 z-10 w-[18px] h-[18px] rounded-[6px] overflow-hidden bg-[var(--bg-slot)] border border-[var(--border-strong)] shadow-sm flex items-center justify-center pointer-events-none">
            {!bisImgError && unitTopBis.iconUrl ? (
              <Image
                src={unitTopBis.iconUrl}
                alt={bisName}
                width={18}
                height={18}
                className="w-full h-full object-cover"
                unoptimized
                onError={() => setBisImgError(true)}
              />
            ) : (
              <span className="text-[8px] font-bold uppercase text-[var(--text-secondary)] leading-none">
                {getMonogram(bisName).slice(0, 1)}
              </span>
            )}
          </div>
        )}

        {/* Placement Delta Dot (NEVER shown on Augments) */}
        {showDeltaDot && (
          <span
            className="absolute -bottom-0.5 -right-0.5 z-10 w-2.5 h-2.5 rounded-full ring-1 ring-[var(--bg-surface)] pointer-events-none"
            style={{ backgroundColor: getDeltaDotColor(deltaValue) }}
            aria-hidden="true"
          />
        )}
      </div>

      {/* Single-Line Truncated Localized Name */}
      <span className="w-full text-[11px] leading-tight truncate text-center text-[var(--text-primary)] font-medium transition-colors duration-150 group-hover:text-[var(--accent-primary)]">
        {displayName}
      </span>
    </>
  );

  return (
    <EntityTrigger
      type={entityType}
      id={item.id}
      focusable={!adminMode && !isUnit}
      ariaLabel={displayName}
      className={cn(
        'w-[72px] sm:w-[76px] shrink-0 relative hover:z-20 focus-within:z-20',
        className
      )}
    >
      {adminMode ? (
        <button
          type="button"
          onClick={onAdminSelect}
          aria-pressed={isSelectedForAdmin}
          className={cn(
            'w-full flex flex-col items-center gap-1 group rounded-xl border border-transparent p-1 cursor-pointer hover:bg-[var(--bg-elevated)]/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]',
            isSelectedForAdmin &&
              'ring-2 ring-[var(--accent-primary)] bg-[var(--accent-subtle)] border-[var(--accent-primary)]/40'
          )}
        >
          {tileBody}
        </button>
      ) : isUnit ? (
        <Link
          href={unitHref}
          prefetch={true}
          onClick={() => tooltipCtx?.closeImmediately()}
          className="w-full flex flex-col items-center gap-1 group rounded-xl border border-transparent p-1 cursor-pointer hover:bg-[var(--bg-elevated)]/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
        >
          {tileBody}
        </Link>
      ) : (
        <div className="w-full flex flex-col items-center gap-1 group rounded-xl border border-transparent p-1 hover:bg-[var(--bg-elevated)]/75">
          {tileBody}
        </div>
      )}
    </EntityTrigger>
  );
};

export default TierEntityTile;
