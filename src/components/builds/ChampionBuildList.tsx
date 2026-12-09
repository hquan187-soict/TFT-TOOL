
'use client';

import { CostFilter } from '@/components/ui/CostFilter';
import { foldDiacritics } from '@/components/items/item-flex-utils';
import { average } from '@/lib/champion-builds/merge';
import { championListTier } from '@/lib/champion-builds/tier';
import type { CatalogItem, CatalogUnit } from '@/lib/champion-builds/presentation';
import type { BuildAgg, BuildContext } from '@/types/tft';
import {
  Average, BuildFilterBar, BuildHeader, ChampionLabel, EmptyBuilds, inputStyle,
  ItemIcons, muted, StatsTable, TierCell, useBuildText, useBuildUrl, useScopeHref,
} from './BuildPanels';

export interface BuildListRow {
  unit: CatalogUnit;
  counts: BuildAgg;
  popularItems: string[];
}

export function ChampionBuildList({ set, context, boards, rows, items }: {
  set: string; context: BuildContext; boards: number; rows: BuildListRow[]; items: Record<string, CatalogItem>;
}) {
  const { text, en, language, count, percentage } = useBuildText();
  const { params, update } = useBuildUrl();
  const href = useScopeHref();
  const search = params.get('q') ?? '';
  const cost = Number(params.get('cost')) || 'all';
  const query = foldDiacritics(search.trim().toLowerCase());
  const filtered = rows.filter(row =>
    (cost === 'all' || cost === row.unit.cost) &&
    [row.unit.nameVi, row.unit.nameEn].some(name => foldDiacritics(name.toLowerCase()).includes(query)),
  );
  return (
    <div className="space-y-0.5 lg:-mt-5">
      <BuildHeader title={text('Phân hạng tướng ĐTCL', 'TFT Champion Tier List')} set={set} context={context} boards={boards} compact />
      <BuildFilterBar context={context}>
        <CostFilter value={cost} onChange={value => update({ cost: value === 'all' ? null : String(value) })}
          language={language} costs={[1, 2, 3, 4, 5]} className="flex-nowrap" />
        <input className={inputStyle + ' w-36 shrink-0 md:min-h-8'} type="search" aria-label={text('Tìm tướng', 'Find champion')}
          placeholder={text('Tìm tướng', 'Find champion')} value={search} onChange={event => update({ q: event.target.value || null })} />
      </BuildFilterBar>
      {filtered.length ? (
        <StatsTable name={text('Phân hạng tướng', 'Champion rankings')} rows={filtered}
          rowKey={row => row.unit.id} href={row => href(row.unit.slug)} columns={[
            { key: 'name', label: text('Tướng', 'Champion'), className: 'w-[34%] md:w-[26%]',
              sort: row => en ? row.unit.nameEn : row.unit.nameVi, render: row => <ChampionLabel unit={row.unit} /> },
            { key: 'tier', label: text('Bậc', 'Tier'), className: 'w-[10%] md:w-[10%]',
              sort: row => 'SABCD'.indexOf(championListTier(average(row.counts) ?? 0, row.counts[0]) ?? 'D'),
              render: row => <TierCell tier={championListTier(average(row.counts) ?? 0, row.counts[0])} /> },
            { key: 'avg', label: text('Hạng TB', 'Avg place'), className: 'w-[15%] md:w-[14%]',
              sort: row => average(row.counts), render: row => <Average value={average(row.counts)} /> },
            { key: 'win', label: text('Tỷ lệ thắng', 'Win rate'), className: 'hidden w-[14%] sm:table-cell',
              sort: row => row.counts[3] / row.counts[0],
              render: row => <span title={text('Tỷ lệ top 4', 'Top 4 rate') + ' ' + percentage(row.counts[2] / row.counts[0])}>
                {percentage(row.counts[3] / row.counts[0])}
              </span> },
            { key: 'frequency', label: text('Tần suất', 'Frequency'), className: 'w-[18%] md:w-[17%]',
              sort: row => row.counts[0], render: row => <>
                <span className="font-semibold">{count(row.counts[0])}</span>{' '}
                <span className={muted}>{boards ? percentage(row.counts[0] / boards) : '—'}</span>
              </> },
            { key: 'items', label: text('Trang bị', 'Items'), render: row => <ItemIcons ids={row.popularItems} catalog={items} /> },
          ]} />
      ) : <EmptyBuilds filtered={rows.length > 0} />}
    </div>
  );
}
