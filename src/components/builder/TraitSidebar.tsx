'use client';

import React from 'react';
import { CalculatedTraitSynergy } from '@/lib/traits';
import { Shield, Sparkles, Coins, Users } from 'lucide-react';
import { BuilderHexUnit } from '@/lib/builder-codec';

interface TraitSidebarProps {
  activeTraits: CalculatedTraitSynergy[];
  inactiveTraits: CalculatedTraitSynergy[];
  units: BuilderHexUnit[];
}

export const TraitSidebar: React.FC<TraitSidebarProps> = ({
  activeTraits,
  inactiveTraits,
  units,
}) => {
  // Calculate board telemetry
  const totalUnits = units.length;

  // Star cost multiplier: 1★ = 1x, 2★ = 3x, 3★ = 9x
  const totalGoldValue = units.reduce((acc, u) => {
    const starMult = u.star_level === 3 ? 9 : u.star_level === 2 ? 3 : 1;
    return acc + (u.cost || 1) * starMult;
  }, 0);

  return (
    <div className="w-full bg-[#11141D] border border-white/[0.08] rounded-lg p-3 sm:p-4 space-y-4">
      {/* Board Summary Telemetry */}
      <div className="grid grid-cols-2 gap-2">
        <div className="p-2.5 bg-[#090B10] border border-white/[0.06] rounded-md">
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            <Users className="w-3 h-3 text-sky-400" />
            <span>Số Tướng</span>
          </div>
          <div className="mt-1 text-lg font-black font-mono text-white">
            {totalUnits} <span className="text-xs text-slate-500 font-normal">/ 10</span>
          </div>
        </div>

        <div className="p-2.5 bg-[#090B10] border border-white/[0.06] rounded-md">
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            <Coins className="w-3 h-3 text-amber-400" />
            <span>Giá Trị Bàn Cờ</span>
          </div>
          <div className="mt-1 text-lg font-black font-mono text-amber-300">
            {totalGoldValue} <span className="text-xs text-amber-500/80 font-normal">vàng</span>
          </div>
        </div>
      </div>

      {/* Trait Breakpoints Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-slate-200 uppercase tracking-wider border-b border-white/[0.06] pb-1.5">
          <span>Tộc & Hệ Kích Hoạt ({activeTraits.length})</span>
        </div>

        {/* Active Traits */}
        {activeTraits.length > 0 ? (
          <div className="space-y-1.5">
            {activeTraits.map((t) => (
              <ActiveTraitRow key={t.traitName} trait={t} />
            ))}
          </div>
        ) : (
          <div className="text-slate-500 text-xs py-2 text-center">
            Chưa có tộc/hệ nào đạt mốc kích hoạt.
          </div>
        )}

        {/* Inactive Traits */}
        {inactiveTraits.length > 0 && (
          <div className="pt-2 border-t border-white/[0.06] space-y-2">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Chưa Đạt Mốc ({inactiveTraits.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {inactiveTraits.map((t) => (
                <div
                  key={t.traitName}
                  className="px-2 py-0.5 rounded bg-[#090B10] border border-white/[0.06] text-[10px] text-slate-400 font-medium flex items-center gap-1"
                  title={`${t.traitName}: ${t.count}/${t.tiers[0]} tướng`}
                >
                  <span className="font-mono text-slate-500">
                    {t.count}/{t.tiers[0]}
                  </span>
                  <span>{t.traitName}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ── Active Trait Row Component ──────────────────────────────────────────────

const ActiveTraitRow: React.FC<{ trait: CalculatedTraitSynergy }> = ({ trait }) => {
  let styleClasses = 'bg-slate-800 text-slate-300 border-white/[0.08]';
  if (trait.style === 'prismatic') {
    styleClasses = 'bg-purple-500/20 text-purple-300 border-purple-500/40 font-bold';
  } else if (trait.style === 'gold') {
    styleClasses = 'bg-amber-500/20 text-amber-300 border-amber-500/40 font-bold';
  } else if (trait.style === 'silver') {
    styleClasses = 'bg-slate-300/20 text-slate-200 border-slate-300/40 font-semibold';
  } else if (trait.style === 'bronze') {
    styleClasses = 'bg-amber-900/30 text-amber-200/90 border-amber-800/40 font-semibold';
  }

  return (
    <div
      className={`flex items-center justify-between p-1.5 rounded text-xs border ${styleClasses} transition-all`}
    >
      <div className="flex items-center gap-2">
        {/* Style Badge / Unit Count */}
        <div className="w-5 h-5 rounded flex items-center justify-center font-mono text-[11px] font-black bg-black/40">
          {trait.count}
        </div>
        <span className="font-bold text-[11px]">{trait.traitName}</span>
      </div>

      {/* Breakpoint steps e.g. (2 > 4 > 6) */}
      <div className="flex items-center gap-1 font-mono text-[10px] text-slate-400">
        {trait.tiers.map((tierCount, idx) => (
          <span
            key={idx}
            className={`${
              trait.count >= tierCount
                ? 'font-bold text-white underline decoration-sky-400'
                : 'text-slate-600'
            }`}
          >
            {tierCount}
            {idx < trait.tiers.length - 1 ? ' ·' : ''}
          </span>
        ))}
      </div>
    </div>
  );
};
