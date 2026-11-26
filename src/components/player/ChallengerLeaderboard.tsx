'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { cn } from '@/lib/utils';
import { usePreferences } from '@/context/PreferencesContext';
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
        className="w-full surface-card-flat overflow-hidden"
      >
      {/* Header Toolbar */}
      <div className="px-4 py-3 border-b border-[var(--divider-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <RankCrest tier={data?.tier || 'CHALLENGER'} size="md" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight truncate">
                {getPlayerText(language, 'lb_title')}
              </h2>
              {data && (
                <span className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded bg-[var(--bg-slot)] text-[10px] font-mono text-[var(--text-muted)] tabular-nums">
                  {getPlayerText(language, 'lb_count', {
                    count: data.totalChallengers,
                  })}
                </span>
              )}
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] truncate">
              {getPlayerText(language, 'lb_subtitle')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {/* Region Selector Pills */}
          <div
            role="tablist"
            aria-label={getPlayerText(language, 'lb_region_aria')}
            className="inline-flex items-center p-0.5 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)]"
          >
            {REGION_LIST.map((opt) => {
              const active = region === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleRegionChange(opt.code)}
                  className={cn(
                    'px-2.5 py-1 rounded text-[11px] font-bold transition-colors whitespace-nowrap',
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] border border-[var(--border-strong)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                  )}
                  title={getLocalizedRegionLabel(opt.code, isEn, 'name')}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading || isRefreshing || retryCountdown > 0}
            className="h-7 px-2.5 inline-flex items-center gap-1.5 rounded-md bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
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
              className="h-7 w-7 inline-flex items-center justify-center rounded-md bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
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
            borderColor: 'color-mix(in srgb, var(--tier-b) 35%, transparent)',
            color: 'var(--tier-b)',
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
              borderColor: 'color-mix(in srgb, var(--tier-s) 35%, transparent)',
            }}
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle
                className="w-4 h-4 shrink-0 mt-0.5"
                style={{ color: 'var(--tier-s)' }}
              />
              <div className="text-xs space-y-0.5">
                <div className="font-bold flex items-center gap-2" style={{ color: 'var(--tier-s)' }}>
                  <span>
                    {getPlayerText(language, 'lb_error_title', {
                      region: region.toUpperCase(),
                    })}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[10px] font-mono tabular-nums">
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
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--bg-slot)] border border-[var(--border-strong)] text-xs font-mono font-bold text-[var(--text-primary)] tabular-nums shrink-0">
                <Clock className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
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
        <div className="hairline-divide-y animate-pulse">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="h-10 flex items-center justify-between px-4 gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-6 h-4 rounded bg-[var(--bg-slot)]" />
                <div className="w-6 h-6 rounded-full bg-[var(--bg-slot)]" />
                <div className="w-36 h-4 rounded bg-[var(--bg-slot)]" />
              </div>
              <div className="flex items-center gap-4">
                <div className="w-14 h-4 rounded bg-[var(--bg-slot)]" />
                <div className="w-16 h-4 rounded bg-[var(--bg-slot)] hidden sm:block" />
                <div className="w-12 h-4 rounded bg-[var(--bg-slot)]" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* High-Density Leaderboard Table */}
      {!isLoading && !errorState && data && (
        <>
          {data.entries.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--text-muted)]">
              {getPlayerText(language, 'lb_empty', {
                region: region.toUpperCase(),
              })}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[var(--bg-slot)]/70 border-b border-[var(--divider-hairline)] text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    <th className="py-2 pl-4 pr-2 w-14">{t('rank')}</th>
                    <th className="py-2 px-2">
                      {getPlayerText(language, 'lb_col_player')}
                    </th>
                    <th className="py-2 px-2 text-right w-24">LP</th>
                    <th className="py-2 px-2 text-right hidden sm:table-cell w-28">
                      {getPlayerText(language, 'lb_col_wl')}
                    </th>
                    <th className="py-2 pl-2 pr-4 text-right w-24">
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
                        ? 'var(--tier-b)'
                        : entry.rank <= 3
                        ? 'var(--accent-primary)'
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
                            ? 'bg-[var(--accent-subtle)]'
                            : 'surface-row-hover'
                        )}
                      >
                        <td className="py-2.5 pl-4 pr-2 font-mono font-bold tabular-nums">
                          <span
                            className="inline-flex items-center justify-center min-w-[26px] px-1 py-0.5 rounded text-[11px]"
                            style={{
                              color: rankColor,
                              backgroundColor:
                                entry.rank <= 3 ? 'var(--bg-slot)' : 'transparent',
                            }}
                          >
                            #{entry.rank}
                          </span>
                        </td>

                        <td className="py-2.5 px-2 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <RankCrest
                              tier={entry.tier || data.tier || 'CHALLENGER'}
                              size="sm"
                            />
                            <span className="font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors truncate max-w-[180px] sm:max-w-[260px]">
                              {displayGameName}
                            </span>
                            <span className="text-[11px] font-mono text-[var(--text-muted)]">
                              #{entry.tagLine}
                            </span>

                            {entry.hotStreak && (
                              <span
                                className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider"
                                style={{
                                  backgroundColor: 'var(--tier-a-bg)',
                                  color: 'var(--tier-a)',
                                }}
                              >
                                {getPlayerText(language, 'lb_hot_streak')}
                              </span>
                            )}

                            {entry.freshBlood && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-[var(--accent-subtle)] text-[var(--accent-primary)]">
                                {getPlayerText(language, 'lb_fresh_blood')}
                              </span>
                            )}

                            <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                          </div>
                        </td>

                        <td className="py-2.5 px-2 text-right font-mono font-bold text-[var(--text-primary)] tabular-nums">
                          {entry.leaguePoints.toLocaleString('en-US')}
                        </td>

                        <td className="py-2.5 px-2 text-right font-mono text-[11px] text-[var(--text-secondary)] tabular-nums hidden sm:table-cell">
                          <span className="text-[var(--accent-primary)] font-semibold">
                            {entry.wins}W
                          </span>
                          <span className="text-[var(--text-muted)] mx-1">/</span>
                          <span>{entry.losses}L</span>
                        </td>

                        <td className="py-2.5 pl-2 pr-4 text-right font-mono font-semibold tabular-nums">
                          <span
                            style={{
                              color:
                                entry.winRate >= 55
                                  ? 'var(--accent-primary)'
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
          <div className="px-4 py-2 bg-[var(--bg-slot)]/70 border-t border-[var(--divider-hairline)] flex items-center justify-between text-[10px] text-[var(--text-muted)] font-mono tabular-nums">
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
