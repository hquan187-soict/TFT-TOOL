'use client';

import React from 'react';
import { Search, X, SlidersHorizontal } from 'lucide-react';
import { TierRating, RegionCode } from '@/types/tft';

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

const TIER_OPTIONS: { label: string; value: TierFilter }[] = [
  { label: 'Tất Cả', value: 'all' },
  { label: 'Tier S', value: 'S' },
  { label: 'Tier A', value: 'A' },
  { label: 'Tier B', value: 'B' },
];

const REGION_OPTIONS: { label: string; value: RegionFilter }[] = [
  { label: 'Tất Cả', value: 'all' },
  { label: 'VN2', value: 'vn2' },
  { label: 'KR', value: 'kr' },
  { label: 'NA1', value: 'na1' },
  { label: 'EUW1', value: 'euw1' },
];

const MODE_OPTIONS: { label: string; value: ModeFilter }[] = [
  { label: 'Tất Cả', value: 'all' },
  { label: 'Bài Dị', value: 'spicy' },
  { label: 'Đã Ghim', value: 'pinned' },
];

export const MetaFilterBar: React.FC<MetaFilterBarProps> = ({
  filters,
  totalCount,
  filteredCount,
  onChange,
}) => {
  const set = <K extends keyof FilterState>(key: K, val: FilterState[K]) =>
    onChange({ ...filters, [key]: val });

  return (
    <div className="w-full bg-[#11141D] rounded-lg border border-white/[0.08] p-2.5 sm:p-3 shadow-md">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3">
        {/* Left: Filters Row (Tier, Region, Mode) */}
        <div className="flex items-center flex-wrap gap-2 text-xs">
          {/* Tier Selector */}
          <div className="flex items-center gap-1 bg-[#090B10] p-0.5 rounded-md border border-white/[0.06]">
            <span className="text-[10px] font-bold text-slate-500 uppercase px-1.5 select-none">
              Hạng
            </span>
            {TIER_OPTIONS.map((o) => {
              const active = filters.tier === o.value;
              return (
                <button
                  key={o.value}
                  onClick={() => set('tier', o.value)}
                  className={`px-2 py-1 rounded text-[11px] font-semibold transition-colors select-none ${
                    active
                      ? 'bg-white/[0.12] text-white shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {o.label}
                </button>
              );
            })}
          </div>

          {/* Region Selector */}
          <div className="flex items-center gap-1 bg-[#090B10] p-0.5 rounded-md border border-white/[0.06]">
            <span className="text-[10px] font-bold text-slate-500 uppercase px-1.5 select-none">
              Vùng
            </span>
            {REGION_OPTIONS.map((o) => {
              const active = filters.region === o.value;
              return (
                <button
                  key={o.value}
                  onClick={() => set('region', o.value)}
                  className={`px-2 py-1 rounded text-[11px] font-semibold transition-colors select-none ${
                    active
                      ? 'bg-white/[0.12] text-white shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {o.label}
                </button>
              );
            })}
          </div>

          {/* Mode Selector */}
          <div className="flex items-center gap-1 bg-[#090B10] p-0.5 rounded-md border border-white/[0.06]">
            {MODE_OPTIONS.map((o) => {
              const active = filters.mode === o.value;
              return (
                <button
                  key={o.value}
                  onClick={() => set('mode', o.value)}
                  className={`px-2 py-1 rounded text-[11px] font-semibold transition-colors select-none ${
                    active
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                      : 'text-slate-400 hover:text-slate-200'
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
          <div className="relative flex-1 sm:w-60">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => set('search', e.target.value)}
              placeholder="Tìm tướng, tộc/hệ, bài..."
              className="w-full bg-[#090B10] border border-white/[0.08] rounded-md pl-8 pr-7 py-1 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-white/[0.25] transition-colors"
            />
            {filters.search && (
              <button
                onClick={() => set('search', '')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Result Count Badge */}
          <div className="text-[11px] text-slate-400 tabular-nums font-semibold shrink-0 px-2 py-1 rounded bg-[#090B10] border border-white/[0.06]">
            <span className="text-white font-bold">{filteredCount}</span>/{totalCount} bài
          </div>
        </div>
      </div>
    </div>
  );
};
