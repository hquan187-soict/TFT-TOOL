'use client';

import React from 'react';
import { SupportedLanguage } from '@/types/tft';
import {
  TIER_RANKS,
  TierRank,
} from '@/lib/tier-list/tier-data';
import { TierCrest } from '@/components/ui/TierCrest';
import { cn } from '@/lib/utils';

const TIER_ACCENT_VAR: Record<TierRank, string> = {
  S: 'var(--tier-s)',
  A: 'var(--tier-a)',
  B: 'var(--tier-b)',
  C: 'var(--tier-c)',
  D: 'var(--tier-d)',
};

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
          'surface-card-flat px-4 py-10 text-center text-xs text-[var(--text-muted)]',
          className
        )}
      >
        {emptyText}
      </div>
    );
  }

  return (
    <div className={cn('space-y-3', className)}>
      {TIER_RANKS.map((tier) => {
        const items = groupedItems[tier] ?? [];
        if (hideEmptyTiers && items.length === 0) {
          return null;
        }

        return (
          <section
            key={tier}
            aria-label={isEn ? `Tier ${tier}` : `Hạng ${tier}`}
            className="flex items-stretch rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden"
          >
            {/* Dedicated Left Rail: 3px tier accent bar + centered TierCrest (lg) */}
            <div className="w-16 sm:w-[72px] shrink-0 relative flex flex-col items-center justify-center gap-1.5 py-3 bg-[var(--bg-surface)] border-r border-[var(--divider-hairline)]">
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-[3px]"
                style={{ backgroundColor: TIER_ACCENT_VAR[tier] }}
              />
              <TierCrest tier={tier} size="lg" />
              <span
                className="text-[10px] font-mono font-semibold tabular-nums text-[var(--text-muted)] leading-none"
                aria-label={isEn ? `${items.length} entries` : `${items.length} mục`}
              >
                {items.length}
              </span>
            </div>

            {/* Neutral Matte Right Tray (zero rainbow background wash) */}
            <div
              className={cn(
                'flex-1 min-w-0 p-3 sm:p-3.5 bg-[var(--bg-surface)]',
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
          </section>
        );
      })}
    </div>
  );
}

export default TierRowBoard;
