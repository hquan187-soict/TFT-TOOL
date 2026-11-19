'use client';

import React from 'react';
import { SupportedLanguage } from '@/types/tft';
import {
  TIER_RANKS,
  TierRank,
  getTierColorVars,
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
    <div className={cn('space-y-2', className)}>
      {TIER_RANKS.map((tier) => {
        const items = groupedItems[tier] ?? [];
        if (hideEmptyTiers && items.length === 0) {
          return null;
        }

        const { color, bg } = getTierColorVars(tier);

        return (
          <section
            key={tier}
            aria-label={isEn ? `Tier ${tier}` : `Hạng ${tier}`}
            className="surface-card overflow-hidden flex items-stretch min-h-[68px]"
          >
            {/* Left Pastel Tier Rail */}
            <div
              className="w-14 sm:w-16 shrink-0 flex flex-col items-center justify-center gap-0.5 border-r border-[var(--border-subtle)] select-none py-2"
              style={{ backgroundColor: bg }}
            >
              <span
                className="text-xl font-black leading-none tracking-tight"
                style={{ color }}
              >
                {tier}
              </span>
              <span className="text-[11px] font-semibold tabular-nums leading-none text-[var(--text-secondary)]">
                {items.length}
              </span>
            </div>

            {/* Right Dense Track */}
            <div
              className={cn(
                'flex-1 min-w-0 p-2.5 sm:p-3',
                items.length === 0
                  ? 'flex items-center'
                  : trackClassName || 'flex flex-wrap gap-2 items-start content-start'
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
          </section>
        );
      })}
    </div>
  );
}

export default TierRowBoard;
