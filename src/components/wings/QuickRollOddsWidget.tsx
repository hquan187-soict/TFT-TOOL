'use client';

import React, { useMemo, useState } from 'react';
import {
  CHAMPION_POOL_SIZES,
  SHOP_ROLLING_ODDS,
} from '@/lib/data/set-tables';
import { getCostBorderColor } from '@/lib/utils';
import { usePreferences } from '@/context/PreferencesContext';
import { AlertTriangle, Percent, Sparkles } from 'lucide-react';

function getCostLabelClass(cost: number): string {
  switch (cost) {
    case 1:
      return 'text-slate-600 dark:text-slate-400';
    case 2:
      return 'text-emerald-700 dark:text-emerald-400';
    case 3:
      return 'text-blue-700 dark:text-blue-400';
    case 4:
      return 'text-purple-700 dark:text-purple-400';
    case 5:
      return 'text-amber-700 dark:text-amber-400';
    case 7:
      return 'text-teal-700 dark:text-teal-300';
    default:
      return 'text-[var(--text-secondary)]';
  }
}

const INSPECTABLE_LEVELS = [4, 5, 6, 7, 8, 9, 10, 11] as const;

const STANDARD_LEVEL_TIMINGS: Array<{ stage: string; level: number }> = [
  { stage: '2-1', level: 4 },
  { stage: '2-5', level: 5 },
  { stage: '3-2', level: 6 },
  { stage: '4-2', level: 8 },
  { stage: '5-1', level: 9 },
];

export const QuickRollOddsWidget: React.FC = () => {
  const { language, t } = usePreferences();
  const [selectedLevel, setSelectedLevel] = useState<number>(8);
  const [hoveredLevel, setHoveredLevel] = useState<number | null>(null);

  const inspectedLevel = hoveredLevel ?? selectedLevel;

  const activeOddsRow = useMemo(
    () =>
      SHOP_ROLLING_ODDS.find((row) => row.level === inspectedLevel) ??
      SHOP_ROLLING_ODDS.find((row) => row.level === 8) ??
      SHOP_ROLLING_ODDS[0],
    [inspectedLevel]
  );

  const levelNote =
    language === 'en' ? activeOddsRow.rollTagEn : activeOddsRow.rollTagVi;

  return (
    <section
      aria-label={t('wing_roll_title')}
      className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-2.5"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Percent
            className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0"
            strokeWidth={1.75}
          />
          <div role="presentation" className="text-[11px] font-bold text-[var(--text-primary)] tracking-tight truncate">
            {t('wing_roll_title')}
          </div>
        </div>
        <span className="text-[10px] font-bold text-[var(--accent-primary)] tabular-nums shrink-0">
          Lv{inspectedLevel}
        </span>
      </div>

      {/* Lv4–Lv11 Selector Pills (hover or click updates immediately) */}
      <div
        className="grid grid-cols-4 sm:grid-cols-8 gap-1 mb-2"
        onMouseLeave={() => setHoveredLevel(null)}
      >
        {INSPECTABLE_LEVELS.map((lvl) => {
          const isActive = inspectedLevel === lvl;
          const isPinned = selectedLevel === lvl;
          return (
            <button
              key={lvl}
              type="button"
              onMouseEnter={() => setHoveredLevel(lvl)}
              onFocus={() => setHoveredLevel(lvl)}
              onBlur={() => setHoveredLevel(null)}
              onClick={() => setSelectedLevel(lvl)}
              aria-pressed={isPinned}
              className={`h-9 md:h-6 rounded text-[10.5px] font-bold tabular-nums border transition-colors ${
                isActive
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/45'
                  : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              }`}
            >
              Lv{lvl}
            </button>
          );
        })}
      </div>

      {/* Exact 1g–5g Shop Odds & Aligned Champion Pool Sizes */}
      <div className="grid grid-cols-5 gap-1 mb-1.5">
        {CHAMPION_POOL_SIZES.map((poolTier, idx) => {
          const cost = poolTier.cost;
          const rate = activeOddsRow.rates[idx] ?? 0;
          const costColor = getCostBorderColor(cost);
          const isHighlight = activeOddsRow.highlightCost === cost;

          return (
            <div
              key={cost}
              className={`flex flex-col items-center rounded-md py-1.5 px-1 bg-[var(--bg-slot)] border transition-colors ${
                isHighlight
                  ? 'border-[var(--border-strong)]'
                  : 'border-[var(--border-subtle)]'
              }`}
            >
              <span
                className={`text-[10.5px] font-bold tabular-nums leading-none mb-1 ${getCostLabelClass(cost)}`}
              >
                {t('wing_roll_cost_label', { cost })}
              </span>
              <span
                className={`text-xs font-bold tabular-nums leading-none ${
                  rate === 0
                    ? 'text-[var(--text-muted)]'
                    : 'text-[var(--text-primary)]'
                }`}
              >
                {rate}%
              </span>
              <span className="mt-1 pt-1 w-full text-center border-t border-[var(--border-subtle)] text-[10px] font-semibold text-[var(--text-muted)] tabular-nums leading-none">
                {poolTier.poolSize}
              </span>
            </div>
          );
        })}
      </div>

      {/* Concise Pool Legend & Active Level Tag */}
      <div className="flex items-start justify-between gap-2 text-[10.5px] leading-snug text-[var(--text-muted)] mb-2">
        <span>{levelNote}</span>
        <span className="shrink-0 tabular-nums font-medium">
          {t('wing_roll_pool')}
        </span>
      </div>

      {/* Standard Stage Leveling Timing Strip */}
      <div className="pt-2 border-t border-[var(--border-subtle)]">
        <div className="text-[10px] font-semibold text-[var(--text-secondary)] mb-1">
          {t('wing_roll_timing')}
        </div>
        <div className="grid grid-cols-5 gap-1">
          {STANDARD_LEVEL_TIMINGS.map((timing) => {
            const isActive = inspectedLevel === timing.level;
            return (
              <button
                key={timing.stage}
                type="button"
                onMouseEnter={() => setHoveredLevel(timing.level)}
                onMouseLeave={() => setHoveredLevel(null)}
                onClick={() => setSelectedLevel(timing.level)}
                className={`h-10 md:h-9 px-1 rounded tabular-nums border transition-colors flex flex-col items-center justify-center ${
                  isActive
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/45'
                    : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                }`}
              >
                <span className="block text-[10px] font-medium leading-none">
                  {timing.stage}
                </span>
                <span className="block text-[10px] font-bold leading-none mt-0.5">
                  Lv{timing.level}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Single-Layer Hairline Advisory Footer (no nested alert boxes) */}
      <div className="mt-2 pt-2 border-t border-[var(--divider-hairline)] space-y-1 text-[10.5px] leading-snug text-[var(--text-secondary)]">
        <div
          className="flex items-start gap-1.5"
          title={
            language === 'vi'
              ? 'Mùa 19 có tới 22 tướng 4 vàng. Tránh mở khóa quá nhiều tướng 4 vàng không cần thiết để không làm loãng tỉ lệ xuất hiện của chủ lực!'
              : 'Set 19 features 22 4-costs. Avoid unlocking unnecessary 4-costs to keep carry odds concentrated!'
          }
        >
          <AlertTriangle
            className="w-3 h-3 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400"
            aria-hidden="true"
          />
          <span>
            {language === 'vi'
              ? 'Bể 4 vàng có 22 tướng (10 bản): chỉ mở khóa tướng cần thiết để tránh loãng shop.'
              : '22 4-cost pool (10 copies): unlock only needed 4-costs to avoid diluting carry odds.'}
          </span>
        </div>

        {inspectedLevel >= 8 && (
          <div className="flex items-start gap-1.5 text-[var(--accent-primary)]">
            <Sparkles className="w-3 h-3 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {language === 'vi'
                ? 'Tướng 7g (Baron 2 ô, Rakan, Smeech, Sona) mở khóa từ Cấp 8+.'
                : '7-gold chase units (Baron 2-slot, Rakan, Smeech, Sona) unlock at Lv8+.'}
            </span>
          </div>
        )}
      </div>
    </section>
  );
};
