'use client';

import React, { useState, useMemo } from 'react';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { ItemMeta } from '@/lib/items';
import { Layers, Sparkles, ShieldAlert } from 'lucide-react';

interface CraftableItemsProps {
  items: ItemMeta[];
  benchLength: number;
}

export function CraftableItems({ items, benchLength }: CraftableItemsProps) {
  const [filter, setFilter] = useState<'all' | 'standard' | 'emblem'>('all');

  const standardItems = useMemo(
    () => items.filter((i) => i.category !== 'emblem'),
    [items]
  );
  const emblemItems = useMemo(
    () => items.filter((i) => i.category === 'emblem'),
    [items]
  );

  const displayedItems = useMemo(() => {
    if (filter === 'standard') return standardItems;
    if (filter === 'emblem') return emblemItems;
    return items;
  }, [filter, standardItems, emblemItems, items]);

  return (
    <div className="bg-[#11141D] border border-white/[0.08] rounded-lg p-4 space-y-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers size={14} className="text-sky-400" />
          <span className="text-xs font-bold text-slate-300 uppercase tracking-widest">
            Đồ Có Thể Ghép
          </span>
          {items.length > 0 && (
            <span className="text-[11px] font-mono tabular-nums text-sky-400 font-semibold px-1.5 py-0.5 rounded bg-sky-500/10 border border-sky-500/20">
              {items.length} món
            </span>
          )}
        </div>

        {/* Category Filter Pills (when items available) */}
        {items.length > 0 && (
          <div className="flex items-center gap-1 text-[10px]">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-2 py-0.5 rounded transition-all ${
                filter === 'all'
                  ? 'bg-sky-500/20 text-sky-300 font-bold border border-sky-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Tất cả ({items.length})
            </button>
            {standardItems.length > 0 && (
              <button
                type="button"
                onClick={() => setFilter('standard')}
                className={`px-2 py-0.5 rounded transition-all ${
                  filter === 'standard'
                    ? 'bg-sky-500/20 text-sky-300 font-bold border border-sky-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Trang bị ({standardItems.length})
              </button>
            )}
            {emblemItems.length > 0 && (
              <button
                type="button"
                onClick={() => setFilter('emblem')}
                className={`px-2 py-0.5 rounded transition-all ${
                  filter === 'emblem'
                    ? 'bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30'
                    : 'text-amber-400/80 hover:text-amber-300'
                }`}
              >
                Ấn Tộc/Hệ ({emblemItems.length})
              </button>
            )}
          </div>
        )}
      </div>

      {/* Content */}
      {benchLength === 0 ? (
        <div className="flex flex-col items-center justify-center h-28 text-center">
          <Layers size={22} className="text-slate-700 mb-2" />
          <p className="text-[11px] text-slate-500">
            Chọn các mảnh đồ trên băng ghế để tính toán công thức ghép
          </p>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-28 text-center">
          <p className="text-[11px] text-slate-400 font-medium">
            Chưa đủ cặp mảnh đồ để ghép thành trang bị hoàn chỉnh
          </p>
          <p className="text-[10px] text-slate-500 mt-1">
            Chọn thêm mảnh đồ vào băng ghế
          </p>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2.5 max-h-[220px] overflow-y-auto p-1">
          {displayedItems.map((item) => {
            const isEmblem = item.category === 'emblem';
            return (
              <div
                key={item.id}
                className={`group relative flex flex-col items-center gap-1 p-1.5 rounded-md border transition-all ${
                  isEmblem
                    ? 'bg-amber-950/20 border-amber-500/25 hover:border-amber-500/50 hover:bg-amber-950/30'
                    : 'bg-[#0D1017] border-white/[0.06] hover:border-sky-500/30 hover:bg-[#161B26]'
                }`}
              >
                {/* Emblem indicator badge */}
                {isEmblem && (
                  <span className="absolute -top-1.5 -right-1 text-[8px] font-black uppercase tracking-wider px-1 rounded bg-amber-500 text-slate-950 shadow-sm">
                    Ấn
                  </span>
                )}

                <ItemIcon item={item.id} size={36} showTooltip />

                <span className="text-[9px] font-medium text-slate-300 group-hover:text-white text-center max-w-[60px] leading-tight truncate transition-colors">
                  {item.name}
                </span>

                {item.recipe && (
                  <span className="text-[8px] text-slate-500 group-hover:text-slate-400 text-center leading-none">
                    {item.recipe[0].replace('Nước Mắt Nữ Thần', 'Nước Mắt')} +{' '}
                    {item.recipe[1].replace('Nước Mắt Nữ Thần', 'Nước Mắt')}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
