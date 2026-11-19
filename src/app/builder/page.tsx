import React, { Suspense } from 'react';
import { Metadata } from 'next';
import {
  MetaComp,
  Set19UnlockableMechanic,
  StaticEntity,
} from '@/types/tft';
import { getSupabaseClient } from '@/lib/supabase/client';
import { getBaselineComps } from '@/lib/data/baseline-comps';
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
    'Công cụ xếp đội hình TFT 28 ô chuẩn xác, tự động tính mốc tộc/hệ, ghép trang bị và tạo mã Team Planner / link chia sẻ tức thì.',
};

export const revalidate = 300; // 5-minute ISR cache

const ACTIVE_SET_ID = process.env.NEXT_PUBLIC_ACTIVE_SET_ID ?? 'TFT19';

function isValidPngUrl(url?: string | null): boolean {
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

/**
 * Guarantees all 94 Set 19 playable champions (1g–7g) by merging live Supabase rows
 * with `SET19_CHAMPIONS` ground truth (preserving unlock flags & Baron Nashor 2-slot).
 */
function mergeChampionsWithGroundTruth(
  liveChampions: StaticEntity[],
  activeSetId: string
): StaticEntity[] {
  const isSet19 = activeSetId.toUpperCase().includes('19');
  if (!isSet19 && liveChampions.length > 0) {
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
      icon_url: isValidPngUrl(live?.icon_url) ? live!.icon_url : gt.icon,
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
  if (!isSet19 && liveTraits.length > 0) {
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

async function fetchBuilderPayload(): Promise<{
  champions: StaticEntity[];
  traits: StaticEntity[];
  items: StaticEntity[];
  metaComps: MetaComp[];
}> {
  const fallbackComps = getBaselineComps(ACTIVE_SET_ID);

  try {
    const supabase = getSupabaseClient();
    if (!supabase) {
      const traits = mergeTraitsWithGroundTruth([], ACTIVE_SET_ID);
      return {
        champions: mergeChampionsWithGroundTruth([], ACTIVE_SET_ID),
        traits,
        items: [],
        metaComps: fallbackComps,
      };
    }

    const [champRes, traitRes, itemRes, compRes] = await Promise.all([
      supabase
        .from('static_entities')
        .select('*')
        .eq('set_id', ACTIVE_SET_ID)
        .eq('entity_type', 'champion')
        .order('cost', { ascending: true })
        .limit(1000),
      supabase
        .from('static_entities')
        .select('*')
        .eq('set_id', ACTIVE_SET_ID)
        .eq('entity_type', 'trait')
        .order('name', { ascending: true })
        .limit(1000),
      supabase
        .from('static_entities')
        .select('*')
        .eq('set_id', ACTIVE_SET_ID)
        .eq('entity_type', 'item')
        .limit(1000),
      supabase
        .from('meta_comps')
        .select('*')
        .eq('set_id', ACTIVE_SET_ID)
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

    const champions = mergeChampionsWithGroundTruth(rawChampions, ACTIVE_SET_ID);
    const traits = mergeTraitsWithGroundTruth(rawTraits, ACTIVE_SET_ID);
    const traitMap = buildTraitEntityMap(traits, ACTIVE_SET_ID);
    const metaComps = rawComps.map((comp) => ({
      ...comp,
      core_traits: enrichCoreTraits(comp.core_traits || [], traitMap),
    }));

    return {
      champions,
      traits,
      items: rawItems,
      metaComps,
    };
  } catch {
    return {
      champions: mergeChampionsWithGroundTruth([], ACTIVE_SET_ID),
      traits: mergeTraitsWithGroundTruth([], ACTIVE_SET_ID),
      items: [],
      metaComps: fallbackComps,
    };
  }
}

interface BuilderPageProps {
  searchParams: Promise<{
    code?: string;
    board?: string;
    comp?: string;
  }>;
}

export default async function BuilderPage({ searchParams }: BuilderPageProps) {
  const [resolvedParams, { champions, traits, items, metaComps }] = await Promise.all([
    searchParams,
    fetchBuilderPayload(),
  ]);

  const initialCode = resolvedParams.board || resolvedParams.code || '';
  const initialCompSignature = resolvedParams.comp || '';
  const setNumber = ACTIVE_SET_ID.replace(/\D/g, '') || '19';

  return (
    <div className="space-y-4">
      {/* Single-Row Header (py-3) */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight truncate">
            Xếp Đội Hình 28 Ô
          </h1>
          <p className="text-xs text-[var(--text-secondary)] truncate">
            Kéo thả tướng, ghép trang bị, tự động tính mốc tộc/hệ (K/DA ★, Ấn +1, Baron 2 Ô) và chia sẻ mã đội.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="px-2.5 py-1 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums">
            Mùa {setNumber} · {champions.length} Tướng · {traits.length} Tộc/Hệ
          </span>
        </div>
      </div>

      {/* Builder Workspace Client */}
      <Suspense fallback={<BuilderLoading />}>
        <BuilderClient
          initialCode={initialCode}
          initialCompSignature={initialCompSignature}
          allChampions={champions}
          allTraits={traits}
          allItems={items}
          metaComps={metaComps}
          activeSetId={ACTIVE_SET_ID}
        />
      </Suspense>
    </div>
  );
}
