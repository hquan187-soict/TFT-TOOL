import { equipmentForSet } from '@/lib/data/catalog/equipment';
import { getSet19UnitArt } from '@/lib/data/set19-unit-art';
import React, { Suspense } from 'react';
import { Metadata } from 'next';
import { unstable_cache } from 'next/cache';
import {
  MetaComp,
  Set19UnlockableMechanic,
  StaticEntity,
} from '@/types/tft';
import { ACTIVE_SET_ID, IS_SET_19 } from '@/lib/config/set';
import { isSafeHttpUrl } from '@/lib/security/validators';
import { getSupabaseClient } from '@/lib/supabase/client';
import { enrichSet19CompSpecialItems, getBaselineComps } from '@/lib/data/baseline-comps';
import {
  SET19_CHAMPIONS,
  SET19_TRAITS,
} from '@/lib/adapters/set19-ground-truth';
import { isNonPlayableUnit } from '@/lib/adapters/entity-resolver';
import {
  buildTraitEntityMap,
  enrichCoreTraits,
} from '@/lib/adapters/trait-resolver';
import { BuilderClient } from '@/components/builder/BuilderClient';
import BuilderLoading from './loading';

export const metadata: Metadata = {
  title: 'Xếp Đội Hình TFT 28 Ô & Chia Sẻ Link | TFT.VN',
  description:
    'Công cụ xếp đội hình TFT 28 ô, vật thể và ô đặc biệt Set 19, tự động tính mốc tộc/hệ, ghép trang bị và tạo link chia sẻ.',
};

export const revalidate = 300; // 5-minute ISR cache

function isValidPngUrl(url?: string | null): boolean {
  if (!url || !isSafeHttpUrl(url)) return false;
  if (
    url.includes('placeholder') ||
    url.endsWith('/none') ||
    /\.(tex|dds)$/i.test(url) ||
    url.includes('{')
  ) {
    return false;
  }
  return true;
}

/**
 * Guarantees all 94 Set 19 playable champions (1g–7g) by merging live Supabase rows
 * with `SET19_CHAMPIONS` ground truth (preserving unlock flags & Baron Nashor 2-slot).
 */
function mergeChampionsWithGroundTruth(
  liveChampions: StaticEntity[],
  activeSetId: string
): StaticEntity[] {
  const isSet19 = activeSetId.toUpperCase().includes('19');
  if (!isSet19) {
    return liveChampions.filter(
      (c) =>
        !isNonPlayableUnit(c.id) &&
        c.cost >= 1 &&
        c.cost <= 7 &&
        Array.isArray(c.traits) &&
        c.traits.length > 0
    );
  }

  const liveByKey = new Map<string, StaticEntity>();
  for (const row of liveChampions) {
    if (!row || !row.id || isNonPlayableUnit(row.id)) continue;
    liveByKey.set(row.id.toLowerCase(), row);
    if (row.name) liveByKey.set(row.name.trim().toLowerCase(), row);
    const nameEn = row.name_en || row.mechanics?.name_en;
    if (nameEn) liveByKey.set(nameEn.trim().toLowerCase(), row);
  }

  return SET19_CHAMPIONS.map((gt) => {
    const live =
      liveByKey.get(gt.id.toLowerCase()) ??
      liveByKey.get(gt.name.toLowerCase()) ??
      liveByKey.get(gt.nameEn.toLowerCase());

    const liveMech = live?.mechanics as Set19UnlockableMechanic | undefined;
    const isLocked = gt.isLocked || liveMech?.type === 'unlockable' || Boolean(liveMech?.isLocked);

    const mechanics: StaticEntity['mechanics'] = isLocked
      ? {
          ...(liveMech || {}),
          type: 'unlockable',
          name_en: liveMech?.name_en || gt.nameEn,
          traits_en: liveMech?.traits_en || gt.traitsEn,
          isLocked: true,
          unlockCategory: liveMech?.unlockCategory || gt.unlockCategory || 'flexible',
          unlockCondition_vi:
            liveMech?.unlockCondition_vi ||
            liveMech?.unlockConditionVi ||
            gt.unlockCondition_vi,
          unlockCondition_en:
            liveMech?.unlockCondition_en ||
            liveMech?.unlockCondition ||
            gt.unlockCondition_en,
          slotsRequired: liveMech?.slotsRequired ?? gt.slotsRequired,
        }
      : {
          ...(live?.mechanics || {}),
          type: 'standard',
          name_en: live?.mechanics?.name_en || gt.nameEn,
          traits_en: live?.mechanics?.traits_en || gt.traitsEn,
        };

    return {
      id: live?.id || gt.id,
      set_id: live?.set_id || activeSetId,
      entity_type: 'champion',
      name: live?.name || gt.name,
      name_en: live?.name_en || live?.mechanics?.name_en || gt.nameEn,
      icon_url: getSet19UnitArt(gt.id) ?? (isValidPngUrl(live?.icon_url) ? live!.icon_url : gt.icon),
      cost:
        live?.cost && live.cost >= 1 && live.cost <= 7 ? live.cost : gt.cost,
      traits:
        live?.traits && live.traits.length > 0 ? live.traits : gt.traits,
      stats: live?.stats ?? {},
      mechanics,
    };
  });
}

/**
 * Guarantees all 47 Set 19 traits by merging live Supabase trait rows with `SET19_TRAITS`.
 */
function mergeTraitsWithGroundTruth(
  liveTraits: StaticEntity[],
  activeSetId: string
): StaticEntity[] {
  const isSet19 = activeSetId.toUpperCase().includes('19');
  if (!isSet19) {
    return liveTraits;
  }

  const liveByKey = new Map<string, StaticEntity>();
  for (const tr of liveTraits) {
    if (!tr || !tr.id) continue;
    liveByKey.set(tr.id.toLowerCase(), tr);
    if (tr.name) liveByKey.set(tr.name.trim().toLowerCase(), tr);
    const nameEn = tr.name_en || tr.mechanics?.name_en;
    if (nameEn) liveByKey.set(nameEn.trim().toLowerCase(), tr);
  }

  return SET19_TRAITS.map((gt) => {
    const live =
      liveByKey.get(gt.id.toLowerCase()) ??
      liveByKey.get(gt.name.toLowerCase()) ??
      liveByKey.get(gt.nameEn.toLowerCase());

    return {
      id: live?.id || gt.id,
      set_id: live?.set_id || activeSetId,
      entity_type: 'trait',
      name: live?.name || gt.name,
      name_en: live?.name_en || live?.mechanics?.name_en || gt.nameEn,
      icon_url: isValidPngUrl(live?.icon_url) ? live!.icon_url : gt.iconUrl,
      cost: 0,
      traits: [],
      stats: {
        ...(live?.stats || {}),
        breakpoints:
          live?.stats?.breakpoints && live.stats.breakpoints.length > 0
            ? live.stats.breakpoints
            : gt.breakpoints,
        descriptionVi: live?.stats?.descriptionVi || gt.descriptionVi,
        descriptionEn: live?.stats?.descriptionEn || gt.descriptionEn,
      },
      mechanics: {
        ...(live?.mechanics || {}),
        type: 'standard',
        name_en: live?.mechanics?.name_en || gt.nameEn,
        desc_vi: live?.mechanics?.desc_vi || gt.descriptionVi,
        desc_en: live?.mechanics?.desc_en || gt.descriptionEn,
      },
    };
  });
}

const getCachedBuilderPayload = unstable_cache(
  async (activeSetId: string) => fetchBuilderPayloadForSet(activeSetId),
  ['builder-payload-v1'],
  { revalidate: 300, tags: ['meta-comps', 'curated-tiers'] }
);

async function fetchBuilderPayloadForSet(activeSetId: string): Promise<{
  champions: StaticEntity[];
  traits: StaticEntity[];
  items: StaticEntity[];
  metaComps: MetaComp[];
}> {
  const fallbackComps = getBaselineComps(activeSetId);

  try {
    const supabase = getSupabaseClient();
    if (!supabase) {
      const traits = mergeTraitsWithGroundTruth([], activeSetId);
      return {
        champions: mergeChampionsWithGroundTruth([], activeSetId),
        traits,
        items: [],
        metaComps: fallbackComps,
      };
    }

    const [champRes, traitRes, itemRes, compRes] = await Promise.all([
      supabase
        .from('static_entities')
        .select('*')
        .eq('set_id', activeSetId)
        .eq('entity_type', 'champion')
        .order('cost', { ascending: true })
        .limit(1000),
      supabase
        .from('static_entities')
        .select('*')
        .eq('set_id', activeSetId)
        .eq('entity_type', 'trait')
        .order('name', { ascending: true })
        .limit(1000),
      supabase
        .from('static_entities')
        .select('*')
        .eq('set_id', activeSetId)
        .eq('entity_type', 'item')
        .limit(1000),
      supabase
        .from('meta_comps')
        .select('*')
        .eq('set_id', activeSetId)
        .order('avg_placement', { ascending: true })
        .limit(60),
    ]);

    const rawChampions = (champRes.data as StaticEntity[]) ?? [];
    const rawTraits = (traitRes.data as StaticEntity[]) ?? [];
    const rawItems = (itemRes.data as StaticEntity[]) ?? [];
    const rawComps =
      compRes.data && compRes.data.length > 0
        ? (compRes.data as MetaComp[])
        : fallbackComps;

    const champions = mergeChampionsWithGroundTruth(rawChampions, activeSetId);
    const traits = mergeTraitsWithGroundTruth(rawTraits, activeSetId);
    const traitMap = buildTraitEntityMap(traits, activeSetId);
    const metaComps = rawComps
      .map((comp) => ({
        ...comp,
        core_traits: enrichCoreTraits(comp.core_traits || [], traitMap),
      }))
      .map((comp) =>
        IS_SET_19 ? enrichSet19CompSpecialItems(comp, champions) : comp
      );

    return {
      champions,
      traits,
      items: rawItems,
      metaComps,
    };
  } catch {
    return {
      champions: mergeChampionsWithGroundTruth([], activeSetId),
      traits: mergeTraitsWithGroundTruth([], activeSetId),
      items: [],
      metaComps: fallbackComps,
    };
  }
}

export default async function BuilderPage() {
  const { champions, traits, items, metaComps } =
    await getCachedBuilderPayload(ACTIVE_SET_ID);
  const equipment = IS_SET_19 ? equipmentForSet(ACTIVE_SET_ID, items) : items;

  return (
    <Suspense fallback={<BuilderLoading />}>
      <BuilderClient
        allChampions={champions}
        allTraits={traits}
        allItems={equipment}
        metaComps={metaComps}
        activeSetId={ACTIVE_SET_ID}
      />
    </Suspense>
  );
}
