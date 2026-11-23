'use client';

import React, { useEffect, useId, useMemo, useState } from 'react';
import Image from 'next/image';
import { getCostBorderColor, cn } from '@/lib/utils';
import { BoardObjectType, BuilderSpecialState, ChampionCost, StaticEntity } from '@/types/tft';
import { isTwoSlotUnit } from '@/lib/adapters/set-mechanic';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { usePreferences } from '@/context/PreferencesContext';
import { Lock, ScrollText, X } from 'lucide-react';
import { ExtendedBuilderUnit } from './builder-utils';
import { getAdjacentHexes } from '@/lib/builder/hex-adjacency';
import { SET19_SPECIALS } from '@/lib/data/set19-specials';
import { BOARD_OBJECT_OPTIONS, SpecialPlacementTool } from './SpecialBoardToolbar';
import { BoardObjectTile } from './BoardObjectTile';
import { isRakanUnit } from '@/lib/builder/board-objects';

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
  boardObjects?: BuilderSpecialState['boardObjects'];
  spotlightHex?: BuilderSpecialState['spotlightHex'];
  hereIAmEnabled?: boolean;
  placementTool?: SpecialPlacementTool;
  onPlaceSpecial?: (row: number, col: number) => void;
  onDropObject?: (row: number, col: number, type: BoardObjectType, from?: { row: number; col: number }) => void;
  onRemoveObject?: (row: number, col: number) => void;
}

const FRONTLINE_ROWS = [0, 1] as const;
const BACKLINE_ROWS = [2, 3] as const;
const BOARD_COLS = [0, 1, 2, 3, 4, 5, 6] as const;

// Pointy-top regular hexagon vertices inside 56×64 SVG coordinate box (matches CompHexBoard)
const OUTER_HEX_POINTS = '28,1.8 53.5,16.4 53.5,47.6 28,62.2 2.5,47.6 2.5,16.4';
const INNER_BEVEL_POINTS = '28,5.4 50.2,18.2 50.2,45.8 28,58.6 5.8,45.8 5.8,18.2';
const PORTRAIT_CLIP_PATH =
  'polygon(50% 4.5%, 94% 27.2%, 94% 72.8%, 50% 95.5%, 6% 72.8%, 6% 27.2%)';

interface CostStrokePalette {
  top: string;
  mid: string;
  bottom: string;
  base: string;
}

function getCostStrokePalette(cost: number): CostStrokePalette {
  switch (cost) {
    case 2:
      return { top: '#4ade80', mid: '#22c55e', bottom: '#15803d', base: '#22c55e' };
    case 3:
      return { top: '#60a5fa', mid: '#3b82f6', bottom: '#1d4ed8', base: '#3b82f6' };
    case 4:
      return { top: '#c084fc', mid: '#a855f7', bottom: '#7e22ce', base: '#a855f7' };
    case 5:
      return { top: '#fde047', mid: '#eab308', bottom: '#a16207', base: '#eab308' };
    case 7:
      return { top: '#2dd4bf', mid: '#f5c518', bottom: '#c084fc', base: '#2dd4bf' };
    case 1:
    default:
      return { top: '#94a3b8', mid: '#64748b', bottom: '#475569', base: '#64748b' };
  }
}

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
  boardObjects = [],
  spotlightHex,
  hereIAmEnabled = false,
  placementTool = null,
  onPlaceSpecial,
  onDropObject,
  onRemoveObject,
}) => {
  const { language } = usePreferences();
  const isEn = language === 'en';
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

  const objectMap = useMemo(() => new Map(boardObjects.map((object) => [`${object.row}-${object.col}`, object])), [boardObjects]);
  const rakan = units.find(isRakanUnit);
  const auraHexes = useMemo(() => new Set(boardObjects.filter((object) => object.type === 'beach_instrument').flatMap((object) => getAdjacentHexes(object.row, object.col).map((hex) => `${hex.row}-${hex.col}`))), [boardObjects]);

  const itemEntityMap = useMemo(() => {
    const map = new Map<string, StaticEntity>();
    for (const it of allItems) {
      if (!it || it.entity_type !== 'item' || !it.id) continue;
      map.set(it.id.toLowerCase(), it);
      if (it.name) map.set(it.name.toLowerCase(), it);
    }
    return map;
  }, [allItems]);

  const handleDragStart = (e: React.DragEvent, row: number, col: number, objectType?: BoardObjectType) => {
    setDraggedCoord({ row, col });
    e.dataTransfer.setData(
      'text/plain',
      JSON.stringify(objectType ? { type: 'board-object', objectType, row, col } : { type: 'board-unit', row, col })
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
        objectType?: BoardObjectType;
      };

      if (data.type === 'board-unit' && data.row !== undefined && data.col !== undefined) {
        onMoveUnit(data.row, data.col, toRow, toCol);
      } else if (data.type === 'roster-champion' && data.championId) {
        onDropChampion(toRow, toCol, data.championId);
      } else if (data.type === 'item' && data.itemId) {
        onDropItem(toRow, toCol, data.itemId);
      } else if (data.type === 'board-object' && data.objectType && data.row !== undefined && data.col !== undefined) {
        onDropObject?.(toRow, toCol, data.objectType, { row: data.row, col: data.col });
      } else if (data.type === 'toolbar-object' && data.objectType) {
        onDropObject?.(toRow, toCol, data.objectType);
      }
    } catch (err) {
      console.warn('Drop error:', err);
    } finally {
      setDraggedCoord(null);
    }
  };

  const renderRow = (row: number, zone: 'frontline' | 'backline') => {
    const isOddRow = row % 2 === 1;
    return (
      <div
        key={row}
        className={cn(
          'flex items-center gap-[5px]',
          row === 1 || row === 3 ? '-mt-[6px]' : ''
        )}
        style={{
          paddingLeft: isOddRow ? '29px' : '0px',
          paddingRight: isOddRow ? '0px' : '29px',
        }}
      >
        {BOARD_COLS.map((col) => {
          const unit = unitMap.get(`${row}-${col}`);
          const isSelected = selectedHex?.row === row && selectedHex?.col === col;
          const isDraggingSource =
            draggedCoord?.row === row && draggedCoord?.col === col;
          const object = objectMap.get(`${row}-${col}`);

          return (
            <HexCell
              key={`${row}-${col}`}
              row={row}
              col={col}
              zone={zone}
              unit={unit}
              isSelected={isSelected}
              isDraggingSource={isDraggingSource}
              itemEntityMap={itemEntityMap}
              isEn={isEn}
              objectType={object?.type}
              cloneUnit={object?.type === 'rakan_clone' ? rakan : null}
              isAura={auraHexes.has(`${row}-${col}`)}
              isSpotlight={spotlightHex?.row === row && spotlightHex?.col === col}
              isHereIAm={hereIAmEnabled && row === 3 && col === 6}
              onRemoveObject={() => onRemoveObject?.(row, col)}
              onClick={() => placementTool && onPlaceSpecial ? onPlaceSpecial(row, col) : onSelectHex(row, col)}
              onRemoveUnit={() => onRemoveUnit(row, col)}
              onCycleStar={() => onCycleStarLevel(row, col)}
              onRemoveItem={(itemIdx) => onRemoveItem(row, col, itemIdx)}
              onDragStart={(e) => handleDragStart(e, row, col, object?.type)}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, row, col)}
            />
          );
        })}
      </div>
    );
  };

  return (
    <div className="w-full select-none flex flex-col items-center">
      {/* Hex Board Canvas (1-Layer Matte Surface + Cream Stone Safe --bg-slot) */}
      <div className="w-full surface-card-flat p-3 sm:p-4 overflow-x-auto">
        <div className="min-w-[500px] mx-auto bg-[var(--bg-elevated)]/65 rounded-[10px] border border-[var(--border-subtle)] px-3 py-3.5">
          {/* Vertical Zone Margin Rail + 4×7 Honeycomb Grid */}
          <div className="flex items-stretch justify-center gap-3">
            {/* Left Vertical Zone Margin (Frontline R1–2 · Backline R3–4) */}
            <div className="w-[62px] sm:w-[68px] shrink-0 flex flex-col justify-between py-1">
              <div className="flex-1 flex items-center justify-end gap-1.5 pr-0.5">
                <div className="flex flex-col items-end text-right leading-tight">
                  <span
                    className="text-[9px] font-extrabold uppercase tracking-wider leading-[1.15]"
                    style={{ color: 'var(--tier-c)' }}
                  >
                    {isEn ? 'Frontline' : 'Tiền Tuyến'}
                  </span>
                  <span className="text-[8px] font-mono tabular-nums text-[var(--text-muted)] mt-0.5">
                    {isEn ? 'R1–2' : 'H1–2'}
                  </span>
                </div>
                <div
                  className="w-[3px] self-stretch my-0.5 rounded-full"
                  style={{ backgroundColor: 'var(--tier-c)', opacity: 0.85 }}
                  aria-hidden="true"
                />
              </div>

              <div className="h-[10px] flex items-center justify-end pr-0.5">
                <div className="w-4 border-t border-dashed border-[var(--border-strong)]" />
              </div>

              <div className="flex-1 flex items-center justify-end gap-1.5 pr-0.5">
                <div className="flex flex-col items-end text-right leading-tight">
                  <span className="text-[9px] font-extrabold uppercase tracking-wider leading-[1.15] text-[var(--accent-primary)]">
                    {isEn ? 'Backline' : 'Hậu Phương'}
                  </span>
                  <span className="text-[8px] font-mono tabular-nums text-[var(--text-muted)] mt-0.5">
                    {isEn ? 'R3–4' : 'H3–4'}
                  </span>
                </div>
                <div
                  className="w-[3px] self-stretch my-0.5 rounded-full"
                  style={{ backgroundColor: 'var(--accent-primary)', opacity: 0.85 }}
                  aria-hidden="true"
                />
              </div>
            </div>

            {/* 4×7 Staggered Honeycomb Matrix */}
            <div className="flex flex-col py-1">
              <div className="flex flex-col">
                {FRONTLINE_ROWS.map((row) => renderRow(row, 'frontline'))}
              </div>

              <div
                className="my-[4px] mx-2 border-t border-dashed border-[var(--border-subtle)]"
                aria-hidden="true"
              />

              <div className="flex flex-col">
                {BACKLINE_ROWS.map((row) => renderRow(row, 'backline'))}
              </div>
            </div>
          </div>

          {/* Cost Border Legend */}
          <div className="w-full flex items-center justify-center flex-wrap gap-3 sm:gap-4 text-[10px] text-[var(--text-muted)] font-medium mt-3 pt-2 border-t border-[var(--divider-hairline)] tabular-nums">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-[2px] bg-[#64748b]" /> 1g
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-[2px] bg-[#22c55e]" /> 2g
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-[2px] bg-[#3b82f6]" /> 3g
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-[2px] bg-[#a855f7]" /> 4g
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-[2px] bg-[#eab308]" /> 5g
            </span>
            <span
              className="flex items-center gap-1 font-semibold"
              style={{ color: 'var(--cost-7)' }}
            >
              <span
                className="w-2.5 h-2.5 rounded-[3px] border cost-7-prismatic"
                style={{ backgroundColor: 'var(--cost-7-bg)' }}
              />
              7g
            </span>
          </div>
        </div>
      </div>

      {/* Subtle Interaction Hint */}
      <p className="mt-2 text-[11px] text-[var(--text-muted)] text-center">
        {isEn ? (
          <>
            Click star badge to cycle <span className="font-mono">1★ → 2★ → 3★ → 4★</span> · Right-click unit or item to remove.
          </>
        ) : (
          <>
            Nhấp sao để đổi <span className="font-mono">1★ → 2★ → 3★ → 4★</span> · Chuột phải vào tướng hoặc trang bị để gỡ nhanh.
          </>
        )}
      </p>
    </div>
  );
};

// ── Single SVG Hex Cell Component ───────────────────────────────────────────

interface HexCellProps {
  row: number;
  col: number;
  zone: 'frontline' | 'backline';
  unit?: ExtendedBuilderUnit;
  isSelected: boolean;
  isDraggingSource: boolean;
  itemEntityMap: Map<string, StaticEntity>;
  isEn: boolean;
  objectType?: BoardObjectType;
  cloneUnit?: ExtendedBuilderUnit | null;
  isAura?: boolean;
  isSpotlight?: boolean;
  isHereIAm?: boolean;
  onRemoveObject?: () => void;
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
  zone,
  unit,
  isSelected,
  isDraggingSource,
  itemEntityMap,
  isEn,
  objectType,
  cloneUnit,
  isAura = false,
  isSpotlight = false,
  isHereIAm = false,
  onRemoveObject,
  onClick,
  onRemoveUnit,
  onCycleStar,
  onRemoveItem,
  onDragStart,
  onDragOver,
  onDrop,
}) => {
  const uid = useId().replace(/:/g, '');
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [unit?.champion_id, unit?.icon_url]);

  const cost = (unit?.cost || 1) as ChampionCost;
  const isCost7 = Boolean(unit && cost === 7);
  const strokePalette = getCostStrokePalette(cost);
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

  const frameGradId = `builder-hex-stroke-${uid}`;
  const emptyShadeId = `builder-hex-empty-${uid}`;
  const zoneAccent = zone === 'frontline' ? 'var(--tier-c)' : 'var(--accent-primary)';
  const objectOption = BOARD_OBJECT_OPTIONS.find((option) => option.type === objectType);
  const objectSpecial = objectOption && SET19_SPECIALS.find((special) => special.id === objectOption.catalogId);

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
      draggable={Boolean(unit || objectType)}
      onDragStart={onDragStart}
      className={cn(
        'relative group shrink-0 cursor-pointer transition-transform duration-150 w-[54px] h-[62px]',
        isSelected ? 'scale-105 z-30' : 'hover:scale-105 hover:z-20',
        isDraggingSource && 'opacity-60'
      )}
      style={{
        filter: isCost7
          ? 'drop-shadow(0 0 6px var(--cost-7-glow))'
          : isSelected
          ? 'drop-shadow(0 0 7px var(--accent-border))'
          : undefined,
      }}
      title={
        unit ? undefined : objectType
          ? isEn ? 'Occupied board object — drag to move' : 'Vật thể chiếm ô — kéo để đổi vị trí'
          : isEn
          ? `Empty hex (${row + 1}, ${col + 1}) — Click or drag unit`
          : `Ô trống (${row + 1}, ${col + 1}) — Nhấp hoặc kéo tướng vào ô`
      }
    >
      {!unit && !objectType ? (
        /* Empty Recessed SVG Hex Slot (Cream Stone Light Mode Safe via --bg-slot) */
        <svg
          viewBox="0 0 56 64"
          className="w-full h-full block"
          overflow="visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={emptyShadeId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="var(--bg-elevated)" stopOpacity="0.48" />
              <stop offset="100%" stopColor="var(--bg-slot)" stopOpacity="1" />
            </linearGradient>
          </defs>
          <polygon
            points={OUTER_HEX_POINTS}
            fill="var(--bg-slot)"
            stroke={isSelected ? 'var(--accent-primary)' : 'var(--border-subtle)'}
            strokeWidth={isSelected ? '2.2' : '1.4'}
            strokeLinejoin="round"
          />
          <polygon
            points={INNER_BEVEL_POINTS}
            fill={`url(#${emptyShadeId})`}
            stroke="var(--border-subtle)"
            strokeOpacity="0.55"
            strokeWidth="0.75"
            strokeLinejoin="round"
          />
          <circle
            cx="28"
            cy="32"
            r="1.5"
            fill={isSelected ? 'var(--accent-primary)' : zoneAccent}
            fillOpacity={isSelected ? '0.8' : '0.25'}
          />
        </svg>
      ) : unit ? (
        /* Occupied Champion Hex Tile */
        <>
            <div className="relative w-full h-full">
              <div
                className="absolute inset-0 overflow-hidden flex items-center justify-center bg-[var(--bg-slot)]"
                style={{ clipPath: PORTRAIT_CLIP_PATH }}
              >
                {!imgError && unit.icon_url ? (
                  <Image
                    src={unit.icon_url}
                    alt={unit.name}
                    width={54}
                    height={62}
                    className="w-full h-full object-cover scale-110"
                    unoptimized
                    onError={() => setImgError(true)}
                  />
                ) : (
                  <div
                    className="w-full h-full flex items-center justify-center bg-[var(--bg-slot)] text-[10px] font-black"
                    style={{ color: strokePalette.base }}
                  >
                    {unit.name.slice(0, 3)}
                  </div>
                )}
                <div
                  className="absolute inset-x-0 bottom-0 h-5 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(to top, rgba(16, 18, 24, 0.72), transparent)',
                  }}
                />
              </div>

              {/* SVG Metallic Cost-Colored Hex Frame */}
              <svg
                viewBox="0 0 56 64"
                className="absolute inset-0 w-full h-full pointer-events-none"
                overflow="visible"
                aria-hidden="true"
              >
                <defs>
                  {isCost7 ? (
                    <linearGradient
                      id={frameGradId}
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="100%"
                    >
                      <stop offset="0%" stopColor="#2dd4bf" />
                      <stop offset="30%" stopColor="#38bdf8" />
                      <stop offset="55%" stopColor="#f5c518" />
                      <stop offset="80%" stopColor="#c084fc" />
                      <stop offset="100%" stopColor="#2dd4bf" />
                    </linearGradient>
                  ) : (
                    <linearGradient
                      id={frameGradId}
                      x1="15%"
                      y1="0%"
                      x2="85%"
                      y2="100%"
                    >
                      <stop offset="0%" stopColor={strokePalette.top} />
                      <stop offset="50%" stopColor={strokePalette.mid} />
                      <stop offset="100%" stopColor={strokePalette.bottom} />
                    </linearGradient>
                  )}
                </defs>

                <polygon
                  points={OUTER_HEX_POINTS}
                  fill="none"
                  stroke={isSelected ? 'var(--accent-primary)' : 'rgba(16, 18, 24, 0.55)'}
                  strokeWidth={isSelected ? '4.8' : '4.0'}
                  strokeLinejoin="round"
                />
                <polygon
                  points={OUTER_HEX_POINTS}
                  fill="none"
                  stroke={isSelected ? 'var(--accent-primary)' : `url(#${frameGradId})`}
                  strokeWidth={isCost7 ? '3.1' : '2.7'}
                  strokeLinejoin="round"
                />
                <polyline
                  points="5.5,18 28,4.6 50.5,18"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity={isCost7 ? '0.55' : '0.28'}
                  strokeWidth="0.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

          {/* Star Badge on Top (outside clip-path) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCycleStar();
            }}
            className="absolute -top-1.5 left-1/2 -translate-x-1/2 px-1 py-0.5 rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[8px] font-black leading-none cursor-pointer hover:scale-110 z-20 shadow-sm tabular-nums whitespace-nowrap"
            style={{
              color:
                starLevel === 4
                  ? 'var(--cost-7)'
                  : starLevel === 3
                  ? 'var(--accent-primary)'
                  : starLevel === 2
                  ? 'var(--text-primary)'
                  : 'var(--text-muted)',
            }}
            title={
              isEn
                ? 'Click to cycle star level (1★ -> 2★ -> 3★ -> 4★)'
                : 'Nhấp để đổi số sao (1★ -> 2★ -> 3★ -> 4★)'
            }
          >
            {starString}
          </button>

          {/* Corner Lock Micro-Badge */}
          {isLocked && (
            <span
              className="absolute top-1.5 -left-1 z-20 w-3.5 h-3.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-center text-[var(--accent-primary)] shadow-sm pointer-events-none"
              aria-label={isEn ? 'Unlockable Unit' : 'Tướng Mở Khóa'}
            >
              <Lock className="w-2 h-2" aria-hidden="true" />
            </span>
          )}

          {/* Baron Nashor 2-Slot Pill */}
          {twoSlots && (
            <span className="absolute top-[11px] -right-[4px] z-20 px-1 py-px rounded-[3px] bg-[var(--bg-elevated)] border border-[var(--cost-7)] text-[7px] font-black leading-none text-[var(--cost-7)] shadow-sm tabular-nums whitespace-nowrap pointer-events-none">
              2 Ô
            </span>
          )}

          {/* 3-Item Bottom Slots */}
          {unit.items && unit.items.length > 0 && (
            <div className="absolute -bottom-[5px] left-1/2 -translate-x-1/2 flex items-center justify-center gap-[2px] z-20">
              {unit.items.slice(0, 3).map((itemUrlOrId, idx) => {
                const dbItem = itemEntityMap.get(itemUrlOrId.toLowerCase());
                const specialItem = SET19_SPECIALS.find((item) => item.group === 'equipable' && item.id === itemUrlOrId);
                const specialIcon = specialItem?.apiNameMatch ? itemEntityMap.get(specialItem.apiNameMatch.toLowerCase())?.icon_url : undefined;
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
                    className="cursor-pointer hover:opacity-80 transition-opacity rounded-[3px] ring-1 ring-[var(--border-strong)] shadow-sm"
                    title={specialItem
                      ? `${isEn ? specialItem.nameEn : specialItem.nameVi}: ${isEn ? specialItem.descriptionEn : specialItem.descriptionVi} — ${isEn ? 'Click to unequip' : 'Nhấp để gỡ'}`
                      : isEn ? 'Click or right-click to unequip' : 'Nhấp hoặc chuột phải để gỡ trang bị'}
                  >
                    {specialItem ? (
                      specialIcon ? <ItemIcon item={specialIcon} name={isEn ? specialItem.nameEn : specialItem.nameVi} size={15} showTooltip={false} /> :
                      <span className="flex h-[15px] w-[15px] items-center justify-center rounded-[3px] border border-[var(--accent-primary)] bg-[var(--bg-slot)] text-[var(--accent-primary)]"><ScrollText className="h-[11px] w-[11px]" aria-hidden="true" /></span>
                    ) : <EntityTrigger type="item" id={itemUrlOrId} focusable={false}>
                      <ItemIcon item={dbItem?.icon_url || itemUrlOrId} name={dbItem?.name} size={15} showTooltip={false} />
                    </EntityTrigger>}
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
            className="absolute top-0.5 right-0 hidden group-hover:flex items-center justify-center w-4 h-4 rounded-full text-white z-30 shadow cursor-pointer"
            style={{ backgroundColor: 'var(--tier-s)' }}
            title={isEn ? 'Remove unit' : 'Xóa tướng khỏi bàn cờ'}
          >
            <X className="w-2.5 h-2.5" />
          </button>
        </>
      ) : objectType ? <BoardObjectTile type={objectType} isEn={isEn} clone={cloneUnit} /> : null}
      {(isAura || isSpotlight || isHereIAm) && (
        <div className="pointer-events-none absolute inset-0 z-10" aria-hidden="true">
          <svg viewBox="0 0 56 64" className="h-full w-full" overflow="visible">
            {isAura && <polygon points={INNER_BEVEL_POINTS} fill="rgba(245, 197, 24, 0.27)" stroke="var(--accent-primary)" strokeWidth="2" />}
            {isSpotlight && <polygon points={OUTER_HEX_POINTS} fill="none" stroke="var(--accent-primary)" strokeWidth="2" />}
            {isHereIAm && <polygon points={INNER_BEVEL_POINTS} fill="rgba(245, 197, 24, 0.23)" stroke="var(--accent-primary)" strokeWidth="2" />}
          </svg>
        </div>
      )}
      {isSpotlight && <span className="pointer-events-none absolute bottom-1 left-1 z-20 rounded-sm bg-[var(--bg-surface)] px-0.5 text-[7px] font-bold text-[var(--accent-primary)]">{isEn ? 'Spotlight' : 'Tâm Điểm'}</span>}
      {isHereIAm && <span className="pointer-events-none absolute -bottom-3 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-sm bg-[var(--bg-surface)] px-1 text-[8px] font-bold text-[var(--accent-primary)]">+15% {isEn ? 'DMG/AS' : 'ST/AS'}</span>}
      {objectOption && objectType?.startsWith('dummy_') && <button type="button" onClick={(event) => { event.stopPropagation(); onRemoveObject?.(); }} title={`${isEn ? objectSpecial?.nameEn : objectSpecial?.nameVi}: ${isEn ? objectSpecial?.descriptionEn : objectSpecial?.descriptionVi} — ${isEn ? 'Click to remove' : 'Nhấp để gỡ'}`} aria-label={`${isEn ? 'Remove' : 'Gỡ'} ${isEn ? objectSpecial?.nameEn : objectSpecial?.nameVi}`} className="absolute top-0 right-0 z-30 flex h-4 min-w-4 items-center justify-center rounded-sm border border-[var(--border-strong)] bg-[var(--bg-surface)] px-0.5 text-[var(--tier-c)] shadow-sm hover:bg-[var(--bg-elevated)]"><X className="h-2.5 w-2.5" /></button>}
    </div>
  );
};
