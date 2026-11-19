'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Image from 'next/image';
import { getCostBorderColor } from '@/lib/utils';
import { ChampionCost, StaticEntity } from '@/types/tft';
import { isTwoSlotUnit } from '@/lib/adapters/set-mechanic';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { X } from 'lucide-react';
import { ExtendedBuilderUnit } from './builder-utils';

interface InteractiveHexBoardProps {
  units: ExtendedBuilderUnit[];
  selectedHex: { row: number; col: number } | null;
  allItems?: StaticEntity[];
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
  allItems = [],
  onSelectHex,
  onRemoveUnit,
  onCycleStarLevel,
  onRemoveItem,
  onMoveUnit,
  onDropChampion,
  onDropItem,
}) => {
  const [draggedCoord, setDraggedCoord] = useState<{ row: number; col: number } | null>(
    null
  );

  const unitMap = useMemo(() => {
    const map = new Map<string, ExtendedBuilderUnit>();
    for (const u of units) {
      map.set(`${u.row}-${u.col}`, u);
    }
    return map;
  }, [units]);

  const itemEntityMap = useMemo(() => {
    const map = new Map<string, StaticEntity>();
    for (const it of allItems) {
      if (!it || it.entity_type !== 'item' || !it.id) continue;
      map.set(it.id.toLowerCase(), it);
      if (it.name) map.set(it.name.toLowerCase(), it);
    }
    return map;
  }, [allItems]);

  const handleDragStart = (e: React.DragEvent, row: number, col: number) => {
    setDraggedCoord({ row, col });
    e.dataTransfer.setData(
      'text/plain',
      JSON.stringify({ type: 'board-unit', row, col })
    );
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
      const data = JSON.parse(dataStr) as {
        type?: string;
        row?: number;
        col?: number;
        championId?: string;
        itemId?: string;
      };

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
      <div className="w-full max-w-[620px] flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)] mb-2 px-3">
        <span className="flex items-center gap-1.5">
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: 'var(--tier-s)' }}
          />
          <span>HÀNG ĐẦU (Tiền Tuyến)</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)]" />
          <span>HÀNG SAU (Hậu Phương)</span>
        </span>
      </div>

      {/* Hex Board Canvas */}
      <div className="relative p-4 sm:p-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg shadow-sm overflow-x-auto max-w-full">
        <div className="flex flex-col gap-1.5 sm:gap-2 items-center min-w-[560px]">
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
                const isDraggingSource =
                  draggedCoord?.row === row && draggedCoord?.col === col;

                return (
                  <HexCell
                    key={`${row}-${col}`}
                    row={row}
                    col={col}
                    unit={unit}
                    isSelected={isSelected}
                    isDraggingSource={isDraggingSource}
                    itemEntityMap={itemEntityMap}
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

      {/* Subtle Interaction Hint */}
      <p className="mt-2 text-[11px] text-[var(--text-muted)] text-center">
        Nhấp sao để đổi <span className="font-mono">1★ → 2★ → 3★ → 4★</span> · Chuột phải vào tướng hoặc trang bị để gỡ nhanh.
      </p>
    </div>
  );
};

// ── Single Hex Cell Component ───────────────────────────────────────────────

interface HexCellProps {
  row: number;
  col: number;
  unit?: ExtendedBuilderUnit;
  isSelected: boolean;
  isDraggingSource: boolean;
  itemEntityMap: Map<string, StaticEntity>;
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
  isDraggingSource,
  itemEntityMap,
  onClick,
  onRemoveUnit,
  onCycleStar,
  onRemoveItem,
  onDragStart,
  onDragOver,
  onDrop,
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [unit?.champion_id, unit?.icon_url]);

  const cost = (unit?.cost || 1) as ChampionCost;
  const isCost7 = Boolean(unit && cost === 7);
  const borderColor = unit
    ? isCost7
      ? 'var(--cost-7)'
      : getCostBorderColor(cost)
    : 'var(--border-strong)';

  const twoSlots = unit ? isTwoSlotUnit(unit) : false;
  const isLocked = Boolean(unit?.isLocked);

  const starLevel = unit?.star_level ?? 2;
  const starString =
    starLevel === 4
      ? '★★★★'
      : starLevel === 3
      ? '★★★'
      : starLevel === 2
      ? '★★'
      : '★';

  const starColorClass =
    starLevel === 4
      ? 'text-[var(--accent-primary)] border border-[var(--accent-primary)]/50'
      : starLevel === 3
      ? 'text-amber-300'
      : starLevel === 2
      ? 'text-neutral-100'
      : 'text-neutral-300';

  return (
    <div
      onClick={onClick}
      onContextMenu={(e) => {
        if (!unit) return;
        e.preventDefault();
        onRemoveUnit();
      }}
      onDragOver={onDragOver}
      onDrop={onDrop}
      draggable={Boolean(unit)}
      onDragStart={onDragStart}
      className={`relative group shrink-0 cursor-pointer transition-transform duration-150 ${
        isSelected ? 'scale-105 z-30' : 'hover:scale-105 hover:z-20'
      } ${isDraggingSource ? 'opacity-60' : ''}`}
      style={{ width: '56px', height: '64px' }}
      title={
        unit
          ? `${unit.name} (${unit.cost}g, ${starLevel}★) — Chuột phải để xóa`
          : `Ô trống (${row + 1}, ${col + 1}) — Nhấp hoặc kéo tướng vào ô`
      }
    >
      {/* Outer Hexagon (Border) */}
      <div
        className={`w-full h-full flex items-center justify-center transition-all duration-150 ${
          isCost7 ? 'champion-cost-7' : ''
        }`}
        style={{
          clipPath: HEX_CLIP_PATH,
          backgroundColor: isSelected ? 'var(--accent-primary)' : borderColor,
          boxShadow: isSelected
            ? '0 0 12px var(--accent-subtle)'
            : isCost7
            ? '0 0 10px var(--cost-7-glow)'
            : unit
            ? `0 0 8px ${borderColor}33`
            : 'none',
        }}
      >
        {/* Inner Hexagon (Surface) */}
        <div
          className="relative w-[50px] h-[58px] overflow-hidden flex items-center justify-center"
          style={{
            clipPath: HEX_CLIP_PATH,
            backgroundColor: unit ? 'var(--bg-page)' : 'var(--bg-slot)',
          }}
        >
          {unit ? (
            <EntityTrigger
              type="unit"
              id={unit.champion_id}
              focusable={false}
              className="w-full h-full flex items-center justify-center"
            >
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
                <div className="w-full h-full flex items-center justify-center bg-[var(--bg-slot)] text-xs font-black text-[var(--text-primary)]">
                  {unit.name.slice(0, 3)}
                </div>
              )}
            </EntityTrigger>
          ) : (
            <div className="flex flex-col items-center justify-center text-[var(--text-muted)] text-[9px] font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-muted)]/35 group-hover:bg-[var(--accent-primary)] transition-colors" />
            </div>
          )}
        </div>
      </div>

      {/* Overlays Outside Hex Clip-Path (Unclipped Badges & Controls) */}
      {unit && (
        <>
          {/* Star Badge on Top */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCycleStar();
            }}
            className={`absolute -top-1 left-1/2 -translate-x-1/2 px-1 py-0.5 rounded text-[9px] font-black leading-none ${starColorClass} cursor-pointer hover:scale-110 z-20 shadow-sm`}
            style={{
              backgroundColor:
                starLevel === 4 ? 'var(--bg-elevated)' : 'rgba(19, 21, 25, 0.86)',
            }}
            title="Nhấp để đổi số sao (1★ -> 2★ -> 3★ -> 4★)"
          >
            {starString}
          </button>

          {/* Corner Lock Micro-Badge */}
          {isLocked && (
            <span
              className="absolute top-1 -left-0.5 z-20 w-3.5 h-3.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-center text-[8px] leading-none shadow-sm pointer-events-none"
              aria-label="Tướng Mở Khóa"
            >
              🔒
            </span>
          )}

          {/* Baron Nashor 2-Slot Pill */}
          {twoSlots && (
            <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 z-20 px-1 py-[1px] rounded bg-[var(--bg-elevated)] border border-[var(--cost-7)] text-[8px] font-black leading-none text-[var(--cost-7)] shadow-sm tabular-nums whitespace-nowrap pointer-events-none">
              2 Ô
            </span>
          )}

          {/* Items Overlay on Bottom */}
          {unit.items && unit.items.length > 0 && (
            <div className="absolute bottom-1 left-0 right-0 flex items-center justify-center gap-0.5 z-20">
              {unit.items.slice(0, 3).map((itemUrlOrId, idx) => {
                const dbItem = itemEntityMap.get(itemUrlOrId.toLowerCase());
                return (
                  <div
                    key={`${itemUrlOrId}-${idx}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveItem(idx);
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onRemoveItem(idx);
                    }}
                    className="cursor-pointer hover:opacity-80 transition-opacity"
                    title="Nhấp hoặc chuột phải để gỡ trang bị"
                  >
                    <EntityTrigger
                      type="item"
                      id={itemUrlOrId}
                      focusable={false}
                    >
                      <ItemIcon
                        item={dbItem?.icon_url || itemUrlOrId}
                        name={dbItem?.name}
                        size={14}
                        showTooltip={false}
                        className="shadow-sm"
                      />
                    </EntityTrigger>
                  </div>
                );
              })}
            </div>
          )}

          {/* Quick Remove Button on Hover (Top-Right) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRemoveUnit();
            }}
            className="absolute top-0.5 right-0 hidden group-hover:flex items-center justify-center w-4 h-4 rounded-full bg-rose-600/90 text-white z-30 shadow hover:bg-rose-500"
            title="Xóa tướng khỏi bàn cờ"
          >
            <X className="w-2.5 h-2.5" />
          </button>
        </>
      )}
    </div>
  );
};
