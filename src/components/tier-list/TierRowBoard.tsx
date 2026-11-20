'use client';

import React from 'react';
import { SupportedLanguage } from '@/types/tft';
import {
  TIER_RANKS,
  TierRank,
  getTierFrameClasses,
} from '@/lib/tier-list/tier-data';
import { cn } from '@/lib/utils';

export interface TierRowBoardProps<T> {
  groupedItems: Record<TierRank, T[]>;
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

  const totalCount = TIER_RANKS.reduce(
    (acc, tier) => acc + (groupedItems[tier]?.length ?? 0),
    0
  );

  if (hideEmptyTiers && totalCount === 0) {
    return (
      <div
        className={cn(
          'surface-card px-4 py-10 text-center text-xs text-[var(--text-muted)]',
          className
        )}
      >
        {emptyText}
      </div>
    );
  }

  return (
    <div className={cn('pt-2 pl-2 space-y-4', className)}>
      {TIER_RANKS.map((tier) => {
        const items = groupedItems[tier] ?? [];
        if (hideEmptyTiers && items.length === 0) {
          return null;
        }

        const { frameClass, bannerClass, badgeClass } =
          getTierFrameClasses(tier);

        return (
          <section
            key={tier}
            aria-label={isEn ? `Tier ${tier}` : `Hạng ${tier}`}
            className="relative"
          >
            {/* Overlapping Top-Left Circular Tier Badge (outside overflow-hidden) */}
            <div
              aria-hidden="true"
              className={cn(
                'absolute -top-2 -left-2 z-10 w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center font-black text-sm sm:text-base leading-none tracking-tight border-2 border-[var(--bg-page)] select-none pointer-events-none',
                badgeClass
              )}
            >
              {tier}
            </div>

            {/* Clipped 1.5px Glowing Rounded-2xl Frame */}
            <div className={cn('rounded-2xl overflow-hidden', frameClass)}>
              {/* Top Gradient Banner Header */}
              <div
                className={cn(
                  'flex items-center justify-between gap-2 pl-8 sm:pl-9 pr-3.5 py-2',
                  bannerClass
                )}
              >
                <span className="text-xs sm:text-[13px] font-black uppercase tracking-wider leading-none">
                  {`${tier} TIER`}
                </span>
                <span className="inline-flex items-center justify-center min-w-[28px] px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums leading-tight bg-[var(--bg-slot)]/90 text-[var(--text-primary)] border border-[var(--border-subtle)] shrink-0">
                  {items.length}
                </span>
              </div>

              {/* Content Track */}
              <div
                className={cn(
                  'p-3.5',
                  items.length === 0
                    ? 'flex items-center'
                    : trackClassName ||
                        'flex flex-wrap gap-3 items-start content-start'
                )}
              >
                {items.length === 0 ? (
                  <div className="w-full min-h-[44px] flex items-center text-xs text-[var(--text-muted)] px-1">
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
          </section>
        );
      })}
    </div>
  );
}

export default TierRowBoard;
