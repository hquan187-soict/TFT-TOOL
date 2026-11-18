'use client';

import React from 'react';
import { ArrowsDownUp, Lightning, MagnifyingGlass, PushPin, X } from '@phosphor-icons/react';
import { RegionCode } from '@/types/tft';
import { usePreferences } from '@/context/PreferencesContext';

export type TierFilter = 'all' | 'S' | 'A' | 'B' | 'C' | 'D';
export type RegionFilter = 'all' | RegionCode;
export type ModeFilter = 'all' | 'spicy' | 'pinned' | 'fast8' | 'slowroll' | 'cost7' | 'unlock';
export type SortOption = 'avg_placement' | 'pick_rate' | 'win_rate' | 'top4_rate';

export interface MetaFilterState {
  tier: TierFilter;
  region: RegionFilter;
  mode: ModeFilter;
  sort: SortOption;
  search: string;
}

export interface MetaFilterToolbarProps {
  filters: MetaFilterState;
  totalCount: number;
  filteredCount: number;
  onChange: (next: MetaFilterState) => void;
}

const TIER_VALUES: TierFilter[] = ['all', 'S', 'A', 'B', 'C', 'D'];

const TIER_TOKEN_MAP: Record<Exclude<TierFilter, 'all'>, { color: string; bg: string }> = {
  S: { color: 'var(--tier-s)', bg: 'var(--tier-s-bg)' },
  A: { color: 'var(--tier-a)', bg: 'var(--tier-a-bg)' },
  B: { color: 'var(--tier-b)', bg: 'var(--tier-b-bg)' },
  C: { color: 'var(--tier-c)', bg: 'var(--tier-c-bg)' },
  D: { color: 'var(--tier-d)', bg: 'var(--tier-d-bg)' },
};

const REGION_OPTIONS: { label: string; value: RegionFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'VN2', value: 'vn2' },
  { label: 'KR', value: 'kr' },
  { label: 'NA1', value: 'na1' },
  { label: 'EUW1', value: 'euw1' },
];

export const MetaFilterToolbar: React.FC<MetaFilterToolbarProps> = ({
  filters,
  totalCount,
  filteredCount,
  onChange,
}) => {
  const { language } = usePreferences();

  const updateFilter = <K extends keyof MetaFilterState>(
    key: K,
    value: MetaFilterState[K]
  ) => {
    onChange({ ...filters, [key]: value });
  };

  const allLabel = language === 'vi' ? 'Tất Cả' : 'All';

  const sortOptions: { value: SortOption; label: string }[] = [
    { value: 'avg_placement', label: language === 'vi' ? 'Hạng TB' : 'Avg Place' },
    { value: 'pick_rate', label: language === 'vi' ? 'Độ Phổ Biến' : 'Pick Rate' },
    { value: 'win_rate', label: language === 'vi' ? 'Tỉ Lệ Thắng' : 'Win Rate' },
    { value: 'top4_rate', label: language === 'vi' ? 'Tỉ Lệ Top 4' : 'Top 4' },
  ];

  return (
    <div
      className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-2.5 transition-colors"
      role="region"
      aria-label={language === 'vi' ? 'Bộ lọc đội hình meta' : 'Meta composition filters'}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Left: Tier, Region, Mode Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Tier Pills */}
          <div
            className="inline-flex items-center gap-0.5 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-lg p-0.5"
            role="group"
            aria-label={language === 'vi' ? 'Lọc theo hạng' : 'Filter by tier'}
          >
            {TIER_VALUES.map((tier) => {
              const active = filters.tier === tier;
              const isAll = tier === 'all';
              const token = !isAll ? TIER_TOKEN_MAP[tier] : null;

              const activeStyle: React.CSSProperties | undefined =
                active && token
                  ? {
                      color: token.color,
                      backgroundColor: token.bg,
                      borderColor: `color-mix(in srgb, ${token.color} 38%, transparent)`,
                    }
                  : undefined;

              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => updateFilter('tier', tier)}
                  aria-pressed={active}
                  style={activeStyle}
                  className={`inline-flex items-center justify-center rounded-md text-[11px] font-bold leading-none py-1.5 transition-colors whitespace-nowrap select-none border ${
                    isAll ? 'min-w-[50px] px-2' : 'min-w-[26px] px-1.5 tabular-nums'
                  } ${
                    active
                      ? isAll
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)]'
                        : ''
                      : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60'
                  }`}
                >
                  {isAll ? allLabel : tier}
                </button>
              );
            })}
          </div>

          {/* Region Pills */}
          <div
            className="inline-flex items-center gap-0.5 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-lg p-0.5"
            role="group"
            aria-label={language === 'vi' ? 'Lọc theo khu vực' : 'Filter by region'}
          >
            {REGION_OPTIONS.map((opt) => {
              const active = filters.region === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateFilter('region', opt.value)}
                  aria-pressed={active}
                  className={`inline-flex items-center justify-center rounded-md text-[11px] font-semibold leading-none px-2 py-1.5 transition-colors whitespace-nowrap select-none border ${
                    active
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)] font-bold'
                      : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Mode Pills */}
          <div
            className="inline-flex items-center gap-0.5 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-lg p-0.5"
            role="group"
            aria-label={language === 'vi' ? 'Chế độ xem' : 'View mode'}
          >
            <button
              type="button"
              onClick={() => updateFilter('mode', 'all')}
              aria-pressed={filters.mode === 'all'}
              className={`inline-flex items-center justify-center min-w-[50px] px-2 py-1.5 rounded-md text-[11px] font-semibold leading-none transition-colors whitespace-nowrap select-none border ${
                filters.mode === 'all'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)] font-bold'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60'
              }`}
            >
              {allLabel}
            </button>
            <button
              type="button"
              onClick={() => updateFilter('mode', 'spicy')}
              aria-pressed={filters.mode === 'spicy'}
              className={`inline-flex items-center justify-center gap-1 min-w-[74px] px-2 py-1.5 rounded-md text-[11px] font-semibold leading-none transition-colors whitespace-nowrap select-none border ${
                filters.mode === 'spicy'
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40 font-bold'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60'
              }`}
            >
              <Lightning className="w-3 h-3 shrink-0" weight="duotone" />
              <span>{language === 'vi' ? 'Bài Dị' : 'Spicy'}</span>
            </button>
            <button
              type="button"
              onClick={() => updateFilter('mode', 'pinned')}
              aria-pressed={filters.mode === 'pinned'}
              className={`inline-flex items-center justify-center gap-1 min-w-[80px] px-2 py-1.5 rounded-md text-[11px] font-semibold leading-none transition-colors whitespace-nowrap select-none border ${
                filters.mode === 'pinned'
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40 font-bold'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60'
              }`}
            >
              <PushPin className="w-3 h-3 shrink-0" weight="duotone" />
              <span>{language === 'vi' ? 'Đã Ghim' : 'Pinned'}</span>
            </button>
            <button
              type="button"
              onClick={() => updateFilter('mode', 'fast8')}
              aria-pressed={filters.mode === 'fast8'}
              className={`inline-flex items-center justify-center min-w-[80px] px-2 py-1.5 rounded-md text-[11px] font-semibold leading-none transition-colors whitespace-nowrap select-none border ${
                filters.mode === 'fast8'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)] font-bold'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60'
              }`}
            >
              <span>{language === 'vi' ? 'Fast 8 / Lên 9' : 'Fast 8 / Lvl 9'}</span>
            </button>
            <button
              type="button"
              onClick={() => updateFilter('mode', 'slowroll')}
              aria-pressed={filters.mode === 'slowroll'}
              className={`inline-flex items-center justify-center min-w-[70px] px-2 py-1.5 rounded-md text-[11px] font-semibold leading-none transition-colors whitespace-nowrap select-none border ${
                filters.mode === 'slowroll'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)] font-bold'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60'
              }`}
            >
              <span>Slow Roll</span>
            </button>
            <button
              type="button"
              onClick={() => updateFilter('mode', 'cost7')}
              aria-pressed={filters.mode === 'cost7'}
              className={`inline-flex items-center justify-center min-w-[84px] px-2 py-1.5 rounded-md text-[11px] font-semibold leading-none transition-colors whitespace-nowrap select-none border ${
                filters.mode === 'cost7'
                  ? 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/40 font-bold'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60'
              }`}
            >
              <span>{language === 'vi' ? 'Đội Hình 7 Vàng' : '7-Cost Exodia'}</span>
            </button>
            <button
              type="button"
              onClick={() => updateFilter('mode', 'unlock')}
              aria-pressed={filters.mode === 'unlock'}
              className={`inline-flex items-center justify-center min-w-[80px] px-2 py-1.5 rounded-md text-[11px] font-semibold leading-none transition-colors whitespace-nowrap select-none border ${
                filters.mode === 'unlock'
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40 font-bold'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60'
              }`}
            >
              <span>{language === 'vi' ? 'Mở Khóa Chuỗi' : 'Unlock Chains'}</span>
            </button>
          </div>
        </div>

        {/* Right: Sort Selector, Bilingual Search Input & Count */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 flex-1 lg:flex-initial justify-end min-w-[240px]">
          {/* Sort Selector */}
          <div className="relative inline-flex items-center shrink-0">
            <ArrowsDownUp className="w-3 h-3 text-[var(--text-muted)] absolute left-2.5 pointer-events-none" />
            <select
              value={filters.sort}
              onChange={(e) => updateFilter('sort', e.target.value as SortOption)}
              aria-label={language === 'vi' ? 'Sắp xếp đội hình' : 'Sort compositions'}
              className="w-[138px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] focus:border-[var(--accent-primary)] rounded-lg pl-7 pr-6 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] focus:outline-none transition-colors cursor-pointer whitespace-nowrap appearance-none"
            >
              {sortOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <span
              className="pointer-events-none absolute right-2 text-[9px] text-[var(--text-muted)] select-none"
              aria-hidden="true"
            >
              ▾
            </span>
          </div>

          {/* Search Input */}
          <div className="relative flex-1 min-w-[165px] sm:w-[200px] lg:w-[210px]">
            <MagnifyingGlass className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
              placeholder={
                language === 'vi'
                  ? 'Tìm tướng, tộc/hệ, đồ, bài...'
                  : 'Search unit, trait, item, comp...'
              }
              aria-label={
                language === 'vi'
                  ? 'Tìm kiếm tướng, tộc hệ, trang bị hoặc đội hình'
                  : 'Search unit, trait, item or composition'
              }
              className="w-full bg-[var(--bg-slot)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] focus:border-[var(--accent-primary)] rounded-lg pl-8 pr-7 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none transition-colors"
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => updateFilter('search', '')}
                aria-label={language === 'vi' ? 'Xóa tìm kiếm' : 'Clear search'}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
              >
                <X className="w-3.5 h-3.5" weight="bold" />
              </button>
            )}
          </div>

          {/* Result Count Pill */}
          <div
            className="inline-flex items-center justify-center min-w-[82px] px-2 py-1.5 rounded-lg bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums whitespace-nowrap shrink-0"
            aria-live="polite"
          >
            <span className="text-[var(--text-primary)] font-bold">{filteredCount}</span>
            <span className="text-[var(--text-muted)] mx-0.5">/</span>
            <span>{totalCount}</span>
            <span className="ml-1 text-[var(--text-muted)]">
              {language === 'vi' ? 'bài' : 'comps'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
