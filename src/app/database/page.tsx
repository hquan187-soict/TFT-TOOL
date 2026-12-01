import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import React, { Suspense } from 'react';
import { Metadata } from 'next';
import { StaticEntity, MetaComp } from '@/types/tft';
import { getSupabaseClient } from '@/lib/supabase/client';
import { enrichSet19CompSpecialItems, getBaselineComps } from '@/lib/data/baseline-comps';
import {
  SET19_CHAMPIONS,
  SET19_TRAITS,
  SET19_AUGMENTS,
} from '@/lib/adapters/set19-ground-truth';
import { getSetMechanicTables } from '@/lib/data/set-tables';
import { buildTraitEntityMap, enrichCoreTraits } from '@/lib/adapters/trait-resolver';
import { isNonPlayableUnit, isSet19BenchOnlyUnit } from '@/lib/adapters/entity-resolver';
import { ACTIVE_SET_DIGITS, ACTIVE_SET_ID, IS_SET_19 } from '@/lib/config/set';
import { DatabaseHubClient } from '@/components/database/DatabaseHubClient';
import { applyDatabaseReference } from '@/lib/data/catalog/database-reference';
import DatabaseLoading from './loading';

export const metadata: Metadata = {
  title: `Thông Số & Bách Khoa Toàn Thư TFT Mùa ${ACTIVE_SET_DIGITS} | TFT Tool`,
  description:
    'Tra cứu tướng, trang bị, tộc hệ, nâng cấp, ma trận ghép đồ và tỉ lệ roll trong mùa giải TFT.',
};

export const revalidate = 300; // ISR: 5-minute edge cache

function isValidPngUrl(url?: string): boolean {
  if (!url) return false;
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

function buildSet19ChampionFallbacks(): StaticEntity[] {
  return SET19_CHAMPIONS.map((c) => ({
    id: c.id,
    set_id: 'TFT19',
    entity_type: 'champion',
    name: c.name,
    name_en: c.nameEn,
    icon_url: c.icon,
    cost: c.cost,
    traits: c.traits,
    stats: c.range !== undefined ? { range: c.range } : {},
    mechanics: c.isLocked
      ? {
          type: 'unlockable',
          name_en: c.nameEn,
          traits_en: c.traitsEn,
          isLocked: true,
          unlockCategory: c.unlockCategory || 'flexible',
          unlockCondition_vi: c.unlockCondition_vi,
          unlockCondition_en: c.unlockCondition_en,
          slotsRequired: c.slotsRequired,
        }
      : {
          type: 'standard',
          name_en: c.nameEn,
          traits_en: c.traitsEn,
        },
  }));
}

function buildSet19TraitFallbacks(): StaticEntity[] {
  return SET19_TRAITS.map((tr) => ({
    id: tr.id,
    set_id: 'TFT19',
    entity_type: 'trait',
    name: tr.name,
    name_en: tr.nameEn,
    icon_url: tr.iconUrl,
    cost: 0,
    traits: [tr.name],
    stats: {
      breakpoints: tr.breakpoints,
      descriptionVi: tr.descriptionVi,
      descriptionEn: tr.descriptionEn,
    },
    mechanics: {
      type: 'standard',
      name_en: tr.nameEn,
      desc_vi: tr.descriptionVi,
      desc_en: tr.descriptionEn,
    },
  }));
}

function buildSet19AugmentFallbacks(): StaticEntity[] {
  return SET19_AUGMENTS.map((aug) => ({
    id: aug.id,
    set_id: 'TFT19',
    entity_type: 'augment',
    name: aug.name,
    name_en: aug.nameEn,
    icon_url: aug.iconUrl,
    cost: 0,
    traits: [],
    stats: {
      descriptionVi: aug.descriptionVi,
      descriptionEn: aug.descriptionEn,
    },
    mechanics: {
      type: 'standard',
      name_en: aug.nameEn,
      desc_vi: aug.descriptionVi,
      desc_en: aug.descriptionEn,
      rarity: aug.tier,
      stage_tags: [aug.tier],
      ...(aug.isPrismaticQuest
        ? { is_prismatic_quest: true, isPrismaticQuest: true }
        : {}),
      ...(aug.isHeroAugment ? { is_hero_augment: true, isHeroAugment: true } : {}),
    },
  }));
}

function mergeSet19Champions(liveChampions: StaticEntity[]): StaticEntity[] {
  const fallbacks = buildSet19ChampionFallbacks();
  if (!liveChampions || liveChampions.length === 0) {
    return fallbacks;
  }

  const fallbackById = new Map<string, StaticEntity>();
  const fallbackByNameEn = new Map<string, StaticEntity>();
  for (const fb of fallbacks) {
    fallbackById.set(fb.id.toLowerCase(), fb);
    if (fb.name_en) fallbackByNameEn.set(fb.name_en.toLowerCase(), fb);
  }

  const mergedById = new Map<string, StaticEntity>();
  for (const live of liveChampions) {
    const idLower = (live.id || '').toLowerCase();
    if (
      !idLower ||
      isNonPlayableUnit(live.id) ||
      live.mechanics?.bench_only ||
      isSet19BenchOnlyUnit(live.name) ||
      isSet19BenchOnlyUnit(live.name_en)
    ) continue;
    if (
      live.cost < 1 ||
      live.cost > 7 ||
      !live.name ||
      live.name.toLowerCase().startsWith('tft_') ||
      !Array.isArray(live.traits) ||
      live.traits.length === 0
    ) {
      continue;
    }

    const fb =
      fallbackById.get(idLower) ??
      (live.name_en ? fallbackByNameEn.get(live.name_en.toLowerCase()) : undefined) ??
      fallbackByNameEn.get(live.name.toLowerCase());

    const isLiveUnlock =
      live.mechanics?.type === 'unlockable' ||
      Boolean((live.mechanics as { isLocked?: boolean } | undefined)?.isLocked);
    const isFbUnlock = fb?.mechanics?.type === 'unlockable';

    const mergedMechanics: StaticEntity['mechanics'] =
      isLiveUnlock || isFbUnlock
        ? {
            ...(fb?.mechanics?.type === 'unlockable' ? fb.mechanics : {}),
            ...(live.mechanics?.type === 'unlockable' ? live.mechanics : {}),
            type: 'unlockable',
            isLocked: true,
            name_en:
              live.name_en ||
              live.mechanics?.name_en ||
              fb?.mechanics?.name_en ||
              fb?.name_en,
            traits_en: live.mechanics?.traits_en || fb?.mechanics?.traits_en,
          }
        : {
            type: 'standard',
            name_en: live.name_en || live.mechanics?.name_en || fb?.name_en,
            desc_vi: live.mechanics?.desc_vi,
            desc_en: live.mechanics?.desc_en,
            ability_name_en: live.mechanics?.ability_name_en,
            traits_en: live.mechanics?.traits_en || fb?.mechanics?.traits_en,
          };

    const resolvedId = fb?.id || live.id;
    mergedById.set(resolvedId.toLowerCase(), {
      ...live,
      id: resolvedId,
      name_en: live.name_en || live.mechanics?.name_en || fb?.name_en,
      icon_url: isValidPngUrl(live.icon_url)
        ? live.icon_url
        : fb?.icon_url || live.icon_url,
      traits: fb?.traits && fb.traits.length > 0 ? fb.traits : live.traits,
      mechanics: mergedMechanics,
    });
  }

  for (const fb of fallbacks) {
    if (!mergedById.has(fb.id.toLowerCase())) {
      mergedById.set(fb.id.toLowerCase(), fb);
    }
  }

  return Array.from(mergedById.values());
}

function mergeSet19Traits(liveTraits: StaticEntity[]): StaticEntity[] {
  const fallbacks = buildSet19TraitFallbacks();
  if (!liveTraits || liveTraits.length === 0) {
    return fallbacks;
  }

  const liveById = new Map<string, StaticEntity>();
  const liveByName = new Map<string, StaticEntity>();
  for (const tr of liveTraits) {
    if (!tr.id || !tr.name || tr.name.toLowerCase().startsWith('tft_')) continue;
    liveById.set(tr.id.toLowerCase(), tr);
    liveByName.set(tr.name.toLowerCase(), tr);
  }

  const result: StaticEntity[] = [];
  const seen = new Set<string>();

  for (const fb of fallbacks) {
    const live =
      liveById.get(fb.id.toLowerCase()) ??
      liveByName.get(fb.name.toLowerCase()) ??
      (fb.name_en ? liveByName.get(fb.name_en.toLowerCase()) : undefined);

    seen.add(fb.id.toLowerCase());
    if (live) {
      result.push({
        ...fb,
        ...live,
        id: fb.id,
        name: fb.name,
        name_en: live.name_en || live.mechanics?.name_en || fb.name_en,
        icon_url: isValidPngUrl(live.icon_url) ? live.icon_url : fb.icon_url,
        stats: {
          ...fb.stats,
          ...live.stats,
          breakpoints:
            live.stats?.breakpoints && live.stats.breakpoints.length > 0
              ? live.stats.breakpoints
              : fb.stats.breakpoints,
          descriptionVi: live.stats?.descriptionVi || fb.stats.descriptionVi,
          descriptionEn: live.stats?.descriptionEn || fb.stats.descriptionEn,
        },
      });
    } else {
      result.push(fb);
    }
  }

  return result;
}

function mergeSet19Augments(liveAugments: StaticEntity[]): StaticEntity[] {
  const fallbacks = buildSet19AugmentFallbacks();
  const byId = new Map<string, StaticEntity>();

  for (const aug of liveAugments) {
    const idLower = (aug.id || '').toLowerCase();
    if (!idLower || /_item$/i.test(idLower) || /^(?:da_|tft18_)/i.test(idLower)) {
      continue;
    }
    byId.set(idLower, aug);
  }

  for (const fb of fallbacks) {
    const existing = byId.get(fb.id.toLowerCase());
    if (!existing) {
      byId.set(fb.id.toLowerCase(), fb);
    } else {
      byId.set(fb.id.toLowerCase(), {
        ...existing,
        name_en: existing.name_en || existing.mechanics?.name_en || fb.name_en,
        icon_url: isValidPngUrl(existing.icon_url) ? existing.icon_url : fb.icon_url,
        stats: {
          ...fb.stats,
          ...existing.stats,
          descriptionVi: existing.stats?.descriptionVi || fb.stats?.descriptionVi,
          descriptionEn: existing.stats?.descriptionEn || fb.stats?.descriptionEn,
        },
        mechanics: {
          ...fb.mechanics,
          ...existing.mechanics,
          name_en: existing.mechanics?.name_en || existing.name_en || fb.mechanics?.name_en,
          desc_vi: existing.mechanics?.desc_vi || fb.mechanics?.desc_vi,
          desc_en: existing.mechanics?.desc_en || fb.mechanics?.desc_en,
        },
      });
    }
  }

  return Array.from(byId.values());
}

async function fetchDatabasePayload(): Promise<{
  champions: StaticEntity[];
  traits: StaticEntity[];
  items: StaticEntity[];
  augments: StaticEntity[];
  metaComps: MetaComp[];
  isLiveDb: boolean;
}> {
  const fallbackComps = getBaselineComps(ACTIVE_SET_ID);

  try {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return {
        champions: IS_SET_19 ? buildSet19ChampionFallbacks() : [],
        traits: IS_SET_19 ? buildSet19TraitFallbacks() : [],
        items: [],
        augments: IS_SET_19 ? buildSet19AugmentFallbacks() : [],
        metaComps: fallbackComps,
        isLiveDb: false,
      };
    }

    const [champRes, traitRes, itemRes, augmentRes, compRes] = await Promise.all([
      supabase
        .from('static_entities')
        .select('*')
        .eq('set_id', ACTIVE_SET_ID)
        .eq('entity_type', 'champion')
        .order('cost', { ascending: true }),
      supabase
        .from('static_entities')
        .select('*')
        .eq('set_id', ACTIVE_SET_ID)
        .eq('entity_type', 'trait')
        .order('name', { ascending: true }),
      supabase
        .from('static_entities')
        .select('*')
        .eq('set_id', ACTIVE_SET_ID)
        .eq('entity_type', 'item')
        .limit(900),
      supabase
        .from('static_entities')
        .select('*')
        .eq('set_id', ACTIVE_SET_ID)
        .eq('entity_type', 'augment')
        .limit(900),
      supabase
        .from('meta_comps')
        .select('*')
        .eq('set_id', ACTIVE_SET_ID)
        .order('avg_placement', { ascending: true })
        .limit(60),
    ]);

    const rawChamps = (champRes.data as StaticEntity[]) ?? [];
    const mergedChamps = IS_SET_19
      ? mergeSet19Champions(rawChamps)
      : rawChamps.filter((c) => c.cost >= 1 && c.cost <= 7 && !isNonPlayableUnit(c.id));
    const liveTraits = (traitRes.data as StaticEntity[]) ?? [];
    const mergedTraits = IS_SET_19 ? mergeSet19Traits(liveTraits) : liveTraits;
    const rawAugments = (augmentRes.data as StaticEntity[]) ?? [];
    const mergedAugments = IS_SET_19 ? mergeSet19Augments(rawAugments) : rawAugments;
    const traitMap = buildTraitEntityMap(mergedTraits, ACTIVE_SET_ID);

    const liveComps = (
      compRes.data && compRes.data.length > 0
        ? (compRes.data as MetaComp[])
        : fallbackComps
    ).map((comp) => {
      const withTraits = {
        ...comp,
        core_traits: enrichCoreTraits(comp.core_traits || [], traitMap),
      };
      return IS_SET_19 ? enrichSet19CompSpecialItems(withTraits, mergedChamps) : withTraits;
    });

    return {
      champions: mergedChamps,
      traits: mergedTraits,
      items: (itemRes.data as StaticEntity[]) ?? [],
      augments: mergedAugments,
      metaComps: liveComps,
      isLiveDb: rawChamps.length > 0,
    };
  } catch {
    return {
      champions: IS_SET_19 ? buildSet19ChampionFallbacks() : [],
      traits: IS_SET_19 ? buildSet19TraitFallbacks() : [],
      items: [],
      augments: IS_SET_19 ? buildSet19AugmentFallbacks() : [],
      metaComps: fallbackComps,
      isLiveDb: false,
    };
  }
}

export default async function DatabasePage() {
  const payload = await fetchDatabasePayload();
  const { augments, metaComps, isLiveDb } = payload;
  const { champions, traits, catalogItems, catalogAugments, referenceVersion } =
    applyDatabaseReference(ACTIVE_SET_ID, payload);

  const mechanicTables = getSetMechanicTables(ACTIVE_SET_ID);
  const iconDirectory = join(process.cwd(), 'public', 'icon');
  const specialIcons = (existsSync(iconDirectory) ? readdirSync(iconDirectory) : [])
    .filter((filename) => /^[a-z0-9-]+\.png$/.test(filename))
    .map((filename) => filename.slice(0, -4));

  return (
    <Suspense fallback={<DatabaseLoading />}>
      <DatabaseHubClient
        champions={champions}
        traits={traits}
        items={catalogItems}
        catalogItems={catalogItems}
        specialIcons={specialIcons}
        catalogAugments={catalogAugments}
        referenceVersion={referenceVersion}
        augments={augments}
        metaComps={metaComps}
        mechanicTables={mechanicTables}
        activeSetId={ACTIVE_SET_ID}
        isLiveDb={isLiveDb}
      />
    </Suspense>
  );
}
