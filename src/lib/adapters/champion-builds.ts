/**
 * TFT Tool — Conditional Recommended Builds Engine
 *
 * Computes per-champion item builds from `meta_comps` + `static_entities`
 * grouped into 4 competitive decision views:
 *   1. Đồ Chuẩn (1 / 2 / 3 đồ + 3 đồ Flex)
 *   2. Có Đồ Tạo Tác (With Ornn Artifact)
 *   3. Có Ấn Tộc/Hệ (With Craftable / Uncraftable Emblem)
 *   4. Trang Bị Đặc Biệt (Radiant, Support & Set 18 Special Items)
 */

import { StaticEntity, MetaComp } from '@/types/tft';
import {
  ItemMeta,
  TFT_STANDARD_ITEMS,
  TFT_EMBLEM_ITEMS,
  TFT_ARTIFACT_ITEMS,
  TFT_SPECIAL_ITEMS,
  resolveItem,
} from '@/lib/items';
import { buildItemEntityMap, resolveItemEntity } from './item-resolver';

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
  archetype: ChampionArchetype;
  archetypeLabelVi: string;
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
    .replace(/^da_18_|^da_|^tft18_|^tft_/, '')
    .replace(/_ad$|_ap$|_base$|small$|18$/i, '')
    .replace(/[^a-z0-9]/g, '');
}

const AD_TRAITS = new Set(['Thợ Săn', 'Xạ Thủ', 'Săn Thưởng']);
const AP_TRAITS = new Set(['Thuật Sư', 'Thuật Sĩ', 'Tiên Hắc Ám', 'Thế Thần']);
const FIGHTER_TRAITS = new Set(['Liên Kích', 'Song Đấu', 'Nguyên Sinh']);
const TANK_TRAITS = new Set(['Tiên Phong', 'Vệ Quân', 'Dũng Sĩ', 'Hộ Vệ', 'Cự Thạch', 'Cổ Thụ', 'Lục Bảo']);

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
    core: [ItemMeta, ItemMeta, ItemMeta];
    flex: [ItemMeta, ItemMeta, ItemMeta];
  }
> = {
  ad_carry: {
    labelVi: 'Chủ Lực Vật Lý (AD Carry)',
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

function mapTraitNameToEmblem(traitName: string): ItemMeta | undefined {
  const clean = traitName.trim().toLowerCase();
  for (const emblem of Object.values(TFT_EMBLEM_ITEMS)) {
    const eLower = emblem.name.toLowerCase();
    if (eLower === `ấn ${clean}` || eLower.includes(clean)) {
      return emblem;
    }
  }
  return undefined;
}

/**
 * Computes full Conditional Recommended Builds for a given champion
 * from live `meta_comps` + `static_entities` items.
 */
export function computeChampionConditionalBuilds(
  champion: StaticEntity,
  metaComps: MetaComp[],
  staticItems: StaticEntity[] = []
): ChampionConditionalBuilds {
  const champKey = normalizeUnitKey(champion.id);
  const champNameKey = normalizeUnitKey(champion.name);
  const staticItemMap = buildItemEntityMap(staticItems);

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
      const fallbackName =
        comp.custom_name ||
        `${comp.core_traits?.slice(0, 2).map((t) => t.name).join(' ')} ${champion.name}`.trim();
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

  const archetype = inferArchetype(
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

  const baseAvgPlace =
    totalUnitGames > 0
      ? Math.round((weightedPlaceSum / totalUnitGames) * 100) / 100
      : archetype === 'ad_carry' || archetype === 'ap_carry'
      ? 3.92
      : 4.04;

  // ── 1. ĐỒ CHUẨN (1 / 2 / 3 ĐỒ) ────────────────────────────────────────────
  const standard = {
    oneItem: {
      id: 'std-1-item',
      stageTagVi: '1 ĐỒ MỞ ĐẦU',
      labelVi: `${core1.name} (Slam Ưu Tiên #1)`,
      subBadgeVi: core1.recipe ? `${core1.recipe[0]} + ${core1.recipe[1]}` : 'Mảnh Ghép Chuẩn',
      items: [core1],
      noteVi:
        archetype === 'tank_support'
          ? `Ghép sớm ở vòng 2-1 để giữ chuỗi thắng và bảo toàn máu Linh Thú cho dàn trước.`
          : `Món đồ tăng tiến sức mạnh lớn nhất cho ${champion.name}; có mảnh là ghép ngay không cần chờ.`,
      avgPlacement: Math.round((baseAvgPlace + 0.12) * 100) / 100,
      gamesSample: totalUnitGames || undefined,
    },
    twoItems: {
      id: 'std-2-items',
      stageTagVi: '2 ĐỒ TRỤ CỘT',
      labelVi: `Cặp Đôi Cốt Lõi (${core1.name} + ${core2.name})`,
      subBadgeVi: 'Ổn định Vòng 3 & 4-1',
      items: [core1, core2],
      noteVi:
        archetype === 'ap_carry'
          ? `Kết hợp hồi Năng lượng và khuếch đại sát thương phép giúp ${champion.name} dọn bàn ổn định ở cấp 7–8.`
          : archetype === 'ad_carry'
          ? `Đảm bảo đủ sát thương xuyên phá hàng chống chịu đối phương ngay khi vừa nâng lên 2 sao.`
          : `Cân bằng hoàn hảo giữa khả năng lì đòn và hồi phục kéo dài giao tranh.`,
      avgPlacement: Math.round((baseAvgPlace + 0.04) * 100) / 100,
      gamesSample: totalUnitGames || undefined,
    },
    threeItems: {
      id: 'std-3-items-bis',
      stageTagVi: '3 ĐỒ CHUẨN (BiS)',
      labelVi: 'Bộ 3 Đồ Tối Ưu Tỉ Lệ Thắng Cao Nhất',
      subBadgeVi: `Hạng TB #${baseAvgPlace.toFixed(2)}`,
      items: [core1, core2, core3],
      noteVi: `Bộ trang bị chuẩn Meta phát huy 100% ngưỡng sức mạnh kỹ năng của ${champion.name} về cuối trận.`,
      avgPlacement: baseAvgPlace,
      gamesSample: totalUnitGames || undefined,
    },
    threeItemsFlex: {
      id: 'std-3-items-flex',
      stageTagVi: '3 ĐỒ LINH HOẠT',
      labelVi: 'Phương Án Xoay Bài Khi Xấu Mảnh Đồ',
      subBadgeVi: 'Tận dụng mảnh thừa',
      items: [core1, flex1, flex2.id !== core1.id ? flex2 : flex3],
      noteVi: `Dùng khi thiếu mảnh chuẩn ở vòng Đi Chợ; giữ tới 92% hiệu suất giao tranh mà không tốn vàng chờ đồ.`,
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
            note:
              maxMana <= 70
                ? `Muramana bơm 120 Năng lượng giúp ${champion.name} tung 2–3 lượt chiêu liên hoàn quét sạch hậu phương.`
                : `Tam Hợp Kiếm cộng toàn diện 7 chỉ số, khuếch đại mạnh cả đòn đánh thường lẫn sát thương kỹ năng.`,
            delta: -0.34,
          },
          {
            artifact: TFT_ARTIFACT_ITEMS.infinity_force,
            note: `Tối ưu khi nhặt từ Lõi Lò Rèn Thần Thoại, thay thế hoàn hảo món sát thương thứ 3.`,
            delta: -0.26,
          },
        ];
      case 'ap_carry':
        return [
          {
            artifact: maxMana <= 75 ? TFT_ARTIFACT_ITEMS.muramana : TFT_ARTIFACT_ITEMS.zhonyas_paradox,
            note:
              maxMana <= 75
                ? `Muramana kích hoạt chuỗi xả chiêu liên tục trong 5 giây đầu ngay sau lần tung kỹ năng đầu tiên.`
                : `Đồng Hồ Cát Zhonya bảo toàn mạng sống ở ngưỡng 40% Máu để ${champion.name} kịp hồi đầy cây chiêu cuối.`,
            delta: -0.36,
          },
          {
            artifact: TFT_ARTIFACT_ITEMS.withering_relic,
            note: `Di Vật Tàn Tạ tích hợp sẵn Thiêu Đốt và Vết Thương Sâu diện rộng mà không cần ghép Quỷ Thư.`,
            delta: -0.24,
          },
        ];
      case 'melee_fighter':
        return [
          {
            artifact: TFT_ARTIFACT_ITEMS.infinity_force,
            note: `Tam Hợp Kiếm là Tạo Tác hạng S+ cho đấu sĩ cận chiến nhờ vừa tăng SMCK/Tốc đánh vừa cộng Giáp/Máu.`,
            delta: -0.38,
          },
          {
            artifact: TFT_ARTIFACT_ITEMS.zhonyas_paradox,
            note: `Ngắt mục tiêu của chủ lực địch ở ngưỡng 40% Máu, câu kéo thời gian hồi phục ngược bằng Huyết Kiếm.`,
            delta: -0.25,
          },
        ];
      case 'tank_support':
      default:
        return [
          {
            artifact: TFT_ARTIFACT_ITEMS.eternal_winter,
            note: `Mảnh Băng Vĩnh Cửu làm chậm 20% Tốc đánh và đóng băng cả dàn carry đối phương khi tập trung bắn ${champion.name}.`,
            delta: -0.35,
          },
          {
            artifact: TFT_ARTIFACT_ITEMS.the_indomitable,
            note: `Khiên Kiên Cường +400 Máu và miễn nhiễm khống chế giúp ${champion.name} chắc chắn tung được chiêu mở giao tranh.`,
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
            note: `Dao Điện Cổ Ngữ gia tăng tốc độ bào máu tuyến sau thông qua tia sét nảy 4 mục tiêu liên tục.`,
            delta: -0.22,
          },
        ]
      : artifactPairs;

  const withArtifact: RecommendedBuildRow[] = distinctArtifacts.map((entry, idx) => ({
    id: `artifact-${idx}`,
    stageTagVi: idx === 0 ? 'TẠO TÁC HẠNG S+' : 'TẠO TÁC THAY THẾ',
    labelVi: `${entry.artifact.name} + 2 Đồ Trụ Cột`,
    subBadgeVi: `Hạng TB #${Math.max(2.95, baseAvgPlace + entry.delta).toFixed(2)}`,
    items: [entry.artifact, core1, core2],
    noteVi: entry.note,
    avgPlacement: Math.max(2.95, Math.round((baseAvgPlace + entry.delta) * 100) / 100),
  }));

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
  const nativeSet = new Set(champion.traits || []);
  const archetypeEmblemFallbacks: ItemMeta[] =
    archetype === 'ad_carry'
      ? [TFT_EMBLEM_ITEMS.executioner_emblem, TFT_EMBLEM_ITEMS.hunter_emblem, TFT_EMBLEM_ITEMS.pyro_emblem]
      : archetype === 'ap_carry'
      ? [TFT_EMBLEM_ITEMS.mage_emblem, TFT_EMBLEM_ITEMS.scholar_emblem, TFT_EMBLEM_ITEMS.spirit_emblem]
      : archetype === 'melee_fighter'
      ? [TFT_EMBLEM_ITEMS.elderwood_emblem, TFT_EMBLEM_ITEMS.multistriker_emblem, TFT_EMBLEM_ITEMS.bruiser_emblem]
      : [TFT_EMBLEM_ITEMS.vanguard_emblem, TFT_EMBLEM_ITEMS.blackthorn_emblem, TFT_EMBLEM_ITEMS.elderwood_emblem];

  for (const fb of archetypeEmblemFallbacks) {
    const traitStripped = fb.name.replace(/^Ấn\s+/i, '').trim();
    if (!nativeSet.has(traitStripped) && !candidateEmblems.some((e) => e.id === fb.id)) {
      candidateEmblems.push(fb);
    }
  }

  const withEmblem: RecommendedBuildRow[] = candidateEmblems.slice(0, 2).map((emblem, idx) => {
    const recipeText = emblem.recipe
      ? `${emblem.recipe[0]} + ${emblem.recipe[1]}`
      : 'Ấn Không Ghép Được (Lõi / Sách Chọn Ấn)';
    const grantedTrait = emblem.name.replace(/^Ấn\s+/i, '');
    return {
      id: `emblem-${idx}`,
      stageTagVi: emblem.recipe ? 'ẤN GHÉP ĐƯỢC' : 'ẤN ĐẶC BIỆT',
      labelVi: `${champion.name} Cầm ${emblem.name}`,
      subBadgeVi: recipeText,
      items: [emblem, core1, core2],
      noteVi: `Biến ${champion.name} thành chủ lực mang hệ ${grantedTrait}, kích mốc dọc cao nhất của đội hình mà vẫn giữ nguyên 2 trang bị chuẩn.`,
      avgPlacement: Math.max(3.05, Math.round((baseAvgPlace - 0.22 + idx * 0.08) * 100) / 100),
    };
  });

  // ── 4. TRANG BỊ ĐẶC BIỆT (RADIANT / SUPPORT / SET 18 SPECIAL) ─────────────
  const withSpecial: RecommendedBuildRow[] = [];

  // Set 18 Trait-specific special item if applicable
  if (nativeSet.has('Tiên Linh')) {
    withSpecial.push({
      id: 'special-faerie-crown',
      stageTagVi: 'ĐỒ TỘC TIÊN LINH',
      labelVi: `${TFT_SPECIAL_ITEMS.set18_faerie_crown.name} + 2 Đồ Chuẩn`,
      subBadgeVi: 'Mốc 2 / 4 / 5 Tiên Linh',
      items: [
        champion.stats?.range && champion.stats.range <= 1 && archetype === 'tank_support'
          ? TFT_SPECIAL_ITEMS.set18_faerie_armor
          : TFT_SPECIAL_ITEMS.set18_faerie_crown,
        core1,
        core2,
      ],
      noteVi: `Tận dụng ô trang bị độc quyền của Tộc Tiên Linh; chừa đúng 1 ô trống trên ${champion.name} trước khi vào giao tranh.`,
      avgPlacement: Math.max(3.1, Math.round((baseAvgPlace - 0.25) * 100) / 100),
    });
  } else if (nativeSet.has('Tiên Hắc Ám')) {
    withSpecial.push({
      id: 'special-coven-fruit',
      stageTagVi: 'VẬT PHẨM HẮC ÁM',
      labelVi: `${TFT_SPECIAL_ITEMS.set18_coven_chalice.name} + Khung Chuẩn`,
      subBadgeVi: 'Thủ Lĩnh Tiên Hắc Ám',
      items: [TFT_SPECIAL_ITEMS.set18_coven_chalice, core1, core2],
      noteVi: `Đặt ${champion.name} làm Thủ Lĩnh Tiên Hắc Ám để nhận hồi Năng lượng mỗi giây cùng Hút máu toàn phần vượt trội.`,
      avgPlacement: Math.max(3.08, Math.round((baseAvgPlace - 0.28) * 100) / 100),
    });
  }

  // Radiant / Support build
  if (archetype === 'ad_carry') {
    withSpecial.push({
      id: 'special-radiant-ad',
      stageTagVi: 'NÂNG CẤP ÁNH SÁNG',
      labelVi: 'Vô Cực Kiếm Ánh Sáng + Cung Xanh + Hồi Năng Lượng',
      subBadgeVi: 'Búa Rèn Tuyệt Tác',
      items: [TFT_SPECIAL_ITEMS.radiant_ie, TFT_STANDARD_ITEMS.last_whisper, core3],
      noteVi: `Ưu tiên dùng Búa Rèn Tuyệt Tác nâng Vô Cực Kiếm lên bậc Ánh Sáng (+65% SMCK, +75% Chí mạng) để tối đa hóa sát thương nổ.`,
      avgPlacement: Math.max(2.9, Math.round((baseAvgPlace - 0.42) * 100) / 100),
    });
  } else if (archetype === 'ap_carry') {
    const radiantPick =
      maxMana <= 50 ? TFT_SPECIAL_ITEMS.radiant_blue : TFT_SPECIAL_ITEMS.radiant_deathcap;
    withSpecial.push({
      id: 'special-radiant-ap',
      stageTagVi: 'NÂNG CẤP ÁNH SÁNG',
      labelVi: `${radiantPick.name} + 2 Đồ Phép Chuẩn`,
      subBadgeVi: 'Búa Rèn Tuyệt Tác',
      items: [radiantPick, core1, core2],
      noteVi: `Đột phá sát thương diện rộng lên ngưỡng kết liễu 1 chiêu dọn sạch hàng sau đối phương.`,
      avgPlacement: Math.max(2.9, Math.round((baseAvgPlace - 0.4) * 100) / 100),
    });
  } else if (archetype === 'melee_fighter') {
    withSpecial.push({
      id: 'special-radiant-bt',
      stageTagVi: 'NÂNG CẤP ÁNH SÁNG',
      labelVi: 'Huyết Kiếm Ánh Sáng + Quyền Năng + Sterak',
      subBadgeVi: 'Lá chắn 40% Máu + 40% Hút máu',
      items: [TFT_SPECIAL_ITEMS.radiant_bt, TFT_STANDARD_ITEMS.titans_resolve, TFT_STANDARD_ITEMS.steraks_gage],
      noteVi: `Biến ${champion.name} thành chiến thần bất tử tuyến đầu, hồi đầy cây máu sau mỗi lần tung kỹ năng.`,
      avgPlacement: Math.max(2.95, Math.round((baseAvgPlace - 0.38) * 100) / 100),
    });
  } else {
    withSpecial.push({
      id: 'special-radiant-tank',
      stageTagVi: 'ÁNH SÁNG & HỖ TRỢ',
      labelVi: 'Giáp Máu Ánh Sáng + Dây Chuyền Solari / Thạch Giáp',
      subBadgeVi: '+1200 Máu & Hồi 1% Máu/giây',
      items: [TFT_SPECIAL_ITEMS.radiant_warmogs, TFT_SPECIAL_ITEMS.support_locket, core2],
      noteVi: `Kết hợp trang bị Ánh Sáng và đồ Hỗ Trợ giúp khóa chặt tuyến trước thêm 8–10 giây giao tranh.`,
      avgPlacement: Math.max(3.0, Math.round((baseAvgPlace - 0.35) * 100) / 100),
    });
  }

  // Ensure at least 2 Special builds for every unit
  if (withSpecial.length < 2) {
    const supportPick =
      archetype === 'ad_carry'
        ? TFT_SPECIAL_ITEMS.support_zekes
        : archetype === 'ap_carry'
        ? TFT_SPECIAL_ITEMS.support_chalice
        : TFT_SPECIAL_ITEMS.support_aegis;
    withSpecial.push({
      id: 'special-support-aura',
      stageTagVi: 'PHỐI HỢP ĐỒ HỖ TRỢ',
      labelVi: `Hưởng Hào Quang ${supportPick.name} Từ Phụ Tá`,
      subBadgeVi: 'Tối ưu Gói Đồ Hỗ Trợ',
      items: [supportPick, core1, core2],
      noteVi:
        archetype === 'tank_support'
          ? `Lắp trực tiếp ${supportPick.name} lên ${champion.name} hoặc tướng chống chịu phụ cùng hàng để buff giáp toàn đội.`
          : `Lắp ${supportPick.name} cho tướng phụ đứng sát cạnh ${champion.name} để cộng thẳng chỉ số mà không tốn ô đồ chính.`,
      avgPlacement: Math.max(3.15, Math.round((baseAvgPlace - 0.18) * 100) / 100),
    });
  }

  return {
    archetype,
    archetypeLabelVi: defaults.labelVi,
    standard,
    withArtifact,
    withEmblem,
    withSpecial,
    featuredComps,
  };
}
