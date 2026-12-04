import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { loadTierListHubData } from '@/lib/tier-list/tier-data';
import {
  createEntityResolverIndex,
  normalizeEntitySlug,
  resolveTrait,
  resolveUnit,
} from '@/lib/adapters/entity-resolver';
import {
  UnitDetailClient,
  type ResolvedUnitTraitPill,
} from './UnitDetailClient';

export const revalidate = 3600;

const ACTIVE_SET_ID = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19';

const getCachedUnitHubPayload = cache(async () => {
  return loadTierListHubData(ACTIVE_SET_ID);
});

function decodeUnitSlug(rawSlug: string): string {
  try {
    return decodeURIComponent(rawSlug).trim();
  } catch {
    return rawSlug.trim();
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const decodedSlug = decodeUnitSlug(slug);
  const payload = await getCachedUnitHubPayload();
  const index = createEntityResolverIndex(
    payload.staticEntities,
    payload.activeSetId
  );
  const unit = resolveUnit(decodedSlug, { index });

  if (!unit) {
    return {
      title: 'Không tìm thấy tướng | TFT Tool',
    };
  }

  const dualName =
    unit.nameEn && unit.nameEn !== unit.nameVi
      ? `${unit.nameVi} (${unit.nameEn})`
      : unit.nameVi;

  return {
    title: `${dualName} — Tướng Mùa ${payload.setNumber} | TFT Tool`,
    description: `Chỉ số cơ bản, kỹ năng, trang bị khuyên dùng (BiS) và đội hình Meta của ${dualName} trong Đấu Trường Chân Lý Mùa ${payload.setNumber} (${payload.patchLabel}).`,
  };
}

export default async function UnitDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const decodedSlug = decodeUnitSlug(slug);
  const payload = await getCachedUnitHubPayload();
  const index = createEntityResolverIndex(
    payload.staticEntities,
    payload.activeSetId
  );
  const unit = resolveUnit(decodedSlug, { index });

  if (!unit) {
    notFound();
  }

  const normalizedUnitSlug = normalizeEntitySlug(unit.id, 'unit');

  const tierRow =
    payload.units.find(
      (u) =>
        u.id.toLowerCase() === unit.id.toLowerCase() ||
        normalizeEntitySlug(u.id, 'unit') === normalizedUnitSlug
    ) ?? null;

  const unitTelemetry =
    payload.entityTelemetry.find(
      (t) =>
        t.entity_type === 'unit' &&
        (t.id.toLowerCase() === unit.id.toLowerCase() ||
          normalizeEntitySlug(t.id, 'unit') === normalizedUnitSlug)
    ) ?? null;

  const traitKeys = unit.traitsVi.length > 0 ? unit.traitsVi : unit.traits;
  const resolvedTraits: ResolvedUnitTraitPill[] = traitKeys.map(
    (rawTrait, idx) => {
      const resolved = resolveTrait(rawTrait, { index });
      return {
        id: resolved?.id || rawTrait,
        nameVi: resolved?.nameVi || unit.traitsVi[idx] || rawTrait,
        nameEn:
          resolved?.nameEn ||
          unit.traitsEn[idx] ||
          unit.traits[idx] ||
          rawTrait,
        iconUrl: resolved?.iconUrl || '',
      };
    }
  );

  const metaComps = payload.comps.map((c) => c.metaComp);
  const staticItems = payload.staticEntities.filter(
    (e) => e.entity_type === 'item'
  );

  return (
    <UnitDetailClient
      unit={unit}
      tierRow={tierRow}
      unitTelemetry={unitTelemetry}
      resolvedTraits={resolvedTraits}
      metaComps={metaComps}
      staticItems={staticItems}
      staticEntities={payload.staticEntities}
      entityTelemetry={payload.entityTelemetry}
      activeSetId={payload.activeSetId}
      setNumber={payload.setNumber}
      patchLabel={payload.patchLabel}
    />
  );
}
