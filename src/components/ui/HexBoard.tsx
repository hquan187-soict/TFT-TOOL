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
  const borderColor = unit ? getCostBorderColor(cost) : 'rgba(255, 255, 255, 0.08)';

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
            backgroundColor: unit ? '#090B10' : '#0E121B',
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
                <div className="w-full h-full flex items-center justify-center bg-slate-800 text-[10px] font-black text-slate-200">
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
            <div className="w-1 h-1 rounded-full bg-white/[0.1] group-hover:bg-white/[0.25] transition-colors" />
          )}
        </div>
      </div>

      {/* Tooltip on Hover */}
      {unit && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:flex flex-col items-center z-50 pointer-events-none whitespace-nowrap animate-in fade-in duration-100">
          <div className="bg-[#090B10] border border-white/[0.15] rounded px-2 py-1 shadow-2xl text-center">
            <span className="text-[11px] font-bold text-white block">
              {displayName}
            </span>
            <span className="text-[9px] text-slate-400 font-medium">
              Hàng {row + 1} • Cột {col + 1} ({cost} Vàng)
            </span>
          </div>
          <div className="w-1.5 h-1.5 bg-[#090B10] border-r border-b border-white/[0.15] rotate-45 -mt-0.5" />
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
      <div className="min-w-[390px] mx-auto flex flex-col items-center bg-[#090C14] rounded-lg border border-white/[0.07] p-3.5">
        {/* Top Tactical Label */}
        <div className="w-full flex items-center justify-between text-[10px] font-semibold tracking-wider text-slate-400 uppercase mb-2 px-1">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Tiền Tuyến (Hàng Đầu)
          </span>
          <span className="text-slate-600 font-bold">28 Ô Trận Địa TFT</span>
          <span className="flex items-center gap-1.5 text-slate-500">
            Hậu Phương (Hàng Sau)
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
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
        <div className="w-full flex items-center justify-center gap-4 text-[10px] text-slate-500 font-medium mt-2.5 pt-2 border-t border-white/[0.05]">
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
