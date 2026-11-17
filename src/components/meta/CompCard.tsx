'use client';

import React, { useState } from 'react';
import { MetaComp, TierRating, RegionCode } from '@/types/tft';
import { ChampionIcon } from '../ui/ChampionIcon';
import { HexBoard } from '../ui/HexBoard';
import { ItemIcon } from '../ui/ItemIcon';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface CompCardProps {
  comp: MetaComp;
  defaultExpanded?: boolean;
  isSpicy?: boolean;
}

// ─── Region Badges (Text only, zero emoji) ───────────────────────────────────

const REGION_STYLES: Record<RegionCode, string> = {
  vn2: 'text-red-300 bg-red-950/60 border-red-800/50',
  kr: 'text-blue-300 bg-blue-950/60 border-blue-800/50',
  na1: 'text-purple-300 bg-purple-950/60 border-purple-800/50',
  euw1: 'text-emerald-300 bg-emerald-950/60 border-emerald-800/50',
};

function RegionBadge({ region }: { region: RegionCode }) {
  return (
    <span
      className={`text-[9px] font-bold px-1.5 py-0.5 rounded border uppercase tracking-wider select-none ${
        REGION_STYLES[region] || 'text-slate-400 bg-slate-900 border-slate-700'
      }`}
    >
      {region.toUpperCase()}
    </span>
  );
}

// ─── Trait Style Dot ────────────────────────────────────────────────────────

function traitStyleDot(style: 'bronze' | 'silver' | 'gold' | 'prismatic'): string {
  switch (style) {
    case 'prismatic':
      return 'bg-gradient-to-tr from-purple-400 to-pink-400';
    case 'gold':
      return 'bg-amber-400';
    case 'silver':
      return 'bg-slate-300';
    case 'bronze':
    default:
      return 'bg-amber-700';
  }
}

// ─── Crisp Tier Square (No gradients or glowing slop) ─────────────────────────

function TierSquare({ tier }: { tier: TierRating }) {
  switch (tier) {
    case 'S':
      return (
        <div className="w-8 h-8 rounded-md bg-rose-500/15 border border-rose-500/30 text-rose-300 font-black text-sm flex items-center justify-center shrink-0 tracking-tight">
          S
        </div>
      );
    case 'Spicy':
      return (
        <div className="w-8 h-8 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-black text-xs flex items-center justify-center shrink-0 tracking-tight uppercase">
          DỊ
        </div>
      );
    case 'A':
      return (
        <div className="w-8 h-8 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-300 font-black text-sm flex items-center justify-center shrink-0 tracking-tight">
          A
        </div>
      );
    case 'B':
    default:
      return (
        <div className="w-8 h-8 rounded-md bg-sky-500/15 border border-sky-500/30 text-sky-300 font-black text-sm flex items-center justify-center shrink-0 tracking-tight">
          B
        </div>
      );
  }
}

export const CompCard: React.FC<CompCardProps> = ({
  comp,
  defaultExpanded = false,
  isSpicy = false,
}) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  // Compute tier
  const tier: TierRating =
    isSpicy && !comp.tier_override
      ? 'Spicy'
      : (comp.tier_override ?? 'B');

  // Auto fallback name
  const autoName = (() => {
    const traitPart = comp.core_traits
      ?.slice(0, 2)
      .map((t) => t.name)
      .join(' + ');
    const carryName = comp.core_units?.find((u) => u.is_carry)?.name;
    return [traitPart, carryName].filter(Boolean).join(' • ') || comp.comp_signature;
  })();

  const displayName = comp.custom_name || autoName;
  const regions = (comp.regions_seen ?? []) as RegionCode[];

  return (
    <div className="w-full bg-[#11141D] border border-white/[0.08] rounded-lg overflow-hidden transition-colors hover:border-white/[0.16] shadow-sm">
      {/* ================================================================ */}
      {/* ── HIGH-DENSITY COLLAPSED ROW (~72px - 84px Height) ─────────── */}
      {/* ================================================================ */}
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        className="px-3.5 py-2.5 sm:py-3 cursor-pointer flex flex-col lg:flex-row lg:items-center justify-between gap-3 select-none hover:bg-[#161B26] transition-colors"
      >
        {/* Left: Tier Square + Comp Name + Badges */}
        <div className="flex items-center gap-3 min-w-[250px] max-w-sm">
          <TierSquare tier={tier} />

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-100 hover:text-white truncate">
                {displayName}
              </h3>

              {/* HOT META Tag */}
              {comp.is_pinned && (
                <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 shrink-0">
                  HOT
                </span>
              )}

              {/* Bài Dị Tag */}
              {isSpicy && !comp.is_pinned && (
                <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shrink-0">
                  BÀI DỊ
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <span className="text-[10px] font-medium text-slate-400 bg-white/[0.04] px-1.5 py-0.2 rounded border border-white/[0.06]">
                {comp.guide_notes?.playstyle || 'Standard'}
              </span>
              <span className="text-[10px] text-slate-500 font-medium">
                {comp.games_count.toLocaleString()} trận
              </span>
              <div className="flex items-center gap-1 ml-0.5">
                {regions.map((r) => (
                  <RegionBadge key={r} region={r} />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Center: Core Lineup with Exact Cost Borders & BiS Items */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:pb-0 scrollbar-none flex-1 justify-start lg:justify-center">
          {comp.core_units?.map((unit, idx) => (
            <ChampionIcon
              key={`${unit.champion_id}-${idx}`}
              name={unit.name}
              cost={unit.cost}
              iconUrl={unit.icon_url}
              starLevel={unit.star_level}
              isCarry={unit.is_carry}
              isMainTank={unit.is_main_tank}
              bisItems={unit.bis_items}
              mechanicBadge={unit.mechanic_badge}
              size="sm"
            />
          ))}
        </div>

        {/* Right: Aligned Tabular Telemetry Columns + Chevron */}
        <div className="flex items-center justify-between lg:justify-end gap-4 pt-2 lg:pt-0 border-t lg:border-t-0 border-white/[0.06] shrink-0">
          <div className="grid grid-cols-4 gap-3 text-center sm:gap-4">
            {/* Avg Placement */}
            <div>
              <div className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">
                Hạng TB
              </div>
              <div className="text-xs sm:text-sm font-black text-emerald-400 tabular-nums">
                #{Number(comp.avg_placement).toFixed(2)}
              </div>
            </div>

            {/* Top 4 Rate */}
            <div>
              <div className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">
                Top 4
              </div>
              <div className="text-xs sm:text-sm font-black text-sky-400 tabular-nums">
                {Number(comp.top4_rate).toFixed(1)}%
              </div>
            </div>

            {/* Win Rate */}
            <div>
              <div className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">
                Top 1
              </div>
              <div className="text-xs sm:text-sm font-black text-amber-400 tabular-nums">
                {Number(comp.win_rate).toFixed(1)}%
              </div>
            </div>

            {/* Sample Size */}
            <div>
              <div className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">
                Số trận
              </div>
              <div className="text-xs sm:text-sm font-bold text-slate-300 tabular-nums">
                {comp.games_count > 999
                  ? `${(comp.games_count / 1000).toFixed(1)}k`
                  : comp.games_count}
              </div>
            </div>
          </div>

          {/* Toggle Chevron */}
          <div className="p-1 rounded bg-white/[0.04] text-slate-400 hover:text-white transition-colors">
            {isExpanded ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </div>
        </div>
      </div>

      {/* ================================================================ */}
      {/* ── EXPANDED TACTICAL VIEW ────────────────────────────────────── */}
      {/* ================================================================ */}
      {isExpanded && (
        <div className="border-t border-white/[0.08] bg-[#0D1017] p-4 sm:p-5 space-y-4 animate-in fade-in duration-150">
          {/* Active Traits Bar */}
          {comp.core_traits && comp.core_traits.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mr-1">
                Mốc Kích Hoạt:
              </span>
              {comp.core_traits.map((trait, tIdx) => (
                <div
                  key={tIdx}
                  className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#11141D] border border-white/[0.07] text-[11px] font-semibold text-slate-200"
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${traitStyleDot(trait.style)}`} />
                  <span>{trait.name}</span>
                  <span className="text-slate-400 font-bold">({trait.count})</span>
                </div>
              ))}
            </div>
          )}

          {/* Two-Column Tactical Layout: 28-Hex Board + Strategy Notes */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left: 28-Hex Positioning Board (True Hexagonal CSS) */}
            <div className="lg:col-span-7 bg-[#11141D] p-3 sm:p-4 rounded-lg border border-white/[0.08]">
              <div className="flex items-center justify-between mb-2 px-1">
                <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                  Trận Địa 28 Ô (Giai Đoạn Cuối Trận)
                </span>
                <span className="text-[10px] text-slate-500">Mẫu chuẩn Thách Đấu</span>
              </div>
              <HexBoard positions={comp.board_positioning} />
            </div>

            {/* Right: Tactical Notes & Item Priorities */}
            <div className="lg:col-span-5 flex flex-col gap-3">
              {/* Tactical Notes */}
              <div className="bg-[#11141D] p-3 sm:p-4 rounded-lg border border-white/[0.08] space-y-3 flex-1">
                <span className="text-xs font-bold text-amber-300 uppercase tracking-wider block">
                  Lưu Ý &amp; Mẹo Leo Rank
                </span>

                {/* Early game note */}
                {comp.guide_notes?.early_game && (
                  <div className="bg-[#090B10] p-2.5 rounded border border-white/[0.06] text-xs">
                    <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wide block mb-0.5">
                      Đầu Trận:
                    </span>
                    <p className="text-slate-300 leading-relaxed text-[11px]">
                      {comp.guide_notes.early_game}
                    </p>
                  </div>
                )}

                {/* Roll timing note */}
                {comp.guide_notes?.roll_timing && (
                  <div className="bg-[#090B10] p-2.5 rounded border border-white/[0.06] text-xs">
                    <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wide block mb-0.5">
                      Thời Điểm Lên Cấp / Roll:
                    </span>
                    <p className="text-slate-300 leading-relaxed text-[11px]">
                      {comp.guide_notes.roll_timing}
                    </p>
                  </div>
                )}

                {/* Bullet Tips */}
                {comp.guide_notes?.vietnamese_tips && comp.guide_notes.vietnamese_tips.length > 0 && (
                  <ul className="space-y-1.5 text-[11px] text-slate-300">
                    {comp.guide_notes.vietnamese_tips.map((tip, tipIdx) => (
                      <li key={tipIdx} className="flex items-start gap-2 leading-relaxed">
                        <span className="text-sky-400 font-bold shrink-0">•</span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Carousel Item Priority with Real Item Icons */}
              {comp.guide_notes?.item_priority && comp.guide_notes.item_priority.length > 0 && (
                <div className="bg-[#11141D] p-3 rounded-lg border border-white/[0.08]">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                    Ưu Tiên Đồ Vòng Đi Chợ:
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {comp.guide_notes.item_priority.map((it, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-1.5 px-2 py-1 rounded bg-[#090B10] border border-white/[0.07]"
                      >
                        <ItemIcon item={it} size={16} />
                        <span className="text-[11px] text-slate-300 font-medium">{it}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recommended Augments */}
              {comp.guide_notes?.recommended_augments && comp.guide_notes.recommended_augments.length > 0 && (
                <div className="bg-[#11141D] p-3 rounded-lg border border-white/[0.08]">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                    Ấn &amp; Lõi Khuyến Nghị:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {comp.guide_notes.recommended_augments.map((aug, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] font-semibold text-purple-300 bg-purple-950/40 border border-purple-800/40 px-2 py-0.5 rounded"
                      >
                        {aug}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
