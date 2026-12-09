
'use client';

import type { BuildRow, ItemUsageRow } from '@/types/tft';
import type { CatalogItem, CatalogUnit } from '@/lib/champion-builds/presentation';
import {
  Average, ChampionLabel, EmptyBuilds, ItemIcons, muted, PlacementDelta, StatsTable,
  TierCell, useBuildText, useScopeHref,
} from './BuildPanels';

type DetailRow = BuildRow | ItemUsageRow;
type Mode = 'build' | 'item' | 'champion';

export function UsageTable({ rows, mode, items, units = {}, filtered = false }: {
  rows: DetailRow[]; mode: Mode; items: Record<string, CatalogItem>; units?: Record<string, CatalogUnit>; filtered?: boolean;
}) {
  const { text, en, count, percentage } = useBuildText();
  const href = useScopeHref();
  const label = mode === 'champion' ? text('Tướng', 'Champion') : mode === 'item' ? text('Trang bị', 'Item') : text('Lối chơi', 'Build');
  function rowHref(row: DetailRow) {
    if (mode === 'item' && items[row.itemIds[0]]) return href(items[row.itemIds[0]].slug, true);
    if (mode === 'champion' && units[row.key]) return href(units[row.key].slug);
  }
  if (!rows.length) return <EmptyBuilds filtered={filtered} />;
  return (
    <StatsTable name={label} rows={rows} rowKey={row => row.key} href={mode === 'build' ? undefined : rowHref}
      small={row => row.counts[0] < 10} columns={[
        { key: 'name', label, className: 'w-[42%] sm:w-[29%]', sort: mode === 'build' ? undefined : row => {
          const entity = mode === 'champion' ? units[row.key] : items[row.itemIds[0]];
          return entity ? en ? entity.nameEn : entity.nameVi : null;
        }, render: row => mode === 'champion' ? (units[row.key] && <ChampionLabel unit={units[row.key]} />)
          : <ItemIcons ids={row.itemIds} catalog={items} copy={'copy' in row ? row.copy : 1} labelled={mode === 'item'} /> },
        { key: 'tier', label: text('Bậc', 'Tier'), className: 'w-[12%] sm:w-[9%]',
          sort: row => row.tier === null ? null : 'SABCD'.indexOf(row.tier), render: row => <TierCell tier={row.tier} /> },
        { key: 'avg', label: text('Hạng TB', 'Avg place'), className: 'w-[21%] sm:w-[14%]',
          sort: row => row.avg, render: row => <>
            <Average value={row.avg} />
            <div className="sm:hidden"><PlacementDelta value={row.delta} /></div>
          </> },
        { key: 'delta', label: text('Biến động', 'Placement Δ'), className: 'hidden w-[15%] sm:table-cell',
          sort: row => row.delta, render: row => <PlacementDelta value={row.delta} /> },
        { key: 'win', label: text('Tỷ lệ thắng', 'Win rate'), className: 'hidden w-[13%] sm:table-cell',
          sort: row => row.counts[3] / row.counts[0], render: row => <span title={text('Tỷ lệ top 4', 'Top 4 rate') + ' ' + percentage(row.counts[2] / row.counts[0])}>
            {percentage(row.counts[3] / row.counts[0])}
          </span> },
        { key: 'frequency', label: text('Tần suất', 'Frequency'), sort: row => row.counts[0],
          render: row => <><span className="font-semibold">{count(row.counts[0])}</span>{' '}
            <span className={muted}>{percentage(row.share)}</span></> },
      ]} />
  );
}
