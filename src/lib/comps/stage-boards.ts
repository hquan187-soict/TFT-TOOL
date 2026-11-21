/**
 * TFT Tool — Multi-Stage Composition Board Resolver
 *
 * Resolves 3 tactical board phases (`early` Lv4–5, `mid` Lv6–7, `late` Lv8–9)
 * for any MetaComp:
 * - Curated Set 19 early/mid transition boards for baseline comps
 * - Deterministic fallback builder derived strictly from verified active-set units
 * - Live active-trait calculator per stage using EntityResolverIndex
 */

import {
  CompTraitInfo,
  CompUnit,
  HexPosition,
  MetaComp,
  SupportedLanguage,
} from '@/types/tft';
import {
  EntityResolverIndex,
  ResolvedUnit,
  enrichResolvedTraits,
  resolveTrait,
  resolveUnit,
} from '@/lib/adapters/entity-resolver';
import { SET19_TRAITS } from '@/lib/adapters/set19-ground-truth';

export type CompStageId = 'early' | 'mid' | 'late';

export interface CompStageBoard {
  id: CompStageId;
  labelVi: string;
  labelEn: string;
  levelRangeVi: string;
  levelRangeEn: string;
  tipVi: string;
  tipEn: string;
  positions: HexPosition[];
  units: CompUnit[];
  traits: CompTraitInfo[];
  isCurated: boolean;
}

interface CuratedStageUnitDef {
  championId: string;
  row: 0 | 1 | 2 | 3;
  col: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  starLevel?: 1 | 2 | 3 | 4;
  items?: string[];
  isCarry?: boolean;
  isMainTank?: boolean;
}

interface CuratedStageSpec {
  tipVi: string;
  tipEn: string;
  units: CuratedStageUnitDef[];
}

interface CuratedCompStages {
  early?: CuratedStageSpec;
  mid?: CuratedStageSpec;
  lateTipVi?: string;
  lateTipEn?: string;
}

// ─── Curated Stage Boards for Set 19 Baseline Comps ──────────────────────────

const CURATED_STAGE_BOARDS: Record<string, CuratedCompStages> = {
  'tft19-kobuko-ziggs-hyperpop-reroll': {
    early: {
      tipVi: 'Form giữ máu 2-1: Lắp Nước Mắt cho Ziggs ngay để mở khóa Kobuko sớm và kích 2 Chủ Xướng.',
      tipEn: 'Stage 2-1 opener: Slam Tear items on Ziggs immediately to unlock Kobuko and activate 2 Frontman.',
      units: [
        { championId: 'TFT19_Kobuko', row: 0, col: 3, starLevel: 2, isMainTank: true, items: ['TFT_Item_WarmogsArmor'] },
        { championId: 'TFT19_Elise', row: 0, col: 2, starLevel: 2 },
        { championId: 'TFT19_Ziggs', row: 3, col: 3, starLevel: 2, isCarry: true, items: ['TFT_Item_BlueBuff', 'TFT_Item_JeweledGauntlet'] },
        { championId: 'TFT19_Yunara', row: 3, col: 5, starLevel: 2 },
      ],
    },
    mid: {
      tipVi: 'Roll ổn định 3-2 / Cấp 5–6: Dát vàng Ziggs & Kobuko 3★ rồi kẹp thêm Lulu & Tristana kích 3–5 Hyperpop.',
      tipEn: '3-2 / Lv5–6 slow roll: 3★ Ziggs & Kobuko above 50g, then add Lulu & Tristana for 3–5 Hyperpop.',
      units: [
        { championId: 'TFT19_Kobuko', row: 0, col: 3, starLevel: 3, isMainTank: true, items: ['TFT_Item_WarmogsArmor', 'TFT_Item_DragonsClaw'] },
        { championId: 'TFT19_Elise', row: 0, col: 2, starLevel: 2 },
        { championId: 'TFT19_Lulu', row: 2, col: 1, starLevel: 2, items: ['TFT_Item_SpearOfShojin'] },
        { championId: 'TFT19_Ziggs', row: 3, col: 3, starLevel: 3, isCarry: true, items: ['TFT_Item_BlueBuff', 'TFT_Item_JeweledGauntlet', 'TFT_Item_RabadonsDeathcap'] },
        { championId: 'TFT19_Tristana', row: 3, col: 4, starLevel: 2, items: ['TFT_Item_InfinityEdge'] },
        { championId: 'TFT19_Yunara', row: 3, col: 5, starLevel: 2 },
      ],
    },
    lateTipVi: 'Chốt bài cuối Lv8–9: Hoàn thiện Teemo 5g + Shyvana 4g chạm mốc 5 Hyperpop siêu cấp.',
    lateTipEn: 'Late cap Lv8–9: Add Teemo & Shyvana to lock 5 Hyperpop and full frontline resilience.',
  },

  'tft19-malzahar-baron-nashor-7g': {
    early: {
      tipVi: 'Form giữ máu 2-1: Dùng Neeko + Elise + Lux kẹp Thần Đồng cầm đồ phép hộ Malzahar.',
      tipEn: 'Stage 2-1 opener: Hold AP items on Lux with Neeko & Elise frontline until Malzahar arrives.',
      units: [
        { championId: 'TFT19_Elise', row: 0, col: 2, starLevel: 2 },
        { championId: 'TFT19_Lillia', row: 0, col: 3, starLevel: 2, isMainTank: true, items: ['TFT_Item_WarmogsArmor'] },
        { championId: 'TFT19_Neeko', row: 2, col: 2, starLevel: 2 },
        { championId: 'TFT19_Lux', row: 3, col: 3, starLevel: 2, isCarry: true, items: ['TFT_Item_BlueBuff', 'TFT_Item_JeweledGauntlet'] },
      ],
    },
    mid: {
      tipVi: 'Roll ổn định 3-2 / Cấp 7: Chuyển đồ sang Malzahar, bắt đầu mua 5 Nhạc Cụ Huyền Bí để tích 60k sát thương.',
      tipEn: 'Lv6–7 transition: Move Blue Buff/JG to Malzahar and buy all 5 Mystery Instruments in shop.',
      units: [
        { championId: 'TFT19_Braum', row: 0, col: 2, starLevel: 2, isMainTank: true, items: ['TFT_Item_WarmogsArmor', 'TFT_Item_DragonsClaw'] },
        { championId: 'TFT19_Ekko', row: 1, col: 3, starLevel: 2, items: ['TFT_Item_Morellonomicon'] },
        { championId: 'TFT19_Neeko', row: 2, col: 1, starLevel: 2 },
        { championId: 'TFT19_Lux', row: 3, col: 1, starLevel: 2 },
        { championId: 'TFT19_Malzahar', row: 3, col: 3, starLevel: 2, isCarry: true, items: ['TFT_Item_BlueBuff', 'TFT_Item_JeweledGauntlet', 'TFT_Item_RabadonsDeathcap'] },
        { championId: 'TFT19_Alune', row: 3, col: 5, starLevel: 1 },
      ],
    },
    lateTipVi: 'Chốt bài cuối Lv8–9: Mở khóa Baron Nashor (chiếm 2 Ô) làm chủ lực kép cùng Malzahar.',
    lateTipEn: 'Late cap Lv8–9: Deploy 2-slot Baron Nashor frontline beside 3★ Malzahar & Leona.',
  },

  'tft19-neeko-akali-kda-15-star': {
    early: {
      tipVi: 'Form giữ máu 2-1: Gom hết bản sao K/DA 1–2 vàng (Neeko, Lillia, Gragas) để tích tổng cấp sao.',
      tipEn: 'Stage 2-1 opener: Collect every 1–2g K/DA copy (Neeko, Lillia, Gragas) to climb star breakpoints.',
      units: [
        { championId: 'TFT19_Lillia', row: 0, col: 2, starLevel: 2 },
        { championId: 'TFT19_Neeko', row: 0, col: 3, starLevel: 2, isMainTank: true, items: ['TFT_Item_WarmogsArmor'] },
        { championId: 'TFT19_Gragas', row: 0, col: 4, starLevel: 2 },
        { championId: 'TFT19_Varus', row: 3, col: 2, starLevel: 2, isCarry: true, items: ['TFT_Item_GuinsoosRageblade'] },
      ],
    },
    mid: {
      tipVi: 'Roll ổn định 3-2 / Cấp 6: Dát vàng bộ ba K/DA giá rẻ, chuyển đồ tốc đánh cho Kai’Sa và mở khóa Evelynn.',
      tipEn: 'Lv6 roll: 3★ low-cost K/DA units, transfer carry items to Kai’Sa and unlock Evelynn.',
      units: [
        { championId: 'TFT19_Neeko', row: 0, col: 2, starLevel: 3, isMainTank: true, items: ['TFT_Item_WarmogsArmor', 'TFT_Item_GargoyleStoneplate'] },
        { championId: 'TFT19_Gragas', row: 0, col: 3, starLevel: 2, items: ['TFT_Item_RedBuff'] },
        { championId: 'TFT19_Evelynn', row: 1, col: 1, starLevel: 2, items: ['TFT_Item_UnstableConcoction'] },
        { championId: 'TFT19_Lillia', row: 2, col: 2, starLevel: 3 },
        { championId: 'TFT19_KaiSa', row: 3, col: 1, starLevel: 2, isCarry: true, items: ['TFT_Item_GuinsoosRageblade', 'TFT_Item_HextechGunblade'] },
        { championId: 'TFT19_Ahri', row: 3, col: 3, starLevel: 1, items: ['TFT_Item_BlueBuff'] },
      ],
    },
    lateTipVi: 'Chốt bài cuối Lv8–9: Đạt 12★ mở khóa Akali K/DA và hướng tới 15★ kích FIRESTARTER.',
    lateTipEn: 'Late cap Lv8–9: Hit 12★ for Akali K/DA and push 15★ FIRESTARTER team buff.',
  },

  'tft19-jinx-gwen-ionic-spark': {
    early: {
      tipVi: 'Form giữ máu 2-1: Kẹp 3 Ionic Spark sớm (Elise, Yunara, Annie) để Fan cổ vũ tích điểm mở Gwen.',
      tipEn: 'Stage 2-1 opener: Field 3 Ionic Spark (Elise, Yunara, Annie) early to stack Fan cheers for Gwen.',
      units: [
        { championId: 'TFT19_Elise', row: 0, col: 3, starLevel: 2, isMainTank: true, items: ['TFT_Item_WarmogsArmor'] },
        { championId: 'TFT19_Kennen', row: 0, col: 4, starLevel: 2 },
        { championId: 'TFT19_Annie', row: 3, col: 2, starLevel: 2, items: ['TFT_Item_SpearOfShojin'] },
        { championId: 'TFT19_Yunara', row: 3, col: 4, starLevel: 2, isCarry: true, items: ['TFT_Item_InfinityEdge', 'TFT_Item_LastWhisper'] },
      ],
    },
    mid: {
      tipVi: 'Roll ổn định 3-2 / Cấp 6–7: Triển khai Annie 2★ mở Tibbers và lắp đủ 3 đồ cho tướng Ionic Spark.',
      tipEn: 'Lv6–7 midgame: 2★ Annie holding an item to summon Tibbers and prep 3-item Jinx unlock at Lv7.',
      units: [
        { championId: 'TFT19_Tibbers', row: 0, col: 3, starLevel: 2, isMainTank: true, items: ['TFT_Item_Crownguard'] },
        { championId: 'TFT19_Elise', row: 0, col: 2, starLevel: 2 },
        { championId: 'TFT19_Briar', row: 1, col: 4, starLevel: 2 },
        { championId: 'TFT19_Annie', row: 3, col: 2, starLevel: 2, items: ['TFT_Item_SpearOfShojin'] },
        { championId: 'TFT19_Yunara', row: 3, col: 4, starLevel: 2, isCarry: true, items: ['TFT_Item_InfinityEdge', 'TFT_Item_LastWhisper'] },
        { championId: 'TFT19_Aurora', row: 2, col: 3, starLevel: 1 },
      ],
    },
    lateTipVi: 'Chốt bài cuối Lv8–9: Chuyển đồ STVL sang Jinx và đưa Gwen 5g vào cắt góc hậu phương địch.',
    lateTipEn: 'Late cap Lv8–9: Transfer AD BiS to Jinx and position Gwen opposite enemy backline carries.',
  },

  'tft19-gu-feng-level-11-sona-7g': {
    early: {
      tipVi: 'Form giữ máu 2-1: Dùng Sett + Kayn + Ezreal + Yunara giữ chuỗi thắng với Cuồng Đao sớm.',
      tipEn: 'Stage 2-1 opener: Win-streak with Sett, Kayn, Ezreal & Yunara holding early Guinsoo.',
      units: [
        { championId: 'TFT19_Sett', row: 0, col: 3, starLevel: 2, isMainTank: true, items: ['TFT_Item_WarmogsArmor'] },
        { championId: 'TFT19_Kayn', row: 0, col: 4, starLevel: 2 },
        { championId: 'TFT19_Ezreal', row: 3, col: 2, starLevel: 2 },
        { championId: 'TFT19_Yunara', row: 3, col: 4, starLevel: 2, isCarry: true, items: ['TFT_Item_GuinsoosRageblade', 'TFT_Item_InfinityEdge'] },
      ],
    },
    mid: {
      tipVi: 'Roll ổn định 3-2 / Cấp 7: Giữ máu lên cấp 8 tìm Xayah làm chìa khóa mở chuỗi Ngộ Không & Janna.',
      tipEn: 'Lv7 tempo: Preserve HP and push Lv8 quickly to field Xayah and start unlocking Gu Feng units.',
      units: [
        { championId: 'TFT19_Sett', row: 0, col: 2, starLevel: 2, isMainTank: true, items: ['TFT_Item_WarmogsArmor'] },
        { championId: 'TFT19_NgoKhong', row: 0, col: 3, starLevel: 1, items: ['TFT_Item_GargoyleStoneplate'] },
        { championId: 'TFT19_Yasuo', row: 1, col: 4, starLevel: 2 },
        { championId: 'TFT19_Yone', row: 1, col: 5, starLevel: 1 },
        { championId: 'TFT19_Ezreal', row: 3, col: 1, starLevel: 2 },
        { championId: 'TFT19_Xayah', row: 3, col: 3, starLevel: 2, isCarry: true, items: ['TFT_Item_GuinsoosRageblade', 'TFT_Item_InfinityEdge', 'TFT_Item_LastWhisper'] },
      ],
    },
    lateTipVi: 'Chốt bài cuối Lv9–11: Kích 4 Cổ Phong nhận Cuộn Chú Lv11, tung cả Sona 7g và Rakan 7g.',
    lateTipEn: 'Late cap Lv9–11: Unlock Level 11 via 4 Gu Feng to field both 7-cost Sona and Rakan.',
  },

  'tft19-pentakill-mordekaiser-kayle': {
    early: {
      tipVi: 'Form giữ máu 2-1: Kẹp 3 Pentakill sớm (Olaf, Gnar, Karthus) và giữ đồ Tốc Đánh cho Kayle.',
      tipEn: 'Stage 2-1 opener: Activate 3 Pentakill early with Olaf, Gnar & Karthus while holding AS items.',
      units: [
        { championId: 'TFT19_Olaf', row: 0, col: 2, starLevel: 2, isMainTank: true, items: ['TFT_Item_Bloodthirster'] },
        { championId: 'TFT19_Camille', row: 0, col: 4, starLevel: 2 },
        { championId: 'TFT19_Gnar', row: 2, col: 2, starLevel: 2 },
        { championId: 'TFT19_Karthus', row: 3, col: 3, starLevel: 2, isCarry: true, items: ['TFT_Item_GuinsoosRageblade'] },
      ],
    },
    mid: {
      tipVi: 'Roll ổn định 3-2 / Cấp 6–7: Bổ sung Viego 3g cầm đồ đấu sĩ và tích đủ 10★ Pentakill mở Mordekaiser.',
      tipEn: 'Lv6–7 transition: Add Viego with fighter items and stack 10 unique Pentakill stars for Mordekaiser.',
      units: [
        { championId: 'TFT19_Olaf', row: 0, col: 2, starLevel: 2 },
        { championId: 'TFT19_Yorick', row: 0, col: 4, starLevel: 2, isMainTank: true, items: ['TFT_Item_RedBuff'] },
        { championId: 'TFT19_Viego', row: 1, col: 3, starLevel: 2, items: ['TFT_Item_Bloodthirster', 'TFT_Item_TitansResolve'] },
        { championId: 'TFT19_Gnar', row: 2, col: 1, starLevel: 2 },
        { championId: 'TFT19_Karthus', row: 3, col: 2, starLevel: 2 },
        { championId: 'TFT19_Kayle', row: 3, col: 4, starLevel: 2, isCarry: true, items: ['TFT_Item_GuinsoosRageblade', 'TFT_Item_HextechGunblade'] },
      ],
    },
    lateTipVi: 'Chốt bài cuối Lv8–9: Hoàn thiện 7 Pentakill với Mordekaiser 5g & Pyke 5g càn quét giao tranh.',
    lateTipEn: 'Late cap Lv8–9: Field 7 Pentakill with Mordekaiser & Pyke to execute backlines.',
  },

  'tft19-true-damage-qiyana-pyke-bling': {
    early: {
      tipVi: 'Form giữ máu 2-1: Mở True Damage Mặt B tích Bling sớm, lắp đồ STVL cho Qiyana.',
      tipEn: 'Stage 2-1 opener: Play True Damage B-Side to bank Bling stacks while itemizing Qiyana.',
      units: [
        { championId: 'TFT19_Kennen', row: 0, col: 3, starLevel: 2, isMainTank: true, items: ['TFT_Item_WarmogsArmor'] },
        { championId: 'TFT19_Qiyana', row: 1, col: 2, starLevel: 2, isCarry: true, items: ['TFT_Item_InfinityEdge', 'TFT_Item_Bloodthirster'] },
        { championId: 'TFT19_Kayn', row: 0, col: 4, starLevel: 2 },
        { championId: 'TFT19_Samira', row: 3, col: 3, starLevel: 2 },
      ],
    },
    mid: {
      tipVi: 'Roll ổn định 3-2 / Cấp 6: Slow roll Qiyana 3★ tại Lv6 rồi giữ 85 vàng lên 7 mở Pyke.',
      tipEn: 'Lv6 slow roll: 3★ Qiyana at Lv6, then bank 85g at Lv7+ to unlock Pyke.',
      units: [
        { championId: 'TFT19_Ekko', row: 0, col: 3, starLevel: 2, isMainTank: true, items: ['TFT_Item_WarmogsArmor', 'TFT_Item_DragonsClaw'] },
        { championId: 'TFT19_Kennen', row: 0, col: 4, starLevel: 2 },
        { championId: 'TFT19_Qiyana', row: 1, col: 2, starLevel: 3, isCarry: true, items: ['TFT_Item_InfinityEdge', 'TFT_Item_Bloodthirster', 'TFT_Item_GuardianAngel'] },
        { championId: 'TFT19_Yasuo', row: 1, col: 4, starLevel: 2 },
        { championId: 'TFT19_Evelynn', row: 2, col: 1, starLevel: 2 },
        { championId: 'TFT19_Senna', row: 3, col: 3, starLevel: 2 },
      ],
    },
    lateTipVi: 'Chốt bài cuối Lv8–9: Nổ hũ Bling mở khóa Akali TD & Pyke 5g chốt 6 True Damage.',
    lateTipEn: 'Late cap Lv8–9: Cash out Bling into Akali True Damage & Pyke 5g for 6 True Damage.',
  },

  'tft19-beach-pop-graves-taliyah': {
    early: {
      tipVi: 'Form giữ máu 2-1: Đặt Taric, Renekton và Zoe lên ô Nhạc Cụ Beach Pop để mở Ashe 2g sớm.',
      tipEn: 'Stage 2-1 opener: Place Taric, Renekton & Zoe on Beach Pop hexes to unlock Ashe early.',
      units: [
        { championId: 'TFT19_Taric', row: 0, col: 2, starLevel: 2, isMainTank: true, items: ['TFT_Item_WarmogsArmor'] },
        { championId: 'TFT19_Renekton', row: 0, col: 3, starLevel: 2 },
        { championId: 'TFT19_Zoe', row: 3, col: 2, starLevel: 2, items: ['TFT_Item_Morellonomicon'] },
        { championId: 'TFT19_Ashe', row: 3, col: 4, starLevel: 2, isCarry: true, items: ['TFT_Item_InfinityEdge', 'TFT_Item_LastWhisper'] },
      ],
    },
    mid: {
      tipVi: 'Roll ổn định 3-2 / Cấp 6–7: Kẹp Syndra 3g và phân bổ các bậc giá lên ô Nhạc Cụ mở Taliyah.',
      tipEn: 'Lv6–7 transition: Add Syndra and spread unit costs across Beach Pop hexes toward Taliyah.',
      units: [
        { championId: 'TFT19_Taric', row: 0, col: 2, starLevel: 2 },
        { championId: 'TFT19_Renekton', row: 0, col: 3, starLevel: 2 },
        { championId: 'TFT19_Zac', row: 0, col: 4, starLevel: 1, isMainTank: true, items: ['TFT_Item_WarmogsArmor', 'TFT_Item_DragonsClaw'] },
        { championId: 'TFT19_Syndra', row: 2, col: 2, starLevel: 2, items: ['TFT_Item_Morellonomicon'] },
        { championId: 'TFT19_Zoe', row: 3, col: 1, starLevel: 2 },
        { championId: 'TFT19_Graves', row: 3, col: 4, starLevel: 2, isCarry: true, items: ['TFT_Item_InfinityEdge', 'TFT_Item_LastWhisper', 'TFT_Item_Bloodthirster'] },
      ],
    },
    lateTipVi: 'Chốt bài cuối Lv8–9: Hoàn thiện Graves + Taliyah 5g trên ô Nhạc Cụ Bãi Biển.',
    lateTipEn: 'Late cap Lv8–9: Pair Graves with unlocked Taliyah 5g on Beach Pop Instrument hexes.',
  },
};

// ─── Stage Trait Calculator ──────────────────────────────────────────────────

const TRAIT_BREAKPOINT_CACHE = new Map<string, number[]>();
for (const tr of SET19_TRAITS) {
  TRAIT_BREAKPOINT_CACHE.set(tr.id.toLowerCase(), tr.breakpoints);
  TRAIT_BREAKPOINT_CACHE.set(tr.name.toLowerCase(), tr.breakpoints);
  TRAIT_BREAKPOINT_CACHE.set(tr.nameEn.toLowerCase(), tr.breakpoints);
}

function getTraitStyle(
  count: number,
  breakpoints: number[],
  isUnique: boolean
): CompTraitInfo['style'] | null {
  if (count <= 0) return null;
  if (isUnique) return 'gold';

  const sorted = [...breakpoints].sort((a, b) => a - b);
  if (sorted.length === 0) {
    if (count < 2) return null;
    if (count >= 6) return 'gold';
    if (count >= 4) return 'silver';
    return 'bronze';
  }

  let activeTierIdx = -1;
  for (let i = 0; i < sorted.length; i += 1) {
    if (count >= sorted[i]) {
      activeTierIdx = i;
    }
  }
  if (activeTierIdx < 0) return null;

  if (sorted.length >= 4 && activeTierIdx >= sorted.length - 1) return 'prismatic';
  if (activeTierIdx >= Math.max(1, sorted.length - 2) && sorted.length >= 3) return 'gold';
  if (activeTierIdx >= 1) return 'silver';
  return 'bronze';
}

function computeStageTraits(
  units: CompUnit[],
  index: EntityResolverIndex,
  lang: SupportedLanguage
): CompTraitInfo[] {
  const uniqueUnits = new Map<string, ResolvedUnit>();

  for (const unit of units) {
    const resolved =
      resolveUnit(unit.champion_id, { index, lang }) ??
      (unit.name ? resolveUnit(unit.name, { index, lang }) : null);
    if (!resolved) continue;
    if (!uniqueUnits.has(resolved.id)) {
      uniqueUnits.set(resolved.id, resolved);
    }
  }

  const traitCounts = new Map<
    string,
    { traitId: string; name: string; count: number; iconUrl: string; breakpoints: number[]; isUnique: boolean }
  >();

  for (const unit of uniqueUnits.values()) {
    const rawTraits = unit.traitsVi.length > 0 ? unit.traitsVi : unit.traits;
    const seenPerUnit = new Set<string>();

    for (const rawTrait of rawTraits) {
      const resolvedTrait = resolveTrait(rawTrait, { index, lang });
      const traitKey = resolvedTrait?.id ?? rawTrait;
      if (seenPerUnit.has(traitKey)) continue;
      seenPerUnit.add(traitKey);

      const bpFromEntity =
        resolvedTrait?.entity.stats?.breakpoints ??
        resolvedTrait?.entity.stats?.traitEffects?.map((e) => e.minUnits) ??
        TRAIT_BREAKPOINT_CACHE.get(traitKey.toLowerCase()) ??
        TRAIT_BREAKPOINT_CACHE.get((resolvedTrait?.nameVi ?? rawTrait).toLowerCase()) ??
        [];

      const existing = traitCounts.get(traitKey);
      if (existing) {
        existing.count += 1;
      } else {
        traitCounts.set(traitKey, {
          traitId: traitKey,
          name: resolvedTrait?.name ?? rawTrait,
          count: 1,
          iconUrl: resolvedTrait?.iconUrl ?? '',
          breakpoints: bpFromEntity,
          isUnique: resolvedTrait?.isUnique ?? false,
        });
      }
    }
  }

  const activeTraits: CompTraitInfo[] = [];
  for (const item of traitCounts.values()) {
    const style = getTraitStyle(item.count, item.breakpoints, item.isUnique);
    if (!style) continue;
    activeTraits.push({
      trait_id: item.traitId,
      name: item.name,
      count: item.count,
      style,
      icon_url: item.iconUrl || undefined,
    });
  }

  return enrichResolvedTraits(activeTraits, { index, lang });
}

// ─── Curated Spec Materializer ───────────────────────────────────────────────

function buildStageFromSpec(
  id: 'early' | 'mid',
  spec: CuratedStageSpec,
  index: EntityResolverIndex,
  lang: SupportedLanguage
): CompStageBoard | null {
  const positions: HexPosition[] = [];
  const units: CompUnit[] = [];
  const seenCoords = new Set<string>();

  for (const entry of spec.units) {
    const resolved = resolveUnit(entry.championId, { index, lang });
    if (!resolved) continue;
    const coordKey = `${entry.row}-${entry.col}`;
    if (seenCoords.has(coordKey)) continue;
    seenCoords.add(coordKey);

    const items = entry.items ?? [];
    positions.push({
      champion_id: resolved.id,
      row: entry.row,
      col: entry.col,
      cost: resolved.cost,
      icon_url: resolved.iconUrl,
      items,
    });

    units.push({
      champion_id: resolved.id,
      name: resolved.name,
      cost: resolved.cost,
      icon_url: resolved.iconUrl,
      star_level: entry.starLevel ?? 2,
      is_carry: entry.isCarry,
      is_main_tank: entry.isMainTank,
      bis_items: items,
    });
  }

  if (units.length < 3) return null;

  return {
    id,
    labelVi: id === 'early' ? 'Đầu trận' : 'Giữa trận',
    labelEn: id === 'early' ? 'Early' : 'Mid',
    levelRangeVi: id === 'early' ? 'Lv4–5' : 'Lv6–7',
    levelRangeEn: id === 'early' ? 'Lv4–5' : 'Lv6–7',
    tipVi: spec.tipVi,
    tipEn: spec.tipEn,
    positions,
    units,
    traits: computeStageTraits(units, index, lang),
    isCurated: true,
  };
}

// ─── Deterministic Fallback Stage Builder ────────────────────────────────────

const FRONTLINE_SLOTS: Array<[0 | 1, 0 | 1 | 2 | 3 | 4 | 5 | 6]> = [
  [0, 3],
  [0, 2],
  [0, 4],
  [0, 1],
  [1, 3],
  [1, 2],
  [1, 4],
];

const BACKLINE_SLOTS: Array<[2 | 3, 0 | 1 | 2 | 3 | 4 | 5 | 6]> = [
  [3, 3],
  [3, 2],
  [3, 4],
  [3, 1],
  [3, 5],
  [2, 2],
  [2, 4],
];

function autoPlaceUnits(
  units: Array<{ resolved: ResolvedUnit; items: string[]; starLevel: 1 | 2 | 3 | 4; isCarry?: boolean; isTank?: boolean }>,
  index: EntityResolverIndex,
  lang: SupportedLanguage
): { positions: HexPosition[]; compUnits: CompUnit[] } {
  const positions: HexPosition[] = [];
  const compUnits: CompUnit[] = [];
  let frontIdx = 0;
  let backIdx = 0;

  for (const item of units) {
    const range = item.resolved.entity.stats?.range ?? (item.isTank ? 1 : 3);
    const preferFront = item.isTank || range <= 1;

    let coord: [0 | 1 | 2 | 3, 0 | 1 | 2 | 3 | 4 | 5 | 6] | undefined;
    if (preferFront && frontIdx < FRONTLINE_SLOTS.length) {
      coord = FRONTLINE_SLOTS[frontIdx++];
    } else if (!preferFront && backIdx < BACKLINE_SLOTS.length) {
      coord = BACKLINE_SLOTS[backIdx++];
    } else if (frontIdx < FRONTLINE_SLOTS.length) {
      coord = FRONTLINE_SLOTS[frontIdx++];
    } else if (backIdx < BACKLINE_SLOTS.length) {
      coord = BACKLINE_SLOTS[backIdx++];
    }

    if (!coord) continue;

    positions.push({
      champion_id: item.resolved.id,
      row: coord[0],
      col: coord[1],
      cost: item.resolved.cost,
      icon_url: item.resolved.iconUrl,
      items: item.items,
    });

    const localized = resolveUnit(item.resolved.id, { index, lang }) ?? item.resolved;
    compUnits.push({
      champion_id: localized.id,
      name: localized.name,
      cost: localized.cost,
      icon_url: localized.iconUrl,
      star_level: item.starLevel,
      is_carry: item.isCarry,
      is_main_tank: item.isTank,
      bis_items: item.items,
    });
  }

  return { positions, compUnits };
}

function buildFallbackStages(
  comp: MetaComp,
  lateUnitIds: Set<string>,
  index: EntityResolverIndex,
  lang: SupportedLanguage
): { early: CompStageBoard | null; mid: CompStageBoard | null } {
  const seenEarly = new Set<string>();
  const earlyPool: ResolvedUnit[] = [];

  const pushUnique = (target: ResolvedUnit[], seen: Set<string>, unit: ResolvedUnit | null) => {
    if (!unit || seen.has(unit.id)) return;
    seen.add(unit.id);
    target.push(unit);
  };

  for (const u of comp.guide_notes?.early_game_units ?? []) {
    pushUnique(
      earlyPool,
      seenEarly,
      resolveUnit(u.champion_id, { index, lang }) ?? (u.name ? resolveUnit(u.name, { index, lang }) : null)
    );
  }

  for (const u of comp.core_units ?? []) {
    const resolved =
      resolveUnit(u.champion_id, { index, lang }) ?? (u.name ? resolveUnit(u.name, { index, lang }) : null);
    if (resolved && resolved.cost <= 2) {
      pushUnique(earlyPool, seenEarly, resolved);
    }
  }

  if (earlyPool.length < 4) {
    const topTraitNames = new Set(
      (comp.core_traits ?? [])
        .map((t) => resolveTrait(t.trait_id, { index })?.nameVi ?? t.name)
        .filter(Boolean)
    );
    const candidates = new Map<string, ResolvedUnit>();
    for (const u of index.units.values()) {
      if (u.cost <= 2 && !candidates.has(u.id)) {
        const sharesTrait = u.traitsVi.some((tr) => topTraitNames.has(tr));
        if (sharesTrait) candidates.set(u.id, u);
      }
    }
    const sortedCandidates = Array.from(candidates.values()).sort((a, b) => a.cost - b.cost);
    for (const c of sortedCandidates) {
      if (earlyPool.length >= 4) break;
      pushUnique(earlyPool, seenEarly, c);
    }
  }

  const primaryCarry = comp.core_units?.find((u) => u.is_carry) ?? comp.core_units?.[0];
  const primaryTank = comp.core_units?.find((u) => u.is_main_tank);
  const carryItems = (primaryCarry?.bis_items ?? []).slice(0, 2);
  const tankItems = (primaryTank?.bis_items ?? []).slice(0, 2);

  let early: CompStageBoard | null = null;
  const earlySlice = earlyPool.slice(0, 4);
  if (earlySlice.length >= 3) {
    const sameAsLate =
      earlySlice.length === lateUnitIds.size &&
      earlySlice.every((u) => lateUnitIds.has(u.id));

    if (!sameAsLate) {
      let assignedCarry = false;
      let assignedTank = false;
      const prepared = earlySlice.map((u) => {
        const range = u.entity.stats?.range ?? 2;
        const isTank = !assignedTank && range <= 1;
        if (isTank) assignedTank = true;
        const isCarry = !isTank && !assignedCarry;
        if (isCarry) assignedCarry = true;
        return {
          resolved: u,
          items: isCarry ? carryItems : isTank ? tankItems : [],
          starLevel: 2 as const,
          isCarry,
          isTank,
        };
      });

      const { positions, compUnits } = autoPlaceUnits(prepared, index, lang);
      early = {
        id: 'early',
        labelVi: 'Đầu trận',
        labelEn: 'Early',
        levelRangeVi: 'Lv4–5',
        levelRangeEn: 'Lv4–5',
        tipVi:
          comp.guide_notes?.early_game ||
          'Form giữ máu 2-1: Kích các tộc/hệ nền và ghép sớm 1–2 đồ chuẩn cho tướng cầm hộ.',
        tipEn:
          'Stage 2-1 opener: Activate core early synergies and slam 1–2 flexible items on item holders.',
        positions,
        units: compUnits,
        traits: computeStageTraits(compUnits, index, lang),
        isCurated: false,
      };
    }
  }

  // Midgame (6-7 units up to cost 4)
  const seenMid = new Set<string>();
  const midPrepared: Array<{
    resolved: ResolvedUnit;
    items: string[];
    starLevel: 1 | 2 | 3 | 4;
    isCarry?: boolean;
    isTank?: boolean;
  }> = [];

  for (const u of earlySlice) {
    if (seenMid.has(u.id)) continue;
    seenMid.add(u.id);
    midPrepared.push({ resolved: u, items: [], starLevel: 2 });
  }

  for (const u of comp.core_units ?? []) {
    if (midPrepared.length >= 6) break;
    const resolved =
      resolveUnit(u.champion_id, { index, lang }) ?? (u.name ? resolveUnit(u.name, { index, lang }) : null);
    if (!resolved || resolved.cost >= 5 || seenMid.has(resolved.id)) continue;
    seenMid.add(resolved.id);
    midPrepared.push({
      resolved,
      items: u.bis_items ?? [],
      starLevel: Math.min(2, u.star_level ?? 2) as 1 | 2,
      isCarry: u.is_carry,
      isTank: u.is_main_tank,
    });
  }

  let mid: CompStageBoard | null = null;
  if (midPrepared.length >= 5) {
    const midSameAsLate =
      midPrepared.length === lateUnitIds.size &&
      midPrepared.every((m) => lateUnitIds.has(m.resolved.id));
    if (!midSameAsLate) {
      const { positions, compUnits } = autoPlaceUnits(midPrepared, index, lang);
      mid = {
        id: 'mid',
        labelVi: 'Giữa trận',
        labelEn: 'Mid',
        levelRangeVi: 'Lv6–7',
        levelRangeEn: 'Lv6–7',
        tipVi:
          comp.guide_notes?.roll_timing ||
          'Roll ổn định 3-2 / Cấp 6–7: Nâng khung 2★ và chuyển dần trang bị sang chủ lực chính.',
        tipEn:
          'Lv6–7 stabilize: Upgrade core 2★ units and transition items onto primary carries.',
        positions,
        units: compUnits,
        traits: computeStageTraits(compUnits, index, lang),
        isCurated: false,
      };
    }
  }

  return { early, mid };
}

// ─── Public Multi-Stage Resolver ─────────────────────────────────────────────

export function resolveCompStageBoards(
  comp: MetaComp,
  index: EntityResolverIndex,
  lang: SupportedLanguage
): CompStageBoard[] {
  const curated = CURATED_STAGE_BOARDS[comp.comp_signature];
  const lateTraits = enrichResolvedTraits(comp.core_traits || [], { index, lang });
  const lateUnits = comp.core_units ?? [];
  const latePositions = comp.board_positioning ?? [];

  const lateStage: CompStageBoard = {
    id: 'late',
    labelVi: 'Cuối trận',
    labelEn: 'Late',
    levelRangeVi: 'Lv8–9',
    levelRangeEn: 'Lv8–9',
    tipVi:
      curated?.lateTipVi ||
      comp.guide_notes?.vietnamese_tips?.[0] ||
      'Chốt bài cuối Lv8–9: Hoàn thiện đội hình tối đa và xếp góc khắc chế đối thủ.',
    tipEn:
      curated?.lateTipEn ||
      'Late cap Lv8–9: Complete final board cap and scout opponent positioning.',
    positions: latePositions,
    units: lateUnits,
    traits: lateTraits,
    isCurated: Boolean(curated),
  };

  if (curated) {
    const stages: CompStageBoard[] = [];
    const earlyBoard = curated.early
      ? buildStageFromSpec('early', curated.early, index, lang)
      : null;
    const midBoard = curated.mid
      ? buildStageFromSpec('mid', curated.mid, index, lang)
      : null;
    if (earlyBoard) stages.push(earlyBoard);
    if (midBoard) stages.push(midBoard);
    stages.push(lateStage);
    return stages;
  }

  const lateUnitIds = new Set<string>();
  for (const pos of latePositions) {
    const resolved = resolveUnit(pos.champion_id, { index, lang });
    if (resolved) lateUnitIds.add(resolved.id);
  }
  for (const u of lateUnits) {
    const resolved = resolveUnit(u.champion_id, { index, lang });
    if (resolved) lateUnitIds.add(resolved.id);
  }

  const fallback = buildFallbackStages(comp, lateUnitIds, index, lang);
  const stages: CompStageBoard[] = [];
  if (fallback.early) stages.push(fallback.early);
  if (fallback.mid) stages.push(fallback.mid);
  stages.push(lateStage);
  return stages;
}
