'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Lock } from 'lucide-react';
import { SupportedLanguage } from '@/types/tft';
import { useOptionalEntityTooltip } from '@/contexts/EntityTooltipContext';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { EmblemCompositeIcon } from '@/components/ui/EmblemCompositeIcon';
import { TraitIcon } from '@/components/ui/TraitIcon';
import { normalizeEntitySlug } from '@/lib/adapters/entity-resolver';
import { getSet19EmblemVisual } from '@/lib/adapters/item-resolver';
import {
  TierAugmentRow,
  TierItemRow,
  TierTraitRow,
  TierUnitRow,
} from '@/lib/tier-list/tier-data';
import { cn, getCostBorderColor } from '@/lib/utils';

interface TierEntityTileBaseProps {
  language: SupportedLanguage;
  adminMode?: boolean;
  isSelectedForAdmin?: boolean;
  onAdminSelect?: () => void;
  showItemCategoryPip?: boolean;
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

function getAugmentBorderClass(category: TierAugmentRow['category']): string {
  switch (category) {
    case 'prismatic_quest':
      return 'border-2 border-primary';
    case 'hero_augment':
      return 'border-2 border-tier-a';
    case 'prismatic':
      return 'border-2 border-trait-prismatic';
    case 'gold':
      return 'border-2 border-secondary';
    case 'silver':
    default:
      return 'border-2 border-trait-silver';
  }
}

function getItemBorderClass(filterCategory: TierItemRow['filterCategory']): string {
  switch (filterCategory) {
    case 'emblem':
      return 'border border-primary';
    case 'artifact':
      return 'border border-tier-a';
    case 'radiant_special':
      return 'border border-secondary';
    case 'craftable':
    default:
      return 'border border-hairline-strong';
  }
}

function getAugmentCaption(aug: TierAugmentRow, isEn: boolean): string {
  if (aug.stages.length > 0) {
    return aug.stages.join('·');
  }
  switch (aug.category) {
    case 'prismatic_quest':
      return isEn ? 'QUEST' : 'NHIỆM VỤ';
    case 'hero_augment':
      return isEn ? 'HERO' : 'ANH HÙNG';
    case 'prismatic':
      return isEn ? 'PRISM' : 'KIM CƯƠNG';
    case 'gold':
      return isEn ? 'GOLD' : 'VÀNG';
    case 'silver':
    default:
      return isEn ? 'SILVER' : 'BẠC';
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
    showItemCategoryPip = false,
    className,
  } = props;

  const isEn = language === 'en';
  const displayName = isEn ? item.nameEn : item.nameVi;
  const tooltipCtx = useOptionalEntityTooltip();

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
  const unitSlotsRequired = isUnit ? props.item.slotsRequired : 1;
  const isTrait = props.entityType === 'trait';
  const emblemVisual =
    props.entityType === 'item' && !props.item.iconUrl.startsWith('/emblem/')
      ? getSet19EmblemVisual(props.item.id, displayName)
      : null;

  const unitSlug = isUnit
    ? normalizeEntitySlug(item.id, 'unit') || encodeURIComponent(item.id)
    : '';
  const unitHref = isUnit ? `/units/${unitSlug}` : '';

  let frameClassName =
    'w-full h-full rounded-sm overflow-hidden bg-surface-lowest flex items-center justify-center';
  let frameStyle: React.CSSProperties | undefined;

  if (props.entityType === 'unit') {
    const costColor = getCostBorderColor(props.item.cost);
    if (isCost7) {
      frameClassName = cn(
        frameClassName,
        'border-2 cost-7-prismatic champion-cost-7'
      );
    } else {
      frameClassName = cn(frameClassName, 'border-2');
      frameStyle = { borderColor: costColor };
    }
  } else if (props.entityType === 'item') {
    frameClassName = cn(
      frameClassName,
      getItemBorderClass(props.item.filterCategory)
    );
  } else if (props.entityType === 'trait') {
    frameClassName = cn(frameClassName, 'border border-hairline-strong');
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

  const subCaption =
    props.entityType === 'augment'
      ? getAugmentCaption(props.item, isEn)
      : props.item.avgPlacement.toFixed(2);

  const subCaptionColorClass =
    props.entityType === 'augment'
      ? 'text-on-surface-subtle'
      : item.tier === 'S'
      ? 'text-secondary'
      : 'text-on-surface-muted';

  const cardSurfaceClass = cn(
    'w-full flex flex-col items-center gap-1.5 group rounded-sm border p-2 transition-colors duration-100',
    adminMode && isSelectedForAdmin
      ? 'bg-primary-container border-primary'
      : item.tier === 'S'
      ? 'bg-surface-container border-hairline-strong hover:border-primary hover:bg-surface-high'
      : 'bg-surface-container border-hairline hover:border-primary hover:bg-surface-high'
  );

  const tileBody = (
    <>
      <div className="relative w-12 h-12 shrink-0">
        {emblemVisual ? (
          <EmblemCompositeIcon
            emblemIdOrName={emblemVisual.id}
            fallbackName={displayName}
            iconUrl={item.iconUrl}
            size={48}
            roundedClassName="rounded-sm"
            className="!w-full !h-full"
          />
        ) : isTrait ? (
          <div className={frameClassName} style={frameStyle}>
            <TraitIcon
              iconUrl={item.iconUrl}
              name={displayName}
              size={30}
              variant="bare"
              tone="adaptive"
            />
          </div>
        ) : (
          <div className={frameClassName} style={frameStyle}>
            {!imgError && item.iconUrl ? (
              <Image
                src={item.iconUrl}
                alt={displayName}
                width={48}
                height={48}
                className="w-full h-full object-cover"
                unoptimized
                onError={() => setImgError(true)}
              />
            ) : (
              <span className="font-headline text-xs font-bold uppercase tracking-tight text-on-surface-muted select-none">
                {getMonogram(displayName)}
              </span>
            )}
          </div>
        )}

        {/* Unlockable Champion Lock Indicator (Top-Left) */}
        {isLockedUnit && (
          <span
            className="absolute -top-1.5 -left-1.5 z-10 w-4 h-4 rounded-sm bg-surface-lowest border border-hairline-strong text-secondary flex items-center justify-center pointer-events-none"
            aria-label={isEn ? 'Unlockable champion' : 'Tướng mở khóa'}
          >
            <Lock className="w-2.5 h-2.5" strokeWidth={2.25} aria-hidden="true" />
          </span>
        )}

        {/* 2-Slot Unit Indicator (e.g. Baron Nashor) OR 7-Cost Stamp (Top-Right) */}
        {isUnit && unitSlotsRequired > 1 ? (
          <span
            className={cn(
              'absolute -top-1.5 -right-1.5 z-10 px-1 py-px rounded-sm bg-surface-highest border font-mono text-[10px] font-bold leading-none tabular-nums pointer-events-none',
              isCost7
                ? 'border-cost-7 text-cost-7'
                : 'border-secondary text-secondary'
            )}
            aria-label={
              isEn
                ? `${unitSlotsRequired} board slots`
                : `Chiếm ${unitSlotsRequired} ô bàn cờ`
            }
          >
            {isEn ? `${unitSlotsRequired}x` : `${unitSlotsRequired}Ô`}
          </span>
        ) : isCost7 ? (
          <span
            className="absolute -top-1.5 -right-1.5 z-10 px-1 py-px rounded-sm bg-surface-lowest border border-cost-7 font-mono text-[10px] font-bold leading-none text-cost-7 tabular-nums pointer-events-none"
            aria-label="7g"
          >
            {isEn ? '7g' : '7V'}
          </span>
        ) : null}

        {/* Item Category Micro-Stamp when "All" filter is active */}
        {showItemCategoryPip &&
          props.entityType === 'item' &&
          props.item.filterCategory !== 'craftable' && (
            <span
              className={cn(
                'absolute -top-1.5 -right-1.5 z-10 px-1 py-px rounded-sm bg-surface-lowest border font-mono text-[9px] font-bold leading-none pointer-events-none',
                props.item.filterCategory === 'radiant_special' &&
                  'border-secondary text-secondary',
                props.item.filterCategory === 'artifact' &&
                  'border-tier-a text-tier-a',
                props.item.filterCategory === 'emblem' &&
                  'border-primary text-primary-text'
              )}
              aria-label={
                props.item.filterCategory === 'radiant_special'
                  ? isEn
                    ? 'Radiant or Special Item'
                    : 'Ánh Sáng & Đặc Biệt'
                  : props.item.filterCategory === 'artifact'
                  ? isEn
                    ? 'Artifact Item'
                    : 'Trang Bị Tạo Tác'
                  : isEn
                  ? 'Trait Emblem'
                  : 'Ấn Tộc Hệ'
              }
            >
              {props.item.filterCategory === 'radiant_special'
                ? 'ÁS'
                : props.item.filterCategory === 'artifact'
                ? 'ORN'
                : 'ẤN'}
            </span>
          )}

        {/* Augment Quest / Hero Stamps */}
        {props.entityType === 'augment' &&
          (props.item.category === 'prismatic_quest' ||
            props.item.isPrismaticQuest) && (
            <span
              className="absolute -top-1.5 -right-1.5 z-10 px-1 py-px rounded-sm bg-primary text-on-primary font-mono text-[10px] font-bold leading-none pointer-events-none"
              aria-label={isEn ? 'Prismatic Quest' : 'Nhiệm Vụ Kim Cương'}
            >
              Q
            </span>
          )}
        {props.entityType === 'augment' &&
          !(
            props.item.category === 'prismatic_quest' ||
            props.item.isPrismaticQuest
          ) &&
          (props.item.category === 'hero_augment' ||
            props.item.isHeroAugment) && (
            <span
              className="absolute -top-1.5 -right-1.5 z-10 px-1 py-px rounded-sm bg-tier-a text-on-tier-a font-mono text-[10px] font-bold leading-none pointer-events-none"
              aria-label={isEn ? 'Hero Augment' : 'Lõi Anh Hùng'}
            >
              H
            </span>
          )}

        {/* Unit #1 BiS Mini-Icon */}
        {isUnit && unitTopBis && (
          <div className="absolute -bottom-1 -right-1 z-10 w-[18px] h-[18px] rounded-sm overflow-hidden bg-surface-lowest border border-hairline-strong flex items-center justify-center pointer-events-none">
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
              <span className="font-mono text-[8px] font-bold uppercase text-on-surface-muted leading-none">
                {getMonogram(bisName).slice(0, 1)}
              </span>
            )}
          </div>
        )}
      </div>

      {/* 2-Line Clamped Localized Name */}
      <span className="line-clamp-2 min-h-[30px] w-full font-headline text-xs font-semibold leading-[1.25] text-center text-on-surface transition-colors duration-100 group-hover:text-primary-text">
        {displayName}
      </span>

      {/* Honest Telemetry / Stage Sub-Caption */}
      <span
        className={cn(
          'font-mono text-[11px] font-semibold tabular-nums leading-none',
          subCaptionColorClass
        )}
      >
        {subCaption}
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
        'w-[90px] sm:w-[94px] shrink-0 relative hover:z-20 focus-within:z-20',
        className
      )}
    >
      {adminMode ? (
        <button
          type="button"
          onClick={onAdminSelect}
          aria-pressed={isSelectedForAdmin}
          className={cn(cardSurfaceClass, 'cursor-pointer')}
        >
          {tileBody}
        </button>
      ) : isUnit ? (
        <Link
          href={unitHref}
          prefetch={true}
          onClick={() => tooltipCtx?.closeImmediately()}
          className={cn(cardSurfaceClass, 'cursor-pointer')}
        >
          {tileBody}
        </Link>
      ) : (
        <div className={cardSurfaceClass}>{tileBody}</div>
      )}
    </EntityTrigger>
  );
};

export default TierEntityTile;
