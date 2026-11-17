'use client';

import React, { useState } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { RegionCode } from '@/types/tft';

interface PlayerSearchFormProps {
  initialRegion?: RegionCode;
  initialQuery?: string;
  isLoading?: boolean;
  onSearch: (region: RegionCode, query: string) => void;
}

const REGION_OPTIONS: { code: RegionCode; label: string; flag: string }[] = [
  { code: 'vn2', label: 'VN2 (Việt Nam)', flag: 'VN' },
  { code: 'kr', label: 'KR (Hàn Quốc)', flag: 'KR' },
  { code: 'na1', label: 'NA1 (Bắc Mỹ)', flag: 'NA' },
  { code: 'euw1', label: 'EUW1 (Tây Âu)', flag: 'EU' },
];

export const PlayerSearchForm: React.FC<PlayerSearchFormProps> = ({
  initialRegion = 'vn2',
  initialQuery = '',
  isLoading = false,
  onSearch,
}) => {
  const [region, setRegion] = useState<RegionCode>(initialRegion);
  const [query, setQuery] = useState(initialQuery);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || isLoading) return;
    onSearch(region, query.trim());
  };

  const handleQuickSearch = (sample: string, r: RegionCode) => {
    setRegion(r);
    setQuery(sample);
    onSearch(r, sample);
  };

  return (
    <div className="w-full max-w-4xl mx-auto">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row items-stretch gap-2 p-2 bg-[#11141D] border border-white/[0.08] rounded-lg shadow-xl"
      >
        {/* Region Selector */}
        <div className="relative shrink-0 sm:w-48">
          <select
            value={region}
            onChange={(e) => setRegion(e.target.value as RegionCode)}
            className="w-full h-11 px-3 bg-[#0A0D14] border border-white/[0.08] rounded-md text-xs font-semibold text-slate-200 focus:outline-none focus:border-sky-500/50 appearance-none cursor-pointer"
          >
            {REGION_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code} className="bg-[#11141D] text-slate-200">
                {opt.label}
              </option>
            ))}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-500 text-xs">
            ▼
          </div>
        </div>

        {/* Search Input */}
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nhập Riot ID (Ví dụ: Y TASK D2JP#1129 hoặc TênNgườiChơi)..."
            className="w-full h-11 pl-10 pr-4 bg-[#0A0D14] border border-white/[0.08] rounded-md text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500/50"
          />
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading || !query.trim()}
          className="h-11 px-6 flex items-center justify-center gap-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded-md shadow transition-colors shrink-0"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Đang Tra Cứu...</span>
            </>
          ) : (
            <>
              <Search className="w-4 h-4" />
              <span>Tra Cứu</span>
            </>
          )}
        </button>
      </form>

      {/* Helper text & Quick samples */}
      <div className="mt-2.5 px-2 flex flex-wrap items-center justify-between text-[11px] text-slate-500 gap-2">
        <div>
          <span>Mẹo: Nếu không nhập tag, mặc định tìm với tag </span>
          <span className="font-mono text-slate-400">#{region === 'vn2' ? 'VN2' : region.toUpperCase()}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-slate-600">Gợi ý mẫu:</span>
          <button
            type="button"
            onClick={() => handleQuickSearch('Y TASK D2JP#1129', 'vn2')}
            className="font-mono text-sky-400/80 hover:text-sky-300 underline underline-offset-2 decoration-sky-500/30 text-[11px]"
          >
            Y TASK D2JP#1129 (VN2)
          </button>
        </div>
      </div>
    </div>
  );
};
