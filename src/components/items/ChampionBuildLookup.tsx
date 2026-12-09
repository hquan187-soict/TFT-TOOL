'use client';

import { Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { buildsHref } from '@/lib/champion-builds/presentation';
import { normalizeEntitySlug } from '@/lib/adapters/entity-resolver';
import { formatCount } from '@/lib/utils';
import type { FloatingToolsData } from '@/app/api/floating-tools/route';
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
  const [live, setLive] = useState<{
    id: string;
    payload: Extract<FloatingToolsData, { source: 'builds' }>['payload'] | null;
  }>();
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!selectedId) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ source: 'builds', champion: selectedId });
    fetch('/api/floating-tools?' + params, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Champion build lookup failed');
        const data = await response.json() as FloatingToolsData;
        if (!controller.signal.aborted && data.source === 'builds') setLive({ id: selectedId, payload: data.payload });
      })
      .catch(() => { if (!controller.signal.aborted) setLive({ id: selectedId, payload: null }); });
    return () => controller.abort();
  }, [selectedId, retry]);
  const scopedLive = live?.id === selectedId ? live : undefined;
  const normalizedQuery = foldDiacritics(query.trim().toLowerCase());
  const matches = champions.filter((champion) =>
    [champion.name, champion.name_en, champion.mechanics.name_en].some((name) =>
      name && foldDiacritics(name.toLowerCase()).includes(normalizedQuery),
    ),
  );
  const selected = champions.find((champion) => champion.id === selectedId);
  const itemMap = useMemo(() => buildItemEntityMap(items), [items]);
  const showReference = scopedLive?.payload?.hasData === false;
  const build = useMemo(
    () => selected && showReference ? computeChampionConditionalBuilds(selected, metaComps, items, language) : null,
    [selected, metaComps, items, language, showReference],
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
      <label className="flex min-h-10 items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-slot)] px-2.5 focus-within:border-[var(--text-muted)]">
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
      {selected ? (
        <section aria-label={nameFor(selected)} className="overflow-hidden rounded-md border border-[var(--border-subtle)]">
          <div className="flex items-center justify-between gap-2 bg-[var(--bg-elevated)] px-3 py-2">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">{nameFor(selected)}</h3>
            <button type="button" onClick={() => setSelectedId(undefined)} className="min-h-8 px-1 text-xs font-semibold text-[var(--text-primary)] hover:underline">
              {isEn ? 'Change champion' : 'Đổi tướng'}
            </button>
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {!scopedLive ? <p role="status" className="p-3 text-label">
              {isEn ? 'Loading ranked stats…' : 'Đang tải số liệu xếp hạng…'}
            </p> : !scopedLive.payload ? <div className="p-3 text-label">
              {isEn ? 'Could not load build stats.' : 'Chưa tải được số liệu trang bị.'}
              <button type="button" className="ml-2 min-h-10 font-bold underline"
                onClick={() => { setLive(undefined); setRetry(count => count + 1); }}>
                {isEn ? 'Retry' : 'Thử lại'}
              </button>
            </div> : scopedLive.payload.hasData ? (
              scopedLive.payload.builds.length > 0 ? scopedLive.payload.builds.map((row, index) => (
                <div key={index} className="flex items-center justify-between gap-1 px-3 py-2">
                  <div className="flex gap-1">
                    {row.itemIds.map((id, slot) => {
                      const item = resolveItemEntity(id, itemMap);
                      const label = isEn ? item.name_en || item.name : item.name;
                      return <ItemIcon key={id + slot} item={id} name={label} iconUrl={item.icon_url} size={24} showTooltip />;
                    })}
                  </div>
                  <div className="text-right text-caption tabular-nums">
                    <p>{isEn ? 'Avg place' : 'Hạng TB'} {row.avg?.toLocaleString(isEn ? 'en-US' : 'vi-VN', {
                      minimumFractionDigits: 2, maximumFractionDigits: 2,
                    }) ?? '—'}</p>
                    <p className="text-[var(--text-muted)]">n = {formatCount(row.count, language)}</p>
                  </div>
                </div>
              )) : <p className="p-3 text-label">{isEn ? 'Too few 3-item builds' : 'Chưa đủ mẫu cho bộ 3 trang bị'}</p>
            ) : <p className="p-3 text-label text-[var(--text-muted)]">
              {isEn ? 'Reference builds (ranked stats pending)' : 'Tham khảo (chưa có số liệu trận)'}
            </p>}
            {buildGroups.filter(({ rows }) => rows.some((row) => row.items.length > 0)).map(({ title, rows }) => (
              <div key={title} className="space-y-1.5 px-3 py-2.5">
                <h4 className="text-xs font-bold text-[var(--text-secondary)]">{title}</h4>
                {rows.filter((row) => row.items.length > 0).map((row) => (
                  <ul key={row.id} className="flex flex-wrap gap-1.5">
                    {row.items.map((item, index) => (
                      <li key={`${item.id}-${index}`} className="inline-flex max-w-full items-center gap-1.5 rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-slot)] px-1.5 py-1 text-caption font-semibold text-[var(--text-primary)]">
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
          <Link href={buildsHref(normalizeEntitySlug(selected.id, 'unit'))}
            className="flex min-h-10 items-center border-t border-[var(--border-subtle)] px-3 text-label font-semibold hover:underline">
            {isEn ? 'View details' : 'Xem chi tiết'} →
          </Link>
        </section>
      ) : matches.length > 0 ? (
        <div className="floating-lookup-grid grid gap-1.5">
          {matches.map((champion) => (
            <button
              key={champion.id}
              type="button"
              onClick={() => setSelectedId(champion.id)}
              className="flex min-h-10 min-w-0 items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-slot)] p-1.5 text-left text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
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
