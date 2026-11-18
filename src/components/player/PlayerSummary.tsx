'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { RefreshCw, Clock, ShieldCheck, Trophy, Award } from 'lucide-react';
import { PlayerProfileData, PlayerRankedInfo } from '@/lib/riot/types';
import { refreshPlayerAction } from '@/lib/riot/actions';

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
        badgeCls: 'bg-amber-500/15 text-amber-300 border-amber-400/45',
        lpCls: 'text-amber-300',
        barCls: 'bg-amber-400',
      };
    case 'GRANDMASTER':
      return {
        badgeCls: 'bg-rose-500/15 text-rose-300 border-rose-500/45',
        lpCls: 'text-rose-300',
        barCls: 'bg-rose-400',
      };
    case 'MASTER':
      return {
        badgeCls: 'bg-purple-500/15 text-purple-300 border-purple-500/45',
        lpCls: 'text-purple-300',
        barCls: 'bg-purple-400',
      };
    case 'DIAMOND':
      return {
        badgeCls: 'bg-sky-500/15 text-sky-300 border-sky-400/45',
        lpCls: 'text-sky-300',
        barCls: 'bg-sky-400',
      };
    case 'EMERALD':
      return {
        badgeCls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/45',
        lpCls: 'text-emerald-300',
        barCls: 'bg-emerald-400',
      };
    case 'PLATINUM':
      return {
        badgeCls: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
        lpCls: 'text-cyan-300',
        barCls: 'bg-cyan-400',
      };
    case 'GOLD':
      return {
        badgeCls: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/40',
        lpCls: 'text-yellow-300',
        barCls: 'bg-yellow-400',
      };
    default:
      return {
        badgeCls: 'bg-slate-700/30 text-slate-300 border-white/[0.14]',
        lpCls: 'text-slate-200',
        barCls: 'bg-slate-400',
      };
  }
}

function RankedTelemetryBanner({ ranked }: { ranked: PlayerRankedInfo | null }) {
  if (!ranked) {
    return (
      <div className="p-3.5 bg-[#11141D] border border-white/[0.08] rounded-lg flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-md bg-[#090B10] border border-white/[0.10] flex items-center justify-center text-slate-500 shrink-0">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Xếp Hạng Mùa Hiện Tại (RANKED_TFT)
            </div>
            <div className="text-sm font-bold text-slate-300 mt-0.5">
              Chưa Xếp Hạng
            </div>
          </div>
        </div>
        <span className="text-[11px] font-mono text-slate-500">
          Chưa hoàn thành chuỗi phân hạng mùa này
        </span>
      </div>
    );
  }

  const accent = getRankTierAccent(ranked.tier);
  const fullTierLabel = ranked.rank
    ? `${ranked.tierVi} ${ranked.rank}`
    : ranked.tierVi;

  return (
    <div className="p-3.5 sm:p-4 bg-[#11141D] border border-white/[0.08] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
      {/* Left: Tier + LP */}
      <div className="flex items-center gap-3">
        <div
          className={`w-10 h-10 rounded-md border flex items-center justify-center shrink-0 ${accent.badgeCls}`}
        >
          <Award className="w-5 h-5" />
        </div>

        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Xếp Hạng Đơn TFT
            </span>
            {ranked.hotStreak && (
              <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-[9px] font-mono font-bold uppercase tracking-wider text-amber-300">
                CHUỖI THẮNG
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
      <div className="flex items-center gap-4 sm:text-right font-mono tabular-nums border-t sm:border-t-0 border-white/[0.06] pt-2.5 sm:pt-0">
        <div>
          <div className="text-[10px] font-sans font-semibold uppercase tracking-wider text-slate-400">
            Thành Tích Mùa ({ranked.totalGames} Trận)
          </div>
          <div className="text-xs sm:text-sm font-bold text-slate-200 mt-0.5">
            <span className="text-emerald-400">{ranked.wins} Thắng</span>
            <span className="text-slate-600 mx-1.5">/</span>
            <span className="text-slate-400">{ranked.losses} Thua</span>
          </div>
        </div>

        <div className="pl-3 border-l border-white/[0.08]">
          <div className="text-[10px] font-sans font-semibold uppercase tracking-wider text-slate-400">
            Tỉ Lệ Vào Top 4
          </div>
          <div className="text-sm sm:text-base font-black text-emerald-400 mt-0.5">
            {ranked.winRateSeason.toFixed(1)}%
          </div>
          <div className="w-20 h-1 rounded-full bg-white/[0.08] mt-1 overflow-hidden ml-auto">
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
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [avatarErr, setAvatarErr] = useState(false);

  const [secondsUntilExpire, setSecondsUntilExpire] = useState(() => {
    return Math.max(0, Math.ceil((profile.expiresAt - Date.now()) / 1000));
  });

  useEffect(() => {
    setAvatarErr(false);
  }, [profile.profileIconUrl]);

  useEffect(() => {
    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((profile.expiresAt - Date.now()) / 1000));
      setSecondsUntilExpire(remaining);
      if (cooldownSeconds > 0) {
        setCooldownSeconds((prev) => Math.max(0, prev - 1));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [profile.expiresAt, cooldownSeconds]);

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
      setRefreshError(res.error || 'Không thể làm mới dữ liệu.');
      if (res.remainingCooldownSeconds) {
        setCooldownSeconds(res.remainingCooldownSeconds);
      }
    }
  };

  const getPlacementBadgeClass = (placement: number) => {
    if (placement === 1) {
      return 'bg-amber-500/20 text-amber-300 border-amber-500/40 font-black';
    }
    if (placement <= 4) {
      return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 font-bold';
    }
    return 'bg-[#090B10] text-slate-400 border-white/[0.08] font-medium';
  };

  const minutesRemaining = Math.floor(secondsUntilExpire / 60);
  const secondsMod = secondsUntilExpire % 60;
  const expireFormatted = `${minutesRemaining}:${secondsMod < 10 ? '0' : ''}${secondsMod}`;

  return (
    <div className="w-full max-w-4xl mx-auto space-y-3.5">
      {/* Top Banner: Summoner Identity & Cooldown Refresh */}
      <div className="p-4 sm:p-5 bg-[#11141D] border border-white/[0.08] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Left: Avatar & Names */}
        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-md overflow-hidden border border-white/[0.15] bg-slate-900">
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
                <div className="w-full h-full flex items-center justify-center text-sm font-black text-sky-300 bg-slate-800">
                  {profile.gameName.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>
            <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-1.5 py-0.2 bg-[#090B10] border border-white/[0.15] rounded text-[10px] font-mono font-bold text-slate-200 tabular-nums">
              {profile.summonerLevel}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                {profile.gameName}
              </h2>
              <span className="text-sm font-mono font-bold text-slate-400">
                #{profile.tagLine}
              </span>
              <span className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-500/30 text-[10px] font-mono font-bold text-sky-300 uppercase tracking-wider">
                {profile.region.toUpperCase()}
              </span>
            </div>

            <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Rate-Limit Shield (Cache 5 phút • Tải 20 trận gần nhất)</span>
            </div>
          </div>
        </div>

        {/* Right: Manual Refresh Button & Cooldown */}
        <div className="flex flex-col sm:items-end gap-1.5">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing || cooldownSeconds > 0}
            className={`flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-bold transition-all ${
              cooldownSeconds > 0 || isRefreshing
                ? 'bg-white/[0.05] text-slate-500 border border-white/[0.08] cursor-not-allowed'
                : 'bg-white/[0.08] hover:bg-white/[0.12] text-slate-200 border border-white/[0.15] hover:text-white'
            }`}
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-sky-400' : 'text-slate-400'}`}
            />
            <span>
              {isRefreshing
                ? 'Đang Cập Nhật...'
                : cooldownSeconds > 0
                ? `Làm Mới (${cooldownSeconds}s)`
                : 'Làm Mới'}
            </span>
          </button>

          <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
            <Clock className="w-3 h-3 text-slate-600" />
            <span>
              Cache hết hạn sau:{' '}
              <span className="font-mono text-slate-400 font-medium tabular-nums">
                {expireFormatted}
              </span>
            </span>
          </div>

          {refreshError && (
            <div className="text-[11px] text-rose-400 mt-1 max-w-xs text-right">
              {refreshError}
            </div>
          )}
        </div>
      </div>

      {/* Ranked Tier, LP & Season W/L Banner (`tft-league-v1`) */}
      <RankedTelemetryBanner ranked={profile.ranked} />

      {/* 20-Match Telemetry Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-3 bg-[#11141D] border border-white/[0.08] rounded-lg">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Hạng Trung Bình
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-black font-mono tracking-tight text-white tabular-nums">
              #{profile.stats.avgPlacement.toFixed(2)}
            </span>
            <span className="text-[10px] text-slate-500">/ 8</span>
          </div>
          <div className="mt-0.5 text-[10px] text-slate-500 tabular-nums">
            {profile.stats.totalMatches} trận gần nhất
          </div>
        </div>

        <div className="p-3 bg-[#11141D] border border-white/[0.08] rounded-lg">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Tỉ Lệ Top 4
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-black font-mono tracking-tight text-emerald-400 tabular-nums">
              {profile.stats.top4Rate.toFixed(1)}%
            </span>
            <span className="text-[10px] text-slate-500 tabular-nums">
              ({profile.stats.top4Count})
            </span>
          </div>
          <div className="mt-0.5 text-[10px] text-slate-500 tabular-nums">
            {profile.stats.top4Count}/{profile.stats.totalMatches} trận vào Top 4
          </div>
        </div>

        <div className="p-3 bg-[#11141D] border border-white/[0.08] rounded-lg">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <Trophy className="w-3 h-3 text-amber-400" />
            <span>Tỉ Lệ Thắng (Top 1)</span>
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-black font-mono tracking-tight text-amber-300 tabular-nums">
              {profile.stats.winRate.toFixed(1)}%
            </span>
            <span className="text-[10px] text-slate-500 tabular-nums">
              ({profile.stats.winCount})
            </span>
          </div>
          <div className="mt-0.5 text-[10px] text-slate-500 tabular-nums">
            {profile.stats.winCount}/{profile.stats.totalMatches} trận giành Top 1
          </div>
        </div>

        <div className="p-3 bg-[#11141D] border border-white/[0.08] rounded-lg">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Mẫu Phân Tích
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-black font-mono tracking-tight text-slate-200 tabular-nums">
              {profile.matches.length}
            </span>
            <span className="text-[10px] text-slate-500">trận</span>
          </div>
          <div className="mt-0.5 text-[10px] text-slate-500">
            Riot Match-v1 & League-v1
          </div>
        </div>
      </div>

      {/* Placement Trend Strip (Up to 20 Matches) */}
      <div className="p-3 sm:p-4 bg-[#11141D] border border-white/[0.08] rounded-lg">
        <div className="flex items-center justify-between mb-2.5">
          <div className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            Xu Hướng Thứ Hạng ({profile.stats.recentPlacements.length} Trận Gần Nhất)
          </div>
          <div className="text-[10px] text-slate-500 font-medium">
            Mới nhất → Cũ hơn
          </div>
        </div>

        <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
          {profile.stats.recentPlacements.map((placement, idx) => (
            <div
              key={idx}
              className={`h-8 rounded flex items-center justify-center border text-xs font-mono tabular-nums transition-colors ${getPlacementBadgeClass(
                placement
              )}`}
              title={`Trận ${idx + 1}: Hạng #${placement}`}
            >
              <span>#{placement}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
