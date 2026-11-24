/**
 * TFT Tool — Set 19 PBE Fixed 40 Collab Preset Groups (Single Source of Truth)
 *
 * Exact 40 OCR-verified Collab preset groups for Set 19 ("Nhạc Hội Muôn Màu"):
 * - 24 five-unit groups + 16 six-unit groups = 40 total groups
 * - Fixed Sona (7g) is the universal anchor of every group and excluded from selection
 * - All unit IDs map 1-to-1 to canonical `SET19_CHAMPIONS` IDs
 * - Derived `COLLAB_ELIGIBLE_CHAMPIONS` contains strictly 55 unique champions
 * - Contains exact 9 unlockables across the eligible pool
 *
 * STRICT MODE: No `any` allowed.
 */

export interface CollabGroupPreset {
  id: number; // 1 -> 40
  units: string[]; // Canonical SET19_CHAMPIONS champion_ids
  unlockables: string[]; // Subset of units requiring in-game unlock
}

/**
 * Exact 9 unlockable champions that can appear inside the 40 Collab presets.
 */
export const COLLAB_UNLOCKABLE_UNIT_IDS: readonly string[] = [
  'TFT19_Nasus',
  'TFT19_RenataGlasc',
  'TFT19_Evelynn',
  'TFT19_Galio',
  'TFT19_Syndra',
  'TFT19_Tibbers',
  'TFT19_Jinx',
  'TFT19_Vayne',
  'TFT19_Vladimir',
] as const;

const COLLAB_UNLOCKABLE_ID_SET = new Set<string>(
  COLLAB_UNLOCKABLE_UNIT_IDS.map((id) => id.toLowerCase())
);

function makeGroup(id: number, units: string[]): CollabGroupPreset {
  return {
    id,
    units,
    unlockables: units.filter((u) => COLLAB_UNLOCKABLE_ID_SET.has(u.toLowerCase())),
  };
}

/**
 * Complete 40 fixed Set 19 Collab preset groups (#1..#40).
 */
export const COLLAB_GROUPS: readonly CollabGroupPreset[] = [
  makeGroup(1, ['TFT19_Taric', 'TFT19_Camille', 'TFT19_Ezreal', 'TFT19_Senna', 'TFT19_Tibbers', 'TFT19_DrMundo']),
  makeGroup(2, ['TFT19_Gnar', 'TFT19_Camille', 'TFT19_Nasus', 'TFT19_Yuumi', 'TFT19_Shyvana']),
  makeGroup(3, ['TFT19_Kennen', 'TFT19_Sett', 'TFT19_Karthus', 'TFT19_Bard', 'TFT19_Evelynn', 'TFT19_TwistedFate']),
  makeGroup(4, ['TFT19_Lillia', 'TFT19_Karthus', 'TFT19_Camille', 'TFT19_Braum', 'TFT19_Aurora']),
  makeGroup(5, ['TFT19_Taric', 'TFT19_Kayn', 'TFT19_RenataGlasc', 'TFT19_Bard', 'TFT19_Shyvana']),
  makeGroup(6, ['TFT19_Gnar', 'TFT19_Kennen', 'TFT19_Gragas', 'TFT19_Amumu', 'TFT19_Aurora']),
  makeGroup(7, ['TFT19_Kayn', 'TFT19_Varus', 'TFT19_Karthus', 'TFT19_Illaoi', 'TFT19_Tibbers', 'TFT19_Graves']),
  makeGroup(8, ['TFT19_Elise', 'TFT19_Kayn', 'TFT19_Karthus', 'TFT19_Malzahar', 'TFT19_Jhin']),
  makeGroup(9, ['TFT19_Sett', 'TFT19_Yunara', 'TFT19_Qiyana', 'TFT19_Braum', 'TFT19_Xayah']),
  makeGroup(10, ['TFT19_Kennen', 'TFT19_Gnar', 'TFT19_Ezreal', 'TFT19_RenataGlasc', 'TFT19_Evelynn', 'TFT19_Locke']),
  makeGroup(11, ['TFT19_Kayn', 'TFT19_Yunara', 'TFT19_Nasus', 'TFT19_Senna', 'TFT19_Evelynn', 'TFT19_NunuWillump']),
  makeGroup(12, ['TFT19_Gnar', 'TFT19_Yunara', 'TFT19_Gragas', 'TFT19_Qiyana', 'TFT19_Syndra', 'TFT19_Vladimir']),
  makeGroup(13, ['TFT19_Varus', 'TFT19_Zoe', 'TFT19_Nasus', 'TFT19_Bard', 'TFT19_Draven']),
  makeGroup(14, ['TFT19_Elise', 'TFT19_Gnar', 'TFT19_Gragas', 'TFT19_Qiyana', 'TFT19_Ezreal', 'TFT19_Jinx']),
  makeGroup(15, ['TFT19_Katarina', 'TFT19_Lux', 'TFT19_Renekton', 'TFT19_KSante', 'TFT19_Evelynn', 'TFT19_Rell']),
  makeGroup(16, ['TFT19_Lillia', 'TFT19_Illaoi', 'TFT19_RenataGlasc', 'TFT19_Briar', 'TFT19_Mel']),
  makeGroup(17, ['TFT19_Katarina', 'TFT19_Zoe', 'TFT19_Gragas', 'TFT19_Malzahar', 'TFT19_Garen']),
  makeGroup(18, ['TFT19_Lillia', 'TFT19_Sett', 'TFT19_RenataGlasc', 'TFT19_Draven', 'TFT19_Jinx', 'TFT19_Vi']),
  makeGroup(19, ['TFT19_Lillia', 'TFT19_Ezreal', 'TFT19_Renekton', 'TFT19_Malzahar', 'TFT19_Jinx', 'TFT19_Zeri']),
  makeGroup(20, ['TFT19_Katarina', 'TFT19_Yunara', 'TFT19_Renekton', 'TFT19_Draven', 'TFT19_Ahri']),
  makeGroup(21, ['TFT19_Katarina', 'TFT19_Taric', 'TFT19_Karthus', 'TFT19_Galio', 'TFT19_Xayah']),
  makeGroup(22, ['TFT19_Sett', 'TFT19_Zoe', 'TFT19_RenataGlasc', 'TFT19_Senna', 'TFT19_Tibbers', 'TFT19_Rell']),
  makeGroup(23, ['TFT19_Yunara', 'TFT19_Zoe', 'TFT19_Illaoi', 'TFT19_KSante', 'TFT19_Jhin']),
  makeGroup(24, ['TFT19_Varus', 'TFT19_Lux', 'TFT19_Renekton', 'TFT19_Braum', 'TFT19_Garen']),
  makeGroup(25, ['TFT19_Sett', 'TFT19_Gragas', 'TFT19_Karthus', 'TFT19_Briar', 'TFT19_Yuumi']),
  makeGroup(26, ['TFT19_Lillia', 'TFT19_Lux', 'TFT19_Qiyana', 'TFT19_Bard', 'TFT19_Yorick']),
  makeGroup(27, ['TFT19_Elise', 'TFT19_Gragas', 'TFT19_RenataGlasc', 'TFT19_Draven', 'TFT19_Graves']),
  makeGroup(28, ['TFT19_Gnar', 'TFT19_Taric', 'TFT19_Illaoi', 'TFT19_Malzahar', 'TFT19_Ahri']),
  makeGroup(29, ['TFT19_Katarina', 'TFT19_Varus', 'TFT19_Illaoi', 'TFT19_Senna', 'TFT19_Tibbers', 'TFT19_TwistedFate']),
  makeGroup(30, ['TFT19_Elise', 'TFT19_Zoe', 'TFT19_Nasus', 'TFT19_Braum', 'TFT19_Yone']),
  makeGroup(31, ['TFT19_Taric', 'TFT19_Varus', 'TFT19_Qiyana', 'TFT19_Briar', 'TFT19_Vayne', 'TFT19_MissFortune']),
  makeGroup(32, ['TFT19_Lillia', 'TFT19_Yunara', 'TFT19_Ezreal', 'TFT19_Galio', 'TFT19_Garen']),
  makeGroup(33, ['TFT19_Gnar', 'TFT19_Gragas', 'TFT19_Renekton', 'TFT19_KSante', 'TFT19_Mel']),
  makeGroup(34, ['TFT19_Kennen', 'TFT19_Karthus', 'TFT19_Renekton', 'TFT19_Draven', 'TFT19_Yone']),
  makeGroup(35, ['TFT19_Sett', 'TFT19_Varus', 'TFT19_Nasus', 'TFT19_Malzahar', 'TFT19_Aurora']),
  makeGroup(36, ['TFT19_Kennen', 'TFT19_Zoe', 'TFT19_Lux', 'TFT19_Galio', 'TFT19_Evelynn', 'TFT19_DrMundo']),
  makeGroup(37, ['TFT19_Katarina', 'TFT19_Lillia', 'TFT19_Karthus', 'TFT19_Syndra', 'TFT19_Jinx', 'TFT19_NunuWillump']),
  makeGroup(38, ['TFT19_Kayn', 'TFT19_RenataGlasc', 'TFT19_Renekton', 'TFT19_Braum', 'TFT19_Evelynn', 'TFT19_DrMundo']),
  makeGroup(39, ['TFT19_Zoe', 'TFT19_Camille', 'TFT19_Illaoi', 'TFT19_Bard', 'TFT19_Xayah']),
  makeGroup(40, ['TFT19_Elise', 'TFT19_Karthus', 'TFT19_Qiyana', 'TFT19_KSante', 'TFT19_Ahri']),
] as const;

/**
 * Strictly derived 55 unique Collab-eligible champions across the 40 preset groups.
 */
export const COLLAB_ELIGIBLE_CHAMPIONS: readonly string[] = Array.from(
  new Set(COLLAB_GROUPS.flatMap((g) => g.units))
);

export const COLLAB_ELIGIBLE_CHAMPION_ID_SET = new Set<string>(
  COLLAB_ELIGIBLE_CHAMPIONS.map((id) => id.toLowerCase())
);

export function isCanonicalCollabEligibleId(championId?: string | null): boolean {
  if (!championId || typeof championId !== 'string') return false;
  return COLLAB_ELIGIBLE_CHAMPION_ID_SET.has(championId.trim().toLowerCase());
}

export function getCollabGroupById(id: number): CollabGroupPreset | null {
  if (!Number.isInteger(id) || id < 1 || id > COLLAB_GROUPS.length) return null;
  return COLLAB_GROUPS.find((g) => g.id === id) ?? null;
}
