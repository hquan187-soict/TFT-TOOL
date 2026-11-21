'use client';

import React, { useMemo } from 'react';
import { BarChart3 } from 'lucide-react';
import {
  PlacementDistributionBin,
  PlaystyleAnalysis,
} from '@/lib/player/playstyle-analyzer';
import { usePreferences } from '@/context/PreferencesContext';
import { cn } from '@/lib/utils';

export interface PlacementHistogramCardProps {
  playstyle: PlaystyleAnalysis;
}

const RANKS: Array<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8> = [1, 2, 3, 4, 5, 6, 7, 8];

function getBarColor(placement: number): string {
  if (placement === 1) return 'var(--tier-b)'; // Warm Gold / Amber
  if (placement <= 4) return 'var(--accent-primary)'; // Muted Jade
  return 'var(--tier-d)'; // Desaturated Slate
}

function getPlacementPillClass(placement: number): string {
  if (placement === 1) {
    return 'bg-[var(--tier-b-bg)] border-[var(--tier-b)]/50 text-amber-800 dark:text-amber-300 font-black';
  }
  if (placement <= 4) {
    return 'bg-[var(--accent-subtle)] border-[var(--accent-primary)]/40 text-[var(--accent-primary)] font-bold';
  }
  return 'bg-[var(--bg-slot)] border-[var(--border-subtle)] text-[var(--text-secondary)] font-medium';
}

export const PlacementHistogramCard: React.FC<PlacementHistogramCardProps> = ({
  playstyle,
}) => {
  const { language } = usePreferences();
  const isEn = language === 'en';
  const { summary, sampleSize, recentTrend } = playstyle;
  const hasData = sampleSize > 0 && summary.totalGames > 0;
  const hasCombatTelemetry =
    hasData &&
    (summary.combatTelemetryAvailable ??
      (summary.avgDamage > 0 || summary.avgEliminations > 0));
  const avgStageDisplay =
    summary.avgStage && summary.avgStage !== '--' ? summary.avgStage : '--';
  const avgItemsDisplay =
    typeof summary.avgItemsPerGame === 'number' &&
    Number.isFinite(summary.avgItemsPerGame)
      ? summary.avgItemsPerGame.toFixed(1)
      : '0.0';

  const bins: PlacementDistributionBin[] = useMemo(() => {
    if (
      Array.isArray(playstyle.placementDistribution) &&
      playstyle.placementDistribution.length === 8
    ) {
      return playstyle.placementDistribution;
    }
    const total = Math.max(1, summary.totalGames);
    return RANKS.map((rank) => {
      const count = playstyle.placementCounts?.[rank] ?? 0;
      return {
        placement: rank,
        count,
        rate: Number(((count / total) * 100).toFixed(1)),
      };
    });
  }, [playstyle.placementDistribution, playstyle.placementCounts, summary.totalGames]);

  const maxCount = useMemo(
    () => Math.max(1, ...bins.map((b) => b.count)),
    [bins]
  );

  return (
    <section
      aria-label={isEn ? 'Placement Distribution' : 'Phân Bố Thứ Hạng'}
      className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-4 flex flex-col gap-3.5"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
          <BarChart3 className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
          <span>
            {isEn ? 'Placement Histogram' : 'Phân Bố Thứ Hạng'}
          </span>
        </div>
        <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
          {summary.totalGames} {isEn ? 'games' : 'trận'} ·{' '}
          {isEn ? 'Avg Lvl' : 'Cấp TB'} {hasData ? summary.avgLevel.toFixed(1) : '--'}
        </span>
      </div>

      {/* 4 Summary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="p-2.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] truncate">
            {isEn ? 'Avg Place' : 'Hạng TB'}
          </div>
          <div className="mt-0.5 text-lg font-black font-mono tabular-nums text-[var(--text-primary)]">
            {hasData ? `#${summary.avgPlacement.toFixed(2)}` : '--'}
          </div>
        </div>

        <div className="p-2.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] truncate">
            {isEn ? 'Top 4%' : 'Tỉ Lệ Top 4'}
          </div>
          <div className="mt-0.5 flex items-baseline gap-1 font-mono tabular-nums">
            <span className="text-lg font-black text-[var(--accent-primary)]">
              {hasData ? `${summary.top4Rate.toFixed(1)}%` : '--'}
            </span>
            {hasData && (
              <span className="text-[10px] text-[var(--text-muted)]">
                ({summary.top4Count})
              </span>
            )}
          </div>
        </div>

        <div className="p-2.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] truncate">
            {isEn ? 'Win%' : 'Tỉ Lệ Top 1'}
          </div>
          <div className="mt-0.5 flex items-baseline gap-1 font-mono tabular-nums">
            <span
              className="text-lg font-black"
              style={{ color: 'var(--tier-b)' }}
            >
              {hasData ? `${summary.winRate.toFixed(1)}%` : '--'}
            </span>
            {hasData && (
              <span className="text-[10px] text-[var(--text-muted)]">
                ({summary.winCount})
              </span>
            )}
          </div>
        </div>

        {hasCombatTelemetry || !hasData ? (
          <div className="p-2.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] truncate">
              {isEn ? 'Avg Damage' : 'Sát Thương TB'}
            </div>
            <div className="mt-0.5 flex items-baseline gap-1 font-mono tabular-nums">
              <span className="text-lg font-black text-[var(--text-primary)]">
                {hasData ? summary.avgDamage.toFixed(1) : '--'}
              </span>
              {hasData && (
                <span className="text-[10px] text-[var(--text-muted)]">
                  · {summary.avgEliminations.toFixed(1)} KO
                </span>
              )}
            </div>
          </div>
        ) : (
          <div
            className="p-2.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
            title={
              isEn
                ? 'Average survival stage & equipped items per game (Riot Match API currently returns 0 for player damage & eliminations on this set)'
                : 'Vòng sinh tồn trung bình và số trang bị mỗi trận (Riot API hiện trả về 0 cho chỉ số sát thương và hạ gục ở mùa này)'
            }
          >
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] truncate">
              {isEn ? 'Avg Stage' : 'Vòng TB'}
            </div>
            <div className="mt-0.5 flex items-baseline gap-1 font-mono tabular-nums">
              <span className="text-lg font-black text-[var(--text-primary)]">
                {avgStageDisplay}
              </span>
              <span className="text-[10px] text-[var(--text-muted)]">
                · {avgItemsDisplay} {isEn ? 'items' : 'đồ'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 8-Bar Vertical Histogram (#1 to #8) */}
      <div className="p-3 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
        <div className="grid grid-cols-8 gap-1.5 sm:gap-2 items-end">
          {bins.map((bin) => {
            const heightPct =
              hasData && bin.count > 0
                ? Math.max(8, Math.round((bin.count / maxCount) * 100))
                : 0;
            const barColor = getBarColor(bin.placement);

            return (
              <div
                key={bin.placement}
                className="flex flex-col items-center gap-1 min-w-0"
                title={`#${bin.placement}: ${bin.count} ${isEn ? 'games' : 'trận'} (${bin.rate.toFixed(1)}%)`}
              >
                {/* Count above bar */}
                <span className="text-[11px] font-mono font-bold tabular-nums text-[var(--text-primary)] leading-none">
                  {hasData ? bin.count : 0}
                </span>

                {/* Recessed Bar Track */}
                <div className="w-full h-24 rounded-sm bg-[var(--bg-slot)] border border-[var(--border-subtle)] flex items-end p-0.5 overflow-hidden">
                  <div
                    className="w-full rounded-[2px] transition-all duration-300"
                    style={{
                      height: `${heightPct}%`,
                      backgroundColor: barColor,
                      opacity: bin.count > 0 ? 1 : 0,
                    }}
                  />
                </div>

                {/* Rank Label */}
                <span
                  className={cn(
                    'text-[11px] font-mono font-bold tabular-nums leading-none',
                    bin.placement === 1
                      ? 'text-amber-700 dark:text-amber-300'
                      : bin.placement <= 4
                      ? 'text-[var(--accent-primary)]'
                      : 'text-[var(--text-muted)]'
                  )}
                >
                  #{bin.placement}
                </span>

                {/* Percentage */}
                <span className="text-[10px] font-mono tabular-nums text-[var(--text-muted)] leading-none">
                  {hasData ? `${bin.rate.toFixed(0)}%` : '0%'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Compact Recent Placement Trend Pills */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          <span>
            {isEn ? 'Recent Form' : 'Chuỗi Thứ Hạng Gần Nhất'}
          </span>
          <span>{isEn ? 'Newest → Oldest' : 'Mới nhất → Cũ hơn'}</span>
        </div>

        {!hasData || recentTrend.length === 0 ? (
          <div className="py-2 text-xs text-[var(--text-muted)] text-center bg-[var(--bg-slot)] rounded-md border border-[var(--border-subtle)]">
            {isEn ? 'No recent placements' : 'Chưa có lịch sử thứ hạng'}
          </div>
        ) : (
          <div className="grid grid-cols-10 gap-1">
            {recentTrend.slice(0, 20).map((placement, index) => (
              <div
                key={index}
                className={cn(
                  'h-7 rounded border flex items-center justify-center text-[11px] font-mono tabular-nums',
                  getPlacementPillClass(placement)
                )}
                title={`${isEn ? 'Match' : 'Trận'} ${index + 1}: #${placement}`}
              >
                #{placement}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default PlacementHistogramCard;
