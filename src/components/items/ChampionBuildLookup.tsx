'use client';

import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { usePreferences } from '@/context/PreferencesContext';
import { computeChampionConditionalBuilds } from '@/lib/adapters/champion-builds';
import { buildItemEntityMap, resolveItemEntity } from '@/lib/adapters/item-resolver';
import type { MetaComp, StaticEntity } from '@/types/tft';
import { ChampionIcon } from '@/components/ui/ChampionIcon';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { foldDiacritics } from './item-flex-utils';

export function ChampionBuildLookup({ champions, items, metaComps }: {
  champions: StaticEntity[];
  items: StaticEntity[];
  metaComps: MetaComp[];
}) {
  const { language } = usePreferences();
  const isEn = language === 'en';
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>();
  const normalizedQuery = foldDiacritics(query.trim().toLowerCase());
  const matches = champions.filter((champion) =>
    [champion.name, champion.name_en, champion.mechanics.name_en].some((name) =>
      name && foldDiacritics(name.toLowerCase()).includes(normalizedQuery),
    ),
  );
  const selected = champions.find((champion) => champion.id === selectedId);
  const itemMap = useMemo(() => buildItemEntityMap(items), [items]);
  const build = useMemo(
    () => selected ? computeChampionConditionalBuilds(selected, metaComps, items, language) : null,
    [selected, metaComps, items, language],
  );
  const nameFor = (champion: StaticEntity) =>
    isEn ? champion.name_en || champion.mechanics.name_en || champion.name : champion.name;
  const label = isEn ? 'Find a champion' : 'Tìm tên tướng';
  const buildGroups = build ? [
    { title: isEn ? 'Core items' : 'Đồ chuẩn', rows: [build.standard.threeItems] },
    { title: isEn ? 'Flexible items' : 'Đồ thay thế', rows: [build.standard.threeItemsFlex] },
    { title: isEn ? 'Artifacts' : 'Tạo tác', rows: build.withArtifact },
    { title: isEn ? 'Emblems' : 'Ấn tộc/hệ', rows: build.withEmblem },
    { title: isEn ? 'Special items' : 'Đồ đặc biệt', rows: build.withSpecial },
  ] : [];

  return (
    <div className="space-y-3">
      <label className="flex min-h-10 items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-slot)] px-2.5 focus-within:border-[var(--accent-border)]">
        <Search size={15} className="text-[var(--text-muted)]" aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(event) => { setQuery(event.target.value); setSelectedId(undefined); }}
          className="min-w-0 flex-1 bg-transparent py-2 text-sm text-[var(--text-primary)] outline-none"
          aria-label={label}
          placeholder={label}
        />
      </label>
      {selected && build ? (
        <section aria-label={nameFor(selected)} className="overflow-hidden rounded-md border border-[var(--border-subtle)]">
          <div className="flex items-center justify-between gap-2 bg-[var(--bg-elevated)] px-3 py-2">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">{nameFor(selected)}</h3>
            <button type="button" onClick={() => setSelectedId(undefined)} className="min-h-8 px-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline">
              {isEn ? 'Change champion' : 'Đổi tướng'}
            </button>
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {buildGroups.filter(({ rows }) => rows.some((row) => row.items.length > 0)).map(({ title, rows }) => (
              <div key={title} className="space-y-1.5 px-3 py-2.5">
                <h4 className="text-xs font-bold text-[var(--text-secondary)]">{title}</h4>
                {rows.filter((row) => row.items.length > 0).map((row) => (
                  <ul key={row.id} className="flex flex-wrap gap-1.5">
                    {row.items.map((item, index) => (
                      <li key={`${item.id}-${index}`} className="inline-flex max-w-full items-center gap-1.5 rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-slot)] px-1.5 py-1 text-[11px] font-semibold text-[var(--text-primary)]">
                        <span aria-hidden>
                          <ItemIcon item={item.id} name={item.name} iconUrl={resolveItemEntity(item.id, itemMap).icon_url || item.icon_url} size={24} showTooltip={false} />
                        </span>
                        <span className="min-w-0 break-words">{item.name}</span>
                      </li>
                    ))}
                  </ul>
                ))}
              </div>
            ))}
          </div>
        </section>
      ) : matches.length > 0 ? (
        <div className="floating-lookup-grid grid gap-1.5">
          {matches.map((champion) => (
            <button
              key={champion.id}
              type="button"
              onClick={() => setSelectedId(champion.id)}
              className="flex min-h-10 min-w-0 items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-slot)] p-1.5 text-left text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-elevated)]"
            >
              <span aria-hidden className="shrink-0">
                <ChampionIcon name={nameFor(champion)} iconUrl={champion.icon_url} cost={champion.cost} size="sm" starLevel={1} showName={false} className="[&>div:first-child]:hidden [&>div]:h-7 [&>div]:w-7" />
              </span>
              {nameFor(champion)}
            </button>
          ))}
        </div>
      ) : (
        <p className="py-4 text-center text-sm text-[var(--text-secondary)]">{isEn ? 'No matching champions.' : 'Không tìm thấy tướng phù hợp.'}</p>
      )}
    </div>
  );
}
