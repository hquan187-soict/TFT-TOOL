'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';
import type { BoardUnit, BuilderSpecialState, ItemCategory, StaticEntity } from '@/types/tft';
import { usePreferences } from '@/context/PreferencesContext';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { canEquipBoardItem, isBoardItemAvailable } from '@/lib/builder/board-objects';
import { classifyItemRole, ITEM_ROLE_LABELS, ITEM_ROLE_ORDER, type ItemRole } from '@/lib/items/item-roles';
import { previousEquipmentName } from '@/lib/data/catalog/equipment';
import { matchesCatalogSearch } from '@/components/database/catalog-search';

const categories: Array<{ id: ItemCategory; vi: string; en: string }> = [
  { id: 'craftable', vi: 'Hoàn chỉnh', en: 'Completed' },
  { id: 'emblem', vi: 'Ấn tộc hệ', en: 'Emblems' },
  { id: 'artifact', vi: 'Tạo tác', en: 'Artifacts' },
  { id: 'radiant', vi: 'Ánh sáng', en: 'Radiant' },
  { id: 'support', vi: 'Hỗ trợ', en: 'Support' },
  { id: 'special', vi: 'Đặc biệt', en: 'Special' },
  { id: 'component', vi: 'Mảnh đồ', en: 'Components' },
];

export function Set19ItemPicker({ selectedUnit, allItems, units, activeSetId, traitConfig, onEquipItem }: {
  selectedUnit: BoardUnit | null;
  allItems: StaticEntity[];
  units: BoardUnit[];
  activeSetId: string;
  traitConfig: BuilderSpecialState['traitConfig'];
  onEquipItem: (itemId: string) => void;
}) {
  const { language } = usePreferences();
  const en = language === 'en';
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ItemCategory>('craftable');
  const [role, setRole] = useState<ItemRole>('all');
  const available = allItems.filter((item) => isBoardItemAvailable(item.id, units, traitConfig));
  const groups = categories.filter((group) => available.some((item) => item.mechanics.category === group.id));
  const groupId = groups.some((group) => group.id === category) ? category : groups[0]?.id;
  const visible = available.filter((item) =>
    (search.trim() || item.mechanics.category === groupId) &&
    matchesCatalogSearch(search, item.name, item.name_en, item.id, previousEquipmentName(item.id)) &&
    (role === 'all' || classifyItemRole({
      id: item.id, name: item.name, nameEn: item.name_en, description: item.mechanics.desc_vi,
    }) === role)
  );

  return (
    <section aria-label={en ? 'Item armory' : 'Kho trang bị và ấn'} className="flex flex-col gap-2.5">
      <label className="relative">
        <Search size={14} aria-hidden className="pointer-events-none absolute left-2.5 top-2.5 text-on-surface-muted" />
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
          aria-label={en ? 'Search equipment' : 'Tìm trang bị'}
          placeholder={en ? 'Search equipment' : 'Tìm trang bị, ấn hoặc dấu Bias'}
          className="h-9 w-full rounded-md border border-hairline bg-surface-container pl-8 pr-2 text-xs text-on-surface" />
      </label>
      <div role="group" aria-label={en ? 'Equipment groups' : 'Nhóm trang bị'} className="flex flex-wrap gap-1">
        {groups.map((group) => (
          <button key={group.id} type="button" aria-pressed={groupId === group.id && !search}
            onClick={() => { setSearch(''); setRole('all'); setCategory(group.id); }}
            className="min-h-8 rounded-sm border border-hairline px-2 text-xs text-on-surface-muted hover:bg-surface-container aria-pressed:bg-[var(--bg-elevated)] aria-pressed:text-on-surface">
            {group[language]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-on-surface-muted">
        <select aria-label={en ? 'Equipment role' : 'Vai trò trang bị'} value={role}
          onChange={(event) => setRole(event.target.value as ItemRole)}
          className="rounded-sm border border-hairline bg-surface-container px-2 py-1.5">
          <option value="all">{en ? 'All roles' : 'Mọi vai trò'}</option>
          {ITEM_ROLE_ORDER.map((itemRole) => (
            <option key={itemRole} value={itemRole}>{ITEM_ROLE_LABELS[itemRole][language]}</option>
          ))}
        </select>
        <span className="tabular-nums">{visible.length} {en ? 'items' : 'món'}</span>
      </div>
      <p className="text-xs text-on-surface-muted">
        {selectedUnit
          ? selectedUnit.name
          : en ? 'Select a champion or drag an item onto the board.' : 'Chọn tướng hoặc kéo trang bị vào sân.'}
      </p>
      {visible.length > 0 ? (
        <div className="grid max-h-[340px] grid-cols-4 gap-1.5 overflow-y-auto sm:grid-cols-6 lg:max-h-[420px]">
          {visible.map((item) => {
            const name = en ? item.name_en || item.name : item.name;
            const canEquip = selectedUnit && canEquipBoardItem(item.id, selectedUnit, units, activeSetId, traitConfig);
            return (
              <button key={item.id} type="button" aria-label={name} aria-disabled={Boolean(selectedUnit && !canEquip)}
                onClick={() => { if (canEquip) onEquipItem(item.id); }}
                draggable onDragStart={(event) => {
                  event.dataTransfer.setData('text/plain', JSON.stringify({ type: 'item', itemId: item.id }));
                }}
                className="flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-md border border-hairline bg-surface-container p-1 text-on-surface hover:border-[var(--text-muted)] aria-disabled:opacity-60">
                <EntityTrigger type="item" id={item.id} focusable={false}>
                  <ItemIcon item={item.id} iconUrl={item.icon_url} name={name} size={28} showTooltip={false} />
                </EntityTrigger>
                <span className="w-full truncate text-center text-caption">{name}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <p className="py-4 text-sm text-on-surface-muted">{en ? 'No matching equipment.' : 'Không tìm thấy trang bị phù hợp.'}</p>
      )}
    </section>
  );
}
