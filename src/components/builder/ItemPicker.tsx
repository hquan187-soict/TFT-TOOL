'use client';

import React, { useState, useMemo } from 'react';
import { StaticEntity } from '@/types/tft';
import {
  TFT_STANDARD_ITEMS,
  TFT_EMBLEM_ITEMS,
  TFT_ARTIFACT_ITEMS,
  TFT_SPECIAL_ITEMS,
} from '@/lib/items';
import {
  SET19_EMBLEMS,
  SET19_REWORKED_ITEMS,
} from '@/lib/adapters/set19-ground-truth';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { Search, AlertCircle, Shield, Sparkles, Sword, Wrench } from 'lucide-react';
import { ExtendedBuilderUnit } from './builder-utils';

interface ItemPickerProps {
  selectedUnit: ExtendedBuilderUnit | null;
  allItems?: StaticEntity[];
  onEquipItem: (itemId: string) => void;
}

type ItemArmoryCategory = 'standard' | 'emblem' | 'artifact' | 'special';
type SpecialSubFilter = 'all' | 'radiant' | 'support';

interface PickerItemTile {
  id: string;
  name: string;
  nameEn?: string;
  iconUrl: string;
  description?: string;
  category: ItemArmoryCategory;
  subType?: 'radiant' | 'support';
  isReworked?: boolean;
}

function foldSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

const TACTICIAN_FALLBACK_KEYS = new Set<string>([
  'tacticians_crown',
  'tacticians_cape',
  'tacticians_shield',
]);

export const ItemPicker: React.FC<ItemPickerProps> = ({
  selectedUnit,
  allItems = [],
  onEquipItem,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ItemArmoryCategory>('standard');
  const [specialFilter, setSpecialFilter] = useState<SpecialSubFilter>('all');

  // Index live DB items by lowercased ID for enrichment
  const dbItemById = useMemo(() => {
    const map = new Map<string, StaticEntity>();
    for (const item of allItems) {
      if (!item || item.entity_type !== 'item' || !item.id) continue;
      if (/^(?:da_18_|da_|tft18_)/i.test(item.id)) continue;
      map.set(item.id.toLowerCase(), item);
    }
    return map;
  }, [allItems]);

  // Tab 1: All 36 craftable Set 19 items (marking Crownguard, Rabadon, Blue Buff with M19)
  const standardList = useMemo<PickerItemTile[]>(() => {
    return Object.values(TFT_STANDARD_ITEMS).map((meta) => {
      const db = dbItemById.get(meta.id.toLowerCase());
      const isReworked = Boolean(SET19_REWORKED_ITEMS[meta.id]);
      const reworkMeta = SET19_REWORKED_ITEMS[meta.id];
      return {
        id: db?.id || meta.id,
        name: reworkMeta?.nameVi || db?.name || meta.name,
        nameEn: reworkMeta?.nameEn || db?.name_en || db?.mechanics?.name_en,
        iconUrl: meta.icon_url || db?.icon_url || '',
        description:
          reworkMeta?.descriptionVi ||
          db?.mechanics?.desc_vi ||
          meta.description,
        category: 'standard',
        isReworked,
      };
    });
  }, [dbItemById]);

  // Tab 2: 16 Set 19 Emblems (merged with live DB category === 'emblem') + 3 Tactician items
  const emblemList = useMemo<PickerItemTile[]>(() => {
    const tiles: PickerItemTile[] = [];
    const seenIds = new Set<string>();

    for (const emb of SET19_EMBLEMS) {
      const db = dbItemById.get(emb.id.toLowerCase());
      const id = db?.id || emb.id;
      seenIds.add(id.toLowerCase());
      tiles.push({
        id,
        name: db?.name || emb.name,
        nameEn: db?.name_en || db?.mechanics?.name_en || emb.nameEn,
        iconUrl: emb.iconUrl || db?.icon_url || '',
        description: db?.mechanics?.desc_vi || emb.descriptionVi,
        category: 'emblem',
      });
    }

    // Add any extra live Set 19 emblem rows if present
    for (const item of allItems) {
      if (!item || item.entity_type !== 'item') continue;
      if (/^(?:da_18_|da_|tft18_)/i.test(item.id)) continue;
      if (item.mechanics?.category !== 'emblem') continue;
      if (seenIds.has(item.id.toLowerCase())) continue;
      seenIds.add(item.id.toLowerCase());
      tiles.push({
        id: item.id,
        name: item.name,
        nameEn: item.name_en || item.mechanics?.name_en,
        iconUrl: item.icon_url,
        description: item.mechanics?.desc_vi || item.stats?.descriptionVi,
        category: 'emblem',
      });
    }

    // Append 3 Tactician items (Crown / Cape / Shield)
    for (const key of TACTICIAN_FALLBACK_KEYS) {
      const tact = TFT_EMBLEM_ITEMS[key];
      if (!tact) continue;
      const db = dbItemById.get(tact.id.toLowerCase());
      const id = db?.id || tact.id;
      if (seenIds.has(id.toLowerCase())) continue;
      seenIds.add(id.toLowerCase());
      tiles.push({
        id,
        name: db?.name || tact.name,
        nameEn: db?.name_en || db?.mechanics?.name_en,
        iconUrl: tact.icon_url || db?.icon_url || '',
        description: db?.mechanics?.desc_vi || tact.description,
        category: 'emblem',
      });
    }

    return tiles;
  }, [allItems, dbItemById]);

  // Tab 3: Active Set 19 Ornn Artifacts from DB (`category === 'artifact'`), fallback to static pool
  const artifactList = useMemo<PickerItemTile[]>(() => {
    const seenIds = new Set<string>();
    const dbArtifacts: PickerItemTile[] = [];

    for (const item of allItems) {
      if (!item || item.entity_type !== 'item') continue;
      if (item.mechanics?.category !== 'artifact') continue;
      const lower = item.id.toLowerCase();
      if (seenIds.has(lower)) continue;
      seenIds.add(lower);
      dbArtifacts.push({
        id: item.id,
        name: item.name,
        nameEn: item.name_en || item.mechanics?.name_en,
        iconUrl: item.icon_url,
        description: item.mechanics?.desc_vi || item.stats?.descriptionVi,
        category: 'artifact',
      });
    }

    if (dbArtifacts.length > 0) {
      return dbArtifacts.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    }

    return Object.values(TFT_ARTIFACT_ITEMS).map((meta) => ({
      id: meta.id,
      name: meta.name,
      iconUrl: meta.icon_url,
      description: meta.description,
      category: 'artifact',
    }));
  }, [allItems]);

  // Tab 4: Active Set 19 Radiant & Support Items from DB, fallback to static pool
  const specialList = useMemo<PickerItemTile[]>(() => {
    const seenIds = new Set<string>();
    const dbSpecials: PickerItemTile[] = [];

    for (const item of allItems) {
      if (!item || item.entity_type !== 'item') continue;
      const cat = item.mechanics?.category;
      if (cat !== 'radiant' && cat !== 'support') continue;
      const lower = item.id.toLowerCase();
      if (seenIds.has(lower)) continue;
      seenIds.add(lower);
      dbSpecials.push({
        id: item.id,
        name: item.name,
        nameEn: item.name_en || item.mechanics?.name_en,
        iconUrl: item.icon_url,
        description: item.mechanics?.desc_vi || item.stats?.descriptionVi,
        category: 'special',
        subType: cat,
      });
    }

    if (dbSpecials.length > 0) {
      return dbSpecials.sort((a, b) => {
        if (a.subType !== b.subType) return a.subType === 'radiant' ? -1 : 1;
        return a.name.localeCompare(b.name, 'vi');
      });
    }

    return Object.values(TFT_SPECIAL_ITEMS).map((meta) => ({
      id: meta.id,
      name: meta.name,
      iconUrl: meta.icon_url,
      description: meta.description,
      category: 'special',
      subType: meta.id.toLowerCase().includes('support') ? 'support' : 'radiant',
    }));
  }, [allItems]);

  const radiantCount = useMemo(
    () => specialList.filter((i) => i.subType === 'radiant').length,
    [specialList]
  );
  const supportCount = useMemo(
    () => specialList.filter((i) => i.subType === 'support').length,
    [specialList]
  );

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
      icon: <Sword className="w-3 h-3 text-[var(--accent-primary)]" />,
    },
    {
      id: 'emblem',
      label: 'Ấn Tộc/Hệ',
      count: emblemList.length,
      icon: <Shield className="w-3 h-3" style={{ color: 'var(--tier-b)' }} />,
    },
    {
      id: 'artifact',
      label: 'Tạo Tác (Ornn)',
      count: artifactList.length,
      icon: <Wrench className="w-3 h-3" style={{ color: 'var(--tier-c)' }} />,
    },
    {
      id: 'special',
      label: 'Trang Bị Đặc Biệt',
      count: specialList.length,
      icon: <Sparkles className="w-3 h-3" style={{ color: 'var(--tier-a)' }} />,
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
        if (specialFilter === 'radiant') {
          return specialList.filter((i) => i.subType === 'radiant');
        }
        if (specialFilter === 'support') {
          return specialList.filter((i) => i.subType === 'support');
        }
        return specialList;
      default:
        return standardList;
    }
  }, [
    category,
    specialFilter,
    standardList,
    emblemList,
    artifactList,
    specialList,
  ]);

  const filteredItems = useMemo(() => {
    const qRaw = search.trim().toLowerCase();
    if (!qRaw) return currentCategoryPool;

    const qFolded = foldSearchText(search.trim());
    const matchesItem = (item: PickerItemTile) => {
      const haystacks = [
        item.name,
        item.nameEn || '',
        item.id,
        item.description || '',
      ];
      return haystacks.some((h) => {
        const lower = h.toLowerCase();
        return lower.includes(qRaw) || foldSearchText(lower).includes(qFolded);
      });
    };

    const inCurrent = currentCategoryPool.filter(matchesItem);
    if (inCurrent.length > 0) return inCurrent;

    const all = [
      ...standardList,
      ...emblemList,
      ...artifactList,
      ...specialList,
    ];
    return all.filter(matchesItem);
  }, [
    search,
    currentCategoryPool,
    standardList,
    emblemList,
    artifactList,
    specialList,
  ]);

  const handleDragStart = (e: React.DragEvent, item: PickerItemTile) => {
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
            <span className="font-bold text-[var(--accent-primary)]">
              {selectedUnit.name}
            </span>
            <span className="text-[11px] text-[var(--text-muted)] font-mono tabular-nums">
              ({selectedUnit.items?.length || 0}/3)
            </span>
            {isFullItems && (
              <span
                className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--tier-a-bg)] border border-[var(--border-subtle)]"
                style={{ color: 'var(--tier-a)' }}
              >
                Đã đủ 3 trang bị
              </span>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-[var(--text-secondary)] text-xs">
            <AlertCircle className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
            <span>
              Nhấp vào tướng trên bàn cờ hoặc kéo thả trang bị vào ô tướng.
            </span>
          </div>
        )}

        {/* Quick Search */}
        <div className="relative w-full sm:w-52 shrink-0">
          <Search className="w-3.5 h-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm trang bị, ấn, tạo tác..."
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
              <span className="text-[10px] font-mono opacity-70 tabular-nums">
                ({tab.count})
              </span>
            </button>
          );
        })}
      </div>

      {/* Special Sub-Filter Pills (Tất cả / Ánh Sáng / Hỗ Trợ) */}
      {category === 'special' && (
        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              { key: 'all', label: 'Tất cả', count: specialList.length },
              { key: 'radiant', label: 'Ánh Sáng', count: radiantCount },
              { key: 'support', label: 'Hỗ Trợ', count: supportCount },
            ] as const
          ).map((sub) => {
            const active = specialFilter === sub.key;
            return (
              <button
                key={sub.key}
                type="button"
                onClick={() => setSpecialFilter(sub.key)}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors tabular-nums ${
                  active
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/40'
                    : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                {sub.label} ({sub.count})
              </button>
            );
          })}
        </div>
      )}

      {/* Items Grid */}
      <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-1.5 max-h-[210px] overflow-y-auto p-1 scrollbar-thin">
        {filteredItems.map((item) => (
          <button
            key={item.id}
            type="button"
            draggable
            onDragStart={(e) => handleDragStart(e, item)}
            onClick={() => onEquipItem(item.id)}
            className="group relative flex flex-col items-center cursor-pointer p-1 rounded bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] transition-all select-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-primary)]"
          >
            {item.isReworked && (
              <span
                className="absolute top-0.5 right-0.5 z-10 px-1 py-[1px] rounded bg-[var(--accent-subtle)] border border-[var(--accent-primary)]/40 text-[7px] font-black leading-none text-[var(--accent-primary)]"
                title="Làm lại Mùa 19"
              >
                M19
              </span>
            )}

            <EntityTrigger type="item" id={item.id} focusable={false}>
              <ItemIcon
                item={item.category === 'emblem' ? item.id : item.iconUrl || item.id}
                name={item.name}
                size={28}
                showTooltip={false}
                className="group-hover:scale-110 transition-transform"
              />
            </EntityTrigger>

            <span className="text-[9px] font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] truncate max-w-full text-center mt-0.5 leading-tight">
              {item.name}
            </span>
          </button>
        ))}
      </div>

      {filteredItems.length === 0 && (
        <div className="text-center py-6 text-[var(--text-muted)] text-xs">
          Không tìm thấy trang bị phù hợp.
        </div>
      )}
    </div>
  );
};
