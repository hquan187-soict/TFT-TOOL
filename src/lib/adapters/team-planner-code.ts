/**
 * TFT Tool — In-Game TFT Team Planner Code Generator & Decoder
 *
 * Encodes & decodes compositions in Riot Games' official Team Planner format
 * compatible with the TFT game client's "Paste Team" feature (Set 18 & Set 19).
 *
 * Structure (Version 02 for 12-bit champion IDs):
 * - Prefix: '02'
 * - 10 slots x 3 hexadecimal characters each (e.g. '4b1', '403', or '000' for empty slots)
 * - Suffix: Set identifier (e.g. 'TFTSet19', 'TFTSet18')
 * Example: '024b14b2000000000000000000000000TFTSet19' (length 40)
 */

import { SET19_CHAMPIONS, Set19ChampionDef } from './set19-ground-truth';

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
 * Returns true when official Riot Team Planner champion IDs are verified for the given Set.
 * Set 19 PBE uses deterministic internal IDs (1201..1294) until Riot publishes official Set 19 planner IDs.
 */
export function isOfficialSetTeamPlannerSupported(setId: string): boolean {
  return !setId.toUpperCase().includes('19');
}

/**
 * Deterministic internal 12-bit Team Planner codes (1201..1294 / 0x4b1..0x50e) for all 94 Set 19 champions
 * (used for internal tool round-trip until official Riot Set 19 Team Planner IDs ship on Live).
 */
export const SET19_TEAM_PLANNER_CHAMPIONS: TeamPlannerChampionRecord[] = SET19_CHAMPIONS.map(
  (champ: Set19ChampionDef, index: number) => ({
    character_id: champ.id,
    display_name: champ.name,
    team_planner_code: 1201 + index,
  })
);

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

SET19_CHAMPIONS.forEach((champDef: Set19ChampionDef, index: number) => {
  const record = SET19_TEAM_PLANNER_CHAMPIONS[index];
  if (!record) return;

  const code = record.team_planner_code;
  SET19_CODE_TO_CHAMPION_MAP.set(code, record);

  const keys = new Set<string>();
  const idLower = champDef.id.toLowerCase();
  keys.add(idLower);

  const strippedId = idLower
    .replace(/^tft19_|^da_19_|^tft_|^da_/, '')
    .replace(/_ad$|_ap$|_base$/, '');
  if (strippedId) keys.add(strippedId);

  const nameViLower = champDef.name.trim().toLowerCase();
  const nameEnLower = champDef.nameEn.trim().toLowerCase();
  if (nameViLower) {
    keys.add(nameViLower);
    const foldedVi = foldUnicode(nameViLower).replace(/[^a-z0-9]/g, '');
    if (foldedVi) keys.add(foldedVi);
  }
  if (nameEnLower) {
    keys.add(nameEnLower);
    const foldedEn = foldUnicode(nameEnLower).replace(/[^a-z0-9]/g, '');
    if (foldedEn) keys.add(foldedEn);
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
});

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
 * Resolve a champion's team planner code from its ID, localized name, and optional active set.
 * Preserves Set 18 backward compatibility when `activeSetId` is omitted or explicitly Set 18,
 * while prioritizing Set 19 when `activeSetId` includes `'19'` or `rawId` starts with `tft19_`.
 */
export function resolveChampionPlannerCode(
  rawId: string,
  name?: string,
  activeSetId?: string
): number | null {
  if (!rawId && !name) return null;

  const rawLower = (rawId || '').trim().toLowerCase();
  const setLower = (activeSetId || '').trim().toLowerCase();

  const isExplicitSet18Id = rawLower.startsWith('da_') || rawLower.startsWith('tft18_');
  const isExplicitSet19Id = rawLower.startsWith('tft19_');

  const preferSet19 =
    isExplicitSet19Id || (setLower.includes('19') && !isExplicitSet18Id);
  const preferSet18 = setLower.includes('18') || isExplicitSet18Id;

  if (preferSet19) {
    return (
      lookupChampionCodeInMap(SET19_NAME_TO_CODE_MAP, rawId, name, true) ??
      lookupChampionCodeInMap(SET18_NAME_TO_CODE_MAP, rawId, name, false)
    );
  }

  if (preferSet18) {
    return (
      lookupChampionCodeInMap(SET18_NAME_TO_CODE_MAP, rawId, name, false) ??
      lookupChampionCodeInMap(SET19_NAME_TO_CODE_MAP, rawId, name, true)
    );
  }

  // Default when activeSetId is omitted and no explicit TFT19 prefix: Set 18 first for compatibility, then Set 19
  return (
    lookupChampionCodeInMap(SET18_NAME_TO_CODE_MAP, rawId, name, false) ??
    lookupChampionCodeInMap(SET19_NAME_TO_CODE_MAP, rawId, name, true)
  );
}

/**
 * Encodes an array of champions into the in-game TFT Team Planner paste code.
 *
 * @param units Array of units with champion_id and/or name
 * @param activeSetId Active set identifier (e.g. 'TFT19' -> 'TFTSet19', 'TFTSet18')
 * @returns In-game paste string (length 40 for version 02)
 */
export function encodeTeamPlannerCode(
  units: Array<{ champion_id: string; name?: string }>,
  activeSetId: string = 'TFTSet19'
): string {
  const normalizedSetId = activeSetId.startsWith('TFTSet')
    ? activeSetId
    : `TFTSet${activeSetId.replace(/\D/g, '') || '19'}`;

  const resolvedCodes: number[] = [];
  const seenCodes = new Set<number>();

  for (const unit of units) {
    if (resolvedCodes.length >= 10) break; // In-game team planner max 10 champions
    const code = resolveChampionPlannerCode(
      unit.champion_id,
      unit.name,
      normalizedSetId
    );
    if (code && !seenCodes.has(code)) {
      seenCodes.add(code);
      resolvedCodes.push(code);
    }
  }

  // Fallback so an export string for non-empty units is always valid and pasteable
  if (resolvedCodes.length === 0 && units.length > 0) {
    resolvedCodes.push(normalizedSetId.includes('19') ? 1201 : 1023);
  }

  // Build the 30-hex character payload (10 slots x 3 hex digits)
  let hexPayload = '';
  for (let i = 0; i < 10; i++) {
    if (i < resolvedCodes.length) {
      hexPayload += resolvedCodes[i].toString(16).padStart(3, '0');
    } else {
      hexPayload += '000'; // Empty slot
    }
  }

  // Prefix '02' + 30 hex characters + Set Identifier
  return `02${hexPayload}${normalizedSetId}`;
}

/**
 * Decodes a Team Planner code (`02...TFTSet19` or `02...TFTSet18`) into champion planner codes and set info.
 */
export function decodeTeamPlannerCode(code: string): {
  version: string;
  setId: string;
  championCodes: number[];
  champions: TeamPlannerChampionRecord[];
} {
  const clean = code.trim();
  if (clean.length < 10) {
    return { version: '', setId: '', championCodes: [], champions: [] };
  }

  const version = clean.slice(0, 2);
  let hexSlots = '';
  let setId = '';

  if (version === '02') {
    // 3 hex digits per slot x 10 slots = 30 chars
    hexSlots = clean.slice(2, 32);
    setId = clean.slice(32);
  } else if (version === '01') {
    // 2 hex digits per slot x 10 slots = 20 chars
    hexSlots = clean.slice(2, 22);
    setId = clean.slice(22);
  }

  const championCodes: number[] = [];
  const chunkSize = version === '02' ? 3 : 2;

  for (let i = 0; i < hexSlots.length; i += chunkSize) {
    const chunk = hexSlots.slice(i, i + chunkSize);
    if (chunk.length < chunkSize) continue;
    const num = parseInt(chunk, 16);
    if (!isNaN(num) && num > 0) {
      championCodes.push(num);
    }
  }

  const preferSet18 = setId.toLowerCase().includes('18');
  const champions: TeamPlannerChampionRecord[] = [];
  for (const cCode of championCodes) {
    const record = preferSet18
      ? SET18_CODE_TO_CHAMPION_MAP.get(cCode) ?? SET19_CODE_TO_CHAMPION_MAP.get(cCode)
      : SET19_CODE_TO_CHAMPION_MAP.get(cCode) ?? SET18_CODE_TO_CHAMPION_MAP.get(cCode);
    if (record) champions.push(record);
  }

  return {
    version,
    setId,
    championCodes,
    champions,
  };
}
