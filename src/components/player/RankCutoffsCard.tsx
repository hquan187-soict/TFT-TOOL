'use client';

import React from 'react';
import { RegionCode } from '@/types/tft';
import { RegionalRankCutoffs } from '@/lib/riot/types';
import { usePreferences } from '@/context/PreferencesContext';
import { RankCrest } from '@/components/ui/RankCrest';

export interface RankCutoffsCardProps {
  region: RegionCode;
  cutoffs?: RegionalRankCutoffs;
  isLoading: boolean;
  hasError: boolean;
}

export const RankCutoffsCard: React.FC<RankCutoffsCardProps> = ({
  region,
  cutoffs,
  isLoading,
  hasError,
}) => {
  const { language } = usePreferences();
  const isEn = language === 'en';
  const regionUpper = region.toUpperCase();

  if (isLoading && !cutoffs) {
    return (
      <div
        aria-hidden="true"
        className="w-full surface-card-flat overflow-hidden animate-pulse"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 hairline-divide-y md:divide-y-0 md:divide-x divide-[var(--divider-hairline)]">
          <div className="md:col-span-4 px-4 py-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-md bg-[var(--bg-slot)] shrink-0" />
            <div className="space-y-1.5 flex-1">
              <div className="w-28 h-3 rounded bg-[var(--bg-slot)]" />
              <div className="w-24 h-4 rounded bg-[var(--bg-slot)]" />
            </div>
          </div>
          <div className="md:col-span-4 px-4 py-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-md bg-[var(--bg-slot)] shrink-0" />
            <div className="space-y-1.5 flex-1">
              <div className="w-28 h-3 rounded bg-[var(--bg-slot)]" />
              <div className="w-24 h-4 rounded bg-[var(--bg-slot)]" />
            </div>
          </div>
          <div className="md:col-span-4 px-4 py-3 flex items-center">
            <div className="w-full h-4 rounded bg-[var(--bg-slot)]" />
          </div>
        </div>
      </div>
    );
  }

  const challengerLp = cutoffs?.challenger.cutoffLp;
  const challengerCount = cutoffs?.challenger.totalPlayers;
  const gmLp = cutoffs?.grandmaster.cutoffLp;
  const gmCount = cutoffs?.grandmaster.totalPlayers;

  return (
    <section
      aria-label={isEn ? 'Rank Promotion Cutoffs' : 'Ngưỡng Điểm Lên Hạng'}
      className="w-full surface-card-flat overflow-hidden"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[var(--divider-hairline)]">
        {/* Challenger Cutoff */}
        <div className="md:col-span-4 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <RankCrest tier="CHALLENGER" size="md" />
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-[var(--text-secondary)] truncate">
                {isEn ? `Challenger (${regionUpper})` : `Thách Đấu (${regionUpper})`}
              </div>
              <div className="text-sm font-bold tabular-nums text-[var(--accent-primary)] leading-tight mt-0.5">
                {typeof challengerLp === 'number' && !hasError
                  ? `↑ ${challengerLp.toLocaleString('en-US')} LP`
                  : hasError
                  ? '— LP'
                  : '↑ 500+ LP'}
              </div>
            </div>
          </div>
          <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums shrink-0">
            {typeof challengerCount === 'number' && challengerCount > 0 && !hasError
              ? `${challengerCount} ${isEn ? 'slots' : 'suất'}`
              : isEn
              ? 'Cutoff'
              : 'Ngưỡng'}
          </span>
        </div>

        {/* Grandmaster Cutoff */}
        <div className="md:col-span-4 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <RankCrest tier="GRANDMASTER" size="md" />
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-[var(--text-secondary)] truncate">
                {isEn ? `Grandmaster (${regionUpper})` : `Đại Cao Thủ (${regionUpper})`}
              </div>
              <div
                className="text-sm font-bold tabular-nums leading-tight mt-0.5"
                style={{ color: 'var(--tier-c)' }}
              >
                {typeof gmLp === 'number' && !hasError
                  ? `↑ ${gmLp.toLocaleString('en-US')} LP`
                  : hasError
                  ? '— LP'
                  : '↑ 200+ LP'}
              </div>
            </div>
          </div>
          <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums shrink-0">
            {typeof gmCount === 'number' && gmCount > 0 && !hasError
              ? `${gmCount} ${isEn ? 'slots' : 'suất'}`
              : cutoffs?.grandmaster.isEstimated
              ? isEn
                ? 'Min LP'
                : 'Tối thiểu'
              : isEn
              ? 'Cutoff'
              : 'Ngưỡng'}
          </span>
        </div>

        {/* Context Note */}
        <div className="md:col-span-4 px-4 py-3 flex items-center">
          <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
            {isEn
              ? 'Live Riot API cutoffs · Click any player below to inspect 20 matches.'
              : 'Cập nhật trực tiếp từ Riot API · Nhấp vào kỳ thủ bên dưới để phân tích 20 trận.'}
          </p>
        </div>
      </div>
    </section>
  );
};

export default RankCutoffsCard;
