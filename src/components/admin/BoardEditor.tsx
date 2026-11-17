'use client';

import React, { useState, useCallback, useMemo } from 'react';
import Image from 'next/image';
import type { HexPosition, StaticEntity, ChampionCost } from '@/types/tft';
import { getCostBorderColor } from '@/lib/utils';
import { Search, Trash2, X, Plus, Check, RefreshCw } from 'lucide-react';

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
  const [itemSearch, setItemSearch] = useState('');

  // ── Position lookup map ────────────────────────────────────────────────────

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

  // ── Filtered champions ─────────────────────────────────────────────────────

  const filteredChampions = useMemo(() => {
    if (!champSearch.trim()) return champions;
    const q = champSearch.trim().toLowerCase();
    return champions.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q)
    );
  }, [champions, champSearch]);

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

      const newPos: HexPosition = {
        champion_id: champion.id,
        row: selectedEmptyHex.row,
        col: selectedEmptyHex.col,
        cost: champion.cost as ChampionCost,
        icon_url: champion.icon_url,
        items: [],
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
    <div className="bg-[#131B2E] border border-[#1E293B] rounded-xl p-4 space-y-4">
      {/* ── Board Grid ─────────────────────────────────────────────────── */}
      <div className="flex flex-col items-center gap-1.5 p-3 bg-slate-950/60 rounded-xl border border-slate-800/80">
        <div className="w-full flex justify-between items-center text-[11px] text-slate-500 font-medium px-1 mb-1">
          <span>Tiền Tuyến (Hàng 1)</span>
          <span className="text-sky-400 font-semibold text-center hidden sm:inline">
            Click ô trống để đặt tướng · Click tướng để gán tối đa 3 trang bị
          </span>
          <span>Hậu Phương (Hàng 4)</span>
        </div>

        {ROWS.map((row) => {
          const isOffset = row % 2 === 1;
          return (
            <div
              key={row}
              className={`flex items-center gap-1.5 ${isOffset ? 'pl-4' : 'pr-4'}`}
            >
              {COLS.map((col) => {
                const placedUnit = positionMap.get(`${row}-${col}`);
                const isEmptySelected =
                  selectedEmptyHex?.row === row && selectedEmptyHex?.col === col;
                const isPlacedSelected =
                  selectedPlacedHex?.row === row && selectedPlacedHex?.col === col;

                const borderColor = placedUnit?.cost
                  ? getCostBorderColor(placedUnit.cost)
                  : isEmptySelected
                    ? '#38bdf8'
                    : '#1E293B';

                return (
                  <button
                    key={`${row}-${col}`}
                    onClick={() => handleHexClick(row, col)}
                    className={`relative w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center transition-all ${
                      placedUnit
                        ? isPlacedSelected
                          ? 'bg-slate-900 shadow-lg ring-2 ring-amber-400 brightness-110'
                          : 'bg-slate-900 shadow-md ring-1 hover:ring-2 hover:brightness-110'
                        : isEmptySelected
                          ? 'bg-sky-900/40 border-2 border-sky-400 shadow-sky-400/20 shadow-lg'
                          : 'bg-slate-900/40 border border-dashed border-slate-800/70 hover:border-sky-500/50 hover:bg-slate-800/40 cursor-pointer'
                    }`}
                    style={{
                      borderColor: placedUnit ? borderColor : undefined,
                    }}
                    title={
                      placedUnit
                        ? `${placedUnit.champion_id} — Click để sửa đồ / xóa`
                        : `Ô trống (${row + 1}, ${col + 1}) — Click để đặt tướng`
                    }
                  >
                    {placedUnit ? (
                      <div className="relative w-full h-full rounded-md overflow-hidden p-0.5">
                        {placedUnit.icon_url ? (
                          <Image
                            src={placedUnit.icon_url}
                            alt={placedUnit.champion_id}
                            width={44}
                            height={44}
                            className="w-full h-full object-cover rounded"
                            unoptimized
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-slate-300">
                            {placedUnit.champion_id.slice(0, 3)}
                          </div>
                        )}

                        {/* Equipped Items Bar on Hex */}
                        {placedUnit.items && placedUnit.items.length > 0 && (
                          <div className="absolute bottom-0 left-0 right-0 flex items-center justify-center gap-0.5 bg-black/80 py-0.5">
                            {placedUnit.items.slice(0, 3).map((itemUrl, idx) => (
                              <div
                                key={idx}
                                className="w-2.5 h-2.5 rounded-sm overflow-hidden border border-slate-700 bg-slate-900 shrink-0"
                              >
                                <Image
                                  src={itemUrl}
                                  alt="Item"
                                  width={10}
                                  height={10}
                                  className="w-full h-full object-cover"
                                  unoptimized
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <span
                        className={`text-[9px] select-none ${
                          isEmptySelected ? 'text-sky-400 font-bold' : 'text-slate-700'
                        }`}
                      >
                        {isEmptySelected ? '✦' : '·'}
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
          <span className="text-xs text-slate-500">
            Đã đặt: <span className="text-slate-200 font-bold">{positions.length}</span>/28 ô
          </span>
          {positions.map((pos) => {
            const champ = champions.find((c) => c.id === pos.champion_id);
            const label =
              champ?.name ||
              pos.champion_id
                .replace(/^TFT\d+_/, '')
                .replace(/^DA_18_/, '')
                .replace(/^DA_/, '');

            return (
              <button
                key={`placed-${pos.row}-${pos.col}`}
                onClick={() => {
                  setSelectedPlacedHex({ row: pos.row, col: pos.col });
                  setSelectedEmptyHex(null);
                }}
                className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors border ${
                  selectedPlacedHex?.row === pos.row && selectedPlacedHex?.col === pos.col
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                }`}
              >
                {pos.icon_url && (
                  <Image
                    src={pos.icon_url}
                    alt={pos.champion_id}
                    width={14}
                    height={14}
                    className="w-3.5 h-3.5 rounded"
                    unoptimized
                  />
                )}
                <span>{label}</span>
                {pos.items && pos.items.length > 0 && (
                  <span className="text-[10px] bg-slate-900 px-1 rounded text-amber-400">
                    {pos.items.length} đồ
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {positions.length > 0 && (
          <button
            onClick={handleClearBoard}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-900/30 text-red-400 hover:bg-red-900/50 text-xs font-semibold border border-red-900/40 transition-colors"
          >
            <Trash2 className="w-3 h-3" />
            <span>Xóa hết bàn</span>
          </button>
        )}
      </div>

      {/* ── Champion Picker (when empty hex is selected) ─────────────── */}
      {selectedEmptyHex && (
        <div className="bg-slate-900/70 border border-sky-800/60 rounded-xl p-4 space-y-3 animate-fadeIn">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-sky-400">
              Đặt Tướng vào Ô (Hàng {selectedEmptyHex.row + 1}, Cột {selectedEmptyHex.col + 1})
            </h4>
            <button
              onClick={() => setSelectedEmptyHex(null)}
              className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              value={champSearch}
              onChange={(e) => setChampSearch(e.target.value)}
              placeholder="Tìm tướng theo tên tiếng Việt hoặc ID..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500 transition-colors"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-1.5 max-h-[260px] overflow-y-auto scrollbar-thin">
            {filteredChampions.map((champ) => (
              <button
                key={champ.id}
                onClick={() => handlePlaceChampion(champ)}
                className="flex flex-col items-center gap-0.5 p-1 rounded-lg hover:bg-slate-800 transition-colors group"
                title={`${champ.name} (${champ.cost} Vàng)`}
              >
                <div
                  className="w-10 h-10 rounded-md overflow-hidden bg-slate-900 group-hover:scale-105 transition-transform"
                  style={{
                    border: `2px solid ${getCostBorderColor(champ.cost)}`,
                    boxShadow: `0 0 6px ${getCostBorderColor(champ.cost)}22`,
                  }}
                >
                  <Image
                    src={champ.icon_url}
                    alt={champ.name}
                    width={40}
                    height={40}
                    className="w-full h-full object-cover"
                    unoptimized
                  />
                </div>
                <span className="text-[10px] text-slate-400 group-hover:text-slate-200 truncate max-w-[54px]">
                  {champ.name}
                </span>
              </button>
            ))}
          </div>

          {filteredChampions.length === 0 && (
            <div className="text-center py-4 text-slate-500 text-sm">
              Không tìm thấy tướng &quot;{champSearch}&quot;
            </div>
          )}
        </div>
      )}

      {/* ── Item Assignment Panel (when placed champion is clicked) ─── */}
      {selectedPlacedHex && activeUnit && (() => {
        const champEntity = champions.find((c) => c.id === activeUnit.champion_id);
        const champName =
          champEntity?.name ||
          activeUnit.champion_id
            .replace(/^TFT\d+_/, '')
            .replace(/^DA_18_/, '')
            .replace(/^DA_/, '');

        return (
          <div className="bg-slate-900/80 border border-amber-500/40 rounded-xl p-4 space-y-4 animate-fadeIn">
            {/* Header of Active Unit */}
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-lg overflow-hidden bg-slate-950 shrink-0"
                  style={{
                    border: `2px solid ${getCostBorderColor(activeUnit.cost ?? 1)}`,
                  }}
                >
                  {activeUnit.icon_url ? (
                    <Image
                      src={activeUnit.icon_url}
                      alt={activeUnit.champion_id}
                      width={48}
                      height={48}
                      className="w-full h-full object-cover"
                      unoptimized
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs font-bold text-slate-300">
                      {activeUnit.champion_id.slice(0, 3)}
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-white">
                      {champName}
                    </h4>
                    <span className="text-[11px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded border border-slate-700">
                      Hàng {selectedPlacedHex.row + 1}, Cột {selectedPlacedHex.col + 1}
                    </span>
                  </div>
                  <p className="text-xs text-amber-300 mt-0.5">
                    Click vào trang bị bên dưới để gán (Tối đa 3 món). Click vào trang bị đã gán để gỡ.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setSelectedEmptyHex({
                      row: selectedPlacedHex.row,
                      col: selectedPlacedHex.col,
                    });
                    setSelectedPlacedHex(null);
                  }}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-900/30 text-sky-400 hover:bg-sky-900/50 text-xs font-semibold border border-sky-800/40 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Đổi tướng</span>
                </button>
                <button
                  onClick={() =>
                    handleRemoveChampion(selectedPlacedHex.row, selectedPlacedHex.col)
                  }
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-900/30 text-red-400 hover:bg-red-900/50 text-xs font-semibold border border-red-900/40 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa tướng</span>
                </button>
                <button
                  onClick={() => setSelectedPlacedHex(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

          {/* 3 Item Slots */}
          <div className="flex items-center gap-3 bg-slate-950/70 p-3 rounded-lg border border-slate-800">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Trang Bị ({activeUnit.items?.length ?? 0}/3):
            </span>

            <div className="flex items-center gap-2">
              {[0, 1, 2].map((slotIdx) => {
                const itemUrl = activeUnit.items?.[slotIdx];
                return (
                  <div
                    key={slotIdx}
                    className={`relative w-10 h-10 rounded-lg flex items-center justify-center border transition-all ${
                      itemUrl
                        ? 'border-amber-500/60 bg-slate-900 shadow-md group cursor-pointer'
                        : 'border-dashed border-slate-700 bg-slate-900/30'
                    }`}
                    onClick={() => {
                      if (itemUrl) handleRemoveItemFromUnit(slotIdx);
                    }}
                    title={itemUrl ? 'Click để gỡ trang bị' : 'Ô trang bị trống'}
                  >
                    {itemUrl ? (
                      <>
                        <Image
                          src={itemUrl}
                          alt="Equipped Item"
                          width={36}
                          height={36}
                          className="w-full h-full object-cover rounded-md p-0.5"
                          unoptimized
                        />
                        <div className="absolute inset-0 bg-red-900/80 rounded-md opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <X className="w-4 h-4 text-white" />
                        </div>
                      </>
                    ) : (
                      <Plus className="w-4 h-4 text-slate-600" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Item Selector Grid */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="text"
                value={itemSearch}
                onChange={(e) => setItemSearch(e.target.value)}
                placeholder="Tìm trang bị theo tên..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-colors"
              />
            </div>

            <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-1.5 max-h-[180px] overflow-y-auto scrollbar-thin p-1 bg-slate-950/40 rounded-lg">
              {filteredItems.map((item) => {
                const isEquipped = activeUnit.items?.includes(item.icon_url);
                const isFull = (activeUnit.items?.length ?? 0) >= 3;

                return (
                  <button
                    key={item.id}
                    disabled={isFull && !isEquipped}
                    onClick={() => handleAddItemToUnit(item)}
                    className={`flex flex-col items-center gap-0.5 p-1 rounded-lg transition-all group ${
                      isEquipped
                        ? 'bg-amber-500/20 border border-amber-500/40'
                        : isFull
                          ? 'opacity-30 cursor-not-allowed'
                          : 'hover:bg-slate-800'
                    }`}
                    title={item.name}
                  >
                    <div className="relative w-8 h-8 rounded border border-slate-700 bg-slate-900 overflow-hidden group-hover:scale-105 transition-transform">
                      <Image
                        src={item.icon_url}
                        alt={item.name}
                        width={32}
                        height={32}
                        className="w-full h-full object-cover"
                        unoptimized
                      />
                      {isEquipped && (
                        <div className="absolute top-0 right-0 bg-amber-500 rounded-bl p-0.5">
                          <Check className="w-2.5 h-2.5 text-slate-950" />
                        </div>
                      )}
                    </div>
                    <span className="text-[9px] text-slate-400 group-hover:text-slate-200 truncate max-w-[48px]">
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
