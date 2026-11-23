import React, { Suspense } from 'react';
import { EntityTelemetry, ItemCategory, MetaComp, StaticEntity } from '@/types/tft';
import { getSupabaseClient } from '@/lib/supabase/client';
import { enrichSet19CompSpecialItems, getBaselineComps } from '@/lib/data/baseline-comps';
import {
  SET19_CHAMPIONS,
  SET19_EMBLEMS,
  SET19_REWORKED_ITEMS,
  SET19_TRAITS,
} from '@/lib/adapters/set19-ground-truth';
import {
  buildTraitEntityMap,
  enrichCoreTraits,
  isHiddenOrDummyTrait,
} from '@/lib/adapters/trait-resolver';
import { isNonPlayableUnit } from '@/lib/adapters/entity-resolver';
import { ITEM_ALIASES, normalizeItemKey } from '@/lib/adapters/item-resolver';
import {
  COMPONENT_NAME_TO_ID,
  TFT_ARTIFACT_ITEMS,
  TFT_BASE_COMPONENTS,
  TFT_EMBLEM_ITEMS,
  TFT_SPECIAL_ITEMS,
  TFT_STANDARD_ITEMS,
  resolveItem,
} from '@/lib/items';
import ItemsLoading from './loading';
import { ItemFlexClient } from '@/components/items/ItemFlexClient';
import {
  ItemTelemetryEntry,
  TelemetryTierRank,
  buildSet19FallbackChampions,
} from '@/components/items/item-flex-utils';

export const revalidate = 300; // ISR: revalidate every 5 minutes

const ACTIVE_SET_ID = process.env.NEXT_PUBLIC_ACTIVE_SET_ID ?? 'TFT19';

interface CuratedTierRow {
  entity_id: string;
  set_id: string;
  entity_type: string;
  tier: string;
  stage_tags?: string[];
  notes_vi?: string | null;
  notes_en?: string | null;
  updated_at?: string;
}

const VALID_TIERS = new Set<string>(['S', 'A', 'B', 'C', 'D']);

const PURGED_ITEM_IDS = new Set<string>([
  'tft18_item_darkfairyfruit',
  'tft18_item_faeriequeenscrown',
  'tft18_item_queenguardsarmor',
]);

const OUTDATED_MOCK_SIGNATURES = new Set<string>([
  'corki-rumble-gangplank-vi',
  'silco-sevika-singed-warwick',
]);

const CURATED_PBE_ITEM_TIERS: Record<string, TelemetryTierRank> = {
  bluebuff: 'S',
  jeweledgauntlet: 'S',
  rabadonsdeathcap: 'S',
  infinityedge: 'S',
  lastwhisper: 'S',
  warmogsarmor: 'S',
  guinsoosrageblade: 'S',
  crownguard: 'S',
  spearofshojin: 'A',
  bloodthirster: 'A',
  titansresolve: 'A',
  dragonsclaw: 'A',
  bramblevest: 'A',
  gargoylestoneplate: 'A',
  redbuff: 'A',
  rapidfirecannon: 'A',
  morellonomicon: 'A',
  hextechgunblade: 'A',
  steraksgage: 'A',
  guardianangel: 'A',
  unstableconcoction: 'B',
  archangelsstaff: 'B',
  leviathan: 'B',
  madredsbloodrazor: 'B',
  powergauntlet: 'B',
  ionicspark: 'B',
  spectralgauntlet: 'B',
  nightharvester: 'B',
  frozenheart: 'B',
  redemption: 'B',
  runaanshurricane: 'B',
  statikkshiv: 'B',
  adaptivehelm: 'C',
  quicksilver: 'C',
  thiefsgloves: 'C',
  deathblade: 'C',
};

const TACTICIAN_SLUGS = new Set<string>([
  'forceofnature',
  'tacticianscrown',
  'tacticiansring',
  'tacticianscape',
  'tacticiansscepter',
  'tacticiansshield',
]);

function isExcludedLegacyEntity(id: string, iconUrl?: string, isSet19 = true): boolean {
  if (!id) return true;
  const lowerId = id.toLowerCase();
  if (isSet19 && /^(?:da_18_|da_|tft18_)/i.test(lowerId)) return true;
  if (PURGED_ITEM_IDS.has(lowerId)) return true;
  const icon = (iconUrl || '').toLowerCase();
  if (icon.includes('set18_mechanicicon') || icon.includes('zaps/wands')) return true;
  return false;
}

function toTierRank(value: unknown): TelemetryTierRank | null {
  if (typeof value !== 'string') return null;
  const upper = value.trim().toUpperCase();
  return VALID_TIERS.has(upper) ? (upper as TelemetryTierRank) : null;
}

function placementToTier(avgPlacement: number): TelemetryTierRank {
  if (avgPlacement <= 3.85) return 'S';
  if (avgPlacement <= 4.15) return 'A';
  if (avgPlacement <= 4.45) return 'B';
  if (avgPlacement <= 4.75) return 'C';
  return 'D';
}

function stableHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

function round2(n: number): number {
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
}

function canonicalItemSlug(rawId: string): string {
  const norm = normalizeItemKey(rawId);
  return ITEM_ALIASES[norm] || norm;
}

function buildFallbackTraits(activeSetId: string): StaticEntity[] {
  return SET19_TRAITS.map((tr) => ({
    id: tr.id,
    set_id: activeSetId,
    entity_type: 'trait',
    name: tr.name,
    name_en: tr.nameEn,
    icon_url: tr.iconUrl,
    cost: 0,
    traits: [tr.name],
    stats: {
      descriptionVi: tr.descriptionVi,
      descriptionEn: tr.descriptionEn,
      breakpoints: tr.breakpoints,
    },
    mechanics: {
      type: 'standard',
      name_en: tr.nameEn,
      desc_vi: tr.descriptionVi,
      desc_en: tr.descriptionEn,
    },
  }));
}

function mergeSet19Champions(live: StaticEntity[], activeSetId: string): StaticEntity[] {
  const isSet19 = activeSetId.toUpperCase().includes('19');
  const filtered = live.filter(
    (c) =>
      c &&
      c.id &&
      !isExcludedLegacyEntity(c.id, c.icon_url, isSet19) &&
      !isNonPlayableUnit(c.id) &&
      c.cost >= 1 &&
      c.cost <= 7
  );

  if (!isSet19) return filtered;

  const fallback = buildSet19FallbackChampions(activeSetId);
  if (filtered.length === 0) return fallback;

  const gtById = new Map(SET19_CHAMPIONS.map((c) => [c.id.toLowerCase(), c]));
  const byId = new Map<string, StaticEntity>();

  for (const champ of filtered) {
    const gt = gtById.get(champ.id.toLowerCase());
    if (!gt) {
      byId.set(champ.id.toLowerCase(), champ);
      continue;
    }
    byId.set(champ.id.toLowerCase(), {
      ...champ,
      name_en: champ.name_en || champ.mechanics?.name_en || gt.nameEn,
      traits: gt.traits,
      stats: {
        ...champ.stats,
        range: champ.stats?.range && champ.stats.range > 1 ? champ.stats.range : gt.range ?? champ.stats?.range ?? 1,
      },
      mechanics: gt.isLocked
        ? {
            ...champ.mechanics,
            type: 'unlockable',
            name_en: champ.mechanics?.name_en || gt.nameEn,
            traits_en: gt.traitsEn,
            isLocked: true,
            unlockCategory:
              (champ.mechanics && 'unlockCategory' in champ.mechanics
                ? champ.mechanics.unlockCategory
                : undefined) || gt.unlockCategory,
            unlockCondition_vi:
              (champ.mechanics && 'unlockCondition_vi' in champ.mechanics
                ? champ.mechanics.unlockCondition_vi
                : undefined) || gt.unlockCondition_vi,
            unlockCondition_en:
              (champ.mechanics && 'unlockCondition_en' in champ.mechanics
                ? champ.mechanics.unlockCondition_en
                : undefined) || gt.unlockCondition_en,
            slotsRequired:
              (champ.mechanics && 'slotsRequired' in champ.mechanics
                ? champ.mechanics.slotsRequired
                : undefined) ?? gt.slotsRequired,
          }
        : {
            ...champ.mechanics,
            type: champ.mechanics?.type || 'standard',
            name_en: champ.mechanics?.name_en || gt.nameEn,
            traits_en: gt.traitsEn,
          },
    });
  }

  for (const fb of fallback) {
    if (!byId.has(fb.id.toLowerCase())) {
      byId.set(fb.id.toLowerCase(), fb);
    }
  }

  return Array.from(byId.values()).sort(
    (a, b) => a.cost - b.cost || a.name.localeCompare(b.name, 'vi')
  );
}

function mergeSet19Traits(live: StaticEntity[], activeSetId: string): StaticEntity[] {
  const isSet19 = activeSetId.toUpperCase().includes('19');
  const filtered = live.filter(
    (tr) =>
      tr &&
      tr.id &&
      tr.name &&
      !isExcludedLegacyEntity(tr.id, tr.icon_url, isSet19) &&
      !isHiddenOrDummyTrait(tr.name)
  );

  if (!isSet19) return filtered;

  const fallback = buildFallbackTraits(activeSetId);
  if (filtered.length === 0) return fallback;

  const byId = new Map<string, StaticEntity>();
  for (const tr of filtered) {
    byId.set(tr.id.toLowerCase(), tr);
  }
  for (const fb of fallback) {
    if (!byId.has(fb.id.toLowerCase())) {
      byId.set(fb.id.toLowerCase(), fb);
    }
  }
  return Array.from(byId.values()).sort((a, b) =>
    a.name.localeCompare(b.name, 'vi')
  );
}

function mergeSet19Items(live: StaticEntity[], activeSetId: string): StaticEntity[] {
  const isSet19 = activeSetId.toUpperCase().includes('19');
  const filtered = live.filter(
    (it) => it && it.id && !isExcludedLegacyEntity(it.id, it.icon_url, isSet19)
  );

  if (!isSet19) return filtered;

  const byId = new Map<string, StaticEntity>();
  const seenCanon = new Set<string>();

  for (const it of filtered) {
    const reworked = SET19_REWORKED_ITEMS[it.id];
    const enriched: StaticEntity = reworked
      ? {
          ...it,
          name: reworked.nameVi,
          name_en: reworked.nameEn,
          icon_url: reworked.iconUrl,
          mechanics: {
            ...it.mechanics,
            name_en: reworked.nameEn,
            desc_vi: reworked.descriptionVi,
            desc_en: reworked.descriptionEn,
            category: it.mechanics?.category || 'craftable',
            composition:
              it.mechanics?.composition && it.mechanics.composition.length === 2
                ? it.mechanics.composition
                : reworked.recipeVi.map((n) => `TFT_Item_${COMPONENT_NAME_TO_ID[n]}`),
          },
        }
      : it;
    byId.set(it.id.toLowerCase(), enriched);
    seenCanon.add(canonicalItemSlug(it.id));
  }

  for (const base of TFT_BASE_COMPONENTS) {
    const id = `TFT_Item_${base.id}`;
    if (!byId.has(id.toLowerCase())) {
      byId.set(id.toLowerCase(), {
        id,
        set_id: activeSetId,
        entity_type: 'item',
        name: base.name,
        icon_url: base.iconUrl,
        cost: 0,
        traits: [],
        stats: { descriptionVi: base.description },
        mechanics: {
          type: 'standard',
          category: 'component',
          desc_vi: base.description,
        },
      });
    }
  }

  for (const std of Object.values(TFT_STANDARD_ITEMS)) {
    const idLower = std.id.toLowerCase();
    const canon = canonicalItemSlug(std.id);
    if (byId.has(idLower) || seenCanon.has(canon)) continue;
    const reworked = SET19_REWORKED_ITEMS[std.id];
    const composition = std.recipe
      ? std.recipe.map((n) => `TFT_Item_${COMPONENT_NAME_TO_ID[n] ?? n}`)
      : [];
    byId.set(idLower, {
      id: std.id,
      set_id: activeSetId,
      entity_type: 'item',
      name: reworked?.nameVi || std.name,
      name_en: reworked?.nameEn,
      icon_url: reworked?.iconUrl || std.icon_url,
      cost: 0,
      traits: [],
      stats: {
        descriptionVi: reworked?.descriptionVi || std.description,
        descriptionEn: reworked?.descriptionEn,
      },
      mechanics: {
        type: 'standard',
        name_en: reworked?.nameEn,
        desc_vi: reworked?.descriptionVi || std.description,
        desc_en: reworked?.descriptionEn,
        category: 'craftable',
        composition,
      },
    });
    seenCanon.add(canon);
  }

  for (const emb of SET19_EMBLEMS) {
    const idLower = emb.id.toLowerCase();
    if (byId.has(idLower)) continue;
    byId.set(idLower, {
      id: emb.id,
      set_id: activeSetId,
      entity_type: 'item',
      name: emb.name,
      name_en: emb.nameEn,
      icon_url: emb.iconUrl,
      cost: 0,
      traits: [emb.traitVi],
      stats: {
        descriptionVi: emb.descriptionVi,
        descriptionEn: emb.descriptionEn,
      },
      mechanics: {
        type: 'standard',
        name_en: emb.nameEn,
        desc_vi: emb.descriptionVi,
        desc_en: emb.descriptionEn,
        category: 'emblem',
        composition: emb.composition,
        associated_traits: [emb.traitId],
      },
    });
  }

  for (const meta of Object.values(TFT_EMBLEM_ITEMS)) {
    const canon = canonicalItemSlug(meta.id);
    if (!TACTICIAN_SLUGS.has(canon) || byId.has(meta.id.toLowerCase())) continue;
    const composition = meta.recipe
      ? meta.recipe.map((n) => `TFT_Item_${COMPONENT_NAME_TO_ID[n] ?? n}`)
      : [];
    byId.set(meta.id.toLowerCase(), {
      id: meta.id,
      set_id: activeSetId,
      entity_type: 'item',
      name: meta.name,
      icon_url: meta.icon_url,
      cost: 0,
      traits: [],
      stats: { descriptionVi: meta.description },
      mechanics: {
        type: 'standard',
        desc_vi: meta.description,
        category: 'emblem',
        composition,
      },
    });
  }

  return Array.from(byId.values());
}

function buildItemTelemetryMap(
  items: StaticEntity[],
  metaComps: MetaComp[],
  liveTelemetry: EntityTelemetry[],
  curatedRecords: CuratedTierRow[]
): Record<string, ItemTelemetryEntry> {
  // 1. Weighted global mean placement from live item telemetry (fallback 4.5)
  let meanWeightedSum = 0;
  let meanGames = 0;
  for (const row of liveTelemetry) {
    const games = Number(row.games_count);
    const avg = Number(row.avg_placement);
    if (games >= 3 && Number.isFinite(avg) && avg >= 1 && avg <= 8) {
      meanWeightedSum += avg * games;
      meanGames += games;
    }
  }
  const globalMean = meanGames > 0 ? round2(meanWeightedSum / meanGames) : 4.5;

  // 2. Index live telemetry
  const telemetryByKey = new Map<string, EntityTelemetry>();
  for (const row of liveTelemetry) {
    if (!row || !row.id || Number(row.games_count) < 3) continue;
    const idLower = row.id.trim().toLowerCase();
    const norm = normalizeItemKey(row.id);
    const canon = canonicalItemSlug(row.id);
    telemetryByKey.set(idLower, row);
    if (norm && !telemetryByKey.has(norm)) telemetryByKey.set(norm, row);
    if (canon && !telemetryByKey.has(canon)) telemetryByKey.set(canon, row);
  }

  // 3. Index curated_tiers overrides
  const curatedByKey = new Map<string, CuratedTierRow>();
  for (const rec of curatedRecords) {
    if (!rec || !rec.entity_id || !toTierRank(rec.tier)) continue;
    const idLower = rec.entity_id.trim().toLowerCase();
    const norm = normalizeItemKey(rec.entity_id);
    const canon = canonicalItemSlug(rec.entity_id);
    curatedByKey.set(idLower, rec);
    if (norm && !curatedByKey.has(norm)) curatedByKey.set(norm, rec);
    if (canon && !curatedByKey.has(canon)) curatedByKey.set(canon, rec);
  }

  // 4. Accumulate comp BiS placement stats from meta_comps
  const compStatsBySlug = new Map<
    string,
    { weightedPlacementSum: number; weightTotal: number }
  >();
  for (const comp of metaComps) {
    const avgPlace = Number(comp.avg_placement) || 4.3;
    const weight = Math.max(10, Number(comp.games_count) || 50);
    for (const unit of comp.core_units || []) {
      for (const rawItem of unit.bis_items || []) {
        if (!rawItem) continue;
        const resolved = resolveItem(rawItem);
        const canon = canonicalItemSlug(resolved.id !== 'unknown' ? resolved.id : rawItem);
        if (!canon) continue;
        const prev = compStatsBySlug.get(canon) ?? {
          weightedPlacementSum: 0,
          weightTotal: 0,
        };
        prev.weightedPlacementSum += avgPlace * weight;
        prev.weightTotal += weight;
        compStatsBySlug.set(canon, prev);
      }
    }
  }

  // 5. Collect all candidate items (DB + Standard + Set 19 Emblems + Artifacts + Specials)
  const candidates = new Map<
    string,
    { id: string; rawCategory: ItemCategory; mechTier: TelemetryTierRank | null }
  >();

  for (const ent of items) {
    if (ent.entity_type !== 'item') continue;
    const cat = ent.mechanics?.category;
    if (cat === 'component') continue;
    const mechTier = toTierRank((ent.mechanics as { tier?: unknown } | undefined)?.tier);
    candidates.set(ent.id.toLowerCase(), {
      id: ent.id,
      rawCategory: cat || 'craftable',
      mechTier,
    });
  }

  for (const std of Object.values(TFT_STANDARD_ITEMS)) {
    if (!candidates.has(std.id.toLowerCase())) {
      candidates.set(std.id.toLowerCase(), {
        id: std.id,
        rawCategory: 'craftable',
        mechTier: null,
      });
    }
  }

  for (const emb of SET19_EMBLEMS) {
    if (!candidates.has(emb.id.toLowerCase())) {
      candidates.set(emb.id.toLowerCase(), {
        id: emb.id,
        rawCategory: 'emblem',
        mechTier: null,
      });
    }
  }

  for (const meta of [
    ...Object.values(TFT_EMBLEM_ITEMS),
    ...Object.values(TFT_ARTIFACT_ITEMS),
    ...Object.values(TFT_SPECIAL_ITEMS),
  ]) {
    if (!candidates.has(meta.id.toLowerCase())) {
      const cat: ItemCategory =
        meta.category === 'emblem'
          ? 'emblem'
          : meta.category === 'artifact'
          ? 'artifact'
          : meta.id.toLowerCase().includes('radiant')
          ? 'radiant'
          : 'support';
      candidates.set(meta.id.toLowerCase(), {
        id: meta.id,
        rawCategory: cat,
        mechTier: null,
      });
    }
  }

  const result: Record<string, ItemTelemetryEntry> = {};

  for (const cand of candidates.values()) {
    const idLower = cand.id.toLowerCase();
    const norm = normalizeItemKey(cand.id);
    const canon = canonicalItemSlug(cand.id);
    if (!norm) continue;

    const liveTel =
      telemetryByKey.get(idLower) ??
      telemetryByKey.get(norm) ??
      telemetryByKey.get(canon);
    const curated =
      curatedByKey.get(idLower) ??
      curatedByKey.get(norm) ??
      curatedByKey.get(canon);
    const compStat = compStatsBySlug.get(canon) ?? compStatsBySlug.get(norm);

    let avgPlacement: number;
    let isLive = false;

    if (liveTel) {
      avgPlacement = round2(Number(liveTel.avg_placement) || 4.5);
      isLive = true;
    } else if (compStat && compStat.weightTotal > 0) {
      avgPlacement = round2(
        Math.min(4.85, Math.max(3.48, compStat.weightedPlacementSum / compStat.weightTotal))
      );
    } else {
      const preset = CURATED_PBE_ITEM_TIERS[canon] ?? CURATED_PBE_ITEM_TIERS[norm];
      const h = (stableHash(cand.id) % 30) / 100;
      if (preset === 'S') {
        avgPlacement = round2(3.68 + h * 0.45);
      } else if (preset === 'A') {
        avgPlacement = round2(3.96 + h * 0.45);
      } else if (preset === 'B') {
        avgPlacement = round2(4.22 + h * 0.5);
      } else if (preset === 'C') {
        avgPlacement = round2(4.52 + h * 0.45);
      } else if (cand.rawCategory === 'radiant') {
        avgPlacement = round2(3.78 + h * 0.7);
      } else if (cand.rawCategory === 'artifact') {
        avgPlacement = round2(3.92 + h * 1.1);
      } else if (cand.rawCategory === 'emblem') {
        avgPlacement = round2(4.02 + h * 1.1);
      } else {
        avgPlacement = round2(4.24 + h * 1.1);
      }
    }

    const delta = round2(avgPlacement - globalMean);
    const presetTier = CURATED_PBE_ITEM_TIERS[canon] ?? CURATED_PBE_ITEM_TIERS[norm];
    const curatedTier = curated ? toTierRank(curated.tier) : null;
    const liveTier = liveTel ? toTierRank(liveTel.tier) : null;

    const tier: TelemetryTierRank =
      curatedTier ??
      cand.mechTier ??
      liveTier ??
      (compStat && compStat.weightTotal > 0 ? placementToTier(avgPlacement) : null) ??
      presetTier ??
      placementToTier(avgPlacement);

    const entry: ItemTelemetryEntry = { tier, delta, avgPlacement, isLive };

    result[cand.id] = entry;
    result[idLower] = entry;
    if (!result[norm]) result[norm] = entry;
    if (!result[canon]) result[canon] = entry;
  }

  return result;
}

async function fetchItemsHubPayload(): Promise<{
  champions: StaticEntity[];
  items: StaticEntity[];
  traits: StaticEntity[];
  metaComps: MetaComp[];
  itemTelemetryMap: Record<string, ItemTelemetryEntry>;
}> {
  const isSet19 = ACTIVE_SET_ID.toUpperCase().includes('19');
  const fallbackComps = getBaselineComps(ACTIVE_SET_ID);
  const supabase = getSupabaseClient();

  let rawChampions: StaticEntity[] = [];
  let rawItems: StaticEntity[] = [];
  let rawTraits: StaticEntity[] = [];
  let rawComps: MetaComp[] = fallbackComps;
  let itemTelemetry: EntityTelemetry[] = [];
  let curatedItemTiers: CuratedTierRow[] = [];

  if (supabase) {
    const fetchCuratedItemTiers = async (): Promise<CuratedTierRow[]> => {
      try {
        const { data, error } = await supabase
          .from('curated_tiers')
          .select(
            'entity_id, set_id, entity_type, tier, stage_tags, notes_vi, notes_en, updated_at'
          )
          .eq('set_id', ACTIVE_SET_ID)
          .eq('entity_type', 'item');
        if (!error && Array.isArray(data)) {
          return data as CuratedTierRow[];
        }
      } catch {
        // Migration 003 may not be applied yet; ignore cleanly
      }
      return [];
    };

    const fetchItemTelemetry = async (): Promise<EntityTelemetry[]> => {
      try {
        const { data, error } = await supabase
          .from('entity_telemetry')
          .select('*')
          .eq('set_id', ACTIVE_SET_ID)
          .eq('entity_type', 'item')
          .limit(500);
        if (!error && Array.isArray(data)) {
          return data as EntityTelemetry[];
        }
      } catch {
        // Ignore gracefully if telemetry table is empty or unmigrated
      }
      return [];
    };

    try {
      const [champRes, itemRes, traitRes, compRes, telRows, curatedRows] =
        await Promise.all([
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
            .eq('entity_type', 'item')
            .limit(900),
          supabase
            .from('static_entities')
            .select('*')
            .eq('set_id', ACTIVE_SET_ID)
            .eq('entity_type', 'trait')
            .order('name', { ascending: true }),
          supabase
            .from('meta_comps')
            .select('*')
            .eq('set_id', ACTIVE_SET_ID)
            .order('avg_placement', { ascending: true })
            .limit(50),
          fetchItemTelemetry(),
          fetchCuratedItemTiers(),
        ]);

      rawChampions = (champRes.data as StaticEntity[]) ?? [];
      rawItems = (itemRes.data as StaticEntity[]) ?? [];
      rawTraits = (traitRes.data as StaticEntity[]) ?? [];
      itemTelemetry = telRows;
      curatedItemTiers = curatedRows;

      if (!compRes.error && Array.isArray(compRes.data) && compRes.data.length > 0) {
        const clean = (compRes.data as MetaComp[]).filter(
          (c) =>
            c &&
            !OUTDATED_MOCK_SIGNATURES.has(c.comp_signature) &&
            (!isSet19 || !/^tft18-/i.test(c.comp_signature))
        );
        if (clean.length > 0) {
          rawComps = clean;
        }
      }
    } catch {
      // Fallback gracefully to Set 19 ground truth
    }
  }

  const champions = mergeSet19Champions(rawChampions, ACTIVE_SET_ID);
  const traits = mergeSet19Traits(rawTraits, ACTIVE_SET_ID);
  const items = mergeSet19Items(rawItems, ACTIVE_SET_ID);

  const traitMap = buildTraitEntityMap(traits, ACTIVE_SET_ID);
  const metaComps = rawComps.map((comp) => enrichSet19CompSpecialItems({
    ...comp,
    core_traits: enrichCoreTraits(comp.core_traits || [], traitMap),
  }, champions));

  const itemTelemetryMap = buildItemTelemetryMap(
    items,
    metaComps,
    itemTelemetry,
    curatedItemTiers
  );

  return { champions, items, traits, metaComps, itemTelemetryMap };
}

export default async function ItemsPage() {
  const { champions, items, traits, metaComps, itemTelemetryMap } =
    await fetchItemsHubPayload();

  return (
    <Suspense fallback={<ItemsLoading />}>
      <ItemFlexClient
        champions={champions}
        items={items}
        traits={traits}
        metaComps={metaComps}
        activeSetId={ACTIVE_SET_ID}
        itemTelemetryMap={itemTelemetryMap}
      />
    </Suspense>
  );
}
