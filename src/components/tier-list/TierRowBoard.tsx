'use client';

import React from 'react';
import { SupportedLanguage } from '@/types/tft';
import { TIER_RANKS, TierRank } from '@/lib/tier-list/tier-data';
import { TierCrest } from '@/components/ui/TierCrest';
import { cn } from '@/lib/utils';

type SwimlaneKey = TierRank | 'SPECIAL';

interface SwimlaneSpec {
  subtitleVi: string;
  subtitleEn: string;
}

const SWIMLANE_SPECS: Record<SwimlaneKey, SwimlaneSpec> = {
  S: {
    subtitleVi: 'TOP META',
    subtitleEn: 'TOP META',
  },
  A: {
    subtitleVi: 'MẠNH',
    subtitleEn: 'STRONG',
  },
  B: {
    subtitleVi: 'ỔN ĐỊNH',
    subtitleEn: 'SOLID',
  },
  C: {
    subtitleVi: 'TÌNH HUỐNG',
    subtitleEn: 'SITUATIONAL',
  },
  D: {
    subtitleVi: 'YẾU',
    subtitleEn: 'NICHE',
  },
  SPECIAL: {
    subtitleVi: 'BÀI DỊ',
    subtitleEn: 'SPECIAL',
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
        'flex flex-col border border-hairline bg-surface-low divide-y divide-hairline overflow-hidden rounded-lg',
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
            className="flex flex-col items-stretch bg-surface-low sm:flex-row"
          >
            {/* Tier crest rail */}
            <div className="w-full sm:w-24 shrink-0 bg-surface-lowest border-b sm:border-b-0 sm:border-r border-hairline px-3 py-2.5 sm:p-3 flex sm:flex-col items-center justify-between sm:justify-start gap-1.5">
              <div className="flex sm:flex-col items-center gap-2 sm:gap-1.5">
                <TierCrest tier={key} size="lg" />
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
