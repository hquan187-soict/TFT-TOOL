'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import {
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
import { RankCrest } from '@/components/ui/RankCrest';
import { cn, formatCount } from '@/lib/utils';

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
  barCls: string;
} {
  switch ((tier || '').toUpperCase()) {
    case 'CHALLENGER':
      return {
        badgeCls: 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--trait-gold)]',
        barCls: 'bg-[var(--trait-gold)]',
      };
    case 'GRANDMASTER':
      return {
        badgeCls: 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--tier-s)]',
        barCls: 'bg-[var(--tier-s)]',
      };
    case 'MASTER':
      return {
        badgeCls: 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--cost-4)]',
        barCls: 'bg-[var(--cost-4)]',
      };
    case 'DIAMOND':
      return {
        badgeCls: 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--line-blue)]',
        barCls: 'bg-[var(--line-blue)]',
      };
    case 'EMERALD':
      return {
        badgeCls: 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--line-green)]',
        barCls: 'bg-[var(--line-green)]',
      };
    case 'PLATINUM':
      return {
        badgeCls: 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--trait-prism)]',
        barCls: 'bg-[var(--trait-prism)]',
      };
    case 'GOLD':
      return {
        badgeCls: 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--trait-gold)]',
        barCls: 'bg-[var(--trait-gold)]',
      };
    default:
      return {
        badgeCls:
          'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-strong)]',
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
      <div className="px-4 py-2.5 bg-[var(--bg-slot)] border-t border-[var(--divider-hairline)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <RankCrest tier="UNRANKED" size="md" />
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-caption font-semibold text-[var(--text-muted)]">
              {isEn ? 'Ranked TFT' : 'Xếp hạng TFT'}
            </span>
            <span className="px-2 py-0.5 rounded-xs bg-[var(--bg-slot)] text-xs font-bold text-[var(--text-secondary)]">
              {isEn ? 'Unranked' : 'Chưa xếp hạng'}
            </span>
          </div>
        </div>
        <span className="text-caption text-[var(--text-muted)]">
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
    <div className="px-4 py-2.5 bg-[var(--bg-slot)] border-t border-[var(--divider-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5 flex-wrap">
        <RankCrest tier={ranked.tier} size="lg" title={fullTier} />

        <span
          className={cn(
            'px-2 py-0.5 rounded-xs border text-xs font-bold ',
            accent.badgeCls
          )}
        >
          {fullTier}
        </span>

        <span
          className="text-base font-bold tabular-nums text-[var(--text-primary)]"
        >
          {formatCount(ranked.leaguePoints, isEn ? 'en' : 'vi')} LP
        </span>

        {ranked.hotStreak && (
          <span
            className="px-1.5 py-0.5 rounded-xs bg-[var(--tier-a-bg)] text-caption tabular-nums font-bold"
            style={{ color: 'var(--text-primary)' }}
          >
            {isEn ? 'HOT STREAK' : 'Chuỗi thắng'}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
        <div className="flex items-center gap-1.5">
          <span className="font-sans text-caption text-[var(--text-muted)]">
            {isEn ? 'W/L' : 'Thắng/Thua'}:
          </span>
          <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
            {ranked.wins}W
          </span>
          <span className="text-[var(--text-muted)]">/</span>
          <span className="font-semibold text-[var(--text-secondary)]">
            {ranked.losses}L
          </span>
          <span className="text-caption text-[var(--text-muted)]">
            ({ranked.totalGames})
          </span>
        </div>

        <div className="flex items-center gap-2 pl-3 border-l border-[var(--divider-hairline)]">
          <span className="font-sans text-caption text-[var(--text-muted)]">
            {isEn ? 'Top 4%' : 'Top 4'}:
          </span>
          <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
            {ranked.winRateSeason.toFixed(1)}%
          </span>
          <div className="hidden md:block w-14 h-1.5 rounded-xs bg-[var(--bg-slot)] overflow-hidden">
            <div
              className={cn('h-full rounded-xs', accent.barCls)}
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
        : 'Riot API trực tiếp'
      : profile.cacheSource === 'supabase'
      ? isEn
        ? 'Server Cache (5m)'
        : 'Cache máy chủ (5p)'
      : isEn
      ? 'Memory Cache (5m)'
      : 'Cache tạm (5p)';

  const isRefreshDisabled = isRefreshing || cooldownSeconds > 0;

  return (
    <section
      aria-label={isEn ? 'Player Profile Header' : 'Thông tin người chơi'}
      className="station-paper overflow-hidden"
    >
      {/* Top Row: Identity + Actions */}
      <div className="p-3 sm:p-4 flex flex-col md:flex-row md:flex-wrap md:items-center justify-between gap-3">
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
                <div className="w-full h-full flex items-center justify-center text-sm font-bold text-[var(--text-primary)] bg-[var(--bg-slot)]">
                  {profile.gameName.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>
            <span
              className="absolute whitespace-nowrap -bottom-1.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-xs bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-caption tabular-nums font-bold text-[var(--text-primary)] leading-none"
              title={isEn ? 'Summoner Level' : 'Cấp độ tài khoản'}
            >
              {profile.summonerLevel}
            </span>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="min-w-0 [overflow-wrap:anywhere] font-headline text-2xl font-bold leading-none text-on-surface sm:text-3xl">
                {profile.gameName}
              </h2>
              <span className="text-sm tabular-nums font-semibold text-[var(--text-muted)] shrink-0">
                #{profile.tagLine}
              </span>
              <span className="px-2 py-0.5 rounded-xs bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-caption tabular-nums font-bold text-[var(--text-primary)] shrink-0">
                {profile.region.toUpperCase()}
              </span>
            </div>

            <div className="flex items-center gap-3 mt-1.5 text-caption text-[var(--text-muted)] flex-wrap">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck
                  className="w-3.5 h-3.5 shrink-0 text-[var(--text-primary)]"
                />
                <span>{cacheSourceLabel}</span>
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums">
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
        <div className="flex flex-wrap items-center gap-2 md:justify-end">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleWatchlist}
              className={cn(
                'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap',
                isSavedFriend
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--text-muted)] hover:bg-[var(--route-tint)]'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)] hover:bg-[var(--bg-slot)]'
              )}
              aria-pressed={isSavedFriend}
            >
              {isSavedFriend ? (
                <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <BookmarkPlus className="w-3.5 h-3.5 shrink-0 text-[var(--text-primary)]" />
              )}
              <span>
                {isSavedFriend
                  ? isEn
                    ? 'Saved in Watchlist'
                    : 'Đã theo dõi'
                  : isEn
                  ? 'Save to Watchlist'
                  : 'Theo dõi'}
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
                    ? 'animate-spin text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)]'
                )}
              />
              <span className="tabular-nums">
                {isRefreshing
                  ? isEn
                    ? 'Updating...'
                    : 'Đang cập nhật...'
                  : cooldownSeconds > 0
                  ? `${isEn ? 'Refresh' : 'Làm mới'} (${cooldownSeconds}s)`
                  : isEn
                  ? 'Refresh'
                  : 'Làm mới'}
              </span>
            </button>
          </div>

          {watchlistNotice && (
            <span className="text-caption font-medium text-[var(--delta-bad)]">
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
