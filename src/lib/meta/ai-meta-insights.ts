import { ChampionCost, StaticEntity } from '@/types/tft';
import { getSupabaseClient } from '@/lib/supabase/client';
import {
  createEntityResolverIndex,
  EntityResolverIndex,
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
  importance: number | null;
  normalizedScore: number;
  top4Rate: number | null;
  winRate: number | null;
  avgPlacement: number | null;
  pickRate: number | null;
  gamesCount: number | null;
  isNonUnitFeature: boolean;
}

export interface ParsedTftMetaPayload {
  rowId: number;
  updatedAt: string | null;
  modelName: string | null;
  patch: string | null;
  server: string | null;
  sampleMatches: number | null;
  metricLabel: string;
  units: AiMetaUnitInsight[];
  extraFeatures: AiMetaUnitInsight[];
  rawCount: number;
}

const CDRAGON_GAME_ASSETS =
  'https://raw.communitydragon.org/latest/game/assets';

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

function humanizeChampion(rawId: string): {
  displayName: string;
  setDigits: string | null;
  lowerSlug: string;
} {
  const stripped = stripMlPrefix(rawId);
  const setMatch = stripped.match(/^(?:tft|da_?)(\d+)_/i);
  const setDigits = setMatch ? setMatch[1] : null;

  const base = stripped
    .replace(/^tft\d+_/i, '')
    .replace(/^tft_/i, '')
    .replace(/^da_\d+_/i, '')
    .replace(/^da_/i, '')
    .replace(/(?:\d+)?_(?:ap|ad|base)$/i, '')
    .replace(/\d+$/, '');

  const lowerSlug = base.toLowerCase().replace(/[^a-z0-9]/g, '');
  const specialVi = SPECIAL_VI_NAMES[lowerSlug];
  if (specialVi) {
    return { displayName: specialVi, setDigits, lowerSlug };
  }

  const spaced = base
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .trim();

  const displayName = spaced
    ? spaced
        .split(/\s+/)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ')
    : rawId;

  return { displayName, setDigits, lowerSlug };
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

interface RawInsightEntry {
  rawId: string;
  importance: number | null;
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
    importance,
    top4Rate,
    winRate,
    avgPlacement: avgPlacement !== null ? Number(avgPlacement.toFixed(2)) : null,
    pickRate,
    gamesCount: gamesCount !== null ? Math.round(gamesCount) : null,
  };
}

function extractEntriesFromUnknown(data: unknown): {
  entries: RawInsightEntry[];
  modelName: string | null;
  patch: string | null;
  server: string | null;
  sampleMatches: number | null;
  metricLabel: string;
} {
  let parsedData: unknown = data;
  if (typeof data === 'string') {
    try {
      parsedData = JSON.parse(data);
    } catch {
      return {
        entries: [],
        modelName: null,
        patch: null,
        server: null,
        sampleMatches: null,
        metricLabel: 'Độ ảnh hưởng AI',
      };
    }
  }

  let modelName: string | null = null;
  let patch: string | null = null;
  let server: string | null = null;
  let sampleMatches: number | null = null;
  let metricLabel = 'Độ ảnh hưởng AI';
  let candidateArray: unknown[] | null = null;

  if (Array.isArray(parsedData)) {
    candidateArray = parsedData;
  } else if (isRecord(parsedData)) {
    if (typeof parsedData.model === 'string') modelName = parsedData.model;
    if (typeof parsedData.model_name === 'string') modelName = parsedData.model_name;
    if (typeof parsedData.patch === 'string') patch = parsedData.patch;
    if (typeof parsedData.game_version === 'string') patch = parsedData.game_version;
    if (typeof parsedData.server === 'string') server = parsedData.server;
    if (typeof parsedData.region === 'string') server = parsedData.region;
    sampleMatches =
      toFiniteNumber(parsedData.matches_count) ??
      toFiniteNumber(parsedData.sample_size) ??
      toFiniteNumber(parsedData.total_matches) ??
      toFiniteNumber(parsedData.num_matches);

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
      for (const val of Object.values(parsedData)) {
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
        'patch',
        'game_version',
        'server',
        'region',
        'updated_at',
        'created_at',
        'matches_count',
        'sample_size',
        'total_matches',
        'num_matches',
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
            importance: num,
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
      return { entries, modelName, patch, server, sampleMatches, metricLabel };
    }
  }

  const entries: RawInsightEntry[] = [];
  if (candidateArray) {
    for (const item of candidateArray) {
      if (typeof item === 'string') {
        entries.push({
          rawId: item,
          importance: null,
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
            item.importance !== undefined ||
            item.feature_importance !== undefined ||
            item.gain !== undefined
          ) {
            metricLabel = 'Chỉ số ảnh hưởng (LightGBM)';
          } else if (item.impact_score !== undefined || item.score !== undefined) {
            metricLabel = 'Điểm tác động AI';
          }
          entries.push(parsed);
        }
      }
    }
  }

  return { entries, modelName, patch, server, sampleMatches, metricLabel };
}

export async function fetchTftMetaRow(): Promise<{
  row: TftMetaRow | null;
  error: string | null;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      row: null,
      error:
        'Thiếu cấu hình NEXT_PUBLIC_SUPABASE_URL hoặc Publishable key trong .env.local.',
    };
  }

  try {
    const { data, error } = await supabase
      .from('tft_meta')
      .select('id, data, updated_at')
      .eq('id', 1)
      .maybeSingle();

    if (error) {
      return {
        row: null,
        error: `Lỗi truy vấn bảng tft_meta: ${error.message}`,
      };
    }

    if (!data) {
      return {
        row: null,
        error: 'Chưa tìm thấy dòng id = 1 trong bảng tft_meta trên Supabase.',
      };
    }

    return { row: data as TftMetaRow, error: null };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Không thể kết nối tới Supabase.';
    return { row: null, error: message };
  }
}

export function parseAndResolveTftMeta(
  row: TftMetaRow,
  staticEntities: StaticEntity[] = [],
  activeSetId: string = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19'
): ParsedTftMetaPayload {
  const extracted = extractEntriesFromUnknown(row.data);

  const activeIndex: EntityResolverIndex = createEntityResolverIndex(
    staticEntities,
    activeSetId
  );
  const set18Index: EntityResolverIndex = activeSetId
    .toUpperCase()
    .includes('18')
    ? activeIndex
    : createEntityResolverIndex([], 'TFT18');
  const set19Index: EntityResolverIndex = activeSetId
    .toUpperCase()
    .includes('19')
    ? activeIndex
    : createEntityResolverIndex([], 'TFT19');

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
        importance: entry.importance,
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

    const isSet18Id =
      /^(?:da_|tft18_)/i.test(strippedId) || /18(?:_|$)/i.test(strippedId);
    const isSet19Id = /^tft19_/i.test(strippedId);

    const resolved = isSet18Id
      ? resolveUnit(strippedId, { index: set18Index, lang: 'vi' }) ??
        resolveUnit(strippedId, { index: activeIndex, lang: 'vi' }) ??
        resolveUnit(strippedId, { index: set19Index, lang: 'vi' })
      : isSet19Id
        ? resolveUnit(strippedId, { index: set19Index, lang: 'vi' }) ??
          resolveUnit(strippedId, { index: activeIndex, lang: 'vi' }) ??
          resolveUnit(strippedId, { index: set18Index, lang: 'vi' })
        : resolveUnit(strippedId, { index: activeIndex, lang: 'vi' }) ??
          resolveUnit(strippedId, { index: set19Index, lang: 'vi' }) ??
          resolveUnit(strippedId, { index: set18Index, lang: 'vi' });

    const humanized = humanizeChampion(strippedId);
    const nameVi = resolved?.nameVi || humanized.displayName;
    const nameEn = resolved?.nameEn || humanized.displayName;
    const fallbackCdragonUrl =
      humanized.setDigits && humanized.lowerSlug
        ? `${CDRAGON_GAME_ASSETS}/characters/tft${humanized.setDigits}_${humanized.lowerSlug}/hud/tft${humanized.setDigits}_${humanized.lowerSlug}_square.tft_set${humanized.setDigits}.png`
        : '';
    const iconUrl = resolved?.iconUrl || fallbackCdragonUrl;
    const cost: ChampionCost = resolved?.cost || 3;
    const traitsVi = resolved?.traitsVi || [];

    units.push({
      rank: units.length + 1,
      rawId: entry.rawId,
      characterId: strippedId,
      nameVi,
      nameEn,
      iconUrl,
      cost,
      traitsVi,
      importance: entry.importance,
      normalizedScore,
      top4Rate: entry.top4Rate,
      winRate: entry.winRate,
      avgPlacement: entry.avgPlacement,
      pickRate: entry.pickRate,
      gamesCount: entry.gamesCount,
      isNonUnitFeature: false,
    });
  }

  return {
    rowId: row.id,
    updatedAt: row.updated_at,
    modelName: extracted.modelName || 'LightGBM (Top 4 Predictor)',
    patch: extracted.patch,
    server: extracted.server || 'VN2 · Thách Đấu',
    sampleMatches: extracted.sampleMatches,
    metricLabel: extracted.metricLabel,
    units,
    extraFeatures,
    rawCount: extracted.entries.length,
  };
}
