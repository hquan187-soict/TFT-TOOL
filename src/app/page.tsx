import { getSet19UnitArt } from '@/lib/data/set19-unit-art';
import React from 'react';
import {
  CompUnit,
  EntityTelemetry,
  HexPosition,
  MetaComp,
  StaticEntity,
} from '@/types/tft';
import { getSupabaseClient } from '@/lib/supabase/client';
import { getSystemSyncStatuses, SystemSyncStatusResult } from '@/lib/sync/sync-status';
import {
  CompDataSource,
  CompListClient,
} from '@/components/comps/CompListClient';
import { enrichSet19CompSpecialItems, getBaselineComps } from '@/lib/data/baseline-comps';
import { equipmentForSet } from '@/lib/data/catalog/equipment';
import {
  buildItemEntityMap,
  normalizeItemKey,
  resolveItemEntity,
} from '@/lib/adapters/item-resolver';
import { buildTraitEntityMap, enrichCoreTraits } from '@/lib/adapters/trait-resolver';
import {
  createEntityResolverIndex,
  EntityResolverIndex,
  resolveItem,
  resolveUnit,
} from '@/lib/adapters/entity-resolver';

export const revalidate = 300; // ISR: revalidate every 5 minutes

const ACTIVE_SET_ID = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19';

// ─── Tier sort order ─────────────────────────────────────────────────────────

const TIER_ORDER: Record<string, number> = {
  SPECIAL: 0,
  S: 0,
  A: 1,
  B: 2,
  C: 3,
  D: 4,
  Spicy: 5,
};

function sortComps(comps: MetaComp[]): MetaComp[] {
  return [...comps].sort((a, b) => {
    const pinA = a.is_pinned ? 0 : 1;
    const pinB = b.is_pinned ? 0 : 1;
    if (pinA !== pinB) return pinA - pinB;

    const tierA = TIER_ORDER[a.tier_override ?? 'B'] ?? 2;
    const tierB = TIER_ORDER[b.tier_override ?? 'B'] ?? 2;
    if (tierA !== tierB) return tierA - tierB;

    return Number(a.avg_placement) - Number(b.avg_placement);
  });
}

// ─── Champion & Item Canonical Resolution ────────────────────────────────────

function normalizeChampionKey(idOrName: string): string {
  return idOrName
    .toLowerCase()
    .replace(/^tft\d+_/, '')
    .replace(/^tft_/, '')
    .replace(/^da_\d+_/, '')
    .replace(/^da_/, '')
    .replace(/\d+$/, '')
    .replace(/[^a-z0-9]/g, '');
}

function findChampionEntity(
  idOrName: string,
  entityMap: Map<string, StaticEntity>
): StaticEntity | undefined {
  if (!idOrName) return undefined;
  const rawKey = idOrName.toLowerCase();
  const cleanKey = normalizeChampionKey(idOrName);
  return (
    entityMap.get(idOrName) ??
    entityMap.get(rawKey) ??
    entityMap.get(cleanKey) ??
    entityMap.get(`tft19_${cleanKey}`) ??
    entityMap.get(`da_18_${cleanKey}`) ??
    entityMap.get(`da_${cleanKey}`) ??
    entityMap.get(`tft18_${cleanKey}`) ??
    entityMap.get(`tft_${cleanKey}`)
  );
}

/**
 * Preserves canonical item IDs/slugs (never overwriting them with icon URLs)
 * so `<EntityTrigger type="item" id={...}>`, `/builder?code=...`, and
 * `PinnedCompsContext` receive valid item identifiers.
 */
function resolveCanonicalItemId(
  rawItem: string,
  itemMap: Map<string, StaticEntity>,
  resolverIndex: EntityResolverIndex
): string {
  if (!rawItem || typeof rawItem !== 'string') return rawItem;
  const trimmed = rawItem.trim();
  if (!trimmed) return rawItem;

  const fromIndex = resolveItem(trimmed, { index: resolverIndex });
  if (fromIndex?.id && !/^https?:\/\//i.test(fromIndex.id)) {
    return fromIndex.id;
  }

  const fromMap = resolveItemEntity(trimmed, itemMap);
  if (fromMap?.id && !/^https?:\/\//i.test(fromMap.id)) {
    return fromMap.id;
  }

  const slug = normalizeItemKey(trimmed);
  return slug || trimmed;
}

function enrichCompUnits(
  units: CompUnit[],
  championMap: Map<string, StaticEntity>,
  itemMap: Map<string, StaticEntity>,
  resolverIndex: EntityResolverIndex
): CompUnit[] {
  return units.map((unit) => {
    const entity =
      findChampionEntity(unit.champion_id, championMap) ??
      findChampionEntity(unit.name, championMap);
    const resolvedUnit =
      resolveUnit(unit.champion_id, { index: resolverIndex }) ??
      (unit.name ? resolveUnit(unit.name, { index: resolverIndex }) : null);

    const canonicalChampionId = entity?.id || resolvedUnit?.id || unit.champion_id;
    const canonicalBisItems = (unit.bis_items || []).map((rawItem) =>
      resolveCanonicalItemId(rawItem, itemMap, resolverIndex)
    );

    return {
      ...unit,
      champion_id: canonicalChampionId,
      name: entity?.name || resolvedUnit?.nameVi || unit.name,
      icon_url: getSet19UnitArt(resolvedUnit?.id) ?? (entity?.icon_url || resolvedUnit?.iconUrl || unit.icon_url),
      cost: ((entity?.cost || resolvedUnit?.cost || unit.cost) as CompUnit['cost']),
      bis_items: canonicalBisItems,
    };
  });
}

function enrichBoardPositioning(
  positions: HexPosition[],
  championMap: Map<string, StaticEntity>,
  itemMap: Map<string, StaticEntity>,
  resolverIndex: EntityResolverIndex
): HexPosition[] {
  return positions.map((pos) => {
    const entity = findChampionEntity(pos.champion_id, championMap);
    const resolvedUnit = resolveUnit(pos.champion_id, { index: resolverIndex });

    const canonicalChampionId = entity?.id || resolvedUnit?.id || pos.champion_id;
    const canonicalItems = pos.items?.map((rawItem) =>
      resolveCanonicalItemId(rawItem, itemMap, resolverIndex)
    );

    return {
      ...pos,
      champion_id: canonicalChampionId,
      icon_url: getSet19UnitArt(resolvedUnit?.id) ?? (entity?.icon_url || resolvedUnit?.iconUrl || pos.icon_url),
      cost: ((entity?.cost || resolvedUnit?.cost || pos.cost) as HexPosition['cost']),
      items: canonicalItems,
    };
  });
}

const OUTDATED_MOCK_SIGNATURES = new Set([
  'corki-rumble-gangplank-vi',
  'silco-sevika-singed-warwick',
]);

function enrichCompsWithEntities(
  rawComps: MetaComp[],
  staticEntities: StaticEntity[],
  activeSetId: string
): MetaComp[] {
  const championMap = new Map<string, StaticEntity>();
  const traitEntities: StaticEntity[] = [];
  const itemEntities: StaticEntity[] = [];

  for (const entity of staticEntities) {
    if (entity.entity_type === 'champion') {
      championMap.set(entity.id, entity);
      championMap.set(entity.id.toLowerCase(), entity);
      championMap.set(normalizeChampionKey(entity.id), entity);
      if (entity.name) {
        championMap.set(entity.name, entity);
        championMap.set(entity.name.toLowerCase(), entity);
        championMap.set(normalizeChampionKey(entity.name), entity);
      }
    } else if (entity.entity_type === 'trait') {
      traitEntities.push(entity);
    } else if (entity.entity_type === 'item') {
      itemEntities.push(entity);
    }
  }

  const traitMap = buildTraitEntityMap(traitEntities, activeSetId);
  const itemMap = buildItemEntityMap(equipmentForSet(activeSetId, itemEntities));
  const resolverIndex = createEntityResolverIndex(staticEntities, activeSetId);

  const enriched = rawComps.map((comp) => ({
    ...comp,
    core_units: enrichCompUnits(
      Array.isArray(comp.core_units) ? comp.core_units : [],
      championMap,
      itemMap,
      resolverIndex
    ),
    core_traits: enrichCoreTraits(
      Array.isArray(comp.core_traits) ? comp.core_traits : [],
      traitMap
    ),
    board_positioning: enrichBoardPositioning(
      Array.isArray(comp.board_positioning) ? comp.board_positioning : [],
      championMap,
      itemMap,
      resolverIndex
    ),
  }));

  return sortComps(enriched);
}

function pickLatestIso(
  ...candidates: Array<string | null | undefined>
): string | null {
  let maxMs = 0;
  let latestIso: string | null = null;

  for (const candidate of candidates) {
    if (!candidate) continue;
    const ms = Date.parse(candidate);
    if (!Number.isNaN(ms) && ms > maxMs) {
      maxMs = ms;
      latestIso = candidate;
    }
  }

  return latestIso;
}

function computeMaxCompUpdatedAt(comps: MetaComp[]): string | null {
  let maxMs = 0;
  let latestIso: string | null = null;

  for (const comp of comps) {
    if (!comp.updated_at) continue;
    const ms = Date.parse(comp.updated_at);
    if (!Number.isNaN(ms) && ms > maxMs) {
      maxMs = ms;
      latestIso = comp.updated_at;
    }
  }

  return latestIso;
}

function computeLastUpdated(
  comps: MetaComp[],
  telemetry: EntityTelemetry[]
): string | null {
  let maxMs = 0;
  let latestIso: string | null = null;

  for (const comp of comps) {
    if (!comp.updated_at) continue;
    const ms = Date.parse(comp.updated_at);
    if (!Number.isNaN(ms) && ms > maxMs) {
      maxMs = ms;
      latestIso = comp.updated_at;
    }
  }

  for (const row of telemetry) {
    if (!row.updated_at) continue;
    const ms = Date.parse(row.updated_at);
    if (!Number.isNaN(ms) && ms > maxMs) {
      maxMs = ms;
      latestIso = row.updated_at;
    }
  }

  return latestIso;
}

function computeHonestLastUpdated(
  dataSource: CompDataSource,
  comps: MetaComp[],
  telemetry: EntityTelemetry[],
  syncStatus: SystemSyncStatusResult | null
): string | null {
  const fallbackUpdated = computeLastUpdated(comps, telemetry);
  if (!syncStatus?.available) {
    return fallbackUpdated;
  }

  if (dataSource === 'live_crawler') {
    const crawlerSuccessAt = syncStatus.byJob.riot_meta_crawler?.last_success_at ?? null;
    if (crawlerSuccessAt && !Number.isNaN(Date.parse(crawlerSuccessAt))) {
      return crawlerSuccessAt;
    }
    return fallbackUpdated;
  }

  const cdragonSuccessAt = syncStatus.byJob.cdragon_pbe_sync?.last_success_at ?? null;
  if (cdragonSuccessAt && !Number.isNaN(Date.parse(cdragonSuccessAt))) {
    const maxCompUpdated = computeMaxCompUpdatedAt(comps);
    return pickLatestIso(cdragonSuccessAt, maxCompUpdated);
  }

  return fallbackUpdated;
}

// ─── Server-side data fetching ───────────────────────────────────────────────

interface HomePageData {
  comps: MetaComp[];
  lastUpdated: string | null;
  totalGamesAnalyzed: number;
  patchLabel: string;
  dataSource: CompDataSource;
}

async function getHomePageData(activeSetId: string): Promise<HomePageData> {
  let staticEntities: StaticEntity[] = [];
  let entityTelemetry: EntityTelemetry[] = [];
  let rawComps: MetaComp[] = [];
  let processedMatchesCount = 0;

  const syncStatusPromise: Promise<SystemSyncStatusResult | null> =
    getSystemSyncStatuses().catch(() => null);

  try {
    const supabase = getSupabaseClient();
    if (supabase) {
      const fetchAllStaticEntities = async (): Promise<{ data: StaticEntity[] | null; error: Error | null }> => {
        const PAGE = 1000;
        const all: StaticEntity[] = [];
        for (let from = 0; from < 10000; from += PAGE) {
          const { data, error } = await supabase
            .from('static_entities')
            .select('id, set_id, entity_type, name, icon_url, cost, traits, stats, mechanics')
            .eq('set_id', activeSetId)
            .in('entity_type', ['champion', 'trait', 'item', 'augment'])
            .order('id', { ascending: true })
            .range(from, from + PAGE - 1);
          if (error) return { data: null, error: new Error(error.message) };
          const rows = (data ?? []) as StaticEntity[];
          all.push(...rows);
          if (rows.length < PAGE) break;
        }
        return { data: all, error: null };
      };

      const [compsResult, entitiesResult, telemetryResult, matchesResult] =
        await Promise.all([
          supabase
            .from('meta_comps')
            .select('*')
            .eq('set_id', activeSetId),
          fetchAllStaticEntities(),
          (async () => {
            try {
              return await supabase
                .from('entity_telemetry')
                .select('*')
                .eq('set_id', activeSetId)
                .limit(1000);
            } catch {
              return { data: null, error: new Error('entity_telemetry unavailable') };
            }
          })(),
          (async () => {
            try {
              return await supabase
                .from('processed_matches')
                .select('match_id', { count: 'exact', head: true })
                .eq('set_id', activeSetId);
            } catch {
              return { count: 0, error: new Error('processed_matches unavailable') };
            }
          })(),
        ]);

      if (!entitiesResult.error && Array.isArray(entitiesResult.data)) {
        staticEntities = entitiesResult.data as StaticEntity[];
      }

      if (!telemetryResult.error && Array.isArray(telemetryResult.data)) {
        entityTelemetry = telemetryResult.data as EntityTelemetry[];
      }

      if (!matchesResult.error && typeof matchesResult.count === 'number') {
        processedMatchesCount = matchesResult.count;
      }

      if (!compsResult.error && Array.isArray(compsResult.data) && compsResult.data.length > 0) {
        rawComps = (compsResult.data as MetaComp[]).filter(
          (comp) => !OUTDATED_MOCK_SIGNATURES.has(comp.comp_signature)
        );
      }
    }
  } catch {
    // Gracefully fall back to baseline comps while keeping any resolved data
  }

  const syncStatus = await syncStatusPromise;
  const usedBaselineFallback = rawComps.length === 0;
  const sourceComps = usedBaselineFallback ? getBaselineComps(activeSetId) : rawComps;
  const comps = enrichCompsWithEntities(sourceComps, staticEntities, activeSetId)
    .map((comp) => enrichSet19CompSpecialItems(comp, staticEntities));
  const allPbeEditorialComps =
    sourceComps.length > 0 &&
    sourceComps.every((comp) => (comp.patch || '').toLowerCase().includes('pbe'));
  const dataSource: CompDataSource =
    !usedBaselineFallback &&
    processedMatchesCount > 0 &&
    !allPbeEditorialComps
      ? 'live_crawler'
      : 'pbe_curated';
  const lastUpdated = computeHonestLastUpdated(
    dataSource,
    comps,
    entityTelemetry,
    syncStatus
  );
  const totalGamesAnalyzed =
    dataSource === 'live_crawler'
      ? comps.reduce((acc, comp) => acc + (Number(comp.games_count) || 0), 0)
      : 0;
  const rawPatch = comps[0]?.patch?.trim();
  const syncedPatch =
    dataSource === 'pbe_curated' && syncStatus?.available
      ? syncStatus.byJob.cdragon_pbe_sync?.detected_patch?.trim()
      : undefined;
  const defaultPatch = activeSetId.toUpperCase().includes('19')
    ? (process.env.CURRENT_PATCH || '19.1 PBE')
    : '18.1';
  const patchLabel =
    rawPatch && rawPatch !== '14.23'
      ? rawPatch
      : syncedPatch && syncedPatch !== '14.23'
        ? syncedPatch
        : defaultPatch;

  return {
    comps,
    lastUpdated,
    totalGamesAnalyzed,
    patchLabel,
    dataSource,
  };
}

// ─── Page Component ──────────────────────────────────────────────────────────

export default async function HomePage() {
  const {
    comps,
    lastUpdated,
    totalGamesAnalyzed,
    patchLabel,
    dataSource,
  } = await getHomePageData(ACTIVE_SET_ID);

  return (
    <CompListClient
      comps={comps}
      lastUpdated={lastUpdated}
      totalGamesAnalyzed={totalGamesAnalyzed}
      patchLabel={patchLabel}
      activeSetId={ACTIVE_SET_ID}
      dataSource={dataSource}
    />
  );
}
