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
import { getTranslation } from '@/lib/i18n';
import { StarText, UnitStars } from '@/components/ui/UnitStars';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { usePreferences } from '@/context/PreferencesContext';
import { Lock, ScrollText, Sun, X } from 'lucide-react';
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

  const renderRow = (row: number) => {
    const isOddRow = row % 2 === 1;
    return (
      <div
        key={row}
        className={cn(
          'flex items-center',
          isOddRow && 'justify-end'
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
      <div className="studio-arena">
        <div className="studio-matrix">
          <span className="text-caption font-bold">{isEn ? 'Frontline · R1–2' : 'Tiền tuyến · H1–2'}</span>
          {FRONTLINE_ROWS.map(renderRow)}
          {BACKLINE_ROWS.map(renderRow)}
          <span className="self-center text-caption font-bold">{isEn ? 'Backline · R3–4' : 'Hậu phương · H3–4'}</span>
        </div>
      </div>
      {/* Slim Cost Legend + Interaction Hint Strip */}
      <div className="w-full flex flex-wrap items-center justify-between gap-2 text-caption text-on-surface-subtle mt-2.5 pt-2 border-t border-hairline">
        <div className="flex items-center flex-wrap gap-2.5 tabular-nums">
          {COST_LEGEND.map(({ cost, label }) => {
            const isCost7 = cost === 7;
            return (
              <span
                key={cost}
                className={cn(
                  'inline-flex items-center gap-1',
                  isCost7 ? 'font-bold text-on-surface' : 'text-on-surface-muted'
                )}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full border border-hairline-strong"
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

        <span>
          <StarText language={isEn ? 'en' : 'vi'} text={isEn
            ? 'Click stars 1★→4★ · Right-click to remove'
            : 'Nhấp sao 1★→4★ · Chuột phải để gỡ nhanh'} />
        </span>
      </div>
    </div>
  );
};

// ── Single SVG Hex Cell Component ───────────────────────────────────────────

interface HexCellProps {
  row: number;
  col: number;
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
  const objectOption = BOARD_OBJECT_OPTIONS.find(
    (option) => option.type === objectType
  );
  const objectSpecial =
    objectOption &&
    SET19_SPECIALS.find((special) => special.id === objectOption.catalogId);

  const activeStrokeColor = isSelected || isDragOver ? 'var(--here)' : costColor;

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
        'studio-hex relative group shrink-0 cursor-pointer aspect-[54/62]',
        (isSelected || isDragOver) && 'z-30',
        isDraggingSource && 'outline-dashed'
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
      <button type="button" className="absolute inset-0 hex-target hex-cell"
        aria-pressed={isSelected}
        aria-label={getTranslation(isEn ? 'en' : 'vi', 'builder_hex', {
          row: row + 1, col: col + 1,
          name: unit?.name || (isEn ? objectSpecial?.nameEn : objectSpecial?.nameVi)
            || getTranslation(isEn ? 'en' : 'vi', 'builder_empty_hex'),
        })}
        onKeyDown={(event) => {
          if (unit && (event.key === 'Delete' || event.key === 'Backspace')) {
            event.preventDefault();
            onRemoveUnit();
          }
        }} />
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
            stroke={isSelected || isDragOver ? 'var(--here)' : 'var(--rim)'}
            strokeWidth={isSelected || isDragOver ? '4' : '1.8'}
            strokeLinejoin="round"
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
                    className="w-full h-full object-cover"
                    unoptimized
                    onError={() => setImgError(true)}
                  />
                ) : (
                  <div
                    className="w-full h-full flex items-center justify-center bg-surface-high font-headline text-xs font-bold"
                    style={{ color: 'var(--text-primary)' }}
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
                  strokeWidth={isSelected || isDragOver ? '4' : '2.5'}
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </EntityTrigger>

          <span className="studio-stars absolute left-1/2 -translate-x-1/2 top-[9%] flex rounded-xs bg-[var(--board)] p-px z-20">
            <UnitStars level={starLevel} className="text-[var(--action)] gap-0"
              label={starLevel + (isEn ? ' stars' : ' sao')} />
            <button type="button" className="absolute inset-0"
              onClick={(event) => { event.stopPropagation(); onCycleStar(); }}
              title={isEn ? 'Click to cycle stars (1–4)' : 'Nhấp để đổi số sao (1–4)'} />
          </span>

          {/* Corner Lock Micro-Stamp */}
          {isLocked && (
            <span
              className={cn('absolute top-1.5 z-20 flex size-3.5 items-center justify-center rounded-xs border border-hairline-strong bg-surface-lowest text-on-surface pointer-events-none', unit.bias ? '-right-1' : '-left-1')}
              aria-label={isEn ? 'Unlockable Unit' : 'Tướng Mở khóa'}
            >
              <Lock className="w-2 h-2" aria-hidden="true" />
            </span>
          )}

          {unit.bias && (
            <span className="studio-bias absolute top-0 -left-1 z-30 rounded-xs ring-1 ring-[var(--text-muted)]">
              <ItemIcon item={unit.bias === 1 ? SET19_EQUIPMENT.bias1 : SET19_EQUIPMENT.bias2}
                name={`Bias ${unit.bias}`} size={16} showTooltip={false} />
              <button type="button" className="absolute inset-0"
                onClick={(event) => { event.stopPropagation(); onRemoveBias(); }}
                onPointerDown={(event) => event.stopPropagation()}
                aria-label={isEn ? `Remove Bias ${unit.bias}` : `Gỡ Bias ${unit.bias}`} />
            </span>
          )}

          {/* Baron Nashor / 2-Slot Stamp */}
          {twoSlots && (
            <span className="absolute top-[11px] -right-[4px] z-20 px-1 py-px rounded-xs bg-surface-lowest border border-cost-7 tabular-nums text-caption font-bold leading-none text-on-surface whitespace-nowrap pointer-events-none">
              {isEn ? '2x' : '2 Ô'}
            </span>
          )}

          {/* 3-Item Bottom Slots */}
          {unit.items && unit.items.length > 0 && (
            <div className="studio-gear absolute bottom-[8%] left-1/2 -translate-x-1/2 flex items-center justify-center gap-[2px] z-20">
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
                    className="cursor-pointer hover:outline rounded-xs ring-1 ring-hairline-strong bg-surface-lowest"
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
                        <span className="flex h-[15px] w-[15px] items-center justify-center rounded-xs border border-[var(--text-muted)] bg-surface-lowest text-on-surface">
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
            className="studio-delete absolute top-0.5 right-0 hidden group-hover:flex items-center justify-center w-4 h-4 rounded-xs bg-surface text-on-surface z-30 cursor-pointer"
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
                fill="var(--action)" fillOpacity="0.20"
                stroke="var(--accent-gold)"
                strokeWidth="1.8"
              />
            )}
            {isSpotlight && (
              <polygon
                points={OUTER_HEX_POINTS}
                fill="var(--action)" fillOpacity="0.14"
                stroke="var(--accent-gold)"
                strokeWidth="2.2"
              />
            )}
            {isHereIAm && (
              <polygon
                points={INNER_BEVEL_POINTS}
                fill="var(--action)" fillOpacity="0.22"
                stroke="var(--accent-solid)"
                strokeWidth="2"
              />
            )}
          </svg>
        </div>
      )}

      {isSpotlight && (
        <span className="pointer-events-none studio-spot absolute bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap z-20 rounded-xs bg-surface-lowest border border-secondary px-0.5 tabular-nums text-micro font-bold text-on-surface">
          <span>{isEn ? 'Spotlight' : 'Tâm Điểm'}</span>
          <Sun className="hidden" size={12} aria-label={isEn ? 'Spotlight' : 'Tâm Điểm'} />
        </span>
      )}

      {isHereIAm && (
        <span className="pointer-events-none absolute -bottom-3 right-0 z-20 whitespace-nowrap rounded-xs bg-surface-lowest border border-secondary px-1 tabular-nums text-micro font-bold text-on-surface">
          +15% {isEn ? 'DMG/AS' : 'ST/AS'}
        </span>
      )}

      {objectOption && (
        <objectOption.icon aria-hidden size={15}
          className="studio-object-icon pointer-events-none absolute bottom-1 left-1/2 z-20 hidden -translate-x-1/2 rounded-xs bg-surface-lowest text-on-surface" />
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
          className="studio-object absolute top-0 right-0 z-30 flex h-4 min-w-4 items-center justify-center rounded-xs border border-hairline-strong bg-surface-lowest px-0.5 text-on-surface-muted hover:text-delta-bad hover:border-delta-bad"
        >
          <X className="h-2.5 w-2.5" />
        </button>
      )}
    </div>
  );
};
