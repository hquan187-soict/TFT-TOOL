
'use client';

import { UnitStars } from '@/components/ui/UnitStars';

import { ListFilter, Search, TriangleAlert } from 'lucide-react';
import { useId, useRef, useState, type ReactNode } from 'react';
import { filterChipClass } from '@/components/ui/CostFilter';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { foldDiacritics } from '@/components/items/item-flex-utils';
import { cn } from '@/lib/utils';
import type { BuildContext, BuildSize, BuildStar } from '@/types/tft';
import type { CatalogItem } from '@/lib/champion-builds/presentation';
import { BuildFilterBar, inputStyle, panel, useBuildText, useBuildUrl } from './BuildPanels';

const CATEGORIES = [
  ['emblem', 'Ấn tộc/hệ', 'Emblems'], ['radiant', 'Trang bị ánh sáng', 'Radiant'],
  ['artifact', 'Tạo tác', 'Artifacts'], ['craftable', 'Trang bị thường', 'Standard'],
  ['support', 'Trang bị hỗ trợ', 'Support'],
];

function ItemFilter({ catalog, selected, onChange }: {
  catalog: Record<string, CatalogItem>; selected: string[]; onChange: (items: string[]) => void;
}) {
  const { en, text } = useBuildText();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const query = foldDiacritics(search.trim().toLowerCase());
  const categories = CATEGORIES.map(([value, vi, english]) => ({ id: 'category:' + value, label: text(vi, english) }));
  const options = Object.values(catalog)
    .map(item => ({ id: item.id, label: en ? item.nameEn : item.nameVi, item }))
    .sort((a, b) => a.label.localeCompare(b.label, en ? 'en' : 'vi'));
  const visible = [...categories.map(option => ({ ...option, item: undefined })), ...options].filter(option => foldDiacritics(option.label.toLowerCase()).includes(query));
  function toggle(value: string) {
    onChange(selected.includes(value) ? selected.filter(id => id !== value) : [...selected, value]);
  }
  return (
    <div className="relative shrink-0" onKeyDown={event => {
      if (event.key === 'Escape' && open) { setOpen(false); trigger.current?.focus(); }
    }} onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <button ref={trigger} type="button" className={filterChipClass(selected.length > 0)} aria-expanded={open}
        aria-controls={id} onClick={() => setOpen(value => !value)}>
        <ListFilter size={15} aria-hidden="true" />
        {text('Bộ lọc', 'Items')}{selected.length > 0 && ' (' + selected.length + ')'}
      </button>
      {open && <div id={id} className={cn(panel, 'absolute right-0 z-30 mt-1 w-64 p-2')}>
        <label className="relative block">
          <Search className="pointer-events-none absolute left-2 top-3 size-4" aria-hidden="true" />
          <input type="text" role="combobox" aria-expanded="true" aria-autocomplete="list"
            aria-controls={id + '-options'} aria-activedescendant={visible[active] ? id + '-' + active : undefined}
            className={cn(inputStyle, 'w-full pl-8')} value={search}
            placeholder={text('Tìm trang bị', 'Find item')} aria-label={text('Tìm trang bị', 'Find item')}
            onChange={event => { setSearch(event.target.value); setActive(0); }}
            onKeyDown={event => {
              if (event.key === 'Enter' && visible[active]) { event.preventDefault(); toggle(visible[active].id); }
              if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && visible.length) {
                event.preventDefault();
                const next = (active + (event.key === 'ArrowDown' ? 1 : -1) + visible.length) % visible.length;
                setActive(next);
                document.getElementById(id + '-' + next)?.scrollIntoView({ block: 'nearest' });
              }
            }} />
        </label>
        <div id={id + '-options'} className="mt-1 max-h-64 overflow-y-auto" role="listbox" aria-multiselectable="true"
          aria-label={text('Trang bị và nhóm', 'Items and categories')}>
          {visible.map((option, index) => (
            <button type="button" key={option.id} id={id + '-' + index} role="option" aria-selected={selected.includes(option.id)}
              onClick={() => toggle(option.id)}
              className={cn('flex min-h-[var(--target)] w-full items-center gap-2 rounded-sm px-2 text-left text-label hover:bg-[var(--route-tint)]',
                index === active && 'bg-[var(--bg-container)]',
                selected.includes(option.id) && 'bg-[var(--bg-elevated)] font-bold')}>
              {option.item && <ItemIcon item={option.id} name={option.label} iconUrl={option.item.iconUrl} size={24} showTooltip />}
              {option.label}
            </button>
          ))}
          {!visible.length && <p className="p-2 text-caption">{text('Không tìm thấy trang bị', 'No matching items')}</p>}
        </div>
        {selected.length > 0 && <button type="button" className="min-h-[var(--target)] px-2 text-label underline"
          onClick={() => onChange([])}>{text('Xóa bộ lọc', 'Clear filters')}</button>}
      </div>}
    </div>
  );
}

function toggleValue<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) && list.length > 1 ? list.filter(item => item !== value) : [...new Set([...list, value])];
}

export function DetailFilters({ context, catalog, availableStars, stars, sizes, artifacts, items, count, isBuild, children }: {
  context: BuildContext; catalog: Record<string, CatalogItem>; availableStars: readonly BuildStar[];
  stars: BuildStar[]; sizes: BuildSize[]; artifacts: boolean; items: string[]; count: number; isBuild: boolean; children?: ReactNode;
}) {
  const { text } = useBuildText();
  const { update } = useBuildUrl();
  const lowSample = text('Mẫu nhỏ — số liệu dao động mạnh', 'Small sample — results can vary widely');
  return (
    <BuildFilterBar context={context} extra={
      <>
        {count > 0 && count < 200 && <button type="button" className="station-target grid shrink-0 place-items-center"
          aria-label={lowSample} title={lowSample}><TriangleAlert size={16} aria-hidden="true" /></button>}
        <ItemFilter catalog={catalog} selected={items} onChange={next => update({ items: next.length ? next.join(',') : null })} />
      </>
    }>
      <div className="flex items-center gap-0.5" role="group" aria-label={text('Cấp sao', 'Star level')}>
        {availableStars.map(star => (
          <button key={star} type="button" aria-pressed={stars.includes(star)}
            aria-label={text(star + ' sao', star + ' star')} className={filterChipClass(stars.includes(star), 'px-1.5')}
            onClick={() => update({ stars: toggleValue(stars, star).join(',') })}><UnitStars level={star} label={text(star + ' sao', star + ' star')} /></button>
        ))}
      </div>
      {isBuild && <div className="flex items-center gap-0.5" role="group" aria-label={text('Số trang bị', 'Build size')}>
        {([1, 2, 3] as const).map(size => (
          <button key={size} type="button" aria-pressed={sizes.includes(size)}
            aria-label={text(size + ' trang bị', size + (size === 1 ? ' item' : ' items'))}
            className={filterChipClass(sizes.includes(size), 'px-1.5')}
            onClick={() => update({ sizes: toggleValue(sizes, size).join(',') })}>{text(size + ' đồ', size + (size === 1 ? ' item' : ' items'))}</button>
        ))}
      </div>}
      <button type="button" role="switch" aria-checked={artifacts} className={filterChipClass(artifacts, 'gap-1.5')}
        onClick={() => update({ artifacts: artifacts ? '0' : null })}>
        <span aria-hidden="true" className={cn('relative h-3 w-6 rounded-full border border-[var(--text-muted)]',
          artifacts && 'bg-[var(--text-muted)]')}>
          <span className={cn('absolute top-px size-2 rounded-full bg-[var(--text-primary)]', artifacts ? 'right-px' : 'left-px')} />
        </span>
        <span className="xl:hidden">{text('Tạo tác', 'Artifacts')}</span>
        <span className="hidden xl:inline">{text('Trang bị tạo tác', 'Artifact items')}</span>
      </button>
      {children}
    </BuildFilterBar>
  );
}
