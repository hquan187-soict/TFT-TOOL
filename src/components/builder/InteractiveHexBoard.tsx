'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { BuilderHexUnit } from '@/lib/builder-codec';
import { getCostBorderColor } from '@/lib/utils';
import { ChampionCost } from '@/types/tft';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { Trash2, Star, X } from 'lucide-react';

interface InteractiveHexBoardProps {
  units: BuilderHexUnit[];
  selectedHex: { row: number; col: number } | null;
  onSelectHex: (row: number, col: number) => void;
  onRemoveUnit: (row: number, col: number) => void;
  onCycleStarLevel: (row: number, col: number) => void;
  onRemoveItem: (row: number, col: number, itemIndex: number) => void;
  onMoveUnit: (fromRow: number, fromCol: number, toRow: number, toCol: number) => void;
  onDropChampion: (row: number, col: number, championId: string) => void;
  onDropItem: (row: number, col: number, itemId: string) => void;
}

const HEX_CLIP_PATH = 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)';
const ROWS = [0, 1, 2, 3];
const COLS = [0, 1, 2, 3, 4, 5, 6];

export const InteractiveHexBoard: React.FC<InteractiveHexBoardProps> = ({
  units,
  selectedHex,
  onSelectHex,
  onRemoveUnit,
  onCycleStarLevel,
  onRemoveItem,
  onMoveUnit,
  onDropChampion,
  onDropItem,
}) => {
  const [draggedCoord, setDraggedCoord] = useState<{ row: number; col: number } | null>(null);

  // Position lookup map
  const unitMap = new Map<string, BuilderHexUnit>();
  for (const u of units) {
    unitMap.set(`${u.row}-${u.col}`, u);
  }

  const handleDragStart = (e: React.DragEvent, row: number, col: number) => {
    setDraggedCoord({ row, col });
    e.dataTransfer.setData('text/plain', JSON.stringify({ type: 'board-unit', row, col }));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, toRow: number, toCol: number) => {
    e.preventDefault();
    try {
      const dataStr = e.dataTransfer.getData('text/plain');
      if (!dataStr) return;
      const data = JSON.parse(dataStr);

      if (data.type === 'board-unit' && data.row !== undefined && data.col !== undefined) {
        onMoveUnit(data.row, data.col, toRow, toCol);
      } else if (data.type === 'roster-champion' && data.championId) {
        onDropChampion(toRow, toCol, data.championId);
      } else if (data.type === 'item' && data.itemId) {
        onDropItem(toRow, toCol, data.itemId);
      }
    } catch (err) {
      console.warn('Drop error:', err);
    } finally {
      setDraggedCoord(null);
    }
  };

  return (
    <div className="w-full select-none flex flex-col items-center">
      {/* Tactical Row Hint Labels */}
      <div className="w-full max-w-[620px] flex items-center justify-between text-[11px] font-mono text-slate-500 mb-2 px-3">
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500/80" />
          <span>HÀNG ĐẦU (Tiền Tuyến)</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-sky-500/80" />
          <span>HÀNG SAU (Hậu Phương)</span>
        </span>
      </div>

      {/* Hex Board Canvas */}
      <div className="relative p-4 sm:p-6 bg-[#0B0E16] border border-white/[0.08] rounded-xl shadow-2xl overflow-x-auto max-w-full">
        <div className="flex flex-col gap-1 sm:gap-1.5 items-center min-w-[560px]">
          {ROWS.map((row) => (
            <div
              key={row}
              className={`flex items-center gap-1 sm:gap-2 ${
                row % 2 === 1 ? 'translate-x-[27px] sm:translate-x-[36px]' : ''
              }`}
            >
              {COLS.map((col) => {
                const unit = unitMap.get(`${row}-${col}`);
                const isSelected =
                  selectedHex?.row === row && selectedHex?.col === col;

                return (
                  <HexCell
                    key={`${row}-${col}`}
                    row={row}
                    col={col}
                    unit={unit}
                    isSelected={isSelected}
                    onClick={() => onSelectHex(row, col)}
                    onRemoveUnit={() => onRemoveUnit(row, col)}
                    onCycleStar={() => onCycleStarLevel(row, col)}
                    onRemoveItem={(itemIdx) => onRemoveItem(row, col, itemIdx)}
                    onDragStart={(e) => handleDragStart(e, row, col)}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, row, col)}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ── Single Hex Cell Component ───────────────────────────────────────────────

interface HexCellProps {
  row: number;
  col: number;
  unit?: BuilderHexUnit;
  isSelected: boolean;
  onClick: () => void;
  onRemoveUnit: () => void;
  onCycleStar: () => void;
  onRemoveItem: (itemIdx: number) => void;
  onDragStart: (e: React.DragEvent) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
}

const HexCell: React.FC<HexCellProps> = ({
  row,
  col,
  unit,
  isSelected,
  onClick,
  onRemoveUnit,
  onCycleStar,
  onRemoveItem,
  onDragStart,
  onDragOver,
  onDrop,
}) => {
  const [imgError, setImgError] = useState(false);

  const cost = (unit?.cost || 1) as ChampionCost;
  const borderColor = unit ? getCostBorderColor(cost) : 'rgba(255, 255, 255, 0.08)';

  const starString =
    unit?.star_level === 3 ? '★★★' : unit?.star_level === 2 ? '★★' : '★';
  const starColor =
    unit?.star_level === 3
      ? 'text-amber-300'
      : unit?.star_level === 2
      ? 'text-slate-200'
      : 'text-slate-400';

  return (
    <div
      onClick={onClick}
      onDragOver={onDragOver}
      onDrop={onDrop}
      draggable={Boolean(unit)}
      onDragStart={onDragStart}
      className={`relative group shrink-0 cursor-pointer transition-transform duration-150 ${
        isSelected ? 'scale-105 z-30' : 'hover:scale-105 hover:z-20'
      }`}
      style={{ width: '56px', height: '64px' }}
      title={
        unit
          ? `${unit.name} (${unit.cost} vàng, ${unit.star_level} sao) — Nhấp để chọn / thêm trang bị`
          : `Ô trống (${row + 1}, ${col + 1}) — Nhấp để đặt tướng`
      }
    >
      {/* Outer Hexagon (Border) */}
      <div
        className="w-full h-full flex items-center justify-center transition-all duration-150"
        style={{
          clipPath: HEX_CLIP_PATH,
          backgroundColor: isSelected ? '#38bdf8' : borderColor,
          boxShadow: isSelected
            ? '0 0 16px rgba(56, 189, 248, 0.6)'
            : unit
            ? `0 0 10px ${borderColor}33`
            : 'none',
        }}
      >
        {/* Inner Hexagon (Surface) */}
        <div
          className="relative w-[50px] h-[58px] overflow-hidden flex items-center justify-center"
          style={{
            clipPath: HEX_CLIP_PATH,
            backgroundColor: unit ? '#090B10' : '#10141F',
          }}
        >
          {unit ? (
            <>
              {/* Champion Image */}
              {!imgError && unit.icon_url ? (
                <Image
                  src={unit.icon_url}
                  alt={unit.name}
                  width={54}
                  height={54}
                  className="w-full h-full object-cover scale-110"
                  unoptimized
                  onError={() => setImgError(true)}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-slate-800 text-xs font-black text-slate-200">
                  {unit.name.slice(0, 3)}
                </div>
              )}

              {/* Star Badge on Top */}
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  onCycleStar();
                }}
                className={`absolute top-1 left-1/2 -translate-x-1/2 px-1 py-0.2 rounded bg-black/75 text-[9px] font-black leading-none ${starColor} cursor-pointer hover:scale-110 z-20`}
                title="Nhấp để đổi số sao (1★ -> 2★ -> 3★)"
              >
                {starString}
              </div>

              {/* Items Overlay on Bottom */}
              {unit.items && unit.items.length > 0 && (
                <div className="absolute bottom-1 left-0 right-0 flex items-center justify-center gap-0.5 z-20">
                  {unit.items.slice(0, 3).map((itemUrlOrId, idx) => (
                    <div
                      key={idx}
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveItem(idx);
                      }}
                      className="cursor-pointer hover:opacity-75 transition-opacity"
                      title="Nhấp để gỡ trang bị"
                    >
                      <ItemIcon
                        item={itemUrlOrId}
                        size={13}
                        showTooltip={false}
                        className="shadow-sm"
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* Quick Remove Button on Hover (Top-Right) */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveUnit();
                }}
                className="absolute top-1 right-1 hidden group-hover:flex items-center justify-center w-4 h-4 rounded-full bg-rose-600/90 text-white z-30 shadow hover:bg-rose-500"
                title="Xóa tướng khỏi bàn cờ"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            </>
          ) : (
            /* Empty hex subtle center indicator */
            <div className="flex flex-col items-center justify-center text-slate-600 text-[9px] font-mono group-hover:text-slate-400">
              <span className="w-1.5 h-1.5 rounded-full bg-white/[0.08] group-hover:bg-sky-400 transition-colors" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
