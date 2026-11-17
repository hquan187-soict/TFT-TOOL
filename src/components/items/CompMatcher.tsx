'use client';

import React from 'react';
import { ChampionIcon } from '@/components/ui/ChampionIcon';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { CompMatchScore } from './ItemFlexClient';
import { Crosshair, Zap } from 'lucide-react';

interface CompMatcherProps {
  topComps: CompMatchScore[];
  benchLength: number;
}

function ScoreBadge({ score }: { score: number }) {
  const color =
    score >= 70
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
      : score >= 40
      ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
      : 'bg-sky-500/15 text-sky-300 border-sky-500/30';

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-bold font-mono tabular-nums ${color}`}
    >
      {score}% Khớp
    </span>
  );
}

export function CompMatcher({ topComps, benchLength }: CompMatcherProps) {
  return (
    <div className="bg-[#11141D] border border-white/[0.08] rounded-lg p-4">
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <Crosshair size={14} className="text-amber-400" />
        <span className="text-xs font-bold text-slate-300 uppercase tracking-widest">
          Đội Hình Phù Hợp
        </span>
      </div>

      {/* Content */}
      {benchLength === 0 ? (
        <div className="flex flex-col items-center justify-center h-24 text-center">
          <Crosshair size={22} className="text-slate-700 mb-2" />
          <p className="text-[11px] text-slate-600">
            Chọn mảnh đồ để tìm đội hình phù hợp
          </p>
        </div>
      ) : topComps.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-24 text-center">
          <p className="text-[11px] text-slate-500">
            Chưa tìm thấy đội hình khớp với đồ hiện tại
          </p>
          <p className="text-[10px] text-slate-600 mt-1">
            Thêm mảnh đồ để ghép thành đồ hoàn chỉnh
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {topComps.map(({ comp, score, matchedItems, slamItem }, rank) => {
            const compName =
              comp.custom_name ??
              (() => {
                const topTrait = comp.core_traits?.[0]?.name ?? '';
                const carry = comp.core_units?.find((u) => u.is_carry)?.name ?? '';
                return `${topTrait} ${carry}`.trim() || comp.comp_signature;
              })();

            return (
              <div
                key={comp.comp_signature}
                className="border border-white/[0.06] bg-[#0D1017] rounded-md p-3 hover:border-white/[0.14] hover:bg-[#161B26] transition-all duration-150"
              >
                {/* Row: rank + name + score */}
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] font-black text-slate-600 tabular-nums w-4 shrink-0">
                      #{rank + 1}
                    </span>
                    <span className="text-[12px] font-semibold text-slate-200 truncate">
                      {compName}
                    </span>
                    {comp.tier_override && (
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${
                          comp.tier_override === 'S'
                            ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                            : comp.tier_override === 'A'
                            ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                            : 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                        }`}
                      >
                        {comp.tier_override}
                      </span>
                    )}
                  </div>
                  <ScoreBadge score={score} />
                </div>

                {/* Core units */}
                <div className="flex items-center gap-1.5 mb-2 flex-wrap">
                  {comp.core_units.slice(0, 7).map((unit) => (
                    <ChampionIcon
                      key={unit.champion_id}
                      name={unit.name}
                      cost={unit.cost}
                      iconUrl={unit.icon_url}
                      size="sm"
                      isCarry={unit.is_carry}
                      isMainTank={unit.is_main_tank}
                      showName={false}
                      className="shrink-0"
                    />
                  ))}
                </div>

                {/* Slam item highlight */}
                {slamItem && (
                  <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-white/[0.05]">
                    <Zap size={10} className="text-amber-400 shrink-0" />
                    <span className="text-[10px] text-amber-400 font-semibold">
                      Slam ngay:
                    </span>
                    <ItemIcon item={slamItem} size={18} showTooltip />
                    <span className="text-[10px] text-slate-400">{slamItem}</span>
                  </div>
                )}

                {/* Matched items */}
                {matchedItems.length > 1 && (
                  <div className="flex items-center gap-1 mt-1.5">
                    <span className="text-[9px] text-slate-500 mr-1">Khớp:</span>
                    {matchedItems.map((item, i) => (
                      <ItemIcon key={i} item={item} size={16} showTooltip />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
