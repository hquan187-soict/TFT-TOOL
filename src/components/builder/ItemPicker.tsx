'use client';

import React, { useState, useMemo } from 'react';
import {
  TFT_STANDARD_ITEMS,
  TFT_EMBLEM_ITEMS,
  TFT_ARTIFACT_ITEMS,
  TFT_SPECIAL_ITEMS,
  ItemMeta,
} from '@/lib/items';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { Search, AlertCircle, Shield, Sparkles, Sword, Wrench } from 'lucide-react';
import { BuilderHexUnit } from '@/lib/builder-codec';

interface ItemPickerProps {
  selectedUnit: BuilderHexUnit | null;
  onEquipItem: (itemId: string) => void;
}

type ItemArmoryCategory = 'standard' | 'emblem' | 'artifact' | 'special';

export const ItemPicker: React.FC<ItemPickerProps> = ({
  selectedUnit,
  onEquipItem,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ItemArmoryCategory>('standard');

  const standardList = useMemo(() => Object.values(TFT_STANDARD_ITEMS), []);
  const emblemList = useMemo(() => Object.values(TFT_EMBLEM_ITEMS), []);
  const artifactList = useMemo(() => Object.values(TFT_ARTIFACT_ITEMS), []);
  const specialList = useMemo(() => Object.values(TFT_SPECIAL_ITEMS), []);

  const CATEGORY_TABS: Array<{
    id: ItemArmoryCategory;
    label: string;
    count: number;
    icon: React.ReactNode;
  }> = [
    {
      id: 'standard',
      label: 'Trang Bị Ghép',
      count: standardList.length,
      icon: <Sword className="w-3 h-3 text-sky-700 dark:text-sky-400" />,
    },
    {
      id: 'emblem',
      label: 'Ấn Tộc/Hệ',
      count: emblemList.length,
      icon: <Shield className="w-3 h-3 text-amber-800 dark:text-amber-400" />,
    },
    {
      id: 'artifact',
      label: 'Tạo Tác (Ornn)',
      count: artifactList.length,
      icon: <Wrench className="w-3 h-3 text-emerald-800 dark:text-emerald-400" />,
    },
    {
      id: 'special',
      label: 'Trang Bị Đặc Biệt',
      count: specialList.length,
      icon: <Sparkles className="w-3 h-3 text-purple-700 dark:text-purple-400" />,
    },
  ];

  const currentCategoryPool = useMemo(() => {
    switch (category) {
      case 'standard':
        return standardList;
      case 'emblem':
        return emblemList;
      case 'artifact':
        return artifactList;
      case 'special':
        return specialList;
      default:
        return standardList;
    }
  }, [category, standardList, emblemList, artifactList, specialList]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return currentCategoryPool;

    // When searching, match across the current category first, or across all if not found
    const matchesInCurrent = currentCategoryPool.filter((item) => {
      const matchesName = item.name.toLowerCase().includes(q);
      const matchesDesc = item.description?.toLowerCase().includes(q);
      return matchesName || matchesDesc;
    });

    if (matchesInCurrent.length > 0) return matchesInCurrent;

    // Global search across all armories if 0 matches in current tab
    const all = [...standardList, ...emblemList, ...artifactList, ...specialList];
    return all.filter((item) => {
      const matchesName = item.name.toLowerCase().includes(q);
      const matchesDesc = item.description?.toLowerCase().includes(q);
      return matchesName || matchesDesc;
    });
  }, [search, currentCategoryPool, standardList, emblemList, artifactList, specialList]);

  const handleDragStart = (e: React.DragEvent, item: ItemMeta) => {
    e.dataTransfer.setData(
      'text/plain',
      JSON.stringify({ type: 'item', itemId: item.id })
    );
  };

  const isFullItems = (selectedUnit?.items?.length || 0) >= 3;

  return (
    <div className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-3 sm:p-4 space-y-3">
      {/* Target Unit Status Bar & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-xs">
        {selectedUnit ? (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[var(--text-muted)]">Lắp trang bị cho:</span>
            <span className="font-bold text-[var(--accent-primary)]">{selectedUnit.name}</span>
            <span className="text-[11px] text-[var(--text-muted)] font-mono tabular-nums">
              ({selectedUnit.items?.length || 0}/3)
            </span>
            {isFullItems && (
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--tier-a-bg)] border border-[var(--border-subtle)]" style={{ color: 'var(--tier-a)' }}>
                Đã đủ 3 trang bị
              </span>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-[var(--text-secondary)] text-xs">
            <AlertCircle className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
            <span>Nhấp vào tướng trên bàn cờ hoặc kéo thả trang bị vào ô tướng.</span>
          </div>
        )}

        {/* Quick Search */}
        <div className="relative w-full sm:w-48 shrink-0">
          <Search className="w-3.5 h-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm trang bị, ấn tộc/hệ..."
            className="w-full h-7 pl-7 pr-2 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded text-[11px] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
          />
        </div>
      </div>

      {/* 4 Categorized Armory Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
        {CATEGORY_TABS.map((tab) => {
          const isActive = category === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setCategory(tab.id);
                setSearch('');
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/40'
                  : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              <span className="text-[10px] font-mono opacity-70 tabular-nums">({tab.count})</span>
            </button>
          );
        })}
      </div>

      {/* Items Grid */}
      <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-1.5 max-h-[170px] overflow-y-auto p-1 scrollbar-thin">
        {filteredItems.map((item) => (
          <div
            key={item.id}
            draggable
            onDragStart={(e) => handleDragStart(e, item)}
            onClick={() => onEquipItem(item.id)}
            className="group relative flex flex-col items-center cursor-pointer p-1 rounded bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] transition-all select-none"
            title={`${item.name} — Nhấp hoặc kéo thả để lắp vào tướng`}
          >
            <ItemIcon
              item={item.id}
              size={28}
              showTooltip={true}
              className="group-hover:scale-110 transition-transform"
            />
            <span className="text-[9px] font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] truncate max-w-full text-center mt-0.5 leading-tight">
              {item.name}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
