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

interface TierFrameSpec {
  borderClass: string;
  labelTextClass: string;
  headerWashClass: string;
  headerHairlineClass: string;
}

const TIER_FRAME_SPECS: Record<TierRank, TierFrameSpec> = {
  S: {
    borderClass:
      'border-[rgba(180,118,28,0.42)] dark:border-[rgba(229,169,76,0.38)]',
    labelTextClass: 'text-[#9A6112] dark:text-[#E5A94C]',
    headerWashClass:
      'bg-gradient-to-r from-[rgba(180,118,28,0.08)] via-[rgba(180,118,28,0.02)] to-transparent dark:from-[rgba(229,169,76,0.10)] dark:via-[rgba(229,169,76,0.03)]',
    headerHairlineClass:
      'bg-gradient-to-r from-[rgba(180,118,28,0.34)] via-[rgba(180,118,28,0.11)] to-transparent dark:from-[rgba(229,169,76,0.34)] dark:via-[rgba(229,169,76,0.10)]',
  },
  A: {
    borderClass:
      'border-[rgba(185,98,36,0.34)] dark:border-[rgba(217,138,70,0.30)]',
    labelTextClass: 'text-[#A3511B] dark:text-[#D98A46]',
    headerWashClass:
      'bg-gradient-to-r from-[rgba(185,98,36,0.07)] via-[rgba(185,98,36,0.02)] to-transparent dark:from-[rgba(217,138,70,0.08)] dark:via-[rgba(217,138,70,0.02)]',
    headerHairlineClass:
      'bg-gradient-to-r from-[rgba(185,98,36,0.28)] via-[rgba(185,98,36,0.09)] to-transparent dark:from-[rgba(217,138,70,0.28)] dark:via-[rgba(217,138,70,0.08)]',
  },
  B: {
    borderClass:
      'border-[rgba(161,124,24,0.30)] dark:border-[rgba(201,172,71,0.26)]',
    labelTextClass: 'text-[#8A6910] dark:text-[#C9AC47]',
    headerWashClass:
      'bg-gradient-to-r from-[rgba(161,124,24,0.07)] via-[rgba(161,124,24,0.02)] to-transparent dark:from-[rgba(201,172,71,0.08)] dark:via-[rgba(201,172,71,0.02)]',
    headerHairlineClass:
      'bg-gradient-to-r from-[rgba(161,124,24,0.25)] via-[rgba(161,124,24,0.08)] to-transparent dark:from-[rgba(201,172,71,0.24)] dark:via-[rgba(201,172,71,0.07)]',
  },
  C: {
    borderClass:
      'border-[rgba(15,118,110,0.28)] dark:border-[rgba(79,168,134,0.24)]',
    labelTextClass: 'text-[#0F766E] dark:text-[#4FA886]',
    headerWashClass:
      'bg-gradient-to-r from-[rgba(15,118,110,0.06)] via-[rgba(15,118,110,0.015)] to-transparent dark:from-[rgba(79,168,134,0.07)] dark:via-[rgba(79,168,134,0.02)]',
    headerHairlineClass:
      'bg-gradient-to-r from-[rgba(15,118,110,0.24)] via-[rgba(15,118,110,0.08)] to-transparent dark:from-[rgba(79,168,134,0.22)] dark:via-[rgba(79,168,134,0.06)]',
  },
  D: {
    borderClass:
      'border-[rgba(82,82,91,0.24)] dark:border-[rgba(120,128,140,0.18)]',
    labelTextClass: 'text-[#52525B] dark:text-[#8E96A4]',
    headerWashClass:
      'bg-gradient-to-r from-[rgba(82,82,91,0.05)] via-[rgba(82,82,91,0.015)] to-transparent dark:from-[rgba(120,128,140,0.06)] dark:via-[rgba(120,128,140,0.015)]',
    headerHairlineClass:
      'bg-gradient-to-r from-[rgba(82,82,91,0.20)] via-[rgba(82,82,91,0.06)] to-transparent dark:from-[rgba(120,128,140,0.18)] dark:via-[rgba(120,128,140,0.05)]',
  },
};

const CelestialCornerFiligree: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    width={18}
    height={18}
    viewBox="0 0 18 18"
    fill="none"
    aria-hidden="true"
    className={cn('pointer-events-none select-none', className)}
  >
    <path
      d="M1.5 2.5 H12.5 L15.5 5.5 V16.5"
      stroke="currentColor"
      strokeWidth="1"
      strokeOpacity="0.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M5.5 5.2 H10.2 M12.8 7.8 V12.5"
      stroke="currentColor"
      strokeWidth="0.75"
      strokeOpacity="0.35"
      strokeLinecap="round"
    />
    <path
      d="M12.2 3.2 L12.95 5.05 L14.8 5.8 L12.95 6.55 L12.2 8.4 L11.45 6.55 L9.6 5.8 L11.45 5.05 Z"
      fill="currentColor"
      fillOpacity="0.85"
    />
    <circle cx="2.2" cy="2.5" r="0.85" fill="currentColor" fillOpacity="0.55" />
    <circle cx="15.5" cy="15.8" r="0.85" fill="currentColor" fillOpacity="0.55" />
  </svg>
);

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
        const frame = TIER_FRAME_SPECS[tier];

        return (
          <section
            key={tier}
            aria-label={isEn ? `Tier ${tier}` : `Hạng ${tier}`}
            className={cn(
              'flex items-stretch rounded-xl border bg-[var(--bg-surface)] overflow-hidden',
              'shadow-[inset_0_1px_0_rgba(255,255,255,0.72)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]',
              frame.borderClass
            )}
          >
            {/* Dedicated Left Rail: 3px tier accent bar + centered TierCrest (lg 54x54px) */}
            <div className="w-[74px] sm:w-[88px] shrink-0 relative flex flex-col items-center justify-center py-3 pl-1 bg-[var(--bg-surface)] border-r border-[var(--divider-hairline)]">
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-[3px]"
                style={{ backgroundColor: TIER_ACCENT_VAR[tier] }}
              />
              <TierCrest tier={tier} size="lg" />
            </div>

            {/* Right Column: Tapering Metallic Header + Neutral Matte Item Tray */}
            <div className="flex-1 min-w-0 flex flex-col bg-[var(--bg-surface)]">
              <div
                className={cn(
                  'relative px-3 sm:px-3.5 py-1.5 flex items-center justify-between gap-2',
                  frame.headerWashClass
                )}
              >
                <span
                  className={cn(
                    'text-[10px] font-mono font-bold uppercase tracking-[0.14em] tabular-nums leading-none',
                    frame.labelTextClass
                  )}
                  aria-label={
                    isEn
                      ? `Tier ${tier}, ${items.length} entries`
                      : `Hạng ${tier}, ${items.length} mục`
                  }
                >
                  {tier} TIER · {items.length}
                </span>

                <CelestialCornerFiligree
                  className={cn('shrink-0 opacity-80', frame.labelTextClass)}
                />

                <span
                  aria-hidden="true"
                  className={cn(
                    'pointer-events-none absolute inset-x-0 bottom-0 h-px',
                    frame.headerHairlineClass
                  )}
                />
              </div>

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
            </div>
          </section>
        );
      })}
    </div>
  );
}

export default TierRowBoard;
