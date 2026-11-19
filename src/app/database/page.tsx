import React from 'react';
import { Metadata } from 'next';
import { StaticEntity, MetaComp, ChampionAbility, RawCDragonAbility } from '@/types/tft';
import { getSupabaseClient } from '@/lib/supabase/client';
import { getBaselineComps } from '@/lib/data/baseline-comps';
import { TFT18_CODEX_CHAMPIONS } from '@/lib/data/tft18-codex';
import { SET19_CHAMPIONS } from '@/lib/adapters/set19-ground-truth';
import { getSetMechanicTables } from '@/lib/data/set-tables';
import { buildTraitEntityMap, enrichCoreTraits } from '@/lib/adapters/trait-resolver';
import { DatabaseHubClient } from '@/components/database/DatabaseHubClient';

export const metadata: Metadata = {
  title: 'Thông Số & Bách Khoa Toàn Thư TFT Mùa 19 | TFT.VN',
  description:
    'Tra cứu tỉ lệ roll cửa hàng cấp 1-11, kích thước bể tướng, kinh tế vòng đấu, cơ chế mở khóa Mùa 19, kỹ năng tướng tiếng Việt, mốc tộc/hệ và kho trang bị Đấu Trường Chân Lý.',
};

export const revalidate = 300; // ISR: 5-minute edge cache

const ACTIVE_SET_ID = process.env.NEXT_PUBLIC_ACTIVE_SET_ID ?? 'TFT19';

const NON_PLAYABLE_OR_DUPLICATE_IDS = new Set<string>([
  'tft_bluegolem',
  'tft9_slime_crab',
  'tft_trainingdummy',
  'tft_voidspawn',
  'tft_krug',
  'tft_murkwolf',
  'tft_murkwolfmini',
  'tft_razorbeak',
  'tft_razorbeakmini',
  'tft_riftherald',
  'tft_elderdragon',
  'tft5_emblemarmorykey',
  'tft_armorykeycompleted',
  'tft_armorykeycomponent',
  'tft_armorykeyornn',
  'tft_armorykeysupport',
  'tft6_mercenarychest',
  // Lux Avatar element shop transforms (deduplicate onto DA_Lux18_Base)
  'da_lux18_blackthorn',
  'da_lux18_blossom',
  'da_18_lux_coven',
  'da_18_lux_elderwood',
  'da_18_lux_fae',
  'da_18_lux_inferno',
  'da_18_lux_moonbeam',
  'da_18_lux_primal',
  'da_18_lux_sunbeam',
]);

function normalizeChampionMergeKey(str: string): string {
  return str
    .toLowerCase()
    .replace(/^da_18_|^da_|^tft18_|^tft_/, '')
    .replace(/_ad$|_ap$|_base$|small$|18$/i, '')
    .replace(/[^a-z0-9]/g, '');
}

function hasCleanAbility(ability?: ChampionAbility | RawCDragonAbility): boolean {
  if (!ability) return false;
  const text =
    'description' in ability && typeof ability.description === 'string'
      ? ability.description
      : 'desc' in ability && typeof ability.desc === 'string'
      ? ability.desc
      : '';
  if (!text.trim()) return false;
  if (/[@{}<>]|%i:/i.test(text)) return false;
  return true;
}

function isValidPngUrl(url?: string): boolean {
  if (!url) return false;
  if (url.includes('placeholder') || url.endsWith('/none') || /\.(tex|dds)$/i.test(url) || url.includes('{')) {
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
    stats: {},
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

/**
 * Merges live Supabase `static_entities` champions with verified CDragon fallback codex,
 * filtering out PvE dummies & duplicate Avatar variants while guaranteeing 1g–7g coverage.
 */
function mergeChampionsWithCodex(
  liveChampions: StaticEntity[],
  activeSetId: string = ACTIVE_SET_ID
): StaticEntity[] {
  const isSet19 = activeSetId.toUpperCase().includes('19');
  if (!liveChampions || liveChampions.length === 0) {
    return isSet19 ? buildSet19ChampionFallbacks() : TFT18_CODEX_CHAMPIONS;
  }

  const seenIds = new Set<string>();
  const validLive = liveChampions.filter((c) => {
    const idLower = (c.id || '').toLowerCase();
    if (!idLower || seenIds.has(idLower) || NON_PLAYABLE_OR_DUPLICATE_IDS.has(idLower)) {
      return false;
    }
    if (
      c.cost < 1 ||
      c.cost > 7 ||
      !c.name ||
      c.name.toLowerCase().startsWith('tft_') ||
      !Array.isArray(c.traits) ||
      c.traits.length === 0
    ) {
      return false;
    }
    seenIds.add(idLower);
    return true;
  });

  if (validLive.length === 0) {
    return isSet19 ? buildSet19ChampionFallbacks() : TFT18_CODEX_CHAMPIONS;
  }

  if (isSet19) {
    return validLive.map((live) => {
      const cleanMechanics: StaticEntity['mechanics'] =
        live.mechanics && (live.mechanics.type === 'unlockable' || Boolean((live.mechanics as { isLocked?: boolean }).isLocked))
          ? live.mechanics
          : {
              type: 'standard',
              name_en: live.mechanics?.name_en,
              desc_vi: live.mechanics?.desc_vi,
              desc_en: live.mechanics?.desc_en,
              ability_name_en: live.mechanics?.ability_name_en,
              traits_en: live.mechanics?.traits_en,
            };
      return {
        ...live,
        mechanics: cleanMechanics,
      };
    });
  }

  const codexMap = new Map<string, StaticEntity>();
  for (const seed of TFT18_CODEX_CHAMPIONS) {
    codexMap.set(seed.id.toLowerCase(), seed);
    codexMap.set(normalizeChampionMergeKey(seed.id), seed);
    codexMap.set(normalizeChampionMergeKey(seed.name), seed);
  }

  return validLive.map((live) => {
    const seed =
      codexMap.get(live.id.toLowerCase()) ||
      codexMap.get(normalizeChampionMergeKey(live.id)) ||
      codexMap.get(normalizeChampionMergeKey(live.name));

    const cleanMechanics: StaticEntity['mechanics'] =
      live.mechanics && live.mechanics.type === 'unlockable'
        ? live.mechanics
        : {
            type: 'standard',
            name_en: live.mechanics?.name_en,
            desc_vi: live.mechanics?.desc_vi,
            desc_en: live.mechanics?.desc_en,
            ability_name_en: live.mechanics?.ability_name_en,
            traits_en: live.mechanics?.traits_en,
          };

    if (!seed) {
      return {
        ...live,
        mechanics: cleanMechanics,
      };
    }

    const useLiveAbility = hasCleanAbility(live.stats?.ability);

    return {
      ...live,
      icon_url: isValidPngUrl(live.icon_url) ? live.icon_url : seed.icon_url,
      stats: {
        ...seed.stats,
        ...live.stats,
        ability: useLiveAbility ? live.stats?.ability : seed.stats?.ability,
      },
      mechanics: cleanMechanics,
    };
  });
}

async function fetchDatabasePayload(): Promise<{
  champions: StaticEntity[];
  traits: StaticEntity[];
  items: StaticEntity[];
  augments: StaticEntity[];
  metaComps: MetaComp[];
  isLiveDb: boolean;
}> {
  try {
    const isSet19 = ACTIVE_SET_ID.toUpperCase().includes('19');
    const fallbackComps = getBaselineComps(ACTIVE_SET_ID);
    const supabase = getSupabaseClient();
    if (!supabase) {
      return {
        champions: isSet19 ? buildSet19ChampionFallbacks() : TFT18_CODEX_CHAMPIONS,
        traits: [],
        items: [],
        augments: [],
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
    const mergedChamps = mergeChampionsWithCodex(rawChamps, ACTIVE_SET_ID);
    const liveTraits = (traitRes.data as StaticEntity[]) ?? [];
    const traitMap = buildTraitEntityMap(liveTraits, ACTIVE_SET_ID);
    const liveComps = (
      compRes.data && compRes.data.length > 0
        ? (compRes.data as MetaComp[])
        : fallbackComps
    ).map((comp) => ({
      ...comp,
      core_traits: enrichCoreTraits(comp.core_traits || [], traitMap),
    }));

    return {
      champions: mergedChamps,
      traits: liveTraits,
      items: (itemRes.data as StaticEntity[]) ?? [],
      augments: (augmentRes.data as StaticEntity[]) ?? [],
      metaComps: liveComps,
      isLiveDb: rawChamps.length > 0,
    };
  } catch {
    const isSet19 = ACTIVE_SET_ID.toUpperCase().includes('19');
    const fallbackComps = getBaselineComps(ACTIVE_SET_ID);
    return {
      champions: isSet19 ? buildSet19ChampionFallbacks() : TFT18_CODEX_CHAMPIONS,
      traits: [],
      items: [],
      augments: [],
      metaComps: fallbackComps,
      isLiveDb: false,
    };
  }
}

export default async function DatabasePage() {
  const { champions, traits, items, augments, metaComps, isLiveDb } =
    await fetchDatabasePayload();

  const mechanicTables = getSetMechanicTables(ACTIVE_SET_ID);

  return (
    <DatabaseHubClient
      champions={champions}
      traits={traits}
      items={items}
      augments={augments}
      metaComps={metaComps}
      mechanicTables={mechanicTables}
      activeSetId={ACTIVE_SET_ID}
      isLiveDb={isLiveDb}
    />
  );
}
