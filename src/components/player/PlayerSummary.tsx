'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { RefreshCw, Clock, ShieldCheck, Trophy, Award } from 'lucide-react';
import { PlayerProfileData, PlayerRankedInfo } from '@/lib/riot/types';
import { refreshPlayerAction } from '@/lib/riot/actions';
import { usePreferences } from '@/context/PreferencesContext';
import { getLocalizedRiotErrorMessage } from './player-i18n';

interface PlayerSummaryProps {
  profile: PlayerProfileData;
  onRefreshSuccess: (updated: PlayerProfileData) => void;
}

function getRankTierAccent(tier?: string): {
  badgeCls: string;
  lpCls: string;
  barCls: string;
} {
  switch ((tier || '').toUpperCase()) {
    case 'CHALLENGER':
      return {
        badgeCls: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/45',
        lpCls: 'text-amber-700 dark:text-amber-300',
        barCls: 'bg-amber-500 dark:bg-amber-400',
      };
    case 'GRANDMASTER':
      return {
        badgeCls: 'bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-500/45',
        lpCls: 'text-rose-700 dark:text-rose-300',
        barCls: 'bg-rose-500 dark:bg-rose-400',
      };
    case 'MASTER':
      return {
        badgeCls: 'bg-purple-500/15 text-purple-800 dark:text-purple-300 border-purple-500/45',
        lpCls: 'text-purple-700 dark:text-purple-300',
        barCls: 'bg-purple-500 dark:bg-purple-400',
      };
    case 'DIAMOND':
      return {
        badgeCls: 'bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-500/45',
        lpCls: 'text-sky-700 dark:text-sky-300',
        barCls: 'bg-sky-500 dark:bg-sky-400',
      };
    case 'EMERALD':
      return {
        badgeCls: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/45',
        lpCls: 'text-emerald-700 dark:text-emerald-300',
        barCls: 'bg-emerald-500 dark:bg-emerald-400',
      };
    case 'PLATINUM':
      return {
        badgeCls: 'bg-cyan-500/15 text-cyan-800 dark:text-cyan-300 border-cyan-500/40',
        lpCls: 'text-cyan-700 dark:text-cyan-300',
        barCls: 'bg-cyan-500 dark:bg-cyan-400',
      };
    case 'GOLD':
      return {
        badgeCls: 'bg-yellow-500/15 text-yellow-800 dark:text-yellow-300 border-yellow-500/40',
        lpCls: 'text-yellow-700 dark:text-yellow-300',
        barCls: 'bg-yellow-500 dark:bg-yellow-400',
      };
    default:
      return {
        badgeCls: 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-strong)]',
        lpCls: 'text-[var(--text-primary)]',
        barCls: 'bg-[var(--text-muted)]',
      };
  }
}

function formatTierEn(tier: string): string {
  const clean = tier.trim().toLowerCase();
  if (!clean) return 'Unranked';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

function RankedTelemetryBanner({
  ranked,
  isEn,
}: {
  ranked: PlayerRankedInfo | null;
  isEn: boolean;
}) {
  if (!ranked) {
    return (
      <div className="p-3.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-md bg-[var(--bg-slot)] border border-[var(--border-strong)] flex items-center justify-center text-[var(--text-muted)] shrink-0">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              {isEn ? 'Current Season Rank (RANKED_TFT)' : 'Xếp Hạng Mùa Hiện Tại (RANKED_TFT)'}
            </div>
            <div className="text-sm font-bold text-[var(--text-secondary)] mt-0.5">
              {isEn ? 'Unranked' : 'Chưa Xếp Hạng'}
            </div>
          </div>
        </div>
        <span className="text-[11px] font-mono text-[var(--text-muted)]">
          {isEn ? 'No ranked placements recorded this season' : 'Chưa hoàn thành chuỗi phân hạng mùa này'}
        </span>
      </div>
    );
  }

  const accent = getRankTierAccent(ranked.tier);
  const tierName = isEn ? formatTierEn(ranked.tier) : ranked.tierVi;
  const fullTierLabel = ranked.rank ? `${tierName} ${ranked.rank}` : tierName;

  return (
    <div className="p-3.5 sm:p-4 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
      {/* Left: Tier + LP */}
      <div className="flex items-center gap-3">
        <div
          className={`w-10 h-10 rounded-md border flex items-center justify-center shrink-0 ${accent.badgeCls}`}
        >
          <Award className="w-5 h-5" />
        </div>

        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              {isEn ? 'TFT Ranked Solo' : 'Xếp Hạng Đơn TFT'}
            </span>
            {ranked.hotStreak && (
              <span className="px-1.5 py-0.5 rounded bg-[var(--tier-a-bg)] border border-[var(--border-strong)] text-[9px] font-mono font-bold uppercase tracking-wider" style={{ color: 'var(--tier-a)' }}>
                {isEn ? 'HOT STREAK' : 'CHUỖI THẮNG'}
              </span>
            )}
          </div>

          <div className="flex items-baseline gap-2.5 mt-0.5 flex-wrap">
            <span
              className={`px-2 py-0.5 rounded border text-xs sm:text-sm font-black uppercase tracking-wide ${accent.badgeCls}`}
            >
              {fullTierLabel}
            </span>
            <span
              className={`text-lg sm:text-xl font-black font-mono tabular-nums ${accent.lpCls}`}
            >
              {ranked.leaguePoints.toLocaleString()} LP
            </span>
          </div>
        </div>
      </div>

      {/* Right: Season W/L & Top 4 Rate */}
      <div className="flex items-center gap-4 sm:text-right font-mono tabular-nums border-t sm:border-t-0 border-[var(--border-subtle)] pt-2.5 sm:pt-0">
        <div>
          <div className="text-[10px] font-sans font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {isEn ? `Season Record (${ranked.totalGames} Games)` : `Thành Tích Mùa (${ranked.totalGames} Trận)`}
          </div>
          <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)] mt-0.5">
            <span style={{ color: 'var(--tier-c)' }}>
              {ranked.wins} {isEn ? 'W' : 'Thắng'}
            </span>
            <span className="text-[var(--text-muted)] mx-1.5">/</span>
            <span className="text-[var(--text-secondary)]">
              {ranked.losses} {isEn ? 'L' : 'Thua'}
            </span>
          </div>
        </div>

        <div className="pl-3 border-l border-[var(--border-subtle)]">
          <div className="text-[10px] font-sans font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {isEn ? 'Top 4 Rate' : 'Tỉ Lệ Vào Top 4'}
          </div>
          <div className="text-sm sm:text-base font-black mt-0.5" style={{ color: 'var(--tier-c)' }}>
            {ranked.winRateSeason.toFixed(1)}%
          </div>
          <div className="w-20 h-1 rounded-full bg-[var(--bg-slot)] mt-1 overflow-hidden ml-auto">
            <div
              className={`h-full rounded-full ${accent.barCls}`}
              style={{ width: `${Math.min(100, ranked.winRateSeason)}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export const PlayerSummary: React.FC<PlayerSummaryProps> = ({
  profile,
  onRefreshSuccess,
}) => {
  const { language } = usePreferences();
  const isEn = language === 'en';
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [avatarErr, setAvatarErr] = useState(false);

  const [isMounted, setIsMounted] = useState(false);
  const [secondsUntilExpire, setSecondsUntilExpire] = useState<number>(0);

  useEffect(() => {
    setAvatarErr(false);
  }, [profile.profileIconUrl]);

  useEffect(() => {
    setIsMounted(true);
    const updateExpiry = () => {
      setSecondsUntilExpire(Math.max(0, Math.ceil((profile.expiresAt - Date.now()) / 1000)));
    };
    updateExpiry();

    const timer = setInterval(() => {
      updateExpiry();
      setCooldownSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [profile.expiresAt]);

  const handleRefresh = async () => {
    if (isRefreshing || cooldownSeconds > 0) return;
    setIsRefreshing(true);
    setRefreshError(null);

    const res = await refreshPlayerAction(
      profile.region,
      profile.gameName,
      profile.tagLine
    );

    setIsRefreshing(false);
    if (res.success && res.data) {
      onRefreshSuccess(res.data);
      setCooldownSeconds(300);
    } else {
      setRefreshError(
        getLocalizedRiotErrorMessage(
          isEn,
          res.status ?? 500,
          res.code,
          res.error || (isEn ? 'Unable to refresh data.' : 'Không thể làm mới dữ liệu.'),
          res.remainingCooldownSeconds
        )
      );
      if (res.remainingCooldownSeconds) {
        setCooldownSeconds(res.remainingCooldownSeconds);
      }
    }
  };

  const getPlacementBadgeClass = (placement: number) => {
    if (placement === 1) {
      return 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40 font-black';
    }
    if (placement <= 4) {
      return 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/40 font-bold';
    }
    return 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] font-medium';
  };

  const minutesRemaining = Math.floor(secondsUntilExpire / 60);
  const secondsMod = secondsUntilExpire % 60;
  const expireFormatted = `${minutesRemaining}:${secondsMod < 10 ? '0' : ''}${secondsMod}`;

  return (
    <div className="w-full max-w-4xl mx-auto space-y-3.5">
      {/* Top Banner: Summoner Identity & Cooldown Refresh */}
      <div className="p-4 sm:p-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Left: Avatar & Names */}
        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-md overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-slot)]">
              {!avatarErr && profile.profileIconUrl ? (
                <Image
                  src={profile.profileIconUrl}
                  alt={profile.gameName}
                  width={64}
                  height={64}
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
            <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 bg-[var(--bg-elevated)] border border-[var(--border-strong)] rounded text-[10px] font-mono font-bold text-[var(--text-primary)] tabular-nums">
              {profile.summonerLevel}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-black text-[var(--text-primary)] tracking-tight">
                {profile.gameName}
              </h2>
              <span className="text-sm font-mono font-bold text-[var(--text-muted)]">
                #{profile.tagLine}
              </span>
              <span className="px-2 py-0.5 rounded bg-[var(--accent-subtle)] border border-[var(--border-strong)] text-[10px] font-mono font-bold text-[var(--accent-primary)] uppercase tracking-wider">
                {profile.region.toUpperCase()}
              </span>
            </div>

            <div className="flex items-center gap-2 mt-1 text-[11px] text-[var(--text-muted)]">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--tier-c)' }} />
              <span>
                {isEn
                  ? 'Rate-Limit Shield (5m Cache • Last 20 matches)'
                  : 'Rate-Limit Shield (Cache 5 phút • Tải 20 trận gần nhất)'}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Manual Refresh Button & Cooldown */}
        <div className="flex flex-col sm:items-end gap-1.5">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing || cooldownSeconds > 0}
            className={`flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-bold transition-colors ${
              cooldownSeconds > 0 || isRefreshing
                ? 'bg-[var(--bg-slot)] text-[var(--text-muted)] border border-[var(--border-subtle)] cursor-not-allowed'
                : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-slot)] text-[var(--text-primary)] border border-[var(--border-strong)]'
            }`}
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'}`}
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

          <div className="flex items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
            <Clock className="w-3 h-3" />
            <span>
              {isEn ? 'Cache expires in: ' : 'Cache hết hạn sau: '}
              <span className="font-mono text-[var(--text-secondary)] font-medium tabular-nums">
                {isMounted ? expireFormatted : '--:--'}
              </span>
            </span>
          </div>

          {refreshError && (
            <div className="text-[11px] text-rose-700 dark:text-rose-400 mt-1 max-w-xs text-right">
              {refreshError}
            </div>
          )}
        </div>
      </div>

      {/* Ranked Tier, LP & Season W/L Banner (`tft-league-v1`) */}
      <RankedTelemetryBanner ranked={profile.ranked} isEn={isEn} />

      {/* 20-Match Telemetry Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg">
          <div className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
            {isEn ? 'Avg Place' : 'Hạng Trung Bình'}
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-black font-mono tracking-tight text-[var(--text-primary)] tabular-nums">
              #{profile.stats.avgPlacement.toFixed(2)}
            </span>
            <span className="text-[10px] text-[var(--text-muted)]">/ 8</span>
          </div>
          <div className="mt-0.5 text-[10px] text-[var(--text-muted)] tabular-nums">
            {isEn
              ? `Last ${profile.stats.totalMatches} games`
              : `${profile.stats.totalMatches} trận gần nhất`}
          </div>
        </div>

        <div className="p-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg">
          <div className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
            {isEn ? 'Top 4 Rate' : 'Tỉ Lệ Top 4'}
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-black font-mono tracking-tight tabular-nums" style={{ color: 'var(--tier-c)' }}>
              {profile.stats.top4Rate.toFixed(1)}%
            </span>
            <span className="text-[10px] text-[var(--text-muted)] tabular-nums">
              ({profile.stats.top4Count})
            </span>
          </div>
          <div className="mt-0.5 text-[10px] text-[var(--text-muted)] tabular-nums">
            {isEn
              ? `${profile.stats.top4Count}/${profile.stats.totalMatches} Top 4 finishes`
              : `${profile.stats.top4Count}/${profile.stats.totalMatches} trận vào Top 4`}
          </div>
        </div>

        <div className="p-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg">
          <div className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider flex items-center gap-1">
            <Trophy className="w-3 h-3" style={{ color: 'var(--tier-b)' }} />
            <span>{isEn ? 'Win Rate (Top 1)' : 'Tỉ Lệ Thắng (Top 1)'}</span>
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-black font-mono tracking-tight tabular-nums" style={{ color: 'var(--tier-b)' }}>
              {profile.stats.winRate.toFixed(1)}%
            </span>
            <span className="text-[10px] text-[var(--text-muted)] tabular-nums">
              ({profile.stats.winCount})
            </span>
          </div>
          <div className="mt-0.5 text-[10px] text-[var(--text-muted)] tabular-nums">
            {isEn
              ? `${profile.stats.winCount}/${profile.stats.totalMatches} 1st places`
              : `${profile.stats.winCount}/${profile.stats.totalMatches} trận giành Top 1`}
          </div>
        </div>

        <div className="p-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg">
          <div className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
            {isEn ? 'Sample Size' : 'Mẫu Phân Tích'}
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-black font-mono tracking-tight text-[var(--text-primary)] tabular-nums">
              {profile.matches.length}
            </span>
            <span className="text-[10px] text-[var(--text-muted)]">
              {isEn ? 'games' : 'trận'}
            </span>
          </div>
          <div className="mt-0.5 text-[10px] text-[var(--text-muted)]">
            Riot Match-v1 &amp; League-v1
          </div>
        </div>
      </div>

      {/* Placement Trend Strip (Up to 20 Matches) */}
      <div className="p-3 sm:p-4 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg">
        <div className="flex items-center justify-between mb-2.5">
          <div className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider tabular-nums">
            {isEn
              ? `Recent Placements (Last ${profile.stats.recentPlacements.length} Games)`
              : `Xu Hướng Thứ Hạng (${profile.stats.recentPlacements.length} Trận Gần Nhất)`}
          </div>
          <div className="text-[10px] text-[var(--text-muted)] font-medium">
            {isEn ? 'Newest → Oldest' : 'Mới nhất → Cũ hơn'}
          </div>
        </div>

        <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
          {profile.stats.recentPlacements.map((placement, idx) => (
            <div
              key={idx}
              className={`h-8 rounded flex items-center justify-center border text-xs font-mono tabular-nums transition-colors ${getPlacementBadgeClass(
                placement
              )}`}
              title={isEn ? `Match ${idx + 1}: #${placement}` : `Trận ${idx + 1}: Hạng #${placement}`}
            >
              <span>#{placement}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
