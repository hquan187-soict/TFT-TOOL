'use client';

import React from 'react';
import { Filter, Flame, Pin, Search, Trophy, Globe2 } from 'lucide-react';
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

const TIER_OPTIONS: { label: string; value: TierFilter; icon?: React.ReactNode }[] = [
  { label: 'Tất Cả', value: 'all' },
  {
    label: 'Tier S',
    value: 'S',
    icon: <Trophy className="w-3.5 h-3.5 text-rose-400" />,
  },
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

const MODE_OPTIONS: { label: string; value: ModeFilter; icon?: React.ReactNode }[] = [
  { label: 'Tất Cả', value: 'all' },
  {
    label: 'Bài Dị Đang Leo Rank',
    value: 'spicy',
    icon: <Flame className="w-3.5 h-3.5 text-amber-400" />,
  },
  {
    label: 'Đã Ghim',
    value: 'pinned',
    icon: <Pin className="w-3.5 h-3.5 text-sky-400" />,
  },
];

function FilterPill({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border select-none whitespace-nowrap ${
        active
          ? 'bg-sky-600 border-sky-500 text-white shadow-md shadow-sky-900/30'
          : 'bg-slate-900/60 border-slate-700/50 text-slate-400 hover:text-white hover:border-slate-600'
      }`}
    >
      {icon}
      {children}
    </button>
  );
}

export const MetaFilterBar: React.FC<MetaFilterBarProps> = ({
  filters,
  totalCount,
  filteredCount,
  onChange,
}) => {
  const set = <K extends keyof FilterState>(key: K, val: FilterState[K]) =>
    onChange({ ...filters, [key]: val });

  return (
    <div className="bg-[#131B2E] rounded-xl border border-[#1E293B] p-3 space-y-3">
      {/* Row 1: Tier + Region + Mode */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Hạng (Tier) */}
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mr-0.5">
            Hạng:
          </span>
          {TIER_OPTIONS.map((o) => (
            <FilterPill
              key={o.value}
              active={filters.tier === o.value}
              onClick={() => set('tier', o.value)}
              icon={o.icon}
            >
              {o.label}
            </FilterPill>
          ))}
        </div>

        <div className="w-px h-5 bg-slate-800 hidden sm:block" />

        {/* Khu vực (Region) */}
        <div className="flex items-center gap-1.5">
          <Globe2 className="w-3.5 h-3.5 text-slate-500 mr-0.5" />
          {REGION_OPTIONS.map((o) => (
            <FilterPill
              key={o.value}
              active={filters.region === o.value}
              onClick={() => set('region', o.value)}
            >
              {o.label}
            </FilterPill>
          ))}
        </div>
      </div>

      {/* Row 2: Mode + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Chế độ xem */}
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mr-0.5">
            Chế độ:
          </span>
          {MODE_OPTIONS.map((o) => (
            <FilterPill
              key={o.value}
              active={filters.mode === o.value}
              onClick={() => set('mode', o.value)}
              icon={o.icon}
            >
              {o.label === 'Bài Dị Đang Leo Rank' ? '🔥 ' + o.label : o.label === 'Đã Ghim' ? '📌 ' + o.label : o.label}
            </FilterPill>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {/* Result count */}
          <div className="flex items-center gap-1 text-xs text-slate-500 whitespace-nowrap">
            <Filter className="w-3.5 h-3.5" />
            <span>
              <span className="text-slate-200 font-semibold">{filteredCount}</span>
              <span>/{totalCount} đội hình</span>
            </span>
          </div>

          {/* Tìm theo Tướng */}
          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => set('search', e.target.value)}
              placeholder="Tìm theo tướng hoặc tên bài..."
              className="w-full bg-slate-900/90 border border-slate-700/80 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500/30 transition"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
