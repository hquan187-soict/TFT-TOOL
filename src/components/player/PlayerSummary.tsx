'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { RefreshCw, Clock, ShieldCheck, Trophy, Sparkles } from 'lucide-react';
import { PlayerProfileData } from '@/lib/riot/types';
import { refreshPlayerAction } from '@/lib/riot/actions';

interface PlayerSummaryProps {
  profile: PlayerProfileData;
  onRefreshSuccess: (updated: PlayerProfileData) => void;
}

export const PlayerSummary: React.FC<PlayerSummaryProps> = ({
  profile,
  onRefreshSuccess,
}) => {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  // Compute remaining cache time
  const [secondsUntilExpire, setSecondsUntilExpire] = useState(() => {
    const remaining = Math.max(0, Math.ceil((profile.expiresAt - Date.now()) / 1000));
    return remaining;
  });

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
      setCooldownSeconds(300); // 5 min cooldown
    } else {
      setRefreshError(res.error || 'Không thể làm mới dữ liệu.');
      if (res.remainingCooldownSeconds) {
        setCooldownSeconds(res.remainingCooldownSeconds);
      }
    }
  };

  // Helper for placement badge color
  const getPlacementBadgeClass = (placement: number) => {
    if (placement === 1) {
      return 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-xs font-black';
    }
    if (placement <= 4) {
      return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 font-bold';
    }
    return 'bg-slate-800/80 text-slate-400 border-white/[0.08] font-medium';
  };

  const minutesRemaining = Math.floor(secondsUntilExpire / 60);
  const secondsMod = secondsUntilExpire % 60;
  const expireFormatted = `${minutesRemaining}:${secondsMod < 10 ? '0' : ''}${secondsMod}`;

  return (
    <div className="w-full max-w-4xl mx-auto space-y-4">
      {/* Top Banner: Summoner Identity & Cooldown Refresh */}
      <div className="p-4 sm:p-5 bg-[#11141D] border border-white/[0.08] rounded-lg shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Left: Avatar & Names */}
        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            <div className="w-16 h-16 rounded-lg overflow-hidden border-2 border-white/[0.15] bg-slate-900 shadow-md">
              <Image
                src={profile.profileIconUrl}
                alt={profile.gameName}
                width={64}
                height={64}
                className="w-full h-full object-cover"
                unoptimized
              />
            </div>
            {/* Level Pill */}
            <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-1.5 py-0.2 bg-[#090B10] border border-white/[0.15] rounded text-[10px] font-mono font-bold text-slate-200">
              {profile.summonerLevel}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                {profile.gameName}
              </h1>
              <span className="text-sm font-mono font-bold text-slate-400">
                #{profile.tagLine}
              </span>
              <span className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-500/30 text-[10px] font-bold text-sky-300 uppercase tracking-wider">
                {profile.region.toUpperCase()}
              </span>
            </div>

            <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Được bảo vệ bằng Rate-Limit Shield (Cache 5 phút)</span>
            </div>
          </div>
        </div>

        {/* Right: Manual Refresh Button & Cooldown */}
        <div className="flex flex-col sm:items-end gap-1.5">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing || cooldownSeconds > 0}
            className={`flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-bold transition-all shadow-sm ${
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
              <span className="font-mono text-slate-400 font-medium">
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

      {/* Stats Telemetry Panel */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {/* Metric 1: Avg Placement */}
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
          <div className="mt-0.5 text-[10px] text-slate-500">
            10 trận gần nhất
          </div>
        </div>

        {/* Metric 2: Top 4 Rate */}
        <div className="p-3 bg-[#11141D] border border-white/[0.08] rounded-lg">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Tỉ Lệ Top 4
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-black font-mono tracking-tight text-emerald-400 tabular-nums">
              {profile.stats.top4Rate.toFixed(1)}%
            </span>
            <span className="text-[10px] text-slate-500">({profile.stats.top4Count} trận)</span>
          </div>
          <div className="mt-0.5 text-[10px] text-slate-500">
            {profile.stats.top4Count}/{profile.stats.totalMatches} trận vào Top 4
          </div>
        </div>

        {/* Metric 3: Win Rate (Top 1) */}
        <div className="p-3 bg-[#11141D] border border-white/[0.08] rounded-lg">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <Trophy className="w-3 h-3 text-amber-400" />
            <span>Tỉ Lệ Thắng (Top 1)</span>
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-black font-mono tracking-tight text-amber-300 tabular-nums">
              {profile.stats.winRate.toFixed(1)}%
            </span>
            <span className="text-[10px] text-slate-500">({profile.stats.winCount} trận)</span>
          </div>
          <div className="mt-0.5 text-[10px] text-slate-500">
            {profile.stats.winCount}/{profile.stats.totalMatches} trận giành Top 1
          </div>
        </div>

        {/* Metric 4: Total Match Count */}
        <div className="p-3 bg-[#11141D] border border-white/[0.08] rounded-lg">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Số Trận Ghi Nhận
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-black font-mono tracking-tight text-slate-200 tabular-nums">
              {profile.stats.totalMatches}
            </span>
            <span className="text-[10px] text-slate-500">trận</span>
          </div>
          <div className="mt-0.5 text-[10px] text-slate-500">
            Dữ liệu Riot Match-v1
          </div>
        </div>
      </div>

      {/* Placement Trend Bar */}
      <div className="p-3 sm:p-4 bg-[#11141D] border border-white/[0.08] rounded-lg">
        <div className="flex items-center justify-between mb-2.5">
          <div className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            Xu Hướng Thứ Hạng Gần Nhất
          </div>
          <div className="text-[10px] text-slate-500 font-medium">
            Mới nhất → Cũ hơn
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {profile.stats.recentPlacements.map((placement, idx) => (
            <div
              key={idx}
              className={`flex-1 min-w-[36px] max-w-[64px] h-9 rounded flex flex-col items-center justify-center border text-xs font-mono transition-transform hover:scale-105 ${getPlacementBadgeClass(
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
