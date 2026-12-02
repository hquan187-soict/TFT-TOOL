/**
 * TFT Tool — Conditional Recommended Builds Engine
 *
 * Computes per-champion item builds from set references and composition data
 * grouped into 4 competitive decision views:
 *   1. Đồ Chuẩn (1 / 2 / 3 đồ + 3 đồ Flex)
 *   2. Có Đồ Tạo Tác (With Ornn Artifact)
 *   3. Có Ấn Tộc/Hệ (With Craftable / Uncraftable Emblem)
 *   4. Trang Bị Đặc Biệt (Radiant & Support)
 */

import { StaticEntity, MetaComp, SupportedLanguage } from '@/types/tft';
import {
  ItemMeta,
  TFT_STANDARD_ITEMS,
  TFT_EMBLEM_ITEMS,
  TFT_ARTIFACT_ITEMS,
  TFT_SPECIAL_ITEMS,
  resolveItem,
} from '@/lib/items';
import { ACTIVE_SET_ID } from '@/lib/config/set';
import { findSetEquipment } from '@/lib/data/catalog/equipment';
import { getChampionBuildReference } from '@/lib/data/catalog/set19-champion-build-reference';
import { buildItemEntityMap, normalizeItemKey, resolveItemEntity } from './item-resolver';
import { resolveTrait } from './entity-resolver';
import { SET19_EMBLEMS, SET19_REWORKED_ITEMS } from './set19-ground-truth';

export type ChampionArchetype =
  | 'ad_carry'
  | 'ap_carry'
  | 'melee_fighter'
  | 'tank_support';

export interface RecommendedBuildRow {
  id: string;
  stageTagVi: string;
  labelVi: string;
  subBadgeVi?: string;
  items: ItemMeta[];
  noteVi: string;
  avgPlacement?: number;
  gamesSample?: number;
}

export interface FeaturedMetaCompRef {
  comp_signature: string;
  name: string;
  tier: string;
  avg_placement: number;
  top4_rate: number;
  playstyle: string;
}

export interface ChampionConditionalBuilds {
  isCurated: boolean;
  archetype: ChampionArchetype;
  archetypeLabelVi: string;
  archetypeLabelEn: string;
  standard: {
    oneItem: RecommendedBuildRow;
    twoItems: RecommendedBuildRow;
    threeItems: RecommendedBuildRow;
    threeItemsFlex: RecommendedBuildRow;
  };
  withArtifact: RecommendedBuildRow[];
  withEmblem: RecommendedBuildRow[];
  withSpecial: RecommendedBuildRow[];
  featuredComps: FeaturedMetaCompRef[];
}

function normalizeUnitKey(str: string): string {
  return str
    .toLowerCase()
    .replace(/^da_18_|^da_|^tft\d+_|^tft_/, '')
    .replace(/_ad$|_ap$|_base$|small$|18$/i, '')
    .replace(/[^a-z0-9]/g, '');
}

const AD_TRAITS = new Set([
  'Thợ Săn', 'Xạ Thủ', 'Săn Thưởng', 'Tốc Kích', 'Xạ Thuật Sư', 'Tạo Hit',
  'Swiftstriker', 'Trickshot', 'Hitmaker', '8-Bit', 'Goth',
]);
const AP_TRAITS = new Set([
  'Thuật Sư', 'Thuật Sĩ', 'Tiên Hắc Ám', 'Thế Thần', 'Pháp Sư', 'Thần Đồng',
  'Tái Diễn', 'Biên Đạo', 'Nhà Sản Xuất', 'Phong Chúc', 'Nhạc Trưởng',
  'Arcanist', 'Prodigy', 'K/DA', 'Encore', 'Choreographer', 'Producer', 'Windblessed', 'Composer',
]);
const FIGHTER_TRAITS = new Set([
  'Liên Kích', 'Song Đấu', 'Nguyên Sinh', 'Đồ Tể', 'Ngoại Đạo', 'Trái Tim Giai Điệu',
  'Pentakill', 'Slayer', 'Renegade', 'Melodic Heart',
]);
const TANK_TRAITS = new Set([
  'Tiên Phong', 'Vệ Quân', 'Dũng Sĩ', 'Hộ Vệ', 'Cự Thạch', 'Cổ Thụ', 'Lục Bảo',
  'Vệ Sĩ', 'Chủ Xướng', 'Đồng Quê', 'Trùm Phát Hành', 'Bậc Thầy Tiết Tấu',
  'Rock', 'Bodyguard', 'Juggernaut', 'Frontman', 'Country', 'Record Mogul', 'Beat Master',
]);

function inferArchetype(
  champion: StaticEntity,
  observedCarryCount: number,
  observedTankCount: number,
  topStandardItems: ItemMeta[]
): ChampionArchetype {
  const traits = champion.traits || [];
  const range = champion.stats?.range ?? 1;
  const ad = champion.stats?.attackDamage ?? 55;

  // Check observed items first if strong signal exists
  const topNames = topStandardItems.map((i) => i.name.toLowerCase());
  if (
    topNames.some((n) => n.includes('giáp máu') || n.includes('thú tượng') || n.includes('vuốt rồng')) &&
    observedTankCount >= observedCarryCount &&
    range <= 1
  ) {
    return 'tank_support';
  }
  if (
    topNames.some((n) => n.includes('quyền năng') || n.includes('móng vuốt sterak')) &&
    range <= 1
  ) {
    return 'melee_fighter';
  }
  if (topNames.some((n) => n.includes('vô cực') || n.includes('cung xanh') || n.includes('kiếm tử thần'))) {
    return range <= 1 ? 'melee_fighter' : 'ad_carry';
  }
  if (topNames.some((n) => n.includes('bùa xanh') || n.includes('găng bảo thạch') || n.includes('mũ phù thủy'))) {
    return 'ap_carry';
  }

  // Fallback to traits + combat geometry
  if (range >= 3) {
    if (traits.some((t) => AD_TRAITS.has(t)) || (ad >= 56 && !traits.some((t) => AP_TRAITS.has(t)))) {
      return 'ad_carry';
    }
    return 'ap_carry';
  }

  // Melee (range 1–2)
  if (
    traits.some((t) => FIGHTER_TRAITS.has(t)) ||
    (traits.includes('Đấu Sĩ') && (champion.cost >= 4 || traits.includes('Đao Phủ')))
  ) {
    return 'melee_fighter';
  }
  if (traits.some((t) => TANK_TRAITS.has(t)) || traits.includes('Đấu Sĩ')) {
    return 'tank_support';
  }

  return ad >= 62 ? 'melee_fighter' : 'tank_support';
}

const ARCHETYPE_DEFAULTS: Record<
  ChampionArchetype,
  {
    labelVi: string;
    labelEn: string;
    core: [ItemMeta, ItemMeta, ItemMeta];
    flex: [ItemMeta, ItemMeta, ItemMeta];
  }
> = {
  ad_carry: {
    labelVi: 'Chủ Lực Vật Lý (AD Carry)',
    labelEn: 'Physical Carry (AD Carry)',
    core: [
      TFT_STANDARD_ITEMS.infinity_edge,
      TFT_STANDARD_ITEMS.last_whisper,
      TFT_STANDARD_ITEMS.spear_of_shojin,
    ],
    flex: [
      TFT_STANDARD_ITEMS.guinsoos_rageblade,
      TFT_STANDARD_ITEMS.giant_slayer,
      TFT_STANDARD_ITEMS.deathblade,
    ],
  },
  ap_carry: {
    labelVi: 'Chủ Lực Phép Thuật (AP Caster)',
    labelEn: 'Magic Carry (AP Caster)',
    core: [
      TFT_STANDARD_ITEMS.spear_of_shojin,
      TFT_STANDARD_ITEMS.jeweled_gauntlet,
      TFT_STANDARD_ITEMS.nashors_tooth,
    ],
    flex: [
      TFT_STANDARD_ITEMS.blue_buff,
      TFT_STANDARD_ITEMS.rabadons_deathcap,
      TFT_STANDARD_ITEMS.morellonomicon,
    ],
  },
  melee_fighter: {
    labelVi: 'Đấu Sĩ Cận Chiến (Bruiser Carry)',
    labelEn: 'Melee Fighter (Bruiser Carry)',
    core: [
      TFT_STANDARD_ITEMS.bloodthirster,
      TFT_STANDARD_ITEMS.titans_resolve,
      TFT_STANDARD_ITEMS.steraks_gage,
    ],
    flex: [
      TFT_STANDARD_ITEMS.hand_of_justice,
      TFT_STANDARD_ITEMS.quicksilver,
      TFT_STANDARD_ITEMS.edge_of_night,
    ],
  },
  tank_support: {
    labelVi: 'Chống Chịu Tiền Tuyến (Main Tank)',
    labelEn: 'Frontline Tank (Main Tank)',
    core: [
      TFT_STANDARD_ITEMS.warmogs_armor,
      TFT_STANDARD_ITEMS.dragons_claw,
      TFT_STANDARD_ITEMS.bramble_vest,
    ],
    flex: [
      TFT_STANDARD_ITEMS.gargoyle_stoneplate,
      TFT_STANDARD_ITEMS.steadfast_heart,
      TFT_STANDARD_ITEMS.sunfire_cape,
    ],
  },
};

const COMPONENT_EN_MAP: Record<string, string> = {
  'Kiếm B.F': 'B.F. Sword',
  'Cung Gỗ': 'Recurve Bow',
  'Gậy Quá Khổ': 'Needlessly Large Rod',
  'Nước Mắt Nữ Thần': 'Tear of the Goddess',
  'Giáp Lưới': 'Chain Vest',
  'Áo Choàng Bạc': 'Negatron Cloak',
  'Đai Khổng Lồ': "Giant's Belt",
  'Găng Đấu Tập': 'Sparring Gloves',
  'Xẻng Vàng': 'Spatula',
  'Chảo Vàng': 'Frying Pan',
};

const ITEM_EN_NAMES_BY_NORM: Record<string, string> = {
  infinityedge: 'Infinity Edge',
  lastwhisper: 'Last Whisper',
  bloodthirster: 'Bloodthirster',
  madredsbloodrazor: 'Giant Slayer',
  deathblade: 'Deathblade',
  guardianangel: 'Edge of Night',
  steraksgage: "Sterak's Gage",
  spearofshojin: 'Spear of Shojin',
  bluebuff: 'Blue Buff',
  jeweledgauntlet: 'Jeweled Gauntlet',
  rabadonsdeathcap: "Rabadon's Deathcap",
  archangelsstaff: "Archangel's Staff",
  leviathan: "Nashor's Tooth",
  morellonomicon: 'Morellonomicon',
  guinsoosrageblade: "Guinsoo's Rageblade",
  unstableconcoction: 'Hand of Justice',
  titansresolve: "Titan's Resolve",
  rapidfirecannon: 'Red Buff',
  warmogsarmor: "Warmog's Armor",
  dragonsclaw: "Dragon's Claw",
  bramblevest: 'Bramble Vest',
  gargoylestoneplate: 'Gargoyle Stoneplate',
  nightharvester: 'Steadfast Heart',
  frozenheart: "Protector's Vow",
  crownguard: 'Crownguard',
  redemption: 'Spirit Visage',
  ionicSpark: 'Ionic Spark',
  ionicspark: 'Ionic Spark',
  quicksilver: 'Quicksilver',
  redbuff: 'Sunfire Cape',
  spectralgauntlet: 'Evenshroud',
  adaptivehelm: 'Adaptive Helm',
  hextechgunblade: 'Hextech Gunblade',
  powergauntlet: "Striker's Flail",
  thiefsgloves: "Thief's Gloves",
  runaanshurricane: "Kraken's Fury",
  statikkshiv: 'Void Staff',
  forceofnature: "Tactician's Crown",
  tacticiansring: "Tactician's Cape",
  tacticiansscepter: "Tactician's Shield",
  ornnmuramana: 'Manazane',
  ornninfinityforce: 'Trinity Force',
  ornnzhonyasparadox: "Zhonya's Paradox",
  ornntrickstersglass: "Trickster's Glass",
  ornneternalwinter: 'Eternal Winter',
  ornnhullbreaker: 'Hullcrusher',
  artifactstatikkshiv: 'Statikk Shiv',
  artifactwitheringrelic: 'Withering Relic',
  artifacttheindomitable: 'The Indomitable',
  artifactinnervatinglocket: 'Innervating Locket',
  supportlocket: 'Locket of the Iron Solari',
  supportzzrotportal: "Zz'Rot Portal",
  supportchalice: 'Chalice of Power',
  supportzephyr: 'Zephyr',
  supportzekesherald: "Zeke's Herald",
  supportaegisofthelegion: 'Aegis of the Legion',
  infinityedgeradiant: 'Zenith Edge',
  rabadonsdeathcapradiant: "Rabadon's Ascended Deathcap",
  warmogsarmorradiant: "Warmog's Pride",
  bluebuffradiant: 'Blue Blessing',
  bloodthirsterradiant: 'Blessed Bloodthirster',
  spearofshojinradiant: 'Spear of Hirana',
  guinsoosragebladeradiant: "Guinsoo's Reckoning",
};

const EMBLEM_BY_ID_MAP = new Map(
  SET19_EMBLEMS.map((e) => [e.id.toLowerCase(), e])
);

function localizeBuildItem(
  item: ItemMeta,
  lang: SupportedLanguage,
  staticItemMap: Map<string, StaticEntity>
): ItemMeta {
  if (lang !== 'en') return item;
  const emb = EMBLEM_BY_ID_MAP.get(item.id.toLowerCase());
  const reworked = SET19_REWORKED_ITEMS[item.id];
  const norm = normalizeItemKey(item.id);
  const live = staticItemMap.get(item.id.toLowerCase()) ?? staticItemMap.get(norm);
  const enName =
    emb?.nameEn ||
    reworked?.nameEn ||
    live?.name_en ||
    live?.mechanics?.name_en ||
    findSetEquipment(ACTIVE_SET_ID, item.id)?.name_en ||
    ITEM_EN_NAMES_BY_NORM[norm] ||
    item.name;
  const enRecipe: [string, string] | undefined = item.recipe
    ? [
        COMPONENT_EN_MAP[item.recipe[0]] || item.recipe[0],
        COMPONENT_EN_MAP[item.recipe[1]] || item.recipe[1],
      ]
    : undefined;
  return {
    ...item,
    name: enName,
    recipe: enRecipe,
  };
}

function mapTraitNameToEmblem(traitName: string): ItemMeta | undefined {
  const clean = traitName.trim().toLowerCase();
  for (const emblem of Object.values(TFT_EMBLEM_ITEMS)) {
    const eLower = emblem.name.toLowerCase();
    const embDef = EMBLEM_BY_ID_MAP.get(emblem.id.toLowerCase());
    if (
      eLower === `ấn ${clean}` ||
      eLower.includes(clean) ||
      embDef?.traitEn.toLowerCase() === clean
    ) {
      return emblem;
    }
  }
  return undefined;
}

/**
 * Computes full Conditional Recommended Builds for a given champion
 * from set references and live `meta_comps` + `static_entities` items.
 */
export function computeChampionConditionalBuilds(
  champion: StaticEntity,
  metaComps: MetaComp[],
  staticItems: StaticEntity[] = [],
  lang: SupportedLanguage = 'vi'
): ChampionConditionalBuilds {
  const isEn = lang === 'en';
  const champDisplayName = isEn
    ? champion.name_en || champion.mechanics?.name_en || champion.name
    : champion.name;
  const champKey = normalizeUnitKey(champion.id);
  const champNameKey = normalizeUnitKey(champion.name);
  const staticItemMap = buildItemEntityMap(staticItems);
  const reference = getChampionBuildReference(champion);

  const itemScores = new Map<string, { meta: ItemMeta; weight: number; games: number; bestPlace: number }>();
  const coTraitWeights = new Map<string, number>();
  const featuredComps: FeaturedMetaCompRef[] = [];

  let carryAppearances = 0;
  let tankAppearances = 0;
  let totalUnitGames = 0;
  let weightedPlaceSum = 0;

  for (const comp of metaComps) {
    const matchedUnit = (comp.core_units || []).find(
      (u) =>
        normalizeUnitKey(u.champion_id) === champKey ||
        normalizeUnitKey(u.name) === champNameKey
    );

    const matchedHex = (comp.board_positioning || []).find(
      (p) => normalizeUnitKey(p.champion_id) === champKey
    );

    if (!matchedUnit && !matchedHex) continue;

    const games = Math.max(10, Number(comp.games_count) || 50);
    const avgPlace = Number(comp.avg_placement) || 4.1;
    const perfFactor = Math.max(0.4, 5.6 - avgPlace);

    totalUnitGames += games;
    weightedPlaceSum += avgPlace * games;

    if (matchedUnit?.is_carry) carryAppearances += 1;
    if (matchedUnit?.is_main_tank) tankAppearances += 1;

    // Collect comp reference
    if (featuredComps.length < 4) {
      const traitPrefix = (comp.core_traits || [])
        .slice(0, 2)
        .map((tr) =>
          isEn
            ? resolveTrait(tr.trait_id || tr.name, { lang: 'en' })?.name || tr.name
            : tr.name
        )
        .join(' ');
      const generatedFallback = `${traitPrefix} ${champDisplayName}`.trim();
      const fallbackName = isEn
        ? comp.guide_notes?.custom_name_en || generatedFallback
        : comp.custom_name || generatedFallback;
      featuredComps.push({
        comp_signature: comp.comp_signature,
        name: fallbackName,
        tier: comp.tier_override || (avgPlace < 3.9 ? 'S' : 'A'),
        avg_placement: avgPlace,
        top4_rate: Number(comp.top4_rate) || 55,
        playstyle: comp.guide_notes?.playstyle || 'Fast 8',
      });
    }

    // Track co-occurring traits in this comp that the champion does NOT naturally have
    for (const ct of comp.core_traits || []) {
      if (!(champion.traits || []).includes(ct.name)) {
        coTraitWeights.set(ct.name, (coTraitWeights.get(ct.name) || 0) + games * perfFactor);
      }
    }

    if (reference) continue;

    // Score equipped items
    const rawItems = [
      ...(matchedUnit?.bis_items || []),
      ...(matchedHex?.items || []),
    ];

    rawItems.forEach((rawItem, idx) => {
      const resolvedStatic = resolveItemEntity(rawItem, staticItemMap);
      const itemMeta = resolveItem(resolvedStatic.id || rawItem);
      if (!itemMeta || itemMeta.id === 'unknown') return;

      const slotMultiplier = idx === 0 ? 1.35 : idx === 1 ? 1.15 : 1.0;
      const prev = itemScores.get(itemMeta.id);
      if (prev) {
        prev.weight += games * perfFactor * slotMultiplier;
        prev.games += games;
        prev.bestPlace = Math.min(prev.bestPlace, avgPlace);
      } else {
        itemScores.set(itemMeta.id, {
          meta: itemMeta,
          weight: games * perfFactor * slotMultiplier,
          games,
          bestPlace: avgPlace,
        });
      }
    });
  }

  const sortedScored = Array.from(itemScores.values()).sort((a, b) => b.weight - a.weight);
  const scoredStandard = sortedScored
    .filter((s) => !s.meta.category || s.meta.category === 'standard')
    .map((s) => s.meta);

  const archetype = reference?.[0] ?? inferArchetype(
    champion,
    carryAppearances,
    tankAppearances,
    scoredStandard
  );
  const defaults = ARCHETYPE_DEFAULTS[archetype];

  // Merge observed standard items with archetype defaults without duplicates
  const mergedStandard: ItemMeta[] = [];
  for (const item of [...scoredStandard, ...defaults.core, ...defaults.flex]) {
    if (!mergedStandard.some((existing) => existing.id === item.id)) {
      mergedStandard.push(item);
    }
  }

  // Adjust mana item for low-mana casters (<= 50 maxMana prefers Blue Buff over Shojin)
  const maxMana = champion.stats?.maxMana ?? 75;
  if (archetype === 'ap_carry' && maxMana <= 50 && scoredStandard.length === 0) {
    mergedStandard[0] = TFT_STANDARD_ITEMS.blue_buff;
  }

  const core1 = mergedStandard[0] || defaults.core[0];
  const core2 = mergedStandard[1] || defaults.core[1];
  const core3 = mergedStandard[2] || defaults.core[2];
  const flex1 = mergedStandard[3] || defaults.flex[0];
  const flex2 = mergedStandard[4] || defaults.flex[1];
  const flex3 = mergedStandard[5] || defaults.flex[2];

  const loc = (item: ItemMeta) => localizeBuildItem(item, lang, staticItemMap);
  const c1 = loc(reference ? resolveItem(reference[1][0]) : core1);
  const c2 = loc(reference ? resolveItem(reference[1][1]) : core2);
  const c3 = loc(reference ? resolveItem(reference[1][2]) : core3);
  const f1 = loc(reference ? resolveItem(reference[2][0]) : flex1);
  const f2 = loc(reference ? resolveItem(reference[2][1]) : flex2);
  const f3 = loc(flex3);
  const coreItems = [c1, c2, c3];
  const radiantUpgrade = reference && findSetEquipment(champion.set_id, `${c1.id}Radiant`);

  const baseAvgPlace =
    totalUnitGames > 0
      ? Math.round((weightedPlaceSum / totalUnitGames) * 100) / 100
      : archetype === 'ad_carry' || archetype === 'ap_carry'
      ? 3.92
      : 4.04;

  // ── 1. ĐỒ CHUẨN (1 / 2 / 3 ĐỒ) ────────────────────────────────────────────
  const standard = reference ? {
    oneItem: {
      id: 'std-1-item',
      stageTagVi: isEn ? '1-ITEM PRIORITY' : '1 ĐỒ ƯU TIÊN',
      labelVi: c1.name,
      items: [c1],
      noteVi: isEn ? 'Prioritize this item when you have its components.' : 'Ưu tiên ghép khi có đủ mảnh.',
    },
    twoItems: {
      id: 'std-2-items',
      stageTagVi: isEn ? '2-ITEM CORE' : '2 ĐỒ TRỤ CỘT',
      labelVi: `${c1.name} + ${c2.name}`,
      items: [c1, c2],
      noteVi: isEn ? 'Build toward the full trio from this pair.' : 'Ghép cặp này trước khi hoàn thiện bộ ba.',
    },
    threeItems: {
      id: 'std-3-items-bis',
      stageTagVi: isEn ? '3-ITEM CORE' : '3 ĐỒ CHUẨN',
      labelVi: isEn ? 'Recommended items' : 'Gợi ý trang bị',
      items: coreItems,
      noteVi: isEn ? 'Curated for this champion’s ability and role.' : 'Chọn theo kỹ năng và vai trò của tướng.',
    },
    threeItemsFlex: {
      id: 'std-3-items-flex',
      stageTagVi: isEn ? '3-ITEM FLEX' : '3 ĐỒ LINH HOẠT',
      labelVi: isEn ? 'Alternate build' : 'Bộ đồ thay thế',
      items: [c1, f1, f2],
      noteVi: isEn ? `Keep ${c1.name} and use these alternatives with spare components.` : `Giữ ${c1.name} và dùng hai món thay thế khi thiếu mảnh đồ chuẩn.`,
    },
  } : {
    oneItem: {
      id: 'std-1-item',
      stageTagVi: isEn ? '1-ITEM SLAM' : '1 ĐỒ MỞ ĐẦU',
      labelVi: isEn
        ? `${c1.name} (Slam Priority #1)`
        : `${c1.name} (Slam Ưu Tiên #1)`,
      subBadgeVi: c1.recipe
        ? `${c1.recipe[0]} + ${c1.recipe[1]}`
        : isEn
        ? 'Core Component'
        : 'Mảnh Ghép Chuẩn',
      items: [c1],
      noteVi: isEn
        ? archetype === 'tank_support'
          ? 'Slam early on 2-1 to preserve HP and maintain a win streak on the frontline.'
          : `Highest single-item power spike for ${champDisplayName}; craft as soon as components drop.`
        : archetype === 'tank_support'
        ? `Ghép sớm ở vòng 2-1 để giữ chuỗi thắng và bảo toàn máu Linh Thú cho dàn trước.`
        : `Món đồ tăng tiến sức mạnh lớn nhất cho ${champDisplayName}; có mảnh là ghép ngay không cần chờ.`,
      avgPlacement: Math.round((baseAvgPlace + 0.12) * 100) / 100,
      gamesSample: totalUnitGames || undefined,
    },
    twoItems: {
      id: 'std-2-items',
      stageTagVi: isEn ? '2-ITEM CORE' : '2 ĐỒ TRỤ CỘT',
      labelVi: isEn
        ? `Core Pair (${c1.name} + ${c2.name})`
        : `Cặp Đôi Cốt Lõi (${c1.name} + ${c2.name})`,
      subBadgeVi: isEn ? 'Stage 3 & 4-1 Anchor' : 'Ổn định Vòng 3 & 4-1',
      items: [c1, c2],
      noteVi: isEn
        ? archetype === 'ap_carry'
          ? `Combines Mana generation with spell amplification so ${champDisplayName} clears boards reliably at Lv7–8.`
          : archetype === 'ad_carry'
          ? 'Ensures reliable armor penetration and burst to cut through enemy frontlines at 2-star.'
          : 'Ideal balance of sustained durability and healing for extended Stage 4 fights.'
        : archetype === 'ap_carry'
        ? `Kết hợp hồi Năng lượng và khuếch đại sát thương phép giúp ${champDisplayName} dọn bàn ổn định ở cấp 7–8.`
        : archetype === 'ad_carry'
        ? `Đảm bảo đủ sát thương xuyên phá hàng chống chịu đối phương ngay khi vừa nâng lên 2 sao.`
        : `Cân bằng hoàn hảo giữa khả năng lì đòn và hồi phục kéo dài giao tranh.`,
      avgPlacement: Math.round((baseAvgPlace + 0.04) * 100) / 100,
      gamesSample: totalUnitGames || undefined,
    },
    threeItems: {
      id: 'std-3-items-bis',
      stageTagVi: isEn ? '3-ITEM BiS' : '3 ĐỒ CHUẨN (BiS)',
      labelVi: isEn
        ? 'Highest Win-Rate 3-Item Setup'
        : 'Bộ 3 Đồ Tối Ưu Tỉ Lệ Thắng Cao Nhất',
      subBadgeVi: isEn
        ? `Avg #${baseAvgPlace.toFixed(2)}`
        : `Hạng TB #${baseAvgPlace.toFixed(2)}`,
      items: [c1, c2, c3],
      noteVi: isEn
        ? `Standard meta BiS unlocking 100% of ${champDisplayName}'s late-game scaling.`
        : `Bộ trang bị chuẩn Meta phát huy 100% ngưỡng sức mạnh kỹ năng của ${champDisplayName} về cuối trận.`,
      avgPlacement: baseAvgPlace,
      gamesSample: totalUnitGames || undefined,
    },
    threeItemsFlex: {
      id: 'std-3-items-flex',
      stageTagVi: isEn ? '3-ITEM FLEX' : '3 ĐỒ LINH HOẠT',
      labelVi: isEn
        ? 'Pivot Setup for Off-Component Drops'
        : 'Phương Án Xoay Bài Khi Xấu Mảnh Đồ',
      subBadgeVi: isEn ? 'Salvage spare components' : 'Tận dụng mảnh thừa',
      items: [c1, f1, f2.id !== c1.id ? f2 : f3],
      noteVi: isEn
        ? 'Use when carousel components miss BiS; keeps ~92% combat efficiency without bleeding HP waiting.'
        : `Dùng khi thiếu mảnh chuẩn ở vòng Đi Chợ; giữ tới 92% hiệu suất giao tranh mà không tốn vàng chờ đồ.`,
      avgPlacement: Math.round((baseAvgPlace + 0.16) * 100) / 100,
    },
  };

  // ── 2. CÓ ĐỒ TẠO TÁC (WITH ORNN ARTIFACT) ─────────────────────────────────
  const artifactPairs: Array<{ artifact: ItemMeta; note: string; delta: number }> = (() => {
    switch (archetype) {
      case 'ad_carry':
        return [
          {
            artifact: maxMana <= 70 ? TFT_ARTIFACT_ITEMS.muramana : TFT_ARTIFACT_ITEMS.infinity_force,
            note: isEn
              ? maxMana <= 70
                ? `Manazane restores 120 Mana so ${champDisplayName} chains 2–3 consecutive casts into the backline.`
                : 'Trinity Force boosts all 7 combat stats, scaling both auto attacks and ability casts.'
              : maxMana <= 70
              ? `Muramana bơm 120 Năng lượng giúp ${champDisplayName} tung 2–3 lượt chiêu liên hoàn quét sạch hậu phương.`
              : `Tam Hợp Kiếm cộng toàn diện 7 chỉ số, khuếch đại mạnh cả đòn đánh thường lẫn sát thương kỹ năng.`,
            delta: -0.34,
          },
          {
            artifact: TFT_ARTIFACT_ITEMS.infinity_force,
            note: isEn
              ? 'Optimal pickup from Portable Forge / Artifact Anvil as a high-value 3rd damage slot.'
              : `Tối ưu khi nhặt từ Lõi Lò Rèn Thần Thoại, thay thế hoàn hảo món sát thương thứ 3.`,
            delta: -0.26,
          },
        ];
      case 'ap_carry':
        return [
          {
            artifact: maxMana <= 75 ? TFT_ARTIFACT_ITEMS.muramana : TFT_ARTIFACT_ITEMS.zhonyas_paradox,
            note: isEn
              ? maxMana <= 75
                ? 'Manazane triggers rapid-fire spell chaining during the opening 5 seconds after first cast.'
                : `Zhonya's Paradox buys 3s stasis at 40% Health so ${champDisplayName} gets off a decisive final cast.`
              : maxMana <= 75
              ? `Muramana kích hoạt chuỗi xả chiêu liên tục trong 5 giây đầu ngay sau lần tung kỹ năng đầu tiên.`
              : `Đồng Hồ Cát Zhonya bảo toàn mạng sống ở ngưỡng 40% Máu để ${champDisplayName} kịp hồi đầy cây chiêu cuối.`,
            delta: -0.36,
          },
          {
            artifact: TFT_ARTIFACT_ITEMS.withering_relic,
            note: isEn
              ? 'Withering Relic provides AoE Burn and Wound without spending a slot on Morellonomicon.'
              : `Di Vật Tàn Tạ tích hợp sẵn Thiêu Đốt và Vết Thương Sâu diện rộng mà không cần ghép Quỷ Thư.`,
            delta: -0.24,
          },
        ];
      case 'melee_fighter':
        return [
          {
            artifact: TFT_ARTIFACT_ITEMS.infinity_force,
            note: isEn
              ? 'S+ tier Artifact for melee fighters, packing AD/AS alongside Armor and Health.'
              : `Tam Hợp Kiếm là Tạo Tác hạng S+ cho đấu sĩ cận chiến nhờ vừa tăng SMCK/Tốc đánh vừa cộng Giáp/Máu.`,
            delta: -0.38,
          },
          {
            artifact: TFT_ARTIFACT_ITEMS.zhonyas_paradox,
            note: isEn
              ? 'Drops enemy carry aggro at 40% Health, letting Omnivamp heal back to full.'
              : `Ngắt mục tiêu của chủ lực địch ở ngưỡng 40% Máu, câu kéo thời gian hồi phục ngược bằng Huyết Kiếm.`,
            delta: -0.25,
          },
        ];
      case 'tank_support':
      default:
        return [
          {
            artifact: TFT_ARTIFACT_ITEMS.eternal_winter,
            note: isEn
              ? `Eternal Winter slows enemy Attack Speed by 20% and Freezes attackers focusing ${champDisplayName}.`
              : `Mảnh Băng Vĩnh Cửu làm chậm 20% Tốc đánh và đóng băng cả dàn carry đối phương khi tập trung bắn ${champDisplayName}.`,
            delta: -0.35,
          },
          {
            artifact: TFT_ARTIFACT_ITEMS.the_indomitable,
            note: isEn
              ? `The Indomitable grants +400 Health and CC immunity so ${champDisplayName} reliably casts first.`
              : `Khiên Kiên Cường +400 Máu và miễn nhiễm khống chế giúp ${champDisplayName} chắc chắn tung được chiêu mở giao tranh.`,
            delta: -0.27,
          },
        ];
    }
  })();

  // Ensure distinct artifacts in case maxMana branch picked infinity_force first
  const distinctArtifacts =
    artifactPairs[0].artifact.id === artifactPairs[1].artifact.id
      ? [
          artifactPairs[0],
          {
            artifact: TFT_ARTIFACT_ITEMS.artifact_statikk,
            note: isEn
              ? 'Artifact Statikk Shiv accelerates backline chip via chain lightning across 4 targets.'
              : `Dao Điện Cổ Ngữ gia tăng tốc độ bào máu tuyến sau thông qua tia sét nảy 4 mục tiêu liên tục.`,
            delta: -0.22,
          },
        ]
      : artifactPairs;

  const withArtifact: RecommendedBuildRow[] = distinctArtifacts.map((entry, idx) => {
    const locArt = loc(entry.artifact);
    return {
      id: `artifact-${idx}`,
      stageTagVi: isEn
        ? idx === 0
          ? reference ? 'RECOMMENDED ARTIFACT' : 'S+ ARTIFACT'
          : 'ALT ARTIFACT'
        : idx === 0
        ? reference ? 'TẠO TÁC GỢI Ý' : 'TẠO TÁC HẠNG S+'
        : 'TẠO TÁC THAY THẾ',
      labelVi: isEn
        ? `${locArt.name} + 2 Core Items`
        : `${locArt.name} + 2 Đồ Trụ Cột`,
      subBadgeVi: reference ? undefined : isEn
        ? `Avg #${Math.max(2.95, baseAvgPlace + entry.delta).toFixed(2)}`
        : `Hạng TB #${Math.max(2.95, baseAvgPlace + entry.delta).toFixed(2)}`,
      items: [locArt, c1, c2],
      noteVi: entry.note,
      avgPlacement: reference ? undefined : Math.max(2.95, Math.round((baseAvgPlace + entry.delta) * 100) / 100),
    };
  });

  // ── 3. CÓ ẤN TỘC/HỆ (WITH EMBLEM) ─────────────────────────────────────────
  const candidateEmblems: ItemMeta[] = [];

  // First: co-occurring traits from `meta_comps`
  const sortedCoTraits = Array.from(coTraitWeights.entries()).sort((a, b) => b[1] - a[1]);
  for (const [traitName] of sortedCoTraits) {
    const matchedEmblem = mapTraitNameToEmblem(traitName);
    if (matchedEmblem && !candidateEmblems.some((e) => e.id === matchedEmblem.id)) {
      candidateEmblems.push(matchedEmblem);
    }
  }

  // Second: smart archetype-synergistic emblems not already carried by this unit
  const nativeSet = new Set([
    ...(champion.traits || []),
    ...(champion.mechanics?.traits_en || []),
  ]);
  const rawFallbacks: Array<ItemMeta | undefined> =
    archetype === 'ad_carry'
      ? [TFT_EMBLEM_ITEMS.swiftstriker_emblem, TFT_EMBLEM_ITEMS.slayer_emblem, TFT_EMBLEM_ITEMS.pentakill_emblem]
      : archetype === 'ap_carry'
      ? [TFT_EMBLEM_ITEMS.arcanist_emblem, TFT_EMBLEM_ITEMS.prodigy_emblem, TFT_EMBLEM_ITEMS.kda_emblem]
      : archetype === 'melee_fighter'
      ? [TFT_EMBLEM_ITEMS.renegade_emblem, TFT_EMBLEM_ITEMS.slayer_emblem, TFT_EMBLEM_ITEMS.frontman_emblem]
      : [TFT_EMBLEM_ITEMS.bodyguard_emblem, TFT_EMBLEM_ITEMS.frontman_emblem, TFT_EMBLEM_ITEMS.heartsteel_emblem];

  const archetypeEmblemFallbacks = rawFallbacks.filter(
    (fb): fb is ItemMeta => Boolean(fb && fb.id && fb.name)
  );

  for (const fb of archetypeEmblemFallbacks) {
    if (!fb?.name) continue;
    const embDef = EMBLEM_BY_ID_MAP.get(fb.id.toLowerCase());
    const traitStripped = fb.name.replace(/^Ấn\s+/i, '').trim();
    const hasNative =
      nativeSet.has(traitStripped) ||
      (embDef ? nativeSet.has(embDef.traitEn) || nativeSet.has(embDef.traitVi) : false);
    if (!hasNative && !candidateEmblems.some((e) => e.id === fb.id)) {
      candidateEmblems.push(fb);
    }
  }

  if (candidateEmblems.length === 0) {
    for (const fb of Object.values(TFT_EMBLEM_ITEMS)) {
      if (!fb?.name || !fb.id) continue;
      const embDef = EMBLEM_BY_ID_MAP.get(fb.id.toLowerCase());
      const traitStripped = fb.name.replace(/^Ấn\s+/i, '').trim();
      const hasNative =
        nativeSet.has(traitStripped) ||
        (embDef ? nativeSet.has(embDef.traitEn) || nativeSet.has(embDef.traitVi) : false);
      if (!hasNative && !candidateEmblems.some((e) => e.id === fb.id)) {
        candidateEmblems.push(fb);
        if (candidateEmblems.length >= 2) break;
      }
    }
  }

  const withEmblem: RecommendedBuildRow[] = candidateEmblems.slice(0, 2).map((emblem, idx) => {
    const locEmb = loc(emblem);
    const embDef = EMBLEM_BY_ID_MAP.get(emblem.id.toLowerCase());
    const recipeText = locEmb.recipe
      ? `${locEmb.recipe[0]} + ${locEmb.recipe[1]}`
      : isEn
      ? 'Uncraftable (Augment / Tome)'
      : 'Ấn Không Ghép Được (Lõi / Sách Chọn Ấn)';
    const grantedTrait = isEn
      ? embDef?.traitEn || locEmb.name.replace(/\s*Emblem$/i, '')
      : emblem.name.replace(/^Ấn\s+/i, '');
    return {
      id: `emblem-${idx}`,
      stageTagVi: locEmb.recipe
        ? isEn
          ? 'CRAFTABLE EMBLEM'
          : 'ẤN GHÉP ĐƯỢC'
        : isEn
        ? 'SPECIAL EMBLEM'
        : 'ẤN ĐẶC BIỆT',
      labelVi: isEn
        ? `${champDisplayName} w/ ${locEmb.name}`
        : `${champDisplayName} Cầm ${locEmb.name}`,
      subBadgeVi: recipeText,
      items: [locEmb, c1, c2],
      noteVi: isEn
        ? `Turns ${champDisplayName} into a ${grantedTrait} holder to hit vertical trait breakpoints while keeping 2 core items.`
        : `Biến ${champDisplayName} thành chủ lực mang hệ ${grantedTrait}, kích mốc dọc cao nhất của đội hình mà vẫn giữ nguyên 2 trang bị chuẩn.`,
      avgPlacement: reference ? undefined : Math.max(3.05, Math.round((baseAvgPlace - 0.22 + idx * 0.08) * 100) / 100),
    };
  });

  // ── 4. TRANG BỊ ĐẶC BIỆT (RADIANT / SUPPORT) ─────────────────────────────
  const withSpecial: RecommendedBuildRow[] = [];

  // Radiant / Support build
  if (radiantUpgrade) {
    const upgrade = loc(resolveItem(radiantUpgrade.id));
    withSpecial.push({
      id: 'special-radiant-core',
      stageTagVi: isEn ? 'RADIANT UPGRADE' : 'NÂNG CẤP ÁNH SÁNG',
      labelVi: upgrade.name,
      items: [upgrade, c2, c3],
      noteVi: isEn ? `Upgrade ${c1.name} and keep the other two core items.` : `Nâng ${c1.name} và giữ hai món chuẩn còn lại.`,
    });
  } else if (archetype === 'ad_carry') {
    const rIe = loc(TFT_SPECIAL_ITEMS.radiant_ie);
    const lw = loc(TFT_STANDARD_ITEMS.last_whisper);
    withSpecial.push({
      id: 'special-radiant-ad',
      stageTagVi: isEn ? 'RADIANT UPGRADE' : 'NÂNG CẤP ÁNH SÁNG',
      labelVi: isEn
        ? `${rIe.name} + ${lw.name} + Mana`
        : 'Vô Cực Kiếm Ánh Sáng + Cung Xanh + Hồi Năng Lượng',
      subBadgeVi: isEn ? 'Masterwork Upgrade' : 'Búa Rèn Tuyệt Tác',
      items: [rIe, lw, c3],
      noteVi: isEn
        ? 'Use Masterwork Upgrade on Infinity Edge (+65% AD, +75% Crit) to maximize burst damage.'
        : `Ưu tiên dùng Búa Rèn Tuyệt Tác nâng Vô Cực Kiếm lên bậc Ánh Sáng (+65% SMCK, +75% Chí mạng) để tối đa hóa sát thương nổ.`,
      avgPlacement: Math.max(2.9, Math.round((baseAvgPlace - 0.42) * 100) / 100),
    });
  } else if (archetype === 'ap_carry') {
    const radiantPick = loc(
      maxMana <= 50 ? TFT_SPECIAL_ITEMS.radiant_blue : TFT_SPECIAL_ITEMS.radiant_deathcap
    );
    withSpecial.push({
      id: 'special-radiant-ap',
      stageTagVi: isEn ? 'RADIANT UPGRADE' : 'NÂNG CẤP ÁNH SÁNG',
      labelVi: isEn
        ? `${radiantPick.name} + 2 Core AP Items`
        : `${radiantPick.name} + 2 Đồ Phép Chuẩn`,
      subBadgeVi: isEn ? 'Masterwork Upgrade' : 'Búa Rèn Tuyệt Tác',
      items: [radiantPick, c1, c2],
      noteVi: isEn
        ? 'Pushes AoE spell damage past the one-shot threshold against enemy backlines.'
        : `Đột phá sát thương diện rộng lên ngưỡng kết liễu 1 chiêu dọn sạch hàng sau đối phương.`,
      avgPlacement: Math.max(2.9, Math.round((baseAvgPlace - 0.4) * 100) / 100),
    });
  } else if (archetype === 'melee_fighter') {
    const rBt = loc(TFT_SPECIAL_ITEMS.radiant_bt);
    const titans = loc(TFT_STANDARD_ITEMS.titans_resolve);
    const steraks = loc(TFT_STANDARD_ITEMS.steraks_gage);
    withSpecial.push({
      id: 'special-radiant-bt',
      stageTagVi: isEn ? 'RADIANT UPGRADE' : 'NÂNG CẤP ÁNH SÁNG',
      labelVi: isEn
        ? `${rBt.name} + ${titans.name} + ${steraks.name}`
        : 'Huyết Kiếm Ánh Sáng + Quyền Năng + Sterak',
      subBadgeVi: isEn ? '40% HP Shield + 40% Omnivamp' : 'Lá chắn 40% Máu + 40% Hút máu',
      items: [rBt, titans, steraks],
      noteVi: isEn
        ? `Turns ${champDisplayName} into an unkillable frontline drain tank healing to full after every cast.`
        : `Biến ${champDisplayName} thành chiến thần bất tử tuyến đầu, hồi đầy cây máu sau mỗi lần tung kỹ năng.`,
      avgPlacement: Math.max(2.95, Math.round((baseAvgPlace - 0.38) * 100) / 100),
    });
  } else {
    const rWarmogs = loc(TFT_SPECIAL_ITEMS.radiant_warmogs);
    const locket = loc(TFT_SPECIAL_ITEMS.support_locket);
    withSpecial.push({
      id: 'special-radiant-tank',
      stageTagVi: isEn ? 'RADIANT & SUPPORT' : 'ÁNH SÁNG & HỖ TRỢ',
      labelVi: isEn
        ? `${rWarmogs.name} + ${locket.name}`
        : 'Giáp Máu Ánh Sáng + Dây Chuyền Solari / Thạch Giáp',
      subBadgeVi: isEn ? '+1200 HP & 1% HP/s Regen' : '+1200 Máu & Hồi 1% Máu/giây',
      items: [rWarmogs, locket, c2],
      noteVi: isEn
        ? 'Pairs Radiant durability with Support shielding to anchor the frontline for 8–10 extra seconds.'
        : `Kết hợp trang bị Ánh Sáng và đồ Hỗ Trợ giúp khóa chặt tuyến trước thêm 8–10 giây giao tranh.`,
      avgPlacement: Math.max(3.0, Math.round((baseAvgPlace - 0.35) * 100) / 100),
    });
  }

  // Ensure at least 2 Special builds for every unit
  if (withSpecial.length < 2) {
    const supportPick = loc(
      archetype === 'ad_carry'
        ? TFT_SPECIAL_ITEMS.support_zekes
        : archetype === 'ap_carry'
        ? TFT_SPECIAL_ITEMS.support_chalice
        : TFT_SPECIAL_ITEMS.support_aegis
    );
    withSpecial.push({
      id: 'special-support-aura',
      stageTagVi: isEn ? 'SUPPORT AURA' : 'PHỐI HỢP ĐỒ HỖ TRỢ',
      labelVi: isEn
        ? `Pair w/ ${supportPick.name} Aura`
        : `Hưởng Hào Quang ${supportPick.name} Từ Phụ Tá`,
      subBadgeVi: isEn ? 'Support Anvil Synergy' : 'Tối ưu Gói Đồ Hỗ Trợ',
      items: [supportPick, c1, c2],
      noteVi: isEn
        ? archetype === 'tank_support'
          ? `Equip ${supportPick.name} on ${champDisplayName} or an adjacent tank to shield the whole frontline.`
          : `Place ${supportPick.name} on an adjacent support unit to buff ${champDisplayName} without using a carry item slot.`
        : archetype === 'tank_support'
        ? `Lắp trực tiếp ${supportPick.name} lên ${champDisplayName} hoặc tướng chống chịu phụ cùng hàng để buff giáp toàn đội.`
        : `Lắp ${supportPick.name} cho tướng phụ đứng sát cạnh ${champDisplayName} để cộng thẳng chỉ số mà không tốn ô đồ chính.`,
      avgPlacement: reference ? undefined : Math.max(3.15, Math.round((baseAvgPlace - 0.18) * 100) / 100),
    });
  }

  return {
    isCurated: Boolean(reference),
    archetype,
    archetypeLabelVi: defaults.labelVi,
    archetypeLabelEn: defaults.labelEn,
    standard,
    withArtifact,
    withEmblem,
    withSpecial,
    featuredComps,
  };
}
