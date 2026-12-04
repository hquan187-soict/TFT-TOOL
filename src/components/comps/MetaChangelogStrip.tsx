'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, ChevronDown, ChevronRight } from 'lucide-react';
import type { DailyTier, SupportedLanguage, TierRating } from '@/types/tft';
import type { DailyTierShiftItem } from '@/lib/meta/daily-tier-list';
import { TierCrest } from '@/components/ui/TierCrest';
import { cn } from '@/lib/utils';

function mapDailyTierToCrest(tier: DailyTier): Exclude<TierRating, 'Spicy'> | 'SPECIAL' {
  return tier === 'Peak' ? 'SPECIAL' : tier;
}

export interface MetaChangelogStripProps {
  shifts: DailyTierShiftItem[];
  listDate?: string | null;
  language: SupportedLanguage;
  activeShiftSignature?: string | null;
  onSelectShift?: (shift: DailyTierShiftItem) => void;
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
  shifts,
  listDate,
  language,
  activeShiftSignature = null,
  onSelectShift,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const isEn = language === 'en';

  if (shifts.length === 0) {
    return null;
  }

  const previewShifts = shifts.slice(0, 3);
  const dateLabel = listDate
    ? new Date(listDate).toLocaleDateString(isEn ? 'en-US' : 'vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
      })
    : null;

  return (
    <section
      aria-label={isEn ? 'Meta Changelog' : 'Biến động bản'}
      className="bg-surface-low border border-hairline rounded-sm"
    >
      {/* Slim Single-Line Meta Changelog Ticker */}
      <div className="min-h-[38px] px-3 py-1 flex items-center justify-between gap-2 flex-nowrap">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1 overflow-hidden">
          <span className="text-caption font-semibold text-on-surface-muted shrink-0 whitespace-nowrap">
            <span className="sm:hidden">{isEn ? 'Patch:' : 'Meta:'}</span>
            <span className="hidden sm:inline">
              {isEn ? 'Patch Shifts:' : 'Biến động bản:'}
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
                  onClick={() => onSelectShift?.(shift)}
                  aria-pressed={isActive}
                  className={cn(
                    idx === 0
                      ? 'inline-flex'
                      : idx === 1
                        ? 'hidden md:inline-flex'
                        : 'hidden lg:inline-flex',
                    'items-center gap-1.5 h-10 md:h-7 px-2 rounded-sm border text-xs transition-colors duration-100 shrink-0 cursor-pointer',
                    isActive
                      ? 'bg-[var(--bg-elevated)] border-[var(--text-muted)] text-on-surface'
                      : 'bg-surface-lowest border-hairline text-on-surface hover:bg-surface-container hover:border-hairline-strong'
                  )}
                  title={
                    isActive
                      ? isEn
                        ? 'Click again to clear filter'
                        : 'Bấm lần nữa để hủy lọc'
                      : `${isEn ? shift.nameEn : shift.nameVi}: ${shift.fromTier} → ${shift.toTier}`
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
                      'tabular-nums text-caption font-bold whitespace-nowrap shrink-0',
                      isActive
                        ? 'text-on-surface'
                        : isUp
                          ? 'text-delta-good'
                          : 'text-delta-bad'
                    )}
                  >
                    {shift.fromTier}→{shift.toTier}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* AI Meta Link + Expand Details Button */}
        <div className="flex items-center gap-1.5 shrink-0">
          <Link
            href="/ai-meta"
            prefetch={true}
            className="hidden sm:inline-flex items-center gap-1.5 h-10 md:h-7 px-2.5 rounded-sm bg-surface-lowest hover:bg-surface-container border border-hairline hover:border-hairline-strong text-xs font-semibold text-on-surface-muted hover:text-on-surface transition-colors duration-100 whitespace-nowrap"
            title={
              isEn
                ? 'Open AI Meta Insights (LightGBM)'
                : 'Mở phân tích AI Meta (LightGBM)'
            }
          >
            <span>AI Meta</span>
            <span className="text-caption font-semibold text-on-surface-subtle">
              BETA
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-expanded={isOpen}
            className="inline-flex items-center gap-1 h-10 md:h-7 px-2.5 rounded-sm bg-surface-container hover:bg-surface-high border border-hairline-strong text-xs font-semibold text-on-surface transition-colors duration-100 whitespace-nowrap cursor-pointer"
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
                isOpen && 'rotate-180'
              )}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Expanded Tier Shifts Drawer */}
      {isOpen && (
        <div className="border-t border-hairline bg-surface-lowest p-3.5 sm:px-4 space-y-2.5">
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
              <Link
                href="/ai-meta"
                prefetch={true}
                className="sm:hidden inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-surface-low border border-hairline text-xs font-semibold text-on-surface"
              >
                <span>AI Meta</span>
                <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
              </Link>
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
                      'text-xs font-semibold transition-colors duration-100 text-left truncate block max-w-full cursor-pointer',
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
    </section>
  );
};

export default MetaChangelogStrip;
