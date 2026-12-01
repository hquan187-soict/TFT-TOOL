'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { getCostBorderColor, cn } from '@/lib/utils';
import {
  BoardObjectType,
  BuilderSpecialState,
  ChampionCost,
  StaticEntity,
} from '@/types/tft';
import { isTwoSlotUnit } from '@/lib/adapters/set-mechanic';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { usePreferences } from '@/context/PreferencesContext';
import { Lock, ScrollText, X } from 'lucide-react';
import { ExtendedBuilderUnit } from './builder-utils';
import { getAdjacentHexes } from '@/lib/builder/hex-adjacency';
import { SET19_SPECIALS } from '@/lib/data/set19-specials';
import { SET19_EQUIPMENT } from '@/lib/data/catalog/equipment';
import {
  BOARD_OBJECT_OPTIONS,
  SpecialPlacementTool,
} from './SpecialBoardToolbar';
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
  onRemoveBias: (row: number, col: number) => void;
  onMoveUnit: (
    fromRow: number,
    fromCol: number,
    toRow: number,
    toCol: number
  ) => void;
  onDropChampion: (row: number, col: number, championId: string) => void;
  onDropItem: (row: number, col: number, itemId: string) => void;
  boardObjects?: BuilderSpecialState['boardObjects'];
  spotlightHex?: BuilderSpecialState['spotlightHex'];
  hereIAmEnabled?: boolean;
  placementTool?: SpecialPlacementTool;
  onPlaceSpecial?: (row: number, col: number) => void;
  onDropObject?: (
    row: number,
    col: number,
    type: BoardObjectType,
    from?: { row: number; col: number }
  ) => void;
  onRemoveObject?: (row: number, col: number) => void;
}

const FRONTLINE_ROWS = [0, 1] as const;
const BACKLINE_ROWS = [2, 3] as const;
const BOARD_COLS = [0, 1, 2, 3, 4, 5, 6] as const;

// Pointy-top regular hexagon vertices inside 56×64 SVG coordinate box
const OUTER_HEX_POINTS =
  '28,1.8 53.5,16.4 53.5,47.6 28,62.2 2.5,47.6 2.5,16.4';
const INNER_BEVEL_POINTS =
  '28,5.4 50.2,18.2 50.2,45.8 28,58.6 5.8,45.8 5.8,18.2';
const PORTRAIT_CLIP_PATH =
  'polygon(50% 4.5%, 94% 27.2%, 94% 72.8%, 50% 95.5%, 6% 72.8%, 6% 27.2%)';

const COST_LEGEND: ReadonlyArray<{ cost: ChampionCost; label: string }> = [
  { cost: 1, label: '1g' },
  { cost: 2, label: '2g' },
  { cost: 3, label: '3g' },
  { cost: 4, label: '4g' },
  { cost: 5, label: '5g' },
  { cost: 7, label: '7g' },
];

export const InteractiveHexBoard: React.FC<InteractiveHexBoardProps> = ({
  units,
  selectedHex,
  allItems = [],
  onSelectHex,
  onRemoveUnit,
  onCycleStarLevel,
  onRemoveItem,
  onRemoveBias,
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
  const [draggedCoord, setDraggedCoord] = useState<{
    row: number;
    col: number;
  } | null>(null);
  const [dragOverCoord, setDragOverCoord] = useState<{
    row: number;
    col: number;
  } | null>(null);

  const unitMap = useMemo(() => {
    const map = new Map<string, ExtendedBuilderUnit>();
    for (const u of units) {
      map.set(`${u.row}-${u.col}`, u);
    }
    return map;
  }, [units]);

  const objectMap = useMemo(
    () =>
      new Map(
        boardObjects.map((object) => [`${object.row}-${object.col}`, object])
      ),
    [boardObjects]
  );
  const rakan = units.find(isRakanUnit);
  const auraHexes = useMemo(
    () =>
      new Set(
        boardObjects
          .filter((object) => object.type === 'beach_instrument')
          .flatMap((object) =>
            getAdjacentHexes(object.row, object.col).map(
              (hex) => `${hex.row}-${hex.col}`
            )
          )
      ),
    [boardObjects]
  );

  const itemEntityMap = useMemo(() => {
    const map = new Map<string, StaticEntity>();
    for (const it of allItems) {
      if (!it || it.entity_type !== 'item' || !it.id) continue;
      map.set(it.id.toLowerCase(), it);
      if (it.name) map.set(it.name.toLowerCase(), it);
    }
    return map;
  }, [allItems]);

  const handleDragStart = (
    e: React.DragEvent,
    row: number,
    col: number,
    objectType?: BoardObjectType
  ) => {
    setDraggedCoord({ row, col });
    e.dataTransfer.setData(
      'text/plain',
      JSON.stringify(
        objectType
          ? { type: 'board-object', objectType, row, col }
          : { type: 'board-unit', row, col }
      )
    );
  };

  const handleDragOver = (e: React.DragEvent, row: number, col: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverCoord((prev) =>
      prev?.row === row && prev?.col === col ? prev : { row, col }
    );
  };

  const handleDragLeave = (row: number, col: number) => {
    setDragOverCoord((prev) =>
      prev?.row === row && prev?.col === col ? null : prev
    );
  };

  const handleDrop = (e: React.DragEvent, toRow: number, toCol: number) => {
    e.preventDefault();
    setDragOverCoord(null);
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

      if (
        data.type === 'board-unit' &&
        data.row !== undefined &&
        data.col !== undefined
      ) {
        onMoveUnit(data.row, data.col, toRow, toCol);
      } else if (data.type === 'roster-champion' && data.championId) {
        onDropChampion(toRow, toCol, data.championId);
      } else if (data.type === 'item' && data.itemId) {
        onDropItem(toRow, toCol, data.itemId);
      } else if (
        data.type === 'board-object' &&
        data.objectType &&
        data.row !== undefined &&
        data.col !== undefined
      ) {
        onDropObject?.(toRow, toCol, data.objectType, {
          row: data.row,
          col: data.col,
        });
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
          'flex items-center gap-[var(--hex-gap)]',
          isOddRow ? 'pl-[var(--hex-offset)] -mt-[6px]' : 'pr-[var(--hex-offset)]'
        )}
      >
        {BOARD_COLS.map((col) => {
          const unit = unitMap.get(`${row}-${col}`);
          const isSelected =
            selectedHex?.row === row && selectedHex?.col === col;
          const isDraggingSource =
            draggedCoord?.row === row && draggedCoord?.col === col;
          const isDragOver =
            dragOverCoord?.row === row && dragOverCoord?.col === col;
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
              isDragOver={isDragOver}
              itemEntityMap={itemEntityMap}
              isEn={isEn}
              objectType={object?.type}
              cloneUnit={object?.type === 'rakan_clone' ? rakan : null}
              isAura={auraHexes.has(`${row}-${col}`)}
              isSpotlight={
                spotlightHex?.row === row && spotlightHex?.col === col
              }
              isHereIAm={hereIAmEnabled && row === 3 && col === 6}
              onRemoveObject={() => onRemoveObject?.(row, col)}
              onClick={() =>
                placementTool && onPlaceSpecial
                  ? onPlaceSpecial(row, col)
                  : onSelectHex(row, col)
              }
              onRemoveUnit={() => onRemoveUnit(row, col)}
              onCycleStar={() => onCycleStarLevel(row, col)}
              onRemoveItem={(itemIdx) => onRemoveItem(row, col, itemIdx)}
              onRemoveBias={() => onRemoveBias(row, col)}
              onDragStart={(e) => handleDragStart(e, row, col, object?.type)}
              onDragOver={(e) => handleDragOver(e, row, col)}
              onDragLeave={() => handleDragLeave(row, col)}
              onDrop={(e) => handleDrop(e, row, col)}
              onDragEnd={() => {
                setDraggedCoord(null);
                setDragOverCoord(null);
              }}
            />
          );
        })}
      </div>
    );
  };

  return (
    <div className="w-full select-none">
      {/* Flat Sumi-Ink Board Surface with Tactical Reticle Corners */}
      <div className="reticle-frame bg-surface-low border border-hairline px-3 py-3 overflow-x-auto">
        <div className="flex flex-col items-center [--hex-width:min(8.4vw,54px)] [--hex-gap:3px] sm:[--hex-width:54px] sm:[--hex-gap:5px] [--hex-offset:calc((var(--hex-width)+var(--hex-gap))/2)]">
          {/* Vertical Zone Margin Rail + 4×7 Staggered Honeycomb Matrix */}
          <div className="flex items-stretch justify-center gap-1 sm:gap-3">
            {/* Left Zone Margin (Frontline R1–2 · Backline R3–4) */}
            <div className="w-9 sm:w-[66px] shrink-0 flex flex-col justify-between py-1">
              <div className="flex-1 flex items-center justify-end gap-1.5 pr-0.5">
                <div className="flex flex-col items-end text-right leading-tight">
                  <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-tier-c">
                    {isEn ? 'Frontline' : 'Tiền Tuyến'}
                  </span>
                  <span className="font-mono text-[9px] tabular-nums text-on-surface-subtle mt-0.5">
                    {isEn ? 'R1–2' : 'H1–2'}
                  </span>
                </div>
                <div
                  className="w-[2px] self-stretch my-0.5 bg-tier-c"
                  aria-hidden="true"
                />
              </div>

              <div className="h-[10px] flex items-center justify-end pr-0.5">
                <div className="w-4 border-t border-hairline-strong" />
              </div>

              <div className="flex-1 flex items-center justify-end gap-1.5 pr-0.5">
                <div className="flex flex-col items-end text-right leading-tight">
                  <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-primary-text">
                    {isEn ? 'Backline' : 'Hậu Phương'}
                  </span>
                  <span className="font-mono text-[9px] tabular-nums text-on-surface-subtle mt-0.5">
                    {isEn ? 'R3–4' : 'H3–4'}
                  </span>
                </div>
                <div
                  className="w-[2px] self-stretch my-0.5 bg-primary"
                  aria-hidden="true"
                />
              </div>
            </div>

            {/* 4×7 Staggered Hex Matrix */}
            <div className="flex flex-col py-0.5">
              <div className="flex flex-col">
                {FRONTLINE_ROWS.map((row) => renderRow(row, 'frontline'))}
              </div>

              <div
                className="my-[4px] mx-2 border-t border-dashed border-hairline-strong"
                aria-hidden="true"
              />

              <div className="flex flex-col">
                {BACKLINE_ROWS.map((row) => renderRow(row, 'backline'))}
              </div>
            </div>
          </div>

          {/* Slim Cost Legend + Interaction Hint Strip */}
          <div className="w-full flex flex-wrap items-center justify-between gap-2 text-[10px] text-on-surface-subtle mt-2.5 pt-2 border-t border-hairline">
            <div className="flex items-center flex-wrap gap-2.5 font-mono tabular-nums">
              {COST_LEGEND.map(({ cost, label }) => {
                const isCost7 = cost === 7;
                return (
                  <span
                    key={cost}
                    className={cn(
                      'inline-flex items-center gap-1',
                      isCost7 ? 'font-bold text-cost-7' : 'text-on-surface-muted'
                    )}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-none border border-hairline-strong"
                      style={{
                        backgroundColor: isCost7
                          ? 'var(--cost-7)'
                          : getCostBorderColor(cost),
                      }}
                    />
                    <span>{label}</span>
                  </span>
                );
              })}
            </div>

            <span className="text-[11px] text-on-surface-muted">
              {isEn ? (
                <>
                  Click stars <span className="font-mono text-secondary">1★→4★</span> · Right-click to remove
                </>
              ) : (
                <>
                  Nhấp sao <span className="font-mono text-secondary">1★→4★</span> · Chuột phải để gỡ nhanh
                </>
              )}
            </span>
          </div>
        </div>
      </div>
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
  isDragOver: boolean;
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
  onRemoveBias: () => void;
  onDragStart: (e: React.DragEvent) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
  onDragEnd: () => void;
}

const HexCell: React.FC<HexCellProps> = ({
  row,
  col,
  zone,
  unit,
  isSelected,
  isDraggingSource,
  isDragOver,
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
  onRemoveBias,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onDragEnd,
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [unit?.champion_id, unit?.icon_url]);

  const cost = (unit?.cost || 1) as ChampionCost;
  const isCost7 = Boolean(unit && cost === 7);
  const costColor = isCost7 ? 'var(--cost-7)' : getCostBorderColor(cost);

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

  const zonePipColor =
    zone === 'frontline' ? 'var(--tier-c)' : 'var(--accent-solid)';
  const objectOption = BOARD_OBJECT_OPTIONS.find(
    (option) => option.type === objectType
  );
  const objectSpecial =
    objectOption &&
    SET19_SPECIALS.find((special) => special.id === objectOption.catalogId);

  const activeStrokeColor = isDragOver
    ? 'var(--accent-gold)'
    : isSelected
      ? 'var(--accent-solid)'
      : costColor;

  return (
    <div
      onClick={onClick}
      onContextMenu={(e) => {
        if (!unit) return;
        e.preventDefault();
        onRemoveUnit();
      }}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      draggable={Boolean(unit || objectType)}
      onDragStart={onDragStart}
      className={cn(
        'relative group shrink-0 cursor-pointer transition-transform duration-100 w-[var(--hex-width)] aspect-[54/62]',
        isSelected || isDragOver
          ? 'scale-105 z-30'
          : 'hover:scale-105 hover:z-20',
        isDraggingSource && 'opacity-55'
      )}
      title={
        unit
          ? undefined
          : objectType
            ? isEn
              ? 'Occupied board object — drag to move'
              : 'Vật thể chiếm ô — kéo để đổi vị trí'
            : isEn
              ? `Empty hex (${row + 1}, ${col + 1}) — Click or drag unit`
              : `Ô trống (${row + 1}, ${col + 1}) — Nhấp hoặc kéo tướng vào ô`
      }
    >
      {!unit && !objectType ? (
        /* Crisp Sumi-Ink Empty Hex Cell */
        <svg
          viewBox="0 0 56 64"
          className="w-full h-full block"
          overflow="visible"
          aria-hidden="true"
        >
          <polygon
            points={OUTER_HEX_POINTS}
            className="fill-[var(--bg-container)] group-hover:fill-[var(--bg-elevated)] transition-colors duration-100"
            stroke={
              isDragOver
                ? 'var(--accent-gold)'
                : isSelected
                  ? 'var(--accent-solid)'
                  : 'var(--border-strong)'
            }
            strokeWidth={isSelected || isDragOver ? '2.2' : '1.2'}
            strokeLinejoin="round"
          />
          <polygon
            points={INNER_BEVEL_POINTS}
            fill="var(--bg-slot)"
            fillOpacity="0.45"
            stroke="var(--border-subtle)"
            strokeWidth="0.75"
            strokeLinejoin="round"
          />
          <rect
            x="26.5"
            y="30.5"
            width="3"
            height="3"
            fill={
              isDragOver
                ? 'var(--accent-gold)'
                : isSelected
                  ? 'var(--accent-solid)'
                  : zonePipColor
            }
            fillOpacity={isSelected || isDragOver ? '0.95' : '0.35'}
          />
        </svg>
      ) : unit ? (
        /* Occupied Champion Hex Tile */
        <>
          <EntityTrigger type="unit" id={unit.champion_id} focusable={false} className="block w-full h-full">
            <div className="relative w-full h-full">
              <div
                className="absolute inset-0 overflow-hidden flex items-center justify-center bg-surface-lowest"
                style={{ clipPath: PORTRAIT_CLIP_PATH }}
              >
                {!imgError && unit.icon_url ? (
                  <Image
                    src={unit.icon_url}
                    alt={unit.name}
                    width={54}
                    height={62}
                    draggable={false}
                    className="w-full h-full object-cover scale-110"
                    unoptimized
                    onError={() => setImgError(true)}
                  />
                ) : (
                  <div
                    className="w-full h-full flex items-center justify-center bg-surface-high font-headline text-xs font-bold"
                    style={{ color: costColor }}
                  >
                    {unit.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>

              {/* Sharp Architectural Cost-Colored Hex Frame */}
              <svg
                viewBox="0 0 56 64"
                className="absolute inset-0 w-full h-full pointer-events-none"
                overflow="visible"
                aria-hidden="true"
              >
                <polygon
                  points={OUTER_HEX_POINTS}
                  fill="none"
                  stroke="var(--bg-slot)"
                  strokeWidth="4.2"
                  strokeLinejoin="round"
                />
                <polygon
                  points={OUTER_HEX_POINTS}
                  fill="none"
                  stroke={activeStrokeColor}
                  strokeWidth={isSelected || isDragOver ? '3.0' : '2.5'}
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </EntityTrigger>

          {/* Star Badge on Top */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCycleStar();
            }}
            className="absolute -top-1.5 left-1/2 -translate-x-1/2 px-1 py-0.5 rounded-sm border border-hairline-strong bg-surface-lowest font-mono text-[8px] font-bold leading-none cursor-pointer hover:border-primary z-20 tabular-nums whitespace-nowrap"
            style={{
              color:
                starLevel === 4
                  ? 'var(--cost-7)'
                  : starLevel >= 2
                    ? 'var(--accent-gold)'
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

          {/* Corner Lock Micro-Stamp */}
          {isLocked && (
            <span
              className={cn('absolute top-1.5 z-20 flex size-3.5 items-center justify-center rounded-sm border border-hairline-strong bg-surface-lowest text-primary-text pointer-events-none', unit.bias ? '-right-1' : '-left-1')}
              aria-label={isEn ? 'Unlockable Unit' : 'Tướng Mở Khóa'}
            >
              <Lock className="w-2 h-2" aria-hidden="true" />
            </span>
          )}

          {unit.bias && (
            <button type="button"
              onClick={(event) => { event.stopPropagation(); onRemoveBias(); }}
              onPointerDown={(event) => event.stopPropagation()}
              className="absolute top-0 -left-1 z-30 rounded-sm ring-1 ring-primary"
              aria-label={isEn ? `Remove Bias ${unit.bias}` : `Gỡ Bias ${unit.bias}`}>
              <ItemIcon item={unit.bias === 1 ? SET19_EQUIPMENT.bias1 : SET19_EQUIPMENT.bias2}
                name={`Bias ${unit.bias}`} size={16} showTooltip={false} />
            </button>
          )}

          {/* Baron Nashor / 2-Slot Stamp */}
          {twoSlots && (
            <span className="absolute top-[11px] -right-[4px] z-20 px-1 py-px rounded-sm bg-surface-lowest border border-cost-7 font-mono text-[7px] font-bold leading-none text-cost-7 tabular-nums whitespace-nowrap pointer-events-none">
              2 Ô
            </span>
          )}

          {/* 3-Item Bottom Slots */}
          {unit.items && unit.items.length > 0 && (
            <div className="absolute -bottom-[5px] left-1/2 -translate-x-1/2 flex items-center justify-center gap-[2px] z-20">
              {unit.items.slice(0, 3).map((itemUrlOrId, idx) => {
                const dbItem = itemEntityMap.get(itemUrlOrId.toLowerCase());
                const specialItem = SET19_SPECIALS.find(
                  (item) =>
                    item.group === 'equipable' && item.id === itemUrlOrId
                );
                const specialIcon = specialItem?.apiNameMatch
                  ? itemEntityMap.get(specialItem.apiNameMatch.toLowerCase())
                      ?.icon_url
                  : undefined;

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
                    className="cursor-pointer hover:opacity-80 transition-opacity rounded-sm ring-1 ring-hairline-strong bg-surface-lowest"
                    title={
                      specialItem
                        ? `${isEn ? specialItem.nameEn : specialItem.nameVi}: ${
                            isEn
                              ? specialItem.descriptionEn
                              : specialItem.descriptionVi
                          } — ${isEn ? 'Click to unequip' : 'Nhấp để gỡ'}`
                        : isEn
                          ? 'Click or right-click to unequip'
                          : 'Nhấp hoặc chuột phải để gỡ trang bị'
                    }
                  >
                    {specialItem ? (
                      specialIcon ? (
                        <ItemIcon
                          item={specialIcon}
                          name={isEn ? specialItem.nameEn : specialItem.nameVi}
                          size={15}
                          showTooltip={false}
                        />
                      ) : (
                        <span className="flex h-[15px] w-[15px] items-center justify-center rounded-sm border border-primary bg-surface-lowest text-primary-text">
                          <ScrollText
                            className="h-[10px] w-[10px]"
                            aria-hidden="true"
                          />
                        </span>
                      )
                    ) : (
                      <EntityTrigger
                        type="item"
                        id={itemUrlOrId}
                        focusable={false}
                      >
                        <ItemIcon
                          item={itemUrlOrId}
                          iconUrl={dbItem?.icon_url}
                          name={dbItem?.name}
                          size={15}
                          showTooltip={false}
                        />
                      </EntityTrigger>
                    )}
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
            className="absolute top-0.5 right-0 hidden group-hover:flex items-center justify-center w-4 h-4 rounded-sm bg-primary text-on-primary z-30 cursor-pointer"
            title={isEn ? 'Remove unit' : 'Xóa tướng khỏi bàn cờ'}
          >
            <X className="w-2.5 h-2.5" />
          </button>
        </>
      ) : objectType ? (
        <BoardObjectTile type={objectType} isEn={isEn} clone={cloneUnit} />
      ) : null}

      {/* Special Hex Overlays (Beach Instrument Aura, Spotlight, Here I Am) */}
      {(isAura || isSpotlight || isHereIAm) && (
        <div
          className="pointer-events-none absolute inset-0 z-10"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 56 64"
            className="h-full w-full"
            overflow="visible"
          >
            {isAura && (
              <polygon
                points={INNER_BEVEL_POINTS}
                fill="rgba(217, 164, 65, 0.20)"
                stroke="var(--accent-gold)"
                strokeWidth="1.8"
              />
            )}
            {isSpotlight && (
              <polygon
                points={OUTER_HEX_POINTS}
                fill="rgba(217, 164, 65, 0.14)"
                stroke="var(--accent-gold)"
                strokeWidth="2.2"
              />
            )}
            {isHereIAm && (
              <polygon
                points={INNER_BEVEL_POINTS}
                fill="rgba(217, 164, 65, 0.22)"
                stroke="var(--accent-solid)"
                strokeWidth="2"
              />
            )}
          </svg>
        </div>
      )}

      {isSpotlight && (
        <span className="pointer-events-none absolute bottom-1 left-1 z-20 rounded-sm bg-surface-lowest border border-secondary px-0.5 font-mono text-[7px] font-bold text-secondary">
          {isEn ? 'Spotlight' : 'Tâm Điểm'}
        </span>
      )}

      {isHereIAm && (
        <span className="pointer-events-none absolute -bottom-3 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-sm bg-surface-lowest border border-secondary px-1 font-mono text-[8px] font-bold text-secondary">
          +15% {isEn ? 'DMG/AS' : 'ST/AS'}
        </span>
      )}

      {objectOption && objectType?.startsWith('dummy_') && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onRemoveObject?.();
          }}
          title={`${
            isEn ? objectSpecial?.nameEn : objectSpecial?.nameVi
          }: ${
            isEn ? objectSpecial?.descriptionEn : objectSpecial?.descriptionVi
          } — ${isEn ? 'Click to remove' : 'Nhấp để gỡ'}`}
          aria-label={`${isEn ? 'Remove' : 'Gỡ'} ${
            isEn ? objectSpecial?.nameEn : objectSpecial?.nameVi
          }`}
          className="absolute top-0 right-0 z-30 flex h-4 min-w-4 items-center justify-center rounded-sm border border-hairline-strong bg-surface-lowest px-0.5 text-on-surface-muted hover:text-delta-bad hover:border-delta-bad"
        >
          <X className="h-2.5 w-2.5" />
        </button>
      )}
    </div>
  );
};
