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
    <div className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-3 sm:p-4 space-y-4">
      {/* Board Summary Telemetry */}
      <div className="grid grid-cols-2 gap-2 tabular-nums">
        <div className="p-2.5 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-md">
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
            <Users className="w-3 h-3 text-[var(--accent-primary)]" />
            <span>Số Tướng</span>
          </div>
          <div className="mt-1 text-lg font-black font-mono text-[var(--text-primary)]">
            {totalUnits} <span className="text-xs text-[var(--text-muted)] font-normal">/ 10</span>
          </div>
        </div>

        <div className="p-2.5 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-md">
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
            <Coins className="w-3 h-3" style={{ color: 'var(--tier-b)' }} />
            <span>Giá Trị Bàn Cờ</span>
          </div>
          <div className="mt-1 text-lg font-black font-mono" style={{ color: 'var(--tier-b)' }}>
            {totalGoldValue} <span className="text-xs opacity-80 font-normal">vàng</span>
          </div>
        </div>
      </div>

      {/* Trait Breakpoints Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider border-b border-[var(--border-subtle)] pb-1.5 tabular-nums">
          <span>Tộc &amp; Hệ Kích Hoạt ({activeTraits.length})</span>
        </div>

        {/* Active Traits */}
        {activeTraits.length > 0 ? (
          <div className="space-y-1.5">
            {activeTraits.map((t) => (
              <ActiveTraitRow key={t.traitName} trait={t} />
            ))}
          </div>
        ) : (
          <div className="text-[var(--text-muted)] text-xs py-2 text-center">
            Chưa có tộc/hệ nào đạt mốc kích hoạt.
          </div>
        )}

        {/* Inactive Traits */}
        {inactiveTraits.length > 0 && (
          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
            <div className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider tabular-nums">
              Chưa Đạt Mốc ({inactiveTraits.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {inactiveTraits.map((t) => (
                <div
                  key={t.traitName}
                  className="px-2 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[10px] text-[var(--text-secondary)] font-medium flex items-center gap-1 tabular-nums"
                  title={`${t.traitName}: ${t.count}/${t.tiers[0]} tướng`}
                >
                  <span className="font-mono text-[var(--text-muted)]">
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
  let styleClasses = 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)]';
  if (trait.style === 'prismatic') {
    styleClasses = 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/35 font-bold';
  } else if (trait.style === 'gold') {
    styleClasses = 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35 font-bold';
  } else if (trait.style === 'silver') {
    styleClasses = 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)] font-semibold';
  } else if (trait.style === 'bronze') {
    styleClasses = 'bg-orange-500/15 text-orange-800 dark:text-amber-200 border-orange-500/30 font-semibold';
  }

  return (
    <div
      className={`flex items-center justify-between p-1.5 rounded text-xs border ${styleClasses} transition-all`}
    >
      <div className="flex items-center gap-2">
        {/* Style Badge / Unit Count */}
        <div className="w-5 h-5 rounded flex items-center justify-center font-mono text-[11px] font-black bg-[var(--bg-surface)] border border-[var(--border-subtle)] tabular-nums">
          {trait.count}
        </div>
        <span className="font-bold text-[11px]">{trait.traitName}</span>
      </div>

      {/* Breakpoint steps e.g. (2 > 4 > 6) */}
      <div className="flex items-center gap-1 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
        {trait.tiers.map((tierCount, idx) => (
          <span
            key={idx}
            className={`${
              trait.count >= tierCount
                ? 'font-bold text-[var(--text-primary)] underline decoration-[var(--accent-primary)]'
                : 'text-[var(--text-muted)] opacity-60'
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
