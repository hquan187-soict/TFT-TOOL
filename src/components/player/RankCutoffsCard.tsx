'use client';

import React from 'react';
import { RegionCode } from '@/types/tft';
import { RegionalRankCutoffs } from '@/lib/riot/types';
import { usePreferences } from '@/context/PreferencesContext';
import { RankCrest } from '@/components/ui/RankCrest';
import { formatCount } from '@/lib/utils';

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
        className="w-full station-paper overflow-hidden"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 hairline-divide-y md:divide-y-0 md:divide-x divide-[var(--divider-hairline)]">
          <div className="bg-[var(--bg-surface)] px-4 py-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-md bg-[var(--bg-slot)] shrink-0" />
            <div className="space-y-1.5 flex-1">
              <div className="w-28 h-3 rounded-xs bg-[var(--bg-slot)]" />
              <div className="w-24 h-4 rounded-xs bg-[var(--bg-slot)]" />
            </div>
          </div>
          <div className="bg-[var(--bg-surface)] px-4 py-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-md bg-[var(--bg-slot)] shrink-0" />
            <div className="space-y-1.5 flex-1">
              <div className="w-28 h-3 rounded-xs bg-[var(--bg-slot)]" />
              <div className="w-24 h-4 rounded-xs bg-[var(--bg-slot)]" />
            </div>
          </div>
          <div className="bg-[var(--bg-surface)] px-4 py-3 flex items-center">
            <div className="w-full h-4 rounded-xs bg-[var(--bg-slot)]" />
          </div>
        </div>
      </div>
    );
  }

  const challengerLp = cutoffs?.challenger.cutoffLp;
  const challengerCount = cutoffs?.challenger.totalPlayers;
  const challengerEstimated = Boolean(cutoffs?.challenger.isEstimated);
  const gmLp = cutoffs?.grandmaster.cutoffLp;
  const gmCount = cutoffs?.grandmaster.totalPlayers;
  const gmEstimated = Boolean(cutoffs?.grandmaster.isEstimated);
  const estimatedLabel = isEn ? 'estimated' : 'ước tính';

  return (
    <section
      aria-label={isEn ? 'Rank Promotion Cutoffs' : 'Ngưỡng điểm lên hạng'}
      className="w-full station-paper overflow-hidden"
    >
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] gap-px bg-[var(--border-subtle)]">
        {/* Challenger Cutoff */}
        <div className="bg-[var(--bg-surface)] px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <RankCrest tier="CHALLENGER" size="md" />
            <div className="min-w-0">
              <div className="text-caption font-semibold text-[var(--text-secondary)]">
                {isEn ? `Challenger (${regionUpper})` : `Thách Đấu (${regionUpper})`}
              </div>
              <div className="text-sm font-bold tabular-nums text-[var(--text-primary)] leading-tight mt-0.5">
                {typeof challengerLp === 'number' && !hasError
                  ? `↑ ${formatCount(challengerLp, language)} LP`
                  : hasError
                  ? '— LP'
                  : '↑ 500+ LP'}
                {!hasError && challengerEstimated && (
                  <span className="ml-1.5 text-caption font-normal text-[var(--text-muted)]">
                    ({estimatedLabel})
                  </span>
                )}
              </div>
            </div>
          </div>
          <span className="text-caption tabular-nums text-[var(--text-muted)] shrink-0">
            {typeof challengerCount === 'number' && challengerCount > 0 && !hasError
              ? `${formatCount(challengerCount, language)} ${isEn ? 'slots' : 'suất'}`
              : challengerEstimated && !hasError
              ? estimatedLabel
              : isEn
              ? 'Cutoff'
              : 'Ngưỡng'}
          </span>
        </div>

        {/* Grandmaster Cutoff */}
        <div className="bg-[var(--bg-surface)] px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <RankCrest tier="GRANDMASTER" size="md" />
            <div className="min-w-0">
              <div className="text-caption font-semibold text-[var(--text-secondary)]">
                {isEn ? `Grandmaster (${regionUpper})` : `Đại Cao Thủ (${regionUpper})`}
              </div>
              <div
                className="text-sm font-bold tabular-nums leading-tight mt-0.5 text-[var(--text-primary)]"
              >
                {typeof gmLp === 'number' && !hasError
                  ? `↑ ${formatCount(gmLp, language)} LP`
                  : hasError
                  ? '— LP'
                  : '↑ 200+ LP'}
                {!hasError && gmEstimated && (
                  <span className="ml-1.5 text-caption font-normal text-[var(--text-muted)]">
                    ({estimatedLabel})
                  </span>
                )}
              </div>
            </div>
          </div>
          <span className="text-caption tabular-nums text-[var(--text-muted)] shrink-0">
            {typeof gmCount === 'number' && gmCount > 0 && !hasError
              ? `${formatCount(gmCount, language)} ${isEn ? 'slots' : 'suất'}`
              : gmEstimated && !hasError
              ? estimatedLabel
              : isEn
              ? 'Cutoff'
              : 'Ngưỡng'}
          </span>
        </div>

        {/* Context Note */}
        <div className="bg-[var(--bg-surface)] px-4 py-3 flex items-center">
          <p className="text-caption text-[var(--text-secondary)] leading-snug">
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
