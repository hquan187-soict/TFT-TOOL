
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ACTIVE_SET_DIGITS, ACTIVE_SET_ID } from '@/lib/config/set';
import { normalizeEntitySlug, resolveTrait, resolveUnit } from '@/lib/adapters/entity-resolver';
import { getBuildContext, getChampionDetailRows, getPreviousBuildContext } from '@/lib/champion-builds/queries';
import { getBuildCatalog, itemSubset } from '@/lib/champion-builds/catalog';
import { buildsHref } from '@/lib/champion-builds/presentation';
import { selectCompsFeaturingUnit } from '@/lib/units/unit-analytics';
import { deriveCompTier } from '@/lib/comps/comp-tier';
import { ChampionBuildDetail } from '@/components/builds/ChampionBuildDetail';
import type { BuildSearchParams } from '@/lib/champion-builds/labels';

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<BuildSearchParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { index } = await getBuildCatalog();
  const unit = resolveUnit(slug, { index });
  return unit ? {
    title: 'Trang bị ' + unit.nameVi + ' | TFT Tool',
    description: 'Số liệu trang bị và hạng trung bình của ' + unit.nameVi + ' trong ĐTCL.',
    alternates: { canonical: buildsHref(normalizeEntitySlug(unit.id, 'unit')) },
    openGraph: { locale: 'vi_VN', alternateLocale: ['en_US'] },
  } : {};
}

export default async function ChampionBuildPage({ params, searchParams }: Props) {
  const [{ slug }, catalog, context] = await Promise.all([
    params, getBuildCatalog(), searchParams.then(values => getBuildContext(ACTIVE_SET_ID, values)),
  ]);
  const { index } = catalog;
  const unit = resolveUnit(slug, { index });
  if (!unit) notFound();
  const previousScope = getPreviousBuildContext(ACTIVE_SET_ID, context);
  const [data, before] = await Promise.all([
    getChampionDetailRows(ACTIVE_SET_ID, unit.id, context),
    previousScope && getChampionDetailRows(ACTIVE_SET_ID, unit.id, previousScope),
  ]);

  const tiers = ['S', 'A', 'B', 'C', 'D', 'SPECIAL'];
  const comps = catalog.hasLiveComps
    ? selectCompsFeaturingUnit(id => resolveUnit(id, { index })?.id === unit.id, catalog.comps)
      .filter(comp => comp.games_count > 0)
      .sort((a, b) => tiers.indexOf(deriveCompTier(a)) - tiers.indexOf(deriveCompTier(b)) || a.avg_placement - b.avg_placement)
    : [];
  const traits = unit.traitsVi.map((nameVi, position) => {
    const trait = resolveTrait(nameVi, { index });
    return {
      id: trait?.id ?? nameVi, nameVi, nameEn: trait?.nameEn ?? unit.traitsEn[position] ?? nameVi,
      iconUrl: trait?.iconUrl ?? '',
    };
  });
  const items = itemSubset(catalog.items, data.merged.items.map(([id]) => id));
  return <ChampionBuildDetail unit={unit} context={context} set={ACTIVE_SET_DIGITS} traits={traits} items={items}
    {...data} comps={comps} previous={before && previousScope
      ? { counts: before.merged.counts, matches: before.matches, label: previousScope.filters.patch } : null} />;
}
