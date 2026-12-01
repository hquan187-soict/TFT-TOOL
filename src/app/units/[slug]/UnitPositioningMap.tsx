'use client';

import React, { useMemo, useState } from 'react';
import type { UnitHexHeatmap } from '@/lib/units/unit-analytics';

const ROWS = 4;
const COLS = 7;

interface UnitPositioningMapProps {
  heatmap: UnitHexHeatmap;
  isEn: boolean;
}

/** 4x7 honeycomb board heatmap: warm-gold fill per hex by normalized placement intensity. */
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
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 flex-wrap text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
        <span>{isEn ? 'Frontline' : 'Hàng Trước'}</span>
        <span className="font-mono normal-case tabular-nums text-[var(--text-secondary)] text-[11px]">
          {active
            ? `${isEn ? 'Row' : 'Hàng'} ${active.row + 1} · ${isEn ? 'Col' : 'Cột'} ${active.col + 1} · ${(active.pickRate * 100).toFixed(1)}%`
            : '—'}
        </span>
      </div>

      <div className="mx-auto w-full max-w-sm">
        <div
          className="py-1"
          role="grid"
          aria-label={isEn ? 'Positioning heatmap' : 'Bản đồ nhiệt vị trí'}
        >
          {Array.from({ length: ROWS }, (_, r) => (
            <div
              key={r}
              role="row"
              className="grid w-[93.33%] grid-cols-7 gap-[2px]"
              style={{
                marginTop: r === 0 ? 0 : '-3%',
                marginLeft: r % 2 === 1 ? '6.67%' : 0,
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
                    onClick={() => setHover(key)}
                    onFocus={() => setHover(key)}
                    onBlur={() => setHover(null)}
                    aria-label={`${isEn ? 'Row' : 'Hàng'} ${r + 1}, ${isEn ? 'col' : 'cột'} ${c + 1}: ${cell ? (cell.pickRate * 100).toFixed(1) : '0'}%`}
                    className="hex-cell aspect-[1/1.12] min-w-0 flex items-center justify-center text-[11px] font-mono font-bold tabular-nums hover:brightness-125 focus-visible:brightness-125 cursor-default"
                    style={{
                      backgroundColor: cell
                        ? `color-mix(in srgb, var(--accent-gold) ${pct}%, var(--bg-highest))`
                        : 'var(--bg-highest)',
                      color: cell
                        ? cell.intensity > 0.55
                          ? 'var(--accent-gold-text)'
                          : 'var(--text-primary)'
                        : 'var(--text-muted)',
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
            className="w-16 h-1"
            style={{
              background:
                'linear-gradient(90deg, var(--bg-highest), var(--accent-gold))',
            }}
          />
          <span>{isEn ? 'Common' : 'Nhiều'}</span>
        </span>
      </div>
    </div>
  );
};

export default UnitPositioningMap;
