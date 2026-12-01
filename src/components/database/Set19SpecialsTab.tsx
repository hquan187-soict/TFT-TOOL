'use client';

import { findSetEquipment } from '@/lib/data/catalog/equipment';
import { useMemo, useState } from 'react';
import Image from 'next/image';
import { Search } from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';
import { SET19_SPECIALS, SET19_SPECIAL_PATCH, Set19SpecialGroup } from '@/lib/data/set19-specials';
import { StaticEntity } from '@/types/tft';

const GROUPS: readonly Set19SpecialGroup[] = [
  'equipable', 'consumables', 'bench_only', 'board_objects',
  'special_hexes', 'combat_summons', 'trait_selectors',
];

const REWARD_ICONS: Record<string, string> = {
  'tiny-duplicator': '/rewards/tiny-duplicator.png',
  'lucky-item-chest': '/rewards/lucky-item-chest.png',
  'radiant-item-chest': '/rewards/lucky-radiant-chest.png',
  'golden-magnet': '/rewards/golden-magnet.png',
};

function SpecialGlyph({ group }: { group: Set19SpecialGroup }) {
  const symbol = {
    equipable: <><path d="M12 3v18M7 8l5-5 5 5M7 16l5 5 5-5" /></>,
    consumables: <><path d="M8 3h8M9 3v6l-4 8a3 3 0 0 0 3 4h8a3 3 0 0 0 3-4l-4-8V3M8 15h8" /></>,
    bench_only: <><path d="M4 17h16M6 17v4M18 17v4M7 13v4M12 10v7M17 12v5" /></>,
    board_objects: <><path d="m12 3 8 5v8l-8 5-8-5V8l8-5ZM4 8l8 5 8-5M12 13v8" /></>,
    special_hexes: <><path d="m12 3 8 5v8l-8 5-8-5V8l8-5ZM12 8v10M7 13h10" /></>,
    combat_summons: <><path d="M12 3v5M6 8l3 4-4 7h14l-4-7 3-4M9 12h6" /></>,
    trait_selectors: <><path d="M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M8 16v4" /></>,
  }[group];
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-6 w-6">
      {symbol}
    </svg>
  );
}

function SpecialIcon({ group, src, name }: { group: Set19SpecialGroup; src?: string; name: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-md bg-[var(--bg-slot)] text-[var(--accent-primary)]">
      {src && !failed ? (
        <Image src={src} alt={name} width={44} height={44} unoptimized className="h-full w-full object-contain" onError={() => setFailed(true)} />
      ) : (
        <SpecialGlyph group={group} />
      )}
    </div>
  );
}

export function Set19SpecialsTab({ entities, localIcons }: { entities: StaticEntity[]; localIcons: string[] }) {
  const { language, t } = usePreferences();
  const [group, setGroup] = useState<Set19SpecialGroup | 'all'>('all');
  const [query, setQuery] = useState('');
  const entitiesById = useMemo(() => new Map(entities.map((entity) => [entity.id, entity])), [entities]);
  const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd');
  const search = normalize(query.trim());
  const filtered = SET19_SPECIALS.filter((item) => {
    if (group !== 'all' && item.group !== group) return false;
    const entry = (item.apiNameMatch ? entitiesById.get(item.apiNameMatch) : undefined) ?? findSetEquipment('TFT19', item.id);
    return !search || normalize([item.nameVi, item.nameEn, item.ownerVi, item.ownerEn, entry?.name, entry?.name_en].join(' ')).includes(search);
  });
  const label = (value: Set19SpecialGroup | 'all') => t(`db_specials_filter_${value}`);

  return (
    <section aria-label={t('db_tab_specials')} className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex h-9 min-w-0 items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 sm:w-[320px]">
          <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('db_specials_search_placeholder')} aria-label={t('db_specials_search_placeholder')} className="min-w-0 flex-1 bg-transparent text-xs text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]" />
        </label>
        <span aria-live="polite" className="text-xs tabular-nums text-[var(--text-muted)]">{t('db_specials_count', { filtered: filtered.length, total: SET19_SPECIALS.length })}</span>
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('db_tab_specials')}>
        {(['all', ...GROUPS] as const).map((value) => (
          <button key={value} type="button" aria-pressed={group === value} onClick={() => setGroup(value)} className={`rounded-md border px-2.5 py-1.5 text-[11px] font-medium leading-none transition-colors ${group === value ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-primary)]' : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}`}>{label(value)}</button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-8 text-center text-sm text-[var(--text-secondary)]">{t('db_specials_empty')}</p>
      ) : (
        <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
          {filtered.map((item) => {
            const entry = item.apiNameMatch ? entitiesById.get(item.apiNameMatch) : undefined;
            const en = language === 'en';
            const name = en ? entry?.name_en || item.nameEn : entry?.name || item.nameVi;
            const description = en ? entry?.mechanics.desc_en || item.descriptionEn : entry?.mechanics.desc_vi || item.descriptionVi;
            const icon = localIcons.includes(item.id) ? `/icon/${item.id}.png` : entry?.icon_url || REWARD_ICONS[item.id];
            const stats = en ? entry?.mechanics.stat_bonuses_en : entry?.stats.statBonuses;
            return (
              <article key={item.id} className="min-w-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                <div className="flex gap-3">
                  <SpecialIcon key={icon} group={item.group} src={icon} name={name} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
                      <div className="min-w-0">
                        <h2 className="text-sm font-semibold leading-5 text-[var(--text-primary)]">{name}</h2>
                      </div>
                      <span className="shrink-0 rounded-sm border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] tabular-nums text-[var(--text-muted)]">{SET19_SPECIAL_PATCH}</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
                      <span className="font-medium text-[var(--accent-primary)]">{language === 'en' ? item.ownerEn : item.ownerVi}</span>
                      <span className="text-[var(--text-muted)]">{label(item.group)}</span>
                    </div>
                    {stats?.length ? <p className="mt-1 text-xs text-[var(--text-muted)]">{stats.join(' · ')}</p> : null}
                    <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">{description}</p>
                    {(language === 'en' ? item.activationEn : item.activationVi) && (
                      <p className="mt-1 text-[11px] leading-4 text-[var(--text-muted)]">{language === 'en' ? item.activationEn : item.activationVi}</p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
