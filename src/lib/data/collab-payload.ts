import { getSet19UnitArt } from '@/lib/data/set19-unit-art';
import { reconcileSet19ChampionMechanics } from '@/lib/adapters/set-mechanic';
import { unstable_cache } from 'next/cache';
import {
  EntityTelemetry,
  MetaComp,
  StaticEntity,
} from '@/types/tft';
import { ACTIVE_SET_ID } from '@/lib/config/set';
import { getDataPatch, getCachedSyncStatuses, resolveLiveRankedSource } from '@/lib/sync/sync-status';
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
  isHiddenOrDummyTrait,
} from '@/lib/adapters/trait-resolver';
import { COLLAB_RULES } from '@/lib/collab/types';

const OUTDATED_MOCK_SIGNATURES = new Set<string>([
  'corki-rumble-gangplank-vi',
  'silco-sevika-singed-warwick',
]);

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

function isExcludedLegacyEntity(
  id: string,
  iconUrl?: string,
  isSet19 = true
): boolean {
  if (!id) return true;
  const lowerId = id.toLowerCase();
  if (isSet19 && /^(?:da_18_|da_|tft18_)/i.test(lowerId)) return true;
  const icon = (iconUrl || '').toLowerCase();
  if (icon.includes('set18_mechanicicon') || icon.includes('zaps/wands')) {
    return true;
  }
  return false;
}

function mergeChampionsWithGroundTruth(
  liveChampions: StaticEntity[],
  activeSetId: string
): StaticEntity[] {
  const isSet19 = activeSetId.toUpperCase().includes('19');
  const filteredLive = liveChampions.filter(
    (c) =>
      c &&
      c.id &&
      !isExcludedLegacyEntity(c.id, c.icon_url, isSet19) &&
      !isNonPlayableUnit(c.id) &&
      c.cost >= 1 &&
      c.cost <= 7
  );

  if (!isSet19 && filteredLive.length > 0) {
    return filteredLive;
  }

  const liveByKey = new Map<string, StaticEntity>();
  for (const row of filteredLive) {
    liveByKey.set(row.id.toLowerCase(), row);
    if (row.name) liveByKey.set(row.name.trim().toLowerCase(), row);
    const nameEn = row.name_en || row.mechanics?.name_en;
    if (nameEn) liveByKey.set(nameEn.trim().toLowerCase(), row);
  }

  return SET19_CHAMPIONS.map((gt): StaticEntity => {
    const live =
      liveByKey.get(gt.id.toLowerCase()) ??
      liveByKey.get(gt.name.toLowerCase()) ??
      liveByKey.get(gt.nameEn.toLowerCase());

    const mechanics = reconcileSet19ChampionMechanics(gt, live?.mechanics);

    const rawRange = live?.stats?.range;
    const resolvedRange =
      typeof rawRange === 'number' && rawRange > 1
        ? rawRange
        : gt.range ?? rawRange ?? 1;

    return {
      id: live?.id || gt.id,
      set_id: live?.set_id || activeSetId,
      entity_type: 'champion',
      name: live?.name || gt.name,
      name_en: live?.name_en || live?.mechanics?.name_en || gt.nameEn,
      icon_url: getSet19UnitArt(gt.id) ?? (isValidPngUrl(live?.icon_url) ? live!.icon_url : gt.icon),
      cost:
        live?.cost && live.cost >= 1 && live.cost <= 7 ? live.cost : gt.cost,
      traits: gt.traits,
      stats: {
        ...(live?.stats || {}),
        range: resolvedRange,
      },
      mechanics,
    };
  }).sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name, 'vi'));
}

function mergeTraitsWithGroundTruth(
  liveTraits: StaticEntity[],
  activeSetId: string
): StaticEntity[] {
  const isSet19 = activeSetId.toUpperCase().includes('19');
  const filteredLive = liveTraits.filter(
    (tr) =>
      tr &&
      tr.id &&
      tr.name &&
      !isExcludedLegacyEntity(tr.id, tr.icon_url, isSet19) &&
      !isHiddenOrDummyTrait(tr.name)
  );

  if (!isSet19 && filteredLive.length > 0) {
    return filteredLive;
  }

  const liveByKey = new Map<string, StaticEntity>();
  for (const tr of filteredLive) {
    liveByKey.set(tr.id.toLowerCase(), tr);
    if (tr.name) liveByKey.set(tr.name.trim().toLowerCase(), tr);
    const nameEn = tr.name_en || tr.mechanics?.name_en;
    if (nameEn) liveByKey.set(nameEn.trim().toLowerCase(), tr);
  }

  return SET19_TRAITS.map((gt): StaticEntity => {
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
  }).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
}

function buildFallbackSonaChampion(activeSetId: string): StaticEntity {
  const gtSona = SET19_CHAMPIONS.find(
    (c) => c.id.toLowerCase() === COLLAB_RULES.SONA_CHAMPION_ID.toLowerCase()
  );
  if (gtSona) {
    return {
      id: gtSona.id,
      set_id: activeSetId,
      entity_type: 'champion',
      name: gtSona.name,
      name_en: gtSona.nameEn,
      icon_url: getSet19UnitArt(gtSona.id) ?? gtSona.icon,
      cost: gtSona.cost,
      traits: gtSona.traits,
      stats: {
        range: gtSona.range ?? 10,
      },
      mechanics: {
        type: 'unlockable',
        name_en: gtSona.nameEn,
        traits_en: gtSona.traitsEn,
        isLocked: true,
        unlockCategory: gtSona.unlockCategory || 'chase',
        unlockCondition_vi:
          gtSona.unlockCondition_vi ||
          'Đạt Cấp 10 và kích hoạt đủ 15 lần Truyền Cảm Hứng của hệ Hợp Tác / Collab',
        unlockCondition_en:
          gtSona.unlockCondition_en ||
          'Reach Level 10 and trigger 15 Collab Inspirations in player combat',
        slotsRequired: gtSona.slotsRequired ?? 1,
      },
    };
  }

  return {
    id: COLLAB_RULES.SONA_CHAMPION_ID,
    set_id: activeSetId,
    entity_type: 'champion',
    name: 'Sona',
    name_en: 'Sona',
    icon_url:
      'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champion-icons/37.png',
    cost: 7,
    traits: ['Nhà Sản Xuất', 'Hợp Tác'],
    stats: { range: 10 },
    mechanics: {
      type: 'unlockable',
      name_en: 'Sona',
      traits_en: ['Producer', 'Collab'],
      isLocked: true,
      unlockCategory: 'chase',
      unlockCondition_vi:
        'Đạt Cấp 10 và kích hoạt đủ 15 lần Truyền Cảm Hứng của hệ Hợp Tác / Collab',
      unlockCondition_en:
        'Reach Level 10 and trigger 15 Collab Inspirations in player combat',
      slotsRequired: 1,
    },
  };
}

async function fetchCollabPayload(): Promise<{
  champions: StaticEntity[];
  traits: StaticEntity[];
  metaComps: MetaComp[];
  telemetry: EntityTelemetry[];
  sonaChampion: StaticEntity;
}> {
  const isSet19 = ACTIVE_SET_ID.toUpperCase().includes('19');
  const fallbackComps = getBaselineComps(ACTIVE_SET_ID);

  let rawChampions: StaticEntity[] = [];
  let rawTraits: StaticEntity[] = [];
  let rawComps: MetaComp[] = fallbackComps;
  let telemetry: EntityTelemetry[] = [];

  const supabase = getSupabaseClient();
  if (supabase) {
    const fetchPagedStaticEntities = async (): Promise<StaticEntity[]> => {
      const PAGE = 1000;
      const all: StaticEntity[] = [];
      for (let from = 0; from < 5000; from += PAGE) {
        const { data, error } = await supabase
          .from('static_entities')
          .select(
            'id, set_id, entity_type, name, icon_url, cost, traits, stats, mechanics'
          )
          .eq('set_id', ACTIVE_SET_ID)
          .in('entity_type', ['champion', 'trait'])
          .order('id', { ascending: true })
          .range(from, from + PAGE - 1);
        if (error || !Array.isArray(data)) break;
        const rows = data as StaticEntity[];
        all.push(...rows);
        if (rows.length < PAGE) break;
      }
      return all;
    };

    const fetchOptionalTelemetry = async (): Promise<EntityTelemetry[]> => {
      try {
        const { data, error } = await supabase
          .from('entity_telemetry')
          .select('*')
          .eq('set_id', ACTIVE_SET_ID)
          .limit(1000);
        if (!error && Array.isArray(data)) {
          return data as EntityTelemetry[];
        }
      } catch {
        // Optional table (migration 002 may not be applied yet)
      }
      return [];
    };

    try {
      const [staticRows, compsRes, telRows, syncStatus] = await Promise.all([
        fetchPagedStaticEntities(),
        supabase
          .from('meta_comps')
          .select('*')
          .eq('set_id', ACTIVE_SET_ID)
          .order('avg_placement', { ascending: true })
          .limit(120),
        fetchOptionalTelemetry(),
        getCachedSyncStatuses(),
      ]);
      // Same source rule as the homepage: live patch rows when published, else PBE reference rows
      const patchLabel = await getDataPatch(ACTIVE_SET_ID);
      const hasLiveData = Boolean(resolveLiveRankedSource(syncStatus?.byJob, ACTIVE_SET_ID, patchLabel));

      rawChampions = staticRows.filter((e) => e.entity_type === 'champion');
      rawTraits = staticRows.filter((e) => e.entity_type === 'trait');
      const liveTelemetry = hasLiveData ? telRows.filter((row) => row.patch === patchLabel) : [];
      telemetry = liveTelemetry.length > 0 ? liveTelemetry : telRows.filter(row => /pbe/i.test(row.patch));

      if (
        !compsRes.error &&
        Array.isArray(compsRes.data) &&
        compsRes.data.length > 0
      ) {
        const clean = (compsRes.data as MetaComp[]).filter(
          (c) =>
            c &&
            !OUTDATED_MOCK_SIGNATURES.has(c.comp_signature) &&
            (!isSet19 || !/^tft18-/i.test(c.comp_signature))
        );
        const ranked = hasLiveData
          ? clean.filter((c) => c.patch === patchLabel && c.games_count > 0)
          : [];
        const reference = clean.filter((c) => /pbe/i.test(c.patch));
        if (clean.length > 0) {
          rawComps = ranked.length > 0 ? ranked : reference.length > 0 ? reference : clean;
        }
      }
    } catch {
      // Gracefully fall back to Set 19 ground truth & baseline comps
    }
  }

  const champions = mergeChampionsWithGroundTruth(rawChampions, ACTIVE_SET_ID);
  const traits = mergeTraitsWithGroundTruth(rawTraits, ACTIVE_SET_ID);
  const traitMap = buildTraitEntityMap(traits, ACTIVE_SET_ID);
  const metaComps = rawComps.map((comp) => enrichSet19CompSpecialItems({
    ...comp,
    core_traits: enrichCoreTraits(comp.core_traits || [], traitMap),
  }, champions));

  const sonaChampion =
    champions.find(
      (c) => c.id.toLowerCase() === COLLAB_RULES.SONA_CHAMPION_ID.toLowerCase()
    ) ?? buildFallbackSonaChampion(ACTIVE_SET_ID);

  return {
    champions,
    traits,
    metaComps,
    telemetry,
    sonaChampion,
  };
}

export const getCachedCollabPayload = unstable_cache(
  async () => fetchCollabPayload(),
  ['collab-payload-v2', ACTIVE_SET_ID],
  { revalidate: 3600, tags: ['meta-comps', 'curated-tiers'] }
);
