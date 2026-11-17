'use client';

import React from 'react';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { ItemMeta } from '@/lib/items';
import { Layers } from 'lucide-react';

interface CraftableItemsProps {
  items: ItemMeta[];
  benchLength: number;
}

export function CraftableItems({ items, benchLength }: CraftableItemsProps) {
  return (
    <div className="bg-[#11141D] border border-white/[0.08] rounded-lg p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Layers size={14} className="text-sky-400" />
          <span className="text-xs font-bold text-slate-300 uppercase tracking-widest">
            Đồ Có Thể Ghép
          </span>
        </div>
        {items.length > 0 && (
          <span className="text-[11px] font-mono tabular-nums text-sky-400 font-semibold">
            {items.length} món
          </span>
        )}
      </div>

      {/* Content */}
      {benchLength === 0 ? (
        <div className="flex flex-col items-center justify-center h-24 text-center">
          <Layers size={22} className="text-slate-700 mb-2" />
          <p className="text-[11px] text-slate-600">
            Chọn mảnh đồ để xem đồ có thể ghép
          </p>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-24 text-center">
          <p className="text-[11px] text-slate-500">
            Chưa đủ mảnh để ghép đồ hoàn chỉnh
          </p>
          <p className="text-[10px] text-slate-600 mt-1">
            Thêm mảnh đồ vào băng ghế
          </p>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="group flex flex-col items-center gap-1.5 cursor-default"
            >
              <ItemIcon
                item={item.id}
                size={36}
                showTooltip
              />
              <span className="text-[9px] font-medium text-slate-400 group-hover:text-slate-200 text-center max-w-[52px] leading-tight transition-colors">
                {item.name}
              </span>
              {item.recipe && (
                <span className="text-[8px] text-amber-500/70 text-center">
                  {item.recipe[0].replace('Nước Mắt Nữ Thần', 'Nước Mắt')} +{' '}
                  {item.recipe[1].replace('Nước Mắt Nữ Thần', 'Nước Mắt')}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
