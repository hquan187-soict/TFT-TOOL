'use client';

import React from 'react';
import { SupportedLanguage } from '@/types/tft';
import { TIER_RANKS, TierRank } from '@/lib/tier-list/tier-data';
import { TierCrest } from '@/components/ui/TierCrest';
import { cn } from '@/lib/utils';

type SwimlaneKey = TierRank | 'SPECIAL' | 'UNRANKED';

interface SwimlaneSpec {
  subtitleVi: string;
  subtitleEn: string;
}

const SWIMLANE_SPECS: Record<SwimlaneKey, SwimlaneSpec> = {
  S: {
    subtitleVi: 'Top meta',
    subtitleEn: 'Top meta',
  },
  A: {
    subtitleVi: 'Mạnh',
    subtitleEn: 'Strong',
  },
  B: {
    subtitleVi: 'Ổn định',
    subtitleEn: 'Solid',
  },
  C: {
    subtitleVi: 'Tình huống',
    subtitleEn: 'Situational',
  },
  D: {
    subtitleVi: 'Yếu',
    subtitleEn: 'Niche',
  },
  SPECIAL: {
    subtitleVi: 'Bài dị',
    subtitleEn: 'Special',
  },
  UNRANKED: {
    subtitleVi: 'Chưa có dữ liệu',
    subtitleEn: 'No data',
  },
};

export interface TierRowBoardProps<T> {
  groupedItems: Record<TierRank, T[]>;
  /** Optional SPECIAL / Off-Meta swimlane items (e.g., Spicy / SPECIAL comps) */
  specialItems?: T[];
  /** Optional items without ranked data or curated tier ("Chưa có dữ liệu") */
  unrankedItems?: T[];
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
  unrankedItems,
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
  const unrankedList = unrankedItems ?? [];
  const sdCount = TIER_RANKS.reduce(
    (acc, tier) => acc + (groupedItems[tier]?.length ?? 0),
    0
  );
  const totalCount = sdCount + specialList.length + unrankedList.length;

  if (hideEmptyTiers && totalCount === 0) {
    return (
      <div
        className={cn(
          'border border-hairline bg-surface-low rounded-lg px-4 py-10 text-center text-body-sm text-on-surface-muted',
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
    ...(unrankedList.length > 0
      ? [{ key: 'UNRANKED' as SwimlaneKey, items: unrankedList }]
      : []),
  ];

  const visibleLanes = hideEmptyTiers
    ? orderedLanes.filter((lane) => lane.items.length > 0)
    : orderedLanes;

  return (
    <section
      aria-label={isEn ? 'S–D Tier Swimlanes' : 'Lưới xếp hạng S–D'}
      className={cn(
        'station-paper divide-y divide-hairline',
        className
      )}
    >
      {visibleLanes.map(({ key, items }) => {
        const spec = SWIMLANE_SPECS[key];
        const subtitle = isEn ? spec.subtitleEn : spec.subtitleVi;
        const laneAriaLabel =
          key === 'UNRANKED'
            ? isEn
              ? `No data (${items.length})`
              : `Chưa có dữ liệu (${items.length})`
            : key === 'SPECIAL'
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
            className="flex gap-1 px-1 py-4 sm:px-3"
          >
            <div className="flex w-[5.6em] shrink-0 flex-col items-center gap-1 text-center text-caption">
              {key === 'UNRANKED' ? (
                <span className="w-10 h-10 rounded-full border border-hairline-strong bg-surface-lowest flex items-center justify-center tabular-nums text-xs font-bold text-on-surface-subtle">
                  {isEn ? 'NR' : 'CXH'}
                </span>
              ) : (
                <TierCrest tier={key} size="md" />
              )}
              <span className="flex flex-col gap-0.5">
                <span className="font-semibold text-on-surface">{subtitle}</span>
                <span className="tabular-nums text-on-surface-subtle">{items.length}</span>
              </span>
            </div>

            {/* Right Swimlane Tray */}
            <div
              className={cn(
                'flex-1 min-w-0',
                items.length === 0
                  ? 'flex items-center'
                  : trackClassName ||
                      'tier-stops'
              )}
            >
              {items.length === 0 ? (
                <div className="w-full min-h-[44px] flex items-center text-body-sm text-on-surface-subtle px-1">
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
