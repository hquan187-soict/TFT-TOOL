'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, ChevronDown, ChevronRight, Clock3 } from 'lucide-react';
import type {
  DailyTier,
  PatchChange,
  PatchRelease,
  SupportedLanguage,
  TierRating,
} from '@/types/tft';
import type { DailyTierShiftItem } from '@/lib/meta/daily-tier-list';
import type { TooltipEntityType } from '@/contexts/EntityTooltipContext';
import {
  type EntityResolverIndex,
  resolveAugment,
  resolveItem,
  resolveTrait,
  resolveUnit,
} from '@/lib/adapters/entity-resolver';
import { TierCrest } from '@/components/ui/TierCrest';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { cn, getCostBorderColor } from '@/lib/utils';

function mapDailyTierToCrest(tier: DailyTier): Exclude<TierRating, 'Spicy'> | 'SPECIAL' {
  return tier === 'Peak' ? 'SPECIAL' : tier;
}

export interface MetaChangelogStripProps {
  children: React.ReactNode;
  facts: React.ReactNode;
  shifts: DailyTierShiftItem[];
  listDate?: string | null;
  language: SupportedLanguage;
  activeShiftSignature?: string | null;
  onSelectShift?: (shift: DailyTierShiftItem) => void;
  /** Official releases for the active set, oldest first (from getPatchReleases). */
  releases?: PatchRelease[];
  resolverIndex?: EntityResolverIndex;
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

export const MetaChangelogStrip: React.FC<MetaChangelogStripProps> = ({
  children,
  facts,
  shifts,
  listDate,
  language,
  activeShiftSignature = null,
  onSelectShift,
  releases = [],
  resolverIndex,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const isEn = language === 'en';
  const currentRelease = releases.at(-1);
  const [selectedLabel, setSelectedLabel] = useState(currentRelease?.label);
  const selectedRelease =
    releases.find((r) => r.label === selectedLabel) ?? currentRelease;
  const isCurrentSelected = selectedRelease?.label === currentRelease?.label;

  const currentSummary = currentRelease
    ? summarizeRelease(currentRelease, isEn)
    : '';

  const previewShifts = shifts.slice(0, 3);
  const dateLabel = listDate
    ? new Date(listDate).toLocaleDateString(isEn ? 'en-US' : 'vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
      })
    : null;

  const detailsButton = (
    <button
      type="button"
      onClick={() => setIsOpen((prev) => !prev)}
      aria-expanded={isOpen}
      className="inline-flex items-center gap-1 whitespace-nowrap font-bold hover:underline"
    >
      {isOpen ? (isEn ? 'Collapse' : 'Thu gọn') : isEn ? 'Patch details' : 'Xem chi tiết'}
      <ChevronDown size={15} className={cn(isOpen && 'rotate-180')} aria-hidden />
    </button>
  );

  return (
    <>
      <div className="meta-station">
        {children}
        {previewShifts.length > 0 && (
          <section className="departures" aria-label={isEn ? 'Meta Changelog' : 'Biến động bản'}>
            <header>
              <h2 className="flex items-center gap-1.5">
                <Clock3 size={20} aria-hidden />
                {isEn ? 'Patch shifts' : 'Biến động bản'}
              </h2>
              <span>{currentRelease?.label}</span>
              {detailsButton}
            </header>
            {previewShifts.map((shift) => {
              const name = isEn ? shift.nameEn : shift.nameVi;
              const active = shift.compSignature === activeShiftSignature;
              return (
                <button
                  type="button"
                  key={shift.compSignature}
                  onClick={() => onSelectShift?.(shift)}
                  aria-pressed={active}
                  title={active
                    ? isEn ? 'Click again to clear filter' : 'Bấm lần nữa để hủy lọc'
                    : `${name}: ${shift.fromTier} → ${shift.toTier}`}
                >
                  <ShiftArrowBadge direction={shift.direction} />
                  {name}
                  <b className="ml-auto whitespace-nowrap">{shift.fromTier} → {shift.toTier}</b>
                </button>
              );
            })}
          </section>
        )}
      </div>
      {isOpen && (
        <div className="border-b border-hairline py-3 space-y-3">
          {releases.length > 0 && (
            <div
              role="tablist"
              aria-label={isEn ? 'Patch versions' : 'Phiên bản'}
              className="flex items-center gap-1.5 overflow-x-auto scrollbar-none"
            >
              {[...releases].reverse().map((release) => {
                const isSelected = release.label === selectedRelease?.label;
                return (
                  <button
                    key={release.label}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedLabel(release.label)}
                    className={cn(
                      'inline-flex items-center gap-1.5 h-8 md:h-7 px-2.5 rounded-sm border text-xs whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-100',
                      isSelected
                        ? 'bg-surface-container border-hairline-strong text-on-surface'
                        : 'bg-surface-low border-hairline text-on-surface-muted hover:text-on-surface hover:border-hairline-strong'
                    )}
                  >
                    <span className="font-bold tabular-nums">{release.label}</span>
                    <span className="text-caption tabular-nums text-on-surface-subtle">
                      {formatReleaseDate(release.publishedDate)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {isCurrentSelected && shifts.length > 0 && (
          <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-xs font-semibold text-on-surface-muted">
              {isEn ? 'Daily tier shifts' : 'Thay đổi hạng đội hình'}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              {dateLabel && (
                <span className="tabular-nums text-caption text-on-surface-subtle">
                  {dateLabel}
                </span>
              )}
            </div>
          </div>

          <div className="divide-y divide-hairline">
            {shifts.map((shift) => {
              const displayName = isEn ? shift.nameEn : shift.nameVi;
              const isActive = activeShiftSignature === shift.compSignature;
              return (
                <div
                  key={shift.compSignature}
                  className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onSelectShift?.(shift)}
                    className={cn(
                      'text-xs font-semibold transition-colors duration-100 text-left block max-w-full cursor-pointer',
                      isActive
                        ? 'text-on-surface underline underline-offset-4'
                        : 'text-on-surface hover:underline underline-offset-4'
                    )}
                  >
                    {displayName}
                  </button>

                  <div className="inline-flex items-center gap-1 shrink-0">
                    <TierCrest
                      tier={mapDailyTierToCrest(shift.fromTier)}
                      size="xs"
                    />
                    <ChevronRight
                      className="w-3 h-3 text-on-surface-subtle"
                      aria-hidden="true"
                    />
                    <TierCrest
                      tier={mapDailyTierToCrest(shift.toTier)}
                      size="xs"
                    />
                  </div>
                </div>
              );
            })}
          </div>
          </div>
          )}

          {selectedRelease && (
            <PatchBalanceTable
              release={selectedRelease}
              isEn={isEn}
              resolverIndex={resolverIndex}
            />
          )}
        </div>
      )}
      <div className="meta-facts">
        <span>{facts}</span>
        {currentRelease && !previewShifts.length && detailsButton}
        {currentSummary && <span>{currentSummary}</span>}
        <Link href="/ai-meta" prefetch title={isEn ? 'Open AI Meta Insights (LightGBM)' : 'Mở phân tích AI Meta (LightGBM)'}
          className="inline-flex items-center gap-1 text-accent-primary hover:underline">
          AI Meta BETA <ArrowUpRight size={14} aria-hidden />
        </Link>
      </div>
    </>
  );
};


// ─── Balance changes (official Riot patch notes) ───────────────────────────────

const GROUP_ORDER = ['trait', 'champion', 'augment', 'item', 'system'] as const;

function formatReleaseDate(isoDate: string): string {
  const [, month, day] = isoDate.split('-');
  return day && month ? `${day}/${month}` : isoDate;
}

function groupKey(change: PatchChange): string {
  return change.category === 'champion' && change.unitCost
    ? `champion-${change.unitCost}`
    : change.category;
}

function groupLabel(key: string, isEn: boolean): string {
  if (key.startsWith('champion-')) {
    const cost = key.slice('champion-'.length);
    return isEn ? `${cost}-cost champions` : `Tướng ${cost} vàng`;
  }
  const labels: Record<string, [string, string]> = {
    trait: ['Traits', 'Tộc hệ'],
    champion: ['Champions', 'Tướng'],
    augment: ['Augments', 'Lõi nâng cấp'],
    item: ['Items', 'Trang bị'],
    system: ['System', 'Hệ thống'],
  };
  const [en, vi] = labels[key] ?? [key, key];
  return isEn ? en : vi;
}

/** "12 tướng · 5 tộc hệ · 2 lõi · 2 trang bị", counted by distinct entity. */
function summarizeRelease(release: PatchRelease, isEn: boolean): string {
  const names: Record<string, [string, string]> = {
    champion: ['champions', 'tướng'],
    trait: ['traits', 'tộc hệ'],
    augment: ['augments', 'lõi'],
    item: ['items', 'trang bị'],
  };
  return Object.entries(names)
    .map(([category, [en, vi]]) => {
      const count = new Set(
        release.changes
          .filter((c) => c.category === category)
          .map((c) => c.entityId ?? c.entityNameEn)
      ).size;
      return count > 0 ? `${count} ${isEn ? en : vi}` : '';
    })
    .filter(Boolean)
    .join(' · ');
}

interface ResolvedChangeEntity {
  name: string;
  iconUrl?: string;
  cost?: number;
  tooltipType?: TooltipEntityType;
}

function resolveChangeEntity(
  change: PatchChange,
  isEn: boolean,
  index?: EntityResolverIndex
): ResolvedChangeEntity {
  const fallback: ResolvedChangeEntity = { name: change.entityNameEn };
  if (!change.entityId) return fallback;
  const options = { index, lang: isEn ? ('en' as const) : ('vi' as const) };
  switch (change.category) {
    case 'champion': {
      const unit = resolveUnit(change.entityId, options);
      return unit
        ? { name: unit.name, iconUrl: unit.iconUrl, cost: unit.cost, tooltipType: 'unit' }
        : fallback;
    }
    case 'trait': {
      const trait = resolveTrait(change.entityId, options);
      return trait ? { name: trait.name, iconUrl: trait.iconUrl, tooltipType: 'trait' } : fallback;
    }
    case 'item': {
      const item = resolveItem(change.entityId, options);
      return item ? { name: item.name, iconUrl: item.iconUrl, tooltipType: 'item' } : fallback;
    }
    case 'augment': {
      const augment = resolveAugment(change.entityId, options);
      return augment
        ? { name: augment.name, iconUrl: augment.iconUrl, tooltipType: 'augment' }
        : fallback;
    }
    default:
      return fallback;
  }
}

const DirectionMark: React.FC<{ direction: PatchChange['direction']; isEn: boolean }> = ({
  direction,
  isEn,
}) => {
  const label =
    direction === 'buff'
      ? isEn ? 'Buff' : 'Tăng'
      : direction === 'nerf'
        ? isEn ? 'Nerf' : 'Giảm'
        : isEn ? 'Adjusted' : 'Điều chỉnh';
  return (
    <span className="inline-flex items-center justify-center w-3.5 shrink-0" title={label}>
      <span className="sr-only">{label}</span>
      {direction === 'adjust' ? (
        <span className="block w-2 h-px bg-on-surface-subtle" aria-hidden="true" />
      ) : (
        <ShiftArrowBadge direction={direction === 'buff' ? 'up' : 'down'} />
      )}
    </span>
  );
};

const PatchBalanceTable: React.FC<{
  release: PatchRelease;
  isEn: boolean;
  resolverIndex?: EntityResolverIndex;
}> = ({ release, isEn, resolverIndex }) => {
  const groups = new Map<string, PatchChange[]>();
  for (const change of release.changes) {
    const key = groupKey(change);
    groups.set(key, [...(groups.get(key) ?? []), change]);
  }
  const orderedKeys = [...groups.keys()].sort((a, b) => {
    const rank = (k: string) => GROUP_ORDER.indexOf(k.split('-')[0] as (typeof GROUP_ORDER)[number]);
    return rank(a) - rank(b) || a.localeCompare(b);
  });

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="font-label text-xs font-semibold text-on-surface-muted">
          {isEn ? 'Balance changes' : 'Thay đổi cân bằng'}
        </span>
        <span className="text-caption tabular-nums text-on-surface-subtle">
          {release.label} · {formatReleaseDate(release.publishedDate)}
        </span>
      </div>

      {release.changes.length === 0 ? (
        <p className="text-xs text-on-surface-muted">
          {release.label === release.basePatch && release.basePatch.endsWith('.1')
            ? isEn
            ? 'Set launch patch: no balance changes against a previous patch.'
            : 'Bản ra mắt mùa: không có thay đổi cân bằng so với bản trước.'
            : isEn ? "Couldn't read this patch's changes." : 'Chưa đọc được thay đổi của bản này.'}
        </p>
      ) : (
        orderedKeys.map((key) => {
          const changes = groups.get(key) ?? [];
          return (
            <details key={key} open className="group rounded-md border border-hairline bg-surface-low">
              <summary className="flex items-center justify-between gap-2 h-8 px-2.5 cursor-pointer list-none select-none">
                <span className="text-xs font-semibold text-on-surface">
                  {groupLabel(key, isEn)}
                </span>
                <span className="inline-flex items-center gap-1.5 text-caption tabular-nums text-on-surface-subtle">
                  {changes.length}
                  <ChevronDown
                    className="w-3.5 h-3.5 transition-transform duration-100 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </span>
              </summary>
              <ul className="divide-y divide-hairline border-t border-hairline">
                {changes.map((change) => (
                  <PatchChangeRow
                    key={change.id}
                    change={change}
                    isEn={isEn}
                    resolverIndex={resolverIndex}
                  />
                ))}
              </ul>
            </details>
          );
        })
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-caption text-on-surface-subtle">
        <a
          href={release.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 hover:text-on-surface underline-offset-4 hover:underline"
        >
          {isEn ? 'Source: Riot Games patch notes' : 'Nguồn: Riot Games — Ghi chú bản cập nhật'}
          <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
        </a>
        {release.bugFixCount > 0 && (
          <span className="tabular-nums">
            +{release.bugFixCount} {isEn ? 'bug fixes' : 'sửa lỗi'}
          </span>
        )}
      </div>
    </div>
  );
};

const PatchChangeRow: React.FC<{
  change: PatchChange;
  isEn: boolean;
  resolverIndex?: EntityResolverIndex;
}> = ({ change, isEn, resolverIndex }) => {
  const entity = resolveChangeEntity(change, isEn, resolverIndex);
  const valueTone =
    change.direction === 'buff'
      ? 'text-delta-good'
      : change.direction === 'nerf'
        ? 'text-delta-bad'
        : 'text-on-surface';
  const nameNode = (
    <span className="inline-flex items-center gap-1.5 min-w-0">
      {entity.iconUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={entity.iconUrl}
          alt=""
          width={20}
          height={20}
          loading="lazy"
          className={cn('w-5 h-5 shrink-0 object-cover', entity.cost ? 'rounded-xs border-2' : 'rounded-xs')}
          style={entity.cost ? { borderColor: getCostBorderColor(entity.cost) } : undefined}
        />
      )}
      <span className="text-xs font-semibold text-on-surface [overflow-wrap:anywhere]">{entity.name}</span>
    </span>
  );

  return (
    <li className="flex items-center gap-2 min-h-8 px-2.5 py-1">
      <DirectionMark direction={change.direction} isEn={isEn} />
      {/* Name and stat stack on phones so the stat label stays readable. */}
      <span className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-2">
        <span className="sm:w-[35%] min-w-0 shrink-0">
          {entity.tooltipType && change.entityId ? (
            <EntityTrigger type={entity.tooltipType} id={change.entityId} className="inline-flex items-center min-w-0 max-w-full align-middle">
              {nameNode}
            </EntityTrigger>
          ) : (
            nameNode
          )}
        </span>
        <span className="flex-1 min-w-0 text-xs text-on-surface-muted [overflow-wrap:anywhere] pl-[26px] sm:pl-0" title={change.statLabelEn}>
          {isEn ? change.statLabelEn : change.statLabelVi}
        </span>
      </span>
      <span className="max-w-[38%] text-xs tabular-nums text-right [overflow-wrap:anywhere]">
        {change.before ? (
          <>
            <span className="text-on-surface-subtle">{change.before}</span>
            <span className="text-on-surface-subtle" aria-hidden="true"> → </span>
            <span className={cn('font-semibold', valueTone)}>{change.after}</span>
          </>
        ) : (
          <span className={cn('font-semibold', valueTone)}>{change.after}</span>
        )}
      </span>
    </li>
  );
};

export default MetaChangelogStrip;
