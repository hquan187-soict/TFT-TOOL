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
    <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-4 space-y-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers size={14} className="text-[var(--accent-primary)]" />
          <span className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-widest">
            Đồ Có Thể Ghép
          </span>
          {items.length > 0 && (
            <span className="text-[11px] font-mono tabular-nums text-[var(--accent-primary)] font-semibold px-1.5 py-0.5 rounded bg-[var(--accent-subtle)] border border-[var(--border-subtle)]">
              {items.length} món
            </span>
          )}
        </div>

        {/* Category Filter Pills (when items available) */}
        {items.length > 0 && (
          <div className="flex items-center gap-1 text-[10px] tabular-nums">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-2 py-0.5 rounded transition-colors ${
                filter === 'all'
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] font-bold border border-[var(--accent-primary)]/35'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Tất cả ({items.length})
            </button>
            {standardItems.length > 0 && (
              <button
                type="button"
                onClick={() => setFilter('standard')}
                className={`px-2 py-0.5 rounded transition-colors ${
                  filter === 'standard'
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] font-bold border border-[var(--accent-primary)]/35'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Trang bị ({standardItems.length})
              </button>
            )}
            {emblemItems.length > 0 && (
              <button
                type="button"
                onClick={() => setFilter('emblem')}
                className={`px-2 py-0.5 rounded transition-colors ${
                  filter === 'emblem'
                    ? 'bg-[var(--tier-a-bg)] font-bold border border-[var(--border-strong)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                style={filter === 'emblem' ? { color: 'var(--tier-a)' } : undefined}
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
          <Layers size={22} className="text-[var(--text-muted)] opacity-50 mb-2" />
          <p className="text-[11px] text-[var(--text-muted)]">
            Chọn các mảnh đồ trên băng ghế để tính toán công thức ghép
          </p>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-28 text-center">
          <p className="text-[11px] text-[var(--text-secondary)] font-medium">
            Chưa đủ cặp mảnh đồ để ghép thành trang bị hoàn chỉnh
          </p>
          <p className="text-[10px] text-[var(--text-muted)] mt-1">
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
                className={`group relative flex flex-col items-center gap-1 p-1.5 rounded-md border transition-colors ${
                  isEmblem
                    ? 'bg-[var(--tier-a-bg)] border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
                    : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] hover:border-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                {/* Emblem indicator badge */}
                {isEmblem && (
                  <span
                    className="absolute -top-1.5 -right-1 text-[8px] font-black uppercase tracking-wider px-1 rounded text-neutral-950 shadow-xs"
                    style={{ backgroundColor: 'var(--tier-a)' }}
                  >
                    Ấn
                  </span>
                )}

                <ItemIcon item={item.id} size={36} showTooltip />

                <span className="text-[9px] font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] text-center max-w-[60px] leading-tight truncate transition-colors">
                  {item.name}
                </span>

                {item.recipe && (
                  <span className="text-[8px] text-[var(--text-muted)] text-center leading-none">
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
