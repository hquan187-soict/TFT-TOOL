'use client';

import React, { useState } from 'react';
import { MetaComp, TierRating } from '@/types/tft';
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
} from 'lucide-react';

interface CompCardProps {
  comp: MetaComp;
  defaultExpanded?: boolean;
}

export const CompCard: React.FC<CompCardProps> = ({ comp, defaultExpanded = false }) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const tier = comp.tier_override || 'A';

  // Tier Badge Styling
  const getTierBadge = (t: TierRating) => {
    switch (t) {
      case 'S':
        return (
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-gradient-to-r from-rose-600 to-pink-600 text-white font-extrabold text-xs shadow-md shadow-rose-900/30">
            <Sparkles className="w-3.5 h-3.5" />
            <span>TIER S</span>
          </div>
        );
      case 'Spicy':
        return (
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-gradient-to-r from-emerald-600 to-teal-500 text-white font-extrabold text-xs shadow-md shadow-emerald-900/30">
            <Flame className="w-3.5 h-3.5 text-amber-300" />
            <span>BÀI DỊ</span>
          </div>
        );
      case 'A':
        return (
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-gradient-to-r from-amber-500 to-orange-500 text-white font-extrabold text-xs shadow-md shadow-amber-900/30">
            <span>TIER A</span>
          </div>
        );
      case 'B':
      default:
        return (
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-extrabold text-xs shadow-md shadow-blue-900/30">
            <span>TIER B</span>
          </div>
        );
    }
  };

  return (
    <div className="w-full bg-[#131B2E] border border-[#1E293B] rounded-xl overflow-hidden transition-all duration-200 hover:border-[#334155] shadow-lg shadow-black/20">
      {/* ==================================================================== */}
      {/* COLLAPSED HEADER / SUMMARY VIEW                                      */}
      {/* ==================================================================== */}
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        className="p-4 cursor-pointer flex flex-col lg:flex-row lg:items-center justify-between gap-4 select-none hover:bg-slate-800/20 transition-colors"
      >
        {/* Left: Tier, Title & Playstyle */}
        <div className="flex items-start sm:items-center gap-3 min-w-[240px]">
          {getTierBadge(tier)}
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-100 hover:text-white">
                {comp.custom_name || comp.comp_signature}
              </h3>
              {comp.is_pinned && (
                <span className="text-[10px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded font-semibold border border-amber-500/30">
                  HOT META
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[11px] font-medium text-slate-400 bg-slate-800 px-2 py-0.5 rounded border border-slate-700/60">
                {comp.guide_notes?.playstyle || 'Standard'}
              </span>
              <span className="text-[11px] text-slate-500">
                Bản {comp.patch} • {comp.games_count.toLocaleString()} trận
              </span>
            </div>
          </div>
        </div>

        {/* Center: Core Lineup with BiS Items */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
          {comp.core_units.map((unit, idx) => (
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

        {/* Right: Stats & Accordion Toggle */}
        <div className="flex items-center justify-between lg:justify-end gap-5 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-800">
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
                <TrendingUp className="w-3.5 h-3.5 text-sky-400" />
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

          {/* Toggle Button */}
          <div className="p-1.5 rounded-lg bg-slate-800 text-slate-400 group-hover:text-white transition-colors">
            {isExpanded ? (
              <ChevronUp className="w-5 h-5 text-slate-300" />
            ) : (
              <ChevronDown className="w-5 h-5 text-slate-300" />
            )}
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* EXPANDED TACTICAL VIEW                                               */}
      {/* ==================================================================== */}
      {isExpanded && (
        <div className="border-t border-[#1E293B] bg-[#0E1524] p-5 space-y-6 animate-fadeIn">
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
                  <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                  <span>{trait.name}</span>
                  <span className="text-slate-400 font-bold">({trait.count})</span>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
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

            {/* Right: Pro Tips & Strategy Guidance */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
              <div className="bg-[#131B2E] p-4 rounded-xl border border-[#1E293B] flex-1">
                <h4 className="text-sm font-bold text-amber-400 flex items-center gap-2 mb-3">
                  <Lightbulb className="w-4 h-4 text-amber-400" />
                  <span>Lưu Ý & Mẹo Leo Rank</span>
                </h4>
                <ul className="space-y-2 text-xs text-slate-300">
                  {comp.guide_notes?.vietnamese_tips?.map((tip, tipIdx) => (
                    <li key={tipIdx} className="flex items-start gap-2 leading-relaxed">
                      <span className="text-sky-400 font-bold mt-0.5">•</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Items & Augment Priorities */}
              {comp.guide_notes?.item_priority && (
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
