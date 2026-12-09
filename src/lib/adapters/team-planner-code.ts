/**
 * TFT Tool — In-Game TFT Team Planner Code Generator & Decoder
 *
 * Encodes & decodes compositions in Riot Games' official Team Planner format
 * compatible with the TFT game client's "Paste Team" feature (Set 18 & Set 19).
 *
 * Structure (Version 02 for 12-bit champion IDs):
 * - Prefix: '02'
 * - Exactly 10 slots of 3 hex digits (unit IDs, then '000'); the game rejects shorter codes
 * - Suffix: Set identifier (e.g. 'TFTSet19', 'TFTSet18')
 */

import { SET19_CHAMPIONS } from './set19-ground-truth';
import tft19TeamPlanner from '../data/catalog/tft19-team-planner.json';
import ddragon from '../data/generated/ddragon-tft19.json';

export interface TeamPlannerChampionRecord {
  character_id: string;
  display_name: string;
  team_planner_code: number;
}

function foldUnicode(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

/**
 * Verified CommunityDragon mappings for TFT Set 18 champions (65 entities)
 */
export const SET18_TEAM_PLANNER_CHAMPIONS: TeamPlannerChampionRecord[] = [
  { character_id: 'DA_18_Ahri', display_name: 'Ahri', team_planner_code: 1001 },
  { character_id: 'DA_18_Akali_AD', display_name: 'Akali', team_planner_code: 1002 },
  { character_id: 'DA_18_Alistar', display_name: 'Alistar', team_planner_code: 1003 },
  { character_id: 'DA_18_Alune', display_name: 'Alune', team_planner_code: 1004 },
  { character_id: 'DA_Amumu18', display_name: 'Amumu', team_planner_code: 1005 },
  { character_id: 'DA_18_Aphelios', display_name: 'Aphelios', team_planner_code: 1007 },
  { character_id: 'DA_18_Ashe', display_name: 'Ashe', team_planner_code: 1008 },
  { character_id: 'DA_18_Azir', display_name: 'Azir', team_planner_code: 1009 },
  { character_id: 'DA_Brambleback18', display_name: 'Brambleback', team_planner_code: 1011 },
  { character_id: 'DA_18_Caitlyn', display_name: 'Caitlyn', team_planner_code: 1012 },
  { character_id: 'DA_18_Camille', display_name: 'Camille', team_planner_code: 1013 },
  { character_id: 'DA_18_Cassiopeia', display_name: 'Cassiopeia', team_planner_code: 1014 },
  { character_id: 'DA_Cinderling18', display_name: 'Cinderling', team_planner_code: 1015 },
  { character_id: 'DA_18_Diana', display_name: 'Diana', team_planner_code: 1018 },
  { character_id: 'DA_Draven18', display_name: 'Draven', team_planner_code: 1019 },
  { character_id: 'DA_18_ElderDragon', display_name: 'Elder Dragon', team_planner_code: 1020 },
  { character_id: 'DA_18_Elise', display_name: 'Elise', team_planner_code: 1021 },
  { character_id: 'DA_18_Ezreal', display_name: 'Ezreal', team_planner_code: 1023 },
  { character_id: 'DA_Fiddlesticks18', display_name: 'Fiddlesticks', team_planner_code: 1024 },
  { character_id: 'DA_18_GnarSmall', display_name: 'Gnar', team_planner_code: 1025 },
  { character_id: 'DA_Gromp18_AP', display_name: 'Gromp', team_planner_code: 1026 },
  { character_id: 'DA_18_Hecarim', display_name: 'Hecarim', team_planner_code: 1027 },
  { character_id: 'DA_18_Ivern', display_name: 'Ivern', team_planner_code: 1028 },
  { character_id: 'DA_Lux18_Base', display_name: 'Lux', team_planner_code: 1029 },
  { character_id: 'DA_Karma18', display_name: 'Karma', team_planner_code: 1031 },
  { character_id: 'DA_18_Kayle', display_name: 'Kayle', team_planner_code: 1034 },
  { character_id: 'DA_18_Kennen', display_name: 'Kennen', team_planner_code: 1035 },
  { character_id: 'DA_18_KhaZix', display_name: "Kha'Zix", team_planner_code: 1036 },
  { character_id: 'DA_KogMaw18_AD', display_name: "Kog'Maw", team_planner_code: 1038 },
  { character_id: 'DA_Krug18', display_name: 'Krug', team_planner_code: 1039 },
  { character_id: 'DA_18_LeBlanc', display_name: 'LeBlanc', team_planner_code: 1040 },
  { character_id: 'DA_18_Leona', display_name: 'Leona', team_planner_code: 1041 },
  { character_id: 'DA_18_Lillia', display_name: 'Lillia', team_planner_code: 1042 },
  { character_id: 'DA_18_Malphite', display_name: 'Malphite', team_planner_code: 1044 },
  { character_id: 'DA_18_Maokai', display_name: 'Maokai', team_planner_code: 1045 },
  { character_id: 'DA_18_MasterYi_AD', display_name: 'Master Yi', team_planner_code: 1046 },
  { character_id: 'DA_18_Morgana', display_name: 'Morgana', team_planner_code: 1048 },
  { character_id: 'DA_Murkwolf18', display_name: 'Murkwolf', team_planner_code: 1049 },
  { character_id: 'DA_Nidalee18_AP', display_name: 'Nidalee', team_planner_code: 1051 },
  { character_id: 'DA_18_Ornn', display_name: 'Ornn', team_planner_code: 1055 },
  { character_id: 'DA_18_Rakan', display_name: 'Rakan', team_planner_code: 1056 },
  { character_id: 'DA_18_Rammus', display_name: 'Rammus', team_planner_code: 1057 },
  { character_id: 'DA_CrimsonRaptor18', display_name: 'Mama Beak', team_planner_code: 1058 },
  { character_id: 'DA_18_RekSai', display_name: "Rek'Sai", team_planner_code: 1059 },
  { character_id: 'DA_18_Rengar', display_name: 'Rengar', team_planner_code: 1060 },
  { character_id: 'DA_Scuttlecrab18', display_name: 'Scuttlecrab', team_planner_code: 1062 },
  { character_id: 'DA_18_Sejuani', display_name: 'Sejuani', team_planner_code: 1063 },
  { character_id: 'DA_Sentinel18', display_name: 'Sentinel', team_planner_code: 1064 },
  { character_id: 'DA_18_Sentry', display_name: 'Pebbles', team_planner_code: 1065 },
  { character_id: 'DA_18_Sett', display_name: 'Sett', team_planner_code: 1066 },
  { character_id: 'DA_18_Shen', display_name: 'Shen', team_planner_code: 1067 },
  { character_id: 'DA_18_Sivir', display_name: 'Sivir', team_planner_code: 1068 },
  { character_id: 'DA_18_Soraka', display_name: 'Soraka', team_planner_code: 1070 },
  { character_id: 'DA_Taric18', display_name: 'Taric', team_planner_code: 1072 },
  { character_id: 'DA_18_Teemo', display_name: 'Teemo', team_planner_code: 1073 },
  { character_id: 'DA_18_Tristana', display_name: 'Tristana', team_planner_code: 1075 },
  { character_id: 'DA_18_Varus', display_name: 'Varus', team_planner_code: 1077 },
  { character_id: 'DA_18_Veigar', display_name: 'Veigar', team_planner_code: 1078 },
  { character_id: 'DA_Vi18', display_name: 'Vi', team_planner_code: 1079 },
  { character_id: 'DA_18_Warwick', display_name: 'Warwick', team_planner_code: 1080 },
  { character_id: 'DA_18_Xayah', display_name: 'Xayah', team_planner_code: 1081 },
  { character_id: 'DA_18_Yorick', display_name: 'Yorick', team_planner_code: 1082 },
  { character_id: 'DA_18_Yunara', display_name: 'Yunara', team_planner_code: 1083 },
  { character_id: 'DA_18_Zyra', display_name: 'Zyra', team_planner_code: 1084 },
  { character_id: 'DA_18_Kobuko', display_name: 'Kobuko', team_planner_code: 1085 },
];

/**
 * Multi-key O(1) lookup indexes separated by set so cross-set shared names (e.g. Sett, Ahri)
 * resolve cleanly without overwriting each other.
 */
const SET18_NAME_TO_CODE_MAP = new Map<string, number>();
const SET18_CODE_TO_CHAMPION_MAP = new Map<number, TeamPlannerChampionRecord>();

for (const champ of SET18_TEAM_PLANNER_CHAMPIONS) {
  SET18_CODE_TO_CHAMPION_MAP.set(champ.team_planner_code, champ);
  SET18_NAME_TO_CODE_MAP.set(champ.character_id.toLowerCase(), champ.team_planner_code);

  const strippedId = champ.character_id
    .toLowerCase()
    .replace(/^da_18_|^da_|^tft18_|^tft_/, '')
    .replace(/_ad$|_ap$|_base$|small$/i, '');
  SET18_NAME_TO_CODE_MAP.set(strippedId, champ.team_planner_code);
  SET18_NAME_TO_CODE_MAP.set(champ.display_name.toLowerCase(), champ.team_planner_code);
}

const SET19_NAME_TO_CODE_MAP = new Map<string, number>();
const SET19_CODE_TO_CHAMPION_MAP = new Map<number, TeamPlannerChampionRecord>();
const set19Names = new Map(SET19_CHAMPIONS.map((champ) => [champ.id, champ]));
const set19Codes = new Map(Object.entries(tft19TeamPlanner.codes));

for (const [id, champion] of Object.entries(ddragon.champions)) {
  const code = set19Codes.get(id);
  if (code === undefined) continue;
  const names = set19Names.get(id);
  SET19_CODE_TO_CHAMPION_MAP.set(code, {
    character_id: id,
    display_name: names?.name ?? champion.nameVi,
    team_planner_code: code,
  });

  const idLower = id.toLowerCase();
  const keys = new Set([idLower, champion.ddId.toLowerCase()]);

  const strippedId = idLower
    .replace(/^tft19_|^da_19_|^tft_|^da_/, '')
    .replace(/_ad$|_ap$|_base$/, '');
  if (strippedId) keys.add(strippedId);

  for (const name of [names?.name, names?.nameEn, champion.nameVi, champion.nameEn]) {
    const lower = name?.trim().toLowerCase();
    if (!lower) continue;
    keys.add(lower);
    const folded = foldUnicode(lower).replace(/[^a-z0-9]/g, '');
    if (folded) keys.add(folded);
  }

  // Distinct keys for mutually-exclusive Akali K/DA vs Akali True Damage
  if (idLower === 'tft19_akalikda') {
    keys.add('akali k/da');
    keys.add('akali kda');
    keys.add('akalikda');
  } else if (idLower === 'tft19_akalitd') {
    keys.add('akali true damage');
    keys.add('akali td');
    keys.add('akalitd');
    keys.add('akalitruedamage');
  }

  for (const k of keys) {
    if (!SET19_NAME_TO_CODE_MAP.has(k)) {
      SET19_NAME_TO_CODE_MAP.set(k, code);
    }
  }
}

function getSetNumber(setId: string): string | undefined {
  return /^(?:tft(?:set)?)?(18|19)$/i.exec(setId.trim())?.[1];
}

export function isOfficialSetTeamPlannerSupported(setId: string): boolean {
  const setNumber = getSetNumber(setId);
  return setNumber === '18' || (setNumber === '19' &&
    SET19_CODE_TO_CHAMPION_MAP.size === Object.keys(ddragon.champions).length);
}

function lookupChampionCodeInMap(
  map: Map<string, number>,
  rawId: string,
  name?: string,
  useFoldedNormalization = false
): number | null {
  if (rawId) {
    const trimmedId = rawId.trim().toLowerCase();
    const direct = map.get(trimmedId);
    if (direct !== undefined) return direct;

    const cleaned = trimmedId
      .replace(/^da_18_|^da_19_|^da_|^tft18_|^tft19_|^tft_/, '')
      .replace(/_ad$|_ap$|_base$|small$/i, '');
    const cleanMatch = map.get(cleaned);
    if (cleanMatch !== undefined) return cleanMatch;

    if (useFoldedNormalization) {
      const folded = foldUnicode(cleaned).replace(/[^a-z0-9]/g, '');
      const foldedMatch = map.get(folded);
      if (foldedMatch !== undefined) return foldedMatch;
    }
  }

  if (name) {
    const trimmedName = name.trim().toLowerCase();
    const nameMatch = map.get(trimmedName);
    if (nameMatch !== undefined) return nameMatch;

    if (useFoldedNormalization) {
      const foldedName = foldUnicode(trimmedName).replace(/[^a-z0-9]/g, '');
      const foldedNameMatch = map.get(foldedName);
      if (foldedNameMatch !== undefined) return foldedNameMatch;
    }
  }

  return null;
}

/**
 * Resolve a champion's Team Planner code from its ID, localized name, and optional active set.
 * Unscoped names use Set 18 first for backward compatibility.
 */
export function resolveChampionPlannerCode(
  rawId: string,
  name?: string,
  activeSetId?: string
): number | null {
  if (!rawId && !name) return null;

  const id = (rawId || '').trim().toLowerCase();
  const setNumber = activeSetId ? getSetNumber(activeSetId) : undefined;
  if (activeSetId && !setNumber) return null;
  const isSet18Id = /^(?:tft18_|da_18_)/.test(id);
  const isSet19Id = /^(?:tft19_|da_19_)/.test(id);

  if (setNumber === '19') {
    return isSet18Id ? null : lookupChampionCodeInMap(SET19_NAME_TO_CODE_MAP, rawId, name, true);
  }
  if (setNumber === '18') {
    return isSet19Id ? null : lookupChampionCodeInMap(SET18_NAME_TO_CODE_MAP, rawId, name);
  }
  if (isSet19Id || (id.startsWith('da_') && SET19_NAME_TO_CODE_MAP.has(id))) {
    return lookupChampionCodeInMap(SET19_NAME_TO_CODE_MAP, rawId, name, true);
  }
  return (
    lookupChampionCodeInMap(SET18_NAME_TO_CODE_MAP, rawId, name) ??
    lookupChampionCodeInMap(SET19_NAME_TO_CODE_MAP, rawId, name, true)
  );
}

/** Encodes up to ten champions for the in-game Team Planner, or returns an empty string. */
export function encodeTeamPlannerCode(
  units: Array<{ champion_id: string; name?: string }>,
  activeSetId: string = 'TFTSet19'
): string {
  const setNumber = getSetNumber(activeSetId);
  if (!setNumber || units.length === 0) return '';
  const suffix = setNumber === '19' ? tft19TeamPlanner.suffix : 'TFTSet18';
  const slots: string[] = [];

  for (const unit of units) {
    const code = resolveChampionPlannerCode(unit.champion_id, unit.name, suffix);
    if (code === null) return '';
    if (slots.length < 10) slots.push(code.toString(16).padStart(3, '0'));
  }

  return '02' + slots.join('') + '000'.repeat(10 - slots.length) + suffix;
}

/** Decodes both padded and unpadded code payloads. */
export function decodeTeamPlannerCode(code: string): {
  version: string;
  setId: string;
  championCodes: number[];
  champions: TeamPlannerChampionRecord[];
} {
  const parsed = /^(01|02)([\da-f]*)(TFTSet\d+)$/i.exec(code.trim());
  const [, version, hexSlots, setId] = parsed ?? ['', '', '', ''];
  const chunkSize = version === '01' ? 2 : 3;
  if (!parsed || hexSlots.length % chunkSize !== 0) {
    return { version: '', setId: '', championCodes: [], champions: [] };
  }

  const setNumber = getSetNumber(setId);
  const records = setNumber === '19' ? SET19_CODE_TO_CHAMPION_MAP :
    setNumber === '18' ? SET18_CODE_TO_CHAMPION_MAP : undefined;
  const championCodes: number[] = [];
  const champions: TeamPlannerChampionRecord[] = [];
  for (let i = 0; i < hexSlots.length; i += chunkSize) {
    const num = parseInt(hexSlots.slice(i, i + chunkSize), 16);
    if (num === 0) continue;
    championCodes.push(num);
    const record = records?.get(num);
    if (record) champions.push(record);
  }

  return { version, setId, championCodes, champions };
}
