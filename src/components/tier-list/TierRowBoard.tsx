'use client';

import React from 'react';
import { SupportedLanguage } from '@/types/tft';
import { TIER_RANKS, TierRank } from '@/lib/tier-list/tier-data';
import { cn } from '@/lib/utils';

type SwimlaneKey = TierRank | 'SPECIAL';

interface SwimlaneSpec {
  glyph: string;
  stampBgClass: string;
  stampTextClass: string;
  subtitleVi: string;
  subtitleEn: string;
  laneBgClass: string;
}

const SWIMLANE_SPECS: Record<SwimlaneKey, SwimlaneSpec> = {
  S: {
    glyph: 'S',
    stampBgClass: 'bg-tier-s',
    stampTextClass: 'text-on-tier-s',
    subtitleVi: 'TOP META',
    subtitleEn: 'TOP META',
    laneBgClass: 'bg-surface-low',
  },
  A: {
    glyph: 'A',
    stampBgClass: 'bg-tier-a',
    stampTextClass: 'text-on-tier-a',
    subtitleVi: 'MẠNH',
    subtitleEn: 'STRONG',
    laneBgClass: 'bg-surface-low',
  },
  B: {
    glyph: 'B',
    stampBgClass: 'bg-tier-b',
    stampTextClass: 'text-on-tier-b',
    subtitleVi: 'ỔN ĐỊNH',
    subtitleEn: 'SOLID',
    laneBgClass: 'bg-surface-low',
  },
  C: {
    glyph: 'C',
    stampBgClass: 'bg-tier-c',
    stampTextClass: 'text-on-tier-c',
    subtitleVi: 'TÌNH HUỐNG',
    subtitleEn: 'SITUATIONAL',
    laneBgClass: 'bg-surface-low',
  },
  D: {
    glyph: 'D',
    stampBgClass: 'bg-tier-d',
    stampTextClass: 'text-on-tier-d',
    subtitleVi: 'YẾU',
    subtitleEn: 'NICHE',
    laneBgClass: 'bg-surface-low',
  },
  SPECIAL: {
    glyph: 'DỊ',
    stampBgClass: 'bg-tier-special',
    stampTextClass: 'text-on-tier-special',
    subtitleVi: 'BÀI DỊ',
    subtitleEn: 'SPECIAL',
    laneBgClass: 'bg-surface-low',
  },
};

export interface TierRowBoardProps<T> {
  groupedItems: Record<TierRank, T[]>;
  /** Optional SPECIAL / Off-Meta swimlane items (e.g., Spicy / SPECIAL comps) */
  specialItems?: T[];
  renderItem: (item: T) => React.ReactNode;
  language: SupportedLanguage;
  emptyMessageVi?: string;
  emptyMessageEn?: string;
  hideEmptyTiers?: boolean;
  trackClassName?: string;
  className?: string;
}

function getRowItemKey<T>(item: T, index: number): string | number {
  if (item && typeof item === 'object' && 'id' in item) {
    const maybeId = (item as { id?: unknown }).id;
    if (typeof maybeId === 'string' || typeof maybeId === 'number') {
      return maybeId;
    }
  }
  return index;
}

export function TierRowBoard<T>({
  groupedItems,
  specialItems,
  renderItem,
  language,
  emptyMessageVi = 'Chưa có mục nào ở hạng này.',
  emptyMessageEn = 'No items in this tier.',
  hideEmptyTiers = false,
  trackClassName,
  className,
}: TierRowBoardProps<T>) {
  const isEn = language === 'en';
  const emptyText = isEn ? emptyMessageEn : emptyMessageVi;

  const specialList = specialItems ?? [];
  const sdCount = TIER_RANKS.reduce(
    (acc, tier) => acc + (groupedItems[tier]?.length ?? 0),
    0
  );
  const totalCount = sdCount + specialList.length;

  if (hideEmptyTiers && totalCount === 0) {
    return (
      <div
        className={cn(
          'border border-hairline bg-surface-low rounded-sm px-4 py-10 text-center text-xs text-on-surface-muted',
          className
        )}
      >
        {emptyText}
      </div>
    );
  }

  const orderedLanes: Array<{ key: SwimlaneKey; items: T[] }> = [
    ...TIER_RANKS.map((tier) => ({
      key: tier as SwimlaneKey,
      items: groupedItems[tier] ?? [],
    })),
    ...(specialList.length > 0
      ? [{ key: 'SPECIAL' as SwimlaneKey, items: specialList }]
      : []),
  ];

  const visibleLanes = hideEmptyTiers
    ? orderedLanes.filter((lane) => lane.items.length > 0)
    : orderedLanes;

  return (
    <section
      aria-label={isEn ? 'S–D Tier Swimlanes' : 'Lưới xếp hạng S–D'}
      className={cn(
        'flex flex-col border border-hairline bg-surface-low divide-y divide-hairline rounded-sm',
        className
      )}
    >
      {visibleLanes.map(({ key, items }) => {
        const spec = SWIMLANE_SPECS[key];
        const subtitle = isEn ? spec.subtitleEn : spec.subtitleVi;
        const laneAriaLabel =
          key === 'SPECIAL'
            ? isEn
              ? `Special Tier (${items.length})`
              : `Hạng Đặc Biệt (${items.length})`
            : isEn
            ? `Tier ${key} (${items.length})`
            : `Hạng ${key} (${items.length})`;

        return (
          <div
            key={key}
            role="region"
            aria-label={laneAriaLabel}
            className={cn(
              'flex flex-col sm:flex-row items-stretch',
              spec.laneBgClass
            )}
          >
            {/* Left Tier Stamp Rail */}
            <div className="w-full sm:w-24 shrink-0 bg-surface-lowest border-b sm:border-b-0 sm:border-r border-hairline px-3 py-2.5 sm:p-3 flex sm:flex-col items-center justify-between sm:justify-start gap-1.5">
              <div className="flex sm:flex-col items-center gap-2 sm:gap-1.5">
                <span
                  className={cn(
                    'chamfer-tier inline-flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 font-mono font-bold tabular-nums leading-none tracking-tight select-none',
                    key === 'SPECIAL'
                      ? 'text-base sm:text-lg'
                      : 'text-xl sm:text-2xl',
                    spec.stampBgClass,
                    spec.stampTextClass
                  )}
                >
                  {spec.glyph}
                </span>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-on-surface-muted text-center leading-tight">
                  {subtitle}
                </span>
              </div>

              <span className="px-1.5 py-0.5 rounded-sm bg-surface-container border border-hairline font-mono text-[10px] font-semibold text-on-surface-subtle tabular-nums leading-none">
                {items.length}
              </span>
            </div>

            {/* Right Swimlane Tray */}
            <div
              className={cn(
                'flex-1 min-w-0 p-3 sm:p-4',
                items.length === 0
                  ? 'flex items-center'
                  : trackClassName ||
                      'flex flex-wrap gap-2.5 items-start content-start'
              )}
            >
              {items.length === 0 ? (
                <div className="w-full min-h-[44px] flex items-center text-xs text-on-surface-subtle px-1">
                  {emptyText}
                </div>
              ) : (
                items.map((item, idx) => (
                  <React.Fragment key={getRowItemKey(item, idx)}>
                    {renderItem(item)}
                  </React.Fragment>
                ))
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}

export default TierRowBoard;
