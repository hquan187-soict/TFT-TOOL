'use client';

import React, { useState, useMemo } from 'react';
import {
  SHOP_ROLLING_ODDS,
  CHAMPION_POOL_SIZES,
  SetMechanicTable,
  SetMechanicTableCategory,
  TableAccentTone,
} from '@/lib/data/set-tables';
import { getCostBorderColor } from '@/lib/utils';
import { ChampionCost } from '@/types/tft';
import { ItemIcon } from '@/components/ui/ItemIcon';
import {
  Percent,
  Layers,
  Sparkles,
  Package,
  Dices,
  Info,
} from 'lucide-react';

interface OddsAndMechanicsTabProps {
  mechanicTables: SetMechanicTable[];
  activeSetId: string;
}

const COST_TIERS: ChampionCost[] = [1, 2, 3, 4, 5];

const CATEGORY_FILTERS: Array<{
  id: 'all' | SetMechanicTableCategory;
  labelVi: string;
}> = [
  { id: 'all', labelVi: 'Tất Cả Bảng' },
  { id: 'set_mechanic', labelVi: 'Cơ Chế Mùa Giải' },
  { id: 'orb_loot', labelVi: 'Hộp Báu Vật (Orbs)' },
  { id: 'augment_loot', labelVi: 'Lõi Công Nghệ Ngẫu Nhiên' },
];

function getToneClasses(tone: TableAccentTone): {
  badge: string;
  headerBorder: string;
  bar: string;
} {
  switch (tone) {
    case 'emerald':
      return {
        badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        headerBorder: 'border-l-emerald-500',
        bar: 'bg-emerald-500/70',
      };
    case 'sky':
      return {
        badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
        headerBorder: 'border-l-sky-500',
        bar: 'bg-sky-500/70',
      };
    case 'purple':
      return {
        badge: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
        headerBorder: 'border-l-purple-500',
        bar: 'bg-purple-500/70',
      };
    case 'amber':
      return {
        badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
        headerBorder: 'border-l-amber-500',
        bar: 'bg-amber-500/70',
      };
    case 'rose':
      return {
        badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
        headerBorder: 'border-l-rose-500',
        bar: 'bg-rose-500/70',
      };
    default:
      return {
        badge: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
        headerBorder: 'border-l-slate-400',
        bar: 'bg-slate-400/70',
      };
  }
}

function getCategoryIcon(category: SetMechanicTableCategory): React.ReactNode {
  switch (category) {
    case 'set_mechanic':
      return <Sparkles className="w-3.5 h-3.5 text-purple-400" />;
    case 'orb_loot':
      return <Package className="w-3.5 h-3.5 text-amber-400" />;
    case 'augment_loot':
      return <Dices className="w-3.5 h-3.5 text-emerald-400" />;
    case 'unlockable_quest':
      return <Layers className="w-3.5 h-3.5 text-sky-400" />;
  }
}

export const OddsAndMechanicsTab: React.FC<OddsAndMechanicsTabProps> = ({
  mechanicTables,
  activeSetId,
}) => {
  const [focusedCost, setFocusedCost] = useState<ChampionCost | 0>(0);
  const [selectedCategory, setSelectedCategory] = useState<'all' | SetMechanicTableCategory>('all');

  const setNumber = activeSetId.replace(/\D/g, '') || '18';

  const filteredTables = useMemo(() => {
    if (selectedCategory === 'all') return mechanicTables;
    return mechanicTables.filter((tbl) => tbl.category === selectedCategory);
  }, [mechanicTables, selectedCategory]);

  return (
    <div className="space-y-6">
      {/* ── SECTION 1: SHOP ROLLING ODDS (LEVEL 1–10) & CHAMPION POOL SIZES ── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Shop Rolling Odds Matrix (8 cols on xl) */}
        <div className="xl:col-span-8 bg-[#11141D] border border-white/[0.08] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <Percent className="w-4 h-4 text-sky-400 shrink-0" />
              <div>
                <h2 className="text-sm font-bold text-slate-100 tracking-tight">
                  Tỉ Lệ Roll Tướng Trong Cửa Hàng (Cấp 1 – 10)
                </h2>
                <p className="text-[11px] text-slate-400">
                  Xác suất xuất hiện mỗi ô cửa hàng theo cấp độ Linh Thú và mốc Slow Roll tối ưu
                </p>
              </div>
            </div>

            {/* Cost Focus Pills */}
            <div className="flex items-center gap-1 flex-wrap">
              <button
                type="button"
                onClick={() => setFocusedCost(0)}
                className={`px-2 py-1 rounded text-[10px] font-bold border transition-colors ${
                  focusedCost === 0
                    ? 'bg-sky-500/15 text-sky-300 border-sky-500/35'
                    : 'bg-transparent text-slate-400 border-white/[0.08] hover:text-slate-200'
                }`}
              >
                Tất Cả
              </button>
              {COST_TIERS.map((cost) => {
                const color = getCostBorderColor(cost);
                const isSelected = focusedCost === cost;
                return (
                  <button
                    key={cost}
                    type="button"
                    onClick={() => setFocusedCost(isSelected ? 0 : cost)}
                    className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold border transition-colors ${
                      isSelected
                        ? 'bg-white/[0.10] text-white border-white/[0.25]'
                        : 'bg-transparent text-slate-400 border-white/[0.08] hover:text-slate-200'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: color }}
                    />
                    <span>{cost}g</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Responsive Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#090B10] border-b border-white/[0.08] text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 px-3 whitespace-nowrap">Cấp Độ</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap text-right">XP Kế Tiếp</th>
                  {COST_TIERS.map((cost) => {
                    const color = getCostBorderColor(cost);
                    return (
                      <th key={cost} className="py-2.5 px-2.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-xs shrink-0"
                            style={{ backgroundColor: color }}
                          />
                          <span style={{ color }}>{cost} Vàng</span>
                        </div>
                      </th>
                    );
                  })}
                  <th className="py-2.5 px-3 whitespace-nowrap">Nhịp Độ Roll Chuẩn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-xs">
                {SHOP_ROLLING_ODDS.map((row) => {
                  const isFocusedPeak =
                    focusedCost > 0 && row.highlightCost === focusedCost;

                  return (
                    <tr
                      key={row.level}
                      className={`transition-colors ${
                        isFocusedPeak
                          ? 'bg-sky-500/[0.08]'
                          : 'hover:bg-[#161B26]'
                      }`}
                    >
                      <td className="py-2 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center justify-center w-14 py-0.5 rounded bg-[#090B10] border border-white/[0.08] font-mono font-bold text-[11px] text-slate-200 tabular-nums">
                          Cấp {row.level}
                        </span>
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums text-[11px] text-slate-400 whitespace-nowrap">
                        {row.xpToNext !== null ? `${row.xpToNext} XP` : 'Tối đa'}
                      </td>
                      {row.rates.map((pct, idx) => {
                        const tierCost = (idx + 1) as ChampionCost;
                        const color = getCostBorderColor(tierCost);
                        const isDimmed =
                          focusedCost > 0 && focusedCost !== tierCost;

                        return (
                          <td
                            key={tierCost}
                            className={`py-2 px-2.5 min-w-[78px] transition-opacity ${
                              isDimmed ? 'opacity-35' : 'opacity-100'
                            }`}
                          >
                            {pct > 0 ? (
                              <div className="space-y-1">
                                <div className="flex items-center justify-between gap-1">
                                  <span
                                    className="font-mono font-bold tabular-nums text-[12px]"
                                    style={{ color: pct >= 30 ? color : undefined }}
                                  >
                                    {pct}%
                                  </span>
                                </div>
                                <div className="w-full h-1 rounded-full bg-white/[0.06] overflow-hidden">
                                  <div
                                    className="h-full rounded-full"
                                    style={{
                                      width: `${Math.min(100, pct)}%`,
                                      backgroundColor: color,
                                    }}
                                  />
                                </div>
                              </div>
                            ) : (
                              <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                                —
                              </span>
                            )}
                          </td>
                        );
                      })}
                      <td className="py-2 px-3 whitespace-nowrap">
                        {row.rollTagVi && (
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold border ${
                              row.highlightCost
                                ? 'bg-[#090B10] text-slate-200 border-white/[0.12]'
                                : 'text-slate-500 border-transparent'
                            }`}
                          >
                            {row.rollTagVi}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Champion Pool Sizes Telemetry Panel (4 cols on xl) */}
        <div className="xl:col-span-4 bg-[#11141D] border border-white/[0.08] rounded-lg p-4 flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/[0.08]">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-amber-400 shrink-0" />
                <h2 className="text-sm font-bold text-slate-100 tracking-tight">
                  Kích Thước Bể Tướng Chung (Pool)
                </h2>
              </div>
              <span className="text-[10px] font-mono font-bold text-slate-400 uppercase px-1.5 py-0.5 rounded bg-[#090B10] border border-white/[0.08]">
                MÙA {setNumber}
              </span>
            </div>

            <div className="mt-3 space-y-2">
              {CHAMPION_POOL_SIZES.map((tier) => {
                const color = getCostBorderColor(tier.cost);
                return (
                  <div
                    key={tier.cost}
                    className="p-2.5 rounded-md bg-[#090B10] border border-white/[0.06] hover:border-white/[0.14] transition-colors space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-flex items-center justify-center w-6 h-6 rounded font-mono font-black text-[11px] bg-[#11141D]"
                          style={{
                            color,
                            border: `2px solid ${color}`,
                          }}
                        >
                          {tier.cost}g
                        </span>
                        <div>
                          <div className="text-xs font-bold text-slate-100">
                            Tướng {tier.cost} Vàng
                          </div>
                          <div className="text-[10px] text-slate-500 font-mono tabular-nums">
                            ~{tier.uniqueChampionsApprox} tướng • Tối đa {tier.maxThreeStarPlayers} nhà 3★
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div
                          className="text-sm font-black font-mono tabular-nums"
                          style={{ color }}
                        >
                          {tier.poolSize} bản sao
                        </div>
                        <div className="text-[9px] text-slate-500 font-mono uppercase tracking-wider">
                          2★={tier.copiesFor2Star} • 3★={tier.copiesFor3Star}
                        </div>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-400 leading-snug">
                      {tier.notesVi}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-2.5 rounded bg-sky-500/[0.06] border border-sky-500/20 flex items-start gap-2">
            <Info className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Khi người chơi bị loại khỏi trận đấu, toàn bộ bản sao tướng trên bàn và hàng chờ của họ được trả lại ngay lập tức vào Bể Tướng Chung.
            </p>
          </div>
        </div>
      </div>

      {/* ── SECTION 2: SET-AGNOSTIC LOOT & MECHANIC TABLES ── */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#11141D] border border-white/[0.08] rounded-lg px-4 py-3">
          <div>
            <h2 className="text-sm font-bold text-slate-100 tracking-tight">
              Bảng Tỉ Lệ Cơ Chế Mùa {setNumber}, Hộp Báu Vật & Lõi Đặc Biệt
            </h2>
            <p className="text-[11px] text-slate-400">
              Tra cứu nhanh xác suất Trái Cây Tiên Hắc Ám, Bùa Chú & Dị Thường, Hộp Kim Cương và xúc xắc Kì Vọng Bất Ngờ
            </p>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {CATEGORY_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSelectedCategory(f.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                  selectedCategory === f.id
                    ? 'bg-sky-500/15 text-sky-300 border-sky-500/35'
                    : 'bg-[#090B10] text-slate-400 border-white/[0.08] hover:text-slate-200 hover:border-white/[0.16]'
                }`}
              >
                {f.labelVi}
              </button>
            ))}
          </div>
        </div>

        {/* Mechanic Table Cards */}
        <div className="space-y-4">
          {filteredTables.map((table) => (
            <div
              key={table.id}
              className="bg-[#11141D] border border-white/[0.08] rounded-lg overflow-hidden"
            >
              {/* Table Card Header */}
              <div className="px-4 py-3 bg-[#0D1017] border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    {getCategoryIcon(table.category)}
                    <h3 className="text-sm font-bold text-slate-100">
                      {table.titleVi}
                    </h3>
                    <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-300 border border-white/[0.10]">
                      {table.badgeVi}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">{table.subtitleVi}</p>
                </div>
              </div>

              {/* Summary Note */}
              <div className="px-4 py-2.5 border-b border-white/[0.06] text-xs text-slate-300 leading-relaxed bg-[#11141D]">
                {table.summaryVi}
              </div>

              {/* Tier Sections Grid */}
              <div className="p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-2 gap-3">
                {table.tiers.map((tier) => {
                  const tone = getToneClasses(tier.accentTone);
                  return (
                    <div
                      key={tier.id}
                      className={`rounded-md bg-[#090B10] border border-white/[0.07] border-l-2 ${tone.headerBorder} overflow-hidden flex flex-col`}
                    >
                      {/* Tier Header */}
                      <div className="px-3 py-2 border-b border-white/[0.06] flex items-center justify-between gap-2 flex-wrap bg-[#0D1017]">
                        <div>
                          <div className="text-xs font-bold text-slate-100">
                            {tier.tierLabelVi}
                          </div>
                          {tier.requirementVi && (
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              {tier.requirementVi}
                            </div>
                          )}
                        </div>

                        {tier.totalValueVi && (
                          <span
                            className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border tabular-nums ${tone.badge}`}
                          >
                            {tier.totalValueVi}
                          </span>
                        )}
                      </div>

                      {/* Outcomes Table */}
                      <div className="divide-y divide-white/[0.05] flex-1">
                        {tier.outcomes.map((outcome, idx) => (
                          <div
                            key={idx}
                            className="p-2.5 hover:bg-[#11141D] transition-colors space-y-1.5"
                          >
                            <div className="flex items-start justify-between gap-2.5">
                              {/* Probability Pill */}
                              <div className="shrink-0 w-14">
                                <span className="inline-block w-full text-center py-0.5 px-1.5 rounded bg-[#161B26] border border-white/[0.10] font-mono font-bold text-[11px] text-slate-100 tabular-nums">
                                  {outcome.probability}%
                                </span>
                                <div className="w-full h-1 rounded-full bg-white/[0.06] mt-1 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${tone.bar}`}
                                    style={{
                                      width: `${Math.min(100, outcome.probability)}%`,
                                    }}
                                  />
                                </div>
                              </div>

                              {/* Reward & Notes */}
                              <div className="flex-1 min-w-0 space-y-1">
                                <div className="flex items-start justify-between gap-2">
                                  <span className="text-xs font-semibold text-slate-100 leading-snug">
                                    {outcome.rewardVi}
                                  </span>
                                  {outcome.goldValueVi && (
                                    <span className="shrink-0 text-[10px] font-mono font-semibold text-amber-300/90 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded tabular-nums">
                                      {outcome.goldValueVi}
                                    </span>
                                  )}
                                </div>

                                {/* Optional Item Icons */}
                                {outcome.itemRefs && outcome.itemRefs.length > 0 && (
                                  <div className="flex items-center gap-1.5 pt-0.5">
                                    {outcome.itemRefs.map((itemRef, rIdx) => (
                                      <ItemIcon
                                        key={rIdx}
                                        item={itemRef}
                                        size={20}
                                        showTooltip
                                      />
                                    ))}
                                  </div>
                                )}

                                {outcome.notesVi && (
                                  <p className="text-[11px] text-slate-400 leading-relaxed">
                                    {outcome.notesVi}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
