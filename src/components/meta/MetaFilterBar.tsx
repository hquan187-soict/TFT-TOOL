'use client';

import React from 'react';
import { Search, X } from 'lucide-react';
import { TierRating, RegionCode } from '@/types/tft';
import { usePreferences } from '@/context/PreferencesContext';

export type TierFilter = 'all' | TierRating;
export type RegionFilter = 'all' | RegionCode;
export type ModeFilter = 'all' | 'spicy' | 'pinned';

export interface FilterState {
  tier: TierFilter;
  region: RegionFilter;
  mode: ModeFilter;
  search: string;
}

interface MetaFilterBarProps {
  filters: FilterState;
  totalCount: number;
  filteredCount: number;
  onChange: (next: FilterState) => void;
}

export const MetaFilterBar: React.FC<MetaFilterBarProps> = ({
  filters,
  totalCount,
  filteredCount,
  onChange,
}) => {
  const { t, language } = usePreferences();

  const set = <K extends keyof FilterState>(key: K, val: FilterState[K]) =>
    onChange({ ...filters, [key]: val });

  const TIER_OPTIONS: { label: string; value: TierFilter }[] = [
    { label: t('filter_all'), value: 'all' },
    { label: 'Tier S', value: 'S' },
    { label: 'Tier A', value: 'A' },
    { label: 'Tier B', value: 'B' },
  ];

  const REGION_OPTIONS: { label: string; value: RegionFilter }[] = [
    { label: t('filter_all'), value: 'all' },
    { label: 'VN2', value: 'vn2' },
    { label: 'KR', value: 'kr' },
    { label: 'NA1', value: 'na1' },
    { label: 'EUW1', value: 'euw1' },
  ];

  const MODE_OPTIONS: { label: string; value: ModeFilter }[] = [
    { label: t('filter_all'), value: 'all' },
    { label: t('spicy_badge'), value: 'spicy' },
    { label: t('pinned_badge'), value: 'pinned' },
  ];

  return (
    <div className="w-full bg-surface rounded-lg border border-border-subtle p-2.5 sm:p-3 shadow-md transition-colors">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3">
        {/* Left: Filters Row (Tier, Region, Mode) */}
        <div className="flex items-center flex-wrap gap-2 text-xs">
          {/* Tier Selector */}
          <div className="flex items-center gap-1 bg-canvas p-0.5 rounded-md border border-border-subtle">
            <span className="text-[10px] font-bold text-text-muted uppercase px-1.5 select-none">
              {t('filter_tier')}
            </span>
            {TIER_OPTIONS.map((o) => {
              const active = filters.tier === o.value;
              return (
                <button
                  key={o.value}
                  onClick={() => set('tier', o.value)}
                  className={`px-2 py-1 rounded text-[11px] font-semibold transition-colors select-none ${
                    active
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs font-bold'
                      : 'text-text-muted hover:text-text-primary'
                  }`}
                >
                  {o.label}
                </button>
              );
            })}
          </div>

          {/* Region Selector */}
          <div className="flex items-center gap-1 bg-canvas p-0.5 rounded-md border border-border-subtle">
            <span className="text-[10px] font-bold text-text-muted uppercase px-1.5 select-none">
              {t('filter_region')}
            </span>
            {REGION_OPTIONS.map((o) => {
              const active = filters.region === o.value;
              return (
                <button
                  key={o.value}
                  onClick={() => set('region', o.value)}
                  className={`px-2 py-1 rounded text-[11px] font-semibold transition-colors select-none ${
                    active
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs font-bold'
                      : 'text-text-muted hover:text-text-primary'
                  }`}
                >
                  {o.label}
                </button>
              );
            })}
          </div>

          {/* Mode Selector */}
          <div className="flex items-center gap-1 bg-canvas p-0.5 rounded-md border border-border-subtle">
            {MODE_OPTIONS.map((o) => {
              const active = filters.mode === o.value;
              return (
                <button
                  key={o.value}
                  onClick={() => set('mode', o.value)}
                  className={`px-2 py-1 rounded text-[11px] font-semibold transition-colors select-none ${
                    active
                      ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/40 font-bold'
                      : 'text-text-muted hover:text-text-primary'
                  }`}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Search & Count */}
        <div className="flex items-center gap-2.5">
          {/* Champion / Trait Search Input */}
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-text-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => set('search', e.target.value)}
              placeholder={
                language === 'vi'
                  ? 'Tìm tướng, tộc/hệ, bài...'
                  : 'Search champion, trait or comp...'
              }
              className="w-full bg-canvas border border-border-subtle rounded-md pl-8 pr-7 py-1 text-xs text-[var(--text-primary)] placeholder:text-text-muted focus:outline-none focus:border-border-interactive transition-colors"
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => set('search', '')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Result Count Badge */}
          <div className="text-[11px] text-text-secondary tabular-nums font-semibold shrink-0 px-2.5 py-1 rounded bg-canvas border border-border-subtle">
            <span className="text-[var(--text-primary)] font-bold">{filteredCount}</span>/{totalCount}{' '}
            {t('filter_comps_count')}
          </div>
        </div>
      </div>
    </div>
  );
};
