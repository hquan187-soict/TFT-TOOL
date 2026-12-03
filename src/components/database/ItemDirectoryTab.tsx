'use client';

import Image from 'next/image';
import { Package, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { usePreferences } from '@/context/PreferencesContext';
import { ItemCategory, StaticEntity } from '@/types/tft';
import { previousEquipmentName } from '@/lib/data/catalog/equipment';
import { matchesCatalogSearch } from './catalog-search';

const GROUPS = [
  { id: 'component', vi: 'Mảnh trang bị', en: 'Components' },
  { id: 'craftable', vi: 'Trang bị hoàn chỉnh', en: 'Completed items' },
  { id: 'emblem', vi: 'Ấn tộc hệ', en: 'Emblems' },
  { id: 'artifact', vi: 'Tạo tác', en: 'Artifacts' },
  { id: 'radiant', vi: 'Trang bị Ánh Sáng', en: 'Radiant items' },
  { id: 'support', vi: 'Trang bị hỗ trợ', en: 'Support items' },
  { id: 'special', vi: 'Trang bị khác', en: 'Other items' },
] as const satisfies ReadonlyArray<{ id: ItemCategory; vi: string; en: string }>;

const BORDER: Partial<Record<ItemCategory, string>> = {
  artifact: 'border-orange-500/70',
  radiant: 'border-amber-400/80',
  emblem: 'border-violet-400/55',
};

function EquipmentImage({ item, className }: { item: StaticEntity; className: string }) {
  const [failed, setFailed] = useState(false);
  return item.icon_url && !failed ? (
    <Image src={item.icon_url} alt="" width={48} height={48} unoptimized
      className={`object-cover ${className}`} onError={() => setFailed(true)} />
  ) : (
    <span className={`grid place-items-center bg-surface-low text-on-surface-muted ${className}`}>
      <Package aria-hidden size={19} />
    </span>
  );
}

export function ItemDirectoryTab({
  items,
  initialSearch,
  onOpenMatrix,
}: {
  items: StaticEntity[];
  initialSearch: string;
  onOpenMatrix: () => void;
}) {
  const { language } = usePreferences();
  const isEn = language === 'en';
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState<ItemCategory | ''>('');
  const [preview, setPreview] = useState<StaticEntity | null>(null);
  const [selected, setSelected] = useState<StaticEntity | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const itemIndex = useMemo(() => new Map(items.map((item) => [item.id, item])), [items]);
  const itemName = (item: StaticEntity) => isEn ? item.name_en || item.name : item.name;

  useEffect(() => {
    setSearch(initialSearch);
    setCategory('');
    setPreview(null);
  }, [initialSearch]);

  const filtered = items.filter((item) =>
    (!category || item.mechanics.category === category) &&
    matchesCatalogSearch(search, item.name, item.name_en, item.id, previousEquipmentName(item.id))
  );
  const groups = GROUPS.map((group) => ({
    ...group,
    items: filtered.filter((item) => (item.mechanics.category ?? 'special') === group.id),
  })).filter((group) => group.items.length > 0);
  const inspected = (preview && filtered.includes(preview) ? preview : undefined) ?? filtered[0];

  function renderDetails(item: StaticEntity) {
    const group = GROUPS.find((entry) => entry.id === item.mechanics.category);
    const effect = isEn
      ? item.mechanics.desc_en || item.stats.descriptionEn || item.mechanics.desc_vi || item.stats.descriptionVi
      : item.mechanics.desc_vi || item.stats.descriptionVi || item.mechanics.desc_en || item.stats.descriptionEn;
    const stats = isEn ? item.mechanics.stat_bonuses_en ?? item.stats.statBonuses : item.stats.statBonuses;
    const recipe = item.mechanics.composition?.flatMap((id) => {
      const component = itemIndex.get(id);
      return component ? [itemName(component)] : [];
    });
    return (
      <>
        <div className="flex items-center gap-3">
          <EquipmentImage key={item.id} item={item} className="size-11 shrink-0 rounded-md" />
          <div className="min-w-0">
            <h2 className="text-base font-bold text-on-surface">{itemName(item)}</h2>
            <p className="text-xs text-on-surface-muted">{group?.[language]}</p>
          </div>
        </div>
        {stats && stats.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5 text-xs tabular-nums">
            {stats.map((stat, index) => (
              <li key={index} className="rounded-sm border border-hairline bg-surface-low px-1.5 py-0.5 text-on-surface">
                {stat}
              </li>
            ))}
          </ul>
        )}
        {effect && <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-on-surface">{effect}</p>}
        {recipe?.length === 2 && (
          <p className="mt-3 border-t border-hairline pt-3 text-xs text-on-surface-muted">
            {isEn ? 'Recipe' : 'Công thức ghép'} <span className="ml-1 text-on-surface">{recipe.join(' + ')}</span>
          </p>
        )}
      </>
    );
  }

  return (
    <div className="space-y-3">
      <div className="rounded-md border border-hairline bg-surface-low p-3">
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative flex min-w-40 flex-1 items-center sm:max-w-sm">
            <Search aria-hidden size={15} className="pointer-events-none absolute left-2.5 text-on-surface-muted" />
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
              aria-label={isEn ? 'Search items' : 'Tìm trang bị'}
              placeholder={isEn ? 'Search items, separated by commas' : 'Tìm trang bị, cách nhau bằng dấu phẩy'}
              className="h-9 w-full rounded-md border border-hairline bg-surface-container pl-8 pr-2 text-sm text-on-surface" />
          </label>
          <span aria-live="polite" className="ml-auto text-xs tabular-nums text-on-surface-muted">
            {filtered.length}/{items.length}
          </span>
          <button type="button" onClick={onOpenMatrix}
            className="min-h-9 rounded-md border border-hairline px-2.5 text-xs font-semibold text-on-surface hover:bg-surface-container">
            {isEn ? 'Recipe matrix' : 'Ma trận ghép'}
          </button>
        </div>
        <div role="group" aria-label={isEn ? 'Item categories' : 'Nhóm trang bị'} className="mt-2 flex flex-wrap gap-1">
          {[{ id: '' as const, en: 'All', vi: 'Tất cả' }, ...GROUPS].filter((group) =>
            !group.id || items.some((item) => (item.mechanics.category ?? 'special') === group.id)
          ).map((group) => (
            <button key={group.id} type="button" aria-pressed={category === group.id}
              onClick={() => setCategory(group.id)}
              className="min-h-8 rounded-sm border border-transparent px-2 text-xs text-on-surface-muted hover:bg-surface-container aria-pressed:border-hairline aria-pressed:bg-[var(--bg-elevated)] aria-pressed:text-on-surface">
              {group[language]}
            </button>
          ))}
        </div>
      </div>

      {inspected ? (
        <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(14rem,18rem)]">
          <div className="min-w-0 divide-y divide-hairline rounded-md border border-hairline bg-surface-low">
            {groups.map((group) => (
              <section key={group.id} className="p-3 sm:px-4">
                <h2 className="mb-2 flex items-baseline gap-2 text-sm font-semibold text-on-surface">
                  {group[language]}
                  <span className="text-xs font-normal tabular-nums text-on-surface-muted">{group.items.length}</span>
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {group.items.map((item) => (
                    <button key={item.id} type="button" aria-label={itemName(item)}
                      title={itemName(item)} aria-haspopup="dialog"
                      onFocus={() => setPreview(item)} onMouseEnter={() => setPreview(item)}
                      onClick={() => {
                        setSelected(item);
                        dialogRef.current?.showModal();
                      }}
                      className={`size-10 overflow-hidden rounded-md border focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary sm:size-11 ${BORDER[group.id] ?? 'border-hairline'} ${inspected.id === item.id ? 'ring-2 ring-[var(--text-muted)]' : ''}`}>
                      <EquipmentImage item={item} className="size-full" />
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
          <aside className="sticky top-20 hidden self-start rounded-md border border-hairline bg-surface-low p-4 lg:block">
            {renderDetails(inspected)}
          </aside>
        </div>
      ) : (
        <p className="rounded-md border border-hairline bg-surface-low p-6 text-sm text-on-surface-muted">
          {items.length
            ? (isEn ? 'No items match the filters.' : 'Không tìm thấy trang bị phù hợp.')
            : (isEn ? 'Item data is unavailable for this set.' : 'Chưa có dữ liệu trang bị cho mùa này.')}
        </p>
      )}
      <dialog ref={dialogRef} aria-label={selected ? itemName(selected) : undefined}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-md border border-hairline bg-surface-low p-4 text-on-surface backdrop:bg-black/55">
        <div className="mb-2 flex justify-end">
          <form method="dialog">
            <button type="submit" autoFocus aria-label={isEn ? 'Close' : 'Đóng'}
              className="grid size-8 place-items-center rounded-sm hover:bg-surface-container">
              <X aria-hidden size={18} />
            </button>
          </form>
        </div>
        {selected && renderDetails(selected)}
      </dialog>
    </div>
  );
}
