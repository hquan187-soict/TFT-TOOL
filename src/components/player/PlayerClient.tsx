'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  AlertTriangle,
  Clock,
  Loader2,
  Search,
  Trophy,
  Users,
} from 'lucide-react';
import { RegionCode } from '@/types/tft';
import {
  PlayerLookupResult,
  PlayerProfileData,
} from '@/lib/riot/types';
import {
  savePlayerSummaryToCache,
  usePinnedComps,
} from '@/contexts/PinnedCompsContext';
import { cn } from '@/lib/utils';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { usePreferences } from '@/context/PreferencesContext';
import {
  getLocalizedRegionLabel,
  getLocalizedRiotErrorHeadline,
  getLocalizedRiotErrorMessage,
  getPlayerText,
} from '@/components/player/player-i18n';
import { PlayerHeaderCard } from '@/components/player/PlayerHeaderCard';
import { PlaystyleRadarCard } from '@/components/player/PlaystyleRadarCard';
import { PlacementHistogramCard } from '@/components/player/PlacementHistogramCard';
import { PlayerFavoritesCard } from '@/components/player/PlayerFavoritesCard';
import { ChallengerLeaderboard } from '@/components/player/ChallengerLeaderboard';
import { MatchHistoryList } from '@/components/player/MatchHistoryList';

export interface PlayerErrorInfo {
  status: number;
  code?: string;
  message: string;
  retryAfterSeconds?: number;
}

export interface PlayerClientProps {
  initialRegion: RegionCode;
  initialQuery?: string;
  initialProfile?: PlayerProfileData | null;
  initialError?: PlayerErrorInfo | null;
  initialShowLeaderboard?: boolean;
}

const REGION_CODES: RegionCode[] = ['vn2', 'kr', 'na1', 'euw1'];

const VALID_REGIONS = new Set<RegionCode>(['vn2', 'kr', 'na1', 'euw1']);

function normalizeRegionCode(raw?: string | null): RegionCode {
  const lower = (raw || 'vn2').trim().toLowerCase() as RegionCode;
  return VALID_REGIONS.has(lower) ? lower : 'vn2';
}

export const PlayerClient: React.FC<PlayerClientProps> = ({
  initialRegion,
  initialQuery = '',
  initialProfile = null,
  initialError = null,
  initialShowLeaderboard = false,
}) => {
  const searchParams = useSearchParams();
  const { language } = usePreferences();
  const isEn = language === 'en';
  const { friends, isMounted, updateFriendSummary } = usePinnedComps();

  const [region, setRegion] = useState<RegionCode>(initialRegion);
  const [query, setQuery] = useState<string>(initialQuery);
  const [profile, setProfile] = useState<PlayerProfileData | null>(initialProfile);
  const [errorInfo, setErrorInfo] = useState<PlayerErrorInfo | null>(initialError);
  const [staleNotice, setStaleNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [showLeaderboard, setShowLeaderboard] = useState<boolean>(
    initialShowLeaderboard || (!initialProfile && !initialError && !initialQuery)
  );
  const [championFilter, setChampionFilter] = useState<string | null>(null);
  const [rateLimitCountdown, setRateLimitCountdown] = useState<number>(
    initialError?.status === 429 && initialError.retryAfterSeconds
      ? initialError.retryAfterSeconds
      : 0
  );
  const [refreshCooldown, setRefreshCooldown] = useState<number>(0);

  const profileSectionRef = useRef<HTMLDivElement | null>(null);
  const activeFetchControllerRef = useRef<AbortController | null>(null);
  const lastHandledSearchKeyRef = useRef<string>(
    initialQuery.trim()
      ? `${initialRegion}:${initialQuery.trim().toLowerCase()}`
      : ''
  );

  // Sync player rank & playstyle summary into Left Wing W5 localStorage cache
  useEffect(() => {
    if (!profile) return;
    const summaryPayload = {
      tier: profile.ranked?.tier,
      tierVi: profile.ranked?.tierVi,
      rank: profile.ranked?.rank,
      leaguePoints: profile.ranked?.leaguePoints,
      avgPlacement: profile.stats.avgPlacement,
      top4Rate: profile.stats.top4Rate,
      updatedAt: profile.cachedAt || Date.now(),
    };

    savePlayerSummaryToCache({
      gameName: profile.gameName,
      tagLine: profile.tagLine,
      region: profile.region,
      ...summaryPayload,
    });

    updateFriendSummary(
      profile.gameName,
      profile.tagLine,
      profile.region,
      summaryPayload
    );
  }, [profile, updateFriendSummary]);

  // Live 1s countdown for 429 Rate Limit Retry-After
  useEffect(() => {
    if (rateLimitCountdown <= 0) return;
    const timer = window.setInterval(() => {
      setRateLimitCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [rateLimitCountdown > 0]);

  // Live 1s countdown for manual refresh cooldown
  useEffect(() => {
    if (refreshCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setRefreshCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [refreshCooldown > 0]);

  useEffect(() => {
    return () => {
      activeFetchControllerRef.current?.abort();
    };
  }, []);

  const executePlayerLookup = useCallback(
    async (
      targetRegion: RegionCode,
      rawQuery: string,
      options?: { bypassCache?: boolean; syncUrl?: boolean; scrollToProfile?: boolean }
    ) => {
      const trimmedQuery = rawQuery.trim();
      if (!trimmedQuery) return;

      const lookupKey = `${targetRegion}:${trimmedQuery.toLowerCase()}`;
      lastHandledSearchKeyRef.current = lookupKey;

      if (options?.syncUrl !== false && typeof window !== 'undefined') {
        const params = new URLSearchParams();
        params.set('region', targetRegion);
        params.set('q', trimmedQuery);
        window.history.pushState(null, '', `/player?${params.toString()}`);
      }

      activeFetchControllerRef.current?.abort();
      const controller = new AbortController();
      activeFetchControllerRef.current = controller;

      const isManualRefresh = Boolean(options?.bypassCache);
      if (isManualRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
        setErrorInfo(null);
      }
      setStaleNotice(null);

      try {
        const apiParams = new URLSearchParams({
          region: targetRegion,
          q: trimmedQuery,
        });
        if (isManualRefresh) {
          apiParams.set('refresh', '1');
        }

        const res = await fetch(`/api/player?${apiParams.toString()}`, {
          method: 'GET',
          cache: 'no-store',
          signal: controller.signal,
        });

        let payload: (PlayerLookupResult & {
          remainingCooldownSeconds?: number;
          stale?: boolean;
          notice?: string;
        }) | null = null;
        try {
          const text = await res.text();
          payload = text
            ? (JSON.parse(text) as PlayerLookupResult & {
                remainingCooldownSeconds?: number;
                stale?: boolean;
                notice?: string;
              })
            : null;
        } catch {
          payload = null;
        }

        if (activeFetchControllerRef.current !== controller) return;

        if (!res.ok || !payload?.success || !payload?.data) {
          const retryHeader = res.headers.get('Retry-After');
          const parsedHeader = retryHeader ? parseInt(retryHeader, 10) : undefined;
          const retrySeconds =
            payload?.retryAfterSeconds ??
            payload?.remainingCooldownSeconds ??
            (parsedHeader && Number.isFinite(parsedHeader) ? parsedHeader : undefined);

          const status = payload?.status ?? res.status;

          if (status === 429 && retrySeconds && retrySeconds > 0) {
            if (payload?.code === 'COOLDOWN_ACTIVE') {
              setRefreshCooldown(retrySeconds);
            } else {
              setRateLimitCountdown(retrySeconds);
            }
          }

          if (!isManualRefresh) {
            setProfile(null);
          }

          setErrorInfo({
            status,
            code: payload?.code,
            message: payload?.error || '',
            retryAfterSeconds: retrySeconds,
          });
          return;
        }

        setProfile(payload.data);
        setStaleNotice(payload.stale ? payload.notice || null : null);
        setErrorInfo(null);
        setChampionFilter(null);
        setRateLimitCountdown(0);

        if (isManualRefresh) {
          setRefreshCooldown(300);
        }

        if (options?.scrollToProfile) {
          window.requestAnimationFrame(() => {
            profileSectionRef.current?.scrollIntoView({
              behavior: 'smooth',
              block: 'start',
            });
          });
        }
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        if (activeFetchControllerRef.current !== controller) return;
        setErrorInfo({
          status: 500,
          code: 'NETWORK_ERROR',
          message: '',
        });
      } finally {
        if (activeFetchControllerRef.current === controller) {
          activeFetchControllerRef.current = null;
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    []
  );

  // Sync URL navigation changes (e.g., clicking a friend from Left Wing W5)
  useEffect(() => {
    const paramRegion = normalizeRegionCode(searchParams.get('region'));
    const paramQ =
      searchParams.get('q') ||
      (searchParams.get('gameName')
        ? searchParams.get('tagLine')
          ? `${searchParams.get('gameName')}#${searchParams.get('tagLine')}`
          : searchParams.get('gameName') || ''
        : '');

    if (!paramQ.trim()) return;

    const incomingKey = `${paramRegion}:${paramQ.trim().toLowerCase()}`;
    if (incomingKey === lastHandledSearchKeyRef.current) return;

    setRegion(paramRegion);
    setQuery(paramQ);
    setShowLeaderboard(false);
    void executePlayerLookup(paramRegion, paramQ, {
      syncUrl: false,
      scrollToProfile: true,
    });
  }, [searchParams, executePlayerLookup]);

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!query.trim() || isLoading) return;
    setShowLeaderboard(false);
    void executePlayerLookup(region, query, { syncUrl: true });
  };

  const handleQuickFriendInspect = (targetQuery: string, targetRegion: RegionCode) => {
    setRegion(targetRegion);
    setQuery(targetQuery);
    setShowLeaderboard(false);
    void executePlayerLookup(targetRegion, targetQuery, {
      syncUrl: true,
      scrollToProfile: true,
    });
  };

  const handleSelectChallenger = (riotId: string, targetRegion: RegionCode) => {
    setRegion(targetRegion);
    setQuery(riotId);
    setShowLeaderboard(false);
    void executePlayerLookup(targetRegion, riotId, {
      syncUrl: true,
      scrollToProfile: true,
    });
  };

  const handleRefreshProfile = () => {
    if (!profile || isRefreshing || refreshCooldown > 0) return;
    const fullRiotId = `${profile.gameName}#${profile.tagLine}`;
    void executePlayerLookup(profile.region, fullRiotId, {
      bypassCache: true,
      syncUrl: false,
    });
  };

  const handleChampionFilterFromFavorites = (characterIdOrName: string) => {
    setChampionFilter((prev) =>
      prev && prev.toLowerCase() === characterIdOrName.toLowerCase()
        ? null
        : characterIdOrName
    );
    const matchSection = document.getElementById('match-history-section');
    matchSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const defaultTagHint = region === 'vn2' ? 'VN2' : region.toUpperCase();

  return (
    <div className="w-full space-y-4">
      {/* Search Bar & Quick Friends + Leaderboard Toggle */}
      <div className="surface-card-flat p-3 sm:p-3.5 space-y-2.5">
        <form
          onSubmit={handleFormSubmit}
          className="flex flex-col sm:flex-row items-stretch gap-2"
        >
          {/* Region Selector (<CustomSelect>) */}
          <CustomSelect
            options={REGION_CODES.map((code) => ({
              value: code,
              label: getLocalizedRegionLabel(code, isEn, 'full'),
            }))}
            value={region}
            onChange={(val) => setRegion(val as RegionCode)}
            ariaLabel={getPlayerText(language, 'select_region_aria')}
            fixedWidthClass="w-full sm:w-[184px]"
            size="md"
            triggerClassName="!h-10"
          />

          {/* Riot ID Input */}
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[var(--text-muted)]">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={getPlayerText(language, 'search_placeholder', {
                tag: defaultTagHint,
              })}
              className="w-full h-10 pl-9 pr-3 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-[8px] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-border)]"
            />
          </div>

          {/* Submit (Primary Warm Gold CTA) + Leaderboard Toggle Cluster */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="submit"
              disabled={isLoading || !query.trim()}
              className="btn-gold-solid h-10 px-5 flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-xs whitespace-nowrap cursor-pointer"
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

            <button
              type="button"
              onClick={() => setShowLeaderboard((prev) => !prev)}
              aria-expanded={showLeaderboard}
              className={cn(
                'h-10 px-3.5 inline-flex items-center justify-center gap-1.5 rounded-[8px] border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                showLeaderboard
                  ? 'bg-[var(--accent-subtle)] border-[var(--accent-border)] text-[var(--accent-primary)]'
                  : 'bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-primary)]'
              )}
            >
              <Trophy className="w-3.5 h-3.5 shrink-0" />
              <span>{getPlayerText(language, 'leaderboard_toggle')}</span>
            </button>
          </div>
        </form>

        {/* Quick Friends Chips (Synced from Left Wing W5) + Default Hint */}
        <div className="hairline-divider pt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="inline-flex items-center gap-1 text-[var(--text-muted)] font-medium shrink-0">
              <Users className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>{getPlayerText(language, 'friends_label')}</span>
            </span>

            {isMounted && friends.length > 0 ? (
              friends.slice(0, 8).map((friend) => {
                const fullId = `${friend.gameName}#${friend.tagLine}`;
                const isActive =
                  profile &&
                  profile.gameName.toLowerCase() === friend.gameName.toLowerCase() &&
                  profile.tagLine.toLowerCase() === friend.tagLine.toLowerCase() &&
                  profile.region === friend.region;

                return (
                  <button
                    key={friend.id}
                    type="button"
                    onClick={() => handleQuickFriendInspect(fullId, friend.region)}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-[11px] transition-colors',
                      isActive
                        ? 'bg-[var(--accent-subtle)] border-[var(--accent-primary)] text-[var(--accent-primary)] font-semibold'
                        : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-primary)]'
                    )}
                    title={getPlayerText(language, 'friend_lookup_title', {
                      riotId: fullId,
                      region: friend.region.toUpperCase(),
                    })}
                  >
                    <span className="truncate max-w-[140px]">{friend.gameName}</span>
                    <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase">
                      {friend.region}
                    </span>
                    {typeof friend.cachedSummary?.avgPlacement === 'number' && (
                      <span className="text-[10px] font-mono font-semibold text-[var(--accent-primary)] tabular-nums">
                        #{friend.cachedSummary.avgPlacement.toFixed(1)}
                      </span>
                    )}
                  </button>
                );
              })
            ) : (
              <button
                type="button"
                onClick={() => handleQuickFriendInspect('Ngườibàkhôngtay#qh187', 'vn2')}
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] text-[11px] font-mono text-[var(--accent-primary)] transition-colors"
              >
                <span>Ngườibàkhôngtay#qh187</span>
                <span className="text-[10px] text-[var(--text-muted)]">VN2</span>
              </button>
            )}
          </div>

          <span className="text-[10px] text-[var(--text-muted)] font-mono">
            {getPlayerText(language, 'default_tag_hint', { tag: defaultTagHint })}
          </span>
        </div>
      </div>

      {/* Toggleable Challenger Leaderboard */}
      {showLeaderboard && (
        <ChallengerLeaderboard
          initialRegion={region}
          selectedRiotId={profile ? `${profile.gameName}#${profile.tagLine}` : undefined}
          onSelectPlayer={handleSelectChallenger}
          onClose={() => setShowLeaderboard(false)}
        />
      )}

      {/* Honest HTTP Error Banner */}
      {errorInfo && (
        <div
          role="alert"
          className="w-full p-4 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{
            backgroundColor: 'var(--tier-s-bg)',
            borderColor: 'color-mix(in srgb, var(--tier-s) 35%, transparent)',
          }}
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              className="w-5 h-5 shrink-0 mt-0.5"
              style={{ color: 'var(--tier-s)' }}
            />
            <div className="text-xs space-y-1">
              <div
                className="font-bold flex items-center gap-2 flex-wrap"
                style={{ color: 'var(--tier-s)' }}
              >
                <span>
                  {getLocalizedRiotErrorHeadline(
                    errorInfo.status,
                    errorInfo.code,
                    isEn
                  )}
                </span>
              </div>
              <p className="text-[var(--text-primary)] leading-relaxed">
                {getLocalizedRiotErrorMessage(
                  isEn,
                  errorInfo.status,
                  errorInfo.code,
                  errorInfo.message,
                  errorInfo.retryAfterSeconds
                )}
              </p>
            </div>
          </div>

          {errorInfo.status === 429 && rateLimitCountdown > 0 && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-strong)] text-xs font-mono font-bold text-[var(--text-primary)] tabular-nums shrink-0">
              <Clock className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>Retry-After: {rateLimitCountdown}s</span>
            </div>
          )}
        </div>
      )}

      {/* Loading Skeleton while switching players */}
      {isLoading && (
        <div className="space-y-4 animate-pulse">
          <div className="h-28 surface-card-flat p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-lg bg-[var(--bg-slot)]" />
              <div className="space-y-2">
                <div className="w-44 h-5 rounded bg-[var(--bg-slot)]" />
                <div className="w-28 h-3.5 rounded bg-[var(--bg-slot)]" />
              </div>
            </div>
            <div className="hidden sm:flex gap-2">
              <div className="w-24 h-10 rounded bg-[var(--bg-slot)]" />
              <div className="w-24 h-10 rounded bg-[var(--bg-slot)]" />
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
            <div className="lg:col-span-5 h-72 surface-card-flat" />
            <div className="lg:col-span-7 h-72 surface-card-flat" />
          </div>
        </div>
      )}

      {/* Stale Cache Notice */}
      {staleNotice && !isLoading && profile && (
        <div
          role="status"
          className="w-full px-4 py-2.5 rounded-lg border flex items-center gap-2.5 text-xs"
          style={{
            backgroundColor: 'var(--tier-b-bg)',
            borderColor: 'color-mix(in srgb, var(--tier-b) 35%, transparent)',
            color: 'var(--tier-b)',
          }}
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span className="text-[var(--text-primary)]">{staleNotice}</span>
        </div>
      )}

      {/* Loaded Player Profile: R2 Overview + R3 Match History */}
      {!isLoading && profile && (
        <div ref={profileSectionRef} className="space-y-4">
          <PlayerHeaderCard
            profile={profile}
            onRefresh={handleRefreshProfile}
            isRefreshing={isRefreshing}
            cooldownSeconds={refreshCooldown}
          />

          {/* Tactics.tools 5-Axis Radar + Placement Histogram */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
            <div className="lg:col-span-5">
              <PlaystyleRadarCard playstyle={profile.playstyle} />
            </div>
            <div className="lg:col-span-7">
              <PlacementHistogramCard playstyle={profile.playstyle} />
            </div>
          </div>

          {/* Signature Champions & Traits (Clicking a Champion filters MatchHistoryList) */}
          <PlayerFavoritesCard
            topUnits={profile.playstyle.topUnits}
            topTraits={profile.playstyle.topTraits}
            onSelectChampionFilter={handleChampionFilterFromFavorites}
          />

          {/* Filterable 20-Match History List */}
          <MatchHistoryList
            matches={profile.matches}
            selectedChampion={championFilter}
            onSelectChampionChange={setChampionFilter}
          />
        </div>
      )}

      {/* Empty Intro State when no profile & leaderboard collapsed */}
      {!isLoading && !profile && !errorInfo && !showLeaderboard && (
        <div className="w-full p-8 surface-card-flat text-center space-y-3">
          <div className="w-10 h-10 rounded-md bg-[var(--bg-slot)] border border-[var(--border-strong)] flex items-center justify-center mx-auto text-[var(--accent-primary)]">
            <Search className="w-5 h-5" />
          </div>
          <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
            {getPlayerText(language, 'empty_intro_title')}
          </h3>
          <p className="text-xs text-[var(--text-secondary)] max-w-lg mx-auto leading-relaxed">
            {getPlayerText(language, 'empty_intro_desc')}
          </p>
          <div className="pt-1 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setShowLeaderboard(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[var(--accent-subtle)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--accent-primary)] hover:opacity-90 transition-opacity"
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>{getPlayerText(language, 'open_leaderboard_btn')}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
