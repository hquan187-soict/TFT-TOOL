'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { HexPosition } from '@/types/tft';
import { getCostBorderColor } from '@/lib/utils';
import { ItemIcon } from './ItemIcon';

interface HexBoardProps {
  positions: HexPosition[];
  className?: string;
  interactive?: boolean;
}

const HEX_CLIP_PATH = 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)';

interface HexCellProps {
  row: number;
  col: number;
  unit?: HexPosition;
}

const HexCell: React.FC<HexCellProps> = ({ row, col, unit }) => {
  const [imgError, setImgError] = useState(false);

  const cost = unit?.cost ?? 1;
  const borderColor = unit ? getCostBorderColor(cost) : 'var(--border-strong)';

  const displayName = unit
    ? unit.champion_id
        .replace(/^DA_\d+_/, '')
        .replace(/^DA_/, '')
        .replace(/^TFT\d+_/, '')
        .replace(/\d+$/, '')
    : '';

  return (
    <div
      className="relative group select-none shrink-0"
      style={{ width: '46px', height: '52px' }}
      title={unit ? `${displayName} (Hàng ${row + 1}, Ô ${col + 1})` : `Ô trống (${row + 1}, ${col + 1})`}
    >
      {/* Outer Hexagon (Border) */}
      <div
        className={`w-full h-full flex items-center justify-center transition-transform duration-150 ${
          unit ? 'group-hover:scale-105 group-hover:z-20' : ''
        }`}
        style={{
          clipPath: HEX_CLIP_PATH,
          backgroundColor: borderColor,
          boxShadow: unit ? `0 0 10px ${borderColor}33` : 'none',
        }}
      >
        {/* Inner Hexagon (Content surface with 2px inset) */}
        <div
          className="relative w-[42px] h-[48px] overflow-hidden flex items-center justify-center"
          style={{
            clipPath: HEX_CLIP_PATH,
            backgroundColor: unit ? 'var(--bg-page)' : 'var(--bg-slot)',
          }}
        >
          {unit ? (
            <>
              {/* Champion Image */}
              {!imgError && unit.icon_url ? (
                <Image
                  src={unit.icon_url}
                  alt={displayName}
                  width={44}
                  height={44}
                  className="w-full h-full object-cover scale-110"
                  unoptimized
                  onError={() => setImgError(true)}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[var(--bg-slot)] text-[10px] font-black text-[var(--text-primary)]">
                  {displayName.slice(0, 3)}
                </div>
              )}

              {/* Items Overlay on Bottom */}
              {unit.items && unit.items.length > 0 && (
                <div className="absolute bottom-1 left-0 right-0 flex items-center justify-center gap-0.5 z-10">
                  {unit.items.slice(0, 3).map((itemUrl, idx) => (
                    <ItemIcon
                      key={idx}
                      item={itemUrl}
                      size={12}
                      showTooltip={false}
                      className="shadow-sm"
                    />
                  ))}
                </div>
              )}
            </>
          ) : (
            /* Empty hex subtle center dot */
            <div className="w-1 h-1 rounded-full bg-[var(--text-muted)]/35 group-hover:bg-[var(--text-muted)]/70 transition-colors" />
          )}
        </div>
      </div>

      {/* Tooltip on Hover */}
      {unit && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:flex flex-col items-center z-50 pointer-events-none whitespace-nowrap animate-in fade-in duration-100">
          <div className="bg-[var(--bg-elevated)] border border-[var(--border-strong)] rounded px-2 py-1 shadow-xl text-center">
            <span className="text-[11px] font-bold text-[var(--text-primary)] block">
              {displayName}
            </span>
            <span className="text-[9px] text-[var(--text-muted)] font-medium tabular-nums">
              Hàng {row + 1} • Cột {col + 1} ({cost} Vàng)
            </span>
          </div>
          <div className="w-1.5 h-1.5 bg-[var(--bg-elevated)] border-r border-b border-[var(--border-strong)] rotate-45 -mt-0.5" />
        </div>
      )}
    </div>
  );
};

export const HexBoard: React.FC<HexBoardProps> = ({ positions, className = '' }) => {
  // Build map of positions
  const posMap = new Map<string, HexPosition>();
  for (const p of positions || []) {
    posMap.set(`${p.row}-${p.col}`, p);
  }

  const rows = [0, 1, 2, 3] as const;
  const cols = [0, 1, 2, 3, 4, 5, 6] as const;

  return (
    <div className={`w-full overflow-x-auto select-none py-1 ${className}`}>
      <div className="min-w-[390px] mx-auto flex flex-col items-center bg-[var(--bg-elevated)]/60 rounded-lg border border-[var(--border-subtle)] p-3.5">
        {/* Top Tactical Label */}
        <div className="w-full flex items-center justify-between text-[10px] font-semibold tracking-wider text-[var(--text-secondary)] uppercase mb-2 px-1">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--tier-c)' }} />
            Tiền Tuyến (Hàng Đầu)
          </span>
          <span className="text-[var(--text-muted)] font-bold">28 Ô Trận Địa TFT</span>
          <span className="flex items-center gap-1.5 text-[var(--text-muted)]">
            Hậu Phương (Hàng Sau)
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)]" />
          </span>
        </div>

        {/* 4x7 Hexagonal Matrix with Staggered Row Offsets */}
        <div className="flex flex-col gap-[-6px] py-1">
          {rows.map((row) => {
            // In standard TFT, odd rows (row 1, 3) are offset by half hexagon width (23px)
            const isOddRow = row % 2 === 1;

            return (
              <div
                key={row}
                className="flex items-center gap-1 -my-1"
                style={{
                  paddingLeft: isOddRow ? '24px' : '0px',
                  paddingRight: isOddRow ? '0px' : '24px',
                }}
              >
                {cols.map((col) => {
                  const unit = posMap.get(`${row}-${col}`);
                  return (
                    <HexCell
                      key={`${row}-${col}`}
                      row={row}
                      col={col}
                      unit={unit}
                    />
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="w-full flex items-center justify-center gap-4 text-[10px] text-[var(--text-muted)] font-medium mt-2.5 pt-2 border-t border-[var(--border-subtle)] tabular-nums">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-[#64748b]" /> 1g
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-[#22c55e]" /> 2g
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-[#3b82f6]" /> 3g
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-[#a855f7]" /> 4g
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-[#eab308]" /> 5g
          </span>
        </div>
      </div>
    </div>
  );
};
