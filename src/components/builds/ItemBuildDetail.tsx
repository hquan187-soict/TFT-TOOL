
'use client';

import { usePreferences } from '@/context/PreferencesContext';
import { filterChipClass } from '@/components/ui/CostFilter';
import { ItemIcon } from '@/components/ui/ItemIcon';
import type { ResolvedItem } from '@/lib/adapters/entity-resolver';
import { conservativeScore } from '@/lib/champion-builds/merge';
import type { CatalogItem, CatalogUnit } from '@/lib/champion-builds/presentation';
import { cn } from '@/lib/utils';
import type { BuildContext, ItemUsageRow } from '@/types/tft';
import { OverviewStats, type BuildOverview } from './ChampionBuildDetail';
import {
  Average, BuildFilterBar, BuildHeader, ChampionLabel, ItemIcons, muted, panel, PlacementDelta,
  useBuildText, useBuildUrl,
} from './BuildPanels';
import { UsageTable } from './UsageTable';

export function ItemBuildDetail({ item, items, units, set, context, boards, usage, current, previous }: {
  item: ResolvedItem; items: Record<string, CatalogItem>; units: Record<string, CatalogUnit>;
  set: string; context: BuildContext; boards: number; usage: ItemUsageRow[];
  current: BuildOverview; previous: BuildOverview | null;
}) {
  const { text, en, percentage } = useBuildText();
  const { params, update } = useBuildUrl();
  const { language } = usePreferences();
  const name = en ? item.nameEn : item.nameVi;
  const description = en ? item.descEn : item.descVi;
  const stats = language === 'en' && 'stat_bonuses_en' in item.entity.mechanics
    ? item.entity.mechanics.stat_bonuses_en : item.entity.stats?.statBonuses;
  const bonuses = Array.isArray(stats) ? stats.filter((stat): stat is string => typeof stat === 'string') : [];
  const top = usage.filter(row => row.counts[0] >= 3).sort((a, b) => conservativeScore(a) - conservativeScore(b)).slice(0, 5);
  const showSmall = params.get('small') === '1';
  return (
    <div className="space-y-2">
      <BuildHeader title={text('Số liệu trang bị ' + name, name + ' item stats')} set={set} context={context} boards={boards} back />
      <div className="grid items-start gap-2 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className={cn(panel, 'space-y-2 p-3 lg:sticky lg:top-[calc(var(--header-h)+8px)]')}>
          <div className="flex items-center gap-2">
            <ItemIcon item={item.id} name={name} iconUrl={item.iconUrl} size={48} showTooltip />
            <div className="min-w-0">
              <h2 className="text-title font-bold">{name}</h2>
              {item.composition.length > 0
                ? <ItemIcons ids={item.composition} catalog={items} />
                : <p className={cn(muted, 'text-caption')}>{text('Không thể ghép', 'Cannot be crafted')}</p>}
            </div>
          </div>
          {bonuses.length > 0 && <ul className="flex flex-wrap gap-1">
            {bonuses.map((bonus, index) => <li key={index} className="rounded-xs bg-[var(--bg-slot)] px-1.5 py-0.5 text-caption">{bonus}</li>)}
          </ul>}
          {description && <p className="text-body-sm leading-relaxed">{description}</p>}
          <div className="border-t border-[var(--border-subtle)] pt-2">
            <OverviewStats current={current} previous={previous} />
          </div>
        </aside>
        <div className="min-w-0 space-y-2">
          <section className={cn(panel, 'px-2.5 py-2')}>
            <h2 className="text-title font-bold">{text('Tướng dùng trang bị tốt nhất', 'Best champions for this item')}</h2>
            {top.length > 0 ? <ul className="grid gap-x-3 grid-cols-[repeat(auto-fit,minmax(min(16rem,100%),1fr))]">
              {top.map(row => <li key={row.key} className="flex min-w-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] text-label">
                <ChampionLabel unit={units[row.key]} />
                <div className="shrink-0 text-right tabular-nums">
                  <Average value={row.avg} /> <PlacementDelta value={row.delta} />
                  <p title={text('Tỷ lệ sử dụng trên tướng', 'Usage on this champion')} className={cn(muted, 'text-caption')}>{percentage(row.share)}</p>
                </div>
              </li>)}
            </ul> : <p className={cn(muted, 'py-2 text-caption')}>{text('Chưa đủ mẫu', 'Insufficient sample')}</p>}
          </section>
          <BuildFilterBar context={context}>
            {usage.length > 0 && <button type="button" aria-pressed={showSmall} className={filterChipClass(showSmall)}
              onClick={() => update({ small: showSmall ? null : '1' })}>{text('Hiện mẫu nhỏ', 'Show small samples')}</button>}
          </BuildFilterBar>
          <UsageTable items={items} units={units} mode="champion"
            rows={showSmall ? usage : usage.filter(row => row.counts[0] >= 3)} filtered={usage.length > 0} />
        </div>
      </div>
    </div>
  );
}
