import type {
  AiCompTier,
  AiPlaystyleKey,
  ChampionCost,
  CompDifficulty,
  CompLiveAugment,
  CompTrend,
  CompUnit,
  StaticEntity,
} from '@/types/tft';
import { ACTIVE_SET_ID } from '@/lib/config/set';
import { getSupabaseClient } from '@/lib/supabase/client';
import {
  createEntityResolverIndex,
  EntityResolverIndex,
  resolveAugment,
  resolveItem,
  resolveTrait,
  resolveUnit,
} from '@/lib/adapters/entity-resolver';

export interface TftMetaRow {
  id: number;
  data: unknown;
  updated_at: string | null;
}

export interface AiMetaUnitInsight {
  rank: number;
  rawId: string;
  characterId: string;
  nameVi: string;
  nameEn: string;
  iconUrl: string;
  cost: ChampionCost;
  traitsVi: string[];
  traitsEn: string[];
  importance: number | null;
  shapImpact: number | null;
  normalizedScore: number;
  top4Rate: number | null;
  winRate: number | null;
  avgPlacement: number | null;
  pickRate: number | null;
  gamesCount: number | null;
  isNonUnitFeature: boolean;
}

export interface AiMetaBisItem {
  itemId: string;
  nameVi: string;
  nameEn: string;
  iconUrl: string;
  category: string;
  delta: number | null;
  avgPlacement: number | null;
  games: number | null;
}

export interface AiMetaCompUnit {
  characterId: string;
  isResolved: boolean;
  nameVi: string;
  nameEn: string;
  iconUrl: string;
  cost: ChampionCost;
  playRateInComp: number | null;
  avgStar: number | null;
  starLevel: CompUnit['star_level'];
  threeStarRate: number | null;
  avgItems: number | null;
  role: 'carry' | 'tank' | 'support';
  bisItems: AiMetaBisItem[];
}

export interface AiMetaCompTrait {
  traitId: string;
  nameVi: string;
  nameEn: string;
  isUnique: boolean;
  iconUrl: string;
  tierCurrent: number;
  numUnits: number;
  style: number;
  activeRate: number | null;
}

export interface AiMetaComp {
  compSignature: string;
  name: string;
  nameEn: string;
  tier: AiCompTier;
  gamesCount: number;
  playRate: number | null;
  avgPlacement: number;
  bayesianAvgPlacement: number | null;
  top4Rate: number;
  winRate: number;
  coreTraits: AiMetaCompTrait[];
  coreUnits: AiMetaCompUnit[];
  // Optional live telemetry (absent in payloads written before the 6-tier pipeline)
  placementDist: number[] | null;
  avgLevel: number | null;
  avgBoardGold: number | null;
  eliminationStage: string | null;
  avgDamage: number | null;
  threeStarRate: number | null;
  contestedRate: number | null;
  difficulty: CompDifficulty | null;
  playstyle: AiPlaystyleKey | null;
  trend: CompTrend | null;
  bestAugments: CompLiveAugment[];
}

export interface AiMetaModelMetrics {
  cvFolds: number | null;
  top4RocAuc: number | null;
  top4Logloss: number | null;
  placementMae: number | null;
  placementRmse: number | null;
  featureCount: number | null;
  augmentsAvailable: boolean;
}

export interface ParsedTftMetaPayload {
  rowId: number;
  updatedAt: string | null;
  modelName: string | null;
  setNumber: number | null;
  patch: string | null;
  server: string | null;
  sampleMatches: number | null;
  sampleParticipants: number | null;
  modelMetrics: AiMetaModelMetrics | null;
  windowDays: number | null;
  regions: string[];
  seedRankFloor: string | null;
  metricLabel: string;
  units: AiMetaUnitInsight[];
  extraFeatures: AiMetaUnitInsight[];
  metaComps: AiMetaComp[];
  rawCount: number;
}

const SPECIAL_VI_NAMES: Record<string, string> = {
  monkeyking: 'Ngộ Không',
  wukong: 'Ngộ Không',
  aurelionsol: 'Aurelion Sol',
  leesin: 'Lee Sin',
  masteryi: 'Master Yi',
  missfortune: 'Miss Fortune',
  tahmkench: 'Tahm Kench',
  twistedfate: 'Twisted Fate',
  xinzhao: 'Xin Zhao',
  jarvaniv: 'Jarvan IV',
  drmundo: 'Dr. Mundo',
  kogmaw: "Kog'Maw",
  reksai: "Rek'Sai",
  khazix: "Kha'Zix",
  chogath: "Cho'Gath",
  velkoz: "Vel'Koz",
  kaisa: "Kai'Sa",
  belveth: "Bel'Veth",
  ksante: "K'Sante",
  renataglasc: 'Renata Glasc',
  renata: 'Renata Glasc',
  nunuwillump: 'Nunu & Willump',
  nunu: 'Nunu & Willump',
  leblanc: 'LeBlanc',
  elderdragon: 'Rồng Ngàn Tuổi',
};

const NON_UNIT_FEATURE_LABELS: Record<string, string> = {
  level: 'Cấp độ (Level)',
  gold_left: 'Vàng còn lại',
  last_round: 'Vòng đấu cuối',
};

function stripMlPrefix(raw: string): string {
  return raw
    .trim()
    .replace(/^(?:unit_|champ_|champion_|char_|character_|has_)/i, '');
}

function humanizeEntityId(rawId: string): string {
  const stripped = stripMlPrefix(rawId);

  const base = stripped
    .replace(/^tft\d+_/i, '')
    .replace(/^tft_/i, '')
    .replace(/^da_\d+_/i, '')
    .replace(/^da_/i, '')
    .replace(/(?:\d+)?_(?:ap|ad|base)$/i, '')
    .replace(/\d+(?=_|$)/g, '');

  const lowerSlug = base.toLowerCase().replace(/[^a-z0-9]/g, '');
  const specialVi = SPECIAL_VI_NAMES[lowerSlug];
  if (specialVi) return specialVi;

  const spaced = base
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .trim();

  return spaced
    ? spaced
        .split(/\s+/)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ')
    : rawId;
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const cleaned = value.trim().replace(/%$/, '');
    if (!cleaned) return null;
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function normalizeRatePercent(value: number | null): number | null {
  if (value === null) return null;
  if (value >= 0 && value <= 1) {
    return Number((value * 100).toFixed(1));
  }
  return Number(value.toFixed(1));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizePatchLabel(
  rawPatch: string | null,
  setNumber: number | null
): string | null {
  if (!rawPatch) {
    return setNumber ? `Mùa ${setNumber} Live` : null;
  }
  const trimmed = rawPatch.trim();
  if (!trimmed || trimmed.includes('?') || /^unknown$/i.test(trimmed)) {
    return setNumber ? `Mùa ${setNumber} Live` : null;
  }
  return trimmed;
}

interface RawInsightEntry {
  rawId: string;
  nameViHint: string | null;
  importance: number | null;
  shapImpact: number | null;
  top4Rate: number | null;
  winRate: number | null;
  avgPlacement: number | null;
  pickRate: number | null;
  gamesCount: number | null;
}

function parseObjectEntry(
  item: Record<string, unknown>,
  fallbackId?: string
): RawInsightEntry {
  const rawIdCandidate =
    item.character_id ??
    item.champion_id ??
    item.unit_id ??
    item.feature ??
    item.champion ??
    item.unit ??
    item.name ??
    item.id ??
    fallbackId ??
    '';

  const importance =
    toFiniteNumber(item.importance) ??
    toFiniteNumber(item.feature_importance) ??
    toFiniteNumber(item.importance_score) ??
    toFiniteNumber(item.impact_score) ??
    toFiniteNumber(item.impact) ??
    toFiniteNumber(item.gain) ??
    toFiniteNumber(item.score) ??
    toFiniteNumber(item.weight) ??
    toFiniteNumber(item.value);

  const shapImpact = toFiniteNumber(item.shap_impact);

  const top4Rate = normalizeRatePercent(
    toFiniteNumber(item.top4_rate) ??
      toFiniteNumber(item.top_4_rate) ??
      toFiniteNumber(item.top4) ??
      toFiniteNumber(item.win_top4_rate)
  );

  const winRate = normalizeRatePercent(
    toFiniteNumber(item.win_rate) ??
      toFiniteNumber(item.top1_rate) ??
      toFiniteNumber(item.winrate)
  );

  const avgPlacement =
    toFiniteNumber(item.avg_placement) ??
    toFiniteNumber(item.avg_place) ??
    toFiniteNumber(item.average_placement);

  const pickRate = normalizeRatePercent(
    toFiniteNumber(item.pick_rate) ??
      toFiniteNumber(item.play_rate) ??
      toFiniteNumber(item.frequency)
  );

  const gamesCount =
    toFiniteNumber(item.games_count) ??
    toFiniteNumber(item.games) ??
    toFiniteNumber(item.count) ??
    toFiniteNumber(item.appearances);

  return {
    rawId: String(rawIdCandidate).trim(),
    nameViHint: typeof item.name_vi === 'string' ? item.name_vi.trim() : null,
    importance,
    shapImpact,
    top4Rate,
    winRate,
    avgPlacement: avgPlacement !== null ? Number(avgPlacement.toFixed(2)) : null,
    pickRate,
    gamesCount: gamesCount !== null ? Math.round(gamesCount) : null,
  };
}

function parseModelMetrics(raw: unknown): AiMetaModelMetrics | null {
  if (!isRecord(raw)) return null;
  const top4RocAuc = toFiniteNumber(raw.top4_roc_auc);
  const top4Logloss = toFiniteNumber(raw.top4_logloss);
  const placementMae = toFiniteNumber(raw.placement_mae);
  const placementRmse = toFiniteNumber(raw.placement_rmse);
  if (top4RocAuc === null && placementMae === null) return null;
  return {
    cvFolds: toFiniteNumber(raw.cv_folds),
    top4RocAuc,
    top4Logloss,
    placementMae,
    placementRmse,
    featureCount: toFiniteNumber(raw.feature_count),
    augmentsAvailable: Boolean(raw.augments_available),
  };
}

function extractEntriesFromUnknown(data: unknown): {
  entries: RawInsightEntry[];
  rawComps: unknown[];
  modelName: string | null;
  setNumber: number | null;
  patch: string | null;
  server: string | null;
  sampleMatches: number | null;
  sampleParticipants: number | null;
  modelMetrics: AiMetaModelMetrics | null;
  metricLabel: string;
} {
  let parsedData: unknown = data;
  if (typeof data === 'string') {
    try {
      parsedData = JSON.parse(data);
    } catch {
      return {
        entries: [],
        rawComps: [],
        modelName: null,
        setNumber: null,
        patch: null,
        server: null,
        sampleMatches: null,
        sampleParticipants: null,
        modelMetrics: null,
        metricLabel: 'Độ ảnh hưởng AI',
      };
    }
  }

  let modelName: string | null = null;
  let setNumber: number | null = null;
  let patch: string | null = null;
  let server: string | null = null;
  let sampleMatches: number | null = null;
  let sampleParticipants: number | null = null;
  let modelMetrics: AiMetaModelMetrics | null = null;
  let metricLabel = 'Độ ảnh hưởng AI';
  let candidateArray: unknown[] | null = null;
  let rawComps: unknown[] = [];

  if (Array.isArray(parsedData)) {
    candidateArray = parsedData;
  } else if (isRecord(parsedData)) {
    if (typeof parsedData.model === 'string') modelName = parsedData.model;
    if (typeof parsedData.model_name === 'string') modelName = parsedData.model_name;
    const setIdNumber = typeof parsedData.set_id === 'string'
      ? /^TFT(\d+)$/i.exec(parsedData.set_id.trim())?.[1]
      : undefined;
    setNumber = toFiniteNumber(parsedData.set_number) ?? toFiniteNumber(setIdNumber);
    if (typeof parsedData.patch === 'string') patch = parsedData.patch;
    if (typeof parsedData.game_version === 'string') patch = parsedData.game_version;
    if (typeof parsedData.server === 'string') server = parsedData.server;
    if (typeof parsedData.region === 'string') server = parsedData.region;
    sampleMatches =
      toFiniteNumber(parsedData.sample_matches) ??
      toFiniteNumber(parsedData.matches_count) ??
      toFiniteNumber(parsedData.sample_size) ??
      toFiniteNumber(parsedData.total_matches) ??
      toFiniteNumber(parsedData.num_matches);
    sampleParticipants = toFiniteNumber(parsedData.sample_participants);
    modelMetrics = parseModelMetrics(parsedData.model_metrics);

    if (Array.isArray(parsedData.meta_comps)) {
      rawComps = parsedData.meta_comps;
    }

    const arrayKeys = [
      'top_champions',
      'top_units',
      'champions',
      'units',
      'top_20',
      'top20',
      'top_features',
      'features',
      'insights',
      'meta_insights',
      'rankings',
      'items',
      'data',
      'results',
    ];

    for (const key of arrayKeys) {
      const val = parsedData[key];
      if (Array.isArray(val)) {
        candidateArray = val;
        break;
      }
    }

    if (!candidateArray) {
      for (const [k, val] of Object.entries(parsedData)) {
        if (k === 'meta_comps') continue;
        if (Array.isArray(val) && val.length > 0) {
          candidateArray = val;
          break;
        }
      }
    }

    if (!candidateArray) {
      const entries: RawInsightEntry[] = [];
      const metaKeys = new Set([
        'model',
        'model_name',
        'schema_version',
        'set_number',
        'set_id',
        'patch',
        'game_version',
        'server',
        'region',
        'updated_at',
        'created_at',
        'generated_at',
        'matches_count',
        'sample_matches',
        'sample_participants',
        'sample_size',
        'total_matches',
        'num_matches',
        'model_metrics',
        'schema_discovery',
        'meta_comps',
        'accuracy',
        'roc_auc',
        'auc',
      ]);
      for (const [key, val] of Object.entries(parsedData)) {
        if (metaKeys.has(key.toLowerCase())) continue;
        const num = toFiniteNumber(val);
        if (num !== null) {
          entries.push({
            rawId: key,
            nameViHint: null,
            importance: num,
            shapImpact: null,
            top4Rate: null,
            winRate: null,
            avgPlacement: null,
            pickRate: null,
            gamesCount: null,
          });
        } else if (isRecord(val)) {
          entries.push(parseObjectEntry(val, key));
        }
      }
      entries.sort((a, b) => (b.importance ?? 0) - (a.importance ?? 0));
      return {
        entries,
        rawComps,
        modelName,
        setNumber,
        patch,
        server,
        sampleMatches,
        sampleParticipants,
        modelMetrics,
        metricLabel,
      };
    }
  }

  const entries: RawInsightEntry[] = [];
  if (candidateArray) {
    for (const item of candidateArray) {
      if (typeof item === 'string') {
        entries.push({
          rawId: item,
          nameViHint: null,
          importance: null,
          shapImpact: null,
          top4Rate: null,
          winRate: null,
          avgPlacement: null,
          pickRate: null,
          gamesCount: null,
        });
      } else if (isRecord(item)) {
        const parsed = parseObjectEntry(item);
        if (parsed.rawId) {
          if (
            item.shap_impact !== undefined ||
            item.importance !== undefined ||
            item.feature_importance !== undefined ||
            item.gain !== undefined
          ) {
            metricLabel = 'Độ ảnh hưởng SHAP (LightGBM)';
          } else if (item.impact_score !== undefined || item.score !== undefined) {
            metricLabel = 'Điểm tác động AI';
          }
          entries.push(parsed);
        }
      }
    }
  }

  return {
    entries,
    rawComps,
    modelName,
    setNumber,
    patch,
    server,
    sampleMatches,
    sampleParticipants,
    modelMetrics,
    metricLabel,
  };
}

export async function fetchTftMetaRow(): Promise<{
  row: TftMetaRow | null;
  error: string | null;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      row: null,
      error: 'Chưa cấu hình kết nối cơ sở dữ liệu.',
    };
  }

  try {
    const { data, error } = await supabase
      .from('tft_meta')
      .select('id, data, updated_at')
      .eq('id', 1)
      .maybeSingle();

    if (error) {
      if (error.code === '42P01' || error.code === 'PGRST205') {
        return { row: null, error: null };
      }
      console.error('[ai-meta-insights] Query error:', error);
      return {
        row: null,
        error: 'Không thể tải dữ liệu phân tích Meta AI lúc này.',
      };
    }

    if (!data) {
      return {
        row: null,
        error: null,
      };
    }

    return { row: data as TftMetaRow, error: null };
  } catch (err) {
    console.error('[ai-meta-insights] Unexpected error:', err);
    return { row: null, error: 'Không thể kết nối tới máy chủ dữ liệu.' };
  }
}

function parseMetaComps(rawComps: unknown[], index: EntityResolverIndex): AiMetaComp[] {
  const comps: AiMetaComp[] = [];
  for (const raw of rawComps) {
    if (!isRecord(raw)) continue;
    const tier = parseAiTier(raw.tier);

    const coreTraits: AiMetaCompTrait[] = [];
    if (Array.isArray(raw.core_traits)) {
      for (const rt of raw.core_traits) {
        if (!isRecord(rt)) continue;
        const traitId = String(rt.trait_id ?? rt.name ?? '').trim();
        if (!traitId) continue;
        const resolvedT = resolveTrait(traitId, { index });
        const fallbackName = humanizeEntityId(traitId);
        coreTraits.push({
          traitId: resolvedT?.id ?? traitId,
          nameVi: resolvedT?.nameVi ?? fallbackName,
          nameEn: resolvedT?.nameEn ?? fallbackName,
          isUnique: resolvedT?.isUnique ?? false,
          iconUrl: resolvedT?.iconUrl || '',
          tierCurrent: Math.round(toFiniteNumber(rt.tier_current) ?? 1),
          numUnits: Math.round(toFiniteNumber(rt.num_units) ?? 1),
          style: Math.round(toFiniteNumber(rt.style) ?? 1),
          activeRate: toFiniteNumber(rt.active_rate),
        });
      }
    }

    const coreUnits: AiMetaCompUnit[] = [];
    if (Array.isArray(raw.core_units)) {
      for (const ru of raw.core_units) {
        if (!isRecord(ru)) continue;
        const characterId = String(ru.character_id ?? '').trim();
        if (!characterId) continue;
        const resolvedU = resolveUnit(characterId, { index });
        const fallbackName = humanizeEntityId(characterId);

        const bisItems: AiMetaBisItem[] = [];
        if (Array.isArray(ru.bis_items)) {
          for (const ri of ru.bis_items) {
            if (!isRecord(ri)) continue;
            const itemId = String(ri.item_id ?? '').trim();
            if (!itemId) continue;
            const resolvedI = resolveItem(itemId, { index });
            bisItems.push({
              itemId: resolvedI?.id ?? itemId,
              nameVi:
                resolvedI?.nameVi ||
                (typeof ri.name_vi === 'string' && ri.name_vi.trim()) ||
                itemId,
              nameEn: resolvedI?.nameEn || (typeof ri.name_en === 'string' && ri.name_en.trim()) || itemId,
              iconUrl: resolvedI?.iconUrl || '',
              category: String(ri.category ?? 'completed'),
              delta: toFiniteNumber(ri.delta),
              avgPlacement: toFiniteNumber(ri.avg_placement),
              games: toFiniteNumber(ri.games),
            });
          }
        }

        const rawRole = String(ru.role ?? 'support').toLowerCase();
        const role: 'carry' | 'tank' | 'support' =
          rawRole === 'carry' || rawRole === 'tank' ? rawRole : 'support';

        const costVal = resolvedU?.cost ?? toFiniteNumber(ru.cost) ?? 3;
        const avgStar = toFiniteNumber(ru.avg_star);
        const starLevel = Math.min(4, Math.max(1, Math.round(
          toFiniteNumber(ru.star_level) ?? avgStar ?? 2
        ))) as CompUnit['star_level'];

        coreUnits.push({
          characterId: resolvedU?.id ?? characterId,
          isResolved: Boolean(resolvedU),
          nameVi: resolvedU?.nameVi ?? fallbackName,
          nameEn: resolvedU?.nameEn ?? fallbackName,
          iconUrl: resolvedU?.iconUrl ?? '',
          cost: Math.max(1, Math.min(7, Math.round(costVal))) as ChampionCost,
          playRateInComp: toFiniteNumber(ru.play_rate_in_comp),
          avgStar,
          starLevel,
          threeStarRate: toFiniteNumber(ru.three_star_rate),
          avgItems: toFiniteNumber(ru.avg_items),
          role,
          bisItems,
        });
      }
    }

    const lead = coreUnits.find((unit) => unit.role === 'carry') ?? coreUnits[0];
    const trait = coreTraits[0];
    const name = [trait?.nameVi, lead?.nameVi].filter(Boolean).join(' ');
    const nameEn = [trait?.nameEn, lead?.nameEn].filter(Boolean).join(' ');
    const roleOrder = { carry: 0, tank: 1, support: 2 };
    coreUnits.sort((a, b) => roleOrder[a.role] - roleOrder[b.role] || b.cost - a.cost);

    // Sắp xếp Carry -> Tank -> Support, rồi theo giá tiền giảm dần
    const roleWeight = { carry: 0, tank: 1, support: 2 };
    coreUnits.sort((a, b) => {
      if (roleWeight[a.role] !== roleWeight[b.role]) {
        return roleWeight[a.role] - roleWeight[b.role];
      }
      return b.cost - a.cost;
    });

    comps.push({
      compSignature: String(raw.comp_signature ?? `comp-${comps.length + 1}`),
      name: name || 'Đội Hình AI',
      nameEn: nameEn || 'AI Comp',
      tier,
      gamesCount: Math.round(toFiniteNumber(raw.games_count) ?? 0),
      playRate: toFiniteNumber(raw.play_rate),
      avgPlacement: Number((toFiniteNumber(raw.avg_placement) ?? 4.5).toFixed(2)),
      bayesianAvgPlacement: toFiniteNumber(raw.bayesian_avg_placement),
      top4Rate: Number((toFiniteNumber(raw.top4_rate) ?? 50).toFixed(1)),
      winRate: Number((toFiniteNumber(raw.win_rate) ?? 12.5).toFixed(1)),
      coreTraits,
      coreUnits,
      placementDist: parsePlacementDist(raw.placement_dist),
      avgLevel: toFiniteNumber(raw.avg_level),
      avgBoardGold: toFiniteNumber(raw.avg_board_gold),
      eliminationStage: typeof raw.avg_elimination_stage === 'string' ? raw.avg_elimination_stage : null,
      avgDamage: toFiniteNumber(raw.avg_damage_to_players),
      threeStarRate: toFiniteNumber(raw.three_star_rate),
      contestedRate: toFiniteNumber(raw.contested_rate),
      difficulty: parseDifficulty(raw.difficulty),
      playstyle: parsePlaystyleKey(raw.playstyle),
      trend: parseTrend(raw.trend),
      bestAugments: parseAugments(raw.best_augments, index),
    });
  }

  return comps;
}

const AI_TIERS: ReadonlySet<string> = new Set<AiCompTier>(['S', 'A', 'B', 'C', 'D', 'Spicy']);
const AI_PLAYSTYLES: ReadonlySet<string> = new Set<AiPlaystyleKey>([
  'slow_roll_1g', 'slow_roll_2g', 'slow_roll_3g', 'fast_8', 'fast_9', 'flex',
]);

export function parseAiTier(value: unknown): AiCompTier {
  const raw = String(value ?? '').trim();
  const normalized = raw.toLowerCase() === 'spicy' ? 'Spicy' : raw.toUpperCase();
  return AI_TIERS.has(normalized) ? (normalized as AiCompTier) : 'B';
}

export function parsePlaystyleKey(value: unknown): AiPlaystyleKey | null {
  return typeof value === 'string' && AI_PLAYSTYLES.has(value) ? (value as AiPlaystyleKey) : null;
}

export function parsePlacementDist(value: unknown): number[] | null {
  if (!Array.isArray(value) || value.length !== 8) return null;
  const dist = value.map(toFiniteNumber);
  return dist.every((v): v is number => v !== null && v >= 0) ? dist : null;
}

export function parseDifficulty(value: unknown): CompDifficulty | null {
  if (!isRecord(value)) return null;
  const level = value.level;
  const score = toFiniteNumber(value.score);
  if ((level !== 'easy' && level !== 'medium' && level !== 'hard') || score === null) return null;
  const reasons = Array.isArray(value.reasons)
    ? value.reasons.flatMap((r) => {
        const v = isRecord(r) ? toFiniteNumber(r.value) : null;
        return isRecord(r) && typeof r.key === 'string' && v !== null ? [{ key: r.key, value: v }] : [];
      })
    : [];
  return { level, score, reasons };
}

export function parseTrend(value: unknown): CompTrend | null {
  if (!isRecord(value)) return null;
  const avg = toFiniteNumber(value.avg_placement_delta);
  const play = toFiniteNumber(value.play_rate_delta);
  return avg === null || play === null ? null : { avg_placement_delta: avg, play_rate_delta: play };
}

function parseAugments(value: unknown, index: EntityResolverIndex): CompLiveAugment[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((raw) => {
    if (!isRecord(raw)) return [];
    const id = String(raw.augment_id ?? '').trim();
    const delta = toFiniteNumber(raw.delta);
    if (!id || delta === null) return [];
    const resolved = resolveAugment(id, { index });
    return [{
      augment_id: resolved?.id ?? id,
      name_vi: resolved?.nameVi || (typeof raw.name_vi === 'string' ? raw.name_vi : id),
      name_en: resolved?.nameEn || (typeof raw.name_en === 'string' ? raw.name_en : id),
      icon_url: resolved?.iconUrl || '',
      delta,
      avg_placement: toFiniteNumber(raw.avg_placement) ?? undefined,
      games: toFiniteNumber(raw.games) ?? undefined,
    }];
  });
}

/** Sample window behind the payload (pipeline >= 6-tier version); absent fields stay null. */
function parseDataWindow(data: unknown): Pick<ParsedTftMetaPayload, 'windowDays' | 'regions' | 'seedRankFloor'> {
  const record = isRecord(data) ? data : null;
  return {
    windowDays: toFiniteNumber(record?.window_days),
    regions: Array.isArray(record?.regions)
      ? record.regions.filter((r): r is string => typeof r === 'string')
      : [],
    seedRankFloor: typeof record?.seed_rank_floor === 'string' ? record.seed_rank_floor : null,
  };
}

export function parseAndResolveTftMeta(
  row: TftMetaRow,
  staticEntities: StaticEntity[] = [],
  activeSetId: string = ACTIVE_SET_ID
): ParsedTftMetaPayload | null {
  const extracted = extractEntriesFromUnknown(row.data);
  const activeSetNumber = Number(/^TFT(\d+)$/i.exec(activeSetId)?.[1]);
  if (extracted.setNumber !== null && extracted.setNumber !== activeSetNumber) {
    return null;
  }

  const activeIndex: EntityResolverIndex = createEntityResolverIndex(
    staticEntities,
    activeSetId
  );
  const maxImportance = extracted.entries.reduce((max, item) => {
    const val = item.importance ?? item.top4Rate ?? 0;
    return val > max ? val : max;
  }, 0);

  const units: AiMetaUnitInsight[] = [];
  const extraFeatures: AiMetaUnitInsight[] = [];

  for (const entry of extracted.entries) {
    const lowerRaw = entry.rawId.toLowerCase();
    const strippedId = stripMlPrefix(entry.rawId);
    const nonUnitLabel = NON_UNIT_FEATURE_LABELS[lowerRaw];

    const scoreSource = entry.importance ?? entry.top4Rate ?? 0;
    const normalizedScore =
      maxImportance > 0
        ? Math.max(4, Math.min(100, Math.round((scoreSource / maxImportance) * 100)))
        : 50;

    if (nonUnitLabel) {
      extraFeatures.push({
        rank: 0,
        rawId: entry.rawId,
        characterId: entry.rawId,
        nameVi: nonUnitLabel,
        nameEn: entry.rawId,
        iconUrl: '',
        cost: 1,
        traitsVi: [],
        traitsEn: [],
        importance: entry.importance,
        shapImpact: entry.shapImpact,
        normalizedScore,
        top4Rate: entry.top4Rate,
        winRate: entry.winRate,
        avgPlacement: entry.avgPlacement,
        pickRate: entry.pickRate,
        gamesCount: entry.gamesCount,
        isNonUnitFeature: true,
      });
      continue;
    }

    const resolved = resolveUnit(strippedId, { index: activeIndex });
    const fallbackName = humanizeEntityId(strippedId);
    const nameVi = resolved?.nameVi ?? fallbackName;
    const nameEn = resolved?.nameEn ?? fallbackName;
    const iconUrl = resolved?.iconUrl ?? '';
    const cost: ChampionCost = resolved?.cost || 3;
    const localTraits = (resolved?.traitsVi ?? []).map((name, index) => {
      const nameEn = resolved?.traitsEn[index] ?? name;
      const trait = resolveTrait(nameEn, { index: activeIndex }) ?? resolveTrait(name, { index: activeIndex });
      return { vi: trait?.nameVi ?? name, en: trait?.nameEn ?? nameEn };
    });

    units.push({
      rank: units.length + 1,
      rawId: entry.rawId,
      characterId: resolved?.id ?? strippedId,
      nameVi,
      nameEn,
      iconUrl,
      cost,
      traitsVi: localTraits.map((trait) => trait.vi),
      traitsEn: localTraits.map((trait) => trait.en),
      importance: entry.importance,
      shapImpact: entry.shapImpact,
      normalizedScore,
      top4Rate: entry.top4Rate,
      winRate: entry.winRate,
      avgPlacement: entry.avgPlacement,
      pickRate: entry.pickRate,
      gamesCount: entry.gamesCount,
      isNonUnitFeature: false,
    });
  }

  const metaComps = parseMetaComps(extracted.rawComps, activeIndex);

  return {
    rowId: row.id,
    updatedAt: row.updated_at,
    modelName: extracted.modelName || 'LightGBM (Top 4 Predictor)',
    setNumber: extracted.setNumber,
    patch: sanitizePatchLabel(extracted.patch, extracted.setNumber),
    server: extracted.server || 'VN2 · Thách Đấu',
    sampleMatches: extracted.sampleMatches,
    sampleParticipants: extracted.sampleParticipants,
    modelMetrics: extracted.modelMetrics,
    ...parseDataWindow(row.data),
    metricLabel: extracted.metricLabel,
    units,
    extraFeatures,
    metaComps,
    rawCount: extracted.entries.length,
  };
}
