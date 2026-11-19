'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Clock,
  RefreshCw,
  Trophy,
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

export interface ChallengerLeaderboardProps {
  initialRegion?: RegionCode;
  selectedRiotId?: string;
  onSelectPlayer: (riotId: string, region: RegionCode) => void;
  onClose?: () => void;
}

const REGIONS: Array<{ code: RegionCode; label: string; name: string }> = [
  { code: 'vn2', label: 'VN2', name: 'Việt Nam' },
  { code: 'kr', label: 'KR', name: 'Hàn Quốc' },
  { code: 'na1', label: 'NA1', name: 'Bắc Mỹ' },
  { code: 'euw1', label: 'EUW1', name: 'Tây Âu' },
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
  const [region, setRegion] = useState<RegionCode>(initialRegion);
  const [data, setData] = useState<ChallengerLeaderboardData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorState, setErrorState] = useState<LeaderboardErrorState | null>(null);
  const [retryCountdown, setRetryCountdown] = useState<number>(0);

  useEffect(() => {
    setRegion(initialRegion);
  }, [initialRegion]);

  useEffect(() => {
    if (retryCountdown <= 0) return;
    const timer = window.setInterval(() => {
      setRetryCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [retryCountdown]);

  const fetchLeaderboard = useCallback(
    async (targetRegion: RegionCode, bypassCache = false) => {
      if (bypassCache) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setErrorState(null);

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
        });

        const payload = (await res.json()) as ChallengerLeaderboardResult;

        if (!res.ok || !payload.success || !payload.data) {
          const retryHeader = res.headers.get('Retry-After');
          const parsedHeader = retryHeader ? parseInt(retryHeader, 10) : undefined;
          const retrySeconds =
            payload.retryAfterSeconds ??
            (parsedHeader && Number.isFinite(parsedHeader) ? parsedHeader : undefined);

          if (res.status === 429 && retrySeconds && retrySeconds > 0) {
            setRetryCountdown(retrySeconds);
          }

          setErrorState({
            status: payload.status ?? res.status,
            code: payload.code,
            message:
              payload.error ||
              `Không thể tải bảng xếp hạng khu vực ${targetRegion.toUpperCase()} (HTTP ${res.status}).`,
            retryAfterSeconds: retrySeconds,
          });
          return;
        }

        setData(payload.data);
        setRetryCountdown(0);
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : 'Lỗi kết nối khi tải Bảng Xếp Hạng Thách Đấu.';
        setErrorState({
          status: 500,
          code: 'NETWORK_ERROR',
          message,
        });
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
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
    <section
      aria-label="Bảng Xếp Hạng Cao Thủ TFT"
      className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg overflow-hidden"
    >
      {/* Header Toolbar */}
      <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-md bg-[var(--accent-subtle)] border border-[var(--border-strong)] flex items-center justify-center text-[var(--accent-primary)] shrink-0">
            <Trophy className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight truncate">
                Bảng Xếp Hạng Cao Thủ (Top 25)
              </h2>
              {data && (
                <span className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[10px] font-mono text-[var(--text-muted)] tabular-nums">
                  {data.totalChallengers} Thách Đấu
                </span>
              )}
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] truncate">
              Nhấp vào kỳ thủ bất kỳ để xem hồ sơ, biểu đồ radar và lịch sử 20 trận.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {/* Region Selector Pills */}
          <div
            role="tablist"
            aria-label="Chọn khu vực bảng xếp hạng"
            className="inline-flex items-center p-0.5 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)]"
          >
            {REGIONS.map((opt) => {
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
                  title={opt.name}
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
            title="Làm mới dữ liệu Thách Đấu"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', isRefreshing && 'animate-spin')} />
            <span className="tabular-nums">
              {retryCountdown > 0 ? `${retryCountdown}s` : 'Làm mới'}
            </span>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="h-7 w-7 inline-flex items-center justify-center rounded-md bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
              aria-label="Đóng bảng xếp hạng"
              title="Thu gọn bảng xếp hạng"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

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
                  <span>Không thể tải Bảng Xếp Hạng ({region.toUpperCase()})</span>
                  <span className="px-1.5 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[10px] font-mono tabular-nums">
                    HTTP {errorState.status}
                    {errorState.code ? ` · ${errorState.code}` : ''}
                  </span>
                </div>
                <p className="text-[var(--text-primary)] leading-relaxed">
                  {errorState.message}
                </p>
              </div>
            </div>

            {errorState.status === 429 && retryCountdown > 0 ? (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--bg-slot)] border border-[var(--border-strong)] text-xs font-mono font-bold text-[var(--text-primary)] tabular-nums shrink-0">
                <Clock className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>Thử lại sau {retryCountdown}s</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void fetchLeaderboard(region, false)}
                disabled={isLoading || retryCountdown > 0}
                className="px-3 py-1.5 rounded-md bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-primary)] shrink-0 transition-colors"
              >
                Thử lại
              </button>
            )}
          </div>
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoading && !errorState && (
        <div className="p-3 space-y-1.5 animate-pulse">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="h-10 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] flex items-center justify-between px-3 gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-6 h-4 rounded bg-[var(--bg-elevated)]" />
                <div className="w-36 h-4 rounded bg-[var(--bg-elevated)]" />
              </div>
              <div className="flex items-center gap-4">
                <div className="w-14 h-4 rounded bg-[var(--bg-elevated)]" />
                <div className="w-16 h-4 rounded bg-[var(--bg-elevated)] hidden sm:block" />
                <div className="w-12 h-4 rounded bg-[var(--bg-elevated)]" />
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
              Chưa có dữ liệu Thách Đấu cho cụm máy chủ {region.toUpperCase()}.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[var(--bg-slot)] border-b border-[var(--border-subtle)] text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    <th className="py-2 pl-4 pr-2 w-14">Hạng</th>
                    <th className="py-2 px-2">Kỳ Thủ / Riot ID</th>
                    <th className="py-2 px-2 text-right w-24">LP</th>
                    <th className="py-2 px-2 text-right hidden sm:table-cell w-28">
                      Thắng / Thua
                    </th>
                    <th className="py-2 pl-2 pr-4 text-right w-24">Top 4%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                  {data.entries.map((entry: ChallengerLeaderboardEntry) => {
                    const isSelected =
                      Boolean(normalizedSelected) &&
                      entry.riotId.toLowerCase() === normalizedSelected;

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
                        aria-label={`Xem hồ sơ ${entry.riotId}`}
                        className={cn(
                          'group cursor-pointer transition-colors focus-visible:outline-none focus-visible:bg-[var(--bg-elevated)]',
                          isSelected
                            ? 'bg-[var(--accent-subtle)]'
                            : 'hover:bg-[var(--bg-elevated)]'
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
                            <span className="font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors truncate max-w-[200px] sm:max-w-[280px]">
                              {entry.gameName}
                            </span>
                            <span className="text-[11px] font-mono text-[var(--text-muted)]">
                              #{entry.tagLine}
                            </span>

                            {entry.hotStreak && (
                              <span
                                className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border"
                                style={{
                                  backgroundColor: 'var(--tier-a-bg)',
                                  color: 'var(--tier-a)',
                                  borderColor:
                                    'color-mix(in srgb, var(--tier-a) 30%, transparent)',
                                }}
                              >
                                Chuỗi thắng
                              </span>
                            )}

                            {entry.freshBlood && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--border-strong)]">
                                Tân binh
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
          <div className="px-4 py-2 bg-[var(--bg-slot)] border-t border-[var(--border-subtle)] flex items-center justify-between text-[10px] text-[var(--text-muted)] font-mono tabular-nums">
            <span>
              {data.leagueName || `${region.toUpperCase()} Challenger`}
            </span>
            <span>
              Cache 30p · Nguồn:{' '}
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
  );
};
