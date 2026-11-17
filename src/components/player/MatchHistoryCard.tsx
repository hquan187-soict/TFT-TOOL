'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { PlayerMatchDetail, PlayerUnitMatch, PlayerTraitMatch } from '@/lib/riot/types';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { getCostBorderColor } from '@/lib/utils';
import { ChampionCost } from '@/types/tft';

interface MatchHistoryCardProps {
  match: PlayerMatchDetail;
}

export const MatchHistoryCard: React.FC<MatchHistoryCardProps> = ({ match }) => {
  // Placement badge styling
  const isTop1 = match.placement === 1;
  const isTop4 = match.placement <= 4;

  const placementBadgeStyle = isTop1
    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-xs'
    : isTop4
    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
    : 'bg-slate-800 text-slate-400 border-white/[0.08]';

  // Format game duration (seconds to MM:SS)
  const durationMinutes = Math.floor(match.gameDuration / 60);
  const durationSeconds = Math.floor(match.gameDuration % 60);
  const formattedDuration = `${durationMinutes}:${durationSeconds < 10 ? '0' : ''}${durationSeconds}`;

  // Format time ago
  const formatTimeAgo = (timestamp: number) => {
    const diff = Math.max(0, Date.now() - timestamp);
    const minutes = Math.floor(diff / (1000 * 60));
    if (minutes < 60) return `${Math.max(1, minutes)} phút trước`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} giờ trước`;
    const days = Math.floor(hours / 24);
    return `${days} ngày trước`;
  };

  return (
    <div className="w-full bg-[#11141D] hover:bg-[#141824] border border-white/[0.08] hover:border-white/[0.15] rounded-lg p-3.5 transition-colors shadow-md">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Left Column: Placement & Game Meta */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Placement Badge */}
          <div
            className={`w-12 h-12 rounded-md flex flex-col items-center justify-center border font-mono ${placementBadgeStyle}`}
          >
            <span className="text-lg font-black leading-none">#{match.placement}</span>
            <span className="text-[9px] font-bold uppercase tracking-wider mt-0.5">
              {isTop1 ? 'TOP 1' : isTop4 ? 'TOP 4' : 'HẠNG'}
            </span>
          </div>

          {/* Game Meta Telemetry */}
          <div className="flex flex-col">
            <span className="text-xs font-bold text-slate-200">
              {match.queueNameVi}
            </span>
            <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5 font-mono">
              <span>{formatTimeAgo(match.gameDatetime)}</span>
              <span>•</span>
              <span>{formattedDuration}</span>
            </div>
            <div className="flex items-center gap-2 mt-0.5 text-[10px] text-slate-500 font-medium">
              <span className="px-1.5 py-0.2 rounded bg-white/[0.05] border border-white/[0.06] text-slate-300">
                Cấp {match.level}
              </span>
              <span>{match.goldLeft} vàng còn lại</span>
            </div>
          </div>
        </div>

        {/* Center: Champion Final Board Units */}
        <div className="flex-1 flex flex-wrap items-center gap-1.5 min-w-0">
          {match.units.map((unit, idx) => (
            <MatchUnitAvatar key={idx} unit={unit} />
          ))}
        </div>

        {/* Right: Active Traits */}
        <div className="flex flex-wrap lg:flex-col lg:items-end gap-1 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-white/[0.06] max-w-full lg:max-w-[200px]">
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

  // Star string
  const starString = unit.tier === 3 ? '★★★' : unit.tier === 2 ? '★★' : '★';
  const starColor =
    unit.tier === 3
      ? 'text-amber-300'
      : unit.tier === 2
      ? 'text-slate-300'
      : 'text-slate-400';

  return (
    <div
      className="relative flex flex-col items-center group shrink-0"
      title={`${unit.nameVi} (${unit.cost} vàng, ${unit.tier} sao)`}
    >
      {/* Star level label above avatar */}
      <span className={`text-[9px] font-black leading-none ${starColor}`}>
        {starString}
      </span>

      {/* Avatar Container with 2px Mandatory Cost Border */}
      <div
        className="relative w-10 h-10 rounded-[4px] overflow-hidden bg-slate-900 shadow-sm transition-transform group-hover:scale-105"
        style={{ border: `2px solid ${borderColor}` }}
      >
        {!imgError && unit.iconUrl ? (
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
          <div className="w-full h-full flex items-center justify-center bg-slate-800 text-[10px] font-black text-slate-300">
            {unit.nameVi.slice(0, 3)}
          </div>
        )}
      </div>

      {/* Equipped Items (Up to 3) */}
      {unit.itemUrls && unit.itemUrls.length > 0 && (
        <div className="flex items-center gap-0.5 mt-0.5">
          {unit.itemUrls.slice(0, 3).map((itemUrl, idx) => (
            <ItemIcon
              key={idx}
              item={unit.itemNames?.[idx] || itemUrl}
              size={14}
              showTooltip={true}
              className="shadow-sm"
            />
          ))}
        </div>
      )}
    </div>
  );
};

// ── Trait Badge Component ───────────────────────────────────────────────────

const TraitBadge: React.FC<{ trait: PlayerTraitMatch }> = ({ trait }) => {
  // Style pill coloring
  let styleClasses = 'bg-slate-800/80 text-slate-300 border-white/[0.08]';
  if (trait.style === 4) {
    styleClasses = 'bg-purple-500/20 text-purple-300 border-purple-500/30';
  } else if (trait.style === 3) {
    styleClasses = 'bg-amber-500/20 text-amber-300 border-amber-500/30';
  } else if (trait.style === 2) {
    styleClasses = 'bg-slate-300/20 text-slate-200 border-slate-300/30';
  } else if (trait.style === 1) {
    styleClasses = 'bg-amber-900/30 text-amber-200/90 border-amber-800/40';
  }

  return (
    <div
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium border ${styleClasses} shrink-0`}
      title={`${trait.nameVi}: ${trait.numUnits} tướng`}
    >
      <span className="font-bold font-mono text-[9px]">{trait.numUnits}</span>
      <span className="truncate max-w-[80px]">{trait.nameVi}</span>
    </div>
  );
};
