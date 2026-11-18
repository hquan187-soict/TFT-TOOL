import React from 'react';
import { Metadata } from 'next';
import { StaticEntity, MetaComp } from '@/types/tft';
import { getSupabaseClient } from '@/lib/supabase/client';
import { TFT18_BASELINE_COMPS } from '@/lib/data/baseline-comps';
import { TFT18_CODEX_CHAMPIONS } from '@/lib/data/tft18-codex';
import { getSetMechanicTables } from '@/lib/data/set-tables';
import { buildTraitEntityMap, enrichCoreTraits } from '@/lib/adapters/trait-resolver';
import { DatabaseHubClient } from '@/components/database/DatabaseHubClient';

export const metadata: Metadata = {
  title: 'Thông Số & Bách Khoa Toàn Thư TFT Mùa 18 | TFT.VN',
  description:
    'Tra cứu tỉ lệ roll cửa hàng cấp 1-10, bể tướng, bảng tỉ lệ báu vật Tiên Hắc Ám, hộp Kim Cương, kỹ năng tướng tiếng Việt, mốc tộc/hệ và kho trang bị Đấu Trường Chân Lý.',
};

export const revalidate = 300; // ISR: 5-minute edge cache

const ACTIVE_SET_ID = process.env.NEXT_PUBLIC_ACTIVE_SET_ID ?? 'TFT18';

function normalizeChampionMergeKey(str: string): string {
  return str
    .toLowerCase()
    .replace(/^da_18_|^da_|^tft18_|^tft_/, '')
    .replace(/_ad$|_ap$|_base$|small$|18$/i, '')
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Merges live Supabase `static_entities` champions with curated `TFT18_CODEX_CHAMPIONS`
 * so live stats/icons take priority while guaranteeing ability metadata & complete roster coverage.
 */
function mergeChampionsWithCodex(liveChampions: StaticEntity[]): StaticEntity[] {
  if (!liveChampions || liveChampions.length === 0) {
    return TFT18_CODEX_CHAMPIONS;
  }

  const codexMap = new Map<string, StaticEntity>();
  for (const seed of TFT18_CODEX_CHAMPIONS) {
    codexMap.set(seed.id.toLowerCase(), seed);
    codexMap.set(normalizeChampionMergeKey(seed.id), seed);
    codexMap.set(normalizeChampionMergeKey(seed.name), seed);
  }

  // Filter out non-playable dummy/summon units with cost <= 0 or > 5 or raw internal keys
  const validLive = liveChampions.filter(
    (c) =>
      c.cost >= 1 &&
      c.cost <= 5 &&
      c.name &&
      !c.name.toLowerCase().startsWith('tft_') &&
      Array.isArray(c.traits) &&
      c.traits.length > 0
  );

  if (validLive.length === 0) {
    return TFT18_CODEX_CHAMPIONS;
  }

  return validLive.map((live) => {
    const seed =
      codexMap.get(live.id.toLowerCase()) ||
      codexMap.get(normalizeChampionMergeKey(live.id)) ||
      codexMap.get(normalizeChampionMergeKey(live.name));

    if (!seed) return live;

    return {
      ...live,
      icon_url:
        live.icon_url && !live.icon_url.includes('placeholder')
          ? live.icon_url
          : seed.icon_url,
      stats: {
        ...seed.stats,
        ...live.stats,
        ability: live.stats?.ability ?? seed.stats?.ability,
      },
      mechanics:
        live.mechanics && live.mechanics.type !== 'standard'
          ? live.mechanics
          : seed.mechanics,
    };
  });
}

async function fetchDatabasePayload(): Promise<{
  champions: StaticEntity[];
  traits: StaticEntity[];
  items: StaticEntity[];
  metaComps: MetaComp[];
  isLiveDb: boolean;
}> {
  try {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return {
        champions: TFT18_CODEX_CHAMPIONS,
        traits: [],
        items: [],
        metaComps: TFT18_BASELINE_COMPS,
        isLiveDb: false,
      };
    }

    const [champRes, traitRes, itemRes, compRes] = await Promise.all([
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
        .limit(800),
      supabase
        .from('meta_comps')
        .select('*')
        .eq('set_id', ACTIVE_SET_ID)
        .order('avg_placement', { ascending: true })
        .limit(60),
    ]);

    const rawChamps = (champRes.data as StaticEntity[]) ?? [];
    const mergedChamps = mergeChampionsWithCodex(rawChamps);
    const liveTraits = (traitRes.data as StaticEntity[]) ?? [];
    const traitMap = buildTraitEntityMap(liveTraits, ACTIVE_SET_ID);
    const liveComps = (
      compRes.data && compRes.data.length > 0
        ? (compRes.data as MetaComp[])
        : TFT18_BASELINE_COMPS
    ).map((comp) => ({
      ...comp,
      core_traits: enrichCoreTraits(comp.core_traits || [], traitMap),
    }));

    return {
      champions: mergedChamps,
      traits: liveTraits,
      items: (itemRes.data as StaticEntity[]) ?? [],
      metaComps: liveComps,
      isLiveDb: rawChamps.length > 0,
    };
  } catch {
    return {
      champions: TFT18_CODEX_CHAMPIONS,
      traits: [],
      items: [],
      metaComps: TFT18_BASELINE_COMPS,
      isLiveDb: false,
    };
  }
}

export default async function DatabasePage() {
  const { champions, traits, items, metaComps, isLiveDb } =
    await fetchDatabasePayload();

  const mechanicTables = getSetMechanicTables(ACTIVE_SET_ID);

  return (
    <DatabaseHubClient
      champions={champions}
      traits={traits}
      items={items}
      metaComps={metaComps}
      mechanicTables={mechanicTables}
      activeSetId={ACTIVE_SET_ID}
      isLiveDb={isLiveDb}
    />
  );
}
