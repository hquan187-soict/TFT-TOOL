'use client';

import { getSet19UnitArt } from '@/lib/data/set19-unit-art';
import React, { useState, useCallback, useMemo } from 'react';
import Image from 'next/image';
import type { HexPosition, StaticEntity, ChampionCost } from '@/types/tft';
import { getCostBorderColor } from '@/lib/utils';
import {
  getChampionUnlockInfo,
  getUnlockCategory,
  getUnlockCategoryBadge,
  getUnlockCondition,
  isTwoSlotUnit,
  isUnlockableChampion,
} from '@/lib/adapters/set-mechanic';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { Search, Trash2, X, Plus, Check, RefreshCw, LockKeyhole } from 'lucide-react';
import { ItemIcon } from '@/components/ui/ItemIcon';

// ─── Types ───────────────────────────────────────────────────────────────────

interface BoardEditorProps {
  positions: HexPosition[];
  champions: StaticEntity[];
  items: StaticEntity[];
  onChange: (positions: HexPosition[]) => void;
}

type BoardRow = 0 | 1 | 2 | 3;
type BoardCol = 0 | 1 | 2 | 3 | 4 | 5 | 6;

interface HexCoord {
  row: BoardRow;
  col: BoardCol;
}

const ROWS: BoardRow[] = [0, 1, 2, 3];
const COLS: BoardCol[] = [0, 1, 2, 3, 4, 5, 6];
const COST_FILTERS: ChampionCost[] = [1, 2, 3, 4, 5, 6, 7];

function foldSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

// ─── Component ───────────────────────────────────────────────────────────────

export const BoardEditor: React.FC<BoardEditorProps> = ({
  positions,
  champions,
  items,
  onChange,
}) => {
  // Empty hex selected for champion placement
  const [selectedEmptyHex, setSelectedEmptyHex] = useState<HexCoord | null>(null);
  // Occupied hex selected for item assignment / editing
  const [selectedPlacedHex, setSelectedPlacedHex] = useState<HexCoord | null>(null);

  const [champSearch, setChampSearch] = useState('');
  const [selectedCost, setSelectedCost] = useState<number>(0);
  const [onlyLocked, setOnlyLocked] = useState(false);
  const [itemSearch, setItemSearch] = useState('');

  // ── Lookup maps ────────────────────────────────────────────────────────────

  const championById = useMemo(() => {
    const map = new Map<string, StaticEntity>();
    for (const c of champions) {
      map.set(c.id.toLowerCase(), c);
      if (c.name) map.set(c.name.trim().toLowerCase(), c);
    }
    return map;
  }, [champions]);

  const itemIdByIconUrl = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of items) {
      if (item.icon_url) map.set(item.icon_url, item.id);
    }
    return map;
  }, [items]);

  const positionMap = useMemo(() => {
    const map = new Map<string, HexPosition>();
    for (const pos of positions) {
      map.set(`${pos.row}-${pos.col}`, pos);
    }
    return map;
  }, [positions]);

  // Current unit being edited for items
  const activeUnit = useMemo(() => {
    if (!selectedPlacedHex) return null;
    return positionMap.get(`${selectedPlacedHex.row}-${selectedPlacedHex.col}`) ?? null;
  }, [selectedPlacedHex, positionMap]);

  // ── Filtered champions (1g–7g + Unlockables) ───────────────────────────────

  const sortedChampions = useMemo(() => {
    return [...champions]
      .filter((c) => c.cost >= 1 && c.cost <= 7)
      .sort((a, b) => {
        if (a.cost !== b.cost) return a.cost - b.cost;
        return a.name.localeCompare(b.name, 'vi');
      });
  }, [champions]);

  const lockedCount = useMemo(() => {
    return sortedChampions.filter((c) => isUnlockableChampion(c.mechanics)).length;
  }, [sortedChampions]);

  const visibleCostFilters = useMemo(() => {
    const hasCost6 = sortedChampions.some((c) => c.cost === 6);
    return COST_FILTERS.filter((cost) => cost !== 6 || hasCost6);
  }, [sortedChampions]);

  const filteredChampions = useMemo(() => {
    const qRaw = champSearch.trim().toLowerCase();
    const qFolded = foldSearchText(champSearch.trim());

    return sortedChampions.filter((c) => {
      if (selectedCost > 0 && c.cost !== selectedCost) return false;
      if (onlyLocked && !isUnlockableChampion(c.mechanics)) return false;

      if (qRaw) {
        const nameEn = c.name_en || c.mechanics?.name_en || '';
        const haystacks = [c.name, nameEn, c.id, ...(c.traits ?? [])].filter(Boolean);
        const matched = haystacks.some((h) => {
          const lower = h.toLowerCase();
          return lower.includes(qRaw) || foldSearchText(lower).includes(qFolded);
        });
        if (!matched) return false;
      }

      return true;
    });
  }, [sortedChampions, selectedCost, onlyLocked, champSearch]);

  // ── Filtered items ─────────────────────────────────────────────────────────

  const filteredItems = useMemo(() => {
    if (!itemSearch.trim()) return items.slice(0, 60);
    const q = itemSearch.trim().toLowerCase();
    return items
      .filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q)
      )
      .slice(0, 60);
  }, [items, itemSearch]);

  // ── Handlers ───────────────────────────────────────────────────────────────

  const handleHexClick = useCallback(
    (row: BoardRow, col: BoardCol) => {
      const existing = positionMap.get(`${row}-${col}`);
      if (existing) {
        // If clicking on an occupied hex, select it for item management
        setSelectedPlacedHex({ row, col });
        setSelectedEmptyHex(null);
      } else {
        // Select empty hex for placing champion
        setSelectedEmptyHex({ row, col });
        setSelectedPlacedHex(null);
      }
    },
    [positionMap]
  );

  const handlePlaceChampion = useCallback(
    (champion: StaticEntity) => {
      if (!selectedEmptyHex) return;

      const isLocked = isUnlockableChampion(champion.mechanics);
      const mechSlots = (champion.mechanics as { slotsRequired?: number } | undefined)
        ?.slotsRequired;
      const twoSlots = isTwoSlotUnit({
        slotsRequired: mechSlots,
        champion_id: champion.id,
        name: champion.name,
      });

      const newPos: HexPosition = {
        champion_id: champion.id,
        row: selectedEmptyHex.row,
        col: selectedEmptyHex.col,
        cost: champion.cost as ChampionCost,
        icon_url: champion.icon_url,
        items: [],
        ...(isLocked ? { is_locked: true } : {}),
        ...(twoSlots ? { slots_required: 2 } : {}),
      };

      const updated = positions.filter(
        (p) => !(p.row === selectedEmptyHex.row && p.col === selectedEmptyHex.col)
      );
      updated.push(newPos);
      onChange(updated);
      setSelectedEmptyHex(null);
      setChampSearch('');
      // Automatically open item editor for this new placed unit
      setSelectedPlacedHex({ row: newPos.row, col: newPos.col });
    },
    [selectedEmptyHex, positions, onChange]
  );

  const handleRemoveChampion = useCallback(
    (row: BoardRow, col: BoardCol) => {
      const updated = positions.filter(
        (p) => !(p.row === row && p.col === col)
      );
      onChange(updated);
      if (selectedPlacedHex?.row === row && selectedPlacedHex?.col === col) {
        setSelectedPlacedHex(null);
      }
    },
    [positions, selectedPlacedHex, onChange]
  );

  const handleAddItemToUnit = useCallback(
    (item: StaticEntity) => {
      if (!selectedPlacedHex || !activeUnit) return;
      const currentItems = activeUnit.items ?? [];
      if (currentItems.length >= 3) return; // Max 3 items

      const itemUrl = item.icon_url;
      const updatedItems = [...currentItems, itemUrl];

      const updated = positions.map((p) => {
        if (p.row === selectedPlacedHex.row && p.col === selectedPlacedHex.col) {
          return { ...p, items: updatedItems };
        }
        return p;
      });

      onChange(updated);
    },
    [selectedPlacedHex, activeUnit, positions, onChange]
  );

  const handleRemoveItemFromUnit = useCallback(
    (itemIndex: number) => {
      if (!selectedPlacedHex || !activeUnit) return;
      const currentItems = activeUnit.items ?? [];
      const updatedItems = currentItems.filter((_, idx) => idx !== itemIndex);

      const updated = positions.map((p) => {
        if (p.row === selectedPlacedHex.row && p.col === selectedPlacedHex.col) {
          return { ...p, items: updatedItems };
        }
        return p;
      });

      onChange(updated);
    },
    [selectedPlacedHex, activeUnit, positions, onChange]
  );

  const handleClearBoard = useCallback(() => {
    onChange([]);
    setSelectedEmptyHex(null);
    setSelectedPlacedHex(null);
  }, [onChange]);

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-sm p-2.5 space-y-3 sm:p-4">
      {/* ── Board Grid ─────────────────────────────────────────────────── */}
      <div className="mx-auto w-full max-w-[450px] border border-hairline bg-surface-lowest p-2" aria-label="Bàn cờ 28 ô">
        <div className="mb-2 flex flex-wrap justify-between gap-x-2 text-[11px] font-semibold text-on-surface-muted">
          <span>Tiền Tuyến (Hàng 1)</span>
          <span className="order-last w-full text-on-surface-subtle">
            Click ô trống để đặt tướng · Click tướng để gán tối đa 3 trang bị
          </span>
          <span>Hậu Phương (Hàng 4)</span>
        </div>

        {ROWS.map((row) => {
          const isOffset = row % 2 === 1;
          return (
            <div
              key={row}
              className={`mb-0.5 grid w-[93.33%] grid-cols-7 gap-0.5 sm:gap-1 ${isOffset ? 'ml-[6.67%]' : ''}`}
            >
              {COLS.map((col) => {
                const placedUnit = positionMap.get(`${row}-${col}`);
                const placedChamp = placedUnit
                  ? championById.get(placedUnit.champion_id.toLowerCase())
                  : undefined;
                const placedIcon = getSet19UnitArt(placedUnit?.champion_id) ?? placedUnit?.icon_url;
                const unitCost = placedChamp?.cost ?? placedUnit?.cost ?? 1;
                const isCost7 = unitCost === 7;
                const unlockInfo = placedUnit
                  ? getChampionUnlockInfo(placedUnit.champion_id)
                  : null;
                const isLockedUnit = Boolean(
                  placedUnit &&
                    (placedUnit.is_locked ||
                      isUnlockableChampion(placedChamp?.mechanics) ||
                      unlockInfo)
                );
                const isTwoSlots = Boolean(
                  placedUnit &&
                    isTwoSlotUnit({
                      slotsRequired:
                        placedUnit.slots_required ??
                        (placedChamp?.mechanics as { slotsRequired?: number } | undefined)
                          ?.slotsRequired,
                      champion_id: placedUnit.champion_id,
                      name: placedChamp?.name,
                    })
                );
                const isEmptySelected =
                  selectedEmptyHex?.row === row && selectedEmptyHex?.col === col;
                const isPlacedSelected =
                  selectedPlacedHex?.row === row && selectedPlacedHex?.col === col;

                const borderColor = placedUnit
                  ? isCost7
                    ? 'var(--cost-7)'
                    : getCostBorderColor(unitCost)
                  : isEmptySelected
                    ? 'var(--accent-primary)'
                    : 'var(--border-strong)';

                return (
                  <button
                    key={`${row}-${col}`}
                    type="button"
                    onClick={() => handleHexClick(row, col)}
                    className={`relative aspect-square min-w-0 rounded-sm flex items-center justify-center transition-colors ${
                      placedUnit
                        ? isPlacedSelected
                          ? `bg-surface-container border-2 outline outline-2 outline-primary -outline-offset-1 ${
                              isCost7 ? 'champion-cost-7' : ''
                            }`
                          : `bg-surface-container border-2 hover:outline hover:outline-1 hover:outline-primary ${
                              isCost7 ? 'champion-cost-7' : ''
                            }`
                        : isEmptySelected
                          ? 'bg-[var(--accent-subtle)] border-2 border-[var(--accent-primary)]'
                          : 'bg-surface-low border border-hairline hover:border-primary cursor-pointer'
                    }`}
                    style={{
                      borderColor: placedUnit ? borderColor : undefined,
                    }}
                    aria-pressed={isEmptySelected || isPlacedSelected}
                    title={
                      placedUnit
                        ? `${placedChamp?.name || placedUnit.champion_id} (${unitCost}g)${isLockedUnit ? ' · [Mở Khóa]' : ''} — Click để sửa đồ / xóa`
                        : `Ô trống (${row + 1}, ${col + 1}) — Click để đặt tướng`
                    }
                  >
                    {placedUnit ? (
                      <EntityTrigger
                        type="unit"
                        id={placedUnit.champion_id}
                        focusable={false}
                        className="w-full h-full block"
                      >
                        <div className="relative w-full h-full rounded-md overflow-hidden p-0.5">
                          {placedIcon ? (
                            <Image
                              src={placedIcon}
                              alt={placedChamp?.name || placedUnit.champion_id}
                              width={44}
                              height={44}
                              className="w-full h-full object-cover rounded"
                              unoptimized
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-[var(--text-primary)]">
                              {placedUnit.champion_id.slice(0, 3)}
                            </div>
                          )}

                          {isLockedUnit && (
                            <span
                              className="absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-center text-[8px] leading-none z-10"
                              aria-label="Mở Khóa"
                            >
                              <LockKeyhole size={9} aria-hidden="true" />
                            </span>
                          )}

                          {isTwoSlots && (
                            <span
                              className="absolute top-0.5 px-1 rounded bg-[var(--bg-elevated)] border border-[var(--cost-7)] text-[7px] font-black leading-tight text-[var(--cost-7)] z-10 tabular-nums"
                              style={{ right: isLockedUnit ? '18px' : '2px' }}
                            >
                              2Ô
                            </span>
                          )}

                          {/* Equipped Items Bar on Hex */}
                          {placedUnit.items && placedUnit.items.length > 0 && (
                            <div className="absolute bottom-0 left-0 right-0 flex items-center justify-center gap-px py-px z-10 bg-[var(--bg-slot)]/90 border-t border-[var(--border-subtle)]">
                              {placedUnit.items.slice(0, 3).map((itemUrl, idx) => (
                                <ItemIcon
                                  key={idx}
                                  item={itemUrl}
                                  size={10}
                                  showTooltip={false}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      </EntityTrigger>
                    ) : (
                      <span
                        className={`hex-cell grid h-[75%] w-[75%] select-none place-items-center bg-surface-container text-[11px] ${
                          isEmptySelected ? 'text-[var(--accent-primary)] font-bold' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {isEmptySelected ? '+' : '·'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* ── Board Summary & Clear ───────────────────────────────────── */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-[var(--text-muted)] tabular-nums">
            Đã đặt: <span className="text-[var(--text-primary)] font-bold">{positions.length}</span>/28 ô
          </span>
          {positions.map((pos) => {
            const champ = championById.get(pos.champion_id.toLowerCase());
            const iconUrl = getSet19UnitArt(pos.champion_id) ?? pos.icon_url;
            const label =
              champ?.name ||
              pos.champion_id
                .replace(/^TFT\d+_/, '')
                .replace(/^DA_18_/, '')
                .replace(/^DA_/, '');
            const isLocked = Boolean(
              pos.is_locked ||
                isUnlockableChampion(champ?.mechanics) ||
                getChampionUnlockInfo(pos.champion_id)
            );

            return (
              <button
                key={`placed-${pos.row}-${pos.col}`}
                type="button"
                onClick={() => {
                  setSelectedPlacedHex({ row: pos.row, col: pos.col });
                  setSelectedEmptyHex(null);
                }}
                className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors border ${
                  selectedPlacedHex?.row === pos.row && selectedPlacedHex?.col === pos.col
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]'
                    : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                {iconUrl && (
                  <EntityTrigger
                    type="unit"
                    id={pos.champion_id}
                    focusable={false}
                  >
                    <Image
                      src={iconUrl}
                      alt={label}
                      width={14}
                      height={14}
                      className="w-3.5 h-3.5 rounded"
                      unoptimized
                    />
                  </EntityTrigger>
                )}
                <span>{label}</span>
                {isLocked && <span className="text-[10px]" aria-label="Mở Khóa"><LockKeyhole size={9} aria-hidden="true" /></span>}
                {pos.items && pos.items.length > 0 && (
                  <span className="text-[10px] bg-[var(--bg-surface)] px-1 rounded text-[var(--accent-primary)] tabular-nums">
                    {pos.items.length} đồ
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {positions.length > 0 && (
          <button
            type="button"
            onClick={handleClearBoard}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[var(--tier-s-bg)] text-[var(--tier-s)] hover:opacity-90 text-xs font-semibold border border-[var(--tier-s)]/35 transition-opacity"
          >
            <Trash2 className="w-3 h-3" />
            <span>Xóa hết bàn</span>
          </button>
        )}
      </div>

      {/* ── Champion Picker (when empty hex is selected) ─────────────── */}
      {selectedEmptyHex && (
        <div className="bg-surface-container border border-hairline p-2.5 space-y-3 sm:p-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-[var(--accent-primary)] tabular-nums">
              Đặt Tướng vào Ô (Hàng {selectedEmptyHex.row + 1}, Cột {selectedEmptyHex.col + 1})
            </h4>
            <button
              type="button"
              onClick={() => setSelectedEmptyHex(null)}
              className="p-1 rounded-md hover:bg-[var(--bg-slot)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-1 flex-wrap">
              <button
                type="button"
                onClick={() => setSelectedCost(0)}
                className={`px-2 py-1 rounded text-[11px] font-bold transition-colors border ${
                  selectedCost === 0
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                    : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                Tất Cả
              </button>
              {visibleCostFilters.map((cost) => {
                const isCost7 = cost === 7;
                const dotColor = isCost7 ? 'var(--cost-7)' : getCostBorderColor(cost);
                return (
                  <button
                    key={cost}
                    type="button"
                    onClick={() => setSelectedCost(cost)}
                    className={`px-2 py-1 rounded text-[11px] font-bold transition-colors border flex items-center gap-1 tabular-nums ${
                      selectedCost === cost
                        ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                        : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-sm shrink-0"
                      style={{ backgroundColor: dotColor }}
                    />
                    <span>{cost}g</span>
                  </button>
                );
              })}

              {lockedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setOnlyLocked((prev) => !prev)}
                  aria-pressed={onlyLocked}
                  className={`px-2 py-1 rounded text-[11px] font-bold transition-colors border flex items-center gap-1 tabular-nums ${
                    onlyLocked
                      ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/45'
                      : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span aria-hidden="true"><LockKeyhole size={9} aria-hidden="true" /></span>
                  <span>Mở Khóa ({lockedCount})</span>
                </button>
              )}
            </div>

            <span className="text-[11px] text-[var(--text-muted)] tabular-nums shrink-0">
              {filteredChampions.length}/{sortedChampions.length} tướng
            </span>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
            <input
              type="text"
              value={champSearch}
              onChange={(e) => setChampSearch(e.target.value)}
              placeholder="Tìm tướng theo tên tiếng Việt, tiếng Anh hoặc ID..."
              className="w-full pl-9 pr-3 py-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-7 xl:grid-cols-10 gap-1.5 max-h-[260px] overflow-y-auto">
            {filteredChampions.map((champ) => {
              const isCost7 = champ.cost === 7;
              const borderColor = isCost7
                ? 'var(--cost-7)'
                : getCostBorderColor(champ.cost);
              const isLocked = isUnlockableChampion(champ.mechanics);
              const unlockCond = isLocked
                ? getUnlockCondition(champ.mechanics, 'vi')
                : null;
              const mechSlots = (
                champ.mechanics as { slotsRequired?: number } | undefined
              )?.slotsRequired;
              const twoSlots = isTwoSlotUnit({
                slotsRequired: mechSlots,
                champion_id: champ.id,
                name: champ.name,
              });

              return (
                <button
                  key={champ.id}
                  type="button"
                  onClick={() => handlePlaceChampion(champ)}
                  className="flex flex-col items-center gap-0.5 p-1 rounded-md hover:bg-[var(--bg-slot)] transition-colors group"
                  title={`${champ.name} (${champ.cost} Vàng)${unlockCond ? ` · Mở khóa: ${unlockCond}` : ''}`}
                >
                  <EntityTrigger
                    type="unit"
                    id={champ.id}
                    focusable={false}
                  >
                    <div className="relative">
                      <div
                        className={`w-10 h-10 rounded-md overflow-hidden bg-[var(--bg-slot)] group-hover:scale-105 transition-transform champion-cost-border ${
                          isCost7 ? 'champion-cost-7' : ''
                        }`}
                        style={{
                          border: `2px solid ${borderColor}`,
                        }}
                      >
                        {champ.icon_url ? (
                          <Image
                            src={champ.icon_url}
                            alt={champ.name}
                            width={40}
                            height={40}
                            className="w-full h-full object-cover"
                            unoptimized
                          />
                        ) : (
                          <span className="grid h-full place-items-center text-xs font-semibold text-on-surface-muted">
                            {champ.name.slice(0, 2)}
                          </span>
                        )}
                      </div>
                      {isLocked && (
                        <span
                          className="absolute -top-1 -left-1 z-10 w-4 h-4 rounded-sm bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-center text-[8px] leading-none"
                          aria-label="Mở Khóa"
                        >
                          <LockKeyhole size={9} aria-hidden="true" />
                        </span>
                      )}
                      {twoSlots && (
                        <span className="absolute -bottom-1 -right-1 z-10 px-1 py-[1px] rounded bg-[var(--bg-elevated)] border border-[var(--cost-7)] text-[7px] font-black leading-none text-[var(--cost-7)] tabular-nums">
                          2Ô
                        </span>
                      )}
                    </div>
                  </EntityTrigger>
                  <span className="text-[10px] text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] truncate max-w-[54px]">
                    {champ.name}
                  </span>
                </button>
              );
            })}
          </div>

          {filteredChampions.length === 0 && (
            <div className="text-center py-4 text-[var(--text-muted)] text-sm">
              Không tìm thấy tướng &quot;{champSearch}&quot;
            </div>
          )}
        </div>
      )}

      {/* ── Item Assignment Panel (when placed champion is clicked) ─── */}
      {selectedPlacedHex && activeUnit && (() => {
        const champEntity = championById.get(activeUnit.champion_id.toLowerCase());
        const champName =
          champEntity?.name ||
          activeUnit.champion_id
            .replace(/^TFT\d+_/, '')
            .replace(/^DA_18_/, '')
            .replace(/^DA_/, '');
        const activeIcon = getSet19UnitArt(activeUnit.champion_id) ?? activeUnit.icon_url;
        const unitCost = champEntity?.cost ?? activeUnit.cost ?? 1;
        const isCost7 = unitCost === 7;
        const borderColor = isCost7
          ? 'var(--cost-7)'
          : getCostBorderColor(unitCost);
        const unlockInfo = getChampionUnlockInfo(activeUnit.champion_id);
        const isLocked = Boolean(
          activeUnit.is_locked ||
            isUnlockableChampion(champEntity?.mechanics) ||
            unlockInfo
        );
        const unlockCondition =
          getUnlockCondition(champEntity?.mechanics, 'vi') ||
          unlockInfo?.conditionVi ||
          null;
        const unlockCategoryBadge = isLocked
          ? getUnlockCategoryBadge(
              champEntity?.mechanics
                ? getUnlockCategory(champEntity.mechanics)
                : unlockInfo?.category ?? 'flexible',
              'vi'
            )
          : null;

        return (
          <div className="bg-[var(--bg-elevated)] border border-[var(--border-strong)] rounded-sm p-2.5 space-y-3 sm:p-4">
            {/* Header of Active Unit */}
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-3">
                <EntityTrigger
                  type="unit"
                  id={activeUnit.champion_id}
                  ariaLabel={champName}
                >
                  <div
                    className={`w-12 h-12 rounded-lg overflow-hidden bg-[var(--bg-slot)] shrink-0 champion-cost-border ${
                      isCost7 ? 'champion-cost-7' : ''
                    }`}
                    style={{
                      border: `2px solid ${borderColor}`,
                    }}
                  >
                    {activeIcon ? (
                      <Image
                        src={activeIcon}
                        alt={champName}
                        width={48}
                        height={48}
                        className="w-full h-full object-cover"
                        unoptimized
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs font-bold text-[var(--text-primary)]">
                        {activeUnit.champion_id.slice(0, 3)}
                      </div>
                    )}
                  </div>
                </EntityTrigger>

                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-bold text-[var(--text-primary)]">
                      {champName}
                    </h4>
                    <span
                      className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-[var(--bg-slot)] border tabular-nums"
                      style={{
                        borderColor,
                        color: isCost7 ? 'var(--cost-7)' : 'var(--text-primary)',
                      }}
                    >
                      {unitCost}g
                    </span>
                    {isLocked && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--tier-b-bg)] text-[var(--tier-b)] border border-[var(--tier-b)]/35">
                        <LockKeyhole size={9} aria-hidden="true" /> Mở Khóa{unlockCategoryBadge ? ` · ${unlockCategoryBadge.label}` : ''}
                      </span>
                    )}
                    <span className="text-[11px] bg-[var(--bg-slot)] text-[var(--text-secondary)] px-2 py-0.5 rounded border border-[var(--border-subtle)] tabular-nums">
                      Hàng {selectedPlacedHex.row + 1}, Cột {selectedPlacedHex.col + 1}
                    </span>
                  </div>
                  {unlockCondition && (
                    <p className="text-[11px] text-[var(--accent-primary)] mt-1 font-medium">
                      Điều kiện mở khóa: {unlockCondition}
                    </p>
                  )}
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Click vào trang bị bên dưới để gán (Tối đa 3 món). Click vào trang bị đã gán để gỡ.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedEmptyHex({
                      row: selectedPlacedHex.row,
                      col: selectedPlacedHex.col,
                    });
                    setSelectedPlacedHex(null);
                  }}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary)] hover:bg-[var(--bg-slot)] text-xs font-semibold border border-[var(--border-strong)] transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Đổi tướng</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleRemoveChampion(selectedPlacedHex.row, selectedPlacedHex.col)
                  }
                  className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-[var(--tier-s-bg)] text-[var(--tier-s)] hover:opacity-90 text-xs font-semibold border border-[var(--tier-s)]/35 transition-opacity"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa tướng</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPlacedHex(null)}
                  className="p-1.5 rounded-md hover:bg-[var(--bg-slot)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

          {/* 3 Item Slots */}
          <div className="flex items-center gap-3 bg-[var(--bg-slot)] p-3 rounded-lg border border-[var(--border-subtle)]">
            <span className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider tabular-nums">
              Trang Bị ({activeUnit.items?.length ?? 0}/3):
            </span>

            <div className="flex items-center gap-2">
              {[0, 1, 2].map((slotIdx) => {
                const itemUrl = activeUnit.items?.[slotIdx];
                const resolvedItemId = itemUrl
                  ? itemIdByIconUrl.get(itemUrl) ?? itemUrl
                  : '';
                return (
                  <button
                    key={slotIdx}
                    type="button"
                    className={`relative w-10 h-10 rounded-lg flex items-center justify-center border transition-all ${
                      itemUrl
                        ? 'border-[var(--accent-primary)] bg-[var(--bg-surface)] group cursor-pointer'
                        : 'border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/50 cursor-default'
                    }`}
                    onClick={() => {
                      if (itemUrl) handleRemoveItemFromUnit(slotIdx);
                    }}
                    title={itemUrl ? 'Click để gỡ trang bị' : 'Ô trang bị trống'}
                  >
                    {itemUrl ? (
                      <EntityTrigger
                        type="item"
                        id={resolvedItemId}
                        focusable={false}
                        className="w-full h-full block"
                      >
                        <>
                          <Image
                            src={itemUrl}
                            alt="Equipped Item"
                            width={36}
                            height={36}
                            className="w-full h-full object-cover rounded-md p-0.5"
                            unoptimized
                          />
                          <div className="absolute inset-0 bg-[var(--tier-s)]/85 rounded-md opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                            <X className="w-4 h-4 text-white" />
                          </div>
                        </>
                      </EntityTrigger>
                    ) : (
                      <Plus className="w-4 h-4 text-[var(--text-muted)]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Item Selector Grid */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
              <input
                type="text"
                value={itemSearch}
                onChange={(e) => setItemSearch(e.target.value)}
                placeholder="Tìm trang bị theo tên..."
                className="w-full pl-9 pr-3 py-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
              />
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-7 xl:grid-cols-10 gap-1.5 max-h-[180px] overflow-y-auto p-1.5 bg-[var(--bg-slot)] rounded-lg border border-[var(--border-subtle)]">
              {filteredItems.map((item) => {
                const isEquipped = activeUnit.items?.includes(item.icon_url);
                const isFull = (activeUnit.items?.length ?? 0) >= 3;

                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={isFull && !isEquipped}
                    onClick={() => handleAddItemToUnit(item)}
                    className={`flex flex-col items-center gap-0.5 p-1 rounded-md transition-all group ${
                      isEquipped
                        ? 'bg-[var(--accent-subtle)] border border-[var(--accent-primary)]'
                        : isFull
                          ? 'opacity-30 cursor-not-allowed'
                          : 'hover:bg-[var(--bg-elevated)]'
                    }`}
                    title={item.name}
                  >
                    <EntityTrigger
                      type="item"
                      id={item.id}
                      focusable={false}
                    >
                      <div className="relative w-8 h-8 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] overflow-hidden group-hover:scale-105 transition-transform">
                        <ItemIcon
                          item={item.icon_url || item.id}
                          name={item.name}
                          size={30}
                          showTooltip={false}
                        />
                        {isEquipped && (
                          <div className="absolute top-0 right-0 bg-[var(--accent-primary)] rounded-bl p-0.5">
                            <Check className="w-2.5 h-2.5 text-white dark:text-[#131519]" />
                          </div>
                        )}
                      </div>
                    </EntityTrigger>
                    <span className="text-[9px] text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] truncate max-w-[48px]">
                      {item.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ); })()}
    </div>
  );
};
