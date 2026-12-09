
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ACTIVE_SET_DIGITS, ACTIVE_SET_ID } from '@/lib/config/set';
import { resolveItem } from '@/lib/adapters/entity-resolver';
import { getBuildCatalog, itemSubset } from '@/lib/champion-builds/catalog';
import { getBuildContext, getItemUsage, getPreviousBuildContext } from '@/lib/champion-builds/queries';
import { buildsHref, type CatalogItem } from '@/lib/champion-builds/presentation';
import type { BuildSearchParams } from '@/lib/champion-builds/labels';
import { ItemBuildDetail } from '@/components/builds/ItemBuildDetail';

export const revalidate = 3600;
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<BuildSearchParams> };

function findItem(slug: string, items: Record<string, CatalogItem>) {
  return items[slug] ?? Object.values(items).find(item => item.slug === slug.toLowerCase());
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { items } = await getBuildCatalog();
  const item = findItem(slug, items);
  return item ? {
    title: 'Số liệu trang bị ' + item.nameVi + ' | TFT Tool',
    description: 'Tướng sử dụng ' + item.nameVi + ', tỷ lệ thắng và hạng trung bình trong ĐTCL.',
    alternates: { canonical: buildsHref(item.slug, true) },
    openGraph: { locale: 'vi_VN', alternateLocale: ['en_US'] },
  } : {};
}

export default async function BuildItemPage({ params, searchParams }: Props) {
  const [{ slug }, { items, units, index }, context] = await Promise.all([
    params, getBuildCatalog(), searchParams.then(values => getBuildContext(ACTIVE_SET_ID, values)),
  ]);
  const entry = findItem(slug, items);
  const resolved = resolveItem(entry?.id ?? slug, { index });
  const item = resolved && items[resolved.id] ? resolved : null;
  if (!item) notFound();
  const previousScope = getPreviousBuildContext(ACTIVE_SET_ID, context);
  const [current, before] = await Promise.all([
    getItemUsage(ACTIVE_SET_ID, item.id, context),
    previousScope && getItemUsage(ACTIVE_SET_ID, item.id, previousScope),
  ]);
  const usage = current.usage.filter(row => units[row.championId]);
  return <ItemBuildDetail item={item} items={itemSubset(items, [item.id, ...item.composition])}
    units={Object.fromEntries(usage.map(row => [row.championId, units[row.championId]]))}
    set={ACTIVE_SET_DIGITS} context={context} boards={current.boards} usage={usage}
    current={{ counts: current.counts, matches: current.matches }}
    previous={before && previousScope
      ? { counts: before.counts, matches: before.matches, label: previousScope.filters.patch } : null} />;
}
