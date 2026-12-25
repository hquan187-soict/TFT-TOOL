
'use client';

import { UnitStars } from '@/components/ui/UnitStars';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import { filterChipClass } from '@/components/ui/CostFilter';
import { ChampionIcon } from '@/components/ui/ChampionIcon';
import { Tabs } from '@/components/ui/Tabs';
import { TraitIcon } from '@/components/ui/TraitIcon';
import { StatCell, avgPlacementTone } from '@/components/ui/StatCell';
import { ChampionAbilityCard } from '@/components/units/ChampionAbilityCard';
import { UnitPositioningMap } from '@/app/units/[slug]/UnitPositioningMap';
import { CompCard } from '@/components/comps/CompCard';
import type { ResolvedUnit } from '@/lib/adapters/entity-resolver';
import { parseChampionTelemetry } from '@/lib/adapters/champion-ability';
import { average, buildRows, conservativeScore, STARS, sumCounts, toItemUsageRows } from '@/lib/champion-builds/merge';
import type { MergedBuildRows } from '@/lib/champion-builds/merge';
import type { CatalogItem } from '@/lib/champion-builds/presentation';
import { cn } from '@/lib/utils';
import type { BuildAgg, BuildContext, BuildRow, BuildSize, BuildStar, MetaComp } from '@/types/tft';
import {
  Average, BuildFilterBar, BuildHeader, EmptyBuilds, ItemIcons, linkStyle, muted, panel, PlacementDelta,
  useBuildText, useBuildUrl,
} from './BuildPanels';
import { BuildTrends, type TrendPoint } from './BuildTrends';
import { DetailFilters } from './DetailFilters';
import { UsageTable } from './UsageTable';

export interface BuildOverview {
  counts: BuildAgg;
  matches: number;
  label?: string;
}

export function OverviewStats({ current, previous }: { current: BuildOverview; previous: BuildOverview | null }) {
  const { text, decimal } = useBuildText();
  const avg = average(current.counts);
  const previousAvg = previous ? average(previous.counts) : null;
  const picks = current.matches && current.counts[0] ? current.counts[0] / current.matches : null;
  const previousPicks = previous?.matches && previous.counts[0] ? previous.counts[0] / previous.matches : null;
  const pickDelta = picks !== null && previousPicks !== null ? picks - previousPicks : null;
  const DeltaIcon = pickDelta && Math.abs(pickDelta) >= .005 ? (pickDelta > 0 ? ArrowUp : ArrowDown) : Minus;
  return (
    <div className="grid grid-cols-2 gap-2">
      <div>
        <StatCell label={text('Hạng TB', 'Avg place')} value={avg === null ? null : decimal(avg)}
          tone={avg === null ? 'neutral' : avgPlacementTone(avg)} className="items-start" />
        {avg !== null && previousAvg !== null && <p className={cn(muted, 'mt-1 text-caption')}>
          <PlacementDelta value={avg - previousAvg} /> vs {previous?.label}
        </p>}
      </div>
      <div title={text('Số bản sao trung bình mỗi trận', 'Average copies per lobby')}>
        <StatCell label={text('Tỷ lệ chọn', 'Picks per lobby')} value={picks === null ? null : decimal(picks)} className="items-start" />
        {pickDelta !== null && <p className={cn(muted, 'mt-1 flex items-center gap-0.5 text-caption tabular-nums')}>
          <DeltaIcon size={12} aria-hidden="true" /> {decimal(Math.abs(pickDelta))} vs {previous?.label}
        </p>}
      </div>
    </div>
  );
}

interface RecommendationProps {
  title: string;
  summary?: ReactNode;
  rows: BuildRow[];
  items: Record<string, CatalogItem>;
}

function Recommendations({ title, summary, rows, items }: RecommendationProps) {
  const { text, percentage } = useBuildText();
  return (
    <section className={cn(panel, 'min-w-0 px-2.5 py-2')}>
      <h2 className="text-title font-bold">{title}</h2>
      {summary && <p className={cn(muted, 'mb-1 min-h-8 text-caption')} title={typeof summary === 'string' ? summary : undefined}>{summary}</p>}
      {rows.length > 0 ? (
        <table className="w-full table-fixed text-right text-caption tabular-nums">
          <thead className={muted}>
            <tr>
              <th scope="col" className="w-[35%] text-left font-medium">{text('Trang bị', 'Items')}</th>
              <th scope="col" className="font-medium">{text('Hạng TB', 'Avg')}</th>
              <th scope="col" className="font-medium">{text('Biến động', 'Delta')}</th>
              <th scope="col" className="font-medium">{text('Sử dụng', 'Usage')}</th>
            </tr>
          </thead>
          <tbody>{rows.map(row => (
            <tr key={row.key} className="h-9 border-t border-[var(--border-subtle)]">
              <td className="text-left"><ItemIcons ids={row.itemIds} catalog={items} size={20} /></td>
              <td><Average value={row.avg} /></td>
              <td><PlacementDelta value={row.delta} /></td>
              <td>{percentage(row.share)}</td>
            </tr>
          ))}</tbody>
        </table>
      ) : <p className={cn(muted, 'py-2 text-caption')}>{text('Chưa đủ mẫu', 'Insufficient sample')}</p>}
    </section>
  );
}

const TABS = [
  ['builds', 'Lối chơi', 'Builds'], ['items', 'Trang bị', 'Items'], ['positioning', 'Vị trí', 'Positioning'],
  ['comps', 'Đội hình', 'Comps'], ['trends', 'Xu hướng', 'Trends'],
] as const;

const ROLE_LABELS: Record<string, [string, string]> = {
  APTank: ['Đỡ đòn phép', 'Magic tank'], ADTank: ['Đỡ đòn vật lý', 'Physical tank'],
  APCaster: ['Pháp sư', 'Magic caster'], ADCaster: ['Thi triển vật lý', 'Physical caster'],
  APFighter: ['Đấu sĩ phép', 'Magic fighter'], ADFighter: ['Đấu sĩ vật lý', 'Physical fighter'],
  APMarksman: ['Xạ thủ phép', 'Magic marksman'], ADMarksman: ['Xạ thủ vật lý', 'Physical marksman'],
  APAssassin: ['Sát thủ phép', 'Magic assassin'], ADAssassin: ['Sát thủ vật lý', 'Physical assassin'],
  APSpecialist: ['Chuyên gia phép', 'Magic specialist'], ADSpecialist: ['Chuyên gia vật lý', 'Physical specialist'],
};

function ChampionSidebar({ unit, traits, merged, current, previous, suggestedRow }: {
  unit: ResolvedUnit; traits: Pick<CatalogItem, 'id' | 'nameVi' | 'nameEn' | 'iconUrl'>[]; merged: MergedBuildRows; current: BuildOverview; previous: BuildOverview | null;
  suggestedRow: 0 | 1 | 2 | 3 | null;
}) {
  const { en, text, language, percentage, count } = useBuildText();
  const [tab, setTab] = useState<'stats' | 'ability'>('ability');
  const telemetry = parseChampionTelemetry(unit.entity, language);
  const knownStats = unit.entity.stats ?? {};
  const name = en ? unit.nameEn : unit.nameVi;
  const role = unit.entity.mechanics && 'role' in unit.entity.mechanics ? String(unit.entity.mechanics.role) : '';
  const roleName = ROLE_LABELS[role]?.[Number(en)];
  const stats = [
    [text('Máu', 'Health'), knownStats.hp],
    [text('Giáp', 'Armor'), knownStats.armor],
    [text('Kháng phép', 'Magic resist'), knownStats.magicResist],
    [text('Tầm đánh', 'Attack range'), knownStats.range],
  ];
  return (
    <aside className="min-w-0 space-y-2 ">
      <section className={panel}>
        <div className="flex items-center gap-2 px-2.5 pt-2.5">
          <ChampionIcon name={name} cost={unit.cost} iconUrl={unit.iconUrl} size="md" compact showName={false} />
          <div className="min-w-0">
            <p className="text-title font-bold">{name}</p>
            <p className={cn(muted, 'text-caption')}>{unit.cost} {text('vàng', 'gold')}{roleName && ' · ' + roleName}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-2 gap-y-1 px-2.5 py-2">
          {traits.map(trait => {
            const traitName = en ? trait.nameEn : trait.nameVi;
            return <span key={trait.id} className="flex items-center gap-1 text-caption">
              <TraitIcon name={traitName} iconUrl={trait.iconUrl} size={18} />{traitName}
            </span>;
          })}
        </div>
        <Tabs ariaLabel={name} value={tab} onChange={setTab} fill items={[
          { value: 'ability', label: text('Kỹ năng', 'Ability') },
          { value: 'stats', label: text('Số liệu', 'Stats') },
        ]} variant="segmented" className="my-1" />
        <div role="tabpanel" aria-label={tab === 'ability' ? text('Kỹ năng', 'Ability') : text('Số liệu', 'Stats')}>
          {tab === 'ability' ? <ChampionAbilityCard telemetry={telemetry} compact /> :
            <dl className="grid grid-cols-2 gap-2 p-2.5 text-caption">
              {stats.map(([label, value]) => <div key={String(label)}>
                <dt className={muted}>{String(label)}</dt><dd className="font-bold tabular-nums">{typeof value === 'number' ? count(value) : '—'}</dd>
              </div>)}
            </dl>}
        </div>
      </section>
      <section className={cn(panel, 'px-2.5 py-2')}>
        <h2 className="mb-1 text-title font-bold">{text('Số liệu ' + name, name + ' stats')}</h2>
        <OverviewStats current={current} previous={previous} />
      </section>
      <section className={cn(panel, 'px-2.5 py-2')}>
        <h2 className="text-title font-bold">{text('Vị trí', 'Positioning')}</h2>
        <UnitPositioningMap suggestedRow={suggestedRow} isEn={en} />
      </section>
      <section className={cn(panel, 'px-2.5 py-2')}>
        <h2 className="mb-1 text-title font-bold">{text('Phân bổ cấp sao', 'Star distribution')}</h2>
        {STARS.filter(star => star < 4 || merged.stars[star]).map(star => {
          const stats = merged.stars[star];
          const share = merged.counts[0] ? (stats?.[0] ?? 0) / merged.counts[0] : null;
          return <div key={star} className="grid grid-cols-[3rem_1fr_3rem_3rem] items-center gap-1 py-0.5 text-caption tabular-nums">
            <span><UnitStars level={star} label={text(star + ' sao', star + ' star')} /></span>
            <span className="h-1.5 rounded-xs bg-[var(--bg-slot)]" aria-hidden="true">
              <span className="block h-full rounded-xs bg-[var(--route)]" style={{ width: (share ?? 0) * 100 + '%' }} />
            </span>
            <span className={cn(muted, 'text-right')}>{share === null ? '—' : percentage(share)}</span>
            <span className="text-right"><Average value={stats ? average(stats) : null} /></span>
          </div>;
        })}
      </section>
    </aside>
  );
}

export function ChampionBuildDetail({ set, context, unit, items, traits, merged, series, boards, matches, previous, comps }: {
  set: string; context: BuildContext; unit: ResolvedUnit; items: Record<string, CatalogItem>; traits: Pick<CatalogItem, 'id' | 'nameVi' | 'nameEn' | 'iconUrl'>[];
  merged: MergedBuildRows; series: TrendPoint[]; boards: number; matches: number; previous: BuildOverview | null; comps: MetaComp[];
}) {
  const { en, text } = useBuildText();
  const { params, update } = useBuildUrl();
  const name = en ? unit.nameEn : unit.nameVi;
  const tab = TABS.find(([value]) => value === params.get('tab'))?.[0] ?? 'builds';
  const availableStars = STARS.filter(star => star < 4 || merged.stars[star]);
  const requestedStars = availableStars.filter(star => params.get('stars')?.split(',').includes(String(star)));
  const requestedSizes = ([1, 2, 3] as const).filter(size => params.get('sizes')?.split(',').includes(String(size)));
  const stars: BuildStar[] = requestedStars.length ? requestedStars : availableStars;
  const sizes: BuildSize[] = requestedSizes.length ? requestedSizes : [3];
  const categories = Object.fromEntries(Object.entries(items).map(([id, item]) => [id, item.category]));
  const filters = {
    stars, sizes, categories, artifacts: params.get('artifacts') !== '0',
    items: (params.get('items')?.split(',') ?? []).filter(Boolean),
  };
  const count = sumCounts(stars.flatMap(star => merged.stars[star] ? [merged.stars[star]!] : []))[0];
  const showSmall = params.get('small') === '1';
  const recommendations = buildRows(merged, { stars: availableStars, sizes: [3], categories, artifacts: true, items: [] })
    .filter(row => row.counts[0] >= Math.max(10, merged.counts[0] * .005))
    .sort((a, b) => conservativeScore(a) - conservativeScore(b)).slice(0, 5);
  const popular = toItemUsageRows(merged, availableStars)
    .filter(row => row.copy === 1).sort((a, b) => b.share - a.share).slice(0, 5);
  const rows = tab === 'builds' ? buildRows(merged, filters) : tab === 'items' ? toItemUsageRows(merged, stars, filters) : [];
  const names = (ids: string[]) => ids.flatMap(id => items[id] ? [en ? items[id].nameEn : items[id].nameVi] : []).join(', ');
  const range = unit.entity.stats?.range;
  const suggestion = typeof range === 'number' && range >= 1
    ? ([0, 1, 2, 3] as const)[Math.min(3, Math.floor(range) - 1)] : null;
  return (
    <div className="space-y-3">
      <BuildHeader title={name} set={set} context={context} boards={boards} back />
      <div className="grid items-start gap-2 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="min-w-0 space-y-2 lg:col-start-2 lg:row-start-1">
          <div className="grid gap-3 sm:grid-cols-2">
            <Recommendations title={text('Lối chơi đề xuất', 'Recommended builds')} rows={recommendations} items={items}
              summary={recommendations[0] && text(
                'Bộ trang bị đề xuất cho ' + name + ' gồm ' + names(recommendations[0].itemIds) + '.',
                'The recommended build for ' + name + ' uses ' + names(recommendations[0].itemIds) + '.')} />
            <Recommendations title={text('Trang bị hàng đầu', 'Top items')} rows={popular} items={items}
              summary={popular[0] && text('Các món phổ biến nhất gồm ' + names(popular.slice(0, 3).flatMap(row => row.itemIds)) + '.',
                'The most popular items are ' + names(popular.slice(0, 3).flatMap(row => row.itemIds)) + '.')} />
          </div>
          <Tabs items={TABS.map(([value, vi, english]) => ({ value, label: text(vi, english) }))}
            value={tab} onChange={value => update({ tab: value, sort: null, dir: null })} ariaLabel={text('Phân tích trang bị', 'Build analytics')}
            variant="ticket" className="catalog-tabs" />
          <div role="tabpanel" aria-label={text(TABS.find(item => item[0] === tab)![1], TABS.find(item => item[0] === tab)![2])}>
            {tab === 'builds' || tab === 'items' ? <>
              <DetailFilters context={context} catalog={items} stars={stars} sizes={sizes} artifacts={filters.artifacts}
                items={filters.items} availableStars={availableStars} count={count} isBuild={tab === 'builds'}>
                {merged.counts[0] > 0 && <button type="button" aria-pressed={showSmall}
                  className={filterChipClass(showSmall)} onClick={() => update({ small: showSmall ? null : '1' })}>
                  {text('Hiện mẫu nhỏ', 'Show small samples')}
                </button>}
              </DetailFilters>
              <UsageTable items={items} mode={tab === 'builds' ? 'build' : 'item'}
                rows={showSmall ? rows : rows.filter(row => row.counts[0] >= 3)} filtered={merged.counts[0] > 0} />
            </> : <BuildFilterBar context={context} />}
            {tab === 'positioning' && <section className={cn(panel, 'max-w-lg p-3')}>
              <UnitPositioningMap suggestedRow={suggestion} isEn={en} />
            </section>}
            {tab === 'trends' && <BuildTrends series={series} />}
            {tab === 'comps' && <div className="space-y-2">
              {comps.length ? comps.map(comp => <CompCard key={comp.comp_signature} comp={comp}
                dataSource="live_crawler" suppressEditorialBadge />) : <EmptyBuilds />}
              <div className="flex flex-wrap gap-x-4 gap-y-1 py-2 text-label">
                <Link href={'/?search=' + encodeURIComponent(name)} className={linkStyle}>
                  {text('Xem thêm đội hình có ' + name, 'More comps with ' + name)}
                </Link>
                <Link href="/" className={linkStyle}>{text('Xem tất cả đội hình', 'All comps')}</Link>
              </div>
            </div>}
          </div>
        </div>
        <div className="min-w-0 lg:sticky lg:top-[calc(var(--header-h)+8px)] lg:col-start-1 lg:row-start-1">
          <ChampionSidebar unit={unit} traits={traits} merged={merged} current={{ counts: merged.counts, matches }}
            previous={previous} suggestedRow={suggestion} />
        </div>
      </div>
    </div>
  );
}
