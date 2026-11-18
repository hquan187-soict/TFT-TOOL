import React from 'react';
import type { Metadata } from 'next';
import { MetaComp, StaticEntity } from '@/types/tft';
import { getSupabaseClient } from '@/lib/supabase/client';
import { TFT18_BASELINE_COMPS } from '@/lib/data/baseline-comps';
import {
  createEntityResolverIndex,
  generateBilingualCompTitle,
  isGarbageCompTitle,
  resolveUnit,
} from '@/lib/adapters/entity-resolver';
import {
  TierBucketKey,
  TierListClient,
  TierListCompItem,
} from '@/components/meta/TierListClient';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Bảng Xếp Hạng Meta ĐTCL | TFT.VN',
  description:
    'Phân hạng đội hình theo điểm Bayesian từ dữ liệu Thách Đấu đa khu vực (VN2, KR, NA1, EUW1).',
};

const OUTDATED_MOCK_SIGNATURES = new Set([
  'corki-rumble-gangplank-vi',
  'silco-sevika-singed-warwick',
]);

function mapCompToTierBucket(comp: MetaComp): TierBucketKey {
  const override = comp.tier_override;
  if (
    override === 'S' ||
    override === 'A' ||
    override === 'B' ||
    override === 'C' ||
    override === 'D'
  ) {
    return override;
  }
  if (comp.avg_placement <= 3.9) return 'S';
  if (comp.avg_placement <= 4.2) return 'A';
  if (comp.avg_placement <= 4.5) return 'B';
  if (comp.avg_placement <= 4.8) return 'C';
  return 'D';
}

async function fetchTierListData(): Promise<{
  comps: MetaComp[];
  entities: StaticEntity[];
  activeSetId: string;
}> {
  const activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT18';
  const supabase = getSupabaseClient();

  if (!supabase) {
    return { comps: TFT18_BASELINE_COMPS, entities: [], activeSetId };
  }

  try {
    const [compsRes, entitiesRes] = await Promise.all([
      supabase
        .from('meta_comps')
        .select('*')
        .eq('set_id', activeSetId)
        .order('avg_placement', { ascending: true })
        .limit(60),
      supabase
        .from('static_entities')
        .select('id, set_id, entity_type, name, icon_url, cost, traits, stats, mechanics')
        .eq('set_id', activeSetId)
        .in('entity_type', ['champion', 'trait'])
        .limit(300),
    ]);

    const rawComps =
      !compsRes.error && Array.isArray(compsRes.data) && compsRes.data.length > 0
        ? (compsRes.data as MetaComp[]).filter(
            (c) => !OUTDATED_MOCK_SIGNATURES.has(c.comp_signature)
          )
        : TFT18_BASELINE_COMPS;

    const entities =
      !entitiesRes.error && Array.isArray(entitiesRes.data)
        ? (entitiesRes.data as StaticEntity[])
        : [];

    return { comps: rawComps, entities, activeSetId };
  } catch {
    return { comps: TFT18_BASELINE_COMPS, entities: [], activeSetId };
  }
}

export default async function TierListPage() {
  const { comps, entities, activeSetId } = await fetchTierListData();
  const resolverIndex = createEntityResolverIndex(entities, activeSetId);
  const setNumber = activeSetId.replace(/\D/g, '') || '18';

  const items: TierListCompItem[] = comps.map((comp) => {
    const generated = generateBilingualCompTitle(
      comp.core_traits || [],
      comp.core_units || [],
      resolverIndex
    );
    const nameVi = !isGarbageCompTitle(comp.custom_name)
      ? (comp.custom_name as string)
      : generated.vi;
    const nameEn = !isGarbageCompTitle(comp.guide_notes?.custom_name_en)
      ? (comp.guide_notes?.custom_name_en as string)
      : generated.en;
    const isSpicy: boolean =
      comp.tier_override === 'Spicy' ||
      Boolean(comp.guide_notes?.is_spicy) ||
      (comp.games_count < 500 && Number(comp.avg_placement) < 3.6);

    const units = (comp.core_units || []).slice(0, 7).map((unit) => {
      const resolved = resolveUnit(unit.champion_id, { index: resolverIndex });
      return {
        championId: unit.champion_id,
        nameVi: resolved?.nameVi || unit.name,
        nameEn: resolved?.nameEn || unit.name,
        iconUrl: resolved?.iconUrl || unit.icon_url,
        cost: resolved?.cost || unit.cost || 1,
      };
    });

    return {
      signature: comp.comp_signature,
      bucket: mapCompToTierBucket(comp),
      nameVi,
      nameEn,
      isSpicy,
      avgPlacement: Number(comp.avg_placement),
      top4Rate: Number(comp.top4_rate),
      units,
    };
  });

  return <TierListClient comps={items} setNumber={setNumber} />;
}
