'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import {
  Award,
  BookmarkCheck,
  BookmarkPlus,
  Clock,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { PlayerProfileData, PlayerRankedInfo } from '@/lib/riot/types';
import {
  buildPlayerSummaryCacheKey,
  FriendRegion,
  usePinnedComps,
} from '@/contexts/PinnedCompsContext';
import { usePreferences } from '@/context/PreferencesContext';
import { cn } from '@/lib/utils';

export interface PlayerHeaderCardProps {
  profile: PlayerProfileData;
  onRefresh: () => void;
  isRefreshing?: boolean;
  cooldownSeconds?: number;
}

function normalizeToFriendRegion(region: string): FriendRegion {
  const lower = region.toLowerCase();
  if (lower === 'kr' || lower === 'na1' || lower === 'euw1' || lower === 'vn2') {
    return lower;
  }
  return 'vn2';
}

function formatTierNameEn(tier: string): string {
  const clean = tier.trim().toLowerCase();
  if (!clean) return 'Unranked';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

function getRankAccent(tier?: string): {
  badgeCls: string;
  textCls: string;
  barCls: string;
} {
  switch ((tier || '').toUpperCase()) {
    case 'CHALLENGER':
      return {
        badgeCls:
          'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/40',
        textCls: 'text-amber-700 dark:text-amber-300',
        barCls: 'bg-amber-500 dark:bg-amber-400',
      };
    case 'GRANDMASTER':
      return {
        badgeCls:
          'bg-rose-500/12 text-rose-800 dark:text-rose-300 border-rose-500/40',
        textCls: 'text-rose-700 dark:text-rose-300',
        barCls: 'bg-rose-500 dark:bg-rose-400',
      };
    case 'MASTER':
      return {
        badgeCls:
          'bg-purple-500/12 text-purple-800 dark:text-purple-300 border-purple-500/40',
        textCls: 'text-purple-700 dark:text-purple-300',
        barCls: 'bg-purple-500 dark:bg-purple-400',
      };
    case 'DIAMOND':
      return {
        badgeCls:
          'bg-sky-500/12 text-sky-800 dark:text-sky-300 border-sky-500/40',
        textCls: 'text-sky-700 dark:text-sky-300',
        barCls: 'bg-sky-500 dark:bg-sky-400',
      };
    case 'EMERALD':
      return {
        badgeCls:
          'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border-emerald-500/40',
        textCls: 'text-emerald-700 dark:text-emerald-300',
        barCls: 'bg-emerald-500 dark:bg-emerald-400',
      };
    case 'PLATINUM':
      return {
        badgeCls:
          'bg-teal-500/12 text-teal-800 dark:text-teal-300 border-teal-500/40',
        textCls: 'text-teal-700 dark:text-teal-300',
        barCls: 'bg-teal-500 dark:bg-teal-400',
      };
    case 'GOLD':
      return {
        badgeCls:
          'bg-yellow-500/12 text-yellow-800 dark:text-yellow-300 border-yellow-500/40',
        textCls: 'text-yellow-700 dark:text-yellow-300',
        barCls: 'bg-yellow-500 dark:bg-yellow-400',
      };
    default:
      return {
        badgeCls:
          'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-strong)]',
        textCls: 'text-[var(--text-primary)]',
        barCls: 'bg-[var(--text-muted)]',
      };
  }
}

const RankedStatusRow: React.FC<{
  ranked: PlayerRankedInfo | null;
  language: 'vi' | 'en';
}> = ({ ranked, language }) => {
  const isEn = language === 'en';

  if (!ranked) {
    return (
      <div className="px-3.5 py-2.5 bg-[var(--bg-elevated)] border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-[var(--bg-slot)] border border-[var(--border-strong)] flex items-center justify-center text-[var(--text-muted)] shrink-0">
            <Award className="w-4 h-4" />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {isEn ? 'Ranked TFT' : 'Xếp Hạng TFT'}
            </span>
            <span className="px-2 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-strong)] text-xs font-bold text-[var(--text-secondary)]">
              {isEn ? 'Unranked' : 'Chưa Xếp Hạng'}
            </span>
          </div>
        </div>
        <span className="text-[11px] text-[var(--text-muted)]">
          {isEn
            ? 'No ranked placements recorded this season'
            : 'Chưa có dữ liệu xếp hạng mùa hiện tại'}
        </span>
      </div>
    );
  }

  const accent = getRankAccent(ranked.tier);
  const tierName = isEn ? formatTierNameEn(ranked.tier) : ranked.tierVi;
  const fullTier = ranked.rank ? `${tierName} ${ranked.rank}` : tierName;

  return (
    <div className="px-3.5 py-2.5 bg-[var(--bg-elevated)] border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5 flex-wrap">
        <div
          className={cn(
            'w-7 h-7 rounded-md border flex items-center justify-center shrink-0',
            accent.badgeCls
          )}
        >
          <Award className="w-4 h-4" />
        </div>

        <span
          className={cn(
            'px-2 py-0.5 rounded border text-xs font-bold uppercase tracking-wide',
            accent.badgeCls
          )}
        >
          {fullTier}
        </span>

        <span
          className={cn(
            'text-base font-extrabold font-mono tabular-nums',
            accent.textCls
          )}
        >
          {ranked.leaguePoints.toLocaleString()} LP
        </span>

        {ranked.hotStreak && (
          <span
            className="px-1.5 py-0.5 rounded border border-[var(--border-strong)] bg-[var(--tier-a-bg)] text-[10px] font-mono font-bold uppercase tracking-wider"
            style={{ color: 'var(--tier-a)' }}
          >
            {isEn ? 'HOT STREAK' : 'Chuỗi Thắng'}
          </span>
        )}
      </div>

      <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
        <div className="flex items-center gap-1.5">
          <span className="font-sans text-[11px] text-[var(--text-muted)]">
            {isEn ? 'W/L' : 'Thắng/Thua'}:
          </span>
          <span className="font-bold" style={{ color: 'var(--tier-c)' }}>
            {ranked.wins}W
          </span>
          <span className="text-[var(--text-muted)]">/</span>
          <span className="font-semibold text-[var(--text-secondary)]">
            {ranked.losses}L
          </span>
          <span className="text-[11px] text-[var(--text-muted)]">
            ({ranked.totalGames})
          </span>
        </div>

        <div className="flex items-center gap-2 pl-3 border-l border-[var(--border-subtle)]">
          <span className="font-sans text-[11px] text-[var(--text-muted)]">
            {isEn ? 'Top 4%' : 'Top 4'}:
          </span>
          <span className="font-bold" style={{ color: 'var(--tier-c)' }}>
            {ranked.winRateSeason.toFixed(1)}%
          </span>
          <div className="hidden md:block w-14 h-1.5 rounded-full bg-[var(--bg-slot)] overflow-hidden">
            <div
              className={cn('h-full rounded-full', accent.barCls)}
              style={{ width: `${Math.min(100, Math.max(0, ranked.winRateSeason))}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export const PlayerHeaderCard: React.FC<PlayerHeaderCardProps> = ({
  profile,
  onRefresh,
  isRefreshing = false,
  cooldownSeconds = 0,
}) => {
  const { language } = usePreferences();
  const isEn = language === 'en';
  const {
    friends,
    addFriend,
    removeFriend,
    updateFriendSummary,
    maxFriends,
    isMounted: watchlistMounted,
  } = usePinnedComps();

  const [avatarErr, setAvatarErr] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [clockMounted, setClockMounted] = useState(false);
  const [watchlistNotice, setWatchlistNotice] = useState<string | null>(null);

  useEffect(() => {
    setAvatarErr(false);
  }, [profile.profileIconUrl]);

  useEffect(() => {
    setWatchlistNotice(null);
  }, [profile.puuid, profile.region]);

  useEffect(() => {
    setClockMounted(true);
    const updateExpiry = () => {
      setSecondsLeft(
        Math.max(0, Math.ceil((profile.expiresAt - Date.now()) / 1000))
      );
    };
    updateExpiry();
    const timer = setInterval(updateExpiry, 1000);
    return () => clearInterval(timer);
  }, [profile.expiresAt]);

  const friendRegion = normalizeToFriendRegion(profile.region);
  const friendId = useMemo(
    () =>
      buildPlayerSummaryCacheKey(
        friendRegion,
        profile.gameName,
        profile.tagLine
      ),
    [friendRegion, profile.gameName, profile.tagLine]
  );

  const isSavedFriend =
    watchlistMounted && friends.some((entry) => entry.id === friendId);

  const handleToggleWatchlist = () => {
    setWatchlistNotice(null);
    if (isSavedFriend) {
      removeFriend(friendId);
      return;
    }

    const res = addFriend(
      `${profile.gameName}#${profile.tagLine}`,
      friendRegion
    );
    if (res.ok) {
      updateFriendSummary(profile.gameName, profile.tagLine, friendRegion, {
        tier: profile.ranked?.tier,
        tierVi: profile.ranked?.tierVi,
        rank: profile.ranked?.rank,
        leaguePoints: profile.ranked?.leaguePoints,
        avgPlacement: profile.playstyle?.summary?.avgPlacement ?? profile.stats.avgPlacement,
        top4Rate: profile.playstyle?.summary?.top4Rate ?? profile.stats.top4Rate,
        updatedAt: Date.now(),
      });
    } else if (res.error === 'limit_reached') {
      setWatchlistNotice(
        isEn
          ? `Watchlist limit reached (${maxFriends})`
          : `Hội đã đầy (${maxFriends} người)`
      );
    }
  };

  const minutesRemaining = Math.floor(secondsLeft / 60);
  const secondsMod = secondsLeft % 60;
  const expireFormatted = `${minutesRemaining}:${secondsMod < 10 ? '0' : ''}${secondsMod}`;

  const cacheSourceLabel =
    profile.cacheSource === 'live'
      ? isEn
        ? 'Live Riot API'
        : 'Riot API Trực Tiếp'
      : profile.cacheSource === 'supabase'
      ? isEn
        ? 'Server Cache (5m)'
        : 'Cache Máy Chủ (5p)'
      : isEn
      ? 'Memory Cache (5m)'
      : 'Cache Tạm (5p)';

  const isRefreshDisabled = isRefreshing || cooldownSeconds > 0;

  return (
    <section
      aria-label={isEn ? 'Player Profile Header' : 'Thông Tin Người Chơi'}
      className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg overflow-hidden"
    >
      {/* Top Row: Identity + Actions */}
      <div className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Left: Summoner Icon + Level + Riot ID + Region */}
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="relative shrink-0">
            <div className="w-14 h-14 rounded-md overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-slot)]">
              {!avatarErr && profile.profileIconUrl ? (
                <Image
                  src={profile.profileIconUrl}
                  alt={`${profile.gameName}#${profile.tagLine}`}
                  width={56}
                  height={56}
                  className="w-full h-full object-cover"
                  unoptimized
                  onError={() => setAvatarErr(true)}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-sm font-black text-[var(--accent-primary)] bg-[var(--bg-slot)]">
                  {profile.gameName.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>
            <span
              className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[10px] font-mono font-bold text-[var(--text-primary)] tabular-nums leading-none shadow-sm"
              title={isEn ? 'Summoner Level' : 'Cấp độ tài khoản'}
            >
              {profile.summonerLevel}
            </span>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)] tracking-tight truncate max-w-[260px] sm:max-w-[360px]">
                {profile.gameName}
              </h1>
              <span className="text-sm font-mono font-semibold text-[var(--text-muted)] shrink-0">
                #{profile.tagLine}
              </span>
              <span className="px-2 py-0.5 rounded bg-[var(--accent-subtle)] border border-[var(--border-strong)] text-[10px] font-mono font-bold text-[var(--accent-primary)] uppercase tracking-wider shrink-0">
                {profile.region.toUpperCase()}
              </span>
            </div>

            <div className="flex items-center gap-3 mt-1.5 text-[11px] text-[var(--text-muted)] flex-wrap">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck
                  className="w-3.5 h-3.5 shrink-0 text-[var(--accent-primary)]"
                />
                <span>{cacheSourceLabel}</span>
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums font-mono">
                <Clock className="w-3 h-3 shrink-0" />
                <span>
                  {isEn ? 'TTL' : 'Hết hạn'}:{' '}
                  {clockMounted ? expireFormatted : '--:--'}
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Right: Save to VN2 Watchlist + Refresh */}
        <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row items-stretch sm:items-center md:items-end lg:items-center gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleWatchlist}
              className={cn(
                'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap',
                isSavedFriend
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40 hover:opacity-90'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)] hover:bg-[var(--bg-slot)]'
              )}
              aria-pressed={isSavedFriend}
            >
              {isSavedFriend ? (
                <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <BookmarkPlus className="w-3.5 h-3.5 shrink-0 text-[var(--accent-primary)]" />
              )}
              <span>
                {isSavedFriend
                  ? isEn
                    ? 'Saved in Watchlist'
                    : 'Đã Lưu Hội VN2'
                  : isEn
                  ? 'Save to Watchlist'
                  : 'Lưu vào Hội VN2'}
              </span>
            </button>

            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshDisabled}
              className={cn(
                'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap min-w-[108px]',
                isRefreshDisabled
                  ? 'bg-[var(--bg-slot)] text-[var(--text-muted)] border-[var(--border-subtle)] cursor-not-allowed'
                  : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-slot)] text-[var(--text-primary)] border-[var(--border-strong)]'
              )}
            >
              <RefreshCw
                className={cn(
                  'w-3.5 h-3.5 shrink-0',
                  isRefreshing
                    ? 'animate-spin text-[var(--accent-primary)]'
                    : 'text-[var(--text-muted)]'
                )}
              />
              <span className="tabular-nums">
                {isRefreshing
                  ? isEn
                    ? 'Updating...'
                    : 'Đang Cập Nhật...'
                  : cooldownSeconds > 0
                  ? `${isEn ? 'Refresh' : 'Làm Mới'} (${cooldownSeconds}s)`
                  : isEn
                  ? 'Refresh'
                  : 'Làm Mới'}
              </span>
            </button>
          </div>

          {watchlistNotice && (
            <span className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
              {watchlistNotice}
            </span>
          )}
        </div>
      </div>

      {/* Bottom Strip: Ranked Telemetry */}
      <RankedStatusRow ranked={profile.ranked} language={language} />
    </section>
  );
};

export default PlayerHeaderCard;
