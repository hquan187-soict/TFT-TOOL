
import type { Metadata } from 'next';
import { ACTIVE_SET_DIGITS, ACTIVE_SET_ID } from '@/lib/config/set';
import { getBuildContext, getChampionSummaries } from '@/lib/champion-builds/queries';
import { getBuildCatalog, itemSubset } from '@/lib/champion-builds/catalog';
import { TOTALS_ID } from '@/lib/champion-builds/merge';
import type { BuildSearchParams } from '@/lib/champion-builds/labels';
import { ChampionBuildList } from '@/components/builds/ChampionBuildList';

export const revalidate = 3600;
export const metadata: Metadata = {
  title: 'Phân hạng tướng ĐTCL | TFT Tool',
  description: 'Hạng trung bình, tỷ lệ thắng và trang bị phổ biến theo tướng trong các trận ĐTCL xếp hạng.',
  alternates: { canonical: '/builds' },
};

export default async function BuildsPage({ searchParams }: { searchParams: Promise<BuildSearchParams> }) {
  const [catalog, context] = await Promise.all([getBuildCatalog(), searchParams.then(params => getBuildContext(ACTIVE_SET_ID, params))]);
  const summaries = await getChampionSummaries(ACTIVE_SET_ID, context);
  const boards = summaries.find(row => row.championId === TOTALS_ID)?.counts[0] ?? 0;
  const rows = summaries.flatMap(row => {
    const unit = catalog.units[row.championId];
    return unit && row.counts[0] ? [{ unit, counts: row.counts, popularItems: row.popularItems }] : [];
  });
  return <ChampionBuildList set={ACTIVE_SET_DIGITS} context={context} boards={boards} rows={rows}
    items={itemSubset(catalog.items, rows.flatMap(row => row.popularItems))} />;
}
