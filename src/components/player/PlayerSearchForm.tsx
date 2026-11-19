'use client';

import React, { useState } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { RegionCode } from '@/types/tft';
import { usePreferences } from '@/context/PreferencesContext';
import { getLocalizedRegionLabel, getPlayerText } from './player-i18n';

interface PlayerSearchFormProps {
  initialRegion?: RegionCode;
  initialQuery?: string;
  isLoading?: boolean;
  onSearch: (region: RegionCode, query: string) => void;
}

const REGION_CODES: RegionCode[] = ['vn2', 'kr', 'na1', 'euw1'];

export const PlayerSearchForm: React.FC<PlayerSearchFormProps> = ({
  initialRegion = 'vn2',
  initialQuery = '',
  isLoading = false,
  onSearch,
}) => {
  const { language } = usePreferences();
  const isEn = language === 'en';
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
        className="flex flex-col sm:flex-row items-stretch gap-2 p-2 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg shadow-sm"
      >
        {/* Region Selector */}
        <div className="relative shrink-0 sm:w-48">
          <select
            aria-label={getPlayerText(language, 'select_region_aria')}
            value={region}
            onChange={(e) => setRegion(e.target.value as RegionCode)}
            className="w-full h-11 px-3 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-md text-xs font-semibold text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] appearance-none cursor-pointer"
          >
            {REGION_CODES.map((code) => (
              <option key={code} value={code} className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                {getLocalizedRegionLabel(code, isEn, 'full')}
              </option>
            ))}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-[var(--text-muted)] text-xs">
            ▼
          </div>
        </div>

        {/* Search Input */}
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--text-muted)]">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isEn
                ? 'Enter Riot ID (e.g., Y TASK D2JP#1129 or PlayerName)...'
                : 'Nhập Riot ID (Ví dụ: Y TASK D2JP#1129 hoặc TênNgườiChơi)...'
            }
            className="w-full h-11 pl-10 pr-4 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-md text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
          />
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading || !query.trim()}
          className="h-11 px-6 flex items-center justify-center gap-2 bg-[var(--accent-primary)] hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed text-white dark:text-neutral-950 text-xs font-bold rounded-md shadow-xs transition-opacity shrink-0"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{getPlayerText(language, 'searching')}</span>
            </>
          ) : (
            <>
              <Search className="w-4 h-4" />
              <span>{getPlayerText(language, 'search_btn')}</span>
            </>
          )}
        </button>
      </form>

      {/* Helper text & Quick samples */}
      <div className="mt-2.5 px-2 flex flex-wrap items-center justify-between text-[11px] text-[var(--text-muted)] gap-2">
        <div>
          <span>
            {isEn
              ? 'Tip: If tag is omitted, defaults to '
              : 'Mẹo: Nếu không nhập tag, mặc định tìm với tag '}
          </span>
          <span className="font-mono text-[var(--text-secondary)]">#{region === 'vn2' ? 'VN2' : region.toUpperCase()}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[var(--text-muted)]">
            {isEn ? 'Sample:' : 'Gợi ý mẫu:'}
          </span>
          <button
            type="button"
            onClick={() => handleQuickSearch('Y TASK D2JP#1129', 'vn2')}
            className="font-mono text-[var(--accent-primary)] hover:underline underline-offset-2 text-[11px]"
          >
            Y TASK D2JP#1129 (VN2)
          </button>
        </div>
      </div>
    </div>
  );
};
