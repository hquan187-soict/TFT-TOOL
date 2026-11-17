'use client';

import React, { useState } from 'react';
import { MetaComp, TierRating, RegionCode } from '@/types/tft';
import { ChampionIcon } from '../ui/ChampionIcon';
import { HexBoard } from '../ui/HexBoard';
import {
  ChevronDown,
  ChevronUp,
  Flame,
  Sparkles,
  Trophy,
  TrendingUp,
  Lightbulb,
  ShieldAlert,
  Pin,
} from 'lucide-react';

interface CompCardProps {
  comp: MetaComp;
  defaultExpanded?: boolean;
  /** Externally computed spicy flag (low games_count + great avg_placement) */
  isSpicy?: boolean;
}

// ─── Region badge helpers ───────────────────────────────────────────────────

const REGION_STYLES: Record<RegionCode, string> = {
  vn2: 'bg-red-900/40 text-red-300 border-red-800/60',
  kr: 'bg-blue-900/40 text-blue-300 border-blue-800/60',
  na1: 'bg-purple-900/40 text-purple-300 border-purple-800/60',
  euw1: 'bg-emerald-900/40 text-emerald-300 border-emerald-800/60',
};

const REGION_LABELS: Record<RegionCode, string> = {
  vn2: 'VN2',
  kr: 'KR',
  na1: 'NA1',
  euw1: 'EUW1',
};

function RegionBadge({ region }: { region: RegionCode }) {
  return (
    <span
      className={`text-[10px] font-bold px-1.5 py-0.5 rounded border uppercase tracking-wide ${REGION_STYLES[region]}`}
    >
      {REGION_LABELS[region]}
    </span>
  );
}

// ─── Trait style dot helper ─────────────────────────────────────────────────

function traitStyleDot(style: 'bronze' | 'silver' | 'gold' | 'prismatic'): string {
  switch (style) {
    case 'prismatic':
      return 'bg-gradient-to-br from-pink-400 to-purple-400';
    case 'gold':
      return 'bg-amber-400';
    case 'silver':
      return 'bg-slate-300';
    case 'bronze':
    default:
      return 'bg-amber-700';
  }
}

// ─── Tier badge helper ──────────────────────────────────────────────────────

function getTierBadge(t: TierRating) {
  switch (t) {
    case 'S':
      return (
        <div className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-gradient-to-r from-rose-600 to-pink-600 text-white font-extrabold text-xs shadow-md shadow-rose-900/30 shrink-0">
          <Sparkles className="w-3.5 h-3.5" />
          <span>TIER S</span>
        </div>
      );
    case 'Spicy':
      return (
        <div className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-gradient-to-r from-emerald-600 to-teal-500 text-white font-extrabold text-xs shadow-md shadow-emerald-900/30 shrink-0">
          <Flame className="w-3.5 h-3.5 text-amber-300" />
          <span>BÀI DỊ</span>
        </div>
      );
    case 'A':
      return (
        <div className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-gradient-to-r from-amber-500 to-orange-500 text-white font-extrabold text-xs shadow-md shadow-amber-900/30 shrink-0">
          <span>TIER A</span>
        </div>
      );
    case 'B':
    default:
      return (
        <div className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-extrabold text-xs shadow-md shadow-blue-900/30 shrink-0">
          <span>TIER B</span>
        </div>
      );
  }
}

// ─── Component ──────────────────────────────────────────────────────────────

export const CompCard: React.FC<CompCardProps> = ({
  comp,
  defaultExpanded = false,
  isSpicy = false,
}) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  // Tier: spicy badge wins over tier_override when isSpicy and no manual tier set
  const tier: TierRating =
    isSpicy && !comp.tier_override
      ? 'Spicy'
      : (comp.tier_override ?? 'B');

  // Auto-generated comp name: 2 main traits + carry name fallback
  const autoName = (() => {
    const traitPart = comp.core_traits
      ?.slice(0, 2)
      .map((t) => t.name)
      .join(' + ');
    const carryName = comp.core_units?.find((u) => u.is_carry)?.name;
    return [traitPart, carryName].filter(Boolean).join(' · ') || comp.comp_signature;
  })();

  const displayName = comp.custom_name || autoName;
  const regions = (comp.regions_seen ?? []) as RegionCode[];

  return (
    <div className="w-full bg-[#131B2E] border border-[#1E293B] rounded-xl overflow-hidden transition-all duration-200 hover:border-[#334155] shadow-lg shadow-black/20">
      {/* ================================================================ */}
      {/* COLLAPSED HEADER / SUMMARY VIEW                                   */}
      {/* ================================================================ */}
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        className="p-4 cursor-pointer flex flex-col lg:flex-row lg:items-center justify-between gap-4 select-none hover:bg-slate-800/20 transition-colors"
      >
        {/* Left: Tier badge + Name + Playstyle + Region Badges */}
        <div className="flex items-start sm:items-center gap-3 min-w-[260px]">
          {getTierBadge(tier)}

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold text-slate-100 hover:text-white truncate max-w-[300px]">
                {displayName}
              </h3>

              {/* HOT META pin */}
              {comp.is_pinned && (
                <span className="inline-flex items-center gap-0.5 text-[10px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded font-semibold border border-amber-500/30 shrink-0">
                  <Pin className="w-2.5 h-2.5" />
                  HOT META
                </span>
              )}

              {/* Spicy off-meta badge */}
              {isSpicy && (
                <span className="inline-flex items-center gap-0.5 text-[10px] bg-emerald-500/15 text-emerald-300 px-1.5 py-0.5 rounded font-semibold border border-emerald-500/30 shrink-0">
                  🌶️ Off-Meta
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className="text-[11px] font-medium text-slate-400 bg-slate-800 px-2 py-0.5 rounded border border-slate-700/60">
                {comp.guide_notes?.playstyle || 'Standard'}
              </span>
              <span className="text-[11px] text-slate-500">
                Bản {comp.patch} • {comp.games_count.toLocaleString()} trận
              </span>
              {/* Region badges */}
              <div className="flex items-center gap-1 flex-wrap">
                {regions.map((r) => (
                  <RegionBadge key={r} region={r} />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Center: Core Lineup with BiS Items */}
        <div className="flex items-end gap-2 overflow-x-auto pb-1 lg:pb-0 scrollbar-none flex-1 justify-center">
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
              size="md"
            />
          ))}
        </div>

        {/* Right: Stats & Toggle */}
        <div className="flex items-center justify-between lg:justify-end gap-5 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-800 shrink-0">
          <div className="flex items-center gap-4 text-center">
            {/* Avg Placement */}
            <div>
              <div className="text-[10px] uppercase font-semibold text-slate-500">
                Thứ Hạng TB
              </div>
              <div className="text-sm font-extrabold text-emerald-400 flex items-center justify-center gap-1">
                <Trophy className="w-3.5 h-3.5 text-amber-400" />
                <span>#{Number(comp.avg_placement).toFixed(2)}</span>
              </div>
            </div>

            {/* Top 4 Rate */}
            <div>
              <div className="text-[10px] uppercase font-semibold text-slate-500">
                Tỉ Lệ Top 4
              </div>
              <div className="text-sm font-extrabold text-sky-400 flex items-center justify-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>{Number(comp.top4_rate).toFixed(1)}%</span>
              </div>
            </div>

            {/* Win Rate */}
            <div className="hidden sm:block">
              <div className="text-[10px] uppercase font-semibold text-slate-500">
                Tỉ Lệ Thắng
              </div>
              <div className="text-sm font-extrabold text-amber-400">
                {Number(comp.win_rate).toFixed(1)}%
              </div>
            </div>
          </div>

          {/* Toggle chevron */}
          <div className="p-1.5 rounded-lg bg-slate-800 text-slate-400 transition-colors">
            {isExpanded ? (
              <ChevronUp className="w-5 h-5 text-slate-300" />
            ) : (
              <ChevronDown className="w-5 h-5 text-slate-300" />
            )}
          </div>
        </div>
      </div>

      {/* ================================================================ */}
      {/* EXPANDED TACTICAL VIEW                                            */}
      {/* ================================================================ */}
      {isExpanded && (
        <div className="border-t border-[#1E293B] bg-[#0E1524] p-5 space-y-5 animate-fadeIn">

          {/* Active Traits Row */}
          {comp.core_traits && comp.core_traits.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider mr-1">
                Mốc Tộc/Hệ:
              </span>
              {comp.core_traits.map((trait, tIdx) => (
                <div
                  key={tIdx}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-800/90 border border-slate-700 text-xs font-medium text-slate-200"
                >
                  <span className={`w-2 h-2 rounded-full ${traitStyleDot(trait.style)}`} />
                  <span>{trait.name}</span>
                  <span className="text-slate-400 font-bold">({trait.count})</span>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left: 28-Hex Positioning Board */}
            <div className="lg:col-span-7 bg-[#131B2E] p-4 rounded-xl border border-[#1E293B]">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-sky-400" />
                  <span>Xếp Trận Địa 28 Ô (Giai Đoạn Cuối Trận)</span>
                </h4>
                <span className="text-[11px] text-slate-500">Mẫu chuẩn Thách Đấu</span>
              </div>
              <HexBoard positions={comp.board_positioning} />
            </div>

            {/* Right: Pro Tips + Augments + Item Priority */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              {/* Vietnamese Tips */}
              <div className="bg-[#131B2E] p-4 rounded-xl border border-[#1E293B] flex-1">
                <h4 className="text-sm font-bold text-amber-400 flex items-center gap-2 mb-3">
                  <Lightbulb className="w-4 h-4" />
                  <span>Lưu Ý &amp; Mẹo Leo Rank</span>
                </h4>

                {/* Guide sections with structured keys when available */}
                {comp.guide_notes?.early_game_units && comp.guide_notes.early_game_units.length > 0 && (
                  <div className="mb-3">
                    <div className="text-[11px] font-semibold text-slate-400 uppercase mb-1.5">
                      Mở trận:
                    </div>
                    <div className="flex gap-1.5 flex-wrap">
                      {comp.guide_notes.early_game_units.map((u, i) => (
                        <span
                          key={i}
                          className="text-[11px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700"
                        >
                          {u.name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Early game & Roll timing guidance */}
                {comp.guide_notes?.early_game && (
                  <div className="mb-2.5 text-xs text-slate-300 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                    <span className="text-[11px] font-bold text-emerald-400 uppercase block mb-0.5">
                      Đầu trận:
                    </span>
                    <p className="leading-relaxed">{comp.guide_notes.early_game}</p>
                  </div>
                )}

                {comp.guide_notes?.roll_timing && (
                  <div className="mb-2.5 text-xs text-slate-300 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                    <span className="text-[11px] font-bold text-sky-400 uppercase block mb-0.5">
                      Thời điểm roll / lên cấp:
                    </span>
                    <p className="leading-relaxed">{comp.guide_notes.roll_timing}</p>
                  </div>
                )}

                <ul className="space-y-2 text-xs text-slate-300">
                  {comp.guide_notes?.vietnamese_tips?.map((tip, tipIdx) => (
                    <li key={tipIdx} className="flex items-start gap-2 leading-relaxed">
                      <span className="text-sky-400 font-bold mt-0.5 shrink-0">•</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Augment Priorities */}
              {comp.guide_notes?.recommended_augments && comp.guide_notes.recommended_augments.length > 0 && (
                <div className="bg-[#131B2E] p-3.5 rounded-xl border border-[#1E293B] text-xs">
                  <div className="text-[11px] font-semibold text-slate-400 uppercase mb-1.5">
                    Ấn / Tăng Cường Khuyến Nghị:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {comp.guide_notes.recommended_augments.map((aug, idx) => (
                      <span
                        key={idx}
                        className="bg-purple-900/30 text-purple-300 border border-purple-800/50 px-2 py-0.5 rounded text-[11px]"
                      >
                        {aug}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Item Priorities */}
              {comp.guide_notes?.item_priority && comp.guide_notes.item_priority.length > 0 && (
                <div className="bg-[#131B2E] p-3.5 rounded-xl border border-[#1E293B] text-xs">
                  <div className="text-[11px] font-semibold text-slate-400 uppercase mb-1.5">
                    Ưu tiên đồ vòng đi chợ:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {comp.guide_notes.item_priority.map((it, idx) => (
                      <span
                        key={idx}
                        className="bg-slate-800 text-amber-300 px-2 py-0.5 rounded text-[11px] border border-slate-700"
                      >
                        {it}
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
