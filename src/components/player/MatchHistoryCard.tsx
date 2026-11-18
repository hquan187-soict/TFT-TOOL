'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { PlayerMatchDetail, PlayerUnitMatch, PlayerTraitMatch } from '@/lib/riot/types';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { getCostBorderColor } from '@/lib/utils';
import { ChampionCost } from '@/types/tft';

interface MatchHistoryCardProps {
  match: PlayerMatchDetail;
}

export const MatchHistoryCard: React.FC<MatchHistoryCardProps> = ({ match }) => {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const isTop1 = match.placement === 1;
  const isTop4 = match.placement <= 4;

  const placementBadgeStyle = isTop1
    ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40'
    : isTop4
    ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/40'
    : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)]';

  // Use participant timeEliminated when available so early exits show their actual survival time
  const effectiveSeconds =
    match.timeEliminated > 0 ? match.timeEliminated : match.gameDuration;
  const durationMinutes = Math.floor(effectiveSeconds / 60);
  const durationSeconds = Math.floor(effectiveSeconds % 60);
  const formattedDuration = `${durationMinutes}:${durationSeconds < 10 ? '0' : ''}${durationSeconds}`;

  const formatTimeAgo = (timestamp: number) => {
    if (!isMounted) return '—';
    const diff = Math.max(0, Date.now() - timestamp);
    const minutes = Math.floor(diff / (1000 * 60));
    if (minutes < 60) return `${Math.max(1, minutes)} phút trước`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} giờ trước`;
    const days = Math.floor(hours / 24);
    return `${days} ngày trước`;
  };

  return (
    <div className="w-full bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] rounded-lg p-3.5 transition-colors">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Left Column: Placement & Verified Riot Telemetry */}
        <div className="flex items-center gap-3 shrink-0 lg:w-[235px]">
          <div
            className={`w-12 h-12 rounded-md flex flex-col items-center justify-center border font-mono tabular-nums shrink-0 ${placementBadgeStyle}`}
          >
            <span className="text-lg font-black leading-none">#{match.placement}</span>
            <span className="text-[9px] font-bold uppercase tracking-wider mt-0.5">
              {isTop1 ? 'TOP 1' : isTop4 ? 'TOP 4' : 'HẠNG'}
            </span>
          </div>

          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                {match.queueNameVi}
              </span>
              {match.isAbnormalEcon && (
                <span
                  className="px-1.5 py-0.5 rounded bg-[var(--tier-a-bg)] border border-[var(--border-strong)] text-[9px] font-mono font-bold uppercase"
                  style={{ color: 'var(--tier-a)' }}
                  title="Trận đấu dừng sớm với lượng vàng tích trữ lớn chưa tiêu (AFK / Chuỗi thua tích tiền)"
                >
                  AFK / TÍCH VÀNG
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] mt-0.5 font-mono tabular-nums">
              <span>{formatTimeAgo(match.gameDatetime)}</span>
              <span>•</span>
              <span title="Thời gian sinh tồn trong trận">{formattedDuration}</span>
            </div>

            <div className="flex items-center gap-1.5 mt-1 text-[10px] font-mono tabular-nums flex-wrap">
              {match.stageFormatted && (
                <span
                  className="px-1.5 py-0.5 rounded bg-[var(--accent-subtle)] border border-[var(--border-strong)] text-[var(--accent-primary)] font-bold"
                  title={`Vòng dừng chân (Riot last_round = ${match.lastRound})`}
                >
                  Vòng {match.stageFormatted}
                </span>
              )}
              <span className="px-1.5 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-secondary)] font-semibold">
                Cấp {match.level}
              </span>
              <span
                className="text-[var(--text-muted)]"
                title="Số vàng chưa sử dụng tại thời điểm kết thúc trận"
              >
                {match.goldLeft}g dư
              </span>
              {match.playersEliminated > 0 && (
                <span style={{ color: 'var(--tier-s)' }} title="Số người chơi đã kết liễu">
                  • Hạ {match.playersEliminated}
                </span>
              )}
              {match.totalDamageToPlayers > 0 && (
                <span style={{ color: 'var(--tier-a)' }} title="Tổng sát thương lên Linh Thú đối phương">
                  • {match.totalDamageToPlayers} ST
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Center: Champion Final Board Units */}
        <div className="flex-1 flex flex-wrap items-center gap-1.5 min-w-0">
          {match.units.length > 0 ? (
            match.units.map((unit, idx) => (
              <MatchUnitAvatar key={idx} unit={unit} />
            ))
          ) : (
            <span className="text-xs text-[var(--text-muted)] italic">
              Không có tướng trên bàn cờ khi kết thúc trận đấu.
            </span>
          )}
        </div>

        {/* Right: Active Traits */}
        <div className="flex flex-wrap lg:flex-col lg:items-end gap-1 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[var(--border-subtle)] max-w-full lg:max-w-[195px]">
          {match.traits.slice(0, 5).map((trait, idx) => (
            <TraitBadge key={idx} trait={trait} />
          ))}
        </div>
      </div>
    </div>
  );
};

// ── Unit Avatar Component with 2px Cost Border & Items ──────────────────────

const MatchUnitAvatar: React.FC<{ unit: PlayerUnitMatch }> = ({ unit }) => {
  const [imgError, setImgError] = useState(false);
  const cost = (unit.cost || 1) as ChampionCost;
  const borderColor = getCostBorderColor(cost);

  const starString =
    unit.tier >= 4 ? '★★★★' : unit.tier === 3 ? '★★★' : unit.tier === 2 ? '★★' : '★';
  const starColor =
    unit.tier >= 3
      ? 'text-amber-700 dark:text-amber-400'
      : unit.tier === 2
      ? 'text-[var(--text-secondary)]'
      : 'text-[var(--text-muted)]';

  const tooltipLabel = unit.nameEn && unit.nameEn !== unit.nameVi
    ? `${unit.nameVi} (${unit.nameEn}) — ${unit.cost} vàng • ${unit.tier} sao`
    : `${unit.nameVi} (${unit.cost} vàng • ${unit.tier} sao)`;

  return (
    <div
      className="relative flex flex-col items-center group shrink-0"
      title={tooltipLabel}
    >
      <span className={`text-[9px] font-black leading-none ${starColor}`}>
        {starString}
      </span>

      <div
        className="relative w-10 h-10 rounded-[4px] overflow-hidden bg-[var(--bg-slot)] transition-transform group-hover:scale-105 champion-cost-border"
        style={{ border: `2px solid ${borderColor}` }}
      >
        {!imgError && unit.iconUrl && !unit.iconUrl.includes('placeholder') ? (
          <Image
            src={unit.iconUrl}
            alt={unit.nameVi}
            width={40}
            height={40}
            className="w-full h-full object-cover scale-110"
            unoptimized
            onError={() => setImgError(true)}
          />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center bg-[var(--bg-slot)] text-[10px] font-black"
            style={{ color: borderColor }}
          >
            {unit.nameVi.slice(0, 2).toUpperCase()}
          </div>
        )}
      </div>

      {unit.itemUrls && unit.itemUrls.length > 0 && (
        <div className="flex items-center gap-0.5 mt-0.5">
          {unit.itemUrls.slice(0, 3).map((itemUrl, idx) => (
            <ItemIcon
              key={idx}
              item={unit.itemNames?.[idx] || itemUrl}
              size={14}
              showTooltip={true}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// ── Trait Badge Component ───────────────────────────────────────────────────

const TraitBadge: React.FC<{ trait: PlayerTraitMatch }> = ({ trait }) => {
  let styleClasses = 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)]';
  if (trait.style >= 5) {
    styleClasses = 'bg-sky-500/15 text-sky-700 dark:text-sky-200 border-sky-500/35';
  } else if (trait.style === 4 || trait.style === 3) {
    styleClasses = 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35';
  } else if (trait.style === 2) {
    styleClasses = 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)]';
  } else if (trait.style === 1) {
    styleClasses = 'bg-orange-500/15 text-orange-800 dark:text-orange-200 border-orange-500/35';
  }

  return (
    <div
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium border ${styleClasses} shrink-0`}
      title={`${trait.nameVi}: ${trait.numUnits} tướng`}
    >
      <span className="font-bold font-mono text-[9px] tabular-nums">{trait.numUnits}</span>
      <span className="truncate max-w-[85px]">{trait.nameVi}</span>
    </div>
  );
};
