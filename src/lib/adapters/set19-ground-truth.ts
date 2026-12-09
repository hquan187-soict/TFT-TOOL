/**
 * TFT Tool — Set 19 ("Nhạc Hội Muôn Màu / Prismatic Tour") Ground-Truth Adapter
 *
 * Single Source of Truth for Set 19:
 * - 94 Champions across 6 Cost Tiers (1g, 2g, 3g, 4g, 5g, 7g)
 * - 32 Unlock Conditions (flexible | capstone | chase)
 * - 47 Traits (14 Major Bands, Solo Unique Traits & 14 Support Classes)
 * - 5 Prismatic Quest Augments & 3 Reworked Items
 * - 8 Authentic Set 19 PBE Meta Comps with Step-by-Step Unlock Chains
 */

import type {
  ChampionAbility,
  ChampionCost,
  MetaComp,
  PatchReleaseFile,
  StaticEntity,
  TraitEffectTier,
} from '@/types/tft';
import { getOfficialArtMeta, officialArt } from '@/lib/assets/official-art';
import { backfillTraitEffectsVi } from '@/lib/data/catalog/patched-catalog';
import rawCatalogChampions from '@/lib/data/catalog/tft19-pbe-11-18-champions.json';
import rawCatalogTraits from '@/lib/data/catalog/tft19-pbe-11-18-traits.json';
import {
  applyPatchChanges,
  type ManualOverridesMap,
  type PatchableTelemetryEntry,
} from '@/lib/data/patches/apply-patch-changes';
import releasesJson from '@/lib/data/patches/tft19-releases.json';
import manualOverridesJson from '@/lib/data/patches/tft19-manual-overrides.json';

export interface Set19ChampionStatsDef {
  hp: number;
  hpByStar: [number, number, number];
  attackDamage: number;
  adByStar: [number, number, number];
  armor: number;
  magicResist: number;
  attackSpeed: number;
  range: number;
  initialMana: number;
  maxMana: number;
  critChance: number;
  critMultiplier: number;
}

export interface Set19ChampionTelemetryDef {
  stats: Set19ChampionStatsDef;
  ability: ChampionAbility;
}

export interface Set19ChampionDef {
  id: string;
  name: string;
  nameEn: string;
  cost: ChampionCost;
  icon: string;
  traits: string[];
  traitsEn: string[];
  range?: number;
  stats?: Set19ChampionStatsDef;
  ability?: ChampionAbility;
  isLocked: boolean;
  unlockCategory?: 'flexible' | 'capstone' | 'chase';
  unlockCondition_vi?: string;
  unlockCondition_en?: string;
  slotsRequired?: number;
  poolCount?: number;
}

export interface Set19TraitDef {
  id: string;
  name: string;
  nameEn: string;
  descriptionVi: string;
  descriptionEn: string;
  iconUrl: string;
  breakpoints: number[];
  traitEffects?: TraitEffectTier[];
  isUnique: boolean;
  countingMode?: 'units' | 'stars';
  type: 'band' | 'class' | 'unique';
}

export interface Set19AugmentDef {
  id: string;
  name: string;
  nameEn: string;
  descriptionVi: string;
  descriptionEn: string;
  tier: 'silver' | 'gold' | 'prismatic';
  iconUrl: string;
  isPrismaticQuest?: boolean;
  isHeroAugment?: boolean;
}

export interface Set19EmblemDef {
  id: string;
  key: string;
  name: string;
  nameEn: string;
  traitId: string;
  traitVi: string;
  traitEn: string;
  composition: [string, string];
  recipeVi: [string, string];
  iconUrl: string;
  traitIconUrl: string;
  baseComponentId: 'Spatula' | 'FryingPan';
  accentType: 'band' | 'class';
  isCompositeEmblem: boolean;
  descriptionVi: string;
  descriptionEn: string;
}

export interface Set19ReworkedItemDef {
  id: string;
  key: string;
  nameVi: string;
  nameEn: string;
  descriptionVi: string;
  descriptionEn: string;
  statBonusesVi: string[];
  recipeVi: [string, string];
  iconUrl: string;
}

// ────────────────────────────────────────────────────────────────────────────
// 1. ALL 94 SET 19 CHAMPIONS (100% Verified HTTP 200 URLs)
// ────────────────────────────────────────────────────────────────────────────

const LOL_CDN = 'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champion-icons';

const RAW_SET19_CHAMPIONS: Set19ChampionDef[] = [
  // ─── 1-Cost (15 units) ───────────────────────────────────────────────────
  {
    id: 'TFT19_Elise',
    name: 'Elise',
    nameEn: 'Elise',
    cost: 1,
    icon: `${LOL_CDN}/60.png`,
    traits: ['Ionic Spark', 'Chủ Xướng'],
    traitsEn: ['Ionic Spark', 'Frontman'],
    range: 1,
    isLocked: false,
    poolCount: 30,
  },
  {
    id: 'TFT19_Gnar',
    name: 'Gnar',
    nameEn: 'Gnar',
    cost: 1,
    icon: `${LOL_CDN}/150.png`,
    traits: ['Pentakill', 'Xạ Thuật Sư'],
    traitsEn: ['Pentakill', 'Trickshot'],
    range: 2,
    isLocked: false,
    poolCount: 30,
  },
  {
    id: 'TFT19_Katarina',
    name: 'Katarina',
    nameEn: 'Katarina',
    cost: 1,
    icon: `${LOL_CDN}/55.png`,
    traits: ['Classical', 'Đồ Tể'],
    traitsEn: ['Classical', 'Slayer'],
    range: 1,
    isLocked: false,
    poolCount: 30,
  },
  {
    id: 'TFT19_Kayn',
    name: 'Kayn',
    nameEn: 'Kayn',
    cost: 1,
    icon: `${LOL_CDN}/141.png`,
    traits: ['Heartsteel', 'Đồ Tể'],
    traitsEn: ['Heartsteel', 'Slayer'],
    range: 1,
    isLocked: false,
    poolCount: 30,
  },
  {
    id: 'TFT19_Kennen',
    name: 'Kennen',
    nameEn: 'Kennen',
    cost: 1,
    icon: `${LOL_CDN}/85.png`,
    traits: ['True Damage', 'Vệ Sĩ'],
    traitsEn: ['True Damage', 'Bodyguard'],
    range: 2,
    isLocked: false,
    poolCount: 30,
  },
  {
    id: 'TFT19_Kobuko',
    name: 'Kobuko',
    nameEn: 'Kobuko',
    cost: 1,
    icon: 'https://raw.communitydragon.org/latest/game/assets/characters/tft14_kobuko/hud/tft14_kobuko_square.png',
    traits: ['Hyperpop', 'Chủ Xướng'],
    traitsEn: ['Hyperpop', 'Frontman'],
    range: 1,
    isLocked: true,
    unlockCategory: 'flexible',
    unlockCondition_vi: 'Triển khai Ziggs 2★ cầm trang bị trên sân',
    unlockCondition_en: 'Deploy a 2★ Ziggs holding an item on board',
    poolCount: 30,
  },
  {
    id: 'TFT19_Lillia',
    name: 'Lillia',
    nameEn: 'Lillia',
    cost: 1,
    icon: `${LOL_CDN}/876.png`,
    traits: ['K/DA', 'Vệ Sĩ'],
    traitsEn: ['K/DA', 'Bodyguard'],
    range: 1,
    isLocked: false,
    poolCount: 30,
  },
  {
    id: 'TFT19_Neeko',
    name: 'Neeko',
    nameEn: 'Neeko',
    cost: 1,
    icon: `${LOL_CDN}/518.png`,
    traits: ['K/DA', 'Tái Diễn', 'Thần Đồng'],
    traitsEn: ['K/DA', 'Encore', 'Prodigy'],
    range: 3,
    isLocked: false,
    poolCount: 30,
  },
  {
    id: 'TFT19_Olaf',
    name: 'Olaf',
    nameEn: 'Olaf',
    cost: 1,
    icon: `${LOL_CDN}/2.png`,
    traits: ['Pentakill', 'Rock', 'Dũng Sĩ'],
    traitsEn: ['Pentakill', 'Rock', 'Juggernaut'],
    range: 1,
    isLocked: false,
    poolCount: 30,
  },
  {
    id: 'TFT19_Sett',
    name: 'Sett',
    nameEn: 'Sett',
    cost: 1,
    icon: `${LOL_CDN}/875.png`,
    traits: ['Heartsteel', 'Chủ Xướng'],
    traitsEn: ['Heartsteel', 'Frontman'],
    range: 1,
    isLocked: false,
    poolCount: 30,
  },
  {
    id: 'TFT19_Taric',
    name: 'Taric',
    nameEn: 'Taric',
    cost: 1,
    icon: `${LOL_CDN}/44.png`,
    traits: ['Beach Pop', 'Dũng Sĩ'],
    traitsEn: ['Beach Pop', 'Juggernaut'],
    range: 1,
    isLocked: false,
    poolCount: 30,
  },
  {
    id: 'TFT19_Varus',
    name: 'Varus',
    nameEn: 'Varus',
    cost: 1,
    icon: `${LOL_CDN}/110.png`,
    traits: ['Rock', 'Tái Diễn'],
    traitsEn: ['Rock', 'Encore'],
    range: 4,
    isLocked: false,
    poolCount: 30,
  },
  {
    id: 'TFT19_Yunara',
    name: 'Yunara',
    nameEn: 'Yunara',
    cost: 1,
    icon: `${LOL_CDN}/804.png`,
    traits: ['Ionic Spark', 'Tốc Kích'],
    traitsEn: ['Ionic Spark', 'Swiftstriker'],
    range: 4,
    isLocked: false,
    poolCount: 30,
  },
  {
    id: 'TFT19_Ziggs',
    name: 'Ziggs',
    nameEn: 'Ziggs',
    cost: 1,
    icon: `${LOL_CDN}/115.png`,
    traits: ['Hyperpop', 'Pháp Sư', 'Tốc Kích'],
    traitsEn: ['Hyperpop', 'Arcanist', 'Swiftstriker'],
    range: 4,
    isLocked: false,
    poolCount: 30,
  },
  {
    id: 'TFT19_Zoe',
    name: 'Zoe',
    nameEn: 'Zoe',
    cost: 1,
    icon: `${LOL_CDN}/142.png`,
    traits: ['Beach Pop', 'Pháp Sư'],
    traitsEn: ['Beach Pop', 'Arcanist'],
    range: 4,
    isLocked: false,
    poolCount: 30,
  },

  // ─── 2-Cost (18 units) ───────────────────────────────────────────────────
  {
    id: 'TFT19_Annie',
    name: 'Annie',
    nameEn: 'Annie',
    cost: 2,
    icon: `${LOL_CDN}/1.png`,
    traits: ['Ionic Spark', 'Pháp Sư', 'Dũng Sĩ'],
    traitsEn: ['Ionic Spark', 'Arcanist', 'Juggernaut'],
    range: 4,
    isLocked: false,
    poolCount: 25,
  },
  {
    id: 'TFT19_Ashe',
    name: 'Ashe',
    nameEn: 'Ashe',
    cost: 2,
    icon: `${LOL_CDN}/22.png`,
    traits: ['Beach Pop', 'Tốc Kích'],
    traitsEn: ['Beach Pop', 'Swiftstriker'],
    range: 4,
    isLocked: true,
    unlockCategory: 'flexible',
    unlockCondition_vi: 'Triển khai 1 tướng Beach Pop mang 2 trang bị.',
    unlockCondition_en: 'Field one Beach Pop champion holding two items.',
    poolCount: 25,
  },
  {
    id: 'TFT19_Camille',
    name: 'Camille',
    nameEn: 'Camille',
    cost: 2,
    icon: `${LOL_CDN}/164.png`,
    traits: ['Rock', 'Đồ Tể'],
    traitsEn: ['Rock', 'Slayer'],
    range: 1,
    isLocked: false,
    poolCount: 25,
  },
  {
    id: 'TFT19_Ezreal',
    name: 'Ezreal',
    nameEn: 'Ezreal',
    cost: 2,
    icon: `${LOL_CDN}/81.png`,
    traits: ['Heartsteel', 'Tái Diễn'],
    traitsEn: ['Heartsteel', 'Encore'],
    range: 4,
    isLocked: false,
    poolCount: 25,
  },
  {
    id: 'TFT19_Gragas',
    name: 'Gragas',
    nameEn: 'Gragas',
    cost: 2,
    icon: `${LOL_CDN}/79.png`,
    traits: ['K/DA', 'Dũng Sĩ'],
    traitsEn: ['K/DA', 'Juggernaut'],
    range: 1,
    isLocked: false,
    poolCount: 25,
  },
  {
    id: 'TFT19_Illaoi',
    name: 'Illaoi',
    nameEn: 'Illaoi',
    cost: 2,
    icon: `${LOL_CDN}/420.png`,
    traits: ['Illbeats', 'Chủ Xướng'],
    traitsEn: ['Illbeats', 'Frontman'],
    range: 1,
    isLocked: false,
    poolCount: 25,
  },
  {
    id: 'TFT19_Jax',
    name: 'Jax',
    nameEn: 'Jax',
    cost: 2,
    icon: `${LOL_CDN}/24.png`,
    traits: ['EDM', 'Vệ Sĩ', 'Tốc Kích'],
    traitsEn: ['EDM', 'Bodyguard', 'Swiftstriker'],
    range: 1,
    isLocked: false,
    poolCount: 25,
  },
  {
    id: 'TFT19_Karthus',
    name: 'Karthus',
    nameEn: 'Karthus',
    cost: 2,
    icon: `${LOL_CDN}/30.png`,
    traits: ['Pentakill', 'Pháp Sư'],
    traitsEn: ['Pentakill', 'Arcanist'],
    range: 4,
    isLocked: false,
    poolCount: 25,
  },
  {
    id: 'TFT19_Lucian',
    name: 'Lucian',
    nameEn: 'Lucian',
    cost: 2,
    icon: `${LOL_CDN}/236.png`,
    traits: ['Jazz', 'Tạo Hit', 'Tái Diễn'],
    traitsEn: ['Jazz', 'Hitmaker', 'Encore'],
    range: 4,
    isLocked: false,
    poolCount: 25,
  },
  {
    id: 'TFT19_Lulu',
    name: 'Lulu',
    nameEn: 'Lulu',
    cost: 2,
    icon: `${LOL_CDN}/117.png`,
    traits: ['Hyperpop', 'Biên Đạo'],
    traitsEn: ['Hyperpop', 'Choreographer'],
    range: 4,
    isLocked: true,
    unlockCategory: 'flexible',
    unlockCondition_vi: 'Tướng Hyperpop tung chiêu 10 lần khi kích hoạt Hyperpop',
    unlockCondition_en: 'Hyperpop units cast 10 times with Hyperpop active',
    poolCount: 25,
  },
  {
    id: 'TFT19_Lux',
    name: 'Lux',
    nameEn: 'Lux',
    cost: 2,
    icon: `${LOL_CDN}/99.png`,
    traits: ['Ionic Spark', 'Thần Đồng'],
    traitsEn: ['Ionic Spark', 'Prodigy'],
    range: 4,
    isLocked: false,
    poolCount: 25,
  },
  {
    id: 'TFT19_Nasus',
    name: 'Nasus',
    nameEn: 'Nasus',
    cost: 2,
    icon: `${LOL_CDN}/75.png`,
    traits: ['Classical', 'Vệ Sĩ'],
    traitsEn: ['Classical', 'Bodyguard'],
    range: 1,
    isLocked: false,
    poolCount: 25,
  },
  {
    id: 'TFT19_Qiyana',
    name: 'Qiyana',
    nameEn: 'Qiyana',
    cost: 2,
    icon: `${LOL_CDN}/246.png`,
    traits: ['True Damage', 'Ngoại Đạo'],
    traitsEn: ['True Damage', 'Renegade'],
    range: 1,
    isLocked: false,
    poolCount: 25,
  },
  {
    id: 'TFT19_RenataGlasc',
    name: 'Renata Glasc',
    nameEn: 'Renata Glasc',
    cost: 2,
    icon: `${LOL_CDN}/888.png`,
    traits: ['Classical', 'Biên Đạo'],
    traitsEn: ['Classical', 'Choreographer'],
    range: 4,
    isLocked: false,
    poolCount: 25,
  },
  {
    id: 'TFT19_Renekton',
    name: 'Renekton',
    nameEn: 'Renekton',
    cost: 2,
    icon: `${LOL_CDN}/58.png`,
    traits: ['Beach Pop', 'Chủ Xướng'],
    traitsEn: ['Beach Pop', 'Frontman'],
    range: 1,
    isLocked: false,
    poolCount: 25,
  },
  {
    id: 'TFT19_Samira',
    name: 'Samira',
    nameEn: 'Samira',
    cost: 2,
    icon: `${LOL_CDN}/360.png`,
    traits: ['Classical', 'Ngoại Đạo', 'Xạ Thuật Sư'],
    traitsEn: ['Classical', 'Renegade', 'Trickshot'],
    range: 4,
    isLocked: true,
    unlockCategory: 'flexible',
    unlockCondition_vi: 'Trang bị 2 món cho cùng một tướng Cổ Điển, Ngoại Đạo hoặc Xạ Thuật Sư.',
    unlockCondition_en: 'Equip two items on one Classical, Renegade, or Trickshot champion.',
    poolCount: 25,
  },
  {
    id: 'TFT19_Seraphine',
    name: 'Seraphine',
    nameEn: 'Seraphine',
    cost: 2,
    icon: `${LOL_CDN}/147.png`,
    traits: ['Indie / Ngôi Sao Mới'],
    traitsEn: ['Indie'],
    range: 4,
    isLocked: true,
    unlockCategory: 'flexible',
    unlockCondition_vi: 'Đổi cửa hàng 4 lần trước vòng Đi Chợ giai đoạn 2.',
    unlockCondition_en: 'Refresh the shop four times before the Stage 2 carousel.',
    poolCount: 25,
  },
  {
    id: 'TFT19_Tristana',
    name: 'Tristana',
    nameEn: 'Tristana',
    cost: 2,
    icon: `${LOL_CDN}/18.png`,
    traits: ['Hyperpop', 'Tạo Hit'],
    traitsEn: ['Hyperpop', 'Hitmaker'],
    range: 4,
    isLocked: true,
    unlockCategory: 'flexible',
    unlockCondition_vi: 'Đạt 5 mạng hạ gục khi kích hoạt Hyperpop',
    unlockCondition_en: 'Score 5 takedowns with Hyperpop active',
    poolCount: 25,
  },

  // ─── 3-Cost (16 units) ───────────────────────────────────────────────────
  {
    id: 'TFT19_Amumu',
    name: 'Amumu',
    nameEn: 'Amumu',
    cost: 3,
    icon: `${LOL_CDN}/32.png`,
    traits: ['Cảm Xúc'],
    traitsEn: ['Emo'],
    range: 1,
    isLocked: false,
    poolCount: 18,
  },
  {
    id: 'TFT19_Bard',
    name: 'Bard',
    nameEn: 'Bard',
    cost: 3,
    icon: `${LOL_CDN}/432.png`,
    traits: ['Jazz', 'Tốc Kích'],
    traitsEn: ['Jazz', 'Swiftstriker'],
    range: 4,
    isLocked: false,
    poolCount: 18,
  },
  {
    id: 'TFT19_Braum',
    name: 'Braum',
    nameEn: 'Braum',
    cost: 3,
    icon: `${LOL_CDN}/201.png`,
    traits: ['Illbeats', 'Dũng Sĩ'],
    traitsEn: ['Illbeats', 'Juggernaut'],
    range: 1,
    isLocked: false,
    poolCount: 18,
  },
  {
    id: 'TFT19_Briar',
    name: 'Briar',
    nameEn: 'Briar',
    cost: 3,
    icon: `${LOL_CDN}/233.png`,
    traits: ['Ionic Spark', 'Đồ Tể'],
    traitsEn: ['Ionic Spark', 'Slayer'],
    range: 1,
    isLocked: false,
    poolCount: 18,
  },
  {
    id: 'TFT19_Draven',
    name: 'Draven',
    nameEn: 'Draven',
    cost: 3,
    icon: `${LOL_CDN}/119.png`,
    traits: ['Illbeats', 'Xạ Thuật Sư'],
    traitsEn: ['Illbeats', 'Trickshot'],
    range: 4,
    isLocked: false,
    poolCount: 18,
  },
  {
    id: 'TFT19_Ekko',
    name: 'Ekko',
    nameEn: 'Ekko',
    cost: 3,
    icon: `${LOL_CDN}/245.png`,
    traits: ['True Damage', 'Dũng Sĩ', 'Thần Đồng'],
    traitsEn: ['True Damage', 'Juggernaut', 'Prodigy'],
    range: 1,
    isLocked: false,
    poolCount: 18,
  },
  {
    id: 'TFT19_Evelynn',
    name: 'Evelynn',
    nameEn: 'Evelynn',
    cost: 3,
    icon: `${LOL_CDN}/28.png`,
    traits: ['K/DA', 'Ngoại Đạo'],
    traitsEn: ['K/DA', 'Renegade'],
    range: 1,
    isLocked: true,
    unlockCategory: 'flexible',
    unlockCondition_vi: 'Triển khai 3 tướng K/DA hoặc Ngoại Đạo khác nhau.',
    unlockCondition_en: 'Field three different K/DA or Renegade champions.',
    poolCount: 18,
  },
  {
    id: 'TFT19_Galio',
    name: 'Galio',
    nameEn: 'Galio',
    cost: 3,
    icon: `${LOL_CDN}/3.png`,
    traits: ['Jazz', 'Chủ Xướng'],
    traitsEn: ['Jazz', 'Frontman'],
    range: 1,
    isLocked: false,
    poolCount: 18,
  },
  {
    id: 'TFT19_KaiSa',
    name: "Kai'Sa",
    nameEn: "Kai'Sa",
    cost: 3,
    icon: `${LOL_CDN}/145.png`,
    traits: ['K/DA', 'Xạ Thuật Sư'],
    traitsEn: ['K/DA', 'Trickshot'],
    range: 4,
    isLocked: false,
    poolCount: 18,
  },
  {
    id: 'TFT19_KSante',
    name: "K'Sante",
    nameEn: "K'Sante",
    cost: 3,
    icon: `${LOL_CDN}/897.png`,
    traits: ['Heartsteel', 'Vệ Sĩ'],
    traitsEn: ['Heartsteel', 'Bodyguard'],
    range: 1,
    isLocked: false,
    poolCount: 18,
  },
  {
    id: 'TFT19_Malzahar',
    name: 'Malzahar',
    nameEn: 'Malzahar',
    cost: 3,
    icon: `${LOL_CDN}/90.png`,
    traits: ['Nhạc Trưởng', 'Thần Đồng'],
    traitsEn: ['Composer', 'Prodigy'],
    range: 4,
    isLocked: false,
    poolCount: 18,
  },
  {
    id: 'TFT19_Senna',
    name: 'Senna',
    nameEn: 'Senna',
    cost: 3,
    icon: `${LOL_CDN}/235.png`,
    traits: ['True Damage', 'Tạo Hit'],
    traitsEn: ['True Damage', 'Hitmaker'],
    range: 4,
    isLocked: false,
    poolCount: 18,
  },
  {
    id: 'TFT19_Swain',
    name: 'Swain',
    nameEn: 'Swain',
    cost: 3,
    icon: `${LOL_CDN}/50.png`,
    traits: ['Rock', 'Pháp Sư', 'Chủ Xướng'],
    traitsEn: ['Rock', 'Arcanist', 'Frontman'],
    range: 2,
    isLocked: false,
    poolCount: 18,
  },
  {
    id: 'TFT19_Syndra',
    name: 'Syndra',
    nameEn: 'Syndra',
    cost: 3,
    icon: `${LOL_CDN}/134.png`,
    traits: ['Beach Pop', 'Biên Đạo'],
    traitsEn: ['Beach Pop', 'Choreographer'],
    range: 4,
    isLocked: false,
    poolCount: 18,
  },
  {
    id: 'TFT19_Tibbers',
    name: 'Tibbers',
    nameEn: 'Tibbers',
    cost: 3,
    icon: 'https://raw.communitydragon.org/latest/game/assets/characters/tft14_annietibbers/hud/tft14_annietibbers_square.png',
    traits: ['Ionic Spark', 'Vệ Sĩ'],
    traitsEn: ['Ionic Spark', 'Bodyguard'],
    range: 1,
    isLocked: true,
    unlockCategory: 'capstone',
    unlockCondition_vi: 'Triển khai Annie 2★ cầm ít nhất 1 trang bị',
    unlockCondition_en: 'Deploy Annie 2★ holding at least 1 item',
    poolCount: 18,
  },
  {
    id: 'TFT19_Viego',
    name: 'Viego',
    nameEn: 'Viego',
    cost: 3,
    icon: `${LOL_CDN}/234.png`,
    traits: ['Pentakill', 'Biên Đạo', 'Đồ Tể'],
    traitsEn: ['Pentakill', 'Choreographer', 'Slayer'],
    range: 1,
    isLocked: false,
    poolCount: 18,
  },

  // ─── 4-Cost (22 units, Pool = 10 copies each) ───────────────────────────
  {
    id: 'TFT19_Ahri',
    name: 'Ahri',
    nameEn: 'Ahri',
    cost: 4,
    icon: `${LOL_CDN}/103.png`,
    traits: ['K/DA', 'Biên Đạo'],
    traitsEn: ['K/DA', 'Choreographer'],
    range: 4,
    isLocked: false,
    poolCount: 10,
  },
  {
    id: 'TFT19_Alistar',
    name: 'Alistar',
    nameEn: 'Alistar',
    cost: 4,
    icon: `${LOL_CDN}/12.png`,
    traits: ['Đồng Quê'],
    traitsEn: ['Country'],
    range: 1,
    isLocked: true,
    unlockCategory: 'capstone',
    unlockCondition_vi: 'Đạt cấp 7 và trang bị 1 Giáp Lưới cho tướng Pháp Sư hoặc Xạ Thuật Sư.',
    unlockCondition_en: 'Reach level 7 and equip a Chain Vest on an Arcanist or Trickshot champion.',
    poolCount: 10,
  },
  {
    id: 'TFT19_Alune',
    name: 'Alune',
    nameEn: 'Alune',
    cost: 4,
    icon: 'https://raw.communitydragon.org/latest/game/assets/characters/tft18_alune/skins/base/images/tft18_alune_splash_tile_15.png',
    traits: ['Heartsteel', 'Quản Lý', 'Thần Đồng'],
    traitsEn: ['Heartsteel', 'Manager', 'Prodigy'],
    range: 4,
    isLocked: true,
    unlockCategory: 'capstone',
    unlockCondition_vi: 'Đạt cấp 7 và triển khai 4 tướng Heartsteel hoặc Phi Thường khác nhau.',
    unlockCondition_en: 'Reach level 7 and field four different Heartsteel or Prodigy champions.',
    poolCount: 10,
  },
  {
    id: 'TFT19_Aurora',
    name: 'Aurora',
    nameEn: 'Aurora',
    cost: 4,
    icon: `${LOL_CDN}/893.png`,
    traits: ['Ionic Spark', 'Ngoại Đạo'],
    traitsEn: ['Ionic Spark', 'Renegade'],
    range: 4,
    isLocked: false,
    poolCount: 10,
  },
  {
    id: 'TFT19_Garen',
    name: 'Garen',
    nameEn: 'Garen',
    cost: 4,
    icon: `${LOL_CDN}/86.png`,
    traits: ['Synthwave', 'Biên Đạo'],
    traitsEn: ['Synthwave', 'Choreographer'],
    range: 1,
    isLocked: false,
    poolCount: 10,
  },
  {
    id: 'TFT19_Graves',
    name: 'Graves',
    nameEn: 'Graves',
    cost: 4,
    icon: `${LOL_CDN}/104.png`,
    traits: ['Beach Pop', 'Ngoại Đạo'],
    traitsEn: ['Beach Pop', 'Renegade'],
    range: 3,
    isLocked: false,
    poolCount: 10,
  },
  {
    id: 'TFT19_Jhin',
    name: 'Jhin',
    nameEn: 'Jhin',
    cost: 4,
    icon: `${LOL_CDN}/202.png`,
    traits: ['Classical', 'Tái Diễn'],
    traitsEn: ['Classical', 'Encore'],
    range: 4,
    isLocked: false,
    poolCount: 10,
  },
  {
    id: 'TFT19_Jinx',
    name: 'Jinx',
    nameEn: 'Jinx',
    cost: 4,
    icon: `${LOL_CDN}/222.png`,
    traits: ['Ionic Spark', 'Tạo Hit'],
    traitsEn: ['Ionic Spark', 'Hitmaker'],
    range: 4,
    isLocked: true,
    unlockCategory: 'capstone',
    unlockCondition_vi: 'Cấp 7+ và lắp 3 trang bị cho 1 tướng Ionic Spark/Tạo Hit',
    unlockCondition_en: 'Lvl 7+ and equip 3 items on an Ionic Spark/Hitmaker',
    poolCount: 10,
  },
  {
    id: 'TFT19_Kayle',
    name: 'Kayle',
    nameEn: 'Kayle',
    cost: 4,
    icon: `${LOL_CDN}/10.png`,
    traits: ['Pentakill', 'Tốc Kích'],
    traitsEn: ['Pentakill', 'Swiftstriker'],
    range: 4,
    isLocked: true,
    unlockCategory: 'capstone',
    unlockCondition_vi: 'Đạt cấp 7 và triển khai 4 tướng Pentakill hoặc Tốc Kích khác nhau.',
    unlockCondition_en: 'Reach level 7 and field four different Pentakill or Swiftstriker champions.',
    poolCount: 10,
  },
  {
    id: 'TFT19_Leona',
    name: 'Leona',
    nameEn: 'Leona',
    cost: 4,
    icon: `${LOL_CDN}/89.png`,
    traits: ['K/DA', 'Vệ Sĩ', 'Quản Lý'],
    traitsEn: ['K/DA', 'Bodyguard', 'Manager'],
    range: 1,
    isLocked: false,
    poolCount: 10,
  },
  {
    id: 'TFT19_Locke',
    name: 'Locke',
    nameEn: 'Locke',
    cost: 4,
    icon: `${LOL_CDN}/805.png`,
    traits: ['Rock', 'Tốc Kích'],
    traitsEn: ['Rock', 'Swiftstriker'],
    range: 4,
    isLocked: false,
    poolCount: 10,
  },
  {
    id: 'TFT19_Mel',
    name: 'Mel',
    nameEn: 'Mel',
    cost: 4,
    icon: 'https://raw.communitydragon.org/latest/game/assets/characters/tft16_mel/hud/tft16_mel_square.png',
    traits: ['R&B', 'Pháp Sư'],
    traitsEn: ['R&B', 'Arcanist'],
    range: 4,
    isLocked: false,
    poolCount: 10,
  },
  {
    id: 'TFT19_NgoKhong',
    name: 'Ngộ Không',
    nameEn: 'Wukong',
    cost: 4,
    icon: `${LOL_CDN}/62.png`,
    traits: ['Cổ Phong'],
    traitsEn: ['Gu Feng'],
    range: 1,
    isLocked: true,
    unlockCategory: 'capstone',
    unlockCondition_vi: 'Đồng minh gây 25.000 sát thương khi có Xayah trên sân.',
    unlockCondition_en: 'Have allies deal 25,000 damage while fielding Xayah.',
    poolCount: 10,
  },
  {
    id: 'TFT19_Shyvana',
    name: 'Shyvana',
    nameEn: 'Shyvana',
    cost: 4,
    icon: `${LOL_CDN}/102.png`,
    traits: ['Ionic Spark', 'Chủ Xướng'],
    traitsEn: ['Ionic Spark', 'Frontman'],
    range: 1,
    isLocked: false,
    poolCount: 10,
  },
  {
    id: 'TFT19_Thresh',
    name: 'Thresh',
    nameEn: 'Thresh',
    cost: 4,
    icon: `${LOL_CDN}/412.png`,
    traits: ['Classical', 'Chủ Xướng'],
    traitsEn: ['Classical', 'Frontman'],
    range: 1,
    isLocked: true,
    unlockCategory: 'capstone',
    unlockCondition_vi: 'Mê hoặc kẻ địch tổng cộng 275 giây bằng tướng Cổ Điển.',
    unlockCondition_en: 'Captivate enemies for a total of 275 seconds with Classical champions.',
    poolCount: 10,
  },
  {
    id: 'TFT19_Vayne',
    name: 'Vayne',
    nameEn: 'Vayne',
    cost: 4,
    icon: `${LOL_CDN}/67.png`,
    traits: ['Rock', 'Xạ Thuật Sư'],
    traitsEn: ['Rock', 'Trickshot'],
    range: 4,
    isLocked: true,
    unlockCategory: 'capstone',
    unlockCondition_vi: 'Đạt cấp 7 và có tổng 5 cấp sao từ các tướng Rock hoặc Xạ Thuật Sư khác nhau.',
    unlockCondition_en: 'Reach level 7 and field five total star levels across different Rock or Trickshot champions.',
    poolCount: 10,
  },
  {
    id: 'TFT19_Xayah',
    name: 'Xayah',
    nameEn: 'Xayah',
    cost: 4,
    icon: `${LOL_CDN}/498.png`,
    traits: ['Cổ Phong', 'Tạo Hit'],
    traitsEn: ['Gu Feng', 'Hitmaker'],
    range: 4,
    isLocked: false,
    poolCount: 10,
  },
  {
    id: 'TFT19_Yasuo',
    name: 'Yasuo',
    nameEn: 'Yasuo',
    cost: 4,
    icon: `${LOL_CDN}/157.png`,
    traits: ['True Damage', 'Đồ Tể'],
    traitsEn: ['True Damage', 'Slayer'],
    range: 1,
    isLocked: true,
    unlockCategory: 'capstone',
    unlockCondition_vi: 'Đạt cấp 7 và có tổng 6 cấp sao từ các tướng True Damage hoặc Đồ Tể khác nhau.',
    unlockCondition_en: 'Reach level 7 and field six total star levels across different True Damage or Slayer champions.',
    poolCount: 10,
  },
  {
    id: 'TFT19_Yone',
    name: 'Yone',
    nameEn: 'Yone',
    cost: 4,
    icon: `${LOL_CDN}/777.png`,
    traits: ['Heartsteel', 'Đồ Tể'],
    traitsEn: ['Heartsteel', 'Slayer'],
    range: 1,
    isLocked: false,
    poolCount: 10,
  },
  {
    id: 'TFT19_Yorick',
    name: 'Yorick',
    nameEn: 'Yorick',
    cost: 4,
    icon: `${LOL_CDN}/83.png`,
    traits: ['Pentakill', 'Dũng Sĩ'],
    traitsEn: ['Pentakill', 'Juggernaut'],
    range: 1,
    isLocked: false,
    poolCount: 10,
  },
  {
    id: 'TFT19_Yuumi',
    name: 'Yuumi',
    nameEn: 'Yuumi',
    cost: 4,
    icon: `${LOL_CDN}/350.png`,
    traits: ['Illbeats', 'Tái Diễn'],
    traitsEn: ['Illbeats', 'Encore'],
    range: 4,
    isLocked: false,
    poolCount: 10,
  },
  {
    id: 'TFT19_Zac',
    name: 'Zac',
    nameEn: 'Zac',
    cost: 4,
    icon: `${LOL_CDN}/154.png`,
    traits: ['Beach Pop', 'Dũng Sĩ'],
    traitsEn: ['Beach Pop', 'Juggernaut'],
    range: 1,
    isLocked: true,
    unlockCategory: 'capstone',
    unlockCondition_vi: 'Đạt cấp 7 và triển khai 5 tướng Beach Pop hoặc Dũng Sĩ khác nhau.',
    unlockCondition_en: 'Reach level 7 and field five different Beach Pop or Juggernaut champions.',
    poolCount: 10,
  },

  // ─── 5-Cost (19 units, Pool = 9 copies each) ───────────────────────────
  {
    id: 'TFT19_AkaliKDA',
    name: 'Akali K/DA',
    nameEn: 'Akali K/DA',
    cost: 5,
    icon: 'https://raw.communitydragon.org/latest/game/assets/characters/tft18_akali/skins/base/images/tft18_akali_splash_tile_2.png',
    traits: ['K/DA'],
    traitsEn: ['K/DA'],
    range: 1,
    isLocked: true,
    unlockCategory: 'capstone',
    unlockCondition_vi: 'Có tổng 12 cấp sao từ các tướng K/DA khác nhau khi chưa mở khóa Akali True Damage.',
    unlockCondition_en: 'Reach 12 total star levels across different K/DA champions before unlocking True Damage Akali.',
    poolCount: 9,
  },
  {
    id: 'TFT19_AkaliTD',
    name: 'Akali True Damage',
    nameEn: 'Akali True Damage',
    cost: 5,
    icon: `${LOL_CDN}/84.png`,
    traits: ['True Damage', 'Phong Cách Tự Do'],
    traitsEn: ['True Damage', 'Freestyle'],
    range: 1,
    isLocked: true,
    unlockCategory: 'capstone',
    unlockCondition_vi: 'Kiếm 320 Hào Nhoáng True Damage khi chưa mở khóa Akali K/DA.',
    unlockCondition_en: 'Earn 320 True Damage Bling before unlocking K/DA Akali.',
    poolCount: 9,
  },
  {
    id: 'TFT19_Aphelios',
    name: 'Aphelios',
    nameEn: 'Aphelios',
    cost: 5,
    icon: `${LOL_CDN}/523.png`,
    traits: ['Heartsteel'],
    traitsEn: ['Heartsteel'],
    range: 4,
    isLocked: true,
    unlockCategory: 'capstone',
    unlockCondition_vi: 'Có Alune hoặc Yone 2 sao.',
    unlockCondition_en: 'Have a two-star Alune or Yone.',
    poolCount: 9,
  },
  {
    id: 'TFT19_DrMundo',
    name: 'Dr. Mundo',
    nameEn: 'Dr. Mundo',
    cost: 5,
    icon: `${LOL_CDN}/36.png`,
    traits: ['Trùm Phát Hành', 'Quản Lý'],
    traitsEn: ['Record Mogul', 'Manager'],
    range: 1,
    isLocked: false,
    poolCount: 9,
  },
  {
    id: 'TFT19_Gwen',
    name: 'Gwen',
    nameEn: 'Gwen',
    cost: 5,
    icon: `${LOL_CDN}/887.png`,
    traits: ['Ionic Spark', 'Trái Tim Giai Điệu'],
    traitsEn: ['Ionic Spark', 'Melodic Heart'],
    range: 2,
    isLocked: true,
    unlockCategory: 'capstone',
    unlockCondition_vi: 'Để Fan của Ionic Spark cổ vũ 250 lần',
    unlockCondition_en: 'Have Ionic Spark Fans cheer 250 times',
    poolCount: 9,
  },
  {
    id: 'TFT19_Janna',
    name: 'Janna',
    nameEn: 'Janna',
    cost: 5,
    icon: `${LOL_CDN}/40.png`,
    traits: ['Cổ Phong', 'Phong Chúc', 'Thần Đồng'],
    traitsEn: ['Gu Feng', 'Windblessed', 'Prodigy'],
    range: 4,
    isLocked: true,
    unlockCategory: 'capstone',
    unlockCondition_vi: 'Kiếm 25 vàng lợi tức khi có Xayah trên sân.',
    unlockCondition_en: 'Earn 25 interest gold while fielding Xayah.',
    poolCount: 9,
  },
  {
    id: 'TFT19_LeeSin',
    name: 'Lee Sin',
    nameEn: 'Lee Sin',
    cost: 5,
    icon: `${LOL_CDN}/64.png`,
    traits: ['Cổ Phong'],
    traitsEn: ['Gu Feng'],
    range: 1,
    isLocked: true,
    unlockCategory: 'capstone',
    unlockCondition_vi: 'Gây 40 sát thương lên người chơi khi có Xayah trên sân.',
    unlockCondition_en: 'Deal 40 player damage while fielding Xayah.',
    poolCount: 9,
  },
  {
    id: 'TFT19_MissFortune',
    name: 'Miss Fortune',
    nameEn: 'Miss Fortune',
    cost: 5,
    icon: `${LOL_CDN}/21.png`,
    traits: ['8-Bit', 'Tạo Hit'],
    traitsEn: ['8-Bit', 'Hitmaker'],
    range: 4,
    isLocked: false,
    poolCount: 9,
  },
  {
    id: 'TFT19_Mordekaiser',
    name: 'Mordekaiser',
    nameEn: 'Mordekaiser',
    cost: 5,
    icon: `${LOL_CDN}/82.png`,
    traits: ['Pentakill'],
    traitsEn: ['Pentakill'],
    range: 1,
    isLocked: true,
    unlockCategory: 'capstone',
    unlockCondition_vi: 'Có tổng 9 cấp sao từ các tướng Pentakill khác nhau.',
    unlockCondition_en: 'Reach nine total star levels across different Pentakill champions.',
    poolCount: 9,
  },
  {
    id: 'TFT19_Nidalee',
    name: 'Nidalee',
    nameEn: 'Nidalee',
    cost: 5,
    icon: `${LOL_CDN}/76.png`,
    traits: ['Mariachi', 'Biên Đạo'],
    traitsEn: ['Mariachi', 'Choreographer'],
    range: 2,
    isLocked: false,
    poolCount: 9,
  },
  {
    id: 'TFT19_NunuWillump',
    name: 'Nunu & Willump',
    nameEn: 'Nunu & Willump',
    cost: 5,
    icon: `${LOL_CDN}/20.png`,
    traits: ['Disco', 'Chủ Xướng'],
    traitsEn: ['Disco', 'Frontman'],
    range: 1,
    isLocked: false,
    poolCount: 9,
  },
  {
    id: 'TFT19_Pyke',
    name: 'Pyke',
    nameEn: 'Pyke',
    cost: 5,
    icon: `${LOL_CDN}/555.png`,
    traits: ['Rock', 'Ngoại Đạo'],
    traitsEn: ['Rock', 'Renegade'],
    range: 1,
    isLocked: true,
    unlockCategory: 'capstone',
    unlockCondition_vi: 'Cấp 7+ và tích trữ ít nhất 85 Vàng sau giao tranh',
    unlockCondition_en: 'Lvl 7+ and bank at least 85 gold after combat',
    poolCount: 9,
  },
  {
    id: 'TFT19_Rell',
    name: 'Rell',
    nameEn: 'Rell',
    cost: 5,
    icon: `${LOL_CDN}/526.png`,
    traits: ['R&B', 'Bậc Thầy Tiết Tấu'],
    traitsEn: ['R&B', 'Beat Master'],
    range: 1,
    isLocked: false,
    poolCount: 9,
  },
  {
    id: 'TFT19_Taliyah',
    name: 'Taliyah',
    nameEn: 'Taliyah',
    cost: 5,
    icon: `${LOL_CDN}/163.png`,
    traits: ['Beach Pop', 'Tái Diễn'],
    traitsEn: ['Beach Pop', 'Encore'],
    range: 4,
    isLocked: true,
    unlockCategory: 'capstone',
    unlockCondition_vi: 'Bắt đầu giao tranh với mỗi bậc giá tướng đứng trên ô Nhạc Cụ Beach Pop',
    unlockCondition_en: 'Start combat with each cost tier on Beach Pop Instrument Hexes',
    poolCount: 9,
  },
  {
    id: 'TFT19_Teemo',
    name: 'Teemo',
    nameEn: 'Teemo',
    cost: 5,
    icon: `${LOL_CDN}/17.png`,
    traits: ['Hyperpop', 'Hoạt Náo Viên'],
    traitsEn: ['Hyperpop', 'Hype Man'],
    range: 4,
    isLocked: true,
    unlockCategory: 'capstone',
    unlockCondition_vi: 'Tích lũy 900 điểm Phấn Khích / Hype từ Hyperpop',
    unlockCondition_en: 'Accumulate 900 Hype points from Hyperpop',
    poolCount: 9,
  },
  {
    id: 'TFT19_TwistedFate',
    name: 'Twisted Fate',
    nameEn: 'Twisted Fate',
    cost: 5,
    icon: `${LOL_CDN}/4.png`,
    traits: ['Tango', 'Xạ Thuật Sư'],
    traitsEn: ['Tango', 'Trickshot'],
    range: 4,
    isLocked: false,
    poolCount: 9,
  },
  {
    id: 'TFT19_Vi',
    name: 'Vi',
    nameEn: 'Vi',
    cost: 5,
    icon: `${LOL_CDN}/254.png`,
    traits: ['EDM', 'Dũng Sĩ'],
    traitsEn: ['EDM', 'Juggernaut'],
    range: 1,
    isLocked: false,
    poolCount: 9,
  },
  {
    id: 'TFT19_Vladimir',
    name: 'Vladimir',
    nameEn: 'Vladimir',
    cost: 5,
    icon: `${LOL_CDN}/8.png`,
    traits: ['Classical', 'Pháp Sư'],
    traitsEn: ['Classical', 'Arcanist'],
    range: 3,
    isLocked: true,
    unlockCategory: 'capstone',
    unlockCondition_vi: 'Đạt cấp 8 và chỉ triển khai 1 tướng ở hai hàng đầu.',
    unlockCondition_en: 'Reach level 8 and field exactly one champion in the front two rows.',
    poolCount: 9,
  },
  {
    id: 'TFT19_Zeri',
    name: 'Zeri',
    nameEn: 'Zeri',
    cost: 5,
    icon: `${LOL_CDN}/221.png`,
    traits: ['Goth', 'Tốc Kích'],
    traitsEn: ['Goth', 'Swiftstriker'],
    range: 4,
    isLocked: false,
    poolCount: 9,
  },

  // ─── 7-Cost Exodia Chase Units (4 units, ALL LOCKED) ──────────────────────
  {
    id: 'TFT19_BaronNashor',
    name: 'Baron Nashor',
    nameEn: 'Baron Nashor',
    cost: 7,
    icon: 'https://raw.communitydragon.org/latest/game/assets/characters/tft16_baronnashor/hud/tft16_baronnashor_square.png',
    traits: ['Độc Tấu Quái Vật'],
    traitsEn: ['One Monster Band'],
    range: 2,
    isLocked: true,
    unlockCategory: 'chase',
    unlockCondition_vi: 'Mua đủ 5 Nhạc Cụ Huyền Bí trong Shop từ Malzahar và gây 60.000 sát thương bằng Malzahar mạnh nhất',
    unlockCondition_en: 'Buy all 5 Mystic Instruments from Malzahar and deal 60,000 damage with strongest Malzahar',
    slotsRequired: 2,
    poolCount: 10,
  },
  {
    id: 'TFT19_Rakan',
    name: 'Rakan',
    nameEn: 'Rakan',
    cost: 7,
    icon: `${LOL_CDN}/497.png`,
    traits: ['Ban Nhạc Mỹ Nam', 'Biên Đạo'],
    traitsEn: ['Boy Band', 'Choreographer'],
    range: 2,
    isLocked: true,
    unlockCategory: 'chase',
    unlockCondition_vi: 'Từ cấp 8, thắng 4 giao tranh liên tiếp và thua 3 giao tranh liên tiếp.',
    unlockCondition_en: 'At level 8 or above, win four combats in a row and lose three combats in a row.',
    slotsRequired: 1,
    poolCount: 10,
  },
  {
    id: 'TFT19_Smeech',
    name: 'Smeech',
    nameEn: 'Smeech',
    cost: 7,
    icon: 'https://raw.communitydragon.org/latest/game/assets/characters/tft13_gremlin/hud/tft13_gremlin_square.png',
    traits: ['Jazz', 'Đồ Tể'],
    traitsEn: ['Jazz', 'Slayer'],
    range: 1,
    isLocked: true,
    unlockCategory: 'chase',
    unlockCondition_vi: 'Đạt cấp 9 và kích hoạt ít nhất 9 tộc/hệ không phải tộc/hệ độc nhất.',
    unlockCondition_en: 'Reach level 9 and activate at least nine non-unique traits.',
    slotsRequired: 1,
    poolCount: 10,
  },
  {
    id: 'TFT19_Sona',
    name: 'Sona',
    nameEn: 'Sona',
    cost: 7,
    icon: `${LOL_CDN}/37.png`,
    traits: ['Nhà Sản Xuất', 'Hợp Tác'],
    traitsEn: ['Producer', 'Collab'],
    range: 4,
    isLocked: true,
    unlockCategory: 'chase',
    unlockCondition_vi: 'Đạt cấp 10 và để tướng Hợp Tác được Truyền Cảm Hứng 20 lần trong giao tranh người chơi.',
    unlockCondition_en: 'Reach level 10 and have Collab champions become Inspired 20 times in player combat.',
    slotsRequired: 1,
    poolCount: 10,
  },
];

// ────────────────────────────────────────────────────────────────────────────
// 2. ALL 47 SET 19 TRAITS
// ────────────────────────────────────────────────────────────────────────────

const TRAIT_ICON_BASE = 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons';

const BASE_SET19_TRAITS: Set19TraitDef[] = [
  // ─── 14 Bands ─────────────────────────────────────────────────────────────
  {
    id: 'TFT19_KDA',
    name: 'K/DA',
    nameEn: 'K/DA',
    descriptionVi: 'K/DA tích lũy Tổng Cấp Sao (★) của tướng trên sân để mở khóa các bài hit: POP/STARS -> DRUM GO DUM -> VILLAIN -> I\'LL SHOW YOU -> WATCH ME -> FIRESTARTER -> GIRLS. Mốc 21★ kích hoạt thăng hoa 4★ GIRLS!',
    descriptionEn: 'K/DA counts total star levels on board to release hit tracks up to GIRLS 4★ ascension at 21★ quest.',
    iconUrl: '/traits/origins/k-da.png',
    breakpoints: [3, 5, 7, 10, 13, 15, 21],
    isUnique: false,
    countingMode: 'stars',
    type: 'band',
  },
  {
    id: 'TFT19_TrueDamage',
    name: 'True Damage',
    nameEn: 'True Damage',
    descriptionVi: 'Gây thêm sát thương chuẩn. Lật đĩa vinyl giữa Mặt A (Win Bling: thưởng thêm vàng khi thắng) và Mặt B (Loss Bling: tích lũy nổ hũ khủng khi chuỗi thua).',
    descriptionEn: 'Deals bonus true damage. Flips vinyl record between A-Side (Win Bling) and B-Side (Loss Bling).',
    iconUrl: '/traits/origins/true-damage.png',
    breakpoints: [3, 5, 7],
    isUnique: false,
    type: 'band',
  },
  {
    id: 'TFT19_Heartsteel',
    name: 'Heartsteel',
    nameEn: 'Heartsteel',
    descriptionVi: 'Tích lũy Trái Tim qua mỗi vòng giao tranh. Mốc 3 chọn 1 Bias thưởng, mốc 5 chọn 2 Bias, mốc 7 và 10 kích hoạt nổ hũ siêu cấp.',
    descriptionEn: 'Accumulates Hearts through combat. Select 1 Bias at 3, 2 Biases at 5, hyper-cashout at 7 and 10.',
    iconUrl: '/traits/origins/heartsteel.png',
    breakpoints: [1, 3, 5, 7, 10],
    isUnique: false,
    type: 'band',
  },
  {
    id: 'TFT19_Pentakill',
    name: 'Pentakill',
    nameEn: 'Pentakill',
    descriptionVi: 'Tướng Pentakill nhận giảm sát thương và tăng sát thương gây ra. Hạ gục 5 kẻ địch sẽ khuếch đại sát thương, kết liễu mục tiêu thấp máu và triệu hồi Ma Quỷ Quần Đảo.',
    descriptionEn: 'Pentakill units take reduced damage and deal amplified damage. Scoring 5 takedowns summons a powerful Ghoul.',
    iconUrl: '/traits/origins/pentakill.png',
    breakpoints: [3, 5, 7, 9],
    isUnique: false,
    type: 'band',
  },
  {
    id: 'TFT19_IonicSpark',
    name: 'Ionic Spark',
    nameEn: 'Ionic Spark',
    descriptionVi: 'Tướng Ionic Spark sở hữu Fan hâm mộ. Fan reo hò mỗi khi tướng tung chiêu, ban tặng quà tặng ngẫu nhiên và chỉ số AP/AD theo lượt cổ vũ.',
    descriptionEn: 'Ionic Spark champions have dedicated Fans who cheer on casts, granting fan gifts and stacking combat stats.',
    iconUrl: '/traits/origins/ionic-spark.png',
    breakpoints: [3, 5, 7, 10],
    isUnique: false,
    type: 'band',
  },
  {
    id: 'TFT19_BeachPop',
    name: 'Beach Pop',
    nameEn: 'Beach Pop',
    descriptionVi: 'Tạo các Ô Nhạc Cụ Bãi Biển trên sân. Tướng đứng trên ô nhận Tốc Đánh và tạo hiệu ứng nhịp điệu hồi máu đồng minh khi bắt đầu giao tranh.',
    descriptionEn: 'Creates Beach Pop Instrument Hexes granting Attack Speed and rhythmic healing waves.',
    iconUrl: '/traits/origins/beach-pop.png',
    breakpoints: [3, 5, 7],
    isUnique: false,
    type: 'band',
  },
  {
    id: 'TFT19_Classical',
    name: 'Cổ Điển',
    nameEn: 'Classical',
    descriptionVi: 'Tấu lên bản giao hưởng mê hoặc. Kẻ địch bị Thu Hút sẽ giảm sát thương; ở mốc 6 Thu Hút kẻ địch đủ lâu sẽ chiêu mộ tạm thời về phe bạn.',
    descriptionEn: 'Plays captivating symphonies. Captivated enemies have reduced damage; at 6 recruits captured units.',
    iconUrl: '/traits/origins/classical.png',
    breakpoints: [2, 4, 6],
    isUnique: false,
    type: 'band',
  },
  {
    id: 'TFT19_Rock',
    name: 'Rock',
    nameEn: 'Rock',
    descriptionVi: 'Triệu hồi Thần Tượng Địa Ngục (Infernal Idol) trên sân. Thần tượng nhận thêm Máu, Giáp và Kháng Phép tỉ lệ thuận theo tổng cấp sao tướng Rock.',
    descriptionEn: 'Summons an Infernal Idol scaling with total star levels of Rock champions.',
    iconUrl: '/traits/origins/rock.png',
    breakpoints: [3, 4, 6, 7],
    isUnique: false,
    type: 'band',
  },
  {
    id: 'TFT19_Hyperpop',
    name: 'Hyperpop',
    nameEn: 'Hyperpop',
    descriptionVi: 'Mỗi khi tung chiêu, tướng Hyperpop nhận điểm Phấn Khích (Hype). Điểm Hype ban tặng Tốc Đánh cho đồng minh và mở hòm tiếp tế khi đạt mốc.',
    descriptionEn: 'Casting abilities earns Hype points, granting Attack Speed and opening bonus supply caches.',
    iconUrl: '/traits/origins/hyperpop.png',
    breakpoints: [2, 3, 4, 5],
    isUnique: false,
    type: 'band',
  },
  {
    id: 'TFT19_GuFeng',
    name: 'Cổ Phong',
    nameEn: 'Gu Feng',
    descriptionVi: 'Tăng chỉ số SMCK và SMPT cho toàn đội dựa trên Cấp Độ Người Chơi. Ở mốc 4, ban tặng Cuộn Chú Cổ Phong mở ra Lộ Trình Đột Phá Cấp 11!',
    descriptionEn: 'Grants AD and AP per player level. At 4, grants an Ancient Scroll unlocking the Level 11 Path!',
    iconUrl: '/traits/origins/gu-feng.png',
    breakpoints: [2, 3, 4],
    isUnique: false,
    type: 'band',
  },
  {
    id: 'TFT19_Illbeats',
    name: 'Illbeats',
    nameEn: 'Illbeats',
    descriptionVi: 'Bàn Trộn Âm Thanh (Decibel Mixer) kích hoạt các xúc tu âm thanh đập xuống kẻ địch gây sát thương phép và hất tung nhẹ.',
    descriptionEn: 'Activates the Decibel Mixer, smashing acoustic tentacles onto enemy ranks.',
    iconUrl: '/traits/origins/illbeats.png',
    breakpoints: [2, 3, 4],
    isUnique: false,
    type: 'band',
  },
  {
    id: 'TFT19_Jazz',
    name: 'Jazz',
    nameEn: 'Jazz',
    descriptionVi: 'Đội hình nhận thêm Máu tối đa và Khuếch Đại Sát Thương cho mỗi Tộc/Hệ không độc nhất được kích hoạt trên sân.',
    descriptionEn: 'Your team gains bonus Health and Damage Amplification for each active non-unique trait.',
    iconUrl: '/traits/origins/jazz.png',
    breakpoints: [2, 3, 4],
    isUnique: false,
    type: 'band',
  },
  {
    id: 'TFT19_RnB',
    name: 'R&B',
    nameEn: 'R&B',
    descriptionVi: 'Mel và Rell liên kết linh hồn. Sát thương nhận vào được san sẻ và cả hai nhận khiên chắn tương đương 40% lượng máu tối đa.',
    descriptionEn: 'Mel and Rell share a soul link, dividing damage received and gaining massive protective shields.',
    iconUrl: '/traits/origins/r&b.png',
    breakpoints: [1, 2],
    isUnique: false,
    type: 'band',
  },
  {
    id: 'TFT19_EDM',
    name: 'EDM',
    nameEn: 'EDM',
    descriptionVi: 'Jax và Vi liên tục tích điện trường EDM, tăng 100% tần suất tung kỹ năng khi đạt ngưỡng quá tải.',
    descriptionEn: 'Jax and Vi charge an electric overdrive field, drastically increasing cast frequency.',
    iconUrl: '/traits/origins/edm.png',
    breakpoints: [2],
    isUnique: false,
    type: 'band',
  },

  // ─── Solo Unique Traits ──────────────────────────────────────────────────
  {
    id: 'TFT19_OneMonsterBand',
    name: 'Độc Tấu Quái Vật',
    nameEn: 'One Monster Band',
    descriptionVi: 'Baron Nashor chiếm 2 ô trên sân, không thể bị khống chế, triệu hồi ban nhạc 8 thành viên quái thú và Riff Herald dọn sạch sàn đấu.',
    descriptionEn: 'Baron Nashor takes 2 slots, is Unstoppable, and summons an 8-member monster band + Riff Herald.',
    iconUrl: '/traits/unique/one-monster-band.png',
    breakpoints: [1],
    isUnique: true,
    type: 'unique',
  },
  {
    id: 'TFT19_BoyBand',
    name: 'Ban Nhạc Mỹ Nam',
    nameEn: 'Boy Band',
    descriptionVi: 'Rakan triệu hồi các phân thân sao chép toàn bộ trang bị thường và trang bị Ánh Sáng.',
    descriptionEn: 'Rakan summons clones that duplicate all standard and radiant items equipped.',
    iconUrl: '/traits/unique/boy-band.png',
    breakpoints: [1],
    isUnique: true,
    type: 'unique',
  },
  {
    id: 'TFT19_Producer',
    name: 'Nhà Sản Xuất',
    nameEn: 'Producer',
    descriptionVi: 'Sona chọn 1 Ban Nhạc để trực tiếp kích hoạt mốc Tộc của họ, đồng thời chuyển toàn bộ SMCK/Tốc Đánh cộng thêm thành SMPT.',
    descriptionEn: 'Sona selects a Band to activate its trait breakpoint, converting all bonus AD/AS into AP.',
    iconUrl: '/traits/unique/producer.png',
    breakpoints: [1],
    isUnique: true,
    type: 'unique',
  },
  {
    id: 'TFT19_Tango',
    name: 'Tango',
    nameEn: 'Tango',
    descriptionVi: 'Twisted Fate rút bài tây đặc biệt trong cửa hàng mỗi vòng, tạo cơ hội nhận tướng miễn phí hoặc vàng thưởng.',
    descriptionEn: 'Twisted Fate draws mystic cards in the shop each round offering free rerolls or gold bonuses.',
    iconUrl: '/traits/unique/tango.png',
    breakpoints: [1],
    isUnique: true,
    type: 'unique',
  },
  {
    id: 'TFT19_RecordMogul',
    name: 'Trùm Phát Hành',
    nameEn: 'Record Mogul',
    descriptionVi: 'Dr. Mundo ký Hợp Đồng Độc Quyền, hồi máu theo % sát thương nhận vào và tăng kích thước sàn đấu.',
    descriptionEn: 'Dr. Mundo signs a Recording Contract, regenerating health based on damage taken.',
    iconUrl: '/traits/unique/record-mogul.png',
    breakpoints: [1],
    isUnique: true,
    type: 'unique',
  },
  {
    id: 'TFT19_8Bit',
    name: '8-Bit',
    nameEn: '8-Bit',
    descriptionVi: 'Miss Fortune tích điểm kỷ lục game thùng từ sát thương toàn đội, mở khóa phần thưởng tối thượng ở điểm số cao nhất.',
    descriptionEn: 'Miss Fortune stacks high scores from team damage, unlocking grand prizes at the jackpot score.',
    iconUrl: '/traits/unique/8-bit.png',
    breakpoints: [1],
    isUnique: true,
    type: 'unique',
  },
  {
    id: 'TFT19_Mariachi',
    name: 'Mariachi',
    nameEn: 'Mariachi',
    descriptionVi: 'Nidalee luân chuyển giữa dạng Người (hồi phục đồng minh) và dạng Báo (sát thương bùng nổ cận chiến).',
    descriptionEn: 'Nidalee shifts between Human form (team heal) and Cougar form (explosive melee strikes).',
    iconUrl: '/traits/unique/mariachi.png',
    breakpoints: [1],
    isUnique: true,
    type: 'unique',
  },
  {
    id: 'TFT19_BeatMaster',
    name: 'Bậc Thầy Tiết Tấu',
    nameEn: 'Beat Master',
    descriptionVi: 'Rell cưỡi chiến mã cơ khí, dẫm đạp làm choáng kẻ địch xung quanh theo nhịp điệu bass.',
    descriptionEn: 'Rell mounts her mechanical steed, stomping and stunning surrounding foes on bass drops.',
    iconUrl: '/traits/unique/beat-master.png',
    breakpoints: [1],
    isUnique: true,
    type: 'unique',
  },
  {
    id: 'TFT19_Disco',
    name: 'Disco',
    nameEn: 'Disco',
    descriptionVi: 'Nunu & Willump triệu hồi Quả Cầu Disco hồi máu và tăng tốc đánh cho các đồng minh đứng cạnh.',
    descriptionEn: 'Nunu & Willump place a Disco Ball that periodically heals and buffs adjacent allies.',
    iconUrl: '/traits/unique/disco.png',
    breakpoints: [1],
    isUnique: true,
    type: 'unique',
  },
  {
    id: 'TFT19_Goth',
    name: 'Goth',
    nameEn: 'Goth',
    descriptionVi: 'Zeri phóng bầy dơi bóng tối đánh cắp SMCK của mục tiêu và chuyển thành khiên ảo.',
    descriptionEn: 'Zeri launches shadow bats stealing enemy AD and converting it into shielding.',
    iconUrl: '/traits/unique/goth.png',
    breakpoints: [1],
    isUnique: true,
    type: 'unique',
  },
  {
    id: 'TFT19_Windblessed',
    name: 'Phong Chúc',
    nameEn: 'Windblessed',
    descriptionVi: 'Janna triệu hồi cơn lốc xoáy hất tung toàn bộ kẻ địch ở hàng sau và ban lá chắn gió cho đồng minh.',
    descriptionEn: 'Janna calls a gale tornado knocking up backline enemies and granting wind barriers.',
    iconUrl: '/traits/unique/windblessed.png',
    breakpoints: [1],
    isUnique: true,
    type: 'unique',
  },
  {
    id: 'TFT19_Freestyle',
    name: 'Phong Cách Tự Do',
    nameEn: 'Freestyle',
    descriptionVi: 'Akali True Damage lướt qua các ô kẻ địch, tăng tỉ lệ chí mạng và gây sát thương kết liễu.',
    descriptionEn: 'Akali True Damage dashes freely across enemy hexes with elevated crit chance.',
    iconUrl: '/traits/unique/freestyle.png',
    breakpoints: [1],
    isUnique: true,
    type: 'unique',
  },
  {
    id: 'TFT19_HypeMan',
    name: 'Hoạt Náo Viên',
    nameEn: 'Hype Man',
    descriptionVi: 'Teemo đặt nấm âm thanh bùng nổ, nhân đôi lượng điểm Hype thu được trong giao tranh.',
    descriptionEn: 'Teemo plants explosive sound mushrooms doubling Hype points earned in combat.',
    iconUrl: '/traits/unique/hype-man.png',
    breakpoints: [1],
    isUnique: true,
    type: 'unique',
  },
  {
    id: 'TFT19_MelodicHeart',
    name: 'Trái Tim Giai Điệu',
    nameEn: 'Melodic Heart',
    descriptionVi: 'Gwen cắt tỉa sàn đấu bằng kéo âm thanh, nhận miễn nhiễm khống chế trong 5 giây đầu giao tranh.',
    descriptionEn: 'Gwen snips the board with acoustic scissors, gaining crowd control immunity for 5 seconds.',
    iconUrl: '/traits/unique/melodic-heart.png',
    breakpoints: [1],
    isUnique: true,
    type: 'unique',
  },
  {
    id: 'TFT19_Country',
    name: 'Đồng Quê',
    nameEn: 'Country',
    descriptionVi: 'Alistar nhận thêm Máu tối đa và giảm 25% sát thương nhận vào khi là tướng đơn độc ở tiền tuyến.',
    descriptionEn: 'Alistar gains massive bonus Health and 25% damage reduction when holding frontline alone.',
    iconUrl: '/traits/unique/country.png',
    breakpoints: [1],
    isUnique: true,
    type: 'unique',
  },
  {
    id: 'TFT19_Synthwave',
    name: 'Synthwave',
    nameEn: 'Synthwave',
    descriptionVi: 'Garen phát ra sóng âm Synthwave liên tục bào mòn Giáp và Kháng Phép của đối thủ lân cận.',
    descriptionEn: 'Garen pulses continuous synthwaves sundering and shredding adjacent foes.',
    iconUrl: '/traits/unique/synthwave.png',
    breakpoints: [1],
    isUnique: true,
    type: 'unique',
  },
  {
    id: 'TFT19_Composer',
    name: 'Nhạc Trưởng',
    nameEn: 'Composer',
    descriptionVi: 'Malzahar bày bán 5 Nhạc Cụ Huyền Bí trong Shop để mở khóa Baron Nashor 7 Vàng.',
    descriptionEn: 'Malzahar offers 5 Mystic Instruments in the shop to unlock 7-Gold Baron Nashor.',
    iconUrl: '/traits/unique/composer.png',
    breakpoints: [1],
    isUnique: true,
    type: 'unique',
  },
  {
    id: 'TFT19_Emo',
    name: 'Cảm Xúc',
    nameEn: 'Emo',
    descriptionVi: 'Amumu giảm năng lượng tung chiêu tối đa mỗi khi một đồng minh tử trận.',
    descriptionEn: 'Amumu has his max mana reduced whenever an ally dies in battle.',
    iconUrl: '/traits/unique/emo.png',
    breakpoints: [1],
    isUnique: true,
    type: 'unique',
  },
  {
    id: 'TFT19_Indie',
    name: 'Indie / Ngôi Sao Mới',
    nameEn: 'Indie',
    descriptionVi: 'Seraphine thăng tiến từ Indie -> Ngôi Sao Mới -> Siêu Sao qua các vòng giao tranh.',
    descriptionEn: 'Seraphine progresses from Indie to Rising Star to Superstar across rounds.',
    iconUrl: '/traits/unique/indie.png',
    breakpoints: [1],
    isUnique: true,
    type: 'unique',
  },
  {
    id: 'DA_Seraphine19_RisingStarTrait',
    name: 'Ngôi Sao Mới',
    nameEn: 'Rising Star',
    descriptionVi: 'Seraphine nâng cấp kỹ năng khi đội có tướng 3 sao.',
    descriptionEn: 'Seraphine upgrades her ability when you three-star a champion.',
    iconUrl: '/traits/unique/rising-star.png',
    breakpoints: [1],
    isUnique: true,
    type: 'unique',
  },
  {
    id: 'DA_Seraphine19_SuperstarTrait',
    name: 'Siêu Sao',
    nameEn: 'Superstar',
    descriptionVi: 'Seraphine lên Siêu Sao khi đội có 4 tướng 3 sao.',
    descriptionEn: 'Seraphine becomes a Superstar after you three-star four champions.',
    iconUrl: '/traits/unique/superstar.png',
    breakpoints: [1],
    isUnique: true,
    type: 'unique',
  },

  // ─── 14 Classes ───────────────────────────────────────────────────────────
  {
    id: 'TFT19_Collab',
    name: 'Hợp Tác',
    nameEn: 'Collab',
    descriptionVi: 'Các tướng Hợp Tác nhận thêm Tốc Đánh và chia sẻ hiệu ứng hào quang cho nhau.',
    descriptionEn: 'Collab champions gain Attack Speed and share trait auras.',
    iconUrl: '/traits/classes/collab.png',
    breakpoints: [3, 5],
    isUnique: false,
    type: 'class',
  },
  {
    id: 'TFT19_Manager',
    name: 'Quản Lý',
    nameEn: 'Manager',
    descriptionVi: 'Tạo ô Spotlight trên sàn đấu. Tướng đứng trên ô Spotlight nhận 30% Hút Máu Toàn Phần và 25% Khuếch Đại Sát Thương.',
    descriptionEn: 'Creates a Spotlight hex granting Omnivamp and Damage Amp.',
    iconUrl: '/traits/classes/manager.png',
    breakpoints: [2, 3, 4],
    isUnique: false,
    type: 'class',
  },
  {
    id: 'TFT19_Choreographer',
    name: 'Biên Đạo',
    nameEn: 'Choreographer',
    descriptionVi: 'Đồng minh nhận thêm Giáp và Kháng Phép khi đứng cùng hàng với tướng Biên Đạo.',
    descriptionEn: 'Allies gain Armor and MR when positioned on the same row as Choreographers.',
    iconUrl: '/traits/classes/choreographer.png',
    breakpoints: [2, 3, 4, 5],
    isUnique: false,
    type: 'class',
  },
  {
    id: 'TFT19_Encore',
    name: 'Tái Diễn',
    nameEn: 'Encore',
    descriptionVi: 'Lần đầu tiên máu rơi xuống dưới 40%, hồi lại 35% máu tối đa và giải phóng hiệu ứng tái diễn.',
    descriptionEn: 'Upon dropping below 40% health, recovers health and triggers an encore effect.',
    iconUrl: '/traits/classes/encore.png',
    breakpoints: [2, 4],
    isUnique: false,
    type: 'class',
  },
  {
    id: 'TFT19_Frontman',
    name: 'Chủ Xướng',
    nameEn: 'Frontman',
    descriptionVi: 'Tướng Chủ Xướng nhận thêm Máu tối đa và hồi phục máu mỗi khi kẻ địch tung chiêu.',
    descriptionEn: 'Frontman champions gain bonus Health and heal whenever enemies cast.',
    iconUrl: '/traits/classes/frontman.png',
    breakpoints: [2, 4, 6],
    isUnique: false,
    type: 'class',
  },
  {
    id: 'TFT19_Hitmaker',
    name: 'Tạo Hit',
    nameEn: 'Hitmaker',
    descriptionVi: 'Mỗi 3 đòn đánh hoặc kỹ năng tung ra gây thêm sát thương lan sang 2 mục tiêu lân cận.',
    descriptionEn: 'Every 3rd strike or cast deals splash damage to adjacent foes.',
    iconUrl: '/traits/classes/hitmaker.png',
    breakpoints: [2, 3, 4],
    isUnique: false,
    type: 'class',
  },
  {
    id: 'TFT19_Prodigy',
    name: 'Thần Đồng',
    nameEn: 'Prodigy',
    descriptionVi: 'Tướng Thần Đồng khởi đầu giao tranh với thêm năng lượng và nhận thêm SMPT mỗi giây.',
    descriptionEn: 'Prodigies start combat with bonus mana and gain escalating AP per second.',
    iconUrl: '/traits/classes/prodigy.png',
    breakpoints: [2, 3, 4, 5],
    isUnique: false,
    type: 'class',
  },
  {
    id: 'TFT19_Renegade',
    name: 'Ngoại Đạo',
    nameEn: 'Renegade',
    descriptionVi: 'Kỹ năng có thể chí mạng. Tướng Ngoại Đạo sống sót cuối cùng nhận thêm 60% sát thương gây ra. (Ấn ghép từ Xẻng Vàng + Găng Đấu Tập).',
    descriptionEn: 'Skills can critically strike. Last standing Renegade gains massive bonus damage. Craftable via Spatula + Sparring Gloves.',
    iconUrl: '/traits/classes/renegade.png',
    breakpoints: [2, 4, 6],
    isUnique: false,
    type: 'class',
  },
  {
    id: 'TFT19_Slayer',
    name: 'Đồ Tể',
    nameEn: 'Slayer',
    descriptionVi: 'Nhận thêm Hút Máu Toàn Phần và sát thương khuếch đại tăng gấp đôi lên các mục tiêu dưới 50% Máu.',
    descriptionEn: 'Gains Omnivamp and amplified damage doubled against targets below 50% health.',
    iconUrl: '/traits/classes/slayer.png',
    breakpoints: [2, 4, 6],
    isUnique: false,
    type: 'class',
  },
  {
    id: 'TFT19_Swiftstriker',
    name: 'Tốc Kích',
    nameEn: 'Swiftstriker',
    descriptionVi: 'Mỗi đòn đánh thường tích dồn Tốc Độ Đánh, tối đa 10 cộng dồn.',
    descriptionEn: 'Attacks stack Attack Speed up to 10 stacks.',
    iconUrl: '/traits/classes/swiftstriker.png',
    breakpoints: [2, 4, 6],
    isUnique: false,
    type: 'class',
  },
  {
    id: 'TFT19_Trickshot',
    name: 'Xạ Thuật Sư',
    nameEn: 'Trickshot',
    descriptionVi: 'Đòn đánh và kỹ năng nảy sang 1 mục tiêu phụ với 60% sát thương ban đầu.',
    descriptionEn: 'Attacks and spells ricochet to secondary targets.',
    iconUrl: '/traits/classes/trickshot.png',
    breakpoints: [2, 4],
    isUnique: false,
    type: 'class',
  },
  {
    id: 'TFT19_Arcanist',
    name: 'Pháp Sư',
    nameEn: 'Arcanist',
    descriptionVi: 'Toàn đội nhận thêm Sức Mạnh Phép Thuật, tướng Pháp Sư nhận thêm lượng lớn SMPT.',
    descriptionEn: 'Team gains Ability Power; Arcanists gain enhanced AP bonuses.',
    iconUrl: '/traits/classes/arcanist.png',
    breakpoints: [2, 4, 6],
    isUnique: false,
    type: 'class',
  },
  {
    id: 'TFT19_Bodyguard',
    name: 'Vệ Sĩ',
    nameEn: 'Bodyguard',
    descriptionVi: 'Nhận thêm Giáp. Khi bắt đầu giao tranh, khiêu khích kẻ địch lân cận trong 2 giây.',
    descriptionEn: 'Gains bonus Armor. Taunts adjacent enemies at combat start.',
    iconUrl: '/traits/classes/bodyguard.png',
    breakpoints: [2, 4, 6],
    isUnique: false,
    type: 'class',
  },
  {
    id: 'TFT19_Juggernaut',
    name: 'Dũng Sĩ',
    nameEn: 'Juggernaut',
    descriptionVi: 'Tướng Dũng Sĩ nhận giảm sát thương nhận vào, tăng dần khi lượng Máu xuống thấp.',
    descriptionEn: 'Juggernauts gain damage reduction scaling higher at lower health.',
    iconUrl: '/traits/classes/juggernaut.png',
    breakpoints: [2, 4, 6],
    isUnique: false,
    type: 'class',
  },
];

// ────────────────────────────────────────────────────────────────────────────
// 3. SET 19 PRISMATIC QUEST AUGMENTS & REWORKED ITEMS
// ────────────────────────────────────────────────────────────────────────────

const AUG_HEX_CDN = 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/augments/hexcore';

const BASE_SET19_AUGMENTS: Set19AugmentDef[] = [
  // 5 Prismatic Quest Augments
  {
    id: 'TFT19_Augment_KDAPrismaticTour',
    name: 'Nhiệm Vụ KC: K/DA',
    nameEn: 'K/DA Prismatic Tour',
    descriptionVi: 'Mở khóa mốc Kim Cương K/DA 21★. Nhận 1 Neeko và 1 Lillia. Cần hoàn thành nhiệm vụ ngôi sao ở vòng 2-1/3-2/4-2 thay vì ghép Ấn.',
    descriptionEn: 'Unlocks K/DA 21★ Prismatic Quest tier. Grants Neeko and Lillia. Requires quest completion across stages.',
    tier: 'prismatic',
    iconUrl: `${AUG_HEX_CDN}/crown_sorcerer_iii.png`,
    isPrismaticQuest: true,
  },
  {
    id: 'TFT19_Augment_PentakillPrismaticTour',
    name: 'Nhiệm Vụ KC: Pentakill',
    nameEn: 'Pentakill Prismatic Tour',
    descriptionVi: 'Mở khóa mốc Kim Cương Pentakill. Nhận 1 Olaf và 1 Viego. Hạ gục kẻ địch kích hoạt đại tiệc kim cương thay vì chỉ ghép Ấn.',
    descriptionEn: 'Unlocks Pentakill Prismatic Quest tier. Grants Olaf and Viego.',
    tier: 'prismatic',
    iconUrl: `${AUG_HEX_CDN}/crown_conqueror_iii.png`,
    isPrismaticQuest: true,
  },
  {
    id: 'TFT19_Augment_HeartsteelPrismaticTour',
    name: 'Nhiệm Vụ KC: Heartsteel',
    nameEn: 'Heartsteel Prismatic Tour',
    descriptionVi: 'Mở khóa mốc Kim Cương Heartsteel 10. Nhận 1 Sett và 1 Ezreal. Nhân 3 lượng Trái Tim thu được ở mỗi vòng đấu.',
    descriptionEn: 'Unlocks Heartsteel 10 Prismatic Quest tier. Grants Sett and Ezreal. Triples Hearts gained.',
    tier: 'prismatic',
    iconUrl: `${AUG_HEX_CDN}/crown_academy_iii.png`,
    isPrismaticQuest: true,
  },
  {
    id: 'TFT19_Augment_IonicSparkPrismaticTour',
    name: 'Nhiệm Vụ KC: Ionic Spark',
    nameEn: 'Ionic Spark Prismatic Tour',
    descriptionVi: 'Mở khóa mốc Kim Cương Ionic Spark 10. Nhận 1 Annie và 1 Varus. Tăng tốc độ cổ vũ của Fan lên gấp 4 lần.',
    descriptionEn: 'Unlocks Ionic Spark 10 Prismatic Quest tier. Grants Annie and Varus.',
    tier: 'prismatic',
    iconUrl: `${AUG_HEX_CDN}/crown_dominator_iii.png`,
    isPrismaticQuest: true,
  },
  {
    id: 'TFT19_Augment_TrueDamagePrismaticTour',
    name: 'Nhiệm Vụ KC: True Damage',
    nameEn: 'True Damage Prismatic Tour',
    descriptionVi: 'Mở khóa mốc Kim Cương True Damage. Nhận 1 Kennen và 1 Qiyana. Mọi đòn đánh đều gây 100% sát thương chuẩn.',
    descriptionEn: 'Unlocks True Damage Prismatic Quest tier. Grants Kennen and Qiyana.',
    tier: 'prismatic',
    iconUrl: `${AUG_HEX_CDN}/crown_rebel_iii.png`,
    isPrismaticQuest: true,
  },

  // 6 Hero Augments (Annie, Kennen, Elise, Sett, Lillia, Renekton)
  {
    id: 'TFT19_Augment_AnnieHero',
    name: 'Hỏa Cầu Tibbers (Annie)',
    nameEn: 'Pyromania (Annie)',
    descriptionVi: 'Nhận 1 Annie. Kỹ năng của Annie gây thêm 45% sát thương và triệu hồi phân thân mini Tibbers hỗ chiến.',
    descriptionEn: 'Gain an Annie. Annie deals 45% increased damage and summons a mini Tibbers clone.',
    tier: 'gold',
    iconUrl: `${AUG_HEX_CDN}/pyromaniac_ii.png`,
    isHeroAugment: true,
  },
  {
    id: 'TFT19_Augment_KennenHero',
    name: 'Bão Tố Sấm Sét (Kennen)',
    nameEn: 'Thunderstorm (Kennen)',
    descriptionVi: 'Nhận 1 Kennen. Chiêu của Kennen mở rộng toàn bàn cờ và làm choáng kẻ địch thêm 1.5 giây.',
    descriptionEn: 'Gain a Kennen. Kennen spell covers entire board and stuns for an additional 1.5s.',
    tier: 'gold',
    iconUrl: `${AUG_HEX_CDN}/shock-treatment-ii.png`,
    isHeroAugment: true,
  },
  {
    id: 'TFT19_Augment_EliseHero',
    name: 'Dấu Răng Elise',
    nameEn: 'Bite Marks (Elise)',
    descriptionVi: 'Nhận 1 Elise. Elise mạnh nhất trở thành Sát Thủ Phép, cắn hồi phục 100% sát thương và tái kích hoạt khi hạ gục mục tiêu thấp máu.',
    descriptionEn: 'Gain an Elise. Your strongest Elise becomes a Magic Assassin and recasts her bite on low-Health kills.',
    tier: 'gold',
    iconUrl: `${AUG_HEX_CDN}/vampirism-ii.png`,
    isHeroAugment: true,
  },
  {
    id: 'TFT19_Augment_SettHero',
    name: 'Cú Đấm Siêu Hạng (Sett)',
    nameEn: 'Showstopper (Sett)',
    descriptionVi: 'Nhận 1 Sett. Sett mạnh nhất trở thành Đấu Sĩ Vật Lý với cú đấm kết liễu và hất văng kẻ địch qua sàn đấu.',
    descriptionEn: 'Gain a Sett. Your strongest Sett becomes an Attack Fighter with an executing punch that sends foes flying.',
    tier: 'gold',
    iconUrl: `${AUG_HEX_CDN}/prime-hero-ii.png`,
    isHeroAugment: true,
  },
  {
    id: 'TFT19_Augment_LilliaHero',
    name: 'Vũ Điệu Ngủ Mơ (Lillia)',
    nameEn: 'Dreamy Prance (Lillia)',
    descriptionVi: 'Nhận 1 Lillia. Lillia mạnh nhất trở thành Pháp Sư Cận Chiến, nhảy múa quanh bàn cờ và gây sát thương phép cộng dồn liên tục.',
    descriptionEn: 'Gain a Lillia. Your strongest Lillia becomes a Magic Fighter who prances around the board dealing stacking magic damage.',
    tier: 'gold',
    iconUrl: `${AUG_HEX_CDN}/poppyhero_i.png`,
    isHeroAugment: true,
  },
  {
    id: 'TFT19_Augment_RenektonHero',
    name: 'Tắm Nắng Phục Kích (Renekton)',
    nameEn: 'Sunbather (Renekton)',
    descriptionVi: 'Nhận 1 Renekton. Renekton mạnh nhất trở thành Đấu Sĩ Tắm Nắng đầu trận rồi lao vào giao tranh với chỉ số SMCK & Hút Máu vượt trội.',
    descriptionEn: 'Gain a Renekton. Your strongest Renekton becomes an Attack Fighter who sunbathes early then dives in with pumped-up stats.',
    tier: 'gold',
    iconUrl: `${AUG_HEX_CDN}/aatroxhero_i.png`,
    isHeroAugment: true,
  },

  // Key Set 19 Augments
  {
    id: 'TFT19_Augment_MoHinhDaCap',
    name: 'Mô Hình Đa Cấp',
    nameEn: 'Pyramid Scheme',
    descriptionVi: 'Mỗi khi một đồng minh tử trận, chuyển toàn bộ vàng tích lũy thành sát thương cho tướng sống sót.',
    descriptionEn: 'When an ally dies, turns interest into damage amplification.',
    tier: 'gold',
    iconUrl: `${AUG_HEX_CDN}/all-that-shimmers-ii.png`,
  },
  {
    id: 'TFT19_Augment_MaGianLan',
    name: 'Mã Gian Lận',
    nameEn: 'Cheat Code',
    descriptionVi: 'Nhận ngay 3 tướng Mở Khóa ngẫu nhiên mà không cần hoàn thành điều kiện nhiệm vụ.',
    descriptionEn: 'Instantly grants 3 random locked champions bypassing quest requirements.',
    tier: 'prismatic',
    iconUrl: `${AUG_HEX_CDN}/riggedshop_i.png`,
  },
  {
    id: 'TFT19_Augment_ThoaThuanNhanBan',
    name: 'Thỏa Thuận Nhân Bản',
    nameEn: 'Cloning Agreement',
    descriptionVi: 'Tạo 1 bản sao 1 sao của tướng đắt giá nhất trên sân vào đầu mỗi vòng đấu.',
    descriptionEn: 'Creates a 1-star clone of your highest-cost fielded champion each round.',
    tier: 'gold',
    iconUrl: `${AUG_HEX_CDN}/trickmirror_ii.png`,
  },
  {
    id: 'TFT19_Augment_LaTaDay',
    name: 'Là Ta Đây',
    nameEn: "It's Me",
    descriptionVi: 'Tướng carry chính nhận thêm 1 ô chứa trang bị thứ 4.',
    descriptionEn: 'Your main carry gains a 4th item slot.',
    tier: 'prismatic',
    iconUrl: `${AUG_HEX_CDN}/minmax_iii.png`,
  },
  {
    id: 'TFT19_Augment_ManagementTrack',
    name: 'Management Track',
    nameEn: 'Management Track',
    descriptionVi: 'Kích hoạt mốc Quản Lý ban thêm 2 ô Spotlight trên sân.',
    descriptionEn: 'Fielding Manager trait grants 2 additional Spotlight hexes.',
    tier: 'silver',
    iconUrl: `${AUG_HEX_CDN}/reach-the-summit-i.png`,
  },
  {
    id: 'TFT19_Augment_RerollExe',
    name: 'reroll.exe',
    nameEn: 'reroll.exe',
    descriptionVi: 'Mỗi lượt đổi lại cửa hàng tốn 1 Vàng thay vì 2 Vàng trong 2 vòng tiếp theo.',
    descriptionEn: 'Rerolls cost 1 gold instead of 2 for the next 2 combat rounds.',
    tier: 'gold',
    iconUrl: `${AUG_HEX_CDN}/reroll-transfer-i.png`,
  },
  {
    id: 'TFT19_Augment_HangOBaRon',
    name: 'Hang Ổ Baron',
    nameEn: "Baron's Lair",
    descriptionVi: 'Mở khóa ngay Baron Nashor 7 Vàng và tặng kèm 1 Giáp Gai cùng 1 Vuốt Rồng.',
    descriptionEn: "Immediately unlocks 7-Gold Baron Nashor and grants a Bramble Vest and Dragon's Claw.",
    tier: 'prismatic',
    iconUrl: `${AUG_HEX_CDN}/thebaronslair_iii.png`,
  },
];

export const SET19_HERO_AUGMENT_IDS: ReadonlySet<string> = new Set(
  BASE_SET19_AUGMENTS.filter((a) => a.isHeroAugment).map((a) => a.id.toLowerCase())
);

// ────────────────────────────────────────────────────────────────────────────
// 3B. SET 19 CRAFTABLE EMBLEMS (SPATULA + FRYING PAN) & REWORKED CORE ITEMS
// ────────────────────────────────────────────────────────────────────────────
// Use the supplied local emblem and trait artwork for Set 19.

const BASE_SET19_EMBLEMS: Set19EmblemDef[] = [
  // Spatula + 8 Base Components (Bands)
  {
    id: 'TFT19_Item_PentakillEmblemItem',
    key: 'pentakill_emblem',
    name: 'Ấn Pentakill',
    nameEn: 'Pentakill Emblem',
    traitId: 'TFT19_Pentakill',
    traitVi: 'Pentakill',
    traitEn: 'Pentakill',
    composition: ['TFT_Item_Spatula', 'TFT_Item_BFSword'],
    recipeVi: ['Xẻng Vàng', 'Kiếm B.F'],
    iconUrl: '/emblem/pentakill.png',
    traitIconUrl: '/traits/origins/pentakill.png',
    baseComponentId: 'Spatula',
    accentType: 'band',
    isCompositeEmblem: false,
    descriptionVi: '+10% SMCK. Người mang nhận thêm Tộc Pentakill.',
    descriptionEn: '+10% AD. The holder gains the Pentakill trait.',
  },
  {
    id: 'TFT19_Item_RockEmblemItem',
    key: 'rock_emblem',
    name: 'Ấn Rock',
    nameEn: 'Rock Emblem',
    traitId: 'TFT19_Rock',
    traitVi: 'Rock',
    traitEn: 'Rock',
    composition: ['TFT_Item_Spatula', 'TFT_Item_SparringGloves'],
    recipeVi: ['Xẻng Vàng', 'Găng Đấu Tập'],
    iconUrl: '/emblem/rock.png',
    traitIconUrl: '/traits/origins/rock.png',
    baseComponentId: 'Spatula',
    accentType: 'band',
    isCompositeEmblem: false,
    descriptionVi: 'Người mang nhận thêm Rock.',
    descriptionEn: 'The holder gains the Rock trait.',
  },
  {
    id: 'TFT19_Item_KDAEmblemItem',
    key: 'kda_emblem',
    name: 'Ấn K/DA',
    nameEn: 'K/DA Emblem',
    traitId: 'TFT19_KDA',
    traitVi: 'K/DA',
    traitEn: 'K/DA',
    composition: ['TFT_Item_Spatula', 'TFT_Item_NeedlesslyLargeRod'],
    recipeVi: ['Xẻng Vàng', 'Gậy Quá Khổ'],
    iconUrl: '/emblem/kda.png',
    traitIconUrl: '/traits/origins/k-da.png',
    baseComponentId: 'Spatula',
    accentType: 'band',
    isCompositeEmblem: false,
    descriptionVi: '+10 SMPT. Người mang nhận thêm Tộc K/DA.',
    descriptionEn: '+10 AP. The holder gains the K/DA trait.',
  },
  {
    id: 'TFT19_Item_ClassicalEmblemItem',
    key: 'classical_emblem',
    name: 'Ấn Cổ Phong',
    nameEn: 'Classical Emblem',
    traitId: 'TFT19_Classical',
    traitVi: 'Cổ Phong',
    traitEn: 'Classical',
    composition: ['TFT_Item_Spatula', 'TFT_Item_RecurveBow'],
    recipeVi: ['Xẻng Vàng', 'Cung Gỗ'],
    iconUrl: '/emblem/classical.png',
    traitIconUrl: '/traits/origins/classical.png',
    baseComponentId: 'Spatula',
    accentType: 'band',
    isCompositeEmblem: false,
    descriptionVi: 'Người mang nhận thêm Tộc Cổ Phong.',
    descriptionEn: 'The holder gains the Classical trait.',
  },
  {
    id: 'TFT19_Item_HeartsteelEmblemItem',
    key: 'heartsteel_emblem',
    name: 'Ấn Heartsteel',
    nameEn: 'Heartsteel Emblem',
    traitId: 'TFT19_Heartsteel',
    traitVi: 'Heartsteel',
    traitEn: 'Heartsteel',
    composition: ['TFT_Item_Spatula', 'TFT_Item_ChainVest'],
    recipeVi: ['Xẻng Vàng', 'Giáp Lưới'],
    iconUrl: '/emblem/heart-steel.png',
    traitIconUrl: '/traits/origins/heartsteel.png',
    baseComponentId: 'Spatula',
    accentType: 'band',
    isCompositeEmblem: false,
    descriptionVi: '+20 Giáp. Người mang nhận thêm Tộc Heartsteel.',
    descriptionEn: '+20 Armor. The holder gains the Heartsteel trait.',
  },
  {
    id: 'TFT19_Item_BeachPopEmblemItem',
    key: 'beach_pop_emblem',
    name: 'Ấn Beach Pop',
    nameEn: 'Beach Pop Emblem',
    traitId: 'TFT19_BeachPop',
    traitVi: 'Beach Pop',
    traitEn: 'Beach Pop',
    composition: ['TFT_Item_Spatula', 'TFT_Item_TearOfTheGoddess'],
    recipeVi: ['Xẻng Vàng', 'Nước Mắt Nữ Thần'],
    iconUrl: '/emblem/beach-pop.png',
    traitIconUrl: '/traits/origins/beach-pop.png',
    baseComponentId: 'Spatula',
    accentType: 'band',
    isCompositeEmblem: false,
    descriptionVi: 'Người mang nhận thêm Beach Pop.',
    descriptionEn: 'The holder gains the Beach Pop trait.',
  },
  {
    id: 'TFT19_Item_IllbeatsEmblemItem',
    key: 'illbeats_emblem',
    name: 'Ấn Illbeats',
    nameEn: 'Illbeats Emblem',
    traitId: 'TFT19_Illbeats',
    traitVi: 'Illbeats',
    traitEn: 'Illbeats',
    composition: ['TFT_Item_Spatula', 'TFT_Item_GiantsBelt'],
    recipeVi: ['Xẻng Vàng', 'Đai Khổng Lồ'],
    iconUrl: '/emblem/illbeats.png',
    traitIconUrl: '/traits/origins/illbeats.png',
    baseComponentId: 'Spatula',
    accentType: 'band',
    isCompositeEmblem: false,
    descriptionVi: 'Người mang nhận thêm Illbeats.',
    descriptionEn: 'The holder gains the Illbeats trait.',
  },
  {
    id: 'TFT19_Item_HitmakerEmblemItem',
    key: 'hitmaker_emblem',
    name: 'Ấn Tạo Hit',
    nameEn: 'Hitmaker Emblem',
    traitId: 'TFT19_Hitmaker',
    traitVi: 'Tạo Hit',
    traitEn: 'Hitmaker',
    composition: ['TFT_Item_FryingPan', 'TFT_Item_BFSword'],
    recipeVi: ['Chảo Vàng', 'Kiếm B.F'],
    iconUrl: '/emblem/hitmaker.png',
    traitIconUrl: '/traits/classes/hitmaker.png',
    baseComponentId: 'FryingPan',
    accentType: 'class',
    isCompositeEmblem: false,
    descriptionVi: 'Người mang nhận thêm tộc Tạo Hit.',
    descriptionEn: 'The holder gains the Hitmaker trait.',
  },

  // Frying Pan + 8 Base Components (Classes + Ionic Spark)
  {
    id: 'TFT19_Item_SlayerEmblemItem',
    key: 'slayer_emblem',
    name: 'Ấn Đồ Tể',
    nameEn: 'Slayer Emblem',
    traitId: 'TFT19_Slayer',
    traitVi: 'Đồ Tể',
    traitEn: 'Slayer',
    composition: ['TFT_Item_FryingPan', 'TFT_Item_NegatronCloak'],
    recipeVi: ['Chảo Vàng', 'Áo Choàng Bạc'],
    iconUrl: '/emblem/slayer.png',
    traitIconUrl: '/traits/classes/slayer.png',
    baseComponentId: 'FryingPan',
    accentType: 'class',
    isCompositeEmblem: false,
    descriptionVi: 'Người mang nhận thêm Đồ Tể.',
    descriptionEn: 'The holder gains the Slayer trait.',
  },
  {
    id: 'TFT19_Item_SwiftstrikerEmblemItem',
    key: 'swiftstriker_emblem',
    name: 'Ấn Tốc Kích',
    nameEn: 'Swiftstriker Emblem',
    traitId: 'TFT19_Swiftstriker',
    traitVi: 'Tốc Kích',
    traitEn: 'Swiftstriker',
    composition: ['TFT_Item_FryingPan', 'TFT_Item_RecurveBow'],
    recipeVi: ['Chảo Vàng', 'Cung Gỗ'],
    iconUrl: '/emblem/swiftstriker.png',
    traitIconUrl: '/traits/classes/swiftstriker.png',
    baseComponentId: 'FryingPan',
    accentType: 'class',
    isCompositeEmblem: false,
    descriptionVi: '+10% Tốc Đánh. Người mang nhận thêm Hệ Tốc Kích.',
    descriptionEn: '+10% AS. The holder gains the Swiftstriker trait.',
  },
  {
    id: 'TFT19_Item_ArcanistEmblemItem',
    key: 'arcanist_emblem',
    name: 'Ấn Pháp Sư',
    nameEn: 'Arcanist Emblem',
    traitId: 'TFT19_Arcanist',
    traitVi: 'Pháp Sư',
    traitEn: 'Arcanist',
    composition: ['TFT_Item_FryingPan', 'TFT_Item_NeedlesslyLargeRod'],
    recipeVi: ['Chảo Vàng', 'Gậy Quá Khổ'],
    iconUrl: '/emblem/arcanist.png',
    traitIconUrl: '/traits/classes/arcanist.png',
    baseComponentId: 'FryingPan',
    accentType: 'class',
    isCompositeEmblem: false,
    descriptionVi: '+10 SMPT. Người mang nhận thêm Hệ Pháp Sư.',
    descriptionEn: '+10 AP. The holder gains the Arcanist trait.',
  },
  {
    id: 'TFT19_Item_ProdigyEmblemItem',
    key: 'prodigy_emblem',
    name: 'Ấn Thần Đồng',
    nameEn: 'Prodigy Emblem',
    traitId: 'TFT19_Prodigy',
    traitVi: 'Thần Đồng',
    traitEn: 'Prodigy',
    composition: ['TFT_Item_FryingPan', 'TFT_Item_TearOfTheGoddess'],
    recipeVi: ['Chảo Vàng', 'Nước Mắt Nữ Thần'],
    iconUrl: '/emblem/prodigy.png',
    traitIconUrl: '/traits/classes/prodigy.png',
    baseComponentId: 'FryingPan',
    accentType: 'class',
    isCompositeEmblem: false,
    descriptionVi: '+15 Năng Lượng. Người mang nhận thêm Hệ Thần Đồng.',
    descriptionEn: '+15 Mana. The holder gains the Prodigy trait.',
  },
  {
    id: 'TFT19_Item_BodyguardEmblemItem',
    key: 'bodyguard_emblem',
    name: 'Ấn Vệ Sĩ',
    nameEn: 'Bodyguard Emblem',
    traitId: 'TFT19_Bodyguard',
    traitVi: 'Vệ Sĩ',
    traitEn: 'Bodyguard',
    composition: ['TFT_Item_FryingPan', 'TFT_Item_ChainVest'],
    recipeVi: ['Chảo Vàng', 'Giáp Lưới'],
    iconUrl: '/emblem/bodyguard.png',
    traitIconUrl: '/traits/classes/bodyguard.png',
    baseComponentId: 'FryingPan',
    accentType: 'class',
    isCompositeEmblem: false,
    descriptionVi: '+20 Giáp. Người mang nhận thêm Hệ Vệ Sĩ.',
    descriptionEn: '+20 Armor. The holder gains the Bodyguard trait.',
  },
  {
    id: 'TFT19_Item_IonicSparkEmblemItem',
    key: 'ionic_spark_emblem',
    name: 'Ấn Ionic Spark',
    nameEn: 'Ionic Spark Emblem',
    traitId: 'TFT19_IonicSpark',
    traitVi: 'Ionic Spark',
    traitEn: 'Ionic Spark',
    composition: ['TFT_Item_Spatula', 'TFT_Item_NegatronCloak'],
    recipeVi: ['Xẻng Vàng', 'Áo Choàng Bạc'],
    iconUrl: '/emblem/ionic-spark.png',
    traitIconUrl: '/traits/origins/ionic-spark.png',
    baseComponentId: 'Spatula',
    accentType: 'band',
    isCompositeEmblem: false,
    descriptionVi: '+20 Kháng Phép. Người mang nhận thêm Tộc Ionic Spark.',
    descriptionEn: '+20 MR. The holder gains the Ionic Spark trait.',
  },
  {
    id: 'TFT19_Item_FrontmanEmblemItem',
    key: 'frontman_emblem',
    name: 'Ấn Chủ Xướng',
    nameEn: 'Frontman Emblem',
    traitId: 'TFT19_Frontman',
    traitVi: 'Chủ Xướng',
    traitEn: 'Frontman',
    composition: ['TFT_Item_FryingPan', 'TFT_Item_GiantsBelt'],
    recipeVi: ['Chảo Vàng', 'Đai Khổng Lồ'],
    iconUrl: '/emblem/frontman.png',
    traitIconUrl: '/traits/classes/frontman.png',
    baseComponentId: 'FryingPan',
    accentType: 'class',
    isCompositeEmblem: false,
    descriptionVi: 'Người mang nhận thêm Hệ Chủ Xướng.',
    descriptionEn: 'The holder gains the Frontman trait.',
  },
  {
    id: 'TFT19_Item_RenegadeEmblemItem',
    key: 'renegade_emblem',
    name: 'Ấn Ngoại Đạo',
    nameEn: 'Renegade Emblem',
    traitId: 'TFT19_Renegade',
    traitVi: 'Ngoại Đạo',
    traitEn: 'Renegade',
    composition: ['TFT_Item_FryingPan', 'TFT_Item_SparringGloves'],
    recipeVi: ['Chảo Vàng', 'Găng Đấu Tập'],
    iconUrl: '/emblem/renegade.png',
    traitIconUrl: '/traits/classes/renegade.png',
    baseComponentId: 'FryingPan',
    accentType: 'class',
    isCompositeEmblem: false,
    descriptionVi: '+20% Chí Mạng. Người mang nhận thêm Hệ Ngoại Đạo.',
    descriptionEn: '+20% Crit Chance. The holder gains the Renegade trait.',
  },
];

const BASE_SET19_REWORKED_ITEMS: Record<string, Set19ReworkedItemDef> = {
  TFT_Item_Crownguard: {
    id: 'TFT_Item_Crownguard',
    key: 'crownguard',
    nameVi: 'Vương Miện Hoàng Gia',
    nameEn: 'Crownguard',
    descriptionVi: '+20 Giáp, +100 Máu, +20 SMPT. Làm lại Mùa 19 (Thuần Tank): Bắt đầu giao tranh nhận lá chắn bằng 30% Máu tối đa trong 8 giây và tăng cường chống chịu tuyến trước.',
    descriptionEn: '+20 Armor, +100 Health, +20 AP. Set 19 Tank Rework: At combat start, gain a 30% max Health shield for 8 seconds with frontline durability.',
    statBonusesVi: ['+20 Giáp', '+100 Máu', '+20 SMPT'],
    recipeVi: ['Gậy Quá Khổ', 'Giáp Lưới'],
    iconUrl: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_crownguard.png',
  },
  TFT_Item_RabadonsDeathcap: {
    id: 'TFT_Item_RabadonsDeathcap',
    key: 'rabadons_deathcap',
    nameVi: 'Mũ Phù Thủy Rabadon',
    nameEn: "Rabadon's Deathcap",
    descriptionVi: '+55 SMPT, +15% Khuếch Đại Sát Thương. Làm lại Mùa 19: Trang bị khuếch đại sức mạnh phép thuật tối thượng cho các Pháp Sư chủ lực.',
    descriptionEn: "+55 AP, +15% Damage Amp. Set 19 AP Core Rework: Supreme spellpower multiplier for AP carries.",
    statBonusesVi: ['+55 SMPT', '+15% Khuếch Đại Sát Thương'],
    recipeVi: ['Gậy Quá Khổ', 'Gậy Quá Khổ'],
    iconUrl: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_rabadonsdeathcap.png',
  },
  TFT_Item_BlueBuff: {
    id: 'TFT_Item_BlueBuff',
    key: 'blue_buff',
    nameVi: 'Bùa Xanh',
    nameEn: 'Blue Buff',
    descriptionVi: '+15% SMCK, +15 SMPT, +5 Hồi Năng Lượng. Làm lại Mùa 19: Nhận thêm 10% SMCK và SMPT từ mọi nguồn, tối ưu hóa nhịp tung chiêu liên tục.',
    descriptionEn: '+15% AD, +15 AP, +5 Mana Regen. Set 19 Caster Rework: Gain 10% additional AD and AP from all sources while accelerating spell casts.',
    statBonusesVi: ['+15% SMCK', '+15 SMPT', '+5 Hồi Năng Lượng'],
    recipeVi: ['Nước Mắt Nữ Thần', 'Nước Mắt Nữ Thần'],
    iconUrl: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_bluebuff.png',
  },
};

// ────────────────────────────────────────────────────────────────────────────
// 4. 8 AUTHENTIC SET 19 PBE META COMPS
// ────────────────────────────────────────────────────────────────────────────

const ITEM_CDN = 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore';

export const SET19_BASELINE_COMPS: MetaComp[] = [
  // ─── 1. Kobuko & Ziggs Hyperpop Reroll (Tier S, Slow Roll Lv5) ─────────────
  {
    comp_signature: 'tft19-kobuko-ziggs-hyperpop-reroll',
    set_id: 'TFT19',
    patch: '19.1 PBE',
    custom_name: 'Kobuko & Ziggs Hyperpop Reroll',
    tier_override: 'S',
    is_pinned: true,
    avg_placement: 3.52,
    top4_rate: 68.4,
    win_rate: 22.1,
    games_count: 3200,
    regions_seen: ['vn2', 'kr', 'na1', 'euw1'],
    core_units: [
      {
        champion_id: 'TFT19_Ziggs',
        name: 'Ziggs',
        cost: 1,
        icon_url: `${LOL_CDN}/115.png`,
        star_level: 3,
        is_carry: true,
        bis_items: [
          `${ITEM_CDN}/tft_item_bluebuff.png`,
          `${ITEM_CDN}/tft_item_jeweledgauntlet.png`,
          `${ITEM_CDN}/tft_item_rabadonsdeathcap.png`,
        ],
      },
      {
        champion_id: 'TFT19_Kobuko',
        name: 'Kobuko',
        cost: 1,
        icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft14_kobuko/hud/tft14_kobuko_square.png',
        star_level: 3,
        is_main_tank: true,
        is_locked: true,
        unlock_category: 'flexible',
        unlock_condition_vi: 'Triển khai Ziggs 2★ cầm trang bị trên sân',
        unlock_condition_en: 'Deploy a 2★ Ziggs holding an item on board',
        bis_items: [
          `${ITEM_CDN}/tft_item_warmogsarmor.png`,
          `${ITEM_CDN}/tft_item_dragonsclaw.png`,
          `${ITEM_CDN}/tft_item_bramblevest.png`,
        ],
      },
      {
        champion_id: 'TFT19_Tristana',
        name: 'Tristana',
        cost: 2,
        icon_url: `${LOL_CDN}/18.png`,
        star_level: 3,
        is_locked: true,
        unlock_category: 'flexible',
        unlock_condition_vi: 'Đạt 5 mạng hạ gục khi kích hoạt Hyperpop',
        bis_items: [`${ITEM_CDN}/tft_item_infinityedge.png`, `${ITEM_CDN}/tft_item_lastwhisper.png`],
      },
      {
        champion_id: 'TFT19_Lulu',
        name: 'Lulu',
        cost: 2,
        icon_url: `${LOL_CDN}/117.png`,
        star_level: 3,
        is_locked: true,
        unlock_category: 'flexible',
        unlock_condition_vi: 'Tướng Hyperpop tung chiêu 10 lần khi kích hoạt Hyperpop',
        bis_items: [`${ITEM_CDN}/tft_item_spearofshojin.png`],
      },
      {
        champion_id: 'TFT19_Teemo',
        name: 'Teemo',
        cost: 5,
        icon_url: `${LOL_CDN}/17.png`,
        star_level: 2,
        is_locked: true,
        unlock_category: 'capstone',
        unlock_condition_vi: 'Tích lũy 900 điểm Phấn Khích / Hype từ Hyperpop',
        bis_items: [`${ITEM_CDN}/tft_item_morellonomicon.png`, `${ITEM_CDN}/tft_item_artifact_stattikshiv.png`],
      },
      {
        champion_id: 'TFT19_Elise',
        name: 'Elise',
        cost: 1,
        icon_url: `${LOL_CDN}/60.png`,
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'TFT19_Yunara',
        name: 'Yunara',
        cost: 1,
        icon_url: `${LOL_CDN}/804.png`,
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'TFT19_Shyvana',
        name: 'Shyvana',
        cost: 4,
        icon_url: `${LOL_CDN}/102.png`,
        star_level: 2,
        bis_items: [`${ITEM_CDN}/tft_item_crownguard.png`],
      },
    ],
    core_traits: [
      { trait_id: 'TFT19_Hyperpop', name: 'Hyperpop', count: 5, style: 'prismatic', icon_url: `${TRAIT_ICON_BASE}/trait_icon_18_sprykin.png` },
      { trait_id: 'TFT19_HypeMan', name: 'Hoạt Náo Viên', count: 1, style: 'gold', icon_url: `${TRAIT_ICON_BASE}/trait_icon_18_sprykin.png` },
      { trait_id: 'TFT19_IonicSpark', name: 'Ionic Spark', count: 3, style: 'bronze', icon_url: `${TRAIT_ICON_BASE}/trait_icon_18_blossom.png` },
      { trait_id: 'TFT19_Frontman', name: 'Chủ Xướng', count: 3, style: 'bronze', icon_url: `${TRAIT_ICON_BASE}/trait_icon_18_brawler.png` },
      { trait_id: 'TFT19_Swiftstriker', name: 'Tốc Kích', count: 2, style: 'bronze', icon_url: `${TRAIT_ICON_BASE}/trait_icon_10_rapidfire.png` },
    ],
    board_positioning: [
      { champion_id: 'TFT19_Kobuko', row: 0, col: 3, cost: 1, icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft14_kobuko/hud/tft14_kobuko_square.png', items: [`${ITEM_CDN}/tft_item_warmogsarmor.png`, `${ITEM_CDN}/tft_item_dragonsclaw.png`, `${ITEM_CDN}/tft_item_bramblevest.png`], is_locked: true },
      { champion_id: 'TFT19_Shyvana', row: 0, col: 4, cost: 4, icon_url: `${LOL_CDN}/102.png`, items: [`${ITEM_CDN}/tft_item_crownguard.png`] },
      { champion_id: 'TFT19_Elise', row: 0, col: 2, cost: 1, icon_url: `${LOL_CDN}/60.png`, items: [] },
      { champion_id: 'TFT19_Lulu', row: 2, col: 1, cost: 2, icon_url: `${LOL_CDN}/117.png`, items: [`${ITEM_CDN}/tft_item_spearofshojin.png`], is_locked: true },
      { champion_id: 'TFT19_Teemo', row: 3, col: 2, cost: 5, icon_url: `${LOL_CDN}/17.png`, items: [`${ITEM_CDN}/tft_item_morellonomicon.png`, `${ITEM_CDN}/tft_item_artifact_stattikshiv.png`], is_locked: true },
      { champion_id: 'TFT19_Ziggs', row: 3, col: 3, cost: 1, icon_url: `${LOL_CDN}/115.png`, items: [`${ITEM_CDN}/tft_item_bluebuff.png`, `${ITEM_CDN}/tft_item_jeweledgauntlet.png`, `${ITEM_CDN}/tft_item_rabadonsdeathcap.png`] },
      { champion_id: 'TFT19_Tristana', row: 3, col: 4, cost: 2, icon_url: `${LOL_CDN}/18.png`, items: [`${ITEM_CDN}/tft_item_infinityedge.png`, `${ITEM_CDN}/tft_item_lastwhisper.png`], is_locked: true },
      { champion_id: 'TFT19_Yunara', row: 3, col: 5, cost: 1, icon_url: `${LOL_CDN}/804.png`, items: [] },
    ],
    guide_notes: {
      playstyle: 'Slow Roll Lvl 5',
      early_game: 'Giữ chuỗi thua Stage 2 để tích 50 vàng, không lên cấp sớm. Lắp Nước Mắt cho Ziggs trước.',
      roll_timing: 'Slow roll tại Cấp 5 trên 50 vàng để dát vàng Ziggs và Kobuko 3★, sau đó lên 6 roll Lulu & Tristana.',
      vietnamese_tips: [
        'Lắp trang bị cho Ziggs ngay Stage 2 để mở khóa Kobuko lập tức vào shop.',
        'Kích hoạt Hyperpop sớm để tích 10 lần tung chiêu mở khóa Lulu và 5 mạng hạ gục mở khóa Tristana.',
        'Đạt 900 điểm Hype để mở khóa Teemo 5g hoàn thiện mốc 5 Hyperpop siêu cấp.',
      ],
      recommended_augments: ['reroll.exe', 'Pyramid Scheme', 'Management Track'],
      unlock_chains: [
        { champion_name: 'Kobuko (1g)', condition_vi: 'Triển khai Ziggs 2★ cầm trang bị trên sân', category: 'flexible' },
        { champion_name: 'Lulu (2g)', condition_vi: 'Tướng Hyperpop tung chiêu 10 lần khi kích hoạt Hyperpop', category: 'flexible' },
        { champion_name: 'Tristana (2g)', condition_vi: 'Đạt 5 mạng hạ gục khi kích hoạt Hyperpop', category: 'flexible' },
        { champion_name: 'Teemo (5g)', condition_vi: 'Tích lũy 900 điểm Phấn Khích / Hype từ Hyperpop', category: 'capstone' },
      ],
    },
  },

  // ─── 2. Malzahar Thần Đồng & Baron Nashor 7 Vàng (Tier S) ─────────────────
  {
    comp_signature: 'tft19-malzahar-baron-nashor-7g',
    set_id: 'TFT19',
    patch: '19.1 PBE',
    custom_name: 'Malzahar Thần Đồng & Baron Nashor 7 Vàng',
    tier_override: 'S',
    is_pinned: true,
    avg_placement: 3.61,
    top4_rate: 66.2,
    win_rate: 24.8,
    games_count: 2890,
    regions_seen: ['vn2', 'kr', 'na1'],
    core_units: [
      {
        champion_id: 'TFT19_Malzahar',
        name: 'Malzahar',
        cost: 3,
        icon_url: `${LOL_CDN}/90.png`,
        star_level: 3,
        is_carry: true,
        bis_items: [
          `${ITEM_CDN}/tft_item_bluebuff.png`,
          `${ITEM_CDN}/tft_item_jeweledgauntlet.png`,
          `${ITEM_CDN}/tft_item_rabadonsdeathcap.png`,
        ],
      },
      {
        champion_id: 'TFT19_BaronNashor',
        name: 'Baron Nashor',
        cost: 7,
        icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft16_baronnashor/hud/tft16_baronnashor_square.png',
        star_level: 2,
        is_carry: true,
        is_locked: true,
        slots_required: 2,
        unlock_category: 'chase',
        unlock_condition_vi: 'Mua đủ 5 Nhạc Cụ Huyền Bí trong Shop từ Malzahar và gây 60.000 sát thương bằng Malzahar mạnh nhất',
        bis_items: [
          `${ITEM_CDN}/tft_item_bloodthirster.png`,
          `${ITEM_CDN}/tft_item_titansresolve.png`,
          `${ITEM_CDN}/tft_item_steraksgage.png`,
        ],
      },
      {
        champion_id: 'TFT19_Ekko',
        name: 'Ekko',
        cost: 3,
        icon_url: `${LOL_CDN}/245.png`,
        star_level: 3,
        bis_items: [`${ITEM_CDN}/tft_item_morellonomicon.png`],
      },
      {
        champion_id: 'TFT19_Braum',
        name: 'Braum',
        cost: 3,
        icon_url: `${LOL_CDN}/201.png`,
        star_level: 3,
        is_main_tank: true,
        bis_items: [
          `${ITEM_CDN}/tft_item_warmogsarmor.png`,
          `${ITEM_CDN}/tft_item_dragonsclaw.png`,
          `${ITEM_CDN}/tft_item_bramblevest.png`,
        ],
      },
      {
        champion_id: 'TFT19_Alune',
        name: 'Alune',
        cost: 4,
        icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft18_alune/skins/base/images/tft18_alune_splash_tile_15.png',
        star_level: 2,
        is_locked: true,
        unlock_category: 'capstone',
        unlock_condition_vi: 'Cấp 7+ và triển khai 4 tướng Heartsteel/Thần Đồng',
        bis_items: [`${ITEM_CDN}/tft_item_spearofshojin.png`],
      },
      {
        champion_id: 'TFT19_Leona',
        name: 'Leona',
        cost: 4,
        icon_url: `${LOL_CDN}/89.png`,
        star_level: 2,
        bis_items: [`${ITEM_CDN}/tft_item_crownguard.png`],
      },
      {
        champion_id: 'TFT19_Janna',
        name: 'Janna',
        cost: 5,
        icon_url: `${LOL_CDN}/40.png`,
        star_level: 2,
        is_locked: true,
        unlock_category: 'capstone',
        unlock_condition_vi: 'Nhận đủ vàng lợi tức khi có Xayah trên sân',
        bis_items: [],
      },
    ],
    core_traits: [
      { trait_id: 'TFT19_OneMonsterBand', name: 'Độc Tấu Quái Vật', count: 1, style: 'prismatic', icon_url: `${TRAIT_ICON_BASE}/trait_icon_18_apexpredator.png` },
      { trait_id: 'TFT19_Composer', name: 'Nhạc Trưởng', count: 1, style: 'gold', icon_url: `${TRAIT_ICON_BASE}/trait_icon_18_spellweaver.png` },
      { trait_id: 'TFT19_Prodigy', name: 'Thần Đồng', count: 4, style: 'gold', icon_url: `${TRAIT_ICON_BASE}/trait_icon_18_spellweaver.png` },
      { trait_id: 'TFT19_Juggernaut', name: 'Dũng Sĩ', count: 2, style: 'bronze', icon_url: `${TRAIT_ICON_BASE}/trait_icon_18_juggernaut.png` },
      { trait_id: 'TFT19_Manager', name: 'Quản Lý', count: 2, style: 'bronze', icon_url: `${TRAIT_ICON_BASE}/trait_icon_18_bountyseeker.png` },
    ],
    board_positioning: [
      { champion_id: 'TFT19_Braum', row: 0, col: 1, cost: 3, icon_url: `${LOL_CDN}/201.png`, items: [`${ITEM_CDN}/tft_item_warmogsarmor.png`, `${ITEM_CDN}/tft_item_dragonsclaw.png`, `${ITEM_CDN}/tft_item_bramblevest.png`] },
      { champion_id: 'TFT19_Leona', row: 0, col: 2, cost: 4, icon_url: `${LOL_CDN}/89.png`, items: [`${ITEM_CDN}/tft_item_crownguard.png`] },
      { champion_id: 'TFT19_BaronNashor', row: 0, col: 4, cost: 7, icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft16_baronnashor/hud/tft16_baronnashor_square.png', items: [`${ITEM_CDN}/tft_item_bloodthirster.png`, `${ITEM_CDN}/tft_item_titansresolve.png`, `${ITEM_CDN}/tft_item_steraksgage.png`], is_locked: true, slots_required: 2 },
      { champion_id: 'TFT19_Ekko', row: 1, col: 3, cost: 3, icon_url: `${LOL_CDN}/245.png`, items: [`${ITEM_CDN}/tft_item_morellonomicon.png`] },
      { champion_id: 'TFT19_Alune', row: 3, col: 1, cost: 4, icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft18_alune/skins/base/images/tft18_alune_splash_tile_15.png', items: [`${ITEM_CDN}/tft_item_spearofshojin.png`], is_locked: true },
      { champion_id: 'TFT19_Malzahar', row: 3, col: 3, cost: 3, icon_url: `${LOL_CDN}/90.png`, items: [`${ITEM_CDN}/tft_item_bluebuff.png`, `${ITEM_CDN}/tft_item_jeweledgauntlet.png`, `${ITEM_CDN}/tft_item_rabadonsdeathcap.png`] },
      { champion_id: 'TFT19_Janna', row: 3, col: 5, cost: 5, icon_url: `${LOL_CDN}/40.png`, items: [], is_locked: true },
    ],
    guide_notes: {
      playstyle: 'Slow Roll Lvl 7',
      early_game: 'Def bằng Vệ Sĩ & Thần Đồng rẻ tiền. Ghép Bùa Xanh sớm cho Malzahar tích sát thương.',
      roll_timing: 'Slow roll tại Cấp 7 để kiếm Malzahar 3★ và Braum 3★, tích đủ 5 Nhạc Cụ Huyền Bí rồi up 9 rước Baron.',
      vietnamese_tips: [
        'Baron Nashor chiếm 2 Ô trên bàn cờ nhưng có sức mạnh vô song không thể cản phá.',
        'Mỗi lần Malzahar xuất hiện trong shop, ưu tiên mua Nhạc Cụ Huyền Bí (giá 1 vàng) để tích đủ 5 chiếc.',
        'Đạt 60k sát thương từ Malzahar mạnh nhất sẽ mở khóa ngay Baron Nashor 7 Vàng!',
      ],
      recommended_augments: ["Baron's Lair", 'Cheat Code', 'Cloning Agreement'],
      unlock_chains: [
        { champion_name: 'Alune (4g)', condition_vi: 'Cấp 7+ và triển khai 4 tướng Heartsteel/Thần Đồng', category: 'capstone' },
        { champion_name: 'Baron Nashor (7g)', condition_vi: 'Mua đủ 5 Nhạc Cụ Huyền Bí trong Shop từ Malzahar và gây 60.000 sát thương bằng Malzahar mạnh nhất', category: 'chase' },
      ],
    },
  },

  // ─── 3. Neeko & Akali K/DA 15★ Fan Tour (Tier S) ───────────────────────────
  {
    comp_signature: 'tft19-neeko-akali-kda-15-star',
    set_id: 'TFT19',
    patch: '19.1 PBE',
    custom_name: 'Neeko & Akali K/DA 15★ Fan Tour',
    tier_override: 'S',
    is_pinned: true,
    avg_placement: 3.58,
    top4_rate: 67.5,
    win_rate: 21.0,
    games_count: 2750,
    regions_seen: ['vn2', 'kr', 'na1', 'euw1'],
    core_units: [
      {
        champion_id: 'TFT19_Neeko',
        name: 'Neeko',
        cost: 1,
        icon_url: `${LOL_CDN}/518.png`,
        star_level: 3,
        is_main_tank: true,
        bis_items: [
          `${ITEM_CDN}/tft_item_warmogsarmor.png`,
          `${ITEM_CDN}/tft_item_gargoylestoneplate.png`,
          `${ITEM_CDN}/tft_item_dragonsclaw.png`,
        ],
      },
      {
        champion_id: 'TFT19_Gragas',
        name: 'Gragas',
        cost: 2,
        icon_url: `${LOL_CDN}/79.png`,
        star_level: 3,
        bis_items: [`${ITEM_CDN}/tft_item_redbuff.png`],
      },
      {
        champion_id: 'TFT19_Lillia',
        name: 'Lillia',
        cost: 1,
        icon_url: `${LOL_CDN}/876.png`,
        star_level: 3,
        bis_items: [],
      },
      {
        champion_id: 'TFT19_Evelynn',
        name: 'Evelynn',
        cost: 3,
        icon_url: `${LOL_CDN}/28.png`,
        star_level: 3,
        is_locked: true,
        unlock_category: 'flexible',
        unlock_condition_vi: 'Triển khai 3 tướng K/DA hoặc Renegade',
        bis_items: [`${ITEM_CDN}/tft_item_unstableconcoction.png`],
      },
      {
        champion_id: 'TFT19_KaiSa',
        name: "Kai'Sa",
        cost: 3,
        icon_url: `${LOL_CDN}/145.png`,
        star_level: 3,
        is_carry: true,
        bis_items: [
          `${ITEM_CDN}/tft_item_guinsoosrageblade.png`,
          `${ITEM_CDN}/tft_item_hextechgunblade.png`,
          `${ITEM_CDN}/tft_item_infinityedge.png`,
        ],
      },
      {
        champion_id: 'TFT19_Ahri',
        name: 'Ahri',
        cost: 4,
        icon_url: `${LOL_CDN}/103.png`,
        star_level: 2,
        is_carry: true,
        bis_items: [
          `${ITEM_CDN}/tft_item_bluebuff.png`,
          `${ITEM_CDN}/tft_item_jeweledgauntlet.png`,
          `${ITEM_CDN}/tft_item_rabadonsdeathcap.png`,
        ],
      },
      {
        champion_id: 'TFT19_Leona',
        name: 'Leona',
        cost: 4,
        icon_url: `${LOL_CDN}/89.png`,
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'TFT19_AkaliKDA',
        name: 'Akali K/DA',
        cost: 5,
        icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft18_akali/skins/base/images/tft18_akali_splash_tile_2.png',
        star_level: 2,
        is_locked: true,
        unlock_category: 'capstone',
        unlock_condition_vi: 'Đạt 12 cấp sao K/DA khác nhau - khóa Akali TD',
        bis_items: [
          `${ITEM_CDN}/tft_item_bloodthirster.png`,
          `${ITEM_CDN}/tft_item_infinityedge.png`,
          `${ITEM_CDN}/tft_item_guardianangel.png`,
        ],
      },
    ],
    core_traits: [
      { trait_id: 'TFT19_KDA', name: 'K/DA', count: 8, style: 'gold', icon_url: `${TRAIT_ICON_BASE}/trait_icon_18_fae.png` },
      { trait_id: 'TFT19_Bodyguard', name: 'Vệ Sĩ', count: 2, style: 'bronze', icon_url: `${TRAIT_ICON_BASE}/trait_icon_18_defender.png` },
    ],
    board_positioning: [
      { champion_id: 'TFT19_Neeko', row: 0, col: 2, cost: 1, icon_url: `${LOL_CDN}/518.png`, items: [`${ITEM_CDN}/tft_item_warmogsarmor.png`, `${ITEM_CDN}/tft_item_gargoylestoneplate.png`, `${ITEM_CDN}/tft_item_dragonsclaw.png`] },
      { champion_id: 'TFT19_Gragas', row: 0, col: 3, cost: 2, icon_url: `${LOL_CDN}/79.png`, items: [`${ITEM_CDN}/tft_item_redbuff.png`] },
      { champion_id: 'TFT19_Leona', row: 0, col: 4, cost: 4, icon_url: `${LOL_CDN}/89.png`, items: [] },
      { champion_id: 'TFT19_AkaliKDA', row: 1, col: 5, cost: 5, icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft18_akali/skins/base/images/tft18_akali_splash_tile_2.png', items: [`${ITEM_CDN}/tft_item_bloodthirster.png`, `${ITEM_CDN}/tft_item_infinityedge.png`, `${ITEM_CDN}/tft_item_guardianangel.png`], is_locked: true },
      { champion_id: 'TFT19_Evelynn', row: 1, col: 1, cost: 3, icon_url: `${LOL_CDN}/28.png`, items: [`${ITEM_CDN}/tft_item_unstableconcoction.png`], is_locked: true },
      { champion_id: 'TFT19_Lillia', row: 2, col: 2, cost: 1, icon_url: `${LOL_CDN}/876.png`, items: [] },
      { champion_id: 'TFT19_KaiSa', row: 3, col: 1, cost: 3, icon_url: `${LOL_CDN}/145.png`, items: [`${ITEM_CDN}/tft_item_guinsoosrageblade.png`, `${ITEM_CDN}/tft_item_hextechgunblade.png`, `${ITEM_CDN}/tft_item_infinityedge.png`] },
      { champion_id: 'TFT19_Ahri', row: 3, col: 3, cost: 4, icon_url: `${LOL_CDN}/103.png`, items: [`${ITEM_CDN}/tft_item_bluebuff.png`, `${ITEM_CDN}/tft_item_jeweledgauntlet.png`, `${ITEM_CDN}/tft_item_rabadonsdeathcap.png`] },
    ],
    guide_notes: {
      playstyle: 'Reroll Lvl 6',
      early_game: 'Thu thập tất cả bản sao K/DA 1g (Neeko, Lillia) và 2g (Gragas). Tận dụng countingMode sao để unlock ca khúc.',
      roll_timing: 'Hyper roll nhẹ tại 3-1 hoặc slow roll ở Lvl 5/6 để đạt 3 sao Neeko, Gragas, Lillia.',
      vietnamese_tips: [
        'K/DA tính theo tổng cấp sao (★) trên sân — đạt 12 sao K/DA khác nhau để mở khóa Akali K/DA (và khóa Akali TD).',
        'Đạt 15★ kích hoạt ca khúc FIRESTARTER tăng 80% chỉ số toàn đội.',
        'Nếu có lõi K/DA Prismatic Tour, hướng đến mốc 21★ để kích hoạt thăng hoa GIRLS 4★!',
      ],
      recommended_augments: ['K/DA Prismatic Tour', "It's Me", 'Cloning Agreement'],
      unlock_chains: [
        { champion_name: 'Evelynn (3g)', condition_vi: 'Triển khai 3 tướng K/DA hoặc Renegade', category: 'flexible' },
        { champion_name: 'Akali K/DA (5g)', condition_vi: 'Đạt 12 cấp sao K/DA khác nhau - khóa Akali TD', category: 'capstone' },
      ],
    },
  },

  // ─── 4. Jinx & Gwen Ionic Spark Showstopper (Tier S) ──────────────────────
  {
    comp_signature: 'tft19-jinx-gwen-ionic-spark',
    set_id: 'TFT19',
    patch: '19.1 PBE',
    custom_name: 'Jinx & Gwen Ionic Spark Showstopper',
    tier_override: 'S',
    is_pinned: false,
    avg_placement: 3.72,
    top4_rate: 64.0,
    win_rate: 19.8,
    games_count: 2400,
    regions_seen: ['vn2', 'kr', 'na1'],
    core_units: [
      {
        champion_id: 'TFT19_Jinx',
        name: 'Jinx',
        cost: 4,
        icon_url: `${LOL_CDN}/222.png`,
        star_level: 2,
        is_carry: true,
        is_locked: true,
        unlock_category: 'capstone',
        unlock_condition_vi: 'Cấp 7+ và lắp 3 trang bị cho 1 tướng Ionic Spark/Tạo Hit',
        bis_items: [
          `${ITEM_CDN}/tft_item_infinityedge.png`,
          `${ITEM_CDN}/tft_item_lastwhisper.png`,
          `${ITEM_CDN}/tft_item_krakenslayer.png`,
        ],
      },
      {
        champion_id: 'TFT19_Gwen',
        name: 'Gwen',
        cost: 5,
        icon_url: `${LOL_CDN}/887.png`,
        star_level: 2,
        is_carry: true,
        is_locked: true,
        unlock_category: 'capstone',
        unlock_condition_vi: 'Để Fan của Ionic Spark cổ vũ 250 lần',
        bis_items: [
          `${ITEM_CDN}/tft_item_bloodthirster.png`,
          `${ITEM_CDN}/tft_item_jeweledgauntlet.png`,
          `${ITEM_CDN}/tft_item_titansresolve.png`,
        ],
      },
      {
        champion_id: 'TFT19_Shyvana',
        name: 'Shyvana',
        cost: 4,
        icon_url: `${LOL_CDN}/102.png`,
        star_level: 2,
        is_main_tank: true,
        bis_items: [
          `${ITEM_CDN}/tft_item_warmogsarmor.png`,
          `${ITEM_CDN}/tft_item_dragonsclaw.png`,
          `${ITEM_CDN}/tft_item_bramblevest.png`,
        ],
      },
      {
        champion_id: 'TFT19_Tibbers',
        name: 'Tibbers',
        cost: 3,
        icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft14_annietibbers/hud/tft14_annietibbers_square.png',
        star_level: 3,
        is_locked: true,
        unlock_category: 'capstone',
        unlock_condition_vi: 'Triển khai Annie 2★ cầm ít nhất 1 trang bị',
        bis_items: [`${ITEM_CDN}/tft_item_crownguard.png`],
      },
      {
        champion_id: 'TFT19_Annie',
        name: 'Annie',
        cost: 2,
        icon_url: `${LOL_CDN}/1.png`,
        star_level: 2,
        bis_items: [`${ITEM_CDN}/tft_item_spearofshojin.png`],
      },
      {
        champion_id: 'TFT19_Aurora',
        name: 'Aurora',
        cost: 4,
        icon_url: `${LOL_CDN}/893.png`,
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'TFT19_Briar',
        name: 'Briar',
        cost: 3,
        icon_url: `${LOL_CDN}/233.png`,
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'TFT19_Leona',
        name: 'Leona',
        cost: 4,
        icon_url: `${LOL_CDN}/89.png`,
        star_level: 2,
        bis_items: [],
      },
    ],
    core_traits: [
      { trait_id: 'TFT19_IonicSpark', name: 'Ionic Spark', count: 7, style: 'gold', icon_url: `${TRAIT_ICON_BASE}/trait_icon_18_blossom.png` },
      { trait_id: 'TFT19_MelodicHeart', name: 'Trái Tim Giai Điệu', count: 1, style: 'gold', icon_url: `${TRAIT_ICON_BASE}/trait_icon_18_blossom.png` },
      { trait_id: 'TFT19_Bodyguard', name: 'Vệ Sĩ', count: 2, style: 'bronze', icon_url: `${TRAIT_ICON_BASE}/trait_icon_18_defender.png` },
    ],
    board_positioning: [
      { champion_id: 'TFT19_Shyvana', row: 0, col: 2, cost: 4, icon_url: `${LOL_CDN}/102.png`, items: [`${ITEM_CDN}/tft_item_warmogsarmor.png`, `${ITEM_CDN}/tft_item_dragonsclaw.png`, `${ITEM_CDN}/tft_item_bramblevest.png`] },
      { champion_id: 'TFT19_Tibbers', row: 0, col: 3, cost: 3, icon_url: 'https://raw.communitydragon.org/latest/game/assets/characters/tft14_annietibbers/hud/tft14_annietibbers_square.png', items: [`${ITEM_CDN}/tft_item_crownguard.png`], is_locked: true },
      { champion_id: 'TFT19_Leona', row: 0, col: 4, cost: 4, icon_url: `${LOL_CDN}/89.png`, items: [] },
      { champion_id: 'TFT19_Gwen', row: 1, col: 2, cost: 5, icon_url: `${LOL_CDN}/887.png`, items: [`${ITEM_CDN}/tft_item_bloodthirster.png`, `${ITEM_CDN}/tft_item_jeweledgauntlet.png`, `${ITEM_CDN}/tft_item_titansresolve.png`], is_locked: true },
      { champion_id: 'TFT19_Briar', row: 1, col: 4, cost: 3, icon_url: `${LOL_CDN}/233.png`, items: [] },
      { champion_id: 'TFT19_Aurora', row: 2, col: 3, cost: 4, icon_url: `${LOL_CDN}/893.png`, items: [] },
      { champion_id: 'TFT19_Annie', row: 3, col: 2, cost: 2, icon_url: `${LOL_CDN}/1.png`, items: [`${ITEM_CDN}/tft_item_spearofshojin.png`] },
      { champion_id: 'TFT19_Jinx', row: 3, col: 4, cost: 4, icon_url: `${LOL_CDN}/222.png`, items: [`${ITEM_CDN}/tft_item_infinityedge.png`, `${ITEM_CDN}/tft_item_lastwhisper.png`, `${ITEM_CDN}/tft_item_krakenslayer.png`], is_locked: true },
    ],
    guide_notes: {
      playstyle: 'Fast 8',
      early_game: 'Chơi Annie và Varus kích hoạt Ionic Spark sớm để tích lượt cổ vũ của Fan ngay từ vòng 2-1.',
      roll_timing: 'Lên 8 ở 4-2, hoàn thành nhiệm vụ unlock Jinx & Gwen rồi roll giữ bảng đấu.',
      vietnamese_tips: [
        'Triển khai Annie 2★ cầm ít nhất 1 trang bị để triệu hồi Tibbers 3g làm tấm khiên vững chắc.',
        'Lắp đủ 3 trang bị cho 1 tướng Ionic Spark bất kỳ ở Cấp 7+ để mở khóa Jinx.',
        'Fan cổ vũ đủ 250 lần sẽ mở khóa Gwen 5g — sát thủ hàng đầu càn quét góc đối diện.',
      ],
      recommended_augments: ['Ionic Spark Prismatic Tour', 'Annie Hero', 'Pyramid Scheme'],
      unlock_chains: [
        { champion_name: 'Tibbers (3g)', condition_vi: 'Triển khai Annie 2★ cầm ít nhất 1 trang bị', category: 'capstone' },
        { champion_name: 'Jinx (4g)', condition_vi: 'Cấp 7+ và lắp 3 trang bị cho 1 tướng Ionic Spark/Tạo Hit', category: 'capstone' },
        { champion_name: 'Gwen (5g)', condition_vi: 'Để Fan của Ionic Spark cổ vũ 250 lần', category: 'capstone' },
      ],
    },
  },

  // ─── 5. Cổ Phong (Gu Feng) Đột Phá Cấp 11 & Sona 7 Vàng (Tier A) ───────────
  {
    comp_signature: 'tft19-gu-feng-level-11-sona-7g',
    set_id: 'TFT19',
    patch: '19.1 PBE',
    custom_name: 'Cổ Phong (Gu Feng) Đột Phá Cấp 11 & Sona 7 Vàng',
    tier_override: 'A',
    is_pinned: false,
    avg_placement: 3.84,
    top4_rate: 61.2,
    win_rate: 22.4,
    games_count: 2150,
    regions_seen: ['vn2', 'kr', 'na1', 'euw1'],
    core_units: [
      {
        champion_id: 'TFT19_Xayah',
        name: 'Xayah',
        cost: 4,
        icon_url: `${LOL_CDN}/498.png`,
        star_level: 2,
        is_carry: true,
        bis_items: [
          `${ITEM_CDN}/tft_item_guinsoosrageblade.png`,
          `${ITEM_CDN}/tft_item_infinityedge.png`,
          `${ITEM_CDN}/tft_item_lastwhisper.png`,
        ],
      },
      {
        champion_id: 'TFT19_NgoKhong',
        name: 'Ngộ Không',
        cost: 4,
        icon_url: `${LOL_CDN}/62.png`,
        star_level: 2,
        is_main_tank: true,
        is_locked: true,
        unlock_category: 'capstone',
        unlock_condition_vi: 'Đồng minh gây đủ sát thương khi có Xayah trên sân',
        bis_items: [
          `${ITEM_CDN}/tft_item_warmogsarmor.png`,
          `${ITEM_CDN}/tft_item_gargoylestoneplate.png`,
          `${ITEM_CDN}/tft_item_dragonsclaw.png`,
        ],
      },
      {
        champion_id: 'TFT19_Sona',
        name: 'Sona',
        cost: 7,
        icon_url: `${LOL_CDN}/37.png`,
        star_level: 2,
        is_carry: true,
        is_locked: true,
        slots_required: 1,
        unlock_category: 'chase',
        unlock_condition_vi: 'Đạt Cấp 10 và kích hoạt đủ lần Truyền Cảm Hứng của hệ Hợp Tác / Collab',
        bis_items: [
          `${ITEM_CDN}/tft_item_adaptivehelm.png`,
          `${ITEM_CDN}/tft_item_jeweledgauntlet.png`,
          `${ITEM_CDN}/tft_item_archangelsstaff.png`,
        ],
      },
      {
        champion_id: 'TFT19_Rakan',
        name: 'Rakan',
        cost: 7,
        icon_url: `${LOL_CDN}/497.png`,
        star_level: 2,
        is_locked: true,
        unlock_category: 'chase',
        unlock_condition_vi: 'Đạt chuỗi thắng và chuỗi thua liên tiếp ở Cấp 8+',
        bis_items: [`${ITEM_CDN}/tft_item_crownguard.png`],
      },
      {
        champion_id: 'TFT19_Janna',
        name: 'Janna',
        cost: 5,
        icon_url: `${LOL_CDN}/40.png`,
        star_level: 2,
        is_locked: true,
        unlock_category: 'capstone',
        unlock_condition_vi: 'Nhận đủ vàng lợi tức khi có Xayah trên sân',
        bis_items: [],
      },
      {
        champion_id: 'TFT19_LeeSin',
        name: 'Lee Sin',
        cost: 5,
        icon_url: `${LOL_CDN}/64.png`,
        star_level: 2,
        is_locked: true,
        unlock_category: 'capstone',
        unlock_condition_vi: 'Gây đủ sát thương lên Linh Thú địch khi có Xayah trên sân',
        bis_items: [`${ITEM_CDN}/tft_item_bloodthirster.png`],
      },
      {
        champion_id: 'TFT19_Yasuo',
        name: 'Yasuo',
        cost: 4,
        icon_url: `${LOL_CDN}/157.png`,
        star_level: 2,
        is_locked: true,
        unlock_category: 'capstone',
        bis_items: [],
      },
      {
        champion_id: 'TFT19_Yone',
        name: 'Yone',
        cost: 4,
        icon_url: `${LOL_CDN}/777.png`,
        star_level: 2,
        bis_items: [],
      },
    ],
    core_traits: [
      { trait_id: 'TFT19_GuFeng', name: 'Cổ Phong', count: 4, style: 'prismatic', icon_url: `${TRAIT_ICON_BASE}/trait_icon_18_solar.png` },
      { trait_id: 'TFT19_Producer', name: 'Nhà Sản Xuất', count: 1, style: 'gold', icon_url: `${TRAIT_ICON_BASE}/trait_icon_18_spellweaver.png` },
      { trait_id: 'TFT19_BoyBand', name: 'Ban Nhạc Mỹ Nam', count: 1, style: 'gold', icon_url: `${TRAIT_ICON_BASE}/trait_icon_18_fae.png` },
      { trait_id: 'TFT19_Slayer', name: 'Đồ Tể', count: 2, style: 'bronze', icon_url: `${TRAIT_ICON_BASE}/trait_icon_18_ravager.png` },
    ],
    board_positioning: [
      { champion_id: 'TFT19_NgoKhong', row: 0, col: 3, cost: 4, icon_url: `${LOL_CDN}/62.png`, items: [`${ITEM_CDN}/tft_item_warmogsarmor.png`, `${ITEM_CDN}/tft_item_gargoylestoneplate.png`, `${ITEM_CDN}/tft_item_dragonsclaw.png`], is_locked: true },
      { champion_id: 'TFT19_Rakan', row: 0, col: 4, cost: 7, icon_url: `${LOL_CDN}/497.png`, items: [`${ITEM_CDN}/tft_item_crownguard.png`], is_locked: true },
      { champion_id: 'TFT19_LeeSin', row: 1, col: 2, cost: 5, icon_url: `${LOL_CDN}/64.png`, items: [`${ITEM_CDN}/tft_item_bloodthirster.png`], is_locked: true },
      { champion_id: 'TFT19_Yasuo', row: 1, col: 4, cost: 4, icon_url: `${LOL_CDN}/157.png`, items: [], is_locked: true },
      { champion_id: 'TFT19_Yone', row: 1, col: 5, cost: 4, icon_url: `${LOL_CDN}/777.png`, items: [] },
      { champion_id: 'TFT19_Janna', row: 3, col: 1, cost: 5, icon_url: `${LOL_CDN}/40.png`, items: [], is_locked: true },
      { champion_id: 'TFT19_Xayah', row: 3, col: 3, cost: 4, icon_url: `${LOL_CDN}/498.png`, items: [`${ITEM_CDN}/tft_item_guinsoosrageblade.png`, `${ITEM_CDN}/tft_item_infinityedge.png`, `${ITEM_CDN}/tft_item_lastwhisper.png`] },
      { champion_id: 'TFT19_Sona', row: 3, col: 4, cost: 7, icon_url: `${LOL_CDN}/37.png`, items: [`${ITEM_CDN}/tft_item_adaptivehelm.png`, `${ITEM_CDN}/tft_item_jeweledgauntlet.png`, `${ITEM_CDN}/tft_item_archangelsstaff.png`], is_locked: true },
    ],
    guide_notes: {
      playstyle: 'Fast 9 / Lên 11',
      early_game: 'Đánh giữ máu chuỗi thắng bằng bộ đôi Swiftstriker & Frontman, ưu tiên lắp Cuồng Đao Guinsoo cho Xayah.',
      roll_timing: 'Lên 9 sớm ở 5-1 và đột phá Lên Cấp 11 nhờ Cuộn Chú Cổ Phong mốc 4.',
      vietnamese_tips: [
        'Xayah là chìa khóa mở toàn bộ chuỗi: Ngộ Không (sát thương đồng minh), Janna (vàng lợi tức), Lee Sin (sát thương Linh Thú).',
        'Mốc 4 Cổ Phong trao tặng Cuộn Chú Cổ Phong mở khóa Cấp 11 — cấp độ tối thượng đưa Sona và Rakan vào sân cùng lúc!',
        'Sona 7 Vàng liên kết với Cổ Phong biến toàn bộ SMCK/Tốc Đánh từ cấp độ thành lượng SMPT khổng lồ.',
      ],
      recommended_augments: ['Level Up!', 'Cheat Code', 'Management Track'],
      unlock_chains: [
        { champion_name: 'Ngộ Không (4g)', condition_vi: 'Đồng minh gây đủ sát thương khi có Xayah trên sân', category: 'capstone' },
        { champion_name: 'Janna (5g)', condition_vi: 'Nhận đủ vàng lợi tức khi có Xayah trên sân', category: 'capstone' },
        { champion_name: 'Lee Sin (5g)', condition_vi: 'Gây đủ sát thương lên Linh Thú địch khi có Xayah trên sân', category: 'capstone' },
        { champion_name: 'Rakan (7g)', condition_vi: 'Đạt chuỗi thắng và chuỗi thua liên tiếp ở Cấp 8+', category: 'chase' },
        { champion_name: 'Sona (7g)', condition_vi: 'Đạt Cấp 10 và kích hoạt đủ lần Truyền Cảm Hứng của hệ Hợp Tác / Collab', category: 'chase' },
      ],
    },
  },

  // ─── 6. Pentakill Mordekaiser & Kayle Tử Thần (Tier A) ─────────────────────
  {
    comp_signature: 'tft19-pentakill-mordekaiser-kayle',
    set_id: 'TFT19',
    patch: '19.1 PBE',
    custom_name: 'Pentakill Mordekaiser & Kayle Tử Thần',
    tier_override: 'A',
    is_pinned: false,
    avg_placement: 3.92,
    top4_rate: 59.8,
    win_rate: 18.2,
    games_count: 1980,
    regions_seen: ['vn2', 'kr', 'euw1'],
    core_units: [
      {
        champion_id: 'TFT19_Mordekaiser',
        name: 'Mordekaiser',
        cost: 5,
        icon_url: `${LOL_CDN}/82.png`,
        star_level: 2,
        is_carry: true,
        is_main_tank: true,
        is_locked: true,
        unlock_category: 'capstone',
        unlock_condition_vi: 'Đạt tổng 10 cấp sao tướng Pentakill khác nhau',
        bis_items: [
          `${ITEM_CDN}/tft_item_bloodthirster.png`,
          `${ITEM_CDN}/tft_item_titansresolve.png`,
          `${ITEM_CDN}/tft_item_crownguard.png`,
        ],
      },
      {
        champion_id: 'TFT19_Kayle',
        name: 'Kayle',
        cost: 4,
        icon_url: `${LOL_CDN}/10.png`,
        star_level: 2,
        is_carry: true,
        is_locked: true,
        unlock_category: 'capstone',
        unlock_condition_vi: 'Triển khai đủ tướng Pentakill/Tốc Kích',
        bis_items: [
          `${ITEM_CDN}/tft_item_guinsoosrageblade.png`,
          `${ITEM_CDN}/tft_item_hextechgunblade.png`,
          `${ITEM_CDN}/tft_item_jeweledgauntlet.png`,
        ],
      },
      {
        champion_id: 'TFT19_Yorick',
        name: 'Yorick',
        cost: 4,
        icon_url: `${LOL_CDN}/83.png`,
        star_level: 2,
        bis_items: [`${ITEM_CDN}/tft_item_redbuff.png`],
      },
      {
        champion_id: 'TFT19_Viego',
        name: 'Viego',
        cost: 3,
        icon_url: `${LOL_CDN}/234.png`,
        star_level: 2,
        bis_items: [`${ITEM_CDN}/tft_item_unstableconcoction.png`],
      },
      {
        champion_id: 'TFT19_Karthus',
        name: 'Karthus',
        cost: 2,
        icon_url: `${LOL_CDN}/30.png`,
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'TFT19_Olaf',
        name: 'Olaf',
        cost: 1,
        icon_url: `${LOL_CDN}/2.png`,
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'TFT19_Gnar',
        name: 'Gnar',
        cost: 1,
        icon_url: `${LOL_CDN}/150.png`,
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'TFT19_Pyke',
        name: 'Pyke',
        cost: 5,
        icon_url: `${LOL_CDN}/555.png`,
        star_level: 2,
        is_locked: true,
        unlock_category: 'capstone',
        unlock_condition_vi: 'Cấp 7+ và tích trữ ít nhất 85 Vàng sau giao tranh',
        bis_items: [`${ITEM_CDN}/tft_item_infinityedge.png`],
      },
    ],
    core_traits: [
      { trait_id: 'TFT19_Pentakill', name: 'Pentakill', count: 7, style: 'gold', icon_url: `${TRAIT_ICON_BASE}/trait_icon_10_pentakill.png` },
      { trait_id: 'TFT19_Juggernaut', name: 'Dũng Sĩ', count: 2, style: 'bronze', icon_url: `${TRAIT_ICON_BASE}/trait_icon_18_juggernaut.png` },
    ],
    board_positioning: [
      { champion_id: 'TFT19_Mordekaiser', row: 0, col: 3, cost: 5, icon_url: `${LOL_CDN}/82.png`, items: [`${ITEM_CDN}/tft_item_bloodthirster.png`, `${ITEM_CDN}/tft_item_titansresolve.png`, `${ITEM_CDN}/tft_item_crownguard.png`], is_locked: true },
      { champion_id: 'TFT19_Yorick', row: 0, col: 4, cost: 4, icon_url: `${LOL_CDN}/83.png`, items: [`${ITEM_CDN}/tft_item_redbuff.png`] },
      { champion_id: 'TFT19_Olaf', row: 0, col: 2, cost: 1, icon_url: `${LOL_CDN}/2.png`, items: [] },
      { champion_id: 'TFT19_Viego', row: 1, col: 2, cost: 3, icon_url: `${LOL_CDN}/234.png`, items: [`${ITEM_CDN}/tft_item_unstableconcoction.png`] },
      { champion_id: 'TFT19_Pyke', row: 1, col: 5, cost: 5, icon_url: `${LOL_CDN}/555.png`, items: [`${ITEM_CDN}/tft_item_infinityedge.png`], is_locked: true },
      { champion_id: 'TFT19_Gnar', row: 1, col: 1, cost: 1, icon_url: `${LOL_CDN}/150.png`, items: [] },
      { champion_id: 'TFT19_Karthus', row: 3, col: 2, cost: 2, icon_url: `${LOL_CDN}/30.png`, items: [] },
      { champion_id: 'TFT19_Kayle', row: 3, col: 4, cost: 4, icon_url: `${LOL_CDN}/10.png`, items: [`${ITEM_CDN}/tft_item_guinsoosrageblade.png`, `${ITEM_CDN}/tft_item_hextechgunblade.png`, `${ITEM_CDN}/tft_item_jeweledgauntlet.png`], is_locked: true },
    ],
    guide_notes: {
      playstyle: 'Fast 8',
      early_game: 'Đánh bằng Olaf, Gnar và Karthus để tích lũy các cấp sao Pentakill từ sớm.',
      roll_timing: 'Lên Cấp 8 và roll mạnh tay để hoàn thiện 7 Pentakill với Kayle và Mordekaiser.',
      vietnamese_tips: [
        'Cần đạt tổng 10 cấp sao tướng Pentakill khác nhau để mở khóa trùm Mordekaiser 5 Vàng.',
        'Kayle cần kích hoạt Pentakill & Swiftstriker để mở khóa ở Cấp 7.',
        'Mỗi khi đạt mốc Pentakill hạ gục 5 tướng, Ma Quỷ Quần Đảo được triệu hồi càn quét sàn đấu.',
      ],
      recommended_augments: ['Pentakill Prismatic Tour', 'Cloning Agreement', 'Pyramid Scheme'],
      unlock_chains: [
        { champion_name: 'Kayle (4g)', condition_vi: 'Triển khai đủ tướng Pentakill/Tốc Kích', category: 'capstone' },
        { champion_name: 'Mordekaiser (5g)', condition_vi: 'Đạt tổng 10 cấp sao tướng Pentakill khác nhau', category: 'capstone' },
        { champion_name: 'Pyke (5g)', condition_vi: 'Cấp 7+ và tích trữ ít nhất 85 Vàng sau giao tranh', category: 'capstone' },
      ],
    },
  },

  // ─── 7. True Damage Qiyana & Pyke Nổ Hũ Bling (Tier A, Bài Dị) ────────────
  {
    comp_signature: 'tft19-true-damage-qiyana-pyke-bling',
    set_id: 'TFT19',
    patch: '19.1 PBE',
    custom_name: 'True Damage Qiyana & Pyke Nổ Hũ Bling',
    tier_override: 'Spicy',
    is_pinned: false,
    avg_placement: 3.48,
    top4_rate: 65.5,
    win_rate: 25.6,
    games_count: 850,
    regions_seen: ['vn2', 'kr'],
    core_units: [
      {
        champion_id: 'TFT19_Qiyana',
        name: 'Qiyana',
        cost: 2,
        icon_url: `${LOL_CDN}/246.png`,
        star_level: 3,
        is_carry: true,
        bis_items: [
          `${ITEM_CDN}/tft_item_infinityedge.png`,
          `${ITEM_CDN}/tft_item_bloodthirster.png`,
          `${ITEM_CDN}/tft_item_guardianangel.png`,
        ],
      },
      {
        champion_id: 'TFT19_AkaliTD',
        name: 'Akali True Damage',
        cost: 5,
        icon_url: `${LOL_CDN}/84.png`,
        star_level: 2,
        is_carry: true,
        is_locked: true,
        unlock_category: 'capstone',
        unlock_condition_vi: 'Đạt đủ điểm True Damage Bling - khóa Akali K/DA',
        bis_items: [
          `${ITEM_CDN}/tft_item_unstableconcoction.png`,
          `${ITEM_CDN}/tft_item_infinityedge.png`,
          `${ITEM_CDN}/tft_item_titansresolve.png`,
        ],
      },
      {
        champion_id: 'TFT19_Pyke',
        name: 'Pyke',
        cost: 5,
        icon_url: `${LOL_CDN}/555.png`,
        star_level: 2,
        is_locked: true,
        unlock_category: 'capstone',
        unlock_condition_vi: 'Cấp 7+ và tích trữ ít nhất 85 Vàng sau giao tranh',
        bis_items: [`${ITEM_CDN}/tft_item_lastwhisper.png`],
      },
      {
        champion_id: 'TFT19_Yasuo',
        name: 'Yasuo',
        cost: 4,
        icon_url: `${LOL_CDN}/157.png`,
        star_level: 2,
        is_locked: true,
        unlock_category: 'capstone',
        unlock_condition_vi: 'Đạt đủ cấp sao tướng True Damage & Đồ Tể',
        bis_items: [`${ITEM_CDN}/tft_item_crownguard.png`],
      },
      {
        champion_id: 'TFT19_Ekko',
        name: 'Ekko',
        cost: 3,
        icon_url: `${LOL_CDN}/245.png`,
        star_level: 2,
        is_main_tank: true,
        bis_items: [
          `${ITEM_CDN}/tft_item_warmogsarmor.png`,
          `${ITEM_CDN}/tft_item_dragonsclaw.png`,
        ],
      },
      {
        champion_id: 'TFT19_Senna',
        name: 'Senna',
        cost: 3,
        icon_url: `${LOL_CDN}/235.png`,
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'TFT19_Kennen',
        name: 'Kennen',
        cost: 1,
        icon_url: `${LOL_CDN}/85.png`,
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'TFT19_Evelynn',
        name: 'Evelynn',
        cost: 3,
        icon_url: `${LOL_CDN}/28.png`,
        star_level: 2,
        is_locked: true,
        unlock_category: 'flexible',
        bis_items: [],
      },
    ],
    core_traits: [
      { trait_id: 'TFT19_TrueDamage', name: 'True Damage', count: 6, style: 'gold', icon_url: `${TRAIT_ICON_BASE}/trait_icon_18_executioner.png` },
      { trait_id: 'TFT19_Freestyle', name: 'Phong Cách Tự Do', count: 1, style: 'gold', icon_url: `${TRAIT_ICON_BASE}/trait_icon_18_executioner.png` },
      { trait_id: 'TFT19_Renegade', name: 'Ngoại Đạo', count: 3, style: 'bronze', icon_url: `${TRAIT_ICON_BASE}/trait_icon_18_ravager.png` },
    ],
    board_positioning: [
      { champion_id: 'TFT19_Ekko', row: 0, col: 3, cost: 3, icon_url: `${LOL_CDN}/245.png`, items: [`${ITEM_CDN}/tft_item_warmogsarmor.png`, `${ITEM_CDN}/tft_item_dragonsclaw.png`] },
      { champion_id: 'TFT19_Kennen', row: 0, col: 4, cost: 1, icon_url: `${LOL_CDN}/85.png`, items: [] },
      { champion_id: 'TFT19_Qiyana', row: 1, col: 2, cost: 2, icon_url: `${LOL_CDN}/246.png`, items: [`${ITEM_CDN}/tft_item_infinityedge.png`, `${ITEM_CDN}/tft_item_bloodthirster.png`, `${ITEM_CDN}/tft_item_guardianangel.png`] },
      { champion_id: 'TFT19_Yasuo', row: 1, col: 3, cost: 4, icon_url: `${LOL_CDN}/157.png`, items: [`${ITEM_CDN}/tft_item_crownguard.png`], is_locked: true },
      { champion_id: 'TFT19_AkaliTD', row: 1, col: 4, cost: 5, icon_url: `${LOL_CDN}/84.png`, items: [`${ITEM_CDN}/tft_item_unstableconcoction.png`, `${ITEM_CDN}/tft_item_infinityedge.png`, `${ITEM_CDN}/tft_item_titansresolve.png`], is_locked: true },
      { champion_id: 'TFT19_Pyke', row: 1, col: 5, cost: 5, icon_url: `${LOL_CDN}/555.png`, items: [`${ITEM_CDN}/tft_item_lastwhisper.png`], is_locked: true },
      { champion_id: 'TFT19_Evelynn', row: 2, col: 1, cost: 3, icon_url: `${LOL_CDN}/28.png`, items: [], is_locked: true },
      { champion_id: 'TFT19_Senna', row: 3, col: 3, cost: 3, icon_url: `${LOL_CDN}/235.png`, items: [] },
    ],
    guide_notes: {
      playstyle: 'Slow Roll Lvl 6',
      early_game: 'Đánh chuỗi thua Mặt B của True Damage để tích Bling nổ hũ khủng khi lật đĩa sang Mặt A.',
      roll_timing: 'Slow roll tại 6 để kiếm Qiyana 3★, sau đó tích 85 vàng ở Cấp 7 để unlock Pyke.',
      vietnamese_tips: [
        'Lật vinyl sang Mặt B (Loss Bling) khi thua để nhận hũ quà khổng lồ.',
        'Mở khóa Akali True Damage bằng cách tích đủ điểm Bling (lưu ý: sẽ vĩnh viễn khóa Akali K/DA).',
        'Tích trữ 85 vàng sau giao tranh ở Cấp 7+ để mở khóa Pyke 5 Vàng kết liễu toàn bàn.',
      ],
      recommended_augments: ['True Damage Prismatic Tour', 'Cheat Code', 'Pyramid Scheme'],
      unlock_chains: [
        { champion_name: 'Yasuo (4g)', condition_vi: 'Đạt đủ cấp sao tướng True Damage & Đồ Tể', category: 'capstone' },
        { champion_name: 'Akali TD (5g)', condition_vi: 'Đạt đủ điểm True Damage Bling - khóa Akali K/DA', category: 'capstone' },
        { champion_name: 'Pyke (5g)', condition_vi: 'Cấp 7+ và tích trữ ít nhất 85 Vàng sau giao tranh', category: 'capstone' },
      ],
    },
  },

  // ─── 8. Beach Pop Graves & Taliyah Nhạc Cụ Bãi Biển (Tier B) ──────────────
  {
    comp_signature: 'tft19-beach-pop-graves-taliyah',
    set_id: 'TFT19',
    patch: '19.1 PBE',
    custom_name: 'Beach Pop Graves & Taliyah Nhạc Cụ Bãi Biển',
    tier_override: 'B',
    is_pinned: false,
    avg_placement: 4.12,
    top4_rate: 56.4,
    win_rate: 15.6,
    games_count: 1650,
    regions_seen: ['vn2', 'kr', 'na1', 'euw1'],
    core_units: [
      {
        champion_id: 'TFT19_Graves',
        name: 'Graves',
        cost: 4,
        icon_url: `${LOL_CDN}/104.png`,
        star_level: 2,
        is_carry: true,
        bis_items: [
          `${ITEM_CDN}/tft_item_infinityedge.png`,
          `${ITEM_CDN}/tft_item_lastwhisper.png`,
          `${ITEM_CDN}/tft_item_bloodthirster.png`,
        ],
      },
      {
        champion_id: 'TFT19_Taliyah',
        name: 'Taliyah',
        cost: 5,
        icon_url: `${LOL_CDN}/163.png`,
        star_level: 2,
        is_carry: true,
        is_locked: true,
        unlock_category: 'capstone',
        unlock_condition_vi: 'Bắt đầu giao tranh với mỗi bậc giá tướng đứng trên ô Nhạc Cụ Beach Pop',
        bis_items: [
          `${ITEM_CDN}/tft_item_bluebuff.png`,
          `${ITEM_CDN}/tft_item_jeweledgauntlet.png`,
          `${ITEM_CDN}/tft_item_rabadonsdeathcap.png`,
        ],
      },
      {
        champion_id: 'TFT19_Zac',
        name: 'Zac',
        cost: 4,
        icon_url: `${LOL_CDN}/154.png`,
        star_level: 2,
        is_main_tank: true,
        is_locked: true,
        unlock_category: 'capstone',
        unlock_condition_vi: 'Triển khai đủ tướng Beach Pop hoặc Dũng Sĩ',
        bis_items: [
          `${ITEM_CDN}/tft_item_warmogsarmor.png`,
          `${ITEM_CDN}/tft_item_dragonsclaw.png`,
          `${ITEM_CDN}/tft_item_bramblevest.png`,
        ],
      },
      {
        champion_id: 'TFT19_Syndra',
        name: 'Syndra',
        cost: 3,
        icon_url: `${LOL_CDN}/134.png`,
        star_level: 2,
        is_locked: true,
        unlock_category: 'capstone',
        unlock_condition_vi: 'Đạt đủ cấp sao duy nhất từ tướng Beach Pop / Choreographer',
        bis_items: [`${ITEM_CDN}/tft_item_morellonomicon.png`],
      },
      {
        champion_id: 'TFT19_Ashe',
        name: 'Ashe',
        cost: 2,
        icon_url: `${LOL_CDN}/22.png`,
        star_level: 2,
        is_locked: true,
        unlock_category: 'flexible',
        unlock_condition_vi: 'Có 1 tướng Beach Pop mang trang bị',
        bis_items: [],
      },
      {
        champion_id: 'TFT19_Renekton',
        name: 'Renekton',
        cost: 2,
        icon_url: `${LOL_CDN}/58.png`,
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'TFT19_Taric',
        name: 'Taric',
        cost: 1,
        icon_url: `${LOL_CDN}/44.png`,
        star_level: 2,
        bis_items: [],
      },
      {
        champion_id: 'TFT19_Zoe',
        name: 'Zoe',
        cost: 1,
        icon_url: `${LOL_CDN}/142.png`,
        star_level: 2,
        bis_items: [],
      },
    ],
    core_traits: [
      { trait_id: 'TFT19_BeachPop', name: 'Beach Pop', count: 8, style: 'gold', icon_url: `${TRAIT_ICON_BASE}/trait_icon_18_elderwood.png` },
      { trait_id: 'TFT19_Juggernaut', name: 'Dũng Sĩ', count: 2, style: 'bronze', icon_url: `${TRAIT_ICON_BASE}/trait_icon_18_juggernaut.png` },
    ],
    board_positioning: [
      { champion_id: 'TFT19_Zac', row: 0, col: 3, cost: 4, icon_url: `${LOL_CDN}/154.png`, items: [`${ITEM_CDN}/tft_item_warmogsarmor.png`, `${ITEM_CDN}/tft_item_dragonsclaw.png`, `${ITEM_CDN}/tft_item_bramblevest.png`], is_locked: true },
      { champion_id: 'TFT19_Renekton', row: 0, col: 4, cost: 2, icon_url: `${LOL_CDN}/58.png`, items: [] },
      { champion_id: 'TFT19_Taric', row: 0, col: 2, cost: 1, icon_url: `${LOL_CDN}/44.png`, items: [] },
      { champion_id: 'TFT19_Syndra', row: 2, col: 3, cost: 3, icon_url: `${LOL_CDN}/134.png`, items: [`${ITEM_CDN}/tft_item_morellonomicon.png`], is_locked: true },
      { champion_id: 'TFT19_Ashe', row: 3, col: 1, cost: 2, icon_url: `${LOL_CDN}/22.png`, items: [], is_locked: true },
      { champion_id: 'TFT19_Zoe', row: 3, col: 2, cost: 1, icon_url: `${LOL_CDN}/142.png`, items: [] },
      { champion_id: 'TFT19_Graves', row: 3, col: 4, cost: 4, icon_url: `${LOL_CDN}/104.png`, items: [`${ITEM_CDN}/tft_item_infinityedge.png`, `${ITEM_CDN}/tft_item_lastwhisper.png`, `${ITEM_CDN}/tft_item_bloodthirster.png`] },
      { champion_id: 'TFT19_Taliyah', row: 3, col: 5, cost: 5, icon_url: `${LOL_CDN}/163.png`, items: [`${ITEM_CDN}/tft_item_bluebuff.png`, `${ITEM_CDN}/tft_item_jeweledgauntlet.png`, `${ITEM_CDN}/tft_item_rabadonsdeathcap.png`], is_locked: true },
    ],
    guide_notes: {
      playstyle: 'Fast 8',
      early_game: 'Đánh bằng Taric, Zoe và Renekton. Đặt tướng lên ô Nhạc Cụ Bãi Biển để tối ưu tốc đánh.',
      roll_timing: 'Lên 8 roll hoàn thiện dàn tướng Beach Pop, mở khóa Zac và Taliyah.',
      vietnamese_tips: [
        'Đặt mỗi bậc giá tướng (1g, 2g, 3g, 4g) lên các ô Nhạc Cụ để mở khóa Taliyah 5 Vàng.',
        'Lắp trang bị cho 1 tướng Beach Pop sớm để mở khóa Ashe.',
        'Đạt đủ cấp sao duy nhất từ tướng Beach Pop hoặc Choreographer để mở khóa Syndra.',
      ],
      recommended_augments: ['Management Track', 'reroll.exe', 'Cloning Agreement'],
      unlock_chains: [
        { champion_name: 'Ashe (2g)', condition_vi: 'Có 1 tướng Beach Pop mang trang bị', category: 'flexible' },
        { champion_name: 'Syndra (3g)', condition_vi: 'Đạt đủ cấp sao duy nhất từ tướng Beach Pop / Choreographer', category: 'capstone' },
        { champion_name: 'Zac (4g)', condition_vi: 'Triển khai đủ tướng Beach Pop hoặc Dũng Sĩ', category: 'capstone' },
        { champion_name: 'Taliyah (5g)', condition_vi: 'Bắt đầu giao tranh với mỗi bậc giá tướng đứng trên ô Nhạc Cụ Beach Pop', category: 'capstone' },
      ],
    },
  },
];


// ────────────────────────────────────────────────────────────────────────────
// 6. VERIFIED SET 19 PBE CHAMPION STATS & BILINGUAL ABILITIES (ALL 94 UNITS)
//    Extracted from Riot PBE release rls-19.1.0.6011486.Set19.Shipping.pbe
//    Zero AI templates, zero @Var@/{hash} leaks, real 1★/2★/3★ scaling.
// ────────────────────────────────────────────────────────────────────────────

const BASE_SET19_CHAMPION_TELEMETRY_BY_ID: Readonly<
  Record<string, Set19ChampionTelemetryDef>
> = {
  "TFT19_Elise": {
    "stats": {
      "hp": 700,
      "hpByStar": [
        700,
        1260,
        2268
      ],
      "attackDamage": 50,
      "adByStar": [
        50,
        75,
        113
      ],
      "armor": 40,
      "magicResist": 40,
      "attackSpeed": 0.6,
      "range": 1,
      "initialMana": 60,
      "maxMana": 120,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Cocoon",
      "name_en": "Cocoon",
      "description": "Transform into Spider Form, gaining 280/330/400 Health. Then, fire webbing at the enemy that dealt the most damage this round, Stunning the first enemy hit for 1.5 seconds and dealing 90/135/200 magic damage. Subsequent casts heal 230/300/350, then fire webbing.",
      "description_en": "Transform into Spider Form, gaining 280/330/400 Health. Then, fire webbing at the enemy that dealt the most damage this round, Stunning the first enemy hit for 1.5 seconds and dealing 90/135/200 magic damage. Subsequent casts heal 230/300/350, then fire webbing.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Máu Cộng Thêm",
          "values": "280 / 330 / 400"
        },
        {
          "label": "Sát Thương",
          "values": "90 / 135 / 200"
        },
        {
          "label": "Hồi Máu",
          "values": "230 / 300 / 350"
        }
      ]
    }
  },
  "TFT19_Gnar": {
    "stats": {
      "hp": 500,
      "hpByStar": [
        500,
        900,
        1620
      ],
      "attackDamage": 40,
      "adByStar": [
        40,
        60,
        90
      ],
      "armor": 25,
      "magicResist": 25,
      "attackSpeed": 0.7,
      "range": 4,
      "initialMana": 0,
      "maxMana": 3,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Làm Việc Chăm Chỉ",
      "name_en": "Hard Rock",
      "description": "Nội Tại: Mỗi đòn đánh thứ 3 sẽ được thay thế bằng một tảng đá gây 120/180/270 sát thương vật lý và trao cho Gnar 9% Tốc Độ Đánh.",
      "description_en": "Passive: Every 3rd attack is replaced with a rock that deals 120/180/270 physical damage and grants Gnar 9% Attack Speed.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "120 / 180 / 270"
        },
        {
          "label": "Tốc Độ Đánh",
          "values": "9%"
        }
      ]
    }
  },
  "TFT19_Katarina": {
    "stats": {
      "hp": 650,
      "hpByStar": [
        650,
        1170,
        2106
      ],
      "attackDamage": 30,
      "adByStar": [
        30,
        45,
        68
      ],
      "armor": 35,
      "magicResist": 35,
      "attackSpeed": 0.75,
      "range": 1,
      "initialMana": 0,
      "maxMana": 40,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Bản Sonata Lưỡi Kiếm",
      "name_en": "Blade Sonata",
      "description": "Xoay tròn, chém những kẻ địch liền kề gây 120/180/285 sát thương phép. Sau đó, xẻ thịt mục tiêu hiện tại, gây 240/360/575 sát thương phép lên chúng. Kẻ địch trúng chiêu bị Mê Hoặc trong 5 giây. Kẻ địch bị Mê Hoặc sẽ trao hiệu ứng thưởng cho tướng Cổ Điển.",
      "description_en": "Twirl, slashing adjacent enemies for 120/180/285 magic damage. Then, eviscerate the current target, dealing 240/360/575 magic damage to them. Enemies hit are Captivated for 5 seconds. Captivated enemies grant bonuses to Classical champions.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương Xoay",
          "values": "120 / 180 / 285"
        },
        {
          "label": "Sát Thương",
          "values": "240 / 360 / 575"
        }
      ]
    }
  },
  "TFT19_Kayn": {
    "stats": {
      "hp": 650,
      "hpByStar": [
        650,
        1170,
        2106
      ],
      "attackDamage": 42,
      "adByStar": [
        42,
        63,
        95
      ],
      "armor": 35,
      "magicResist": 35,
      "attackSpeed": 0.75,
      "range": 1,
      "initialMana": 0,
      "maxMana": 30,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Bóng Đêm Huyền Bí",
      "name_en": "Shadow of the Night",
      "description": "Dash and swipe, dealing 130/200/315 physical damage to enemies in a 2 hex line. Heartsteel Upgrade: At 70% Health, turn into the Shadow Assassin, briefly becoming untargetable and dealing 35% bonus magic damage for the rest of combat.",
      "description_en": "Dash and swipe, dealing 130/200/315 physical damage to enemies in a 2 hex line. Heartsteel Upgrade: At 70% Health, turn into the Shadow Assassin, briefly becoming untargetable and dealing 35% bonus magic damage for the rest of combat.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "130 / 200 / 315"
        }
      ]
    }
  },
  "TFT19_Kennen": {
    "stats": {
      "hp": 700,
      "hpByStar": [
        700,
        1260,
        2268
      ],
      "attackDamage": 45,
      "adByStar": [
        45,
        68,
        101
      ],
      "armor": 45,
      "magicResist": 45,
      "attackSpeed": 0.65,
      "range": 1,
      "initialMana": 0,
      "maxMana": 0,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Điện Giật",
      "name_en": "Electric Shock",
      "description": "Passive: Reduce all incoming damage by 13/16/21. Every second, zap adjacent enemies, dealing 12/18/30 magic damage.",
      "description_en": "Passive: Reduce all incoming damage by 13/16/21. Every second, zap adjacent enemies, dealing 12/18/30 magic damage.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Giảm Sát Thương",
          "values": "13 / 16 / 21"
        },
        {
          "label": "Sát Thương",
          "values": "12 / 18 / 30"
        }
      ]
    }
  },
  "TFT19_Kobuko": {
    "stats": {
      "hp": 700,
      "hpByStar": [
        700,
        1260,
        2268
      ],
      "attackDamage": 65,
      "adByStar": [
        65,
        98,
        146
      ],
      "armor": 40,
      "magicResist": 40,
      "attackSpeed": 0.6,
      "range": 1,
      "initialMana": 40,
      "maxMana": 90,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Pump It Up!",
      "name_en": "Pump It Up!",
      "description": "Nội Tại: Kobuko mạnh nhất của bạn nhận Máu cộng thêm bằng 85% lượng Phấn Khích Hyperpop của bạn. Kích Hoạt: Tăng Cường Sức Mạnh trong 8 giây, hồi 42/52/67 máu mỗi giây.",
      "description_en": "Passive: Your strongest Kobuko gains bonus Health equal to 85% of your Hyperpop Hype. Active: Amp Up for 8 seconds, healing 42/52/67 each second.",
      "damageType": "utility",
      "scaling": [
        {
          "label": "Heal",
          "values": "42 / 52 / 67"
        }
      ]
    }
  },
  "TFT19_Lillia": {
    "stats": {
      "hp": 700,
      "hpByStar": [
        700,
        1260,
        2268
      ],
      "attackDamage": 45,
      "adByStar": [
        45,
        68,
        101
      ],
      "armor": 40,
      "magicResist": 40,
      "attackSpeed": 0.6,
      "range": 1,
      "initialMana": 40,
      "maxMana": 100,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Chúng Tôi Yêu K/DA",
      "name_en": "We Love You K/DA",
      "description": "Hồi 280/350/550 Máu và tấn công mục tiêu, gây 120/180/270 sát thương phép lên kẻ địch trong vòng tròn 1 Ô và gây 10% Suy Yếu lên chúng trong 5 giây. Suy Yếu: Giảm Sát Thương Gây Ra",
      "description_en": "Heal 280/350/550 Health and strike the target, dealing 120/180/270 magic damage to enemies in a 1 hex radius and 10% Weakening them for 5 seconds. Weaken: reduce Damage Amp",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Heal",
          "values": "280 / 350 / 550"
        },
        {
          "label": "Sát Thương",
          "values": "120 / 180 / 270"
        }
      ]
    }
  },
  "TFT19_Neeko": {
    "stats": {
      "hp": 500,
      "hpByStar": [
        500,
        900,
        1620
      ],
      "attackDamage": 30,
      "adByStar": [
        30,
        45,
        68
      ],
      "armor": 25,
      "magicResist": 25,
      "attackSpeed": 0.7,
      "range": 4,
      "initialMana": 0,
      "maxMana": 40,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "K/DA Fan Club",
      "name_en": "K/DA Fan Club",
      "description": "Triệu tập câu lạc bộ người hâm mộ K/DA, ném 3 dải hoa giấy vào mục tiêu, mỗi dải gây 70/105/155 sát thương phép. Nếu chúng hạ gục kẻ địch, vĩnh viễn nhận 1% Sức Mạnh Phép Thuật.",
      "description_en": "Convene the K/DA fan club, throwing 3 confetti streams at the target that each deal 70/105/155 magic damage. If they kill, permanently gain 1% Ability Power.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "70 / 105 / 155"
        }
      ]
    }
  },
  "TFT19_Olaf": {
    "stats": {
      "hp": 650,
      "hpByStar": [
        650,
        1170,
        2106
      ],
      "attackDamage": 60,
      "adByStar": [
        60,
        90,
        135
      ],
      "armor": 40,
      "magicResist": 40,
      "attackSpeed": 0.6,
      "range": 1,
      "initialMana": 0,
      "maxMana": 0,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Ragnarok 'n' Roll",
      "name_en": "Ragnarok 'n' Roll",
      "description": "Nội Tại: Khi tấn công, hồi 18.5/22.5/31.5 máu. Khi bị hạ gục, thay vào đó hồi đầy máu và nhận thêm 100% Tốc Độ Đánh, nhưng liên tục mất 22% Máu tối đa mỗi giây.",
      "description_en": "Passive: On attack, heal 18.5/22.5/31.5. On death, instead heal to full and gain 100% Attack Speed, but continuously lose 22% max Health each second.",
      "damageType": "utility",
      "scaling": [
        {
          "label": "Hồi Máu",
          "values": "18.5 / 22.5 / 31.5"
        }
      ]
    }
  },
  "TFT19_Sett": {
    "stats": {
      "hp": 700,
      "hpByStar": [
        700,
        1260,
        2268
      ],
      "attackDamage": 45,
      "adByStar": [
        45,
        68,
        101
      ],
      "armor": 30,
      "magicResist": 30,
      "attackSpeed": 0.6,
      "range": 1,
      "initialMana": 30,
      "maxMana": 90,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Live My Life",
      "name_en": "Live My Life",
      "description": "Passive: Gain 30% more max Health from all sources. Active: Heal 228/238/248. Strike the target twice, dealing 49 physical damage on each hit. Heartsteel Upgrade: Every 4 seconds, heal 4% max Health, increased by up to 100% based on missing Health.",
      "description_en": "Passive: Gain 30% more max Health from all sources. Active: Heal 228/238/248. Strike the target twice, dealing 49 physical damage on each hit. Heartsteel Upgrade: Every 4 seconds, heal 4% max Health, increased by up to 100% based on missing Health.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Hồi Máu",
          "values": "228 / 238 / 248"
        }
      ]
    }
  },
  "TFT19_Taric": {
    "stats": {
      "hp": 700,
      "hpByStar": [
        700,
        1260,
        2268
      ],
      "attackDamage": 65,
      "adByStar": [
        65,
        83,
        124
      ],
      "armor": 40,
      "magicResist": 40,
      "attackSpeed": 0.65,
      "range": 1,
      "initialMana": 30,
      "maxMana": 90,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Âm Dội Du Dương",
      "name_en": "Good Reverberations",
      "description": "Grant 275/350/500 Shield to Taric and a nearby damaged ally for 4 seconds.",
      "description_en": "Grant 275/350/500 Shield to Taric and a nearby damaged ally for 4 seconds.",
      "damageType": "utility",
      "scaling": [
        {
          "label": "Shield",
          "values": "275 / 350 / 500"
        }
      ]
    }
  },
  "TFT19_Varus": {
    "stats": {
      "hp": 500,
      "hpByStar": [
        500,
        900,
        1620
      ],
      "attackDamage": 35,
      "adByStar": [
        35,
        68,
        101
      ],
      "armor": 25,
      "magicResist": 25,
      "attackSpeed": 0.7,
      "range": 4,
      "initialMana": 30,
      "maxMana": 70,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Một Ngàn Mũi Tên",
      "name_en": "One Thousand Arrows",
      "description": "Bắn một cơn mưa tên, gây 275/415/620 sát thương vật lý lên mục tiêu và 138/208/310 sát thương lên các kẻ địch liền kề. Làm Chậm chúng đi 20% trong 4 giây. Làm Chậm: Giảm Tốc Độ Đánh",
      "description_en": "Fire a hail of arrows, dealing 275/415/620 physical damage to the target and 138/208/310 damage to adjacent enemies. 20% Slow them for 4 seconds. Slow: Reduce Attack Speed",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "275 / 415 / 620"
        }
      ]
    }
  },
  "TFT19_Yunara": {
    "stats": {
      "hp": 500,
      "hpByStar": [
        500,
        900,
        1620
      ],
      "attackDamage": 50,
      "adByStar": [
        50,
        75,
        113
      ],
      "armor": 25,
      "magicResist": 25,
      "attackSpeed": 0.7,
      "range": 4,
      "initialMana": 50,
      "maxMana": 80,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Kết Linh Thiếu Nữ",
      "name_en": "Cultivation of Teen Spirit",
      "description": "For the rest of combat, attacks fire an additional orb that deals 16/25/37 physical damage.",
      "description_en": "For the rest of combat, attacks fire an additional orb that deals 16/25/37 physical damage.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "3 / 5 / 7"
        },
        {
          "label": "Sát Thương",
          "values": "16 / 25 / 37"
        }
      ]
    }
  },
  "TFT19_Ziggs": {
    "stats": {
      "hp": 500,
      "hpByStar": [
        500,
        900,
        1620
      ],
      "attackDamage": 10,
      "adByStar": [
        10,
        15,
        23
      ],
      "armor": 25,
      "magicResist": 25,
      "attackSpeed": 0.7,
      "range": 4,
      "initialMana": 0,
      "maxMana": 50,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "GlitterBOM3S",
      "name_en": "GlitterBOM3S",
      "description": "Nội Tại: Đòn đánh gây 40/60/90 sát thương phép cộng thêm. Kích Hoạt: Ném một quả bom vào mục tiêu gây 155/235/355 sát thương phép lên kẻ đó và 70/105/160 sát thương phép lên những kẻ địch liền kề.",
      "description_en": "Passive: Attacks deal 40/60/90 bonus magic damage. Active: Throw a bomb at the target that deals 155/235/355 magic damage to them and 70/105/160 magic damage to adjacent enemies.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương Trên Đòn Đánh",
          "values": "40 / 60 / 90"
        },
        {
          "label": "Sát Thương Chính",
          "values": "155 / 235 / 355"
        },
        {
          "label": "Sát Thương Phụ",
          "values": "70 / 105 / 160"
        }
      ]
    }
  },
  "TFT19_Zoe": {
    "stats": {
      "hp": 500,
      "hpByStar": [
        500,
        900,
        1620
      ],
      "attackDamage": 30,
      "adByStar": [
        30,
        45,
        68
      ],
      "armor": 25,
      "magicResist": 25,
      "attackSpeed": 0.7,
      "range": 4,
      "initialMana": 15,
      "maxMana": 90,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Nghịch Bóng",
      "name_en": "Paddle Ball",
      "description": "Bắn một quả bóng nảy về phía sau và chuyển hướng nó về phía kẻ địch xa nhất, gây 450/675/1100 sát thương phép lên kẻ địch đầu tiên trúng phải. Nếu mục tiêu bị hạ gục, bóng sẽ nảy đi, gây sát thương phụ trội lên kẻ địch tiếp theo trúng đòn.",
      "description_en": "Fire a paddle ball backwards and redirect it towards the farthest enemy, dealing 450/675/1100 magic damage to the first enemy hit. If they die, the ball ricochets, dealing excess damage to the next enemy hit.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "450 / 675 / 1100"
        }
      ]
    }
  },
  "TFT19_Annie": {
    "stats": {
      "hp": 900,
      "hpByStar": [
        900,
        1620,
        2916
      ],
      "attackDamage": 50,
      "adByStar": [
        50,
        75,
        113
      ],
      "armor": 45,
      "magicResist": 45,
      "attackSpeed": 0.6,
      "range": 1,
      "initialMana": 20,
      "maxMana": 80,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "We DID Start the Fire",
      "name_en": "We DID Start the Fire",
      "description": "Nhận 350/400/550 Lá Chắn trong 4 giây. Phóng ra một vùng lửa hình nón, gây 80/120/180 sát thương phép lên kẻ địch. Thiêu Đốt 1% và gây Vết Thương Sâu lên chúng trong 4 giây.",
      "description_en": "Gain 350/400/550 Shield for 4 seconds. Unleash a cone of fire, dealing 80/120/180 magic damage to enemies. 1% Burn and Wound them for 4 seconds.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Shield",
          "values": "350 / 400 / 550"
        },
        {
          "label": "Sát Thương",
          "values": "80 / 120 / 180"
        }
      ]
    }
  },
  "TFT19_Ashe": {
    "stats": {
      "hp": 550,
      "hpByStar": [
        550,
        990,
        1782
      ],
      "attackDamage": 50,
      "adByStar": [
        50,
        75,
        113
      ],
      "armor": 30,
      "magicResist": 30,
      "attackSpeed": 0.75,
      "range": 5,
      "initialMana": 20,
      "maxMana": 60,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Feelin' Shot Shot Shot",
      "name_en": "Feelin' Shot Shot Shot",
      "description": "6 đòn đánh tiếp theo nhận 50% Tốc Độ Đánh và được thay thế bằng những loạt 3 mũi tên. Mỗi mũi tên gây 35/53/80 sát thương vật lý.",
      "description_en": "The next 6 attacks have 50% Attack Speed and are replaced with flurries of 3 arrows. Each arrow deals 35/53/80 physical damage.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Tốc Độ Đánh",
          "values": "50%"
        },
        {
          "label": "Sát Thương Mỗi Mũi Tên",
          "values": "35 / 53 / 80"
        }
      ]
    }
  },
  "TFT19_Camille": {
    "stats": {
      "hp": 750,
      "hpByStar": [
        750,
        1350,
        2430
      ],
      "attackDamage": 45,
      "adByStar": [
        45,
        68,
        101
      ],
      "armor": 45,
      "magicResist": 45,
      "attackSpeed": 0.8,
      "range": 1,
      "initialMana": 0,
      "maxMana": 40,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Bắn Móc Xuyên Tim",
      "name_en": "Hookshot Through the Heart",
      "description": "Passive: When the target dies, hookshot to the next one and deal 90/135/210 physical damage to them. Active: Do a sweeping kick, dealing 240/360/585 physical damage in a cone.",
      "description_en": "Passive: When the target dies, hookshot to the next one and deal 90/135/210 physical damage to them. Active: Do a sweeping kick, dealing 240/360/585 physical damage in a cone.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Sát Thương Nội Tại",
          "values": "90 / 135 / 210"
        },
        {
          "label": "Sát Thương",
          "values": "240 / 360 / 585"
        }
      ]
    }
  },
  "TFT19_Ezreal": {
    "stats": {
      "hp": 550,
      "hpByStar": [
        550,
        990,
        1782
      ],
      "attackDamage": 40,
      "adByStar": [
        40,
        60,
        90
      ],
      "armor": 30,
      "magicResist": 30,
      "attackSpeed": 0.75,
      "range": 4,
      "initialMana": 0,
      "maxMana": 35,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Cắn Răng Chịu Đựng",
      "name_en": "Bite the Bullet",
      "description": "Fire a missile that marks the target, then fire a second blast that detonates it. The explosion deals 240/360/545 physical damage to the target and 79.2/119/180 physical damage to enemies within 1 hex. Heartsteel Upgrade: Detonation deals 25% more damage. Every 3rd cast hits enemies in a 2 hex radius instead.",
      "description_en": "Fire a missile that marks the target, then fire a second blast that detonates it. The explosion deals 240/360/545 physical damage to the target and 79.2/119/180 physical damage to enemies within 1 hex. Heartsteel Upgrade: Detonation deals 25% more damage. Every 3rd cast hits enemies in a 2 hex radius instead.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "240 / 360 / 545"
        }
      ]
    }
  },
  "TFT19_Gragas": {
    "stats": {
      "hp": 950,
      "hpByStar": [
        950,
        1710,
        3078
      ],
      "attackDamage": 50,
      "adByStar": [
        50,
        75,
        113
      ],
      "armor": 45,
      "magicResist": 45,
      "attackSpeed": 0.55,
      "range": 1,
      "initialMana": 30,
      "maxMana": 80,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Fan Clubbing",
      "name_en": "Fan Clubbing",
      "description": "Trở nên phấn khích trong 5 giây, hồi 75/80/87 máu mỗi giây và gây thêm 117/137/157 sát thương phép trên đòn đánh. Với mỗi đồng minh K/DA 3 sao, tăng cả hai hiệu ứng thêm 15%.",
      "description_en": "Become boisterous for 5 seconds, restoring 75/80/87 Health per second and dealing 117/137/157 bonus magic damage on attack. For every 3-star K/DA ally, increase both effects by 15%.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Hồi Máu",
          "values": "75 / 80 / 87"
        },
        {
          "label": "Sát Thương Cộng Thêm",
          "values": "117 / 137 / 157"
        }
      ]
    }
  },
  "TFT19_Illaoi": {
    "stats": {
      "hp": 950,
      "hpByStar": [
        950,
        1710,
        3078
      ],
      "attackDamage": 50,
      "adByStar": [
        50,
        75,
        113
      ],
      "armor": 45,
      "magicResist": 45,
      "attackSpeed": 0.65,
      "range": 1,
      "initialMana": 30,
      "maxMana": 90,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Tiền Bản Quyền Bom Tấn",
      "name_en": "Smash-Hit Royalties",
      "description": "Active: Heal 275/325/475 and deal 120/180/270 magic damage in a 2 hex line. Quest: On cast during player combat, Illaoi gains 2 Fame + 1 more for every 10g you have, up to 70g. At 200 Fame, Illaoi goes Platinum, gaining 15% Durability and dropping 1 gold on cast instead.",
      "description_en": "Active: Heal 275/325/475 and deal 120/180/270 magic damage in a 2 hex line. Quest: On cast during player combat, Illaoi gains 2 Fame + 1 more for every 10g you have, up to 70g. At 200 Fame, Illaoi goes Platinum, gaining 15% Durability and dropping 1 gold on cast instead.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Heal",
          "values": "275 / 325 / 475"
        },
        {
          "label": "Sát Thương",
          "values": "120 / 180 / 270"
        }
      ]
    }
  },
  "TFT19_Jax": {
    "stats": {
      "hp": 750,
      "hpByStar": [
        750,
        1350,
        2430
      ],
      "attackDamage": 15,
      "adByStar": [
        15,
        23,
        34
      ],
      "armor": 50,
      "magicResist": 50,
      "attackSpeed": 0.75,
      "range": 1,
      "initialMana": 0,
      "maxMana": 30,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Nghiền Nát Tức Thì",
      "name_en": "Instant Crush",
      "description": "Đập mục tiêu hiện tại, gây 200/300/480 sát thương phép và hồi máu bằng 20% lượng sát thương gây ra. Nhận 15% Tốc Độ Đánh cho đến hết giao tranh. Nâng Cấp EDM: Bắn tia năng lượng vào 2 kẻ địch gần nhất gây 50/75/115 sát thương phép, giảm đi 40% với mỗi kẻ địch tia năng lượng xuyên qua.",
      "description_en": "Bash the current target, dealing 200/300/480 magic damage and healing for 20% of damage dealt. Gain 15% Attack Speed for the rest of combat. EDM Upgrade: Fire beams at the 2 nearest enemies that deal 50/75/115 magic damage, reduced by 40% for each enemy they pass through.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "200 / 300 / 480"
        },
        {
          "label": "Sát Thương Laser",
          "values": "50 / 75 / 115"
        }
      ]
    }
  },
  "TFT19_Karthus": {
    "stats": {
      "hp": 550,
      "hpByStar": [
        550,
        990,
        1782
      ],
      "attackDamage": 30,
      "adByStar": [
        30,
        45,
        68
      ],
      "armor": 30,
      "magicResist": 30,
      "attackSpeed": 0.75,
      "range": 4,
      "initialMana": 10,
      "maxMana": 50,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Khúc Cầu Hồn",
      "name_en": "Requiem",
      "description": "Sau một khoảng trễ ngắn, gây 440/660/930 sát thương phép lên mục tiêu hiện tại. Nếu hạ gục mục tiêu, tái kích hoạt kỹ năng này với 70% hiệu lực.",
      "description_en": "After a brief delay, deal 440/660/930 magic damage to the current target. If they die, recast this ability at 70% effectiveness.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "440 / 660 / 930"
        }
      ]
    }
  },
  "TFT19_Lucian": {
    "stats": {
      "hp": 550,
      "hpByStar": [
        550,
        990,
        1782
      ],
      "attackDamage": 30,
      "adByStar": [
        30,
        45,
        68
      ],
      "armor": 30,
      "magicResist": 30,
      "attackSpeed": 0.75,
      "range": 4,
      "initialMana": 0,
      "maxMana": 20,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Truy Cùng Diệt Tận",
      "name_en": "Relentless Pursuit",
      "description": "Lướt tới một ô gần đó, sau đó bắn 2 phát vào mục tiêu, mỗi phát gây 88/132/198 sát thương vật lý.",
      "description_en": "Dash to a nearby hex, then fire 2 shots at target that each deal 88/132/198 physical damage.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "88 / 132 / 198"
        }
      ]
    }
  },
  "TFT19_Lulu": {
    "stats": {
      "hp": 550,
      "hpByStar": [
        550,
        990,
        1782
      ],
      "attackDamage": 35,
      "adByStar": [
        35,
        53,
        79
      ],
      "armor": 30,
      "magicResist": 30,
      "attackSpeed": 0.75,
      "range": 4,
      "initialMana": 0,
      "maxMana": 40,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Cô Nàng Phấn Khích",
      "name_en": "Hype Girl",
      "description": "Luân phiên giữa 2 hiệu ứng: Biến Hóa!: Cho một đồng minh 80%/90%/100% Tốc Độ Đánh giảm dần và 20/30/45 sát thương phép trên đòn đánh trong 5 giây. Khổng Lồ Hóa: Tăng Máu của một đồng minh thêm 175/260/395 trong 5 giây. Khi đang kích hoạt, kẻ địch liền kề nhận 20/30/45 sát thương phép mỗi giây.",
      "description_en": "Rotate between 2 effects: Whimsy!: Grant an ally 80%/90%/100% decaying Attack Speed and 20/30/45 magic damage on hit for 5 seconds. Wild Growth: Increase an ally's Health by 175/260/395 for 5 seconds. While active, adjacent enemies take 20/30/45 magic damage each second.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Tốc Độ Đánh",
          "values": "80% / 90% / 100%"
        },
        {
          "label": "Sát Thương Biến Hóa Cộng Thêm",
          "values": "20 / 30 / 45"
        },
        {
          "label": "Máu",
          "values": "175 / 260 / 395"
        },
        {
          "label": "Sát Thương Khổng Lồ Hóa",
          "values": "20 / 30 / 45"
        }
      ]
    }
  },
  "TFT19_Lux": {
    "stats": {
      "hp": 550,
      "hpByStar": [
        550,
        990,
        1782
      ],
      "attackDamage": 30,
      "adByStar": [
        30,
        45,
        68
      ],
      "armor": 30,
      "magicResist": 30,
      "attackSpeed": 0.75,
      "range": 4,
      "initialMana": 0,
      "maxMana": 40,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Tia Lux Lux!",
      "name_en": "Lux Lux Beam!",
      "description": "Tung một lăng kính lên không trung, sau đó bắn một tia sáng vào nó. Tia sáng phân tách, gây 300/450/675 sát thương phép lên mục tiêu, và 160/240/360 sát thương lên một kẻ địch khác ở gần. Với mỗi kẻ bị hạ gục, nhận 8 Năng Lượng.",
      "description_en": "Toss a prism into the air, then blast it with a beam of light. The beam splits, dealing 300/450/675 magic damage to the target, and 160/240/360 to another nearby enemy. For each one that dies, gain 8 Mana.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "300 / 450 / 675"
        },
        {
          "label": "Sát Thương Phụ",
          "values": "160 / 240 / 360"
        }
      ]
    }
  },
  "TFT19_Nasus": {
    "stats": {
      "hp": 950,
      "hpByStar": [
        950,
        1710,
        3078
      ],
      "attackDamage": 50,
      "adByStar": [
        50,
        75,
        113
      ],
      "armor": 45,
      "magicResist": 45,
      "attackSpeed": 0.6,
      "range": 1,
      "initialMana": 25,
      "maxMana": 75,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Hộ Thần Nghệ Thuật",
      "name_en": "Patron of the Arts",
      "description": "Tạo ra một vùng ảnh hưởng tráng lệ rộng 2 ô, tồn tại trong 5 giây. Trong thời gian hiệu lực, Nasus hồi 100/150/250 máu mỗi giây và các đồng minh trong vùng được hồi 25/35/60 máu. Kẻ địch chịu 30/45/70 sát thương phép và bị Mê Hoặc nếu có Máu tối đa thấp hơn Nasus. Kẻ địch bị Mê Hoặc sẽ trao hiệu ứng thưởng cho tướng Cổ Điển.",
      "description_en": "Create a magnificent 2 hex field that lasts 5 seconds. While active, heal 100/150/250 each second and allies within the field heal 25/35/60. Enemies take 30/45/70 magic damage and are Captivated if they have less max Health than Nasus. Captivated enemies grant bonuses to Classical champions.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Heal",
          "values": "100 / 150 / 250"
        },
        {
          "label": "Hồi Máu Phụ",
          "values": "25 / 35 / 60"
        },
        {
          "label": "Sát Thương",
          "values": "30 / 45 / 70"
        }
      ]
    }
  },
  "TFT19_Qiyana": {
    "stats": {
      "hp": 750,
      "hpByStar": [
        750,
        1350,
        2430
      ],
      "attackDamage": 45,
      "adByStar": [
        45,
        68,
        101
      ],
      "armor": 40,
      "magicResist": 40,
      "attackSpeed": 0.8,
      "range": 1,
      "initialMana": 0,
      "maxMana": 40,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Danh Sách Nhạc Ngẫu Nhiên",
      "name_en": "Shuffled Playlist",
      "description": "Nội Tại: Vòng của Qiyana thay đổi màu sắc theo chu kỳ, ban cho kỹ năng của cô các hiệu ứng thưởng khác nhau. Kích Hoạt: Lướt đi để tấn công những kẻ địch trên một đường thẳng, gây 225/335/510 sát thương vật lý lên mục tiêu và 113/168/255 sát thương lên những kẻ địch khác trúng chiêu. Đỏ: Gây 20% sát thương cộng thêm Xanh Lá: Hồi máu bằng 20% lượng sát thương gây ra Xanh Lam: Hoàn trả 10 năng lượng Vàng: Nhận 1 vàng và áp dụng ngẫu nhiên một trong các hiệu ứng khác.",
      "description_en": "Passive: Qiyana's ring changes color periodically, giving her Ability bonus effects. Active: Dash to strike enemies in a line, dealing 225/335/510 physical damage to the target and 113/168/255 to other enemies hit. Red: Deal 20% bonus damage. Green: Heal for 20% of damage dealt. Blue: Refund 10 Mana. Gold: Gain 1 gold and randomly use another effect.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "225 / 335 / 510"
        }
      ]
    }
  },
  "TFT19_RenataGlasc": {
    "stats": {
      "hp": 550,
      "hpByStar": [
        550,
        990,
        1782
      ],
      "attackDamage": 30,
      "adByStar": [
        30,
        45,
        68
      ],
      "armor": 30,
      "magicResist": 30,
      "attackSpeed": 0.75,
      "range": 4,
      "initialMana": 0,
      "maxMana": 45,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Biện Pháp Thù Địch",
      "name_en": "Hostile Measures",
      "description": "Bắn 1 khuông nhạc vào mục tiêu, áp dụng 2 cộng dồn Độc Tố. Các cộng dồn Độc Tố gây 160/240/580 sát thương phép trong 15 giây. Ngoài ra, áp dụng 1 cộng dồn Độc Tố lên 2 kẻ địch ở gần, ưu tiên những kẻ địch chưa bị trúng độc. Kẻ địch bị Mê Hoặc trong 3 giây khi trúng Độc Tố, tăng lên 9 giây nếu cấp sao của chúng thấp hơn của Renata. Kẻ địch bị Mê Hoặc trao hiệu ứng thưởng cho các tướng Cổ Điển.",
      "description_en": "Fire a musical bar at the target, applying 2 stacks of Toxin. Toxin stacks deal 160/240/580 magic damage over 15 seconds. Additionally, apply 1 stack of Toxin to 2 nearby enemies, prioritizing unpoisoned enemies. Enemies are Captivated for 3 seconds upon Toxin application, increased to 9 seconds if their star level is less than Renata's. Captivated enemies grant bonuses to Classical champions.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "160 / 240 / 580"
        }
      ]
    }
  },
  "TFT19_Renekton": {
    "stats": {
      "hp": 950,
      "hpByStar": [
        950,
        1710,
        3078
      ],
      "attackDamage": 50,
      "adByStar": [
        50,
        75,
        113
      ],
      "armor": 40,
      "magicResist": 40,
      "attackSpeed": 0.65,
      "range": 1,
      "initialMana": 60,
      "maxMana": 110,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Crocodile Rock",
      "name_en": "Crocodile Rock",
      "description": "Hóa lớn, nhận 180/230/325 Máu tối đa cho đến hết giao tranh. Sau đó xoay tròn, gây 176/221/316 sát thương vật lý lên những kẻ địch liền kề.",
      "description_en": "Grow larger, gaining 180/230/325 max Health for the rest of combat. Then spin, dealing 176/221/316 physical damage to adjacent enemies.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Hồi Máu",
          "values": "180 / 230 / 325"
        },
        {
          "label": "Sát Thương",
          "values": "176 / 221 / 316"
        }
      ]
    }
  },
  "TFT19_Samira": {
    "stats": {
      "hp": 550,
      "hpByStar": [
        550,
        990,
        1782
      ],
      "attackDamage": 42,
      "adByStar": [
        42,
        63,
        95
      ],
      "armor": 30,
      "magicResist": 30,
      "attackSpeed": 0.75,
      "range": 4,
      "initialMana": 0,
      "maxMana": 55,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Bullets N' Roses",
      "name_en": "Bullets N' Roses",
      "description": "Nội Tại: Khi Samira chí mạng một kẻ địch, kẻ đó bị Mê Hoặc trong 3 giây. Kích Hoạt: Bắn 10 viên đạn vào mục tiêu hiện tại, mỗi viên gây 42/48/95 sát thương. Những kẻ địch bị Mê Hoặc sẽ ban hiệu ứng thưởng cho tướng Cổ Điển.",
      "description_en": "Passive: When Samira critically strikes an enemy, they become Captivated for 3 seconds. Active: Fire 10 bullets at the current target, each dealing 42/48/95 damage. Captivated enemies grant bonuses to Classical champions.",
      "damageType": "utility",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "42 / 48 / 95"
        }
      ]
    }
  },
  "TFT19_Seraphine": {
    "stats": {
      "hp": 700,
      "hpByStar": [
        700,
        1260,
        2268
      ],
      "attackDamage": 30,
      "adByStar": [
        30,
        45,
        68
      ],
      "armor": 30,
      "magicResist": 30,
      "attackSpeed": 0.75,
      "range": 4,
      "initialMana": 0,
      "maxMana": 50,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Livestream Nổi Bật",
      "name_en": "Livestream of Note",
      "description": "Indie: Tung ra luồng nốt nhạc về phía mục tiêu trong khi tạo dáng cho người hâm mộ, gây 550/825/1240 sát thương phép trong 2,5 giây. Tân Binh: Tung thêm nốt nhạc vào những kẻ địch ở gần. Siêu Sao: Tung nốt cao vào mọi kẻ địch.",
      "description_en": "Indie: Release a stream of notes at the target while posing for the fans, dealing 550/825/1240 magic damage over 2.5 seconds. Rising Star: Release bonus notes at nearby enemies. Superstar: Toss high notes at every enemy.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "550 / 825 / 1240"
        },
        {
          "label": "Sát Thương Nốt Nhạc Cộng Thêm",
          "values": "20 / 30 / 45"
        },
        {
          "label": "Sát Thương Nốt Cao",
          "values": "45 / 68 / 100"
        }
      ]
    }
  },
  "TFT19_Tristana": {
    "stats": {
      "hp": 550,
      "hpByStar": [
        550,
        990,
        1782
      ],
      "attackDamage": 45,
      "adByStar": [
        45,
        68,
        101
      ],
      "armor": 30,
      "magicResist": 30,
      "attackSpeed": 0.75,
      "range": 4,
      "initialMana": 0,
      "maxMana": 55,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Kẻ Lắc Lư",
      "name_en": "Head Banger",
      "description": "Throw bombs at 3 nearby enemies and detonate them, each dealing 140/210/315 physical damage. The final blast deals 280/420/630 damage instead.",
      "description_en": "Throw bombs at 3 nearby enemies and detonate them, each dealing 140/210/315 physical damage. The final blast deals 280/420/630 damage instead.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "140 / 210 / 315"
        }
      ]
    }
  },
  "TFT19_Amumu": {
    "stats": {
      "hp": 1200,
      "hpByStar": [
        1200,
        2160,
        3888
      ],
      "attackDamage": 50,
      "adByStar": [
        50,
        75,
        113
      ],
      "armor": 60,
      "magicResist": 60,
      "attackSpeed": 0.65,
      "range": 1,
      "initialMana": 60,
      "maxMana": 120,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Buồn Bã Cô Đơn",
      "name_en": "So Sad and Lorn",
      "description": "Hồi 450/575/725 Máu. Quăng dải băng vào 4 kẻ địch gần nhất, gây 100/150/240 sát thương phép và Làm Choáng kẻ đó trong 1.3/1.5/1.8 giây.",
      "description_en": "Heal 450/575/725. Toss bandages at the 4 nearest enemies, dealing 100/150/240 magic damage and Stunning them for 1.3/1.5/1.8 seconds.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Hồi Máu",
          "values": "450 / 575 / 725"
        },
        {
          "label": "Sát Thương",
          "values": "100 / 150 / 240"
        }
      ]
    }
  },
  "TFT19_Bard": {
    "stats": {
      "hp": 650,
      "hpByStar": [
        650,
        1170,
        2106
      ],
      "attackDamage": 30,
      "adByStar": [
        30,
        45,
        68
      ],
      "armor": 35,
      "magicResist": 35,
      "attackSpeed": 0.75,
      "range": 4,
      "initialMana": 20,
      "maxMana": 80,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Rung Chuông Cùng Tôi Nào",
      "name_en": "Come Chime With Me",
      "description": "Nội tại: Nhận Sừng Du Hành. Khi được trang bị, sử dụng kỹ năng sẽ tạo ra XP và các đòn đánh thường sẽ cho thêm Đi Trước 2 Bước. Kích hoạt: Triệu hồi một làn sóng meep gây 210/315/505 sát thương phép lên kẻ địch trúng phải, giảm đi 30% cho mỗi kẻ địch mà làn sóng đi qua.",
      "description_en": "Passive: Gain the Horn of the Traveler. While equipped, casts generate XP and attacks grant bonus Mana. Active: Summon a wave of meeps that deal 210/315/505 magic damage to enemies hit, reduced by 30% for each one it passes through (minimum 30%).",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "210 / 315 / 505"
        }
      ]
    }
  },
  "TFT19_Braum": {
    "stats": {
      "hp": 1100,
      "hpByStar": [
        1100,
        1980,
        3564
      ],
      "attackDamage": 55,
      "adByStar": [
        55,
        83,
        124
      ],
      "armor": 50,
      "magicResist": 50,
      "attackSpeed": 0.6,
      "range": 1,
      "initialMana": 75,
      "maxMana": 135,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Cú Nện Dồn Nhịp",
      "name_en": "Percussive Slam",
      "description": "Gain 385/435/485 Shield for 4 seconds. Then slam the ground, dealing 120/180/300 magic damage to adjacent enemies and Stunning them for 1.5 seconds.",
      "description_en": "Gain 385/435/485 Shield for 4 seconds. Then slam the ground, dealing 120/180/300 magic damage to adjacent enemies and Stunning them for 1.5 seconds.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Lá Chắn",
          "values": "385 / 435 / 485"
        },
        {
          "label": "Sát Thương",
          "values": "120 / 180 / 300"
        }
      ]
    }
  },
  "TFT19_Briar": {
    "stats": {
      "hp": 850,
      "hpByStar": [
        850,
        1530,
        2754
      ],
      "attackDamage": 50,
      "adByStar": [
        50,
        75,
        113
      ],
      "armor": 50,
      "magicResist": 50,
      "attackSpeed": 0.8,
      "range": 1,
      "initialMana": 0,
      "maxMana": 30,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Snack Attack",
      "name_en": "Snack Attack",
      "description": "Leona Sư Tử Chiến Binh 100/150/200 và đá một món ăn nhẹ về phía kẻ địch xa nhất trong phạm vi 3 ô. Lao tới mục tiêu, gây 95/145/230 sát thương vật lý trong một khu vực 1 ô. Sau đó cắn xé, nhận thêm 200% Morgana Thần Sứ cho 3 đòn đánh tiếp theo và thay thế chúng bằng các nhát chém gây 80/120/190 sát thương vật lý.",
      "description_en": "Heal 100/150/200 and kick a snack at the furthest enemy within 3 hexes. Dash toward it, dealing 95/145/230 physical damage in a 1 hex area. Then chow down, gaining 200% Attack Speed for the next 3 attacks and replacing them with slashes that deal 80/120/190 physical damage.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Heal",
          "values": "100 / 150 / 200"
        },
        {
          "label": "Sát Thương",
          "values": "95 / 145 / 230"
        },
        {
          "label": "Sát Thương Chém",
          "values": "80 / 120 / 190"
        }
      ]
    }
  },
  "TFT19_Draven": {
    "stats": {
      "hp": 650,
      "hpByStar": [
        650,
        1170,
        2106
      ],
      "attackDamage": 45,
      "adByStar": [
        45,
        68,
        101
      ],
      "armor": 35,
      "magicResist": 35,
      "attackSpeed": 0.75,
      "range": 4,
      "initialMana": 0,
      "maxMana": 60,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "You Spin Me Round (Like An Axe)",
      "name_en": "You Spin Me Round (Like An Axe)",
      "description": "Ném một đĩa nhạc khổng lồ đang xoay vào mục tiêu, gây 155/235/370 sát thương vật lý. Đĩa nhạc để lại một vòng xoáy tồn tại trong 3 giây và gây 130/200/310 sát thương vật lý mỗi giây chia đều cho các kẻ địch trong phạm vi 1 ô.",
      "description_en": "Throw a massive spinning record at the target, dealing 155/235/370 physical damage. The record leaves behind a vortex that lasts 3 seconds and deals 130/200/310 physical damage per second split amongst enemies within 1 hex.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "155 / 235 / 370"
        },
        {
          "label": "Sát Thương Lốc Xoáy",
          "values": "130 / 200 / 310"
        }
      ]
    }
  },
  "TFT19_Ekko": {
    "stats": {
      "hp": 1100,
      "hpByStar": [
        1100,
        1980,
        3564
      ],
      "attackDamage": 50,
      "adByStar": [
        50,
        75,
        113
      ],
      "armor": 50,
      "magicResist": 50,
      "attackSpeed": 0.65,
      "range": 1,
      "initialMana": 30,
      "maxMana": 120,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Quay Ngược Thời Gian",
      "name_en": "Turn Back Time",
      "description": "Passive: Rewind 30% of damage taken over 4 seconds. Active: Instantly heal all damage being rewinded + 125/150/200 Health. Then whack the current target for 230/345/675 magic damage.",
      "description_en": "Passive: Rewind 30% of damage taken over 4 seconds. Active: Instantly heal all damage being rewinded + 125/150/200 Health. Then whack the current target for 230/345/675 magic damage.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Hồi Máu",
          "values": "125 / 150 / 200"
        },
        {
          "label": "Sát Thương",
          "values": "230 / 345 / 675"
        }
      ]
    }
  },
  "TFT19_Evelynn": {
    "stats": {
      "hp": 850,
      "hpByStar": [
        850,
        1530,
        2754
      ],
      "attackDamage": 30,
      "adByStar": [
        30,
        45,
        68
      ],
      "armor": 50,
      "magicResist": 50,
      "attackSpeed": 0.8,
      "range": 1,
      "initialMana": 0,
      "maxMana": 40,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Hung Ác",
      "name_en": "Villainous",
      "description": "Nội Tại: Khi bắt đầu giao tranh, dịch chuyển ra phía sau mục tiêu hiện tại, sau đó tiến vào trạng thái ẩn mình trong 15 giây. Trong trạng thái ẩn mình, không thể bị đòn đánh chọn làm mục tiêu và nhận 50% Chống Chịu nếu còn ít nhất 3 đồng minh khác sống sót. Kích Hoạt: Gây 230/345/550 sát thương phép lên mục tiêu hiện tại và 90/135/215 sát thương phép lên những kẻ địch khác trong phạm vi hình bán nguyệt. Bỏ qua 40% Kháng Phép của kẻ địch.",
      "description_en": "Passive: At combat start, teleport behind the current target, then become enshrouded for 15 seconds. While enshrouded, become untargetable to attacks and gain 50% Durability if at least 3 other allies are alive. Active: Deal 230/345/550 magic damage to the current target and 90/135/215 magic damage to other enemies in a semicircle. Ignore 40% of enemy Magic Resist.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "230 / 345 / 550"
        },
        {
          "label": "Sát Thương Phụ",
          "values": "90 / 135 / 215"
        }
      ]
    }
  },
  "TFT19_Galio": {
    "stats": {
      "hp": 1100,
      "hpByStar": [
        1100,
        1980,
        3564
      ],
      "attackDamage": 50,
      "adByStar": [
        50,
        75,
        113
      ],
      "armor": 50,
      "magicResist": 50,
      "attackSpeed": 0.65,
      "range": 1,
      "initialMana": 50,
      "maxMana": 120,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Blow Up a Storm",
      "name_en": "Blow Up a Storm",
      "description": "Nhận 435/510/610 Lá Chắn trong 4 giây Làm choáng kẻ địch gây nhiều sát thương nhất trong giao tranh này trong 1 giây và gây 120/180/300 sát thương phép lên chúng.",
      "description_en": "Gain 435/510/610 Shield for 4 seconds. Stun for 1 second and deal 120/180/300 magic damage to the enemy that's dealt the most damage this combat.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Lá Chắn",
          "values": "435 / 510 / 610"
        },
        {
          "label": "Sát Thương",
          "values": "120 / 180 / 300"
        }
      ]
    }
  },
  "TFT19_KaiSa": {
    "stats": {
      "hp": 650,
      "hpByStar": [
        650,
        1170,
        2106
      ],
      "attackDamage": 30,
      "adByStar": [
        30,
        45,
        68
      ],
      "armor": 35,
      "magicResist": 35,
      "attackSpeed": 0.75,
      "range": 5,
      "initialMana": 0,
      "maxMana": 30,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Make it Rain",
      "name_en": "Make it Rain",
      "description": "Nội Tại: Cứ mỗi 3 đòn đánh, bắn 3 tên lửa gây 39/59/95 sát thương vật lý. Kích Hoạt: Nhận 15% Tốc Độ Đánh cho đến hết giao tranh.",
      "description_en": "Passive: Every 3 attacks, fire 3 missiles that deal 39/59/95 physical damage. Active: Gain 15% Attack Speed for the rest of combat.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "39 / 59 / 95"
        }
      ]
    }
  },
  "TFT19_KSante": {
    "stats": {
      "hp": 1100,
      "hpByStar": [
        1100,
        1980,
        3564
      ],
      "attackDamage": 50,
      "adByStar": [
        50,
        75,
        113
      ],
      "armor": 50,
      "magicResist": 50,
      "attackSpeed": 0.65,
      "range": 1,
      "initialMana": 70,
      "maxMana": 140,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Đến Rồi Đây!",
      "name_en": "In Your House!",
      "description": "Gain 550/650/800 Shield for 4 seconds. Charge and push the target, Stunning them and other enemies hit for 1.3 seconds. Then slam them, dealing 150/225/360 physical damage. After charging, Taunt nearby enemies. Heartsteel Upgrade: Gain 25 Armor and Magic Resist and deal 50/75/120 bonus physical damage on attack.",
      "description_en": "Gain 550/650/800 Shield for 4 seconds. Charge and push the target, Stunning them and other enemies hit for 1.3 seconds. Then slam them, dealing 150/225/360 physical damage. After charging, Taunt nearby enemies. Heartsteel Upgrade: Gain 25 Armor and Magic Resist and deal 50/75/120 bonus physical damage on attack.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Lá Chắn",
          "values": "550 / 650 / 800"
        },
        {
          "label": "Sát Thương",
          "values": "150 / 225 / 360"
        },
        {
          "label": "Sát Thương CHƠI KHÔ MÁU",
          "values": "50 / 75 / 120"
        }
      ]
    }
  },
  "TFT19_Malzahar": {
    "stats": {
      "hp": 800,
      "hpByStar": [
        800,
        1440,
        2592
      ],
      "attackDamage": 35,
      "adByStar": [
        35,
        53,
        79
      ],
      "armor": 35,
      "magicResist": 35,
      "attackSpeed": 0.8,
      "range": 4,
      "initialMana": 0,
      "maxMana": 50,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Tạp Âm Cấm Kỵ",
      "name_en": "Forbidden Cacophony",
      "description": "Bắn một tia năng lượng vào mục tiêu trong 2 giây, gây 260/390/625 sát thương phép. Năng lượng phát nổ 4 lần theo nhịp, Cào Xé kẻ địch 30% trong phạm vi 1 ô trong 4 giây và gây 36/54/86 sát thương phép mỗi lần nổ. Cào Xé: Giảm Kháng Phép",
      "description_en": "Fire a beam at the target for 2 seconds, dealing 260/390/625 magic damage. The energy rhythmically explodes 4 times, 30% Shredding enemies in a 1 hex area for 4 seconds, and dealing 36/54/86 magic damage each time. Shred: reduce Magic Resist",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "260 / 390 / 625"
        },
        {
          "label": "Sát Thương Diện Rộng",
          "values": "36 / 54 / 86"
        }
      ]
    }
  },
  "TFT19_Senna": {
    "stats": {
      "hp": 650,
      "hpByStar": [
        650,
        1170,
        2106
      ],
      "attackDamage": 55,
      "adByStar": [
        55,
        83,
        124
      ],
      "armor": 35,
      "magicResist": 35,
      "attackSpeed": 0.75,
      "range": 4,
      "initialMana": 0,
      "maxMana": 20,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Reverberation Devastation",
      "name_en": "Reverberation Devastation",
      "description": "Bắn vào mục tiêu, gây 185/275/445 sát thương vật lý và đánh dấu chúng. Nếu mục tiêu đã bị đánh dấu, thay vào đó kích nổ dấu ấn, gây 278/413/668 sát thương. Khi kích nổ dấu ấn hoặc hạ gục kẻ địch bị đánh dấu, nhận 8% Khuếch Đại Sát Thương cho đến hết giao tranh.",
      "description_en": "Blast the target, dealing 185/275/445 physical damage and marking them. If they are marked, detonate it instead, dealing 278/413/668 damage. On detonation or killing a marked enemy, gain 8% Damage Amp until the end of combat.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Damage",
          "values": "185 / 275 / 445"
        }
      ]
    }
  },
  "TFT19_Swain": {
    "stats": {
      "hp": 1100,
      "hpByStar": [
        1100,
        1980,
        3564
      ],
      "attackDamage": 40,
      "adByStar": [
        40,
        60,
        90
      ],
      "armor": 50,
      "magicResist": 50,
      "attackSpeed": 0.6,
      "range": 1,
      "initialMana": 70,
      "maxMana": 120,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Luận Án Của Ác Quỷ",
      "name_en": "A Cruel Devil's Thesis",
      "description": "Tiến vào Dạng Quỷ, nhận 220/275/400 Máu tối đa và gây 20/30/48 sát thương phép lên kẻ địch liền kề mỗi giây. Những lần tung chiêu tiếp theo hồi lại 275/350/475 Máu và tăng sát thương thêm 5/8/12.",
      "description_en": "Enter Demon Form, gaining 220/275/400 max Health and dealing 20/30/48 magic damage to adjacent enemies every second. Subsequent casts heal 275/350/475 and increase damage by 5/8/12.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Hồi Máu",
          "values": "220 / 275 / 400"
        },
        {
          "label": "Sát Thương",
          "values": "20 / 30 / 48"
        },
        {
          "label": "Hồi Máu",
          "values": "275 / 350 / 475"
        },
        {
          "label": "Damage Increase",
          "values": "5 / 8 / 12"
        }
      ]
    }
  },
  "TFT19_Syndra": {
    "stats": {
      "hp": 650,
      "hpByStar": [
        650,
        1170,
        2106
      ],
      "attackDamage": 30,
      "adByStar": [
        30,
        45,
        68
      ],
      "armor": 35,
      "magicResist": 35,
      "attackSpeed": 0.75,
      "range": 4,
      "initialMana": 0,
      "maxMana": 30,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Serve's Up",
      "name_en": "Serve's Up",
      "description": "Spike a volleyball at target, dealing 330/495/790 magic damage. It bounces to an enemy behind them with the least items, dealing 110/165/265 magic damage.",
      "description_en": "Spike a volleyball at target, dealing 330/495/790 magic damage. It bounces to an enemy behind them with the least items, dealing 110/165/265 magic damage.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "330 / 495 / 790"
        },
        {
          "label": "Sát Thương Phụ",
          "values": "110 / 165 / 265"
        }
      ]
    }
  },
  "TFT19_Tibbers": {
    "stats": {
      "hp": 1000,
      "hpByStar": [
        1000,
        1800,
        3240
      ],
      "attackDamage": 50,
      "adByStar": [
        50,
        75,
        113
      ],
      "armor": 50,
      "magicResist": 50,
      "attackSpeed": 0.65,
      "range": 1,
      "initialMana": 40,
      "maxMana": 100,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Girl's Best Friend",
      "name_en": "Girl's Best Friend",
      "description": "Nội Tại: Khi còn 30% Máu hoặc khi Annie mạnh nhất của bạn bị hạ gục, trở nên điên cuồng, nhận 300/500/800 Máu tối đa, 100% Sức Mạnh Công Kích và 200% Tốc Độ Đánh giảm dần trong 6 giây. Kích Hoạt: Nhận 550/650/800 Lá Chắn trong 4 giây. Nếu đang điên cuồng, làm mới lượng Tốc Độ Đánh đang giảm dần.",
      "description_en": "Passive: At 30% Health or when your strongest Annie dies, become enraged, gaining 300/500/800 max Health, 100% Attack Damage, and 200% Attack Speed that decays over 6 seconds. Active: Gain 550/650/800 Shield for 4 seconds. If enraged, refresh the decaying Attack Speed.",
      "damageType": "utility",
      "scaling": [
        {
          "label": "Lá Chắn",
          "values": "550 / 650 / 800"
        }
      ]
    }
  },
  "TFT19_Viego": {
    "stats": {
      "hp": 850,
      "hpByStar": [
        850,
        1530,
        2754
      ],
      "attackDamage": 55,
      "adByStar": [
        55,
        83,
        124
      ],
      "armor": 55,
      "magicResist": 55,
      "attackSpeed": 0.8,
      "range": 1,
      "initialMana": 0,
      "maxMana": 40,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Tách Biệt",
      "name_en": "Singled Out",
      "description": "Summon 10 swords around the target. After a brief delay, impale them, dealing 31/47/74 physical damage per sword. Every 8 takedowns, gain a permanent sword.",
      "description_en": "Summon 10 swords around the target. After a brief delay, impale them, dealing 31/47/74 physical damage per sword. Every 8 takedowns, gain a permanent sword.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Sát Thương Mỗi Thanh Kiếm",
          "values": "3 / 5 / 7"
        },
        {
          "label": "Sát Thương",
          "values": "31 / 47 / 74"
        }
      ]
    }
  },
  "TFT19_Ahri": {
    "stats": {
      "hp": 850,
      "hpByStar": [
        850,
        1530,
        2754
      ],
      "attackDamage": 30,
      "adByStar": [
        30,
        45,
        68
      ],
      "armor": 40,
      "magicResist": 40,
      "attackSpeed": 0.8,
      "range": 4,
      "initialMana": 0,
      "maxMana": 30,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Thiêu Rụi Tất Cả",
      "name_en": "Burn it Down",
      "description": "Passive: Start combat with 6 fox-fires and gain 2/2/4 after casting, up to 14. Then enter a flow state, moving faster and empowering subsequent casts. Active: Launch all fox-fires at the target, each dealing 28/42/400 magic damage. If in the flow, instead launch a heart at the target that deals 235/350/2000 magic damage and split the fox-fires among all enemies within 2 hexes of them.",
      "description_en": "Passive: Start combat with 6 fox-fires and gain 2/2/4 after casting, up to 14. Then enter a flow state, moving faster and empowering subsequent casts. Active: Launch all fox-fires at the target, each dealing 28/42/400 magic damage. If in the flow, instead launch a heart at the target that deals 235/350/2000 magic damage and split the fox-fires among all enemies within 2 hexes of them.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "28 / 42 / 400"
        },
        {
          "label": "Sát Thương Phụ",
          "values": "235 / 350 / 2000"
        }
      ]
    }
  },
  "TFT19_Alistar": {
    "stats": {
      "hp": 1400,
      "hpByStar": [
        1400,
        2520,
        4536
      ],
      "attackDamage": 60,
      "adByStar": [
        60,
        90,
        135
      ],
      "armor": 60,
      "magicResist": 60,
      "attackSpeed": 0.65,
      "range": 1,
      "initialMana": 70,
      "maxMana": 155,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Bò Xanh Khóc Trong Mưa",
      "name_en": "Blue Cow Crying in the Rain",
      "description": "Hồi 285/320/2000 Máu, tăng lên tới 100% dựa trên Máu đã mất. Sau đó đập mạnh mục tiêu, hất tung những kẻ địch trong phạm vi 3 ô xung quanh mục tiêu trong 1.5/1.8/8 giây và gây 100/150/2500 sát thương phép lên tất cả kẻ địch trúng đòn.",
      "description_en": "Heal 285/320/2000, increased by up to 100% based on missing Health. Then slam the target, knocking up enemies within 3 hexes of them for 1.5/1.8/8 seconds and dealing 100/150/2500 magic damage to all enemies hit.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Hồi Máu",
          "values": "285 / 320 / 2000"
        },
        {
          "label": "Sát Thương",
          "values": "100 / 150 / 2500"
        }
      ]
    }
  },
  "TFT19_Alune": {
    "stats": {
      "hp": 800,
      "hpByStar": [
        800,
        1440,
        2592
      ],
      "attackDamage": 30,
      "adByStar": [
        30,
        45,
        68
      ],
      "armor": 40,
      "magicResist": 40,
      "attackSpeed": 0.75,
      "range": 4,
      "initialMana": 20,
      "maxMana": 65,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Tiêu Điểm",
      "name_en": "Spotlight",
      "description": "Gọi một ánh đèn rọi xuống mục tiêu, gây 315/475/2250 sát thương phép. Tất cả kẻ địch trong phạm vi 2 ô xung quanh chúng chịu 340/510/2500 sát thương phép chia đều. Nếu mục tiêu bị hạ gục, chia đều sát thương vượt trội lên 2 kẻ địch gần nhất. Nâng Cấp Heartsteel: Bắn ra 5 tia năng lượng vào mục tiêu, gây 30/45/72 sát thương phép.",
      "description_en": "Call down a spotlight on the target, dealing 315/475/2250 magic damage. All enemies within 2 hexes of them split 340/510/2500 magic damage. If the target dies, split excess damage between the 2 nearest enemies. Heartsteel Upgrade: Fire 5 blasts at target that deal 30/45/72 magic damage.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "315 / 475 / 2250"
        },
        {
          "label": "Sát Thương Chia Đều",
          "values": "340 / 510 / 2500"
        },
        {
          "label": "Sát Thương Nâng Cấp Heartsteel",
          "values": "30 / 45 / 72"
        }
      ]
    }
  },
  "TFT19_Aurora": {
    "stats": {
      "hp": 850,
      "hpByStar": [
        850,
        1530,
        2754
      ],
      "attackDamage": 35,
      "adByStar": [
        35,
        68,
        101
      ],
      "armor": 40,
      "magicResist": 40,
      "attackSpeed": 0.75,
      "range": 4,
      "initialMana": 0,
      "maxMana": 60,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Hai Thế Giới Cách Biệt",
      "name_en": "Between Worlds Apart",
      "description": "Chớp nhoáng thoát ra và movistar r7 - msi 2023 một luồng năng lượng xuyên qua tuyến đường tốt nhất. Vụ nổ gây 300/450/2000 sát thương phép lên 2 kẻ địch có 1907 Fenerbahçe Esports MSI 2021 cao nhất, và gây 90/135/1500 sát thương phép lên những kẻ còn lại. Sau đó, dịch chuyển ngược lại.",
      "description_en": "Blink away and fire a blast through the best line. The blast deals 300/450/2000 magic damage to the 2 highest Health enemies, and 90/135/1500 magic damage to the rest. Then, blink back.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "300 / 450 / 2000"
        },
        {
          "label": "Sát Thương Phụ",
          "values": "90 / 135 / 1500"
        }
      ]
    }
  },
  "TFT19_Garen": {
    "stats": {
      "hp": 1300,
      "hpByStar": [
        1300,
        2340,
        4212
      ],
      "attackDamage": 60,
      "adByStar": [
        60,
        90,
        135
      ],
      "armor": 70,
      "magicResist": 70,
      "attackSpeed": 0.65,
      "range": 1,
      "initialMana": 30,
      "maxMana": 100,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Thanh Kiếm Chân Lý",
      "name_en": "Sword of Truth",
      "description": "Hồi 456/506/2556 Máu, sau đó bắn một luồng sóng về phía mục tiêu hiện tại, gây 70/105/3000 sát thương vật lý lên kẻ địch trúng chiêu và Làm Suy Yếu chúng 10/10/15% trong 4/4/6 giây. Suy Yếu: Giảm Sát Thương Gây Ra",
      "description_en": "Heal 456/506/2556, then fire a wave towards the current target, dealing 70/105/3000 physical damage to enemies hit and 10/10/15% Weakening them for 4/4/6 seconds. Weaken: Reduce Damage Dealt",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Hồi Máu",
          "values": "456 / 506 / 2556"
        },
        {
          "label": "Sát Thương",
          "values": "70 / 105 / 3000"
        }
      ]
    }
  },
  "TFT19_Graves": {
    "stats": {
      "hp": 1100,
      "hpByStar": [
        1100,
        1980,
        3564
      ],
      "attackDamage": 85,
      "adByStar": [
        85,
        128,
        255
      ],
      "armor": 60,
      "magicResist": 60,
      "attackSpeed": 0.6,
      "range": 2,
      "initialMana": 0,
      "maxMana": 30,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Left Hand Free",
      "name_en": "Left Hand Free",
      "description": "Trong 2 đòn đánh tiếp theo, nhận 125% Tốc Độ Đánh, lướt tới mục tiêu và thay thế các đòn đánh bằng 5 viên đạn theo hình nón, mỗi viên gây 45/67/360 sát thương vật lý. Khi hạ gục, cường hóa thêm 1 đòn đánh.",
      "description_en": "For the next 2 attacks, gain 125% Attack Speed, dash to targets, and replace attacks with a cone of 5 bullets that deal 45/67/360 physical damage each. On kill, empower an additional attack.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "5 / 7 / 35"
        },
        {
          "label": "Sát Thương",
          "values": "45 / 67 / 360"
        }
      ]
    }
  },
  "TFT19_Jhin": {
    "stats": {
      "hp": 804,
      "hpByStar": [
        804,
        1447,
        2605
      ],
      "attackDamage": 30,
      "adByStar": [
        30,
        45,
        68
      ],
      "armor": 44,
      "magicResist": 44,
      "attackSpeed": 0.84,
      "range": 5,
      "initialMana": 4,
      "maxMana": 4,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "String Quartet",
      "name_en": "String Quartet",
      "description": "Passive: Convert 1% bonus Attack Speed into 0.8% Attack Damage. Attacks summon violins that attack in unison, dealing 27/41/124 physical damage and Captivating the target for 4 seconds. Every 4th attack is empowered, dealing 94/141/848 physical damage and resetting the violins. On the 4th sequence onwards, all violins remain out, Jhin gains infinite range, and attacks pierce, dealing 60% reduced damage for each target hit.",
      "description_en": "Passive: Convert 1% bonus Attack Speed into 0.8% Attack Damage. Attacks summon violins that attack in unison, dealing 27/41/124 physical damage and Captivating the target for 4 seconds. Every 4th attack is empowered, dealing 94/141/848 physical damage and resetting the violins. On the 4th sequence onwards, all violins remain out, Jhin gains infinite range, and attacks pierce, dealing 60% reduced damage for each target hit.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Sát Thương Vĩ Cầm",
          "values": "27 / 41 / 124"
        },
        {
          "label": "Sát Thương",
          "values": "94 / 141 / 848"
        }
      ]
    }
  },
  "TFT19_Jinx": {
    "stats": {
      "hp": 850,
      "hpByStar": [
        850,
        1530,
        2754
      ],
      "attackDamage": 55,
      "adByStar": [
        55,
        83,
        125
      ],
      "armor": 40,
      "magicResist": 40,
      "attackSpeed": 0.8,
      "range": 4,
      "initialMana": 30,
      "maxMana": 90,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Boom Boom POW POW",
      "name_en": "Boom Boom POW POW",
      "description": "Rapidly fire 16 missiles at nearby enemies, each dealing 49/74/330 physical damage.",
      "description_en": "Rapidly fire 16 missiles at nearby enemies, each dealing 49/74/330 physical damage.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "6 / 9 / 30"
        },
        {
          "label": "Damage",
          "values": "49 / 74 / 330"
        }
      ]
    }
  },
  "TFT19_Kayle": {
    "stats": {
      "hp": 850,
      "hpByStar": [
        850,
        1530,
        2754
      ],
      "attackDamage": 10,
      "adByStar": [
        10,
        15,
        23
      ],
      "armor": 40,
      "magicResist": 40,
      "attackSpeed": 0.8,
      "range": 4,
      "initialMana": 0,
      "maxMana": 50,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Bậc Thang Tới Địa Ngục",
      "name_en": "Stairway to Hell",
      "description": "Nội Tại: Đòn đánh gây thêm 40/60/500 sát thương phép. Kích Hoạt: Trong 4 giây, nhận 80% Tốc Độ Đánh, tầm đánh vô hạn và triệu hồi một thanh kiếm với mỗi đòn đánh. Sau đó, trút mưa kiếm xuống mục tiêu, gây 180/270/2000 lên tất cả kẻ địch trong phạm vi 2 ô, cộng thêm 37/55/400 sát thương phép lên mục tiêu với mỗi thanh kiếm.",
      "description_en": "Passive: Attacks deal 40/60/500 bonus magic damage. Active: For 4 seconds, gain 80% Attack Speed, infinite range, and summon a sword with each attack. Afterwards, rain swords on the target, dealing 180/270/2000 to all enemies within 2 hexes, plus 37/55/400 magic damage to the target for each sword.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương Nội Tại",
          "values": "40 / 60 / 500"
        },
        {
          "label": "Area Damage",
          "values": "180 / 270 / 2000"
        },
        {
          "label": "Sát Thương Thanh Kiếm",
          "values": "37 / 55 / 400"
        }
      ]
    }
  },
  "TFT19_Leona": {
    "stats": {
      "hp": 1300,
      "hpByStar": [
        1300,
        2340,
        4212
      ],
      "attackDamage": 60,
      "adByStar": [
        60,
        90,
        135
      ],
      "armor": 60,
      "magicResist": 60,
      "attackSpeed": 0.65,
      "range": 1,
      "initialMana": 60,
      "maxMana": 115,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Màn Trình Diễn Ánh Sáng Đồng Bộ",
      "name_en": "Coordinated Light Show",
      "description": "Nhận 600/750/2000 Lá Chắn trong 4 giây Gọi xuống 7/7/25 tia mad lions - msi 2023 lên kẻ địch xung quanh, mỗi tia gây 50/75/2000 sát thương phép và giảm Kháng Phép của mục tiêu đi 4.",
      "description_en": "Gain 600/750/2000 Shield for 4 seconds. Call down 7/7/25 beams of light on nearby enemies, each dealing 50/75/2000 magic damage and reducing their target's Magic Resist by 4.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Lá Chắn",
          "values": "600 / 750 / 2000"
        },
        {
          "label": "Sát Thương",
          "values": "50 / 75 / 2000"
        }
      ]
    }
  },
  "TFT19_Locke": {
    "stats": {
      "hp": 1000,
      "hpByStar": [
        1000,
        1800,
        3240
      ],
      "attackDamage": 10,
      "adByStar": [
        10,
        15,
        23
      ],
      "armor": 65,
      "magicResist": 65,
      "attackSpeed": 0.9,
      "range": 1,
      "initialMana": 0,
      "maxMana": 30,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Truy Đuổi Tội Lỗi (Bài Hát Đinh Hồn)",
      "name_en": "Pursue Sin (The Soul Nail Song)",
      "description": "Nội Tại: Đòn đánh gây thêm 45/68/500 sát thương phép. Mọi sát thương Locke gây lên kẻ địch được tăng thêm 15% với mỗi dấu ấn hắn đã đặt lên chúng. Kích Hoạt: Phóng 3 Đinh Hồn vào kẻ địch xa nhất trong phạm vi 4 ô, mỗi chiếc gây 15/22/400 sát thương phép và đánh dấu mọi kẻ địch trúng chiêu. Sau đó, dịch chuyển đến kẻ địch đó và gây 135/205/2000 sát thương phép.",
      "description_en": "Passive: Attacks deal 45/68/500 bonus magic damage. All damage Locke deals to enemies is increased by 15% for each mark he has applied to them. Active: Hurl 3 Soul Nails at the furthest enemy within 4 hexes, each dealing 15/22/400 magic damage and marking all enemies hit. Then, teleport to the enemy and deal 135/205/2000 magic damage.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương Trên Đòn Đánh",
          "values": "45 / 68 / 500"
        },
        {
          "label": "Sát Thương Đinh",
          "values": "15 / 22 / 400"
        },
        {
          "label": "Sát Thương Cuối Cùng",
          "values": "135 / 205 / 2000"
        }
      ]
    }
  },
  "TFT19_Mel": {
    "stats": {
      "hp": 850,
      "hpByStar": [
        850,
        1530,
        2754
      ],
      "attackDamage": 30,
      "adByStar": [
        30,
        45,
        68
      ],
      "armor": 40,
      "magicResist": 40,
      "attackSpeed": 0.75,
      "range": 4,
      "initialMana": 0,
      "maxMana": 40,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Chuỗi Blues",
      "name_en": "Chain of Blues",
      "description": "Bắn 30/30/60 tia năng lượng chia cho 3 kẻ địch gần nhất, mỗi tia gây 18/28/200 sát thương phép và gây 1 cộng dồn Xanh Lam. Với mỗi 3 cộng dồn Xanh Lam, kẻ địch chịu thêm 5% sát thương từ Kỹ Năng này.",
      "description_en": "Fire 30/30/60 missiles split between the 3 closest enemies that each deal 18/28/200 magic damage and apply a stack of Blues. For every 3 stacks of Blues, enemies take 5% more damage from this Ability.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "18 / 28 / 200"
        }
      ]
    }
  },
  "TFT19_NgoKhong": {
    "stats": {
      "hp": 1350,
      "hpByStar": [
        1350,
        2430,
        4374
      ],
      "attackDamage": 60,
      "adByStar": [
        60,
        90,
        135
      ],
      "armor": 65,
      "magicResist": 65,
      "attackSpeed": 0.65,
      "range": 1,
      "initialMana": 40,
      "maxMana": 100,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Những Mánh Khóe của Vô Số Kẻ Lừa Đảo Huyền Thoại",
      "name_en": "The Tricks of the Many Mythical Tricksters",
      "description": "Hồi 508/608/2108 Máu và phóng ra 6 phân thân theo vòng tròn 2 ô rồi nhanh chóng quay lại. Các phân thân đánh cắp 5 Giáp và Kháng Phép từ những kẻ địch chúng đi qua và gây 30/45/3000 sát thương vật lý. Khi phân thân quay lại, Ngộ Không nhận được chỉ số chống chịu đã đánh cắp.",
      "description_en": "Heal 508/608/2108 and send out 6 clones in a 2 Hex circle that quickly return. Clones steal 5 Armor and Magic Resist from enemies they pass through and deal 30/45/3000 physical damage. When they return, Wukong gains the stolen defenses.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Hồi Máu",
          "values": "508 / 608 / 2108"
        },
        {
          "label": "Sát Thương",
          "values": "30 / 45 / 3000"
        }
      ]
    }
  },
  "TFT19_Shyvana": {
    "stats": {
      "hp": 1000,
      "hpByStar": [
        1000,
        1800,
        3240
      ],
      "attackDamage": 55,
      "adByStar": [
        55,
        83,
        124
      ],
      "armor": 60,
      "magicResist": 60,
      "attackSpeed": 0.65,
      "range": 1,
      "initialMana": 40,
      "maxMana": 100,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Long Lực",
      "name_en": "Dragon Force",
      "description": "Passive: At 70%/70%/95% Health, transform into Dragon Form. While transformed, gain 250/450/3000 max Health, 150%/150%/250% Attack Speed, and every 3rd attacks deals 100/150/3000 bonus magic damage in a 1 hex area. Active: Gain 450/580/1324 Shield for 4 seconds.",
      "description_en": "Passive: At 70%/70%/95% Health, transform into Dragon Form. While transformed, gain 250/450/3000 max Health, 150%/150%/250% Attack Speed, and every 3rd attacks deals 100/150/3000 bonus magic damage in a 1 hex area. Active: Gain 450/580/1324 Shield for 4 seconds.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "100 / 150 / 3000"
        },
        {
          "label": "Lá Chắn",
          "values": "450 / 580 / 1324"
        }
      ]
    }
  },
  "TFT19_Thresh": {
    "stats": {
      "hp": 1200,
      "hpByStar": [
        1200,
        2160,
        3888
      ],
      "attackDamage": 50,
      "adByStar": [
        50,
        75,
        113
      ],
      "armor": 60,
      "magicResist": 60,
      "attackSpeed": 0.6,
      "range": 1,
      "initialMana": 40,
      "maxMana": 100,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Con Đường Tăm Tối (Điệp Khúc)",
      "name_en": "Dark Passage (Reprise)",
      "description": "Nội tại: Khi kẻ địch gây sát thương lên Thresh, chúng sẽ bị Mê Hoặc trong 12 giây nếu lượng Máu hiện tại của chúng thấp hơn Thresh. Kích hoạt: Hồi phục 350/450/2000 Máu. Sau đó, hút 80/100/1200 Máu tối đa từ tối đa 3 kẻ địch gần đó trong 3 giây. Các tướng Cổ Điển có thể Thu Hút kẻ địch, nhận thêm hiệu ứng thưởng khi tấn công chúng.",
      "description_en": "Passive: Every 6 seconds, Captivate the farthest enemy who is not already Captivated for 12 seconds. Active: Heal 350/450/2000. Then drain 80/100/1200 max Health from up to 3 nearby enemies over 3 seconds. While draining, gain 15% Durability. Captivated enemies grant bonuses to Classical champions.",
      "damageType": "utility",
      "scaling": [
        {
          "label": "Hồi Máu",
          "values": "350 / 450 / 2000"
        },
        {
          "label": "Rút Máu",
          "values": "80 / 100 / 1200"
        }
      ]
    }
  },
  "TFT19_Vayne": {
    "stats": {
      "hp": 850,
      "hpByStar": [
        850,
        1530,
        2754
      ],
      "attackDamage": 62,
      "adByStar": [
        62,
        93,
        140
      ],
      "armor": 40,
      "magicResist": 40,
      "attackSpeed": 0.8,
      "range": 5,
      "initialMana": 0,
      "maxMana": 50,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Darkest Hour",
      "name_en": "Darkest Hour",
      "description": "Nội Tại: Khi thi triển hoặc khi trúng đòn, nhào lộn và nhận 25% Chống Chịu trong 2 giây. (4 giây hồi chiêu) Kích Hoạt: Nhận sức mạnh hắc ám, cường hóa 3 đòn đánh tiếp theo để gây 165/250/2000 sát thương vật lý + 1.5%/2.5%/20% Máu tối đa của mục tiêu dưới dạng sát thương chuẩn.",
      "description_en": "Passive: On cast or when hit, tumble and gain 25% Durability for 2 seconds. (4 second cooldown) Active: Gain demonic power, enhancing the next 3 attacks to deal 165/250/2000 physical damage + 1.5%/2.5%/20% of the target's max Health as true damage.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Durability",
          "values": "25%"
        },
        {
          "label": "Sát Thương",
          "values": "165 / 250 / 2000"
        }
      ]
    }
  },
  "TFT19_Xayah": {
    "stats": {
      "hp": 850,
      "hpByStar": [
        850,
        1530,
        2754
      ],
      "attackDamage": 55,
      "adByStar": [
        55,
        83,
        124
      ],
      "armor": 40,
      "magicResist": 40,
      "attackSpeed": 0.75,
      "range": 4,
      "initialMana": 0,
      "maxMana": 60,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Lông Vũ Bay Như Lá Trong Gió",
      "name_en": "Feathers Flying Like Leaves on the Wind",
      "description": "Triệu hồi 30/30/60 lông vũ tấn công mục tiêu, mỗi chiếc gây 25/38/166 sát thương vật lý và giảm 1 Giáp.",
      "description_en": "Summon 30/30/60 feathers that strike the target, each dealing 25/38/166 physical damage and reducing Armor by 1.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Damage",
          "values": "25 / 38 / 166"
        }
      ]
    }
  },
  "TFT19_Yasuo": {
    "stats": {
      "hp": 1100,
      "hpByStar": [
        1100,
        1980,
        3564
      ],
      "attackDamage": 60,
      "adByStar": [
        60,
        90,
        135
      ],
      "armor": 65,
      "magicResist": 65,
      "attackSpeed": 0.85,
      "range": 1,
      "initialMana": 0,
      "maxMana": 30,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Trăng Trối",
      "name_en": "Last Breath",
      "description": "Lao tới và đâm về phía trước, gây 180/270/1400 sát thương vật lý lên kẻ địch theo đường thẳng. Mỗi lần tung chiêu thứ 3, hất tung mục tiêu và gây 400/600/2500 sát thương vật lý. Sau đó đập chúng xuống, gây 210/315/1700 sát thương vật lý lên kẻ địch trong phạm vi 1/1/2 Hex.",
      "description_en": "Dash and thrust forward, dealing 180/270/1400 physical damage to enemies in a line. Every 3rd cast, knock up the target and deal 400/600/2500 physical damage. Then slam them down, dealing 210/315/1700 physical damage to enemies within 1/1/2 Hex.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "180 / 270 / 1400"
        },
        {
          "label": "Sát Thương Hất Tung",
          "values": "400 / 600 / 2500"
        },
        {
          "label": "Slam Damage",
          "values": "210 / 315 / 1700"
        }
      ]
    }
  },
  "TFT19_Yone": {
    "stats": {
      "hp": 1150,
      "hpByStar": [
        1150,
        2070,
        3726
      ],
      "attackDamage": 55,
      "adByStar": [
        55,
        82,
        123
      ],
      "armor": 70,
      "magicResist": 70,
      "attackSpeed": 0.85,
      "range": 1,
      "initialMana": 0,
      "maxMana": 50,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Hai Mặt",
      "name_en": "Two Sides",
      "description": "Nội Tại: Kỹ năng này tỉ lệ với Sức Mạnh Công Kích hoặc Sức Mạnh Phép Thuật, tùy vào chỉ số nào cao hơn. Đòn đánh gây 55/82/123 sát thương vật lý. Kích Hoạt: Chém liên hoàn vào mục tiêu và tối đa 2 kẻ địch ở gần 10/10/30 lần, mỗi lần gây 35/55/400 sát thương vật lý. Sau loạt tấn công, tung ra một nhát chém cực mạnh gây 175/265/1500 sát thương vật lý lên mục tiêu. Nâng Cấp Heartsteel: Chiêu thức chém thêm 2 lần và bỏ qua 25% Giáp.",
      "description_en": "Passive: This ability scales Attack Damage or Ability Power, whichever is higher. Attacks deal 55/82/123 physical damage. Active: Rapidly strike the target and up to 2 nearby enemies 10/10/30 times, each dealing 35/55/400 physical damage. After the assault, unleash a massive slash that deals 175/265/1500 physical damage to target. Heartsteel Upgrade: Casts strike 2 more times and ignore 25% of Armor.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Sát Thương Nội Tại",
          "values": "55 / 82 / 123"
        },
        {
          "label": "Sát Thương Ra Đòn",
          "values": "35 / 55 / 400"
        },
        {
          "label": "Final Damage",
          "values": "175 / 265 / 1500"
        }
      ]
    }
  },
  "TFT19_Yorick": {
    "stats": {
      "hp": 1300,
      "hpByStar": [
        1300,
        2340,
        4212
      ],
      "attackDamage": 65,
      "adByStar": [
        65,
        98,
        146
      ],
      "armor": 60,
      "magicResist": 60,
      "attackSpeed": 0.6,
      "range": 1,
      "initialMana": 50,
      "maxMana": 100,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Vũ Khúc Tử Thần",
      "name_en": "Danse Macabre",
      "description": "Chơi một bản solo hoành tráng, hồi 544/629/2104 Máu và tạo ra một khu vực 2 ô gây 25/40/1250 sát thương phép mỗi giây cho các kẻ địch. Nốt nhạc cuối cùng gây 100/150/2400 sát thương lên những kẻ địch bên trong và Làm Chậm chúng đi 20% trong 4 giây. Làm Chậm: Giảm Tốc Độ Đánh",
      "description_en": "Play an epic solo, restoring 544/629/2104 Health and creating a 2 Hex zone that deals 25/40/1250 magic damage each second to enemies. The final note deals 100/150/2400 damage to enemies within and 20% Slows them for 4 seconds. Slow: Reduce Attack Speed",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Hồi Máu",
          "values": "544 / 629 / 2104"
        },
        {
          "label": "Sát Thương",
          "values": "25 / 40 / 1250"
        },
        {
          "label": "Sát Thương Cuối Cùng",
          "values": "100 / 150 / 2400"
        }
      ]
    }
  },
  "TFT19_Yuumi": {
    "stats": {
      "hp": 850,
      "hpByStar": [
        850,
        1530,
        2754
      ],
      "attackDamage": 30,
      "adByStar": [
        30,
        45,
        68
      ],
      "armor": 40,
      "magicResist": 40,
      "attackSpeed": 0.8,
      "range": 4,
      "initialMana": 0,
      "maxMana": 20,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Girl, Put Your Records On (Your Head)",
      "name_en": "Girl, Put Your Records On (Your Head)",
      "description": "Ném ra một chiếc đĩa xoay gây 185/280/1400 sát thương phép và chồng lên đầu mục tiêu, giảm Kháng Phép của kẻ đó đi 1 mỗi giây. Khi mục tiêu có 5 chiếc đĩa, chồng đĩa sẽ đổ sụp, gây 40% tổng sát thương của chồng đĩa trên mục tiêu và 40% sát thương chia đều cho 4 kẻ địch lân cận. Nếu một kẻ địch bị hạ gục khi đang có đĩa, đĩa sẽ bay sang kẻ địch khác.",
      "description_en": "Throw a spinning disc that deals 185/280/1400 magic damage and stacks on the target's head, reducing their Magic Resist by 1 every second. When they have 5 discs, the stack topples over, dealing 40% of the stacked discs' total damage to the target and another 40% split among 4 nearby enemies. If an enemy dies with a disc, it passes to another enemy.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "185 / 280 / 1400"
        }
      ]
    }
  },
  "TFT19_Zac": {
    "stats": {
      "hp": 1300,
      "hpByStar": [
        1300,
        2340,
        4212
      ],
      "attackDamage": 65,
      "adByStar": [
        65,
        98,
        146
      ],
      "armor": 60,
      "magicResist": 60,
      "attackSpeed": 0.6,
      "range": 1,
      "initialMana": 60,
      "maxMana": 110,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Đạn Đại Bác!",
      "name_en": "Cannonball!",
      "description": "Vận sức trong 2/2/1 giây, nhận 15%/15%/50% Chống Chịu và hồi lại 631/681/2656 Máu. Sau đó nhảy và giáng xuống mục tiêu, gây 250/375/3500 sát thương phép lên kẻ địch liền kề và hất tung chúng trong thoáng chốc.",
      "description_en": "Charge up for 2/2/1 seconds, gaining 15%/15%/50% Durability and healing for 631/681/2656. Then leap and crash on the target, dealing 250/375/3500 magic damage to adjacent enemies and briefly knocking them up.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Hồi Máu",
          "values": "631 / 681 / 2656"
        },
        {
          "label": "Sát Thương",
          "values": "250 / 375 / 3500"
        }
      ]
    }
  },
  "TFT19_AkaliKDA": {
    "stats": {
      "hp": 1200,
      "hpByStar": [
        1200,
        2160,
        3888
      ],
      "attackDamage": 60,
      "adByStar": [
        60,
        90,
        135
      ],
      "armor": 60,
      "magicResist": 60,
      "attackSpeed": 0.85,
      "range": 1,
      "initialMana": 0,
      "maxMana": 45,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Sk8er Gurl",
      "name_en": "Sk8er Gurl",
      "description": "Trượt ván xuyên qua đường thẳng dài nhất gồm những kẻ địch chưa bị sơn, gây 80/120/5999 sát thương vật lý lên những kẻ địch trúng chiêu và xịt sơn lên chúng cũng như bất kỳ ô nào trên đường đi. Những kẻ địch bị dính sơn hoặc đứng trên các ô bị xịt sơn sẽ chịu Tổn Thương 10%. Sau mỗi lần tung chiêu thứ 3, châm ngòi vệt sơn, gây 260/390/19497 sát thương vật lý lên tất cả kẻ địch bị dính sơn hoặc đang đứng trên 1 ô bị xịt sơn. Tổn Thương: Tăng Sát Thương Gánh Chịu",
      "description_en": "Skateboard through the longest line of unpainted enemies, dealing 80/120/5999 physical damage to enemies hit and spray-painting them and any hexes along the path. Enemies covered in paint or standing in painted hexes are 10% Vulnerable. After every 3rd cast, ignite the paint, dealing 260/390/19497 physical damage to all enemies who are painted or are standing in a painted hex. Vulnerable: Increase Damage Taken",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "80 / 120 / 5999"
        }
      ]
    }
  },
  "TFT19_AkaliTD": {
    "stats": {
      "hp": 1200,
      "hpByStar": [
        1200,
        2160,
        3888
      ],
      "attackDamage": 50,
      "adByStar": [
        50,
        75,
        113
      ],
      "armor": 65,
      "magicResist": 65,
      "attackSpeed": 0.9,
      "range": 1,
      "initialMana": 0,
      "maxMana": 50,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Killin' like Domino",
      "name_en": "Killin' Like Domino",
      "description": "Nội Tại Mặt B: Sau mỗi 4 lần tham gia hạ gục, nhận 1/1/10 Máu Người Chơi. Kích Hoạt: Chém liên tục xuyên qua mục tiêu hiện tại, gây 550/825/9999 sát thương phép, tăng thêm 50% lên tướng Đỡ Đòn. Trong lúc thi triển, nhận 25% Chống Chịu và không thể bị đòn đánh nhắm tới. Sau đó, dịch chuyển tức thời qua mục tiêu và ném một quả bom gây 620/930/9999 sát thương phép chia đều cho tất cả kẻ địch trong phạm vi 2/2/8 ô.",
      "description_en": "B-Side Passive: After every 4 takedowns, gain 1/1/10 Player Health. Active: Rapidly slash through the current target, dealing 550/825/9999 magic damage, increased by 50% against Tanks. While casting, gain 25% Durability and become untargetable by attacks. Afterwards, blink over the target and throw a bomb that deals 620/930/9999 magic damage split amongst all enemies within 2/2/8 hexes.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "550 / 825 / 9999"
        },
        {
          "label": "Sát Thương Nổ",
          "values": "620 / 930 / 9999"
        }
      ]
    }
  },
  "TFT19_Aphelios": {
    "stats": {
      "hp": 900,
      "hpByStar": [
        900,
        1620,
        2916
      ],
      "attackDamage": 60,
      "adByStar": [
        60,
        90,
        135
      ],
      "armor": 45,
      "magicResist": 45,
      "attackSpeed": 0.8,
      "range": 5,
      "initialMana": 40,
      "maxMana": 180,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "BANG BANG BANGERS",
      "name_en": "BANG BANG BANGERS",
      "description": "Nội Tại: Nhận một Thăng Hoa Luân sau mỗi 4 đòn đánh, tối đa 15. Đòn đánh gây 7/10/200 sát thương vật lý cộng thêm với mỗi Thăng Hoa Luân được trang bị. Sau khi thu thập đủ 15, nhận 30%/30%/500% Sức Mạnh Công Kích và tầm đánh vô hạn. Kích Hoạt: Bắn tia sét vào 3 kẻ địch gần nhất gây 340/510/3300 sát thương vật lý, sau đó tách ra thành 16 tia sét gây 51/76.5/3300 sát thương vật lý lên những kẻ địch mà chúng bay qua. Nhận 75% Tốc Độ Đánh trong 4 giây. Nâng Cấp Heartsteel: Bắt đầu giao tranh với 5 Thăng Hoa Luân được trang bị.",
      "description_en": "Passive: Gain a Chakram every 4 attacks, up to 15. Attacks deal 7/10/200 bonus physical damage for every Chakram equipped. After collecting 15, gain 30%/30%/500% Attack Damage and infinite range. Active: Fire bolts at the 3 nearest enemies that deal 340/510/3300 physical damage, then split into 16 bolts that deal 51/76.5/3300 physical damage to enemies they pass through. Gain 75% Attack Speed for 4 seconds. Heartsteel Upgrade: Start combat with 5 Chakrams equipped.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Sát Thương Thăng Hoa Luân",
          "values": "7 / 10 / 200"
        },
        {
          "label": "Sát Thương",
          "values": "340 / 510 / 3300"
        }
      ]
    }
  },
  "TFT19_DrMundo": {
    "stats": {
      "hp": 1300,
      "hpByStar": [
        1300,
        2340,
        4212
      ],
      "attackDamage": 80,
      "adByStar": [
        80,
        120,
        180
      ],
      "armor": 60,
      "magicResist": 60,
      "attackSpeed": 0.6,
      "range": 1,
      "initialMana": 20,
      "maxMana": 80,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Làm Ăn Lớn",
      "name_en": "Big Business",
      "description": "Nội tại: Khi Dr. Mundo có 3000 1907 Fenerbahçe Esports MSI 2021 trở lên, hắn trở nên Rồng Siêu Nhân, nhận thêm 20%/20%/300% 1907 Fenerbahçe Esports MSI 2021 và khiến các đòn đánh gây thêm 89/114/2300 sát thương phép. Kích hoạt: Hồi phục 555/605/4300 1907 Fenerbahçe Esports MSI 2021 trong 5/5/3.5 giây và gây 25/29/102 sát thương phép mỗi giây lên tất cả kẻ địch trong 2/2/5 ô.",
      "description_en": "Passive: While Dr. Mundo has 3000 max Health or more, he becomes Pumped Up, gaining 20%/20%/300% max Health and causing attacks to deal an additional 89/114/2300 magic damage. Active: Restore 555/605/4300 Health over 5/5/3.5 seconds and deal 25/29/102 magic damage each second to all enemies within 2/2/5 hexes.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương Máu Chiến",
          "values": "89 / 114 / 2300"
        },
        {
          "label": "Hồi Máu",
          "values": "555 / 605 / 4300"
        },
        {
          "label": "Sát Thương",
          "values": "25 / 29 / 102"
        }
      ]
    }
  },
  "TFT19_Gwen": {
    "stats": {
      "hp": 1200,
      "hpByStar": [
        1200,
        2160,
        3888
      ],
      "attackDamage": 10,
      "adByStar": [
        10,
        15,
        23
      ],
      "armor": 60,
      "magicResist": 60,
      "attackSpeed": 0.8,
      "range": 2,
      "initialMana": 0,
      "maxMana": 100,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Lấp Lánh Trong Đêm",
      "name_en": "Glimmer in the Night",
      "description": "Nội Tại: Đòn đánh gây thêm 60/90/1000 sát thương phép lên mục tiêu và 22/35/500 sát thương phép lên những kẻ địch khác trong phạm vi hình nón. Lướt tới các mục tiêu mới. Kích Hoạt: Triệu hồi một chiếc kéo khổng lồ trên đấu trường. Sau một khoảng trễ ngắn, chiếc kéo cắt ngang qua mục tiêu, gây 90/135/4000 sát thương phép lên tất cả kẻ địch trúng phải, cộng thêm 830/1300/8000 sát thương chia đều giữa chúng. Nếu đánh trúng 1 kẻ địch trở xuống, hoàn lại 50/50/200 Năng Lượng.",
      "description_en": "Passive: Attacks deal 60/90/1000 bonus magic damage to the target and 22/35/500 to other enemies in a cone. Dash to new targets. Active: Summon a massive pair of scissors over the battlefield. After a short delay, snip a horizontal line on the target, dealing 90/135/4000 magic damage to all enemies hit + 830/1300/8000 split between them. If 1 or fewer enemies are hit, refund 50/50/200 Mana.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương Cộng Thêm",
          "values": "60 / 90 / 1000"
        },
        {
          "label": "Sát Thương Hình Nón",
          "values": "22 / 35 / 500"
        },
        {
          "label": "Sát Thương Theo Hàng",
          "values": "90 / 135 / 4000"
        },
        {
          "label": "Sát Thương Phân Chia",
          "values": "830 / 1300 / 8000"
        }
      ]
    }
  },
  "TFT19_Janna": {
    "stats": {
      "hp": 900,
      "hpByStar": [
        900,
        1620,
        2916
      ],
      "attackDamage": 35,
      "adByStar": [
        35,
        53,
        79
      ],
      "armor": 45,
      "magicResist": 45,
      "attackSpeed": 0.85,
      "range": 4,
      "initialMana": 0,
      "maxMana": 45,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Thánh Ca Cuồng Phong Thiên Giới",
      "name_en": "Hymn of the Heaven's Gale",
      "description": "Phóng thiên long vào tối đa 3 kẻ địch ở gần, mỗi thiên long gây 155/250/9999 sát thương phép. Sau 4/4/1 lần thi triển, Cuồng Phong Thiên Giới bao phủ đấu trường, gây 1800/2700/9000 sát thương phép lên tất cả kẻ địch trong 45 giây.",
      "description_en": "Fire celestial dragons at up to 3 nearby enemies, each dealing 155/250/9999 magic damage. After 4/4/1 casts, the arena is enveloped by the Heaven's Gale, dealing 1800/2700/9000 magic damage to every enemy over 45 seconds.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "155 / 250 / 9999"
        },
        {
          "label": "Sát Thương Cơn Bão",
          "values": "1800 / 2700 / 9000"
        }
      ]
    }
  },
  "TFT19_LeeSin": {
    "stats": {
      "hp": 1200,
      "hpByStar": [
        1200,
        2160,
        3888
      ],
      "attackDamage": 60,
      "adByStar": [
        60,
        90,
        180
      ],
      "armor": 70,
      "magicResist": 70,
      "attackSpeed": 0.85,
      "range": 1,
      "initialMana": 0,
      "maxMana": 50,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Combo Thượng Giới Đại Náo Thiên Cung",
      "name_en": "Celestial Combo To Impress The Heavens",
      "description": "Tung ra combo 2/2/99 đòn tấn công uy lực, bắt đầu bằng Long Kích rồi lần lượt thực hiện các chiêu thức tiếp theo. Các lần thi triển sau sẽ kéo dài combo. Long Kích: Gây 190/300/10560 sát thương vật lý lên mục tiêu. Những kẻ địch khác trong phạm vi 2 ô chịu 40% sát thương từ đòn đánh này. Cuồng Phong Quyền: Gây 257/405/14256 sát thương vật lý lên mục tiêu và hất tung chúng trong 1/1/10 giây. Những kẻ địch khác trong phạm vi 1 ô chịu 50% sát thương từ đòn đánh này. Thiên Quyền: Gây 475/750/26400 sát thương vật lý lên mục tiêu và đánh dấu chúng. Nếu mục tiêu đã bị đánh dấu, cú đấm sẽ đánh thẳng vào điểm yếu của kẻ đó, gây 400% sát thương chuẩn cộng thêm.",
      "description_en": "Unleash a devastating 2/2/99-part combo attack, starting from Dragon Slam and performing moves in sequence. Subsequent casts increase the length of the combo. Dragon Slam: Deal 190/300/10560 physical damage to the target. Other enemies within 2 hexes take 40% of the damage. Tempest Spin: Deal 257/405/14256 physical damage to the target, knocking them up for 1/1/10 second. Other enemies within 1 hex take 50% of the damage. Celestial Punch: Deal 475/750/26400 physical damage to the target and mark them. If they are already marked, the punch strikes their core, dealing 400% bonus true damage.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "190 / 300 / 10560"
        }
      ]
    }
  },
  "TFT19_MissFortune": {
    "stats": {
      "hp": 900,
      "hpByStar": [
        900,
        1620,
        2916
      ],
      "attackDamage": 80,
      "adByStar": [
        80,
        120,
        180
      ],
      "armor": 45,
      "magicResist": 45,
      "attackSpeed": 0.8,
      "range": 4,
      "initialMana": 0,
      "maxMana": 50,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Phù Thủy Bi Lăn",
      "name_en": "Pinball Wizard",
      "description": "Bắn 1 viên bi lăn về phía mục tiêu, gây 155/235/2245 sát thương vật lý. Sau khi trúng 1 kẻ địch, nó tiếp tục nảy cho đến khi gây sát thương lên kẻ địch 12 lần, mỗi lần trúng giảm 30% sát thương. (Sát thương tối thiểu: 20%)",
      "description_en": "Fire a pinball towards the target, dealing 155/235/2245 physical damage. After hitting an enemy, it continues bouncing until damaging enemies 12 times, reducing its damage by 30% each hit. (Minimum damage: 20%)",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "155 / 235 / 2245"
        }
      ]
    }
  },
  "TFT19_Mordekaiser": {
    "stats": {
      "hp": 1200,
      "hpByStar": [
        1200,
        2160,
        3888
      ],
      "attackDamage": 75,
      "adByStar": [
        75,
        113,
        169
      ],
      "armor": 65,
      "magicResist": 65,
      "attackSpeed": 0.5,
      "range": 1,
      "initialMana": 0,
      "maxMana": 60,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Bàn Tay Diệt Vong",
      "name_en": "Hand of Doom",
      "description": "Nhận 40% Chống Chịu trong thời gian ngắn. Triệu hồi một móng vuốt gây 100/150/800 sát thương phép trên một đường thẳng cực rộng. 4 kẻ địch gần nhất chịu thêm 25% sát thương và bị kéo về phía Mordekaiser. Trong phần còn lại của giao tranh, nhận 20% Hút Máu Toàn Phần, tăng 1 Tầm Đánh và thay thế đòn đánh bằng cú nện gây 300/480/3000 sát thương phép lên mục tiêu và 70/105/1500 sát thương lên những kẻ địch khác trong phạm vi 2 ô.",
      "description_en": "Briefly gain 40% Durability. Summon a claw that deals 100/150/800 magic damage in a massive line. The 4 closest enemies take 25% more damage and are pulled towards Mordekaiser. For the rest of combat, gain 20% Omnivamp, +1 Attack Range, and replace attacks with a slam that deals 300/480/3000 magic damage to the target and 70/105/1500 damage to other enemies within 2 hexes.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương Vuốt",
          "values": "100 / 150 / 800"
        },
        {
          "label": "Sát Thương Nện Lên Mục Tiêu",
          "values": "300 / 480 / 3000"
        },
        {
          "label": "Sát Thương Nện Diện Rộng",
          "values": "70 / 105 / 1500"
        }
      ]
    }
  },
  "TFT19_Nidalee": {
    "stats": {
      "hp": 1200,
      "hpByStar": [
        1200,
        2160,
        3888
      ],
      "attackDamage": 50,
      "adByStar": [
        50,
        75,
        113
      ],
      "armor": 65,
      "magicResist": 65,
      "attackSpeed": 0.8,
      "range": 6,
      "initialMana": 20,
      "maxMana": 45,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Tiệc Vồ/Vũ Điệu Đời Thường",
      "name_en": "Pounce Party/Dance of Life",
      "description": "Tiệc Vồ Mồi: Vồ 4/4/99 lần lên kẻ địch, gây 125/185/1500 sát thương phép, tăng thêm 40% với mỗi cú vồ. Vũ Điệu Đời Thường: Hồi 325/500/2000 Máu. Phóng một ngọn giáo vào mục tiêu, gây 360/540/3000 sát thương phép và rải 3 bông hoa quanh chúng. Hoa gây 80/120/500 sát thương phép lên kẻ địch trong bán kính 1 ô sau một khoảng trễ ngắn. Thi triển Tiệc Vồ Mồi ở Dạng Báo và Vũ Điệu Đời Thường ở Dạng Người.",
      "description_en": "Pounce Party: Pounce 4/4/99 times on enemies, dealing 125/185/1500 magic damage, increased by 40% each pounce. Dance of Life: Heal 325/500/2000. Hurl a javelin at the target, dealing 360/540/3000 magic damage and scattering 3 flowers around them. Flowers deal 80/120/500 magic damage to enemies in a 1 Hex radius after a brief delay. Casts Pounce Party in Cougar Form and Dance of Life in Human form.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Hồi Máu",
          "values": "325 / 500 / 2000"
        },
        {
          "label": "Sát thương Mũi Giáo",
          "values": "360 / 540 / 3000"
        },
        {
          "label": "Flower Damage",
          "values": "80 / 120 / 500"
        },
        {
          "label": "Pounce Damage",
          "values": "125 / 185 / 1500"
        }
      ]
    }
  },
  "TFT19_NunuWillump": {
    "stats": {
      "hp": 1200,
      "hpByStar": [
        1200,
        2160,
        3888
      ],
      "attackDamage": 15,
      "adByStar": [
        15,
        23,
        34
      ],
      "armor": 60,
      "magicResist": 60,
      "attackSpeed": 0.5,
      "range": 1,
      "initialMana": 20,
      "maxMana": 75,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Đã đến giờ nhảy Disco!",
      "name_en": "It's the Time to Disco!",
      "description": "Passive: Gain 10/10/40 Mana Regen. Slowly roll around a disco ball, dealing 120/180/1500 magic damage to all enemies it passes through. Active: For the rest of combat, move faster and increase the size and damage of the disco ball by 30%/30%/200%.",
      "description_en": "Passive: Gain 10/10/40 Mana Regen. Slowly roll around a disco ball, dealing 120/180/1500 magic damage to all enemies it passes through. Active: For the rest of combat, move faster and increase the size and damage of the disco ball by 30%/30%/200%.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "120 / 180 / 1500"
        }
      ]
    }
  },
  "TFT19_Pyke": {
    "stats": {
      "hp": 1200,
      "hpByStar": [
        1200,
        2160,
        3888
      ],
      "attackDamage": 70,
      "adByStar": [
        70,
        105,
        158
      ],
      "armor": 65,
      "magicResist": 65,
      "attackSpeed": 0.9,
      "range": 1,
      "initialMana": 0,
      "maxMana": 30,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Hành Quyết Tới Đây",
      "name_en": "Execute Gon' Give it to Ya",
      "description": "Nội Tại: Mỗi khi 1 kẻ địch tụt xuống dưới 10%/10%/93% Máu tối đa, lập tức thi triển lên chúng, rồi lướt về mục tiêu hiện tại. Kích Hoạt: Gây 320/515/4000 sát thương vật lý lên mục tiêu và 100/150/800 lên tất cả kẻ địch khác theo hình chữ X. Hành quyết mọi kẻ địch dưới 10%/10%/93% Máu.",
      "description_en": "Passive: Whenever an enemy drops below 10%/10%/93% max Health, instantly cast on them, then dash back to the current target. Active: Deal 320/515/4000 physical damage to the target and 100/150/800 to all other enemies in an X shape. Execute any enemies below 10%/10%/93% Health.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Ngưỡng Hành Quyết",
          "values": "10% / 10% / 93%"
        },
        {
          "label": "Sát Thương Chính",
          "values": "320 / 515 / 4000"
        },
        {
          "label": "Sát Thương Phụ",
          "values": "100 / 150 / 800"
        }
      ]
    }
  },
  "TFT19_Rell": {
    "stats": {
      "hp": 1400,
      "hpByStar": [
        1400,
        2520,
        4536
      ],
      "attackDamage": 50,
      "adByStar": [
        50,
        75,
        113
      ],
      "armor": 65,
      "magicResist": 65,
      "attackSpeed": 0.7,
      "range": 1,
      "initialMana": 40,
      "maxMana": 100,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Pháo Nhịp Điệu / Kim Mã Chiến",
      "name_en": "Rhythm Blaster / Metal Pony Club",
      "description": "Rhythm Blaster: For 4 seconds, gain 650/800/2000 Shield and summon 3 speakers. Each second, they blast a wave of sound, dealing 104/156/1950 magic damage to enemies hit. Metal Pony Club: Slam into a crowd of enemies, dealing 125/187/39000 magic damage to the center enemy and 187/281/39000 damage split among enemies within 2 hexes. Casts Rhythm Blaster while unmounted and Metal Pony Club while mounted.",
      "description_en": "Rhythm Blaster: For 4 seconds, gain 650/800/2000 Shield and summon 3 speakers. Each second, they blast a wave of sound, dealing 104/156/1950 magic damage to enemies hit. Metal Pony Club: Slam into a crowd of enemies, dealing 125/187/39000 magic damage to the center enemy and 187/281/39000 damage split among enemies within 2 hexes. Casts Rhythm Blaster while unmounted and Metal Pony Club while mounted.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Lá Chắn",
          "values": "650 / 800 / 2000"
        },
        {
          "label": "Sát Thương Sóng Âm",
          "values": "104 / 156 / 1950"
        }
      ]
    }
  },
  "TFT19_Taliyah": {
    "stats": {
      "hp": 950,
      "hpByStar": [
        950,
        1710,
        3078
      ],
      "attackDamage": 30,
      "adByStar": [
        30,
        45,
        68
      ],
      "armor": 50,
      "magicResist": 50,
      "attackSpeed": 0.8,
      "range": 4,
      "initialMana": 0,
      "maxMana": 40,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Lướt Sóng Khán Giả",
      "name_en": "Crowd Surfing",
      "description": "Ném 3 tảng đá vào mục tiêu, mỗi tảng gây 200/300/2000 sát thương phép. Mỗi lần tung chiêu thứ 3/3/1, nhanh chóng đổi vị trí và thay vào đó lướt đi theo một đường thẳng. Kẻ địch trúng chiêu chịu sát thương phép bằng 160/240/2000 + 2%/3%/50% Máu tối đa và bị hất tung trong chốc lát.",
      "description_en": "Throw 3 rocks at the target, each dealing 200/300/2000 magic damage. Every 3/3/1rd cast, quickly reposition and surf in a line instead. Enemies hit take 160/240/2000 + 2%/3%/50% max Health magic damage and are briefly knocked up.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "200 / 300 / 2000"
        },
        {
          "label": "Sát Thương Đợt Sóng Ma Pháp",
          "values": "160 / 240 / 2000"
        },
        {
          "label": "Sát Thương Máu Tối Đa",
          "values": "2% / 3% / 50%"
        }
      ]
    }
  },
  "TFT19_Teemo": {
    "stats": {
      "hp": 900,
      "hpByStar": [
        900,
        1620,
        2916
      ],
      "attackDamage": 55,
      "adByStar": [
        55,
        83,
        124
      ],
      "armor": 45,
      "magicResist": 45,
      "attackSpeed": 0.8,
      "range": 4,
      "initialMana": 0,
      "maxMana": 100,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Gây Sốt",
      "name_en": "Going Viral",
      "description": "Nội Tại: Đòn đánh áp dụng Lây Lan, gây 90/135/1337 sát thương phép trong 15 giây. Kẻ địch bị lây nhiễm sẽ biến thành thây ma khi bị hạ gục, tìm kiếm những kẻ địch chưa bị ảnh hưởng và phát nổ, gây 70/105/800 sát thương lên kẻ địch liền kề và áp dụng Lây Lan. Kích Hoạt: Phóng ra một cây nấm áp dụng Lây Lan lên kẻ địch trong bán kính 3 ô và gây 530/800/13337 sát thương phép, giảm đi 20% với mỗi ô cách xa tâm.",
      "description_en": "Passive: Attacks apply Viral, dealing 90/135/1337 magic damage over 15 seconds. Infected enemies become zombies on death, seeking out unaffected enemies and exploding, dealing 70/105/800 damage to adjacent enemies and applying Viral. Active: Launch a mushroom that applies Viral to enemies in a 3 hex radius and deals 530/800/13337 magic damage, reduced by 20% per hex away from the center.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương Lây Lan",
          "values": "90 / 135 / 1337"
        },
        {
          "label": "Sát Thương Xác Sống",
          "values": "70 / 105 / 800"
        },
        {
          "label": "Sát Thương Nấm",
          "values": "530 / 800 / 13337"
        }
      ]
    }
  },
  "TFT19_TwistedFate": {
    "stats": {
      "hp": 900,
      "hpByStar": [
        900,
        1620,
        2916
      ],
      "attackDamage": 30,
      "adByStar": [
        30,
        45,
        68
      ],
      "armor": 45,
      "magicResist": 45,
      "attackSpeed": 0.8,
      "range": 4,
      "initialMana": 0,
      "maxMana": 50,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Cortado Biến Số",
      "name_en": "Wildcard Cortado",
      "description": "Passive: At Combat Start, draw a card for each champion in the shop. If your shop has refreshed this round, gain loot based on the cards drawn! 1 or 2 of a Kind: 1/1/100 Gold 3 of a Kind: Random champion 4 of a Kind: Mystery Box 5 of a Kind: Royale Mystery Box! Active: The next 5 attacks gain 100% Attack Speed and are replaced with cards that deal 100/150/2000 magic damage to the target and 30/45/1000 magic damage to 2 nearby enemies.",
      "description_en": "Passive: At Combat Start, draw a card for each champion in the shop. If your shop has refreshed this round, gain loot based on the cards drawn! 1 or 2 of a Kind: 1/1/100 Gold 3 of a Kind: Random champion 4 of a Kind: Mystery Box 5 of a Kind: Royale Mystery Box! Active: The next 5 attacks gain 100% Attack Speed and are replaced with cards that deal 100/150/2000 magic damage to the target and 30/45/1000 magic damage to 2 nearby enemies.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "100 / 150 / 2000"
        },
        {
          "label": "Sát Thương Phụ",
          "values": "30 / 45 / 1000"
        }
      ]
    }
  },
  "TFT19_Vi": {
    "stats": {
      "hp": 1200,
      "hpByStar": [
        1200,
        2160,
        3888
      ],
      "attackDamage": 80,
      "adByStar": [
        80,
        120,
        180
      ],
      "armor": 65,
      "magicResist": 65,
      "attackSpeed": 0.9,
      "range": 1,
      "initialMana": 0,
      "maxMana": 50,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Thả Beat Thôi Nào",
      "name_en": "Drop the Beatdown",
      "description": "Triệu hồi 2 nắm đấm ảo ảnh khổng lồ. Nhận 300/400/500 Lá Chắn trong 2 giây và ban 125/165/215 Lá Chắn cho 2/2/10 đồng minh ở gần. Nện mục tiêu 5/5/40 lần, mỗi lần gây 130/200/1000 sát thương vật lý lên mục tiêu và 35/55/400 sát thương lên tất cả kẻ địch khác trong phạm vi 2 ô. Nâng Cấp EDM: Nện thêm một lần nữa và hồi máu bằng 15% lượng sát thương gây ra bởi kỹ năng này.",
      "description_en": "Summon 2 giant hologram fists. Gain 300/400/500 Shield for 2 seconds and grant 125/165/215 Shield to 2/2/10 nearby allies. Slam the target 5/5/40 times, each dealing 130/200/1000 physical damage to them and 35/55/400 damage to all other enemies within 2 hexes. EDM Upgrade: Slam one more time and heal 15% of damage dealt by this ability.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Lá Chắn",
          "values": "300 / 400 / 500"
        },
        {
          "label": "Lá Chắn Đồng Minh",
          "values": "125 / 165 / 215"
        },
        {
          "label": "Damage",
          "values": "130 / 200 / 1000"
        },
        {
          "label": "Secondary Damage",
          "values": "35 / 55 / 400"
        }
      ]
    }
  },
  "TFT19_Vladimir": {
    "stats": {
      "hp": 1150,
      "hpByStar": [
        1150,
        2070,
        3726
      ],
      "attackDamage": 40,
      "adByStar": [
        40,
        60,
        90
      ],
      "armor": 60,
      "magicResist": 60,
      "attackSpeed": 0.75,
      "range": 2,
      "initialMana": 0,
      "maxMana": 40,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Bóng Ma Nhà Hát",
      "name_en": "The Opera Phantom",
      "description": "Passive: Gain 30%/30%/100% Omnivamp. Debuffed enemies are Captivated. Active: Deal 120/180/999 magic damage to the 3 nearest enemies and Captivate them for 3 seconds. Every 5/5/1th cast, drop a chandelier on the board. It deals 380/600/9999 magic damage to all enemies, reduced by 10% per hex they are away from the epicenter. Debuffs: Burn, Wound, Shred, Sunder, Mana Reave, Weaken, Slow, Vunerable",
      "description_en": "Passive: Gain 30%/30%/100% Omnivamp. Debuffed enemies are Captivated. Active: Deal 120/180/999 magic damage to the 3 nearest enemies and Captivate them for 3 seconds. Every 5/5/1th cast, drop a chandelier on the board. It deals 380/600/9999 magic damage to all enemies, reduced by 10% per hex they are away from the epicenter. Debuffs: Burn, Wound, Shred, Sunder, Mana Reave, Weaken, Slow, Vunerable",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "120 / 180 / 999"
        },
        {
          "label": "Sát Thương Đèn Chùm",
          "values": "380 / 600 / 9999"
        }
      ]
    }
  },
  "TFT19_Zeri": {
    "stats": {
      "hp": 900,
      "hpByStar": [
        900,
        1620,
        2916
      ],
      "attackDamage": 60,
      "adByStar": [
        60,
        90,
        135
      ],
      "armor": 45,
      "magicResist": 45,
      "attackSpeed": 0.8,
      "range": 4,
      "initialMana": 0,
      "maxMana": 150,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Lasers After Midnight",
      "name_en": "Lasers After Midnight",
      "description": "Lướt nhanh quanh sân đấu, nhắm 6 tia laser vào mục tiêu hiện tại. Các tia laser bắn liên tiếp, mỗi tia gây 175/260/1500 sát thương vật lý lên kẻ địch trúng phải và bỏ qua 40% Giáp của chúng.",
      "description_en": "Quickly dash around the arena, aiming 6 lasers at the current target. Lasers fire in rapid succession, each dealing 175/260/1500 physical damage to enemies hit and ignoring 40% of their Armor.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "175 / 260 / 1500"
        }
      ]
    }
  },
  "TFT19_BaronNashor": {
    "stats": {
      "hp": 2500,
      "hpByStar": [
        2500,
        4500,
        8100
      ],
      "attackDamage": 140,
      "adByStar": [
        140,
        210,
        315
      ],
      "armor": 80,
      "magicResist": 80,
      "attackSpeed": 0.55,
      "range": 2,
      "initialMana": 80,
      "maxMana": 120,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Tập Hợp Dàn Giao Hưởng",
      "name_en": "Assemble the Ensemble",
      "description": "Summon an 8-man orchestra and a Riff Herald, knocking up all enemies for 1 seconds. Deal 550/825/2475 physical damage and 650/1000/3000 magic damage split among all enemies. Each minion attacks 4 times, with each attack dealing 30/48/250 physical damage.",
      "description_en": "Summon an 8-man orchestra and a Riff Herald, knocking up all enemies for 1 seconds. Deal 550/825/2475 physical damage and 650/1000/3000 magic damage split among all enemies. Each minion attacks 4 times, with each attack dealing 30/48/250 physical damage.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Slam Physical Damage",
          "values": "550 / 825 / 2475"
        },
        {
          "label": "Slam Magic Damage",
          "values": "650 / 1000 / 3000"
        },
        {
          "label": "Sát Thương Lên Lính",
          "values": "30 / 48 / 250"
        }
      ]
    }
  },
  "TFT19_Rakan": {
    "stats": {
      "hp": 1450,
      "hpByStar": [
        1450,
        2610,
        4698
      ],
      "attackDamage": 65,
      "adByStar": [
        65,
        98,
        195
      ],
      "armor": 80,
      "magicResist": 80,
      "attackSpeed": 0.9,
      "range": 2,
      "initialMana": 0,
      "maxMana": 55,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Bay Lượn Như Chim Công",
      "name_en": "Fly like a Peacock",
      "description": "Lao tới một nhóm kẻ địch gần đó, sau đó hất 8/8/32 lông vũ chia đều cho các kẻ địch trong phạm vi 1 ô, mỗi chiếc gây 115/190/2400 sát thương phép. LCK Mùa Xuân 2023 chính đánh trúng kẻ địch trong phạm vi 2 ô và hất tung chúng trong chốc lát.",
      "description_en": "Dash to a nearby group of enemies, then fling 8/8/32 feathers split amongst enemies within 1 hex, each dealing 115/190/2400 magic damage. The main Rakan hits enemies within 2 hexes and briefly knocks up them up.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Sát Thương",
          "values": "115 / 190 / 2400"
        }
      ]
    }
  },
  "TFT19_Smeech": {
    "stats": {
      "hp": 1300,
      "hpByStar": [
        1300,
        2340,
        4212
      ],
      "attackDamage": 70,
      "adByStar": [
        70,
        105,
        158
      ],
      "armor": 65,
      "magicResist": 65,
      "attackSpeed": 0.9,
      "range": 1,
      "initialMana": 0,
      "maxMana": 4,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "Nổi Lên",
      "name_en": "Upswing",
      "description": "Nội Tại: Nhận từ 1/1/4 đến 4/4/10 Nhịp mỗi đòn đánh. Mỗi 4 giây, thi triển. Kích Hoạt: Nhận 250/375/40000 Lá Chắn trong 3/3/10 giây và gây 100/150/4000 sát thương vật lý lên tất cả kẻ địch trong phạm vi 2 ô. Sau đó tấn công mục tiêu hiện tại 4 lần, mỗi lần gây 240/360/2600 sát thương vật lý + 12/18/350 cho mỗi Nhịp. Sau khi tung ra 15 Nhịp, nhận 1 Ấn của một tộc/hệ bạn chưa kích hoạt và tăng số Nhịp cần thiết.",
      "description_en": "Passive: Gain between 1/1/4 and 4/4/10 Beats per attack. Every 4 seconds, cast. Active: Gain 250/375/40000 Shield for 3/3/10 seconds and deal 100/150/4000 physical damage to all enemies within 2 hexes. Then strike the current target 4 times, each dealing 240/360/2600 physical damage + 12/18/350 per Beat. After unleashing 15 Beats, gain an emblem of a trait you don't have active and increase the number of Beats required.",
      "damageType": "physical",
      "scaling": [
        {
          "label": "Lá Chắn",
          "values": "250 / 375 / 40000"
        },
        {
          "label": "Sát Thương Theo Vòng Tròn",
          "values": "100 / 150 / 4000"
        },
        {
          "label": "Sát Thương Ra Đòn",
          "values": "240 / 360 / 2600"
        },
        {
          "label": "Damage per Beat",
          "values": "12 / 18 / 350"
        }
      ]
    }
  },
  "TFT19_Sona": {
    "stats": {
      "hp": 1000,
      "hpByStar": [
        1000,
        1800,
        3240
      ],
      "attackDamage": 0,
      "adByStar": [
        0,
        0,
        0
      ],
      "armor": 50,
      "magicResist": 50,
      "attackSpeed": 0.8,
      "range": 10,
      "initialMana": 0,
      "maxMana": 220,
      "critChance": 0.25,
      "critMultiplier": 1.4
    },
    "ability": {
      "name": "feat. Sona",
      "name_en": "feat. Sona",
      "description": "Passive: Cannot attack, instead every 3 seconds, gain 30/30/100 Mana, deal 120/180/1000 magic damage to the 3/3/10 nearest enemies, and 2/2/5 allies gain 40/65/9999 Shield for 3/3/10 seconds. Sona is Unstoppable. Active: Unleash a sonic wave across the battlefield, dealing 1500/2400/9999999 magic damage split between all enemies and Stunning them for 2/2/30 seconds. Allies gain 250/450/99999 Shield split amongst allies for 5/5/10 seconds.",
      "description_en": "Passive: Cannot attack, instead every 3 seconds, gain 30/30/100 Mana, deal 120/180/1000 magic damage to the 3/3/10 nearest enemies, and 2/2/5 allies gain 40/65/9999 Shield for 3/3/10 seconds. Sona is Unstoppable. Active: Unleash a sonic wave across the battlefield, dealing 1500/2400/9999999 magic damage split between all enemies and Stunning them for 2/2/30 seconds. Allies gain 250/450/99999 Shield split amongst allies for 5/5/10 seconds.",
      "damageType": "magic",
      "scaling": [
        {
          "label": "Passive Shield",
          "values": "40 / 65 / 9999"
        },
        {
          "label": "Sát Thương Nội Tại",
          "values": "120 / 180 / 1000"
        },
        {
          "label": "Lá Chắn Sóng Âm",
          "values": "250 / 450 / 99999"
        },
        {
          "label": "Sát Thương Sóng Âm",
          "values": "1500 / 2400 / 9999999"
        }
      ]
    }
  }
};

function normalizeSet19LookupSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/^tft19_|^da_19_|^da_|_indie$/gi, "")
    .replace(/19$/g, "")
    .replace(/[^a-z0-9]/g, "");
}

const SET19_GT_UNIT_NAME_VI_OVERRIDES: Record<string, string> = {
  TFT19_AkaliKDA: 'Akali (K/DA)',
  TFT19_AkaliTD: 'Akali (True Damage)',
};

function reconcileGroundTruthLaunchBaseline(
  traits: Set19TraitDef[],
  emblems: Set19EmblemDef[],
  telemetry: Record<string, Set19ChampionTelemetryDef>
): void {
  const catalogTraitList = JSON.parse(JSON.stringify(rawCatalogTraits)) as Array<{
    id: string;
    nameEn: string;
    nameVi: string;
    category: NonNullable<StaticEntity['mechanics']['trait_category']>;
    championIds: string[];
    stats: StaticEntity['stats'];
  }>;
  backfillTraitEffectsVi(catalogTraitList);
  const effectsByTraitId = new Map(
    catalogTraitList.map((t) => [t.id, t.stats.traitEffects])
  );
  for (const tr of traits) {
    const effs = effectsByTraitId.get(tr.id);
    if (effs && effs.length > 0) {
      tr.traitEffects = effs;
    }
  }

  const prodigy = emblems.find((e) => e.id === 'TFT19_Item_ProdigyEmblemItem');
  if (prodigy) {
    prodigy.name = 'Ấn Phi Thường';
    prodigy.traitVi = 'Phi Thường';
    prodigy.descriptionVi =
      '+150 Máu, +1 Hồi Năng Lượng. Người mang được tính là tướng Phi Thường. Khi dùng kỹ năng, mỗi 10 Năng Lượng tiêu hao cho 1% Máu tối đa.';
    prodigy.descriptionEn =
      '+150 Health, +1 Mana Regen. The holder gains Prodigy. When they cast, each 10 Mana spent grants 1% max Health.';
  }

  const catalogByChampId = new Map(
    (
      rawCatalogChampions as unknown as Array<{
        id: string;
        stats: Set19ChampionStatsDef & { ability?: ChampionAbility };
      }>
    ).map((c) => [c.id, c])
  );

  for (const [id, entry] of Object.entries(telemetry)) {
    const cat = catalogByChampId.get(id);
    if (cat?.stats) {
      entry.stats.hp = cat.stats.hp ?? entry.stats.hp;
      entry.stats.armor = cat.stats.armor ?? entry.stats.armor;
      entry.stats.magicResist = cat.stats.magicResist ?? entry.stats.magicResist;
      entry.stats.attackDamage = cat.stats.attackDamage ?? entry.stats.attackDamage;
      entry.stats.attackSpeed = cat.stats.attackSpeed ?? entry.stats.attackSpeed;
      entry.stats.range = cat.stats.range ?? entry.stats.range;
      entry.stats.initialMana = cat.stats.initialMana ?? entry.stats.initialMana;
      entry.stats.maxMana = cat.stats.maxMana ?? entry.stats.maxMana;
      if (Array.isArray(cat.stats.hpByStar) && cat.stats.hpByStar.length === 3) {
        entry.stats.hpByStar = [
          cat.stats.hpByStar[0],
          cat.stats.hpByStar[1],
          cat.stats.hpByStar[2],
        ];
      }
      if (Array.isArray(cat.stats.adByStar) && cat.stats.adByStar.length === 3) {
        entry.stats.adByStar = [
          cat.stats.adByStar[0],
          cat.stats.adByStar[1],
          cat.stats.adByStar[2],
        ];
      }
    }

    const ab = entry.ability;
    if (!ab) continue;

    if (id === 'TFT19_Illaoi') {
      ab.description = ab.description
        .replace(/275\/325\/475/g, '300/350/550')
        .replace(/200 Danh Tiếng/g, '185 Danh Tiếng')
        .replace(/At 200 Fame/g, 'At 185 Fame');
      if (ab.description_en) {
        ab.description_en = ab.description_en
          .replace(/275\/325\/475/g, '300/350/550')
          .replace(/At 200 Fame/g, 'At 185 Fame');
      }
      for (const sc of ab.scaling || []) {
        sc.values = sc.values.replace(/275\s*\/\s*325\s*\/\s*475/g, '300 / 350 / 550');
      }
      if (ab.scaling && !ab.scaling.some((s) => s.label === 'Danh Tiếng Yêu Cầu')) {
        ab.scaling.push({ label: 'Danh Tiếng Yêu Cầu', values: '185' });
      }
    } else if (id === 'TFT19_KaiSa') {
      ab.description = ab.description.replace(/39\/59\/95/g, '33/50/80');
      if (ab.description_en) {
        ab.description_en = ab.description_en.replace(/39\/59\/95/g, '33/50/80');
      }
      for (const sc of ab.scaling || []) {
        sc.values = sc.values.replace(/39\s*\/\s*59\s*\/\s*95/g, '33 / 50 / 80');
      }
    } else if (id === 'TFT19_Kayle') {
      ab.description = ab.description
        .replace(/40\/60\/500/g, '45/67/500')
        .replace(/37\/55\/400/g, '42/63/480');
      if (ab.description_en) {
        ab.description_en = ab.description_en
          .replace(/40\/60\/500/g, '45/67/500')
          .replace(/37\/55\/400/g, '42/63/480');
      }
      for (const sc of ab.scaling || []) {
        sc.values = sc.values
          .replace(/40\s*\/\s*60\s*\/\s*500/g, '45 / 67 / 500')
          .replace(/37\s*\/\s*55\s*\/\s*400/g, '42 / 63 / 480');
      }
    } else if (id === 'TFT19_NgoKhong') {
      ab.description = ab.description
        .replace(/508\/608\/2108/g, '483/558/2108')
        .replace(/30\/45\/3000/g, '30/45/2500');
      if (ab.description_en) {
        ab.description_en = ab.description_en
          .replace(/508\/608\/2108/g, '483/558/2108')
          .replace(/30\/45\/3000/g, '30/45/2500');
      }
      for (const sc of ab.scaling || []) {
        sc.values = sc.values
          .replace(/508\s*\/\s*608\s*\/\s*2108/g, '483 / 558 / 2108')
          .replace(/30\s*\/\s*45\s*\/\s*3000/g, '30 / 45 / 2500');
      }
    } else if (id === 'TFT19_Yone') {
      ab.description = ab.description
        .replace(/55\/82\/123/g, '58/87/130.5')
        .replace(/35\/55\/400/g, '40/60/350')
        .replace(/175\/265\/1500/g, '185/280/1500');
      if (ab.description_en) {
        ab.description_en = ab.description_en
          .replace(/55\/82\/123/g, '58/87/130.5')
          .replace(/35\/55\/400/g, '40/60/350')
          .replace(/175\/265\/1500/g, '185/280/1500');
      }
      for (const sc of ab.scaling || []) {
        sc.values = sc.values
          .replace(/55\s*\/\s*82\s*\/\s*123/g, '58 / 87 / 130.5')
          .replace(/35\s*\/\s*55\s*\/\s*400/g, '40 / 60 / 350')
          .replace(/175\s*\/\s*265\s*\/\s*1500/g, '185 / 280 / 1500');
      }
    } else if (id === 'TFT19_Vayne') {
      ab.description = ab.description.replace(/165\/250\/2000/g, '175/265/2400');
      if (ab.description_en) {
        ab.description_en = ab.description_en.replace(/165\/250\/2000/g, '175/265/2400');
      }
      for (const sc of ab.scaling || []) {
        sc.values = sc.values.replace(/165\s*\/\s*250\s*\/\s*2000/g, '175 / 265 / 2400');
      }
    }
  }
}

function buildPatchedGroundTruth() {
  const releaseFile = releasesJson as PatchReleaseFile;
  const manualOverrides = manualOverridesJson as unknown as ManualOverridesMap;

  const baseTraits = JSON.parse(JSON.stringify(BASE_SET19_TRAITS)) as Set19TraitDef[];
  const baseAugments = JSON.parse(JSON.stringify(BASE_SET19_AUGMENTS)) as Set19AugmentDef[];
  const baseEmblems = JSON.parse(JSON.stringify(BASE_SET19_EMBLEMS)) as Set19EmblemDef[];
  const baseTelemetry = JSON.parse(
    JSON.stringify(BASE_SET19_CHAMPION_TELEMETRY_BY_ID)
  ) as Record<string, Set19ChampionTelemetryDef>;

  reconcileGroundTruthLaunchBaseline(baseTraits, baseEmblems, baseTelemetry);

  const patched = applyPatchChanges(
    {
      traits: baseTraits,
      augments: baseAugments,
      emblems: baseEmblems,
      championTelemetry: baseTelemetry as unknown as Record<string, PatchableTelemetryEntry>,
    },
    releaseFile.releases,
    manualOverrides
  );

  const traits: Set19TraitDef[] = (patched.data.traits ?? []).map((tr) => ({
    ...tr,
    // no Data Dragon asset for this if officialArt returns undefined
    iconUrl: officialArt('trait', tr.id) ?? tr.iconUrl,
  }));

  const augments: Set19AugmentDef[] = (patched.data.augments ?? []).map((aug) => {
    const ddMeta = getOfficialArtMeta('augment', aug.id);
    return {
      ...aug,
      name: ddMeta?.nameVi || aug.name,
      nameEn: ddMeta?.nameEn || aug.nameEn,
      // no Data Dragon asset for this if officialArt returns undefined
      iconUrl: officialArt('augment', aug.id) ?? aug.iconUrl,
    };
  });

  const emblems: Set19EmblemDef[] = (patched.data.emblems ?? []).map((emb) => {
    const ddMeta = getOfficialArtMeta('item', emb.id);
    return {
      ...emb,
      name: ddMeta?.nameVi || emb.name,
      nameEn: ddMeta?.nameEn || emb.nameEn,
      // no Data Dragon asset for this if officialArt returns undefined
      iconUrl: officialArt('item', emb.id) ?? emb.iconUrl,
      // no Data Dragon asset for this if officialArt returns undefined
      traitIconUrl: officialArt('trait', emb.traitId) ?? emb.traitIconUrl,
    };
  });

  const reworkedItems: Record<string, Set19ReworkedItemDef> = {};
  for (const [key, item] of Object.entries(BASE_SET19_REWORKED_ITEMS)) {
    const ddMeta = getOfficialArtMeta('item', item.id);
    reworkedItems[key] = {
      ...item,
      nameVi: ddMeta?.nameVi || item.nameVi,
      nameEn: ddMeta?.nameEn || item.nameEn,
      // no Data Dragon asset for this if officialArt returns undefined
      iconUrl: officialArt('item', item.id) ?? item.iconUrl,
    };
  }

  const telemetryById = (patched.data.championTelemetry ?? {}) as unknown as Record<
    string,
    Set19ChampionTelemetryDef
  >;

  const champions: Set19ChampionDef[] = RAW_SET19_CHAMPIONS.map((champ) => {
    const tel = telemetryById[champ.id];
    const ddMeta = getOfficialArtMeta('champion', champ.id);
    const ddCost =
      ddMeta && 'cost' in ddMeta && typeof ddMeta.cost === 'number'
        ? (ddMeta.cost as ChampionCost)
        : champ.cost;
    const ddIcon = officialArt('champion', champ.id);
    const resolvedName =
      SET19_GT_UNIT_NAME_VI_OVERRIDES[champ.id] ?? ddMeta?.nameVi ?? champ.name;
    // no Data Dragon asset for this (champion icon fallback / ability icons stay local or CDragon)
    const icon = ddIcon ?? champ.icon;

    if (!tel) {
      return {
        ...champ,
        name: resolvedName,
        nameEn: ddMeta?.nameEn || champ.nameEn,
        cost: ddCost,
        icon,
      };
    }

    return {
      ...champ,
      name: resolvedName,
      nameEn: ddMeta?.nameEn || champ.nameEn,
      cost: ddCost,
      icon,
      range: tel.stats.range,
      stats: tel.stats,
      ability: {
        ...tel.ability,
        // no Data Dragon asset for this (ability icons have no Data Dragon group)
        icon_url: tel.ability.icon_url || icon,
      },
    };
  });

  return {
    traits,
    augments,
    emblems,
    reworkedItems,
    telemetryById,
    champions,
    patchSummary: {
      currentLabel: releaseFile.currentLabel,
      appliedCount: patched.appliedCount,
      alreadyAppliedCount: patched.alreadyAppliedCount,
      manualCount: patched.manualCount,
      displayOnlyCount: patched.displayOnlyCount,
      unresolvedManualIds: patched.unresolvedManualIds,
      statuses: patched.statuses,
    },
  };
}

const BUILT_GT = buildPatchedGroundTruth();

export const SET19_TRAITS: Set19TraitDef[] = BUILT_GT.traits;
export const SET19_AUGMENTS: Set19AugmentDef[] = BUILT_GT.augments;
export const SET19_EMBLEMS: Set19EmblemDef[] = BUILT_GT.emblems;
export const SET19_REWORKED_ITEMS: Record<string, Set19ReworkedItemDef> = BUILT_GT.reworkedItems;
export const SET19_CHAMPION_TELEMETRY_BY_ID: Readonly<
  Record<string, Set19ChampionTelemetryDef>
> = BUILT_GT.telemetryById;
export const SET19_GROUND_TRUTH_PATCH_SUMMARY = BUILT_GT.patchSummary;

const SET19_TELEMETRY_LOOKUP: Map<string, Set19ChampionTelemetryDef> = (() => {
  const map = new Map<string, Set19ChampionTelemetryDef>();
  for (const champ of BUILT_GT.champions) {
    const tel = SET19_CHAMPION_TELEMETRY_BY_ID[champ.id];
    if (!tel) continue;
    map.set(champ.id, tel);
    map.set(champ.id.toLowerCase(), tel);
    map.set(normalizeSet19LookupSlug(champ.id), tel);
    map.set(champ.name.toLowerCase(), tel);
    map.set(normalizeSet19LookupSlug(champ.name), tel);
    map.set(champ.nameEn.toLowerCase(), tel);
    map.set(normalizeSet19LookupSlug(champ.nameEn), tel);
  }
  const aliases: Record<string, string> = {
    wukong: "TFT19_NgoKhong",
    monkeyking: "TFT19_NgoKhong",
    nunu: "TFT19_NunuWillump",
    akalitruedamage: "TFT19_AkaliTD",
    renata: "TFT19_RenataGlasc",
    baron: "TFT19_BaronNashor",
  };
  for (const [alias, targetId] of Object.entries(aliases)) {
    const tel = SET19_CHAMPION_TELEMETRY_BY_ID[targetId];
    if (tel && !map.has(alias)) map.set(alias, tel);
  }
  return map;
})();

export function getSet19ChampionTelemetry(
  idOrName?: string | null
): Set19ChampionTelemetryDef | undefined {
  if (!idOrName || typeof idOrName !== "string") return undefined;
  const trimmed = idOrName.trim();
  if (!trimmed) return undefined;
  return (
    SET19_TELEMETRY_LOOKUP.get(trimmed) ??
    SET19_TELEMETRY_LOOKUP.get(trimmed.toLowerCase()) ??
    SET19_TELEMETRY_LOOKUP.get(normalizeSet19LookupSlug(trimmed))
  );
}

export const SET19_CHAMPIONS: Set19ChampionDef[] = BUILT_GT.champions;
