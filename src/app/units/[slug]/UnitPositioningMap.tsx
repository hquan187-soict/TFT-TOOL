'use client';

import React, { useMemo, useState } from 'react';
import type { UnitHexHeatmap } from '@/lib/units/unit-analytics';

const ROWS = 4;
const COLS = 7;
const HEX_CLIP = 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)';

interface UnitPositioningMapProps {
  heatmap: UnitHexHeatmap;
  isEn: boolean;
}

/** 4x7 honeycomb board heatmap: warm-gold glow per hex by normalized placement intensity. */
export const UnitPositioningMap: React.FC<UnitPositioningMapProps> = ({
  heatmap,
  isEn,
}) => {
  const [hover, setHover] = useState<string | null>(null);
  const byKey = useMemo(
    () => new Map(heatmap.cells.map((c) => [`${c.row}-${c.col}`, c])),
    [heatmap.cells]
  );

  if (heatmap.totalPlacements === 0) {
    return (
      <p className="text-xs text-[var(--text-muted)] py-6 text-center">
        {isEn
          ? 'No board placement data for this champion yet.'
          : 'Chưa có dữ liệu vị trí đặt tướng này.'}
      </p>
    );
  }

  const active = hover ? byKey.get(hover) : heatmap.hottest;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
        <span>{isEn ? 'Frontline' : 'Hàng Trước'}</span>
        <span className="font-mono normal-case tabular-nums text-[var(--text-secondary)] text-[11px]">
          {active
            ? `${isEn ? 'Row' : 'Hàng'} ${active.row + 1} · ${isEn ? 'Col' : 'Cột'} ${active.col + 1} · ${(active.pickRate * 100).toFixed(1)}%`
            : '—'}
        </span>
      </div>

      <div className="overflow-x-auto">
        <div
          className="mx-auto w-fit py-1"
          role="grid"
          aria-label={isEn ? 'Positioning heatmap' : 'Bản đồ nhiệt vị trí'}
        >
          {Array.from({ length: ROWS }, (_, r) => (
            <div
              key={r}
              role="row"
              className="flex gap-1"
              style={{
                marginTop: r === 0 ? 0 : -10,
                marginLeft: r % 2 === 1 ? 26 : 0,
              }}
            >
              {Array.from({ length: COLS }, (_, c) => {
                const key = `${r}-${c}`;
                const cell = byKey.get(key);
                const pct = cell ? Math.round(10 + cell.intensity * 80) : 0;
                return (
                  <button
                    key={key}
                    type="button"
                    role="gridcell"
                    onMouseEnter={() => setHover(key)}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(key)}
                    onBlur={() => setHover(null)}
                    aria-label={`${isEn ? 'Row' : 'Hàng'} ${r + 1}, ${isEn ? 'col' : 'cột'} ${c + 1}: ${cell ? (cell.pickRate * 100).toFixed(1) : '0'}%`}
                    className="relative w-12 h-[54px] shrink-0 flex items-center justify-center text-[10px] font-mono font-bold tabular-nums transition-[filter] duration-150 hover:brightness-125 focus-visible:outline-none cursor-default"
                    style={{
                      clipPath: HEX_CLIP,
                      backgroundColor: cell
                        ? `color-mix(in srgb, var(--accent-gold) ${pct}%, var(--bg-slot))`
                        : 'var(--bg-slot)',
                      color: cell
                        ? cell.intensity > 0.55
                          ? 'var(--accent-gold-text)'
                          : 'var(--text-primary)'
                        : 'var(--text-muted)',
                      filter: cell
                        ? `drop-shadow(0 0 ${Math.round(cell.intensity * 6)}px var(--accent-gold))`
                        : undefined,
                    }}
                  >
                    {cell && hover === key ? `${(cell.pickRate * 100).toFixed(0)}%` : ''}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
        <span>{isEn ? 'Backline' : 'Hàng Sau'}</span>
        <span className="flex items-center gap-1.5 normal-case">
          <span>{isEn ? 'Rare' : 'Ít'}</span>
          <span
            className="w-16 h-1.5 rounded-full"
            style={{
              background:
                'linear-gradient(90deg, var(--bg-slot), var(--accent-gold))',
            }}
          />
          <span>{isEn ? 'Common' : 'Nhiều'}</span>
        </span>
      </div>
    </div>
  );
};

export default UnitPositioningMap;
