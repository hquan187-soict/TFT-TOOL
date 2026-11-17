'use client';

import React, { useState, useMemo } from 'react';
import { TFT_STANDARD_ITEMS, ItemMeta } from '@/lib/items';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { Search, Sparkles, AlertCircle } from 'lucide-react';
import { BuilderHexUnit } from '@/lib/builder-codec';

interface ItemPickerProps {
  selectedUnit: BuilderHexUnit | null;
  onEquipItem: (itemId: string) => void;
}

export const ItemPicker: React.FC<ItemPickerProps> = ({
  selectedUnit,
  onEquipItem,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | 'ad' | 'ap' | 'tank' | 'util'>('all');

  const allItems: ItemMeta[] = useMemo(() => {
    return Object.values(TFT_STANDARD_ITEMS);
  }, []);

  const filteredItems = useMemo(() => {
    return allItems.filter((item) => {
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matchesName = item.name.toLowerCase().includes(q);
        const matchesDesc = item.description?.toLowerCase().includes(q);
        if (!matchesName && !matchesDesc) return false;
      }
      return true;
    });
  }, [allItems, search]);

  const handleDragStart = (e: React.DragEvent, item: ItemMeta) => {
    e.dataTransfer.setData(
      'text/plain',
      JSON.stringify({ type: 'item', itemId: item.id })
    );
  };

  const isFullItems = (selectedUnit?.items?.length || 0) >= 3;

  return (
    <div className="w-full bg-[#11141D] border border-white/[0.08] rounded-lg p-3 sm:p-4 space-y-3">
      {/* Target Unit Status Bar */}
      <div className="flex items-center justify-between gap-2 p-2 rounded bg-[#090B10] border border-white/[0.06] text-xs">
        {selectedUnit ? (
          <div className="flex items-center gap-2">
            <span className="text-slate-400">Lắp trang bị cho:</span>
            <span className="font-bold text-sky-300">{selectedUnit.name}</span>
            <span className="text-[11px] text-slate-500 font-mono">
              ({selectedUnit.items?.length || 0}/3)
            </span>
            {isFullItems && (
              <span className="text-[10px] text-amber-400 font-semibold">
                (Đã đủ 3 trang bị)
              </span>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-slate-400 text-xs">
            <AlertCircle className="w-3.5 h-3.5 text-sky-400" />
            <span>Nhấp vào tướng trên bàn cờ hoặc kéo thả trang bị vào ô tướng.</span>
          </div>
        )}

        {/* Quick Search */}
        <div className="relative w-36 sm:w-44 shrink-0">
          <Search className="w-3.5 h-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm trang bị..."
            className="w-full h-7 pl-7 pr-2 bg-[#11141D] border border-white/[0.08] rounded text-[11px] text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500/50"
          />
        </div>
      </div>

      {/* Items Grid */}
      <div className="grid grid-cols-7 sm:grid-cols-9 md:grid-cols-11 lg:grid-cols-13 gap-1.5 max-h-[160px] overflow-y-auto p-1">
        {filteredItems.map((item) => (
          <div
            key={item.id}
            draggable
            onDragStart={(e) => handleDragStart(e, item)}
            onClick={() => onEquipItem(item.id)}
            className="group relative flex flex-col items-center cursor-pointer p-1 rounded bg-[#090B10] hover:bg-[#141824] border border-white/[0.06] hover:border-white/[0.18] transition-all"
            title={`${item.name} — Nhấp để lắp cho tướng đang chọn`}
          >
            <ItemIcon
              item={item.id}
              size={28}
              showTooltip={true}
              className="group-hover:scale-110 transition-transform"
            />
            <span className="text-[9px] font-medium text-slate-400 group-hover:text-slate-200 truncate max-w-full text-center mt-0.5">
              {item.name}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
