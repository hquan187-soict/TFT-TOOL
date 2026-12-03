'use client';

import React, { useMemo, useState } from 'react';
import { StaticEntity } from '@/types/tft';
import {
  TFT_ARTIFACT_ITEMS,
  TFT_BASE_COMPONENTS,
  TFT_EMBLEM_ITEMS,
  TFT_SPECIAL_ITEMS,
  TFT_STANDARD_ITEMS,
} from '@/lib/items';
import {
  SET19_EMBLEMS,
  SET19_REWORKED_ITEMS,
} from '@/lib/adapters/set19-ground-truth';
import {
  classifyItemRole,
  ConcreteItemRole,
  ITEM_ROLE_LABELS,
  ITEM_ROLE_ORDER,
  ItemRole,
} from '@/lib/items/item-roles';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { SET19_SPECIALS } from '@/lib/data/set19-specials';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import {
  ADIcon,
  APIcon,
  ArmorIcon,
  ASIcon,
  ManaIcon,
  RangeIcon,
} from '@/components/ui/StatIcons';
import { usePreferences } from '@/context/PreferencesContext';
import { AlertCircle, Search, ScrollText } from 'lucide-react';
import { ExtendedBuilderUnit } from './builder-utils';
import { cn } from '@/lib/utils';
import { canEquipBoardItem } from '@/lib/builder/board-objects';

interface ItemPickerProps {
  selectedUnit: ExtendedBuilderUnit | null;
  allItems?: StaticEntity[];
  activeSetId: string;
  onEquipItem: (itemId: string) => void;
}

type ItemArmoryCategory =
  | 'standard'
  | 'emblem'
  | 'artifact'
  | 'special'
  | 'component';
type SpecialSubFilter = 'all' | 'radiant' | 'support' | 'set19';

interface PickerItemTile {
  id: string;
  name: string;
  nameEn?: string;
  iconUrl: string;
  description?: string;
  category: ItemArmoryCategory;
  subType?: 'radiant' | 'support' | 'set19';
  descriptionEn?: string;
  isReworked?: boolean;
  role: ConcreteItemRole;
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

function renderRoleIcon(role: ItemRole, size = 11): React.ReactNode {
  switch (role) {
    case 'ad':
      return <ADIcon size={size} />;
    case 'ap':
      return <APIcon size={size} />;
    case 'tank':
      return <ArmorIcon size={size} />;
    case 'mana':
      return <ManaIcon size={size} />;
    case 'fighter':
      return <ASIcon size={size} />;
    case 'utility':
      return <RangeIcon size={size} />;
    case 'all':
    default:
      return null;
  }
}

export const ItemPicker: React.FC<ItemPickerProps> = ({
  selectedUnit,
  allItems = [],
  activeSetId,
  onEquipItem,
}) => {
  const { language, t } = usePreferences();
  const isEn = language === 'en';

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ItemArmoryCategory>('standard');
  const [roleFilter, setRoleFilter] = useState<ItemRole>('all');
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

  // Tab 1: All 36 craftable Set 19 items
  const standardList = useMemo<PickerItemTile[]>(() => {
    return Object.values(TFT_STANDARD_ITEMS).map((meta) => {
      const db = dbItemById.get(meta.id.toLowerCase());
      const isReworked = Boolean(SET19_REWORKED_ITEMS[meta.id]);
      const reworkMeta = SET19_REWORKED_ITEMS[meta.id];
      const id = db?.id || meta.id;
      const name = reworkMeta?.nameVi || db?.name || meta.name;
      const nameEn = reworkMeta?.nameEn || db?.name_en || db?.mechanics?.name_en;
      const description =
        reworkMeta?.descriptionVi || db?.mechanics?.desc_vi || meta.description;
      return {
        id,
        name,
        nameEn,
        iconUrl: meta.icon_url || db?.icon_url || '',
        description,
        category: 'standard',
        isReworked,
        role: classifyItemRole({ id, name, nameEn, description }),
      };
    });
  }, [dbItemById]);

  // Tab 2: 16 Set 19 Emblems + 3 Tactician items
  const emblemList = useMemo<PickerItemTile[]>(() => {
    const tiles: PickerItemTile[] = [];
    const seenIds = new Set<string>();

    for (const emb of SET19_EMBLEMS) {
      const db = dbItemById.get(emb.id.toLowerCase());
      const id = db?.id || emb.id;
      seenIds.add(id.toLowerCase());
      const name = db?.name || emb.name;
      const nameEn = db?.name_en || db?.mechanics?.name_en || emb.nameEn;
      const description = db?.mechanics?.desc_vi || emb.descriptionVi;
      tiles.push({
        id,
        name,
        nameEn,
        iconUrl: emb.iconUrl || db?.icon_url || '',
        description,
        category: 'emblem',
        role: 'utility',
      });
    }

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
        role: 'utility',
      });
    }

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
        role: 'utility',
      });
    }

    return tiles;
  }, [allItems, dbItemById]);

  // Tab 3: Ornn Artifacts
  const artifactList = useMemo<PickerItemTile[]>(() => {
    const seenIds = new Set<string>();
    const dbArtifacts: PickerItemTile[] = [];

    for (const item of allItems) {
      if (!item || item.entity_type !== 'item') continue;
      if (item.mechanics?.category !== 'artifact') continue;
      const lower = item.id.toLowerCase();
      if (seenIds.has(lower)) continue;
      seenIds.add(lower);
      const nameEn = item.name_en || item.mechanics?.name_en;
      const description = item.mechanics?.desc_vi || item.stats?.descriptionVi;
      dbArtifacts.push({
        id: item.id,
        name: item.name,
        nameEn,
        iconUrl: item.icon_url,
        description,
        category: 'artifact',
        role: classifyItemRole({
          id: item.id,
          name: item.name,
          nameEn,
          description,
        }),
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
      role: classifyItemRole({
        id: meta.id,
        name: meta.name,
        description: meta.description,
      }),
    }));
  }, [allItems]);

  // Tab 4: Radiant, Support & Set 19 Special Items
  const specialList = useMemo<PickerItemTile[]>(() => {
    const seenIds = new Set<string>();
    const dbSpecials: PickerItemTile[] = [];

    for (const item of allItems) {
      if (!item || item.entity_type !== 'item') continue;
      const cat =
        /prismatic.?crownguard/i.test(`${item.id} ${item.name_en || ''}`) ||
        /Vương Miện Hoàng Gia Lăng Kính/i.test(item.name)
          ? 'radiant'
          : item.mechanics?.category;
      if (cat !== 'radiant' && cat !== 'support') continue;
      const lower = item.id.toLowerCase();
      if (seenIds.has(lower)) continue;
      seenIds.add(lower);
      const nameEn = item.name_en || item.mechanics?.name_en;
      const description = item.mechanics?.desc_vi || item.stats?.descriptionVi;
      dbSpecials.push({
        id: item.id,
        name: item.name,
        nameEn,
        iconUrl: item.icon_url,
        description,
        category: 'special',
        subType: cat,
        role: classifyItemRole({
          id: item.id,
          name: item.name,
          nameEn,
          description,
          subType: cat,
        }),
      });
    }

    const set19Specials: PickerItemTile[] = SET19_SPECIALS.filter(
      (item) => item.group === 'equipable'
    ).map((item) => {
      const db = item.apiNameMatch
        ? dbItemById.get(item.apiNameMatch.toLowerCase())
        : undefined;
      return {
        id: item.id,
        name: item.nameVi,
        nameEn: item.nameEn,
        iconUrl:
          db?.icon_url && /\.png(?:\?|$)/i.test(db.icon_url)
            ? db.icon_url
            : '',
        description: item.descriptionVi,
        descriptionEn: item.descriptionEn,
        category: 'special',
        subType: 'set19',
        role: 'utility',
      };
    });

    const fallbackSpecials = Object.values(TFT_SPECIAL_ITEMS)
      .filter(
        (meta) =>
          !dbSpecials.some(
            (item) => item.id.toLowerCase() === meta.id.toLowerCase()
          )
      )
      .map((meta): PickerItemTile => {
        const subType = meta.id.toLowerCase().includes('support')
          ? 'support'
          : 'radiant';
        return {
          id: meta.id,
          name: meta.name,
          iconUrl: meta.icon_url,
          description: meta.description,
          category: 'special',
          subType,
          role: classifyItemRole({
            id: meta.id,
            name: meta.name,
            description: meta.description,
            subType,
          }),
        };
      });
    return [...dbSpecials, ...fallbackSpecials, ...set19Specials].sort(
      (a, b) => {
        if (a.subType !== b.subType) return a.subType === 'radiant' ? -1 : 1;
        return a.name.localeCompare(b.name, 'vi');
      }
    );
  }, [allItems, dbItemById]);

  // Tab 5: Base Components
  const componentList = useMemo<PickerItemTile[]>(() => {
    return TFT_BASE_COMPONENTS.map((comp) => {
      const prefixedId = `TFT_Item_${comp.id}`;
      const db =
        dbItemById.get(prefixedId.toLowerCase()) ??
        dbItemById.get(comp.id.toLowerCase());
      const id = db?.id || prefixedId;
      const name = db?.name || comp.name;
      const nameEn = db?.name_en || db?.mechanics?.name_en || comp.id;
      const description = db?.mechanics?.desc_vi || comp.description;
      return {
        id,
        name,
        nameEn,
        iconUrl: comp.iconUrl || db?.icon_url || '',
        description,
        category: 'component',
        role: classifyItemRole({ id, name, nameEn, description }),
      };
    });
  }, [dbItemById]);

  const radiantCount = useMemo(
    () => specialList.filter((i) => i.subType === 'radiant').length,
    [specialList]
  );
  const supportCount = useMemo(
    () => specialList.filter((i) => i.subType === 'support').length,
    [specialList]
  );
  const set19SpecialCount = useMemo(
    () => specialList.filter((i) => i.subType === 'set19').length,
    [specialList]
  );

  const CATEGORY_TABS: Array<{
    id: ItemArmoryCategory;
    label: string;
    count: number;
  }> = [
    {
      id: 'standard',
      label: isEn ? 'Craftable' : 'Trang bị ghép',
      count: standardList.length,
    },
    {
      id: 'emblem',
      label: isEn ? 'Emblems' : 'Ấn Tộc/Hệ',
      count: emblemList.length,
    },
    {
      id: 'artifact',
      label: isEn ? 'Artifacts' : 'Tạo tác',
      count: artifactList.length,
    },
    {
      id: 'special',
      label: isEn ? 'Special' : 'Đặc biệt',
      count: specialList.length,
    },
    {
      id: 'component',
      label: isEn ? 'Components' : 'Mảnh đồ',
      count: componentList.length,
    },
  ];

  const supportsRoleFilter =
    category === 'standard' ||
    category === 'artifact' ||
    category === 'special';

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
        if (specialFilter === 'set19') {
          return specialList.filter((i) => i.subType === 'set19');
        }
        return specialList;
      case 'component':
        return componentList;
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
    componentList,
  ]);

  const roleCounts = useMemo(() => {
    const counts = new Map<ConcreteItemRole, number>();
    for (const r of ITEM_ROLE_ORDER) counts.set(r, 0);
    for (const item of currentCategoryPool) {
      counts.set(item.role, (counts.get(item.role) ?? 0) + 1);
    }
    return counts;
  }, [currentCategoryPool]);

  const filteredItems = useMemo(() => {
    const qRaw = search.trim().toLowerCase();
    const applyRole = (items: PickerItemTile[]) =>
      supportsRoleFilter && roleFilter !== 'all'
        ? items.filter((item) => item.role === roleFilter)
        : items;

    if (!qRaw) return applyRole(currentCategoryPool);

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
        return (
          lower.includes(qRaw) || foldSearchText(lower).includes(qFolded)
        );
      });
    };

    const inCurrent = applyRole(currentCategoryPool).filter(matchesItem);
    if (inCurrent.length > 0) return inCurrent;

    const all = [
      ...standardList,
      ...emblemList,
      ...artifactList,
      ...specialList,
      ...componentList,
    ];
    return all.filter(matchesItem);
  }, [
    search,
    supportsRoleFilter,
    roleFilter,
    currentCategoryPool,
    standardList,
    emblemList,
    artifactList,
    specialList,
    componentList,
  ]);

  const groupedByRole = useMemo(() => {
    if (!supportsRoleFilter || roleFilter !== 'all' || search.trim() !== '') {
      return null;
    }
    const groups: Array<{ role: ConcreteItemRole; items: PickerItemTile[] }> =
      [];
    for (const role of ITEM_ROLE_ORDER) {
      const items = filteredItems.filter((item) => item.role === role);
      if (items.length > 0) {
        groups.push({ role, items });
      }
    }
    return groups;
  }, [supportsRoleFilter, roleFilter, search, filteredItems]);

  const handleDragStart = (e: React.DragEvent, item: PickerItemTile) => {
    e.dataTransfer.setData(
      'text/plain',
      JSON.stringify({ type: 'item', itemId: item.id })
    );
  };

  const isFullItems = (selectedUnit?.items?.length || 0) >= 3;

  const renderItemTile = (item: PickerItemTile) => {
    const incompatibleSelected = Boolean(
      selectedUnit && !canEquipBoardItem(item.id, selectedUnit, [selectedUnit], activeSetId)
    );
    return (
      <button
        key={item.id}
        type="button"
        draggable={!incompatibleSelected}
        onDragStart={(e) => handleDragStart(e, item)}
        onClick={() => onEquipItem(item.id)}
        disabled={incompatibleSelected}
        title={
          item.subType === 'set19'
            ? `${isEn ? item.nameEn : item.name}: ${
                isEn ? item.descriptionEn : item.description
              }`
            : item.subType
              ? `${isEn ? item.nameEn || item.name : item.name} · ${
                  item.subType
                }`
              : undefined
        }
        aria-label={
          item.subType === 'set19'
            ? `${isEn ? item.nameEn : item.name}: ${
                isEn ? item.descriptionEn : item.description
              }`
            : undefined
        }
        className="group relative flex flex-col items-center cursor-pointer p-1 rounded-sm bg-surface-container hover:bg-surface-high border border-hairline hover:border-[var(--text-muted)] transition-colors duration-100 select-none disabled:cursor-not-allowed disabled:opacity-35"
      >
        {item.isReworked && (
          <span
            className="absolute top-0.5 right-0.5 z-10 px-1 py-px rounded-sm bg-[var(--bg-elevated)] border border-[var(--text-muted)] tabular-nums text-micro font-bold leading-none text-on-surface"
            title={isEn ? 'Reworked in Set 19' : 'Làm lại Mùa 19'}
          >
            M19
          </span>
        )}

        {item.subType === 'set19' ? (
          item.iconUrl ? (
            <ItemIcon
              item={item.iconUrl}
              name={isEn && item.nameEn ? item.nameEn : item.name}
              size={28}
              showTooltip={false}
            />
          ) : (
            <span className="flex h-7 w-7 items-center justify-center rounded-sm border border-hairline-strong bg-surface-lowest text-on-surface">
              <ScrollText size={16} aria-hidden="true" />
            </span>
          )
        ) : (
          <EntityTrigger type="item" id={item.id} focusable={false}>
            <ItemIcon
              item={item.category === 'emblem' ? item.id : item.iconUrl || item.id}
              name={isEn && item.nameEn ? item.nameEn : item.name}
              size={28}
              showTooltip={false}
            />
          </EntityTrigger>
        )}

        <span className="text-caption font-medium text-on-surface-muted group-hover:text-on-surface truncate max-w-full text-center mt-0.5 leading-tight">
          {isEn && item.nameEn ? item.nameEn : item.name}
        </span>
      </button>
    );
  };

  return (
    <div className="w-full flex flex-col gap-2.5">
      {/* Header Row: Title + Quick Search */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-hairline">
        <h2 className="font-headline text-base font-bold text-on-surface">
          {t('builder_armory')}
        </h2>

        <div className="relative w-44 sm:w-48">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-subtle pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label={isEn ? 'Search items' : 'Tìm trang bị'}
            placeholder={
              isEn ? 'Search items, emblems...' : 'Tìm trang bị, ấn...'
            }
            className="w-full h-[30px] pl-7 pr-2 bg-surface-lowest border border-hairline-strong rounded-sm text-xs text-on-surface placeholder:text-on-surface-subtle focus:outline-none focus:border-[var(--text-muted)]"
          />
        </div>
      </div>

      {/* Sharp Underline Category Tabs */}
      <div className="flex items-center gap-3 overflow-x-auto border-b border-hairline scrollbar-none">
        {CATEGORY_TABS.map((tab) => {
          const isActive = category === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setCategory(tab.id);
                setSearch('');
                setRoleFilter('all');
              }}
              className={cn(
                'inline-flex items-center gap-1 pb-1.5 border-b-2 font-label text-xs font-semibold whitespace-nowrap transition-colors duration-100 cursor-pointer',
                isActive
                  ? 'border-[var(--text-muted)] text-on-surface'
                  : 'border-transparent text-on-surface-muted hover:text-on-surface'
              )}
            >
              <span>{tab.label}</span>
              <span className="tabular-nums text-caption text-on-surface-subtle">
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Role & Special Sub-Filter Strip */}
      {supportsRoleFilter && (
        <div className="flex items-center gap-1 flex-wrap">
          {(['all', ...ITEM_ROLE_ORDER] as const).map((role) => {
            const isActive = roleFilter === role;
            const roleCount =
              role === 'all'
                ? currentCategoryPool.length
                : roleCounts.get(role) ?? 0;
            if (role !== 'all' && roleCount === 0) return null;

            const label = isEn
              ? ITEM_ROLE_LABELS[role].shortEn
              : ITEM_ROLE_LABELS[role].shortVi;

            return (
              <button
                key={role}
                type="button"
                onClick={() => setRoleFilter(role)}
                className={cn(
                  'inline-flex items-center gap-1 h-6 px-2 rounded-sm text-caption font-semibold transition-colors duration-100 whitespace-nowrap cursor-pointer tabular-nums border',
                  isActive
                    ? 'bg-[var(--bg-elevated)] text-on-surface border-[var(--text-muted)]'
                    : 'bg-surface-low text-on-surface-muted border-hairline hover:text-on-surface hover:border-hairline-strong'
                )}
              >
                {renderRoleIcon(role, 11)}
                <span>{label}</span>
                <span className="tabular-nums text-caption text-on-surface-subtle">
                  {roleCount}
                </span>
              </button>
            );
          })}

          {category === 'special' && (
            <div className="flex items-center gap-1 pl-1.5 ml-auto border-l border-hairline">
              {(
                [
                  {
                    key: 'all',
                    label: isEn ? 'All' : 'Tất cả',
                    count: specialList.length,
                  },
                  {
                    key: 'radiant',
                    label: isEn ? 'Radiant' : 'Ánh sáng',
                    count: radiantCount,
                  },
                  {
                    key: 'support',
                    label: isEn ? 'Support' : 'Hỗ trợ',
                    count: supportCount,
                  },
                  {
                    key: 'set19',
                    label: t('board_special_item'),
                    count: set19SpecialCount,
                  },
                ] as const
              ).map((sub) => {
                const active = specialFilter === sub.key;
                return (
                  <button
                    key={sub.key}
                    type="button"
                    onClick={() => {
                      setSpecialFilter(sub.key);
                      setRoleFilter('all');
                    }}
                    className={cn(
                      'h-6 px-1.5 rounded-sm tabular-nums text-caption font-semibold transition-colors duration-100 cursor-pointer border',
                      active
                        ? 'bg-secondary-container text-on-secondary-container border-secondary'
                        : 'bg-surface-low text-on-surface-subtle border-hairline hover:text-on-surface'
                    )}
                  >
                    {sub.label} ({sub.count})
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Selected Unit Equipping Context Strip */}
      <div className="px-2.5 py-1 rounded-sm bg-surface-low border border-hairline text-caption flex items-center justify-between gap-2">
        {selectedUnit ? (
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
            <span className="text-on-surface-muted">
              {isEn ? 'Target:' : 'Lắp cho:'}
            </span>
            <span className="font-headline font-bold text-on-surface truncate">
              {selectedUnit.name}
            </span>
            <span className="tabular-nums text-caption text-on-surface-subtle">
              ({selectedUnit.items?.length || 0}/3)
            </span>
            {isFullItems && (
              <span className="tabular-nums text-caption font-semibold px-1.5 py-px rounded-sm bg-secondary-container border border-secondary text-on-secondary-container">
                {isEn ? '3/3 Full' : 'Đã đủ 3 đồ'}
              </span>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-on-surface-muted truncate">
            <AlertCircle className="w-3 h-3 text-on-surface shrink-0" />
            <span className="truncate">
              {isEn
                ? 'Select a unit on board or drag an item onto a hex.'
                : 'Chọn tướng trên bàn cờ hoặc kéo trang bị thả vào ô.'}
            </span>
          </div>
        )}
      </div>

      {/* Items Display: Role-Grouped Hairline Sections OR Flat Grid */}
      {groupedByRole ? (
        <div className="max-h-[228px] overflow-y-auto pr-1 divide-y divide-hairline">
          {groupedByRole.map((group) => (
            <div
              key={group.role}
              className="py-2 first:pt-0.5 last:pb-0.5 space-y-1.5"
            >
              <div className="flex items-center justify-between px-0.5">
                <div className="inline-flex items-center gap-1.5">
                  {renderRoleIcon(group.role, 11)}
                  <span className="text-caption font-semibold text-on-surface-muted">
                    {isEn
                      ? ITEM_ROLE_LABELS[group.role].en
                      : ITEM_ROLE_LABELS[group.role].vi}
                  </span>
                </div>
                <span className="tabular-nums text-caption text-on-surface-subtle">
                  {group.items.length}
                </span>
              </div>
              <div className="grid grid-cols-5 sm:grid-cols-7 lg:grid-cols-6 xl:grid-cols-7 gap-1.5">
                {group.items.map(renderItemTile)}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-5 sm:grid-cols-7 lg:grid-cols-6 xl:grid-cols-7 gap-1.5 max-h-[228px] overflow-y-auto pr-1">
          {filteredItems.map(renderItemTile)}
        </div>
      )}

      {filteredItems.length === 0 && (
        <div className="text-center py-6 bg-surface-low border border-hairline rounded-sm text-on-surface-subtle text-xs">
          {isEn
            ? 'No matching items found.'
            : 'Không tìm thấy trang bị phù hợp.'}
        </div>
      )}
    </div>
  );
};
