'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, ChevronDown, ChevronRight } from 'lucide-react';
import { SupportedLanguage, TierRating } from '@/types/tft';
import {
  MetaBalanceChange,
  MetaChangelogRelease,
  MetaTierShift,
} from '@/data/meta-changelog';
import {
  EntityResolverIndex,
  resolveItem,
  resolveTrait,
  resolveUnit,
} from '@/lib/adapters/entity-resolver';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { TierCrest } from '@/components/ui/TierCrest';
import { TraitIcon } from '@/components/ui/TraitIcon';
import { cn } from '@/lib/utils';

function normalizeShiftCrestTier(
  tier: TierRating
): Exclude<TierRating, 'Spicy'> | 'SPECIAL' {
  return tier === 'Spicy' ? 'SPECIAL' : tier;
}

function formatShiftTierLabel(tier: TierRating, isEn: boolean): string {
  if (tier === 'Spicy') {
    return isEn ? 'SPEC' : 'DỊ';
  }
  return tier;
}

export interface MetaChangelogStripProps {
  changelog: MetaChangelogRelease;
  resolverIndex: EntityResolverIndex;
  language: SupportedLanguage;
  activeShiftSignature?: string | null;
  onSelectCompName?: (compName: string) => void;
  onSelectShift?: (shift: MetaTierShift) => void;
}

/** Crisp directional shift glyph (zero emoji) */
const ShiftArrowBadge: React.FC<{ direction: 'up' | 'down' }> = ({
  direction,
}) => {
  const isUp = direction === 'up';
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center w-3.5 h-3.5 shrink-0',
        isUp ? 'text-delta-good' : 'text-delta-bad'
      )}
      aria-hidden="true"
    >
      <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
        {isUp ? (
          <path
            d="M2.5 7.5L6 3.5L9.5 7.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
        ) : (
          <path
            d="M2.5 4.5L6 8.5L9.5 4.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
        )}
      </svg>
    </span>
  );
};

/** Flat monospace balance tag (Buff / Nerf / Adjust) */
const BalanceTagBadge: React.FC<{
  type: MetaBalanceChange['changeType'];
  isEn: boolean;
}> = ({ type, isEn }) => {
  const spec =
    type === 'buff'
      ? {
          label: isEn ? 'BUFF' : 'TĂNG',
          className: 'text-delta-good bg-surface-container border-hairline',
        }
      : type === 'nerf'
        ? {
            label: isEn ? 'NERF' : 'GIẢM',
            className: 'text-delta-bad bg-surface-container border-hairline',
          }
        : {
            label: isEn ? 'REWORK' : 'ĐỔI',
            className:
              'text-secondary bg-secondary-container border-hairline-strong',
          };

  return (
    <span
      className={cn(
        'inline-flex items-center px-1.5 py-0.5 rounded-sm border font-mono text-[10px] font-bold uppercase tracking-wider shrink-0 tabular-nums leading-none',
        spec.className
      )}
    >
      {spec.label}
    </span>
  );
};

interface EntityMiniThumbProps {
  change: MetaBalanceChange;
  index: EntityResolverIndex;
  lang: SupportedLanguage;
}

const BalanceEntityChip: React.FC<EntityMiniThumbProps> = ({
  change,
  index,
  lang,
}) => {
  const [imgErr, setImgErr] = useState(false);

  const resolved = useMemo(() => {
    if (change.entityType === 'champion') {
      const u = resolveUnit(change.entityId, { index, lang });
      return {
        id: u?.id ?? change.entityId,
        name: u?.name ?? (lang === 'en' ? change.nameEn : change.nameVi),
        iconUrl: u?.iconUrl ?? '',
        triggerType: 'unit' as const,
      };
    }
    if (change.entityType === 'item') {
      const it = resolveItem(change.entityId, { index, lang });
      return {
        id: it?.id ?? change.entityId,
        name: it?.name ?? (lang === 'en' ? change.nameEn : change.nameVi),
        iconUrl: it?.iconUrl ?? '',
        triggerType: 'item' as const,
      };
    }
    const tr = resolveTrait(change.entityId, { index, lang });
    return {
      id: tr?.id ?? change.entityId,
      name: tr?.name ?? (lang === 'en' ? change.nameEn : change.nameVi),
      iconUrl: tr?.iconUrl ?? '',
      triggerType: 'trait' as const,
    };
  }, [change, index, lang]);

  return (
    <EntityTrigger
      type={resolved.triggerType}
      id={resolved.id}
      ariaLabel={resolved.name}
    >
      <span className="inline-flex items-center gap-1.5 pr-2 rounded-sm bg-surface-low hover:bg-surface-container border border-hairline transition-colors duration-100">
        <span className="w-6 h-6 overflow-hidden bg-surface-lowest border-r border-hairline shrink-0 flex items-center justify-center">
          {change.entityType === 'trait' ? (
            <TraitIcon
              iconUrl={resolved.iconUrl}
              name={resolved.name}
              size={20}
              variant="bare"
              tone="adaptive"
            />
          ) : !imgErr && resolved.iconUrl ? (
            <Image
              src={resolved.iconUrl}
              alt={resolved.name}
              width={24}
              height={24}
              className="w-full h-full object-cover"
              unoptimized
              onError={() => setImgErr(true)}
            />
          ) : (
            <span className="font-mono text-[10px] font-bold text-on-surface-muted">
              {resolved.name.slice(0, 2).toUpperCase()}
            </span>
          )}
        </span>
        <span className="text-xs font-semibold text-on-surface whitespace-nowrap">
          {resolved.name}
        </span>
      </span>
    </EntityTrigger>
  );
};

export const MetaChangelogStrip: React.FC<MetaChangelogStripProps> = ({
  changelog,
  resolverIndex,
  language,
  activeShiftSignature = null,
  onSelectCompName,
  onSelectShift,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const isEn = language === 'en';

  const previewShifts = changelog.tierShifts.slice(0, 3);
  const previewChanges = changelog.balanceChanges.slice(0, 2);

  const handleShiftSelect = (
    shift: MetaChangelogRelease['tierShifts'][number]
  ) => {
    if (onSelectShift) {
      onSelectShift(shift);
      return;
    }
    const shortTitle = (isEn ? shift.nameEn : shift.nameVi)
      .split('&')[0]
      .trim();
    onSelectCompName?.(shortTitle);
  };

  return (
    <section
      aria-label={isEn ? 'Meta Changelog' : 'Biến Động Meta'}
      className="bg-surface-low border border-hairline rounded-sm"
    >
      {/* Slim Single-Line Meta Changelog Ticker */}
      <div className="min-h-[38px] px-3 py-1 flex items-center justify-between gap-2 flex-nowrap">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1 overflow-hidden">
          <span className="font-mono text-[11px] font-semibold text-secondary shrink-0 whitespace-nowrap">
            <span className="sm:hidden">{isEn ? 'Patch:' : 'Meta:'}</span>
            <span className="hidden sm:inline">
              {isEn ? 'Patch Shifts:' : 'Biến động Patch:'}
            </span>
          </span>

          <span
            className="inline-block h-3.5 w-px bg-hairline shrink-0"
            aria-hidden="true"
          />

          {/* Reversible Shift Filter Chips */}
          <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-x-auto scrollbar-none pr-1">
            {previewShifts.map((shift, idx) => {
              const shortTitle = (isEn ? shift.nameEn : shift.nameVi)
                .split('&')[0]
                .trim();
              const isActive = activeShiftSignature === shift.compSignature;
              const isUp = shift.direction === 'up';
              return (
                <button
                  key={shift.compSignature}
                  type="button"
                  onClick={() => handleShiftSelect(shift)}
                  aria-pressed={isActive}
                  className={cn(
                    idx === 0
                      ? 'inline-flex'
                      : idx === 1
                        ? 'hidden md:inline-flex'
                        : 'hidden lg:inline-flex',
                    'items-center gap-1.5 h-7 px-2 rounded-sm border text-xs transition-colors duration-100 shrink-0 cursor-pointer',
                    isActive
                      ? 'bg-primary-container border-[var(--accent-solid)] text-on-surface'
                      : 'bg-surface-lowest border-hairline text-on-surface hover:bg-surface-container hover:border-hairline-strong'
                  )}
                  title={
                    isActive
                      ? isEn
                        ? 'Click again to clear filter'
                        : 'Bấm lần nữa để hủy lọc'
                      : isEn
                        ? shift.reasonEn
                        : shift.reasonVi
                  }
                >
                  <ShiftArrowBadge direction={shift.direction} />
                  <span
                    className={cn(
                      'font-semibold truncate',
                      idx === 0
                        ? 'max-w-[116px] sm:max-w-[136px]'
                        : 'max-w-[136px]'
                    )}
                  >
                    {shortTitle}
                  </span>
                  <span
                    className={cn(
                      'font-mono text-[11px] font-bold tabular-nums whitespace-nowrap shrink-0',
                      isActive
                        ? 'text-primary-text'
                        : isUp
                          ? 'text-delta-good'
                          : 'text-delta-bad'
                    )}
                  >
                    {formatShiftTierLabel(shift.fromTier, isEn)}→
                    {formatShiftTierLabel(shift.toTier, isEn)}
                  </span>
                </button>
              );
            })}

            {previewChanges.map((chg) => {
              const unitOrItem =
                chg.entityType === 'champion'
                  ? resolveUnit(chg.entityId, {
                      index: resolverIndex,
                      lang: language,
                    })
                  : chg.entityType === 'item'
                    ? resolveItem(chg.entityId, {
                        index: resolverIndex,
                        lang: language,
                      })
                    : null;
              const triggerType =
                chg.entityType === 'champion' ? 'unit' : chg.entityType;
              const label =
                unitOrItem?.name ?? (isEn ? chg.nameEn : chg.nameVi);
              return (
                <EntityTrigger
                  key={chg.id}
                  type={triggerType}
                  id={unitOrItem?.id ?? chg.entityId}
                  ariaLabel={label}
                >
                  <span className="hidden xl:inline-flex items-center gap-1.5 h-7 px-2 rounded-sm bg-surface-lowest border border-hairline hover:border-hairline-strong text-xs transition-colors duration-100 shrink-0 cursor-help">
                    <BalanceTagBadge type={chg.changeType} isEn={isEn} />
                    <span className="font-medium text-on-surface-muted truncate max-w-[96px]">
                      {label}
                    </span>
                  </span>
                </EntityTrigger>
              );
            })}
          </div>
        </div>

        {/* AI Meta Link + Expand Details Button */}
        <div className="flex items-center gap-1.5 shrink-0">
          <Link
            href="/ai-meta"
            prefetch={true}
            className="hidden sm:inline-flex items-center gap-1.5 h-7 px-2.5 rounded-sm bg-surface-lowest hover:bg-surface-container border border-hairline hover:border-hairline-strong text-xs font-semibold text-on-surface-muted hover:text-on-surface transition-colors duration-100 whitespace-nowrap"
            title={
              isEn
                ? 'Open AI Meta Insights (LightGBM)'
                : 'Mở phân tích AI Meta (LightGBM)'
            }
          >
            <span>AI Meta</span>
            <span className="font-mono text-[10px] font-bold text-primary-text">
              BETA
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-expanded={isOpen}
            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-sm bg-surface-container hover:bg-surface-high border border-hairline-strong text-xs font-semibold text-on-surface transition-colors duration-100 whitespace-nowrap cursor-pointer"
          >
            <span className="sm:hidden">
              {isOpen ? (isEn ? 'Hide' : 'Ẩn') : isEn ? 'Details' : 'Chi tiết'}
            </span>
            <span className="hidden sm:inline">
              {isOpen
                ? isEn
                  ? 'Collapse'
                  : 'Thu gọn'
                : isEn
                  ? 'Patch details'
                  : 'Xem chi tiết'}
            </span>
            <ChevronDown
              className={cn(
                'w-3.5 h-3.5 text-on-surface-muted transition-transform duration-100',
                isOpen && 'rotate-180 text-primary-text'
              )}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Expanded 2-Column Editorial Drawer (Flat Hairline Split) */}
      {isOpen && (
        <div className="border-t border-hairline bg-surface-lowest grid grid-cols-1 lg:grid-cols-12">
          {/* Left Column: Tier Shifts */}
          <div className="lg:col-span-6 p-3.5 sm:px-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-label text-xs font-semibold text-on-surface-muted">
                {isEn ? 'Composition tier shifts' : 'Thay đổi hạng đội hình'}
              </span>
              <span className="font-mono text-[11px] text-on-surface-subtle tabular-nums">
                {changelog.dateIso}
              </span>
            </div>

            <div className="divide-y divide-hairline">
              {changelog.tierShifts.map((shift) => {
                const displayName = isEn ? shift.nameEn : shift.nameVi;
                const reason = isEn ? shift.reasonEn : shift.reasonVi;
                const isActive = activeShiftSignature === shift.compSignature;
                return (
                  <div
                    key={shift.compSignature}
                    className="py-2 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <button
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => handleShiftSelect(shift)}
                        className={cn(
                          'text-xs font-semibold transition-colors duration-100 text-left truncate block max-w-full cursor-pointer',
                          isActive
                            ? 'text-primary-text underline underline-offset-4'
                            : 'text-on-surface hover:text-primary-text'
                        )}
                      >
                        {displayName}
                      </button>
                      <p className="text-xs text-on-surface-muted leading-snug">
                        {reason}
                      </p>
                    </div>

                    <div className="inline-flex items-center gap-1 shrink-0 pt-0.5">
                      <TierCrest
                        tier={normalizeShiftCrestTier(shift.fromTier)}
                        size="xs"
                      />
                      <ChevronRight
                        className="w-3 h-3 text-on-surface-subtle"
                        aria-hidden="true"
                      />
                      <TierCrest
                        tier={normalizeShiftCrestTier(shift.toTier)}
                        size="xs"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Notable Buffs & Nerfs */}
          <div className="lg:col-span-6 p-3.5 sm:px-4 border-t lg:border-t-0 lg:border-l border-hairline space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-xs font-semibold text-on-surface-muted">
                {isEn ? 'Notable balance changes' : 'Điều chỉnh cân bằng đáng chú ý'}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href="/ai-meta"
                  prefetch={true}
                  className="sm:hidden inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-surface-low border border-hairline text-xs font-semibold text-primary-text"
                >
                  <span>AI Meta</span>
                  <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                </Link>
                <span className="hidden sm:inline text-[11px] text-on-surface-subtle">
                  {isEn
                    ? 'Hover or tap entity for stats'
                    : 'Rê chuột / chạm xem chỉ số'}
                </span>
              </div>
            </div>

            <div className="divide-y divide-hairline">
              {changelog.balanceChanges.map((chg) => (
                <div
                  key={chg.id}
                  className="py-2 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2.5"
                >
                  <div className="flex items-center justify-between sm:justify-start gap-2 min-w-0">
                    <BalanceEntityChip
                      change={chg}
                      index={resolverIndex}
                      lang={language}
                    />
                    <span className="sm:hidden">
                      <BalanceTagBadge type={chg.changeType} isEn={isEn} />
                    </span>
                  </div>
                  <span className="text-xs text-on-surface-muted leading-snug line-clamp-2 sm:truncate sm:flex-1">
                    {isEn ? chg.summaryEn : chg.summaryVi}
                  </span>
                  <span className="hidden sm:inline-flex shrink-0">
                    <BalanceTagBadge type={chg.changeType} isEn={isEn} />
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default MetaChangelogStrip;
