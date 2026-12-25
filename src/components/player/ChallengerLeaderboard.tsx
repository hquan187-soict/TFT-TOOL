'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Tabs } from '@/components/ui/Tabs';
import {
  AlertCircle,
  AlertTriangle,
  Clock,
  RefreshCw,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { RegionCode } from '@/types/tft';
import {
  ChallengerLeaderboardData,
  ChallengerLeaderboardEntry,
  ChallengerLeaderboardResult,
} from '@/lib/riot/types';
import { cn, formatCount } from '@/lib/utils';
import { usePreferences } from '@/context/PreferencesContext';
import { Cat } from '@/components/ui/StationArt';
import { RankCrest } from '@/components/ui/RankCrest';
import { RankCutoffsCard } from '@/components/player/RankCutoffsCard';
import {
  getLocalizedRegionLabel,
  getLocalizedRiotErrorMessage,
  getPlayerText,
  localizeChallengerFallbackName,
} from '@/components/player/player-i18n';

export interface ChallengerLeaderboardProps {
  initialRegion?: RegionCode;
  selectedRiotId?: string;
  onSelectPlayer: (riotId: string, region: RegionCode) => void;
  onClose?: () => void;
}

const REGION_LIST: Array<{ code: RegionCode; label: string }> = [
  { code: 'vn2', label: 'VN2' },
  { code: 'kr', label: 'KR' },
  { code: 'na1', label: 'NA1' },
  { code: 'euw1', label: 'EUW1' },
];

interface LeaderboardErrorState {
  status: number;
  code?: string;
  message: string;
  retryAfterSeconds?: number;
}

export const ChallengerLeaderboard: React.FC<ChallengerLeaderboardProps> = ({
  initialRegion = 'vn2',
  selectedRiotId,
  onSelectPlayer,
  onClose,
}) => {
  const { language, t } = usePreferences();
  const isEn = language === 'en';
  const [region, setRegion] = useState<RegionCode>(initialRegion);
  const [data, setData] = useState<ChallengerLeaderboardData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorState, setErrorState] = useState<LeaderboardErrorState | null>(null);
  const [staleNotice, setStaleNotice] = useState<string | null>(null);
  const [retryCountdown, setRetryCountdown] = useState<number>(0);
  const activeControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setRegion(initialRegion);
  }, [initialRegion]);

  useEffect(() => {
    if (retryCountdown <= 0) return;
    const timer = window.setInterval(() => {
      setRetryCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [retryCountdown > 0]);

  useEffect(() => {
    return () => {
      activeControllerRef.current?.abort();
    };
  }, []);

  const fetchLeaderboard = useCallback(
    async (targetRegion: RegionCode, bypassCache = false) => {
      activeControllerRef.current?.abort();
      const controller = new AbortController();
      activeControllerRef.current = controller;

      if (bypassCache) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setErrorState(null);
      setStaleNotice(null);

      try {
        const params = new URLSearchParams({
          region: targetRegion,
          limit: '25',
        });
        if (bypassCache) {
          params.set('refresh', '1');
        }

        const res = await fetch(`/api/leaderboard?${params.toString()}`, {
          method: 'GET',
          cache: 'no-store',
          signal: controller.signal,
        });

        let payload: (ChallengerLeaderboardResult & { stale?: boolean; notice?: string }) | null = null;
        try {
          const text = await res.text();
          payload = text ? (JSON.parse(text) as ChallengerLeaderboardResult & { stale?: boolean; notice?: string }) : null;
        } catch {
          payload = null;
        }

        if (activeControllerRef.current !== controller) return;

        if (!res.ok || !payload?.success || !payload?.data) {
          const retryHeader = res.headers.get('Retry-After');
          const parsedHeader = retryHeader ? parseInt(retryHeader, 10) : undefined;
          const retrySeconds =
            payload?.retryAfterSeconds ??
            (parsedHeader && Number.isFinite(parsedHeader) ? parsedHeader : undefined);

          if (res.status === 429 && retrySeconds && retrySeconds > 0) {
            setRetryCountdown(retrySeconds);
          }

          setErrorState({
            status: payload?.status ?? res.status,
            code: payload?.code,
            message: payload?.error || '',
            retryAfterSeconds: retrySeconds,
          });
          return;
        }

        setData(payload.data);
        setStaleNotice(payload.stale ? payload.notice || null : null);
        setRetryCountdown(0);
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        if (activeControllerRef.current !== controller) return;
        setErrorState({
          status: 500,
          code: 'NETWORK_ERROR',
          message: '',
        });
      } finally {
        if (activeControllerRef.current === controller) {
          activeControllerRef.current = null;
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    void fetchLeaderboard(region, false);
  }, [region, fetchLeaderboard]);

  const handleRegionChange = (nextRegion: RegionCode) => {
    if (nextRegion === region) return;
    setRegion(nextRegion);
  };

  const handleRefresh = () => {
    if (isRefreshing || isLoading || retryCountdown > 0) return;
    void fetchLeaderboard(region, true);
  };

  const normalizedSelected = selectedRiotId?.trim().toLowerCase();

  return (
    <div className="w-full space-y-3">
      {/* Live Rank Promotion Cutoffs Strip (Challenger & Grandmaster) */}
      <RankCutoffsCard
        region={region}
        cutoffs={data?.cutoffs}
        isLoading={isLoading}
        hasError={Boolean(errorState)}
      />

      <section
        aria-label={getPlayerText(language, 'lb_aria')}
        className="w-full station-paper overflow-hidden"
      >
      {/* Header Toolbar */}
      <div className="px-4 py-3 border-b border-[var(--divider-hairline)] flex flex-wrap items-center justify-between gap-2.5 bg-[var(--route-tint)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <RankCrest tier={data?.displayTier || data?.tier || 'CHALLENGER'} size="md" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-headline text-lg font-bold text-on-surface">
                {data?.displayTier === 'GRANDMASTER'
                  ? getPlayerText(language, 'lb_title_gm')
                  : getPlayerText(language, 'lb_title')}
              </h2>
              {data && (
                <span className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded-xs bg-[var(--bg-slot)] text-caption tabular-nums text-[var(--text-muted)]">
                  {data.displayTier === 'GRANDMASTER'
                    ? getPlayerText(language, 'lb_count_gm', {
                        count: formatCount(
                          data.cutoffs?.grandmaster.totalPlayers || data.entries.length,
                          language
                        ),
                      })
                    : getPlayerText(language, 'lb_count', {
                        count: formatCount(data.totalChallengers, language),
                      })}
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {getPlayerText(language, 'lb_subtitle')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap max-w-full">
          {/* Region Selector Pills */}
          <Tabs
            variant="segmented"
            ariaLabel={getPlayerText(language, 'lb_region_aria')}
            items={REGION_LIST.map((opt) => ({
              value: opt.code,
              label: opt.label,
              title: getLocalizedRegionLabel(opt.code, isEn, 'name'),
            }))}
            value={region}
            onChange={handleRegionChange}
          />

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading || isRefreshing || retryCountdown > 0}
            className="station-secondary px-2.5 inline-flex items-center gap-1.5 rounded-md bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-caption font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed transition-colors"
            title={getPlayerText(language, 'lb_refresh_title')}
          >
            <RefreshCw className={cn('w-3.5 h-3.5', isRefreshing && 'animate-spin')} />
            <span className="tabular-nums">
              {retryCountdown > 0 ? `${retryCountdown}s` : t('refresh')}
            </span>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="station-target station-secondary inline-flex items-center justify-center rounded-md bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
              aria-label={getPlayerText(language, 'lb_close_aria')}
              title={getPlayerText(language, 'lb_close_title')}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Stale Cache Notice */}
      {staleNotice && !errorState && (
        <div
          role="status"
          className="mx-4 mt-3 px-3 py-2 rounded-md border flex items-center gap-2 text-xs"
          style={{
            backgroundColor: 'var(--tier-b-bg)',
            borderColor: 'color-mix(in srgb, var(--tier-b) 35%, var(--bg-surface))',
            color: 'var(--text-primary)',
          }}
        >
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span className="text-[var(--text-primary)]">{staleNotice}</span>
        </div>
      )}

      {/* Honest HTTP Error State */}
      {errorState && (
        <div className="p-4">
          <div
            className="p-3.5 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{
              backgroundColor: 'var(--tier-s-bg)',
              borderColor: 'color-mix(in srgb, var(--tier-s) 35%, var(--bg-surface))',
            }}
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle
                className="w-4 h-4 shrink-0 mt-0.5"
                style={{ color: 'var(--delta-bad)' }}
              />
              <div className="text-xs space-y-0.5">
                <div className="font-bold flex items-center gap-2" style={{ color: 'var(--delta-bad)' }}>
                  <span>
                    {getPlayerText(language, 'lb_error_title', {
                      region: region.toUpperCase(),
                    })}
                  </span>
                  <span className="px-1.5 py-0.5 rounded-xs bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-caption tabular-nums">
                    HTTP {errorState.status}
                  </span>
                </div>
                <p className="text-[var(--text-primary)] leading-relaxed">
                  {getLocalizedRiotErrorMessage(
                    isEn,
                    errorState.status,
                    errorState.code,
                    errorState.message,
                    errorState.retryAfterSeconds,
                    region
                  )}
                </p>
              </div>
            </div>

            {errorState.status === 429 && retryCountdown > 0 ? (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--bg-slot)] border border-[var(--border-strong)] text-xs tabular-nums font-bold text-[var(--text-primary)] shrink-0">
                <Clock className="w-3.5 h-3.5 text-[var(--text-primary)]" />
                <span>
                  {getPlayerText(language, 'lb_retry_in', {
                    seconds: retryCountdown,
                  })}
                </span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void fetchLeaderboard(region, false)}
                disabled={isLoading || retryCountdown > 0}
                className="px-3 py-1.5 rounded-md bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-primary)] shrink-0 transition-colors"
              >
                {getPlayerText(language, 'lb_retry')}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoading && !errorState && (
        <div className="hairline-divide-y ">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="h-10 flex items-center justify-between px-4 gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-6 h-4 rounded-xs bg-[var(--bg-slot)]" />
                <div className="w-6 h-6 rounded-xs bg-[var(--bg-slot)]" />
                <div className="w-36 h-4 rounded-xs bg-[var(--bg-slot)]" />
              </div>
              <div className="flex items-center gap-4">
                <div className="w-14 h-4 rounded-xs bg-[var(--bg-slot)]" />
                <div className="w-16 h-4 rounded-xs bg-[var(--bg-slot)] hidden sm:block" />
                <div className="w-12 h-4 rounded-xs bg-[var(--bg-slot)]" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* High-Density Leaderboard Table */}
      {!isLoading && !errorState && data && (
        <>
          {data.entries.length === 0 ? (
            <div className="p-8 text-center text-body text-[var(--text-muted)]">
              <Cat />
              {getPlayerText(language, 'lb_empty', {
                region: region.toUpperCase(),
              })}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full table-fixed border-collapse text-left tabular-nums">
                <thead>
                  <tr className="bg-[var(--board)] text-caption font-bold text-[var(--board-head)]">
                    <th className="w-12 px-1.5 py-2 sm:w-16 sm:pl-4">{t('rank')}</th>
                    <th className="py-2 px-2">
                      {getPlayerText(language, 'lb_col_player')}
                    </th>
                    <th className="w-14 px-1.5 py-2 text-right sm:w-24">LP</th>
                    <th className="py-2 px-2 text-right hidden sm:table-cell w-28">
                      {getPlayerText(language, 'lb_col_wl')}
                    </th>
                    <th className="w-[68px] px-1.5 py-2 text-right sm:w-24 sm:pr-4">
                      {t('top4_rate')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--divider-hairline)] text-xs">
                  {data.entries.map((entry: ChallengerLeaderboardEntry) => {
                    const isSelected =
                      Boolean(normalizedSelected) &&
                      entry.riotId.toLowerCase() === normalizedSelected;

                    const displayGameName = localizeChallengerFallbackName(
                      entry.gameName,
                      isEn
                    );

                    const rankColor =
                      entry.rank === 1
                        ? 'var(--tier-b-text)'
                        : entry.rank <= 3
                        ? 'var(--text-primary)'
                        : 'var(--text-muted)';

                    return (
                      <tr
                        key={entry.puuid || `${entry.rank}-${entry.riotId}`}
                        onClick={() => onSelectPlayer(entry.riotId, region)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onSelectPlayer(entry.riotId, region);
                          }
                        }}
                        tabIndex={0}
                        role="button"
                        aria-label={getPlayerText(
                          language,
                          'lb_view_profile_aria',
                          { riotId: entry.riotId }
                        )}
                        className={cn(
                          'group cursor-pointer focus-visible:outline-none focus-visible:bg-[var(--bg-elevated)]',
                          isSelected
                            ? 'bg-[var(--bg-elevated)]'
                            : 'surface-row-hover'
                        )}
                      >
                        <td className="px-1.5 py-2 tabular-nums sm:pl-4 font-bold">
                          <span
                            className="inline-flex items-center justify-center min-w-[26px] px-1 py-0.5 rounded-xs text-caption"
                            style={{
                              color: rankColor,
                              backgroundColor:
                                entry.rank === 1 ? 'var(--tier-b)' : entry.rank <= 3 ? 'var(--bg-slot)' : 'transparent',
                            }}
                          >
                            #{entry.rank}
                          </span>
                        </td>

                        <td className="py-2.5 px-2 min-w-0">
                          <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
                            <RankCrest
                              tier={entry.tier || data.tier || 'CHALLENGER'}
                              size="sm"
                            />
                            <span className="min-w-0 break-words font-semibold text-on-surface group-hover:text-on-surface">
                              {displayGameName}
                            </span>
                            <span className="text-caption tabular-nums text-[var(--text-muted)]">
                              #{entry.tagLine}
                            </span>

                            {entry.hotStreak && (
                              <span
                                className="px-1.5 py-0.5 rounded-xs text-caption font-bold"
                                style={{
                                  backgroundColor: 'var(--tier-a-bg)',
                                  color: 'var(--text-primary)',
                                }}
                              >
                                {getPlayerText(language, 'lb_hot_streak')}
                              </span>
                            )}

                            {entry.freshBlood && (
                              <span className="px-1.5 py-0.5 rounded-xs text-caption font-bold bg-[var(--bg-elevated)] text-[var(--text-primary)]">
                                {getPlayerText(language, 'lb_fresh_blood')}
                              </span>
                            )}

                            <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                          </div>
                        </td>

                        <td className="py-2.5 px-2 text-right tabular-nums font-bold text-[var(--text-primary)]">
                          {formatCount(entry.leaguePoints, language)}
                        </td>

                        <td className="py-2.5 px-2 text-right tabular-nums text-caption text-[var(--text-secondary)] hidden sm:table-cell">
                          <span className="text-[var(--text-primary)] font-semibold">
                            {entry.wins}W
                          </span>
                          <span className="text-[var(--text-muted)] mx-1">/</span>
                          <span>{entry.losses}L</span>
                        </td>

                        <td className="py-2.5 pl-2 pr-4 text-right tabular-nums font-semibold">
                          <span
                            style={{
                              color:
                                entry.winRate >= 55
                                  ? 'var(--delta-good)'
                                  : 'var(--text-secondary)',
                            }}
                          >
                            {entry.winRate.toFixed(1)}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Footer Telemetry Bar */}
          <div className="px-4 py-2 bg-[var(--bg-slot)] border-t border-[var(--divider-hairline)] flex flex-wrap gap-1 items-center justify-between text-caption text-[var(--text-muted)] tabular-nums">
            <span>
              {data.leagueName || `${region.toUpperCase()} Challenger`}
            </span>
            <span>
              {getPlayerText(language, 'lb_footer_cache')}{' '}
              {data.cacheSource === 'supabase'
                ? 'Supabase'
                : data.cacheSource === 'memory'
                ? 'Memory'
                : 'Riot Live'}
            </span>
          </div>
        </>
      )}
      </section>
    </div>
  );
};
