'use client';

import React, { useMemo, useState } from 'react';
import type { UnitHexHeatmap } from '@/lib/units/unit-analytics';

const ROWS = 4;
const COLS = 7;

type UnitPositioningMapProps = { isEn: boolean } & (
  { heatmap: UnitHexHeatmap; suggestedRow?: never }
  | { heatmap?: never; suggestedRow: 0 | 1 | 2 | 3 | null }
);

/** 4x7 honeycomb board heatmap: warm-gold fill per hex by normalized placement intensity. */
export const UnitPositioningMap: React.FC<UnitPositioningMapProps> = ({
  heatmap,
  isEn,
  suggestedRow,
}) => {
  const [hover, setHover] = useState<string | null>(null);
  const byKey = useMemo(
    () => new Map(heatmap?.cells.map((c) => [`${c.row}-${c.col}`, c])),
    [heatmap]
  );

  if (!heatmap) {
    return (
      <figure>
        <div className="mx-auto max-w-[280px] py-2" aria-hidden="true">
          {Array.from({ length: ROWS }, (_, row) => (
            <div key={row} className="grid w-[93.33%] grid-cols-7 gap-0.5"
              style={{ marginTop: row ? '-3%' : 0, marginLeft: row % 2 ? '6.67%' : 0 }}>
              {Array.from({ length: COLS }, (_, col) => (
                <span key={col} className="hex-cell aspect-[1/1.12]"
                  style={{ backgroundColor: row === suggestedRow ? 'var(--text-muted)' : 'var(--bg-highest)' }} />
              ))}
            </div>
          ))}
        </div>
        <figcaption className="text-caption text-[var(--text-muted)]">
          {isEn ? 'Suggested from attack range, not match data' : 'Gợi ý theo tầm đánh, không phải số liệu trận'}
          {suggestedRow === null ? ' · —' : ' · ' + (isEn
            ? ['Front row', 'Second row', 'Third row', 'Back row'][suggestedRow]
            : ['Hàng trước', 'Hàng thứ hai', 'Hàng thứ ba', 'Hàng sau'][suggestedRow])}
        </figcaption>
      </figure>
    );
  }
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
      <div className="flex items-center justify-between gap-2 flex-wrap text-caption font-semibold text-[var(--text-muted)]">
        <span>{isEn ? 'Frontline' : 'Hàng trước'}</span>
        <span className="tabular-nums normal-case text-[var(--text-secondary)] text-caption">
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
                    className="hex-cell aspect-[1/1.12] min-w-0 flex items-center justify-center text-caption tabular-nums font-bold hover:brightness-125 focus-visible:brightness-125 cursor-default"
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

      <div className="flex items-center justify-between gap-2 text-caption font-semibold text-[var(--text-muted)]">
        <span>{isEn ? 'Backline' : 'Hàng sau'}</span>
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
