'use client';

import React, { useMemo, useState } from 'react';
import {
  CHAMPION_POOL_SIZES,
  SHOP_ROLLING_ODDS,
} from '@/lib/data/set-tables';
import { getCostBorderColor } from '@/lib/utils';
import { usePreferences } from '@/context/PreferencesContext';
import { Percent } from 'lucide-react';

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
          <h3 className="text-[11px] font-bold text-[var(--text-primary)] tracking-tight truncate">
            {t('wing_roll_title')}
          </h3>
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
              className={`h-6 rounded text-[10px] font-bold tabular-nums border transition-colors ${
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
                className="text-[10px] font-bold tabular-nums leading-none mb-1"
                style={{ color: costColor }}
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
              <span className="mt-1 pt-1 w-full text-center border-t border-[var(--border-subtle)] text-[9px] font-semibold text-[var(--text-muted)] tabular-nums leading-none">
                {poolTier.poolSize}
              </span>
            </div>
          );
        })}
      </div>

      {/* Concise Pool Legend & Active Level Tag */}
      <div className="flex items-center justify-between gap-2 text-[10px] text-[var(--text-muted)] mb-2">
        <span className="truncate">{levelNote}</span>
        <span className="shrink-0 tabular-nums font-medium">
          {t('wing_roll_pool')}
        </span>
      </div>

      {/* Standard Stage Leveling Timing Strip */}
      <div className="pt-2 border-t border-[var(--border-subtle)]">
        <div className="text-[10px] font-semibold text-[var(--text-secondary)] mb-1">
          {t('wing_roll_timing')}
        </div>
        <div className="flex items-center gap-1 flex-wrap">
          {STANDARD_LEVEL_TIMINGS.map((timing) => {
            const isActive = inspectedLevel === timing.level;
            return (
              <button
                key={timing.stage}
                type="button"
                onMouseEnter={() => setHoveredLevel(timing.level)}
                onMouseLeave={() => setHoveredLevel(null)}
                onClick={() => setSelectedLevel(timing.level)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold tabular-nums border transition-colors ${
                  isActive
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/45'
                    : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                }`}
              >
                {timing.stage} Lv{timing.level}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4g Pool Dilution & Set 19 Mechanics Notice */}
      <div className="mt-2.5 p-2 rounded bg-amber-500/10 border border-amber-500/30 text-[10px] space-y-1">
        <div className="flex items-center gap-1 font-bold text-amber-500 dark:text-amber-300 uppercase tracking-tight">
          <span>⚠️</span>
          <span>
            {language === 'vi'
              ? 'Cảnh Báo Bể Tướng 4 Vàng (22 Tướng × 10 Bản)'
              : '4-Cost Pool Dilution (22 Champions × 10 Copies)'}
          </span>
        </div>
        <p className="text-[10px] text-[var(--text-secondary)] leading-snug">
          {language === 'vi'
            ? 'Mùa 19 có tới 22 tướng 4 vàng. Tránh mở khóa quá nhiều tướng 4 vàng không cần thiết để không làm loãng tỉ lệ xuất hiện của chủ lực!'
            : 'Set 19 features 22 4-costs. Avoid unlocking unnecessary 4-costs to keep carry odds concentrated!'}
        </p>
      </div>

      {/* 7-Gold Unlock Advisory (Lv8–Lv11) */}
      {inspectedLevel >= 8 && (
        <div className="mt-1.5 p-2 rounded-[8px] bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[10px] space-y-0.5">
          <div className="flex items-center gap-1 font-bold text-[var(--accent-primary)] uppercase tracking-tight">
            <span>✦</span>
            <span>
              {language === 'vi'
                ? 'Tướng 7 Vàng Huyền Thoại (Exodia Chase)'
                : '7-Gold Exodia Units (Chase Tier)'}
            </span>
          </div>
          <p className="text-[10px] text-[var(--text-secondary)] leading-snug">
            {language === 'vi'
              ? 'Baron Nashor (2 ô), Rakan, Smeech & Sona chỉ xuất hiện trong Cửa Hàng sau khi hoàn thành chuỗi điều kiện mở khóa từ Cấp 8+.'
              : 'Baron Nashor (2-slot), Rakan, Smeech & Sona only enter Shop after satisfying unlock chains at Lv8+.'}
          </p>
        </div>
      )}
    </section>
  );
};
