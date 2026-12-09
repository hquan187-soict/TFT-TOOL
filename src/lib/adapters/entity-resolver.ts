/**
 * TFT Tool — Unified O(1) Bilingual Entity Resolver (Units, Traits, Items, Augments)
 *
 * Ground-truth verified against CommunityDragon (`vi_vn.json` + `en_us.json`) and
 * Riot Match-v1 Set 18 (`TFT18` / `DA`) telemetry.
 *
 * Responsibilities:
 * - O(1) WeakMap-memoized lookup indexes over Supabase `static_entities` with
 *   verified Set 18 fallback seeds.
 * - Normalizes Riot Match-v1 slugs (`DA_18_...`, `TFT18_...`, `DA_Riftbeast18`,
 *   `DA_Nidalee18_AP`, `DA_Krug18`, `DA_18_MasterYi_AD`, `DA_18_GnarSmall`,
 *   `DA_Lux18_*`, `DA_InfinityEdge`, `TFT_Item_*`, CDragon asset URLs).
 * - Filters non-playable PvE monsters/dummies/anvils and hidden internal trait hooks.
 * - Returns clean localized strings for `lang: 'vi' | 'en'`.
 */

import { getSet19UnitArt } from '@/lib/data/set19-unit-art';
import { officialArt } from '@/lib/assets/official-art';
import { reconcileSet19ChampionMechanics } from './set-mechanic';
import { equipmentForSet, findSetEquipment } from '@/lib/data/catalog/equipment';
import {
  PATCHED_SET19_CATALOG_AUGMENTS,
  PATCHED_SET19_CATALOG_TRAITS as set19TraitReference,
} from '@/lib/data/catalog/patched-catalog';
import {
  ChampionCost,
  CompTraitInfo,
  ItemCategory,
  StaticEntity,
  SupportedLanguage,
} from '@/types/tft';
import {
  CANONICAL_FULL_ICON_URLS,
  CANONICAL_HEXCORE_ICONS,
  ITEM_ALIASES,
  ITEM_NAMES_VI,
  getSet19EmblemVisual,
  isProxySet18EmblemUrl,
  isSet19SpecialItem,
  normalizeItemKey,
} from './item-resolver';
export { isSet19SpecialItem } from './item-resolver';
import {
  COMPONENT_NAME_TO_ID,
  ITEM_EN_FALLBACK_BY_KEY,
  ItemMeta,
  TFT_ALL_ITEMS,
  TFT_BASE_COMPONENTS,
  type BaseComponent,
} from '@/lib/items';
import { TRAIT_KEY_ALIASES } from './trait-resolver';
import {
  SET19_AUGMENTS,
  SET19_CHAMPIONS,
  SET19_EMBLEMS,
  SET19_REWORKED_ITEMS,
  SET19_TRAITS,
  type Set19ChampionDef,
  type Set19ReworkedItemDef,
} from './set19-ground-truth';

// ============================================================================
// 1. PUBLIC INTERFACES
// ============================================================================

export interface ResolvedUnit {
  id: string;
  name: string;                  // Localized per requested `lang`
  nameVi: string;
  nameEn: string;
  cost: ChampionCost;
  iconUrl: string;
  traits: string[];              // Localized per requested `lang`
  traitsVi: string[];
  traitsEn: string[];
  entity: StaticEntity;
}

export interface ResolvedTrait {
  id: string;
  name: string;                  // Localized per requested `lang`
  nameVi: string;
  nameEn: string;
  iconUrl: string;
  isUnique: boolean;             // True for 1-unit 5g/4g personal traits (Avatar, Old Growth, etc.)
  entity: StaticEntity;
}

export interface ResolvedItem {
  id: string;
  name: string;                  // Localized per requested `lang`
  nameVi: string;
  nameEn: string;
  description: string;           // Localized per requested `lang`
  descVi: string;
  descEn: string;
  iconUrl: string;
  category: ItemCategory;
  composition: string[];
  entity: StaticEntity;
}

export interface ResolvedAugment {
  id: string;
  name: string;                  // Localized per requested `lang`
  nameVi: string;
  nameEn: string;
  description: string;           // Localized per requested `lang`
  descVi: string;
  descEn: string;
  iconUrl: string;
  stageTags: string[];
  entity: StaticEntity;
}

export interface EntityResolverIndex {
  activeSetId: string;
  units: Map<string, ResolvedUnit>;
  traits: Map<string, ResolvedTrait>;
  items: Map<string, ResolvedItem>;
  augments: Map<string, ResolvedAugment>;
}

export interface ResolveOptions {
  lang?: SupportedLanguage;
  entities?: StaticEntity[];
  index?: EntityResolverIndex;
  activeSetId?: string;
}

export interface ResolveTraitOptions extends ResolveOptions {
  excludeUniqueTraits?: boolean;
}

// ============================================================================
// 2. VERIFIED SET 18 GROUND-TRUTH CATALOG (CDRAGON vi_vn + en_us)
// ============================================================================

interface SeedUnitDef {
  id: string;
  vi: string;
  en: string;
  cost: ChampionCost;
  icon: string;
  traitsVi: string[];
  traitsEn: string[];
}

interface SeedTraitDef {
  id: string;
  vi: string;
  en: string;
  icon: string;
  isUnique: boolean;
}

const CDRAGON_BASE = 'https://raw.communitydragon.org/latest/game/assets';

/**
 * Exact 65 playable/recruitable Set 18 units verified against CommunityDragon & Riot Match-v1.
 */
const VERIFIED_SET18_UNITS: SeedUnitDef[] = [
  { id: 'DA_Gromp18_AP', vi: 'Cóc Thành Tinh', en: 'Gromp', cost: 2, icon: `${CDRAGON_BASE}/characters/tft18_gromp/skins/base/images/t_18_gromp_teamplannersplash.png`, traitsVi: ['Quái Rừng', 'Thích Ứng'], traitsEn: ['Riftbeast', 'Adaptor'] },
  { id: 'DA_Murkwolf18', vi: 'Sói Hắc Ám', en: 'Murkwolf', cost: 2, icon: `${CDRAGON_BASE}/characters/tft18_murkwolf/skins/base/images/t_18_murkwolf_teamplannersplash.png`, traitsVi: ['Quái Rừng', 'Tàn Phá'], traitsEn: ['Riftbeast', 'Ravager'] },
  { id: 'DA_18_Sentry', vi: 'Sỏi', en: 'Pebbles', cost: 1, icon: `${CDRAGON_BASE}/characters/tft18_sentry/skins/base/images/t_18_sentry_teamplannersplash.png`, traitsVi: ['Quái Rừng', 'Thuật Sĩ'], traitsEn: ['Riftbeast', 'Invoker'] },
  { id: 'DA_Cinderling18', vi: 'Mầm Non', en: 'Cinderling', cost: 1, icon: `${CDRAGON_BASE}/characters/tft18_cinderling/skins/base/images/t_18_cinderling_teamplannersplash.png`, traitsVi: ['Quái Rừng', 'Thợ Săn'], traitsEn: ['Riftbeast', 'Hunter'] },
  { id: 'DA_Scuttlecrab18', vi: 'Cua Kỳ Cục', en: 'Scuttlecrab', cost: 2, icon: `${CDRAGON_BASE}/characters/tft18_scuttlecrab/skins/base/images/t_18_scuttlecrab_teamplannersplash.png`, traitsVi: ['Quái Rừng', 'Dũng Sĩ'], traitsEn: ['Riftbeast', 'Juggernaut'] },
  { id: 'DA_Krug18', vi: 'Quái Đá Krug', en: 'Krug', cost: 3, icon: `${CDRAGON_BASE}/characters/tft18_krug/skins/base/images/t_18_krug_teamplannersplash.png`, traitsVi: ['Quái Rừng', 'Đấu Sĩ'], traitsEn: ['Riftbeast', 'Brawler'] },
  { id: 'DA_Sentinel18', vi: 'Người Đá', en: 'Sentinel', cost: 4, icon: `${CDRAGON_BASE}/characters/tft18_sentinel/skins/base/images/t_18_sentinel_teamplannersplash.png`, traitsVi: ['Quái Rừng', 'Tiên Phong', 'Thuật Sĩ'], traitsEn: ['Riftbeast', 'Vanguard', 'Invoker'] },
  { id: 'DA_Brambleback18', vi: 'Bụi Gai Đỏ', en: 'Brambleback', cost: 4, icon: `${CDRAGON_BASE}/characters/tft18_brambleback/skins/base/images/t_18_brambleback_teamplannersplash.png`, traitsVi: ['Quái Rừng', 'Tàn Phá'], traitsEn: ['Riftbeast', 'Ravager'] },
  { id: 'DA_CrimsonRaptor18', vi: 'Chim Mẹ', en: 'Mama Beak', cost: 3, icon: `${CDRAGON_BASE}/characters/tft18_raptor/skins/base/images/t_18_crimsonraptor_teamplannersplash.png`, traitsVi: ['Quái Rừng', 'Triệu Hồi', 'Liên Kích'], traitsEn: ['Riftbeast', 'Summoner', 'Rapidfire'] },
  { id: 'DA_18_Xayah', vi: 'Xayah', en: 'Xayah', cost: 1, icon: `${CDRAGON_BASE}/characters/tft18_xayah/skins/base/images/tft18_xayah_splash_tile_8.png`, traitsVi: ['Thần Rừng', 'Tiên Linh', 'Liên Kích'], traitsEn: ['Elderwood', 'Fae', 'Rapidfire'] },
  { id: 'DA_18_Ornn', vi: 'Ornn', en: 'Ornn', cost: 1, icon: `${CDRAGON_BASE}/characters/tft18_ornn/skins/base/images/tft18_ornn_splash_tile_2.png`, traitsVi: ['Thần Rừng', 'Vệ Quân'], traitsEn: ['Elderwood', 'Defender'] },
  { id: 'DA_Nidalee18_AP', vi: 'Nidalee', en: 'Nidalee', cost: 4, icon: `${CDRAGON_BASE}/characters/tft18_nidalee/skins/base/images/tft18_nidalee_splash_tile_0.png`, traitsVi: ['Nguyên Sinh', 'Thích Ứng'], traitsEn: ['Primal', 'Adaptor'] },
  { id: 'DA_18_Hecarim', vi: 'Hecarim', en: 'Hecarim', cost: 3, icon: `${CDRAGON_BASE}/characters/tft18_hecarim/skins/base/images/tft18_hecarim_splash_tile_5.png`, traitsVi: ['Thần Rừng', 'Tiên Phong'], traitsEn: ['Elderwood', 'Vanguard'] },
  { id: 'DA_18_Ezreal', vi: 'Ezreal', en: 'Ezreal', cost: 4, icon: `${CDRAGON_BASE}/characters/tft18_ezreal/skins/base/images/tft18_ezreal_splash_tile_1.png`, traitsVi: ['Thần Rừng', 'Đao Phủ'], traitsEn: ['Elderwood', 'Executioner'] },
  { id: 'DA_18_Azir', vi: 'Azir', en: 'Azir', cost: 3, icon: `${CDRAGON_BASE}/characters/tft18_azir/skins/base/images/tft18_azir_splash_tile_5.png`, traitsVi: ['Gai Đen', 'Đao Phủ', 'Triệu Hồi'], traitsEn: ['Blackthorn', 'Executioner', 'Summoner'] },
  { id: 'DA_18_RekSai', vi: "Rek'Sai", en: "Rek'Sai", cost: 1, icon: `${CDRAGON_BASE}/characters/tft18_reksai/skins/base/images/tft18_reksai_splash_tile_17.png`, traitsVi: ['Gai Đen', 'Đấu Sĩ'], traitsEn: ['Blackthorn', 'Brawler'] },
  { id: 'DA_18_Veigar', vi: 'Veigar', en: 'Veigar', cost: 1, icon: `${CDRAGON_BASE}/characters/tft18_veigar/skins/base/images/tft18_veigar_splash_tile_13.png`, traitsVi: ['Gai Đen', 'Tinh Nghịch', 'Thuật Sư'], traitsEn: ['Blackthorn', 'Sprykin', 'Spellweaver'] },
  { id: 'DA_18_Maokai', vi: 'Maokai', en: 'Maokai', cost: 5, icon: `${CDRAGON_BASE}/characters/tft18_maokai/skins/base/images/tft18_maokai_splash_tile_0.png`, traitsVi: ['Cổ Thụ', 'Dũng Sĩ'], traitsEn: ['Old Growth', 'Juggernaut'] },
  { id: 'DA_18_Malphite', vi: 'Malphite', en: 'Malphite', cost: 4, icon: `${CDRAGON_BASE}/characters/tft18_malphite/skins/base/images/tft18_malphite_splash_tile_27.png`, traitsVi: ['Gai Đen', 'Cự Thạch'], traitsEn: ['Blackthorn', 'Monolith'] },
  { id: 'DA_18_Yorick', vi: 'Yorick', en: 'Yorick', cost: 1, icon: `${CDRAGON_BASE}/characters/tft18_yorick/skins/base/images/tft18_yorick_splash_tile_30.png`, traitsVi: ['Hoa Linh', 'Dũng Sĩ', 'Triệu Hồi'], traitsEn: ['Blossom', 'Juggernaut', 'Summoner'] },
  { id: 'DA_18_Yunara', vi: 'Yunara', en: 'Yunara', cost: 2, icon: `${CDRAGON_BASE}/characters/tft18_yunara/skins/base/images/tft18_yunara_splash_tile_0.png`, traitsVi: ['Hoa Linh', 'Đao Phủ'], traitsEn: ['Blossom', 'Executioner'] },
  { id: 'DA_18_Sett', vi: 'Sett', en: 'Sett', cost: 4, icon: `${CDRAGON_BASE}/characters/tft18_sett/skins/base/images/tft18_sett_splash_tile_38.png`, traitsVi: ['Hoa Linh', 'Đấu Sĩ'], traitsEn: ['Blossom', 'Brawler'] },
  { id: 'DA_18_Ahri', vi: 'Ahri', en: 'Ahri', cost: 4, icon: `${CDRAGON_BASE}/characters/tft18_ahri/skins/base/images/tft18_ahri_splash_tile_27.png`, traitsVi: ['Hoa Linh', 'Thuật Sư'], traitsEn: ['Blossom', 'Spellweaver'] },
  { id: 'DA_18_Ashe', vi: 'Ashe', en: 'Ashe', cost: 5, icon: `${CDRAGON_BASE}/characters/tft18_ashe/skins/base/images/tft18_ashe_splash_tile_76.png`, traitsVi: ['Hoa Linh', 'Thợ Săn'], traitsEn: ['Blossom', 'Hunter'] },
  { id: 'DA_18_Elise', vi: 'Elise', en: 'Elise', cost: 2, icon: `${CDRAGON_BASE}/characters/tft18_elise/skins/base/images/tft18_elise_splash_tile_24.png`, traitsVi: ['Tiên Hắc Ám', 'Tiên Phong'], traitsEn: ['Coven', 'Vanguard'] },
  { id: 'DA_18_Caitlyn', vi: 'Caitlyn', en: 'Caitlyn', cost: 2, icon: `${CDRAGON_BASE}/characters/tft18_caitlyn/skins/base/images/tft18_caitlyn_splash_tile_30.png`, traitsVi: ['Tiên Hắc Ám', 'Thợ Săn'], traitsEn: ['Coven', 'Hunter'] },
  { id: 'DA_18_Cassiopeia', vi: 'Cassiopeia', en: 'Cassiopeia', cost: 3, icon: `${CDRAGON_BASE}/characters/tft18_cassiopeia/skins/base/images/tft18_cassiopeia_splash_tile_18.png`, traitsVi: ['Tiên Hắc Ám', 'Thuật Sư'], traitsEn: ['Coven', 'Spellweaver'] },
  { id: 'DA_18_Morgana', vi: 'Morgana', en: 'Morgana', cost: 4, icon: `${CDRAGON_BASE}/characters/tft18_morgana/skins/base/images/tft18_morgana_splash_tile_26.png`, traitsVi: ['Tiên Hắc Ám', 'Thuật Sĩ'], traitsEn: ['Coven', 'Invoker'] },
  { id: 'DA_18_Rakan', vi: 'Rakan', en: 'Rakan', cost: 1, icon: `${CDRAGON_BASE}/characters/tft18_rakan/skins/base/images/tft18_rakan_splash_tile_9.png`, traitsVi: ['Tiên Linh', 'Dũng Sĩ', 'Tiên Phong'], traitsEn: ['Fae', 'Juggernaut', 'Vanguard'] },
  { id: 'DA_18_Lillia', vi: 'Lillia', en: 'Lillia', cost: 4, icon: `${CDRAGON_BASE}/characters/tft18_lillia/skins/base/images/tft18_lillia_splash_tile_28.png`, traitsVi: ['Tiên Linh', 'Vệ Quân'], traitsEn: ['Fae', 'Defender'] },
  { id: 'DA_18_Kobuko', vi: 'Kobuko', en: 'Kobuko', cost: 1, icon: `${CDRAGON_BASE}/characters/tft18_kobuko/skins/base/images/tft18_kobuko_splash_tile_2.png`, traitsVi: ['Tinh Nghịch', 'Đấu Sĩ'], traitsEn: ['Sprykin', 'Brawler'] },
  { id: 'DA_18_Teemo', vi: 'Teemo', en: 'Teemo', cost: 2, icon: `${CDRAGON_BASE}/characters/tft18_teemo/skins/base/images/tft18_teemo_splash_tile_0.png`, traitsVi: ['Tinh Nghịch', 'Thuật Sĩ'], traitsEn: ['Sprykin', 'Invoker'] },
  { id: 'DA_18_Rammus', vi: 'Rammus', en: 'Rammus', cost: 3, icon: `${CDRAGON_BASE}/characters/tft18_rammus/skins/base/images/tft18_rammus_splash_tile_26.png`, traitsVi: ['Tinh Nghịch', 'Vệ Quân'], traitsEn: ['Sprykin', 'Defender'] },
  { id: 'DA_18_GnarSmall', vi: 'Gnar', en: 'Gnar', cost: 5, icon: `${CDRAGON_BASE}/characters/tft18_gnar/skins/base/images/tft18_gnar_splash_tile_0.png`, traitsVi: ['Thần Rừng', 'Tinh Nghịch', 'Đấu Sĩ'], traitsEn: ['Elderwood', 'Sprykin', 'Brawler'] },
  { id: 'DA_18_Tristana', vi: 'Tristana', en: 'Tristana', cost: 3, icon: `${CDRAGON_BASE}/characters/tft18_tristana/skins/base/images/tft18_tristana_splash_tile_61.png`, traitsVi: ['Tiên Linh', 'Tinh Nghịch', 'Thợ Săn'], traitsEn: ['Fae', 'Sprykin', 'Hunter'] },
  { id: 'DA_18_Sivir', vi: 'Sivir', en: 'Sivir', cost: 4, icon: `${CDRAGON_BASE}/characters/tft18_sivir/skins/base/images/tft18_sivir_splash_tile_61.png`, traitsVi: ['Nguyên Sinh', 'Thợ Săn'], traitsEn: ['Primal', 'Hunter'] },
  { id: 'DA_Vi18', vi: 'Vi', en: 'Vi', cost: 3, icon: `${CDRAGON_BASE}/characters/tft18_vi/skins/base/images/tft18_vi_splash_tile_39.png`, traitsVi: ['Nguyên Sinh', 'Dũng Sĩ'], traitsEn: ['Primal', 'Juggernaut'] },
  { id: 'DA_18_Akali_AD', vi: 'Akali', en: 'Akali', cost: 1, icon: `${CDRAGON_BASE}/characters/tft18_akali/skins/base/images/tft18_akali_splash_tile_2.png`, traitsVi: ['Hỏa Ngục', 'Thích Ứng', 'Tàn Phá'], traitsEn: ['Inferno', 'Adaptor', 'Ravager'] },
  { id: 'DA_18_Varus', vi: 'Varus', en: 'Varus', cost: 1, icon: `${CDRAGON_BASE}/characters/tft18_varus/skins/base/images/tft18_varus_splash_tile_9.png`, traitsVi: ['Hỏa Ngục', 'Liên Kích'], traitsEn: ['Inferno', 'Rapidfire'] },
  { id: 'DA_Amumu18', vi: 'Amumu', en: 'Amumu', cost: 4, icon: `${CDRAGON_BASE}/characters/tft18_amumu/skins/base/images/tft18_amumu_splash_tile_17.png`, traitsVi: ['Hỏa Ngục', 'Dũng Sĩ'], traitsEn: ['Inferno', 'Juggernaut'] },
  { id: 'DA_18_Kennen', vi: 'Kennen', en: 'Kennen', cost: 5, icon: `${CDRAGON_BASE}/characters/tft18_kennen/skins/base/images/tft18_kennen_splash_tile_8.png`, traitsVi: ['Hỏa Ngục', 'Đao Phủ'], traitsEn: ['Inferno', 'Executioner'] },
  { id: 'DA_18_Aphelios', vi: 'Aphelios', en: 'Aphelios', cost: 4, icon: `${CDRAGON_BASE}/characters/tft18_aphelios/skins/base/images/tft18_aphelios_splash_tile_0.png`, traitsVi: ['Mặt Trăng', 'Liên Kích'], traitsEn: ['Lunar', 'Rapidfire'] },
  { id: 'DA_18_Diana', vi: 'Diana', en: 'Diana', cost: 3, icon: `${CDRAGON_BASE}/characters/tft18_diana/skins/base/images/tft18_diana_splash_tile_0.png`, traitsVi: ['Mặt Trăng', 'Tàn Phá', 'Tiên Phong'], traitsEn: ['Lunar', 'Ravager', 'Vanguard'] },
  { id: 'DA_18_Alune', vi: 'Alune', en: 'Alune', cost: 5, icon: `${CDRAGON_BASE}/characters/tft18_alune/skins/base/images/tft18_alune_splash_tile_15.png`, traitsVi: ['Hòa Hợp', 'Mặt Trăng', 'Thuật Sư'], traitsEn: ['Attuned', 'Lunar', 'Spellweaver'] },
  { id: 'DA_18_Leona', vi: 'Leona', en: 'Leona', cost: 1, icon: `${CDRAGON_BASE}/characters/tft18_leona/skins/base/images/tft18_leona_splash_tile_10.png`, traitsVi: ['Mặt Trời', 'Vệ Quân'], traitsEn: ['Solar', 'Defender'] },
  { id: 'DA_18_Kayle', vi: 'Kayle', en: 'Kayle', cost: 2, icon: `${CDRAGON_BASE}/characters/tft18_kayle/skins/base/images/tft18_kayle_splash_tile_42.png`, traitsVi: ['Mặt Trời', 'Liên Kích'], traitsEn: ['Solar', 'Rapidfire'] },
  { id: 'DA_18_Sejuani', vi: 'Sejuani', en: 'Sejuani', cost: 2, icon: `${CDRAGON_BASE}/characters/tft18_sejuani/skins/base/images/tft18_sejuani_splash_tile_26.png`, traitsVi: ['Mặt Trời', 'Dũng Sĩ'], traitsEn: ['Solar', 'Juggernaut'] },
  { id: 'DA_18_KhaZix', vi: "Kha'Zix", en: "Kha'Zix", cost: 3, icon: `${CDRAGON_BASE}/characters/tft18_khazix/skins/base/images/tft18_khazix_splash_tile_0.png`, traitsVi: ['Khắc Tinh'], traitsEn: ['Rival'] },
  { id: 'DA_18_Rengar', vi: 'Rengar', en: 'Rengar', cost: 3, icon: `${CDRAGON_BASE}/characters/tft18_rengar/skins/base/images/tft18_rengar_splash_tile_0.png`, traitsVi: ['Khắc Tinh'], traitsEn: ['Rival'] },
  { id: 'DA_KogMaw18_AD', vi: "Kog'Maw", en: "Kog'Maw", cost: 3, icon: `${CDRAGON_BASE}/characters/tft18_kogmaw/skins/base/images/tft18_kogmaw_splash_tile_3.png`, traitsVi: ['Ăn Mòn', 'Thích Ứng', 'Thuật Sĩ'], traitsEn: ['Caustic', 'Adaptor', 'Invoker'] },
  { id: 'DA_18_Zyra', vi: 'Zyra', en: 'Zyra', cost: 4, icon: `${CDRAGON_BASE}/characters/tft18_zyra/skins/base/images/tft18_zyra_splash_tile_0.png`, traitsVi: ['Vườn Gai', 'Triệu Hồi'], traitsEn: ['Thornmaiden', 'Summoner'] },
  { id: 'DA_Fiddlesticks18', vi: 'Fiddlesticks', en: 'Fiddlesticks', cost: 3, icon: `${CDRAGON_BASE}/characters/tft18_fiddlesticks/skins/base/images/tft18_fiddlesticks_splash_tile_46.png`, traitsVi: ['Thực Vật', 'Vệ Quân', 'Thuật Sư'], traitsEn: ['Flora Fatalis', 'Defender', 'Spellweaver'] },
  { id: 'DA_18_Soraka', vi: 'Soraka', en: 'Soraka', cost: 4, icon: `${CDRAGON_BASE}/characters/tft18_soraka/skins/base/images/tft18_soraka_splash_tile_53.png`, traitsVi: ['Thực Vật', 'Đao Phủ'], traitsEn: ['Flora Fatalis', 'Executioner'] },
  { id: 'DA_Taric18', vi: 'Taric', en: 'Taric', cost: 5, icon: `${CDRAGON_BASE}/characters/tft18_taric/skins/base/images/tft18_taric_splash_tile_1.png`, traitsVi: ['Lục Bảo', 'Tiên Phong'], traitsEn: ['Emerald Aspect', 'Vanguard'] },
  { id: 'DA_18_Ivern', vi: 'Ivern', en: 'Ivern', cost: 5, icon: `${CDRAGON_BASE}/characters/tft18_ivern/skins/base/images/tft18_ivern_splash_tile_0.png`, traitsVi: ['Thụ Thần'], traitsEn: ['Greenfather'] },
  { id: 'DA_Lux18_Base', vi: 'Lux', en: 'Lux', cost: 5, icon: `${CDRAGON_BASE}/characters/tft18_lux/skins/base/images/tft18_lux_splash_tile_7.png`, traitsVi: ['Thế Thần'], traitsEn: ['Avatar'] },
  { id: 'DA_18_Alistar', vi: 'Alistar', en: 'Alistar', cost: 2, icon: `${CDRAGON_BASE}/characters/tft18_alistar/skins/base/images/tft18_alistar_splash_tile_40.png`, traitsVi: ['Thần Rừng', 'Đấu Sĩ'], traitsEn: ['Elderwood', 'Brawler'] },
  { id: 'DA_Draven18', vi: 'Draven', en: 'Draven', cost: 5, icon: `${CDRAGON_BASE}/characters/tft18_draven/skins/base/images/tft18_draven_splash_tile_5.png`, traitsVi: ['Săn Thưởng'], traitsEn: ['Bounty Seeker'] },
  { id: 'DA_18_ElderDragon', vi: 'Rồng Ngàn Tuổi', en: 'Elder Dragon', cost: 5, icon: `${CDRAGON_BASE}/characters/tft18_elderdragon/skins/base/images/t_18_elderdragon_teamplannersplash.png`, traitsVi: ['Bá Chủ', 'Quái Rừng'], traitsEn: ['Apex Predator', 'Riftbeast'] },
  { id: 'DA_Karma18', vi: 'Karma', en: 'Karma', cost: 1, icon: `${CDRAGON_BASE}/characters/tft18_karma/skins/base/images/tft18_karma_splash_tile_70.png`, traitsVi: ['Hoa Linh', 'Thuật Sư'], traitsEn: ['Blossom', 'Spellweaver'] },
  { id: 'DA_18_LeBlanc', vi: 'LeBlanc', en: 'LeBlanc', cost: 2, icon: `${CDRAGON_BASE}/characters/tft18_leblanc/skins/base/images/tft18_leblanc_splash_tile_5.png`, traitsVi: ['Thần Rừng', 'Thuật Sư'], traitsEn: ['Elderwood', 'Spellweaver'] },
  { id: 'DA_18_MasterYi_AD', vi: 'Master Yi', en: 'Master Yi', cost: 3, icon: `${CDRAGON_BASE}/characters/tft18_masteryi/skins/base/images/tft18_masteryi_splash_tile_52.png`, traitsVi: ['Hoa Linh', 'Thích Ứng'], traitsEn: ['Blossom', 'Adaptor'] },
  { id: 'DA_18_Shen', vi: 'Shen', en: 'Shen', cost: 2, icon: `${CDRAGON_BASE}/characters/tft18_shen/skins/base/images/tft18_shen_splash_tile_16.png`, traitsVi: ['Hỏa Ngục', 'Vệ Quân'], traitsEn: ['Inferno', 'Defender'] },
  { id: 'DA_18_Warwick', vi: 'Warwick', en: 'Warwick', cost: 2, icon: `${CDRAGON_BASE}/characters/tft18_warwick/skins/base/images/tft18_warwick_splash_tile_35.png`, traitsVi: ['Gai Đen', 'Tàn Phá'], traitsEn: ['Blackthorn', 'Ravager'] },
  { id: 'DA_18_Camille', vi: 'Camille', en: 'Camille', cost: 1, icon: `${CDRAGON_BASE}/characters/tft18_camille/skins/base/images/tft18_camille_splash_tile_2.png`, traitsVi: ['Tiên Hắc Ám', 'Tàn Phá'], traitsEn: ['Coven', 'Ravager'] },
];

/**
 * Exact 36 Set 18 traits verified against CommunityDragon & Riot Match-v1.
 */
const VERIFIED_SET18_TRAITS: SeedTraitDef[] = [
  { id: 'DA_18_Elderwood', vi: 'Thần Rừng', en: 'Elderwood', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_elderwood.png`, isUnique: false },
  { id: 'DA_18_LuxUniqueTrait', vi: 'Thế Thần', en: 'Avatar', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_avatar.png`, isUnique: true },
  { id: 'DA_18_Slayer', vi: 'Tàn Phá', en: 'Ravager', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_ravager.png`, isUnique: false },
  { id: 'DA_DravenUniqueTrait18', vi: 'Săn Thưởng', en: 'Bounty Seeker', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_bountyseeker.png`, isUnique: true },
  { id: 'DA_18_Solar', vi: 'Mặt Trời', en: 'Solar', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_solar.png`, isUnique: false },
  { id: 'DA_18_Sprykin', vi: 'Tinh Nghịch', en: 'Sprykin', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_sprykin.png`, isUnique: false },
  { id: 'DA_18_Adaptor', vi: 'Thích Ứng', en: 'Adaptor', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_adaptor.png`, isUnique: false },
  { id: 'DA_18_Coven', vi: 'Tiên Hắc Ám', en: 'Coven', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_coven.png`, isUnique: false },
  { id: 'DA_18_Eclipse', vi: 'Thiên Thực', en: 'Eclipse', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_eclipse.png`, isUnique: false },
  { id: 'DA_18_Hunter', vi: 'Thợ Săn', en: 'Hunter', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_hunter.png`, isUnique: false },
  { id: 'DA_18_Maokai_UniqueTrait', vi: 'Cổ Thụ', en: 'Old Growth', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_oldgrowth.png`, isUnique: true },
  { id: 'DA_18_Battlemage', vi: 'Cự Thạch', en: 'Monolith', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_monolith.png`, isUnique: true },
  { id: 'DA_Primal18', vi: 'Nguyên Sinh', en: 'Primal', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_primal.png`, isUnique: false },
  { id: 'DA_18_Greenfather', vi: 'Thụ Thần', en: 'Greenfather', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_greenfather.png`, isUnique: true },
  { id: 'DA_18_Invoker', vi: 'Thuật Sĩ', en: 'Invoker', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_invoker.png`, isUnique: false },
  { id: 'DA_18_Rapidfire', vi: 'Liên Kích', en: 'Rapidfire', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_rapidfire.png`, isUnique: false },
  { id: 'DA_Juggernaut18', vi: 'Dũng Sĩ', en: 'Juggernaut', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_juggernaut.png`, isUnique: false },
  { id: 'DA_18_Inferno', vi: 'Hỏa Ngục', en: 'Inferno', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_inferno.png`, isUnique: false },
  { id: 'DA_AluneUniqueTrait18', vi: 'Hòa Hợp', en: 'Attuned', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_attuned.png`, isUnique: true },
  { id: 'DA_18_Rival', vi: 'Khắc Tinh', en: 'Rival', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_rival.png`, isUnique: false },
  { id: 'DA_18_Vanguard', vi: 'Tiên Phong', en: 'Vanguard', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_vanguard.png`, isUnique: false },
  { id: 'DA_18_Brawler', vi: 'Đấu Sĩ', en: 'Brawler', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_brawler.png`, isUnique: false },
  { id: 'DA_18_Blackthorn', vi: 'Gai Đen', en: 'Blackthorn', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_oldgod.png`, isUnique: false },
  { id: 'DA_18_Executioner', vi: 'Đao Phủ', en: 'Executioner', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_executioner.png`, isUnique: false },
  { id: 'DA_18_ApexPredator', vi: 'Bá Chủ', en: 'Apex Predator', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_apexpredator.png`, isUnique: true },
  { id: 'DA_Riftbeast18', vi: 'Quái Rừng', en: 'Riftbeast', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_riftbeast.png`, isUnique: false },
  { id: 'DA_18_Caustic', vi: 'Ăn Mòn', en: 'Caustic', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_caustic.png`, isUnique: true },
  { id: 'DA_18_Fae', vi: 'Tiên Linh', en: 'Fae', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_fae.png`, isUnique: false },
  { id: 'DA_18_Lunar', vi: 'Mặt Trăng', en: 'Lunar', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_lunar.png`, isUnique: false },
  { id: 'DA_18_Defender', vi: 'Vệ Quân', en: 'Defender', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_defender.png`, isUnique: false },
  { id: 'DA_18_Spellweaver', vi: 'Thuật Sư', en: 'Spellweaver', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_spellweaver.png`, isUnique: false },
  { id: 'DA_18_ZyraUniqueTrait', vi: 'Vườn Gai', en: 'Thornmaiden', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_zyraorigin.png`, isUnique: true },
  { id: 'DA_FloraFatalis18', vi: 'Thực Vật', en: 'Flora Fatalis', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_florafatalis.png`, isUnique: false },
  { id: 'DA_18_Summoner', vi: 'Triệu Hồi', en: 'Summoner', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_summoner.png`, isUnique: false },
  { id: 'DA_18_Blossom', vi: 'Hoa Linh', en: 'Blossom', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_blossom.png`, isUnique: false },
  { id: 'DA_Emerald18', vi: 'Lục Bảo', en: 'Emerald Aspect', icon: `${CDRAGON_BASE}/ux/traiticons/trait_icon_18_emeraldaspect.png`, isUnique: true },
];

const UNIT_SLUG_ALIASES: Record<string, string> = {
  pebbles: 'sentry',
  mamabeak: 'crimsonraptor',
  crimsonraptor: 'crimsonraptor',
  raptor: 'crimsonraptor',
  luxblackthorn: 'lux',
  luxblossom: 'lux',
  luxcoven: 'lux',
  luxelderwood: 'lux',
  luxfae: 'lux',
  luxinferno: 'lux',
  luxmoonbeam: 'lux',
  luxlunar: 'lux',
  luxprimal: 'lux',
  luxsunbeam: 'lux',
  luxsolar: 'lux',
  gnarsmall: 'gnar',
  gnarbig: 'gnar',
  // Set 19 unit aliases
  monkeyking: 'ngokhong',
  wukong: 'ngokhong',
  nunu: 'nunuwillump',
  renata: 'renataglasc',
  akalitruedamage: 'akalitd',
  seraphineindie: 'seraphine',
  seraphinerisingstar: 'seraphine',
  seraphinesuperstar: 'seraphine',
  baron: 'baronnashor',
};

const SET19_TRAIT_NAMES = new Map(set19TraitReference.map((trait) => [trait.id, trait]));
const SET19_TRAIT_BY_ID = new Map(SET19_TRAITS.map((trait) => [trait.id.toLowerCase(), trait]));
const SET19_CATALOG_AUGMENT_BY_ID = new Map(
  PATCHED_SET19_CATALOG_AUGMENTS.map((aug) => [aug.id.toLowerCase(), aug])
);

const NON_PLAYABLE_UNIT_EXACT = new Set<string>([
  'tft_bluegolem',
  'tft9_slime_crab',
  'tft_trainingdummy',
  'tft_voidspawn',
  'tft_krug',
  'tft_murkwolf',
  'tft_murkwolfmini',
  'tft_razorbeak',
  'tft_razorbeakmini',
  'tft_riftherald',
  'tft_elderdragon',
  'tft5_emblemarmorykey',
  'tft_armorykeycompleted',
  'tft_armorykeycomponent',
  'tft_armorykeyornn',
  'tft_armorykeysupport',
  'tft6_mercenarychest',
  'da_18_elisespider',
  'da_18_sprykinsummonmelee',
  'da_18_sprykinsummonranged',
]);

/**
 * Built-in English item names for fallback when DB hasn't synced yet
 */
const ITEM_NAMES_EN: Record<string, string> = {
  bfsword: 'B.F. Sword',
  recurvebow: 'Recurve Bow',
  needlesslylargerod: 'Needlessly Large Rod',
  tearofthegoddess: 'Tear of the Goddess',
  chainvest: 'Chain Vest',
  negatroncloak: 'Negatron Cloak',
  giantsbelt: "Giant's Belt",
  sparringgloves: 'Sparring Gloves',
  spatula: 'Spatula',
  fryingpan: 'Frying Pan',
  infinityedge: 'Infinity Edge',
  lastwhisper: 'Last Whisper',
  bloodthirster: 'Bloodthirster',
  madredsbloodrazor: 'Giant Slayer',
  giantslayer: 'Giant Slayer',
  deathblade: 'Deathblade',
  guardianangel: 'Edge of Night',
  edgeofnight: 'Edge of Night',
  steraksgage: "Sterak's Gage",
  hextechgunblade: 'Hextech Gunblade',
  spearofshojin: 'Spear of Shojin',
  bluebuff: 'Blue Buff',
  jeweledgauntlet: 'Jeweled Gauntlet',
  rabadonsdeathcap: "Rabadon's Deathcap",
  archangelsstaff: "Archangel's Staff",
  leviathan: "Nashor's Tooth",
  nashorstooth: "Nashor's Tooth",
  morellonomicon: 'Morellonomicon',
  voidstaff: 'Void Staff',
  guinsoosrageblade: "Guinsoo's Rageblade",
  unstableconcoction: 'Hand of Justice',
  handofjustice: 'Hand of Justice',
  titansresolve: "Titan's Resolve",
  rapidfirecannon: 'Red Buff',
  redbuff: 'Sunfire Cape',
  powergauntlet: "Striker's Flail",
  strikersflail: "Striker's Flail",
  guardbreaker: "Striker's Flail",
  warmogsarmor: "Warmog's Armor",
  dragonsclaw: "Dragon's Claw",
  bramblevest: 'Bramble Vest',
  gargoylestoneplate: 'Gargoyle Stoneplate',
  nightharvester: 'Steadfast Heart',
  steadfastheart: 'Steadfast Heart',
  frozenheart: "Protector's Vow",
  protectorsvow: "Protector's Vow",
  crownguard: 'Crownguard',
  redemption: 'Spirit Visage',
  spiritvisage: 'Spirit Visage',
  spiritvisagerr: 'Spirit Visage',
  ionicspark: 'Ionic Spark',
  quicksilver: 'Quicksilver',
  sunfirecape: 'Sunfire Cape',
  spectralgauntlet: 'Evenshroud',
  evenshroud: 'Evenshroud',
  adaptivehelm: 'Adaptive Helm',
  thiefsgloves: "Thief's Gloves",
  runaanshurricane: "Kraken's Fury",
  krakenslayer: "Kraken's Fury",
  krakensfury: "Kraken's Fury",
  statikkshiv: 'Void Staff',
  artifactstattikshiv: "Statikk's Favor",
  artifactstatikkshiv: "Statikk's Favor",
  forceofnature: "Tactician's Crown",
  tacticianscrown: "Tactician's Crown",
  tacticiansring: "Tactician's Cape",
  tacticianscape: "Tactician's Cape",
  tacticiansscepter: "Tactician's Shield",
  tacticiansshield: "Tactician's Shield",
  kdaemblem: 'K/DA Emblem',
  truedamageemblem: 'True Damage Emblem',
  heartsteelemblem: 'Heartsteel Emblem',
  pentakillemblem: 'Pentakill Emblem',
  ionicsparkemblem: 'Ionic Spark Emblem',
  beachpopemblem: 'Beach Pop Emblem',
  classicalemblem: 'Classical Emblem',
  rockemblem: 'Rock Emblem',
  hyperpopemblem: 'Hyperpop Emblem',
  gufengemblem: 'Gu Feng Emblem',
  cophongemblem: 'Gu Feng Emblem',
  illbeatsemblem: 'Illbeats Emblem',
  jazzemblem: 'Jazz Emblem',
  rnbemblem: 'R&B Emblem',
  edmemblem: 'EDM Emblem',
  collabemblem: 'Collab Emblem',
  manageremblem: 'Manager Emblem',
  choreographeremblem: 'Choreographer Emblem',
  encoremblem: 'Encore Emblem',
  frontmanemblem: 'Frontman Emblem',
  hitmakeremblem: 'Hitmaker Emblem',
  prodigyemblem: 'Prodigy Emblem',
  renegadeemblem: 'Renegade Emblem',
  slayeremblem: 'Slayer Emblem',
  swiftstrikeremblem: 'Swiftstriker Emblem',
  trickshotemblem: 'Trickshot Emblem',
  arcanistemblem: 'Arcanist Emblem',
  bodyguardemblem: 'Bodyguard Emblem',
  juggernautemblem: 'Juggernaut Emblem',
  ornnmuramana: 'Manazane',
  muramana: 'Manazane',
  manazane: 'Manazane',
  ornninfinityforce: 'Infinity Force',
  infinityforce: 'Infinity Force',
  ornnzhonyasparadox: "Zhonya's Paradox",
  zhonyasparadox: "Zhonya's Paradox",
  ornntrickstersglass: "Trickster's Glass",
  trickstersglass: "Trickster's Glass",
  ornneternalwinter: 'Eternal Winter',
  eternalwinter: 'Eternal Winter',
  ornnhullbreaker: 'Hullcrusher',
  ornnitemhullbreaker: 'Hullcrusher',
  hullbreaker: 'Hullcrusher',
  hullcrusher: 'Hullcrusher',
  artifactwitheringrelic: 'Withering Relic',
  witheringrelic: 'Withering Relic',
  artifacttheindomitable: 'The Indomitable',
  theindomitable: 'The Indomitable',
  artifactinnervatinglocket: 'Innervating Locket',
  innervatinglocket: 'Innervating Locket',
  supportlocket: 'Locket of the Iron Solari',
  supportzzrotportal: "Zz'Rot Portal",
  supportchalice: 'Chalice of Power',
  supportzephyr: 'Zephyr',
  supportzekesherald: "Zeke's Herald",
  supportaegisofthelegion: 'Aegis of the Legion',
  infinityedgeradiant: 'Radiant Infinity Edge',
  rabadonsdeathcapradiant: "Radiant Rabadon's Deathcap",
  warmogsarmorradiant: "Radiant Warmog's Armor",
  bluebuffradiant: 'Radiant Blue Buff',
  bloodthirsterradiant: 'Radiant Bloodthirster',
  spearofshojinradiant: 'Radiant Spear of Shojin',
  guinsoosragebladeradiant: "Radiant Guinsoo's Rageblade",
};

// ============================================================================
// 3. SLUG NORMALIZATION & FILTERING HELPERS
// ============================================================================

/**
 * Strips diacritics for resilient Vietnamese lookup keys (e.g. `Quái Rừng` -> `quairung`).
 */
function foldUnicode(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

/**
 * Normalizes Riot Match-v1 / CDragon identifiers into canonical alphanumeric slugs.
 * Examples:
 * - `DA_Nidalee18_AP` -> `nidalee`
 * - `DA_18_MasterYi_AD` -> `masteryi`
 * - `DA_Krug18` -> `krug`
 * - `DA_Riftbeast18` -> `riftbeast`
 * - `DA_Component_BFSword` -> `bfsword`
 */
export function normalizeEntitySlug(
  raw: string,
  kind: 'unit' | 'trait' | 'item' | 'augment' = 'unit'
): string {
  if (!raw || typeof raw !== 'string') return '';
  let s = raw.trim();
  if (!s) return '';

  // Isolate filename if URL
  if (s.includes('/')) {
    s = s.split('/').pop() || s;
    s = s.replace(/\.(png|tex|dds)$/i, '');
  }

  s = s.toLowerCase();

  if (kind === 'item') {
    s = s
      .replace(/^da_\d+_item_/, '')
      .replace(/^da_item_/, '')
      .replace(/^da_component_/, '')
      .replace(/^tft\d+_item_/, '')
      .replace(/^tft_item_/, '')
      .replace(/^da_\d+_/, '')
      .replace(/^da_/, '')
      .replace(/^tft\d+_/, '')
      .replace(/^tft_/, '')
      .replace(/emblemitem$/i, 'emblem');
    return foldUnicode(s).replace(/[^a-z0-9]/g, '');
  }

  if (kind === 'augment') {
    s = s
      .replace(/^da_\d+_augment_/, '')
      .replace(/^da_augment_/, '')
      .replace(/^tft\d+_augment_/, '')
      .replace(/^tft_augment_/, '')
      .replace(/^da_\d+_/, '')
      .replace(/^da_/, '')
      .replace(/^tft\d+_/, '')
      .replace(/^tft_/, '');
    return foldUnicode(s).replace(/[^a-z0-9]/g, '');
  }

  if (kind === 'trait') {
    s = s
      .replace(/^tft\d+_trait_/, '')
      .replace(/^tft_trait_/, '')
      .replace(/^da_\d+_/, '')
      .replace(/^da_/, '')
      .replace(/^tft\d+_/, '')
      .replace(/^tft_/, '')
      .replace(/^set\d+_/, '')
      .replace(/\d+(?=_|$)/g, '');
    const folded = foldUnicode(s).replace(/[^a-z0-9]/g, '');
    return TRAIT_KEY_ALIASES[folded] || folded;
  }

  // Unit normalization
  s = s
    .replace(/^da_\d+_/, '')
    .replace(/^tft\d+_/, '')
    .replace(/^da_/, '')
    .replace(/^tft_/, '')
    .replace(/(?:\d+)?_(?:ap|ad|base)$/i, '')
    .replace(/^([a-z]+)\d+_/i, '$1_')
    .replace(/small$/i, '')
    .replace(/big$/i, '')
    .replace(/\d+$/, '');

  const folded = foldUnicode(s).replace(/[^a-z0-9]/g, '');
  return UNIT_SLUG_ALIASES[folded] || folded;
}

/**
 * Returns true if the unit identifier is a non-playable PvE monster, dummy, summon, or anvil.
 */
export function isNonPlayableUnit(rawSlug?: string | null): boolean {
  if (!rawSlug || typeof rawSlug !== 'string') return true;
  const trimmed = rawSlug.trim().toLowerCase();
  if (!trimmed) return true;
  if (NON_PLAYABLE_UNIT_EXACT.has(trimmed)) return true;
  if (isSet19BenchOnlyUnit(trimmed)) return true;
  if (
    trimmed.includes('trainingdummy') ||
    trimmed.includes('armorykey') ||
    trimmed.includes('mercenarychest') ||
    trimmed.includes('slime_crab') ||
    trimmed.includes('voidspawn') ||
    trimmed.includes('summonmelee') ||
    trimmed.includes('summonranged') ||
    trimmed.includes('elisespider')
  ) {
    return true;
  }
  return false;
}

/** Five Malzahar instruments are buyable bench objects, not combat champions. */
export function isSet19BenchOnlyUnit(rawSlug?: string | null): boolean {
  if (!rawSlug) return false;
  const value = rawSlug.trim().toLowerCase();
  return /(?:malzahar.*(?:mystic|instrument)|(?:mystic|mystical).*instrument|nhạc cụ huyền bí)/i.test(value);
}

/**
 * Returns true if a trait slug is a hidden/dummy internal hook (or 1-unit UniqueTrait when `excludeUniqueTraits` is true).
 */
export function isHiddenOrInternalTrait(
  rawSlug?: string | null,
  options?: { excludeUniqueTraits?: boolean; index?: EntityResolverIndex }
): boolean {
  if (!rawSlug || typeof rawSlug !== 'string') return true;
  const trimmed = rawSlug.trim();
  if (!trimmed) return true;

  const resolved = resolveTrait(trimmed, {
    index: options?.index,
    excludeUniqueTraits: options?.excludeUniqueTraits,
  });
  return resolved === null;
}

// ============================================================================
// 4. O(1) MEMOIZED INDEX CONSTRUCTION
// ============================================================================

const INDEX_WEAK_CACHE = new WeakMap<StaticEntity[], Map<string, EntityResolverIndex>>();
const DEFAULT_EMPTY_INDEX_MAP = new Map<string, EntityResolverIndex>();

const BASE_COMPONENT_SLUGS = new Set<string>([
  'bfsword',
  'recurvebow',
  'needlesslylargerod',
  'tearofthegoddess',
  'chainvest',
  'negatroncloak',
  'giantsbelt',
  'sparringgloves',
  'spatula',
  'fryingpan',
]);

const CRAFTABLE_COMPOSITION_FALLBACK: Record<string, [string, string]> = {
  voidstaff: ['TFT_Item_RecurveBow', 'TFT_Item_TearOfTheGoddess'],
  krakensfury: ['TFT_Item_RecurveBow', 'TFT_Item_NegatronCloak'],
};

const LEGACY_BASE_COMPONENT_BY_SLUG: Map<string, BaseComponent> = (() => {
  const map = new Map<string, BaseComponent>();
  for (const comp of TFT_BASE_COMPONENTS) {
    const slug = normalizeEntitySlug(comp.id, 'item');
    if (slug) map.set(slug, comp);
    const norm = normalizeItemKey(comp.id);
    if (norm && !map.has(norm)) map.set(norm, comp);
    const viSlug = foldUnicode(comp.name.toLowerCase()).replace(/[^a-z0-9]/g, '');
    if (viSlug && !map.has(viSlug)) map.set(viSlug, comp);
    const enName = slug ? ITEM_NAMES_EN[slug] : undefined;
    if (enName) {
      const enSlug = foldUnicode(enName.toLowerCase()).replace(/[^a-z0-9]/g, '');
      if (enSlug && !map.has(enSlug)) map.set(enSlug, comp);
    }
    const iconKey = normalizeItemKey(comp.iconUrl);
    if (iconKey && !map.has(iconKey)) map.set(iconKey, comp);
  }
  return map;
})();

const LEGACY_ITEM_BY_KEY: Map<string, ItemMeta> = (() => {
  const map = new Map<string, ItemMeta>();
  const orderedEntries = Object.entries(TFT_ALL_ITEMS);

  // Pass 1: Register primary identifier & localized-name keys across all items
  // (priority order: standard -> emblem -> artifact -> special via !map.has)
  for (const [entryKey, meta] of orderedEntries) {
    const slug = normalizeEntitySlug(meta.id, 'item');
    if (slug && !map.has(slug)) map.set(slug, meta);
    const norm = normalizeItemKey(meta.id);
    if (norm && !map.has(norm)) map.set(norm, meta);

    const compactEntryKey = entryKey.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (compactEntryKey && !map.has(compactEntryKey)) {
      map.set(compactEntryKey, meta);
    }

    if (slug.endsWith('emblem') || slug.endsWith('emblemitem')) {
      const strippedEmblem = slug.replace(/item$/, '');
      if (strippedEmblem && !map.has(strippedEmblem)) {
        map.set(strippedEmblem, meta);
      }
      if (!map.has(`${strippedEmblem}item`)) {
        map.set(`${strippedEmblem}item`, meta);
      }
      const traitPart = strippedEmblem.replace(/emblem$/, '');
      if (traitPart && !map.has(`emblem${traitPart}`)) {
        map.set(`emblem${traitPart}`, meta);
      }
    }

    const viSlug = foldUnicode(meta.name.toLowerCase()).replace(/[^a-z0-9]/g, '');
    if (viSlug && !map.has(viSlug)) map.set(viSlug, meta);
  }

  // Pass 2: Register icon-filename fallback keys only if not already claimed by a primary key
  for (const [, meta] of orderedEntries) {
    const iconKey = normalizeItemKey(meta.icon_url);
    if (iconKey && !map.has(iconKey)) map.set(iconKey, meta);
  }

  return map;
})();

const TACTICIAN_ITEM_SLUGS = new Set<string>([
  'forceofnature',
  'tacticianscrown',
  'tacticiansring',
  'tacticianscape',
  'tacticiansscepter',
  'tacticiansshield',
]);

const SET19_REWORKED_BY_NORM: Map<string, Set19ReworkedItemDef> = (() => {
  const map = new Map<string, Set19ReworkedItemDef>();
  for (const def of Object.values(SET19_REWORKED_ITEMS)) {
    const norm = normalizeItemKey(def.id);
    if (norm) map.set(norm, def);
  }
  return map;
})();

const SET19_EMBLEM_BY_NORM: Map<string, (typeof SET19_EMBLEMS)[number]> = (() => {
  const map = new Map<string, (typeof SET19_EMBLEMS)[number]>();
  for (const emb of SET19_EMBLEMS) {
    const byId = normalizeItemKey(emb.id);
    const byKey = normalizeItemKey(emb.key);
    if (byId) map.set(byId, emb);
    if (byKey) map.set(byKey, emb);
  }
  return map;
})();

const CLASSIC_AUGMENT_FALLBACKS: ReadonlyArray<{
  id: string;
  nameVi: string;
  aliasesVi?: string[];
  nameEn: string;
  descVi: string;
  descEn: string;
  iconUrl: string;
  rarity: 'silver' | 'gold' | 'prismatic';
}> = [
  {
    id: 'DA_LevelUp',
    nameVi: 'Thăng Cấp!',
    aliasesVi: ['Lên Cấp', 'Lên Cấp!'],
    nameEn: 'Level Up!',
    descVi: 'Khi bạn mua XP, nhận thêm 2 XP. Lập tức nhận 12 XP.',
    descEn: 'When you buy XP, gain an additional 2 XP. Gain 12 XP immediately.',
    iconUrl: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/augments/hexcore/levelup3.png',
    rarity: 'prismatic',
  },
  {
    id: 'DA_Epoch',
    nameVi: 'Kỷ Nguyên',
    aliasesVi: ['Kỷ Nguyên+'],
    nameEn: 'Epoch',
    descVi: 'Ngay bây giờ và khi bắt đầu mỗi vòng đấu, nhận 4 XP và 2 lượt đổi cửa hàng miễn phí.',
    descEn: 'Now, and at the start of every stage, gain 4 XP and 2 free shop rerolls.',
    iconUrl: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/augments/hexcore/epoch_ii.png',
    rarity: 'gold',
  },
  {
    id: 'DA_PrismaticTicket',
    nameVi: 'Vé Kim Cương',
    nameEn: 'Prismatic Ticket',
    descVi: 'Mỗi khi cửa hàng được đổi mới, bạn có tỉ lệ nhận được 1 lượt đổi miễn phí.',
    descEn: 'Each time your Shop is rerolled, you have a chance to gain a free reroll.',
    iconUrl: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/augments/hexcore/goldenticket3.png',
    rarity: 'prismatic',
  },
  {
    id: 'TFT6_Augment_PandorasItems',
    nameVi: 'Hộp Pandora',
    aliasesVi: ['Hộp Pandora I', 'Hộp Pandora II'],
    nameEn: "Pandora's Items",
    descVi: 'Khi bắt đầu mỗi vòng, các trang bị trên hàng chờ sẽ ngẫu nhiên biến đổi.',
    descEn: 'At the start of each round, items on your bench are randomized.',
    iconUrl: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/augments/hexcore/pandora1.png',
    rarity: 'silver',
  },
  {
    id: 'DA_TradeSector',
    nameVi: 'Khu Giao Dịch',
    aliasesVi: ['Khu Giao Dịch+'],
    nameEn: 'Trade Sector',
    descVi: 'Nhận 1 lượt đổi cửa hàng miễn phí mỗi vòng đấu.',
    descEn: 'Gain a free Shop reroll every round.',
    iconUrl: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/augments/hexcore/trade2.png',
    rarity: 'gold',
  },
  {
    id: 'DA_HedgeFund',
    nameVi: 'Quỹ Phòng Hộ',
    aliasesVi: ['Quỹ Phòng Hộ+'],
    nameEn: 'Hedge Fund',
    descVi: 'Nhận vàng tức thì và nâng giới hạn lợi tức tối đa lên 10.',
    descEn: 'Gain gold immediately and increase your max interest threshold to 10.',
    iconUrl: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/augments/hexcore/richgetricher3.png',
    rarity: 'prismatic',
  },
  {
    id: 'DA_JeweledLotus_I',
    nameVi: 'Khảm Bảo Thạch',
    aliasesVi: ['Khảm Bảo Thạch I', 'Khảm Bảo Thạch II'],
    nameEn: 'Jeweled Lotus',
    descVi: 'Kỹ năng của đồng minh có thể chí mạng và nhận thêm tỉ lệ chí mạng.',
    descEn: 'Your team gains Critical Strike Chance and their Abilities can critically strike.',
    iconUrl: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/augments/hexcore/jeweled-lotus-ii.png',
    rarity: 'gold',
  },
];

const SET19_CHAMPION_BY_ID: Map<string, Set19ChampionDef> = new Map(
  SET19_CHAMPIONS.map((c) => [c.id.toLowerCase(), c])
);

const SET19_CHAMPION_BY_SLUG: Map<string, Set19ChampionDef> = (() => {
  const map = new Map<string, Set19ChampionDef>();
  for (const c of SET19_CHAMPIONS) {
    const slug = normalizeEntitySlug(c.id, 'unit');
    if (slug && !map.has(slug)) map.set(slug, c);
  }
  return map;
})();

function extractFallbackStatBonuses(descVi?: string): string[] {
  if (!descVi) return [];
  const trimmed = descVi.trim();
  if (!trimmed.startsWith('+')) return [];
  const firstSentence = trimmed.split('.')[0] || trimmed;
  return firstSentence
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.startsWith('+'));
}

function resolveBackfilledStatBonuses(options: {
  existing?: string[];
  reworked?: Set19ReworkedItemDef;
  legacyMeta?: ItemMeta;
  legacyBaseComp?: BaseComponent;
  descVi?: string;
  lookupKey: string;
  aliased?: string;
  emblemDescVi?: string;
}): string[] {
  if (options.reworked?.statBonusesVi && options.reworked.statBonusesVi.length > 0) {
    return options.reworked.statBonusesVi;
  }
  if (Array.isArray(options.existing) && options.existing.length > 0) {
    return options.existing;
  }
  if (options.legacyBaseComp?.statSummary) {
    return [options.legacyBaseComp.statSummary];
  }
  if (options.legacyMeta?.statBonuses && options.legacyMeta.statBonuses.length > 0) {
    return options.legacyMeta.statBonuses;
  }
  const fromDesc = extractFallbackStatBonuses(options.descVi);
  if (fromDesc.length > 0) return fromDesc;
  if (options.emblemDescVi) {
    const fromEmb = extractFallbackStatBonuses(options.emblemDescVi);
    if (fromEmb.length > 0) return fromEmb;
  }
  if (
    TACTICIAN_ITEM_SLUGS.has(options.lookupKey) ||
    (options.aliased ? TACTICIAN_ITEM_SLUGS.has(options.aliased) : false)
  ) {
    return ['+1 Quy mô đội hình'];
  }
  if (
    options.lookupKey === 'guardianangel' ||
    options.lookupKey === 'edgeofnight' ||
    options.aliased === 'guardianangel'
  ) {
    return ['+10% SMCK', '+10 SMPT', '+15% Tốc Đánh', '+20 Giáp'];
  }
  return [];
}

function resolveItemNameEn(
  lookupKey: string,
  slug: string,
  aliased?: string,
  legacyMetaKey?: string,
  legacyBaseSlug?: string
): string | undefined {
  const direct =
    ITEM_NAMES_EN[lookupKey] ||
    (slug ? ITEM_NAMES_EN[slug] : undefined) ||
    (aliased ? ITEM_NAMES_EN[aliased] : undefined) ||
    (legacyMetaKey ? ITEM_NAMES_EN[legacyMetaKey] : undefined) ||
    (legacyBaseSlug ? ITEM_NAMES_EN[legacyBaseSlug] : undefined);
  if (direct) return direct;

  if (lookupKey.endsWith('radiant')) {
    const baseKey = lookupKey.slice(0, -'radiant'.length);
    const baseAlias = ITEM_ALIASES[baseKey];
    const baseEn =
      ITEM_NAMES_EN[baseKey] || (baseAlias ? ITEM_NAMES_EN[baseAlias] : undefined);
    if (baseEn) return `Radiant ${baseEn}`;
  }
  return undefined;
}

function resolveFallbackItemComposition(
  lookupKey: string,
  slug: string,
  aliased?: string,
  legacyMeta?: ItemMeta
): string[] {
  if (legacyMeta?.recipe && legacyMeta.recipe.length === 2) {
    return legacyMeta.recipe.map((compName) => {
      const compId = COMPONENT_NAME_TO_ID[compName];
      return compId ? `TFT_Item_${compId}` : compName;
    });
  }
  const fallbackRecipe =
    CRAFTABLE_COMPOSITION_FALLBACK[lookupKey] ||
    (slug ? CRAFTABLE_COMPOSITION_FALLBACK[slug] : undefined) ||
    (aliased ? CRAFTABLE_COMPOSITION_FALLBACK[aliased] : undefined);
  return fallbackRecipe ? [...fallbackRecipe] : [];
}

function inferItemCategory(
  entity: StaticEntity,
  resolvedComposition?: string[],
  legacyMeta?: ItemMeta,
  legacyBaseComp?: BaseComponent
): ItemCategory {
  if (entity.set_id.toUpperCase().includes('19') && isSet19SpecialItem(entity.id, entity.name, entity.name_en || entity.mechanics?.name_en)) return 'special';
  if (entity.mechanics?.category) return entity.mechanics.category;
  const idLower = entity.id.toLowerCase();
  const slug = normalizeEntitySlug(entity.id, 'item');
  const comp = resolvedComposition ?? entity.mechanics?.composition ?? [];
  if (legacyBaseComp || idLower.startsWith('da_component_') || BASE_COMPONENT_SLUGS.has(slug)) {
    return 'component';
  }
  if (
    legacyMeta?.category === 'emblem' ||
    idLower.includes('emblem') ||
    entity.name.toLowerCase().startsWith('ấn ')
  ) {
    return 'emblem';
  }
  if (idLower.includes('radiant') || entity.name.toLowerCase().includes('ánh sáng')) {
    return 'radiant';
  }
  if (
    legacyMeta?.category === 'artifact' ||
    idLower.includes('artifact') ||
    idLower.includes('ornn') ||
    idLower.includes('shimmerscale')
  ) {
    return 'artifact';
  }
  if (comp.length === 2 || legacyMeta?.category === 'standard') {
    return 'craftable';
  }
  return 'support';
}

function registerUnitKeys(map: Map<string, ResolvedUnit>, unit: ResolvedUnit): void {
  map.set(unit.id, unit);
  map.set(unit.id.toLowerCase(), unit);
  const slug = normalizeEntitySlug(unit.id, 'unit');
  if (slug) map.set(slug, unit);
  if (unit.nameVi) {
    map.set(unit.nameVi.toLowerCase(), unit);
    const viSlug = foldUnicode(unit.nameVi.toLowerCase()).replace(/[^a-z0-9]/g, '');
    if (viSlug && !map.has(viSlug)) map.set(viSlug, unit);
  }
  if (unit.nameEn) {
    map.set(unit.nameEn.toLowerCase(), unit);
    const enSlug = foldUnicode(unit.nameEn.toLowerCase()).replace(/[^a-z0-9]/g, '');
    if (enSlug) map.set(enSlug, unit);
  }
}

function registerTraitKeys(map: Map<string, ResolvedTrait>, trait: ResolvedTrait): void {
  map.set(trait.id, trait);
  map.set(trait.id.toLowerCase(), trait);
  const slug = normalizeEntitySlug(trait.id, 'trait');
  if (slug) map.set(slug, trait);
  if (trait.nameVi) {
    map.set(trait.nameVi.toLowerCase(), trait);
    const viSlug = foldUnicode(trait.nameVi.toLowerCase()).replace(/[^a-z0-9]/g, '');
    if (viSlug) map.set(viSlug, trait);
  }
  if (trait.nameEn) {
    map.set(trait.nameEn.toLowerCase(), trait);
    const enSlug = foldUnicode(trait.nameEn.toLowerCase()).replace(/[^a-z0-9]/g, '');
    if (enSlug) map.set(enSlug, trait);
  }
}

function registerItemKeys(map: Map<string, ResolvedItem>, item: ResolvedItem): void {
  map.set(item.id, item);
  map.set(item.id.toLowerCase(), item);
  const slug = normalizeEntitySlug(item.id, 'item');
  if (slug) map.set(slug, item);
  const normKey = normalizeItemKey(item.id);
  if (normKey && !map.has(normKey)) map.set(normKey, item);
  if (item.nameVi) {
    map.set(item.nameVi.toLowerCase(), item);
    const viSlug = foldUnicode(item.nameVi.toLowerCase()).replace(/[^a-z0-9]/g, '');
    if (viSlug && !map.has(viSlug)) map.set(viSlug, item);
  }
  if (item.nameEn) {
    map.set(item.nameEn.toLowerCase(), item);
    const enSlug = foldUnicode(item.nameEn.toLowerCase()).replace(/[^a-z0-9]/g, '');
    if (enSlug && !map.has(enSlug)) map.set(enSlug, item);
  }
  if (item.iconUrl) {
    map.set(item.iconUrl, item);
    map.set(item.iconUrl.toLowerCase(), item);
    const iconKey = normalizeItemKey(item.iconUrl);
    if (iconKey) {
      if (!map.has(`__icon__:${iconKey}`)) map.set(`__icon__:${iconKey}`, item);
      if (!map.has(iconKey) && !CANONICAL_HEXCORE_ICONS[iconKey] && !ITEM_NAMES_VI[iconKey]) {
        map.set(iconKey, item);
      }
    }
  }
}

function registerAugmentKeys(map: Map<string, ResolvedAugment>, aug: ResolvedAugment): void {
  map.set(aug.id, aug);
  map.set(aug.id.toLowerCase(), aug);
  const slug = normalizeEntitySlug(aug.id, 'augment');
  if (slug) map.set(slug, aug);
  if (aug.nameVi) {
    map.set(aug.nameVi.toLowerCase(), aug);
    const viSlug = foldUnicode(aug.nameVi.toLowerCase()).replace(/[^a-z0-9]/g, '');
    if (viSlug && !map.has(viSlug)) map.set(viSlug, aug);
  }
  if (aug.nameEn) {
    map.set(aug.nameEn.toLowerCase(), aug);
    const enSlug = foldUnicode(aug.nameEn.toLowerCase()).replace(/[^a-z0-9]/g, '');
    if (enSlug && !map.has(enSlug)) map.set(enSlug, aug);
  }
}

/**
 * Builds (or returns WeakMap-memoized) O(1) lookup maps for Units, Traits, Items, and Augments.
 */
export function createEntityResolverIndex(
  entities?: StaticEntity[],
  activeSetId: string = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19'
): EntityResolverIndex {
  if (!entities || entities.length === 0) {
    const cachedEmpty = DEFAULT_EMPTY_INDEX_MAP.get(activeSetId);
    if (cachedEmpty) {
      return cachedEmpty;
    }
  } else {
    const bySet = INDEX_WEAK_CACHE.get(entities);
    const cached = bySet?.get(activeSetId);
    if (cached) return cached;
  }

  const units = new Map<string, ResolvedUnit>();
  const traits = new Map<string, ResolvedTrait>();
  const items = new Map<string, ResolvedItem>();
  const augments = new Map<string, ResolvedAugment>();

  const seedUnitBySlug = new Map<string, SeedUnitDef>();
  const seedTraitBySlug = new Map<string, SeedTraitDef>();

  // 1. Seed verified Set 18 catalog as baseline
  if (activeSetId.toUpperCase().includes('18')) {
    for (const u of VERIFIED_SET18_UNITS) {
      seedUnitBySlug.set(normalizeEntitySlug(u.id, 'unit'), u);
      const seedEntity: StaticEntity = {
        id: u.id,
        set_id: activeSetId,
        entity_type: 'champion',
        name: u.vi,
        name_en: u.en,
        icon_url: u.icon,
        cost: u.cost,
        traits: u.traitsVi,
        stats: {},
        mechanics: {
          type: 'standard',
          name_en: u.en,
          traits_en: u.traitsEn,
        },
      };
      registerUnitKeys(units, {
        id: u.id,
        name: u.vi,
        nameVi: u.vi,
        nameEn: u.en,
        cost: u.cost,
        iconUrl: u.icon,
        traits: u.traitsVi,
        traitsVi: u.traitsVi,
        traitsEn: u.traitsEn,
        entity: seedEntity,
      });
    }

    for (const tr of VERIFIED_SET18_TRAITS) {
      seedTraitBySlug.set(normalizeEntitySlug(tr.id, 'trait'), tr);
      const seedEntity: StaticEntity = {
        id: tr.id,
        set_id: activeSetId,
        entity_type: 'trait',
        name: tr.vi,
        name_en: tr.en,
        icon_url: tr.icon,
        cost: 0,
        traits: [tr.vi],
        stats: {},
        mechanics: {
          type: 'standard',
          name_en: tr.en,
        },
      };
      registerTraitKeys(traits, {
        id: tr.id,
        name: tr.vi,
        nameVi: tr.vi,
        nameEn: tr.en,
        iconUrl: tr.icon,
        isUnique: tr.isUnique,
        entity: seedEntity,
      });
    }
  }

  // 1b. Seed verified Set 19 catalog as baseline (Nhạc Hội Muôn Màu / Prismatic Tour)
  if (activeSetId.toUpperCase().includes('19')) {
    for (const u of SET19_CHAMPIONS) {
      seedUnitBySlug.set(normalizeEntitySlug(u.id, 'unit'), {
        id: u.id,
        vi: u.name,
        en: u.nameEn,
        cost: u.cost as ChampionCost,
        icon: u.icon,
        traitsVi: u.traits,
        traitsEn: u.traitsEn,
      } as SeedUnitDef);
      const seedStats = u.stats
        ? {
            hp: u.stats.hp,
            hpByStar: u.stats.hpByStar,
            attackDamage: u.stats.attackDamage,
            adByStar: u.stats.adByStar,
            armor: u.stats.armor,
            magicResist: u.stats.magicResist,
            attackSpeed: u.stats.attackSpeed,
            range: u.stats.range,
            initialMana: u.stats.initialMana,
            maxMana: u.stats.maxMana,
            critChance: u.stats.critChance,
            critMultiplier: u.stats.critMultiplier,
            ...(u.ability
              ? {
                  ability: { ...u.ability, icon_url: u.ability.icon_url || u.icon },
                  descriptionVi: u.ability.description,
                  descriptionEn: u.ability.description_en || u.ability.description,
                }
              : {}),
          }
        : u.range !== undefined
        ? { range: u.range }
        : {};
      const abilityMechFields = u.ability
        ? {
            ability_name_en: u.ability.name_en || u.ability.name,
            desc_vi: u.ability.description,
            desc_en: u.ability.description_en || u.ability.description,
          }
        : {};
      const iconUrl = getSet19UnitArt(u.id) ?? u.icon;
      const seedEntity: StaticEntity = {
        id: u.id,
        set_id: activeSetId,
        entity_type: 'champion',
        name: u.name,
        name_en: u.nameEn,
        icon_url: iconUrl,
        cost: u.cost,
        traits: u.traits,
        stats: seedStats,
        mechanics: u.isLocked
          ? {
              type: 'unlockable',
              name_en: u.nameEn,
              traits_en: u.traitsEn,
              ...abilityMechFields,
              isLocked: true,
              unlockCategory: u.unlockCategory,
              unlockCondition_vi: u.unlockCondition_vi,
              unlockCondition_en: u.unlockCondition_en,
              slotsRequired: u.slotsRequired,
            }
          : {
              type: 'standard',
              name_en: u.nameEn,
              traits_en: u.traitsEn,
              ...abilityMechFields,
            },
      };
      registerUnitKeys(units, {
        id: u.id,
        name: u.name,
        nameVi: u.name,
        nameEn: u.nameEn,
        cost: u.cost as ChampionCost,
        iconUrl,
        traits: u.traits,
        traitsVi: u.traits,
        traitsEn: u.traitsEn,
        entity: seedEntity,
      });
    }

    for (const tr of SET19_TRAITS) {
      const ref = SET19_TRAIT_NAMES.get(tr.id);
      const nameVi = ref?.nameVi ?? tr.name;
      const nameEn = ref?.nameEn ?? tr.nameEn;
      // no Data Dragon asset for this when officialArt returns undefined
      const traitIconUrl = officialArt('trait', tr.id) ?? tr.iconUrl;
      const traitEffects = ref?.stats.traitEffects ?? tr.traitEffects;
      seedTraitBySlug.set(normalizeEntitySlug(tr.id, 'trait'), {
        id: tr.id,
        vi: nameVi,
        en: nameEn,
        icon: traitIconUrl,
        isUnique: tr.isUnique,
      } as SeedTraitDef);
      const seedEntity: StaticEntity = {
        id: tr.id,
        set_id: activeSetId,
        entity_type: 'trait',
        name: nameVi,
        name_en: nameEn,
        icon_url: traitIconUrl,
        cost: 0,
        traits: [nameVi],
        stats: {
          descriptionVi: tr.descriptionVi,
          descriptionEn: tr.descriptionEn,
          breakpoints: tr.breakpoints,
          ...(traitEffects ? { traitEffects } : {}),
        },
        mechanics: {
          type: 'standard',
          name_en: nameEn,
          desc_vi: tr.descriptionVi,
          desc_en: tr.descriptionEn,
        },
      };
      registerTraitKeys(traits, {
        id: tr.id,
        name: nameVi,
        nameVi,
        nameEn,
        iconUrl: traitIconUrl,
        isUnique: tr.isUnique,
        entity: seedEntity,
      });
    }

    // 1b-classic. Seed verified classic TFT core augments so curated guides resolve CDragon icons
    for (const classic of CLASSIC_AUGMENT_FALLBACKS) {
      const seedClassicEntity: StaticEntity = {
        id: classic.id,
        set_id: activeSetId,
        entity_type: 'augment',
        name: classic.nameVi,
        name_en: classic.nameEn,
        icon_url: classic.iconUrl,
        cost: 0,
        traits: [],
        stats: {
          descriptionVi: classic.descVi,
          descriptionEn: classic.descEn,
        },
        mechanics: {
          type: 'standard',
          name_en: classic.nameEn,
          desc_vi: classic.descVi,
          desc_en: classic.descEn,
          rarity: classic.rarity,
          stage_tags: [classic.rarity],
        },
      };
      const resolvedClassic: ResolvedAugment = {
        id: classic.id,
        name: classic.nameVi,
        nameVi: classic.nameVi,
        nameEn: classic.nameEn,
        description: classic.descVi,
        descVi: classic.descVi,
        descEn: classic.descEn,
        iconUrl: classic.iconUrl,
        stageTags: [classic.rarity],
        entity: seedClassicEntity,
      };
      registerAugmentKeys(augments, resolvedClassic);
      for (const aliasVi of classic.aliasesVi ?? []) {
        const aliasLower = aliasVi.toLowerCase();
        if (!augments.has(aliasLower)) augments.set(aliasLower, resolvedClassic);
        const aliasSlug = foldUnicode(aliasLower).replace(/[^a-z0-9]/g, '');
        if (aliasSlug && !augments.has(aliasSlug)) augments.set(aliasSlug, resolvedClassic);
      }
    }

    // 1c. Seed Set 19 Augments (Prismatic Quests, 6 Hero Augments, Key Set 19 Augments) & Set 19 Emblems
    for (const caug of PATCHED_SET19_CATALOG_AUGMENTS) {
      const descVi = caug.mechanics.desc_vi || caug.stats.descriptionVi || '';
      const descEn = caug.mechanics.desc_en || caug.stats.descriptionEn || descVi;
      // no Data Dragon asset for this when officialArt returns undefined
      const augIconUrl = officialArt('augment', caug.id) ?? caug.icon_url;
      registerAugmentKeys(augments, {
        id: caug.id,
        name: caug.name,
        nameVi: caug.name,
        nameEn: caug.name_en || caug.name,
        description: descVi,
        descVi,
        descEn,
        iconUrl: augIconUrl,
        stageTags: caug.mechanics.stage_tags || [],
        entity: {
          ...caug,
          icon_url: augIconUrl,
          stats: { ...caug.stats, descriptionVi: descVi, descriptionEn: descEn },
          mechanics: { ...caug.mechanics, desc_vi: descVi, desc_en: descEn },
        },
      });
    }

    for (const aug of SET19_AUGMENTS) {
      // no Data Dragon asset for this when officialArt returns undefined
      const augIconUrl = officialArt('augment', aug.id) ?? aug.iconUrl;
      const seedAugEntity: StaticEntity = {
        id: aug.id,
        set_id: activeSetId,
        entity_type: 'augment',
        name: aug.name,
        name_en: aug.nameEn,
        icon_url: augIconUrl,
        cost: 0,
        traits: [],
        stats: {
          descriptionVi: aug.descriptionVi,
          descriptionEn: aug.descriptionEn,
        },
        mechanics: {
          type: 'standard',
          name_en: aug.nameEn,
          desc_vi: aug.descriptionVi,
          desc_en: aug.descriptionEn,
          rarity: aug.tier,
          stage_tags: [aug.tier],
          ...(aug.isPrismaticQuest ? { is_prismatic_quest: true, isPrismaticQuest: true } : {}),
          ...(aug.isHeroAugment ? { is_hero_augment: true, isHeroAugment: true } : {}),
        },
      };
      registerAugmentKeys(augments, {
        id: aug.id,
        name: aug.name,
        nameVi: aug.name,
        nameEn: aug.nameEn,
        description: aug.descriptionVi,
        descVi: aug.descriptionVi,
        descEn: aug.descriptionEn,
        iconUrl: augIconUrl,
        stageTags: [aug.tier],
        entity: seedAugEntity,
      });
    }

    for (const emb of SET19_EMBLEMS) {
      const embStats = extractFallbackStatBonuses(emb.descriptionVi);
      const seedEmbEntity: StaticEntity = {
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
          ...(embStats.length > 0 ? { statBonuses: embStats } : {}),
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
      };
      registerItemKeys(items, {
        id: emb.id,
        name: emb.name,
        nameVi: emb.name,
        nameEn: emb.nameEn,
        description: emb.descriptionVi,
        descVi: emb.descriptionVi,
        descEn: emb.descriptionEn,
        iconUrl: emb.iconUrl,
        category: 'emblem',
        composition: emb.composition,
        entity: seedEmbEntity,
      });
    }
  }

  // 2. Overlay live Supabase `static_entities` rows
  if (entities && entities.length > 0) {
    for (const ent of entities) {
      if (!ent || !ent.id) continue;

      if (ent.entity_type === 'champion') {
        if (isNonPlayableUnit(ent.id)) continue;
        if (/^da_(?:18_)?lux(?:18)?_(?!base$)/i.test(ent.id)) continue;
        if (ent.cost < 1 || ent.cost > 7 || !Array.isArray(ent.traits) || ent.traits.length === 0) {
          continue;
        }
        const slug = normalizeEntitySlug(ent.id, 'unit');
        const seed = seedUnitBySlug.get(slug);
        const isSet19 = activeSetId.toUpperCase().includes('19');
        const gtChamp = isSet19
          ? SET19_CHAMPION_BY_ID.get(ent.id.toLowerCase()) ??
            (slug ? SET19_CHAMPION_BY_SLUG.get(slug) : undefined)
          : undefined;
        const nameVi = (isSet19 && gtChamp?.name) || ent.name?.trim() || seed?.vi || ent.id;
        const nameEn =
          (isSet19 && gtChamp?.nameEn) ||
          ent.name_en?.trim() ||
          ent.mechanics?.name_en?.trim() ||
          seed?.en ||
          nameVi;
        const traitsVi = ent.traits.length > 0 ? ent.traits : seed?.traitsVi || [];
        const traitsEn = ent.mechanics?.traits_en || seed?.traitsEn || traitsVi;
        // no Data Dragon asset for this if officialArt/getSet19UnitArt fallback returns local asset
        const iconUrl =
          (isSet19 ? officialArt('champion', gtChamp?.id ?? ent.id) : undefined) ??
          getSet19UnitArt(gtChamp?.id) ??
          (ent.icon_url && !ent.icon_url.includes('placeholder') && !ent.icon_url.includes('{')
            ? ent.icon_url
            : seed?.icon || ent.icon_url);

        const isLegacyPlaceholderStats = Boolean(
          gtChamp?.stats &&
            !ent.stats?.ability &&
            ent.stats?.armor === 35 &&
            ent.stats?.magicResist === 35 &&
            ent.stats?.attackSpeed === 0.75 &&
            ent.stats?.initialMana === 20 &&
            ent.stats?.maxMana === 80
        );
        const mergedStats = gtChamp
          ? {
              ...(isLegacyPlaceholderStats ? {} : ent.stats ?? {}),
              ...(gtChamp.stats ?? {}),
              range: gtChamp.stats?.range ?? gtChamp.range ?? ent.stats?.range ?? 1,
              ability: gtChamp.ability
                ? {
                    ...gtChamp.ability,
                    // no Data Dragon asset for this (ability icon keeps local/CDragon or champ icon)
                    icon_url: gtChamp.ability.icon_url || iconUrl,
                  }
                : ent.stats?.ability,
              descriptionVi:
                gtChamp.ability?.description ??
                ent.stats?.descriptionVi ??
                ent.mechanics?.desc_vi,
              descriptionEn:
                gtChamp.ability?.description_en ??
                gtChamp.ability?.description ??
                ent.stats?.descriptionEn ??
                ent.mechanics?.desc_en,
            }
          : ent.stats;
        const gtAbilityMechFields = gtChamp?.ability
          ? {
              ability_name_en:
                gtChamp.ability.name_en ||
                ent.mechanics?.ability_name_en ||
                gtChamp.ability.name,
              desc_vi: gtChamp.ability.description || ent.mechanics?.desc_vi,
              desc_en:
                gtChamp.ability.description_en ||
                gtChamp.ability.description ||
                ent.mechanics?.desc_en,
            }
          : {};
        const mergedMechanics = gtChamp
          ? reconcileSet19ChampionMechanics(gtChamp, {
              ...ent.mechanics,
              ...gtAbilityMechFields,
            })
          : ent.mechanics;
        const resolvedCost = (
          isSet19 && gtChamp?.cost ? gtChamp.cost : ent.cost || seed?.cost || 1
        ) as ChampionCost;
        const mergedEntity: StaticEntity = gtChamp
          ? {
              ...ent,
              cost: resolvedCost,
              name: nameVi,
              name_en: nameEn,
              icon_url: iconUrl,
              stats: mergedStats,
              mechanics: mergedMechanics,
            }
          : ent;

        registerUnitKeys(units, {
          id: ent.id,
          name: nameVi,
          nameVi,
          nameEn,
          cost: resolvedCost,
          iconUrl,
          traits: traitsVi,
          traitsVi,
          traitsEn,
          entity: mergedEntity,
        });
      } else if (ent.entity_type === 'trait') {
        const slug = normalizeEntitySlug(ent.id, 'trait');
        const seed = seedTraitBySlug.get(slug);
        const canonical = activeSetId.toUpperCase() === 'TFT19' ? seed : undefined;
        const nameVi = canonical?.vi || ent.name?.trim() || seed?.vi || '';
        if (!nameVi || /^(?:da_|tft)/i.test(nameVi) || /uniquetrait/i.test(nameVi)) {
          continue;
        }
        const nameEn =
          canonical?.en ||
          ent.name_en?.trim() ||
          ent.mechanics?.name_en?.trim() ||
          seed?.en ||
          nameVi;
        const gtTrait = canonical
          ? SET19_TRAIT_BY_ID.get(canonical.id.toLowerCase())
          : undefined;
        const catalogTrait = canonical ? SET19_TRAIT_NAMES.get(canonical.id) : undefined;
        const bps = gtTrait?.breakpoints ?? ent.stats?.breakpoints ?? [];
        const isUnique =
          seed !== undefined
            ? seed.isUnique
            : (bps.length === 1 && bps[0] === 1) || /uniquetrait/i.test(ent.id);
        const traitIconUrl =
          (activeSetId.toUpperCase().includes('19')
            ? officialArt('trait', canonical?.id ?? ent.id) ?? seed?.icon
            : undefined) ??
          (ent.icon_url && !ent.icon_url.includes('placeholder')
            ? ent.icon_url
            : seed?.icon || ent.icon_url);
        const patchedTraitEntity: StaticEntity = canonical
          ? {
              ...ent,
              name: nameVi,
              name_en: nameEn,
              icon_url: traitIconUrl,
              stats: {
                ...ent.stats,
                breakpoints: bps,
                ...(catalogTrait?.stats.traitEffects ?? gtTrait?.traitEffects
                  ? { traitEffects: catalogTrait?.stats.traitEffects ?? gtTrait?.traitEffects }
                  : {}),
                descriptionVi:
                  gtTrait?.descriptionVi || ent.stats?.descriptionVi || ent.mechanics?.desc_vi,
                descriptionEn:
                  gtTrait?.descriptionEn || ent.stats?.descriptionEn || ent.mechanics?.desc_en,
              },
              mechanics: {
                ...ent.mechanics,
                name_en: nameEn,
                desc_vi:
                  gtTrait?.descriptionVi || ent.mechanics?.desc_vi || ent.stats?.descriptionVi,
                desc_en:
                  gtTrait?.descriptionEn || ent.mechanics?.desc_en || ent.stats?.descriptionEn,
              },
            }
          : ent;

        registerTraitKeys(traits, {
          id: ent.id,
          name: nameVi,
          nameVi,
          nameEn,
          iconUrl: traitIconUrl,
          isUnique,
          entity: patchedTraitEntity,
        });
      } else if (ent.entity_type === 'item') {
        if (activeSetId.toUpperCase() === 'TFT19') continue;
        const nameVi = ent.name?.trim();
        if (!nameVi || nameVi === 'null') continue;
        const cleanKey = normalizeItemKey(ent.id);
        const itemSlug = normalizeEntitySlug(ent.id, 'item');
        const lookupKey = cleanKey || itemSlug;
        const aliased = ITEM_ALIASES[lookupKey] || ITEM_ALIASES[itemSlug];
        const legacyBaseComp =
          (lookupKey ? LEGACY_BASE_COMPONENT_BY_SLUG.get(lookupKey) : undefined) ??
          (itemSlug ? LEGACY_BASE_COMPONENT_BY_SLUG.get(itemSlug) : undefined) ??
          (aliased ? LEGACY_BASE_COMPONENT_BY_SLUG.get(aliased) : undefined);
        const legacyMeta =
          (lookupKey ? LEGACY_ITEM_BY_KEY.get(lookupKey) : undefined) ??
          (itemSlug ? LEGACY_ITEM_BY_KEY.get(itemSlug) : undefined) ??
          (aliased ? LEGACY_ITEM_BY_KEY.get(aliased) : undefined);
        const legacyMetaKey = legacyMeta ? normalizeItemKey(legacyMeta.id) : '';
        const legacyBaseSlug = legacyBaseComp ? normalizeEntitySlug(legacyBaseComp.id, 'item') : '';

        const isSet19 = activeSetId.toUpperCase().includes('19');
        const reworked = isSet19
          ? SET19_REWORKED_ITEMS[ent.id] ??
            SET19_REWORKED_BY_NORM.get(lookupKey) ??
            (aliased ? SET19_REWORKED_BY_NORM.get(aliased) : undefined)
          : undefined;
        const fallbackEn =
          ITEM_EN_FALLBACK_BY_KEY[lookupKey] ||
          (itemSlug ? ITEM_EN_FALLBACK_BY_KEY[itemSlug] : undefined) ||
          (aliased ? ITEM_EN_FALLBACK_BY_KEY[aliased] : undefined) ||
          (legacyMetaKey ? ITEM_EN_FALLBACK_BY_KEY[legacyMetaKey] : undefined);

        const set19Emblem = isSet19
          ? SET19_EMBLEM_BY_NORM.get(lookupKey) ??
            (itemSlug ? SET19_EMBLEM_BY_NORM.get(itemSlug) : undefined) ??
            (aliased ? SET19_EMBLEM_BY_NORM.get(aliased) : undefined)
          : undefined;
        const resolvedNameVi = reworked?.nameVi || set19Emblem?.name || nameVi;
        const nameEn =
          reworked?.nameEn ||
          ent.name_en?.trim() ||
          ent.mechanics?.name_en?.trim() ||
          fallbackEn?.nameEn ||
          resolveItemNameEn(lookupKey, itemSlug, aliased, legacyMetaKey, legacyBaseSlug) ||
          resolvedNameVi;
        const descVi =
          reworked?.descriptionVi ||
          ent.mechanics?.desc_vi ||
          ent.stats?.descriptionVi ||
          legacyMeta?.description ||
          legacyBaseComp?.description ||
          '';
        const descEn =
          reworked?.descriptionEn ||
          ent.mechanics?.desc_en ||
          ent.stats?.descriptionEn ||
          fallbackEn?.descEn ||
          descVi;

        const dbComposition = Array.isArray(ent.mechanics?.composition)
          ? ent.mechanics.composition
          : [];
        const dbCategory = ent.mechanics?.category;
        const canDeriveComposition =
          !dbCategory || dbCategory === 'craftable' || dbCategory === 'emblem';
        const composition =
          dbComposition.length > 0
            ? dbComposition
            : canDeriveComposition
              ? resolveFallbackItemComposition(lookupKey, itemSlug, aliased, legacyMeta)
              : [];
        const category = inferItemCategory(ent, composition, legacyMeta, legacyBaseComp);
        const emblemVis =
          isSet19 &&
          (category === 'emblem' || isProxySet18EmblemUrl(ent.icon_url))
            ? getSet19EmblemVisual(ent.id, resolvedNameVi)
            : null;
        const safeIconUrl = reworked?.iconUrl
          ? reworked.iconUrl
          : emblemVis
          ? emblemVis.iconUrl
          : isProxySet18EmblemUrl(ent.icon_url) && isSet19
            ? ''
            : ent.icon_url;

        const statBonuses = resolveBackfilledStatBonuses({
          existing: ent.stats?.statBonuses,
          reworked,
          legacyMeta,
          legacyBaseComp,
          descVi,
          lookupKey,
          aliased,
          emblemDescVi: emblemVis?.emblemDef.descriptionVi,
        });

        const enrichedEntity: StaticEntity = {
          ...ent,
          name: resolvedNameVi,
          name_en: nameEn,
          icon_url: safeIconUrl,
          stats: {
            ...ent.stats,
            descriptionVi: descVi || ent.stats?.descriptionVi,
            descriptionEn: descEn || ent.stats?.descriptionEn,
            ...(statBonuses.length > 0 ? { statBonuses } : {}),
          },
          mechanics: {
            ...ent.mechanics,
            name_en: nameEn,
            desc_vi: descVi || ent.mechanics?.desc_vi,
            desc_en: descEn || ent.mechanics?.desc_en,
            category,
            composition,
          },
        };

        registerItemKeys(items, {
          id: ent.id,
          name: resolvedNameVi,
          nameVi: resolvedNameVi,
          nameEn,
          description: descVi,
          descVi,
          descEn,
          iconUrl: safeIconUrl,
          category,
          composition,
          entity: enrichedEntity,
        });
      } else if (ent.entity_type === 'augment') {
        const isSet19 = activeSetId.toUpperCase().includes('19');
        const patchedCatAug = isSet19
          ? SET19_CATALOG_AUGMENT_BY_ID.get(ent.id.toLowerCase())
          : undefined;
        const nameVi = (patchedCatAug?.name || ent.name)?.trim();
        if (!nameVi || nameVi === 'null') continue;
        const nameEn =
          patchedCatAug?.name_en?.trim() ||
          ent.name_en?.trim() ||
          ent.mechanics?.name_en?.trim() ||
          nameVi;
        const descVi =
          patchedCatAug?.mechanics.desc_vi ||
          patchedCatAug?.stats.descriptionVi ||
          ent.mechanics?.desc_vi ||
          ent.stats?.descriptionVi ||
          '';
        const descEn =
          patchedCatAug?.mechanics.desc_en ||
          patchedCatAug?.stats.descriptionEn ||
          ent.mechanics?.desc_en ||
          ent.stats?.descriptionEn ||
          descVi;
        const stageTags = patchedCatAug?.mechanics.stage_tags || ent.mechanics?.stage_tags || [];
        // no Data Dragon asset for this when officialArt returns undefined
        const iconUrl =
          (isSet19 ? officialArt('augment', ent.id) : undefined) ??
          patchedCatAug?.icon_url ??
          ent.icon_url;
        const mergedAugEntity: StaticEntity = patchedCatAug
          ? {
              ...ent,
              name: nameVi,
              name_en: nameEn,
              icon_url: iconUrl,
              stats: { ...ent.stats, descriptionVi: descVi, descriptionEn: descEn },
              mechanics: { ...ent.mechanics, desc_vi: descVi, desc_en: descEn },
            }
          : { ...ent, icon_url: iconUrl };

        registerAugmentKeys(augments, {
          id: ent.id,
          name: nameVi,
          nameVi,
          nameEn,
          description: descVi,
          descVi,
          descEn,
          iconUrl,
          stageTags,
          entity: mergedAugEntity,
        });
      }
    }
  }

  if (activeSetId.toUpperCase() === 'TFT19') {
    items.clear();
    for (const entity of equipmentForSet(activeSetId, entities ?? [])) {
      const nameEn = entity.name_en || entity.name;
      const descVi = entity.mechanics.desc_vi || entity.stats.descriptionVi || '';
      const descEn = entity.mechanics.desc_en || entity.stats.descriptionEn || descVi;
      registerItemKeys(items, {
        id: entity.id, name: entity.name, nameVi: entity.name, nameEn,
        description: descVi, descVi, descEn, iconUrl: entity.icon_url,
        category: entity.mechanics.category ?? 'special',
        composition: entity.mechanics.composition ?? [], entity,
      });
    }
  }

  const built: EntityResolverIndex = {
    activeSetId,
    units,
    traits,
    items,
    augments,
  };

  if (!entities || entities.length === 0) {
    DEFAULT_EMPTY_INDEX_MAP.set(activeSetId, built);
  } else {
    let bySet = INDEX_WEAK_CACHE.get(entities);
    if (!bySet) {
      bySet = new Map<string, EntityResolverIndex>();
      INDEX_WEAK_CACHE.set(entities, bySet);
    }
    bySet.set(activeSetId, built);
  }

  return built;
}

// ============================================================================
// 5. LOCALIZED O(1) ENTITY RESOLVERS
// ============================================================================

function getIndex(options?: ResolveOptions): EntityResolverIndex {
  if (options?.index) return options.index;
  return createEntityResolverIndex(options?.entities, options?.activeSetId);
}

/**
 * Resolves a champion/unit ID, Riot Match-v1 `character_id`, or name in O(1).
 * Returns `null` for PvE dummies, neutral monsters (`TFT_Krug`), summons, or anvils.
 */
export function resolveUnit(
  rawSlug: string,
  options?: ResolveOptions
): ResolvedUnit | null {
  if (!rawSlug || typeof rawSlug !== 'string') return null;
  if (isNonPlayableUnit(rawSlug)) return null;

  const lang: SupportedLanguage = options?.lang ?? 'vi';
  const index = getIndex(options);
  const trimmed = rawSlug.trim();
  const lower = trimmed.toLowerCase();
  const slug = normalizeEntitySlug(trimmed, 'unit');

  const hit =
    index.units.get(trimmed) ??
    index.units.get(lower) ??
    (slug ? index.units.get(slug) : undefined);

  if (!hit) return null;

  return {
    ...hit,
    name: lang === 'en' ? hit.nameEn : hit.nameVi,
    traits: lang === 'en' ? hit.traitsEn : hit.traitsVi,
  };
}

/**
 * Resolves a trait ID, Riot Match-v1 `traits[].name` (`DA_Riftbeast18`, `Greenfather`), or localized name in O(1).
 * Filters out hidden/internal dummy hooks. Pass `excludeUniqueTraits: true` to skip 1-unit personal traits.
 */
export function resolveTrait(
  rawSlug: string,
  options?: ResolveTraitOptions
): ResolvedTrait | null {
  if (!rawSlug || typeof rawSlug !== 'string') return null;

  const lang: SupportedLanguage = options?.lang ?? 'vi';
  const index = getIndex(options);
  const trimmed = rawSlug.trim();
  const lower = trimmed.toLowerCase();
  const slug = normalizeEntitySlug(trimmed, 'trait');

  const hit =
    index.traits.get(trimmed) ??
    index.traits.get(lower) ??
    (slug ? index.traits.get(slug) : undefined);

  if (!hit) return null;
  if (options?.excludeUniqueTraits && hit.isUnique) return null;

  return {
    ...hit,
    name: lang === 'en' ? hit.nameEn : hit.nameVi,
  };
}

/**
 * Resolves an item ID (`DA_InfinityEdge`, `TFT_Item_InfinityEdge`, `DA_18_EmblemLunar`), URL, or name in O(1).
 */
export function resolveItem(
  rawSlug: string,
  options?: ResolveOptions
): ResolvedItem | null {
  if (!rawSlug || typeof rawSlug !== 'string') return null;

  const lang: SupportedLanguage = options?.lang ?? 'vi';
  const index = getIndex(options);
  const trimmed = rawSlug.trim();
  const lower = trimmed.toLowerCase();
  const slug = normalizeEntitySlug(trimmed, 'item');
  const normKey = normalizeItemKey(trimmed);
  if (index.activeSetId.toUpperCase() === 'TFT19') {
    const catalogItem = findSetEquipment(index.activeSetId, trimmed);
    const item = catalogItem ? index.items.get(catalogItem.id) :
      index.items.get(trimmed) ?? index.items.get(lower);
    return item ? {
      ...item,
      name: lang === 'en' ? item.nameEn : item.nameVi,
      description: lang === 'en' ? item.descEn : item.descVi,
    } : null;
  }
  const aliased = ITEM_ALIASES[normKey] || ITEM_ALIASES[slug];

  const isUrlOrFilename = trimmed.includes('/') || /\.(png|dds|tex)$/i.test(trimmed);
  const hit =
    index.items.get(trimmed) ??
    index.items.get(lower) ??
    (slug ? index.items.get(slug) : undefined) ??
    (normKey ? index.items.get(normKey) : undefined) ??
    (aliased ? index.items.get(aliased) : undefined) ??
    (isUrlOrFilename && normKey ? index.items.get(`__icon__:${normKey}`) : undefined);

  if (hit) {
    return {
      ...hit,
      name: lang === 'en' ? hit.nameEn : hit.nameVi,
      description: lang === 'en' ? hit.descEn : hit.descVi,
    };
  }

  // Fallback to canonical hexcore dictionary + legacy item catalog when index has no DB items loaded
  const lookupKey = normKey || slug;
  const legacyBaseComp =
    (lookupKey ? LEGACY_BASE_COMPONENT_BY_SLUG.get(lookupKey) : undefined) ??
    (slug ? LEGACY_BASE_COMPONENT_BY_SLUG.get(slug) : undefined) ??
    (aliased ? LEGACY_BASE_COMPONENT_BY_SLUG.get(aliased) : undefined);

  const rawLegacyMeta =
    (lookupKey ? LEGACY_ITEM_BY_KEY.get(lookupKey) : undefined) ??
    (slug ? LEGACY_ITEM_BY_KEY.get(slug) : undefined) ??
    (normKey ? LEGACY_ITEM_BY_KEY.get(normKey) : undefined) ??
    (aliased ? LEGACY_ITEM_BY_KEY.get(aliased) : undefined);

  const isSet19Index = index.activeSetId.toUpperCase().includes('19');
  const legacyMeta =
    isSet19Index && rawLegacyMeta && /^(?:da_18_|tft18_)/i.test(rawLegacyMeta.id)
      ? undefined
      : rawLegacyMeta;

  const canonicalUrl =
    CANONICAL_FULL_ICON_URLS[lookupKey] ||
    (slug ? CANONICAL_FULL_ICON_URLS[slug] : undefined) ||
    (aliased ? CANONICAL_FULL_ICON_URLS[aliased] : undefined);
  const canonicalFile =
    CANONICAL_HEXCORE_ICONS[lookupKey] ||
    (slug ? CANONICAL_HEXCORE_ICONS[slug] : undefined) ||
    (aliased ? CANONICAL_HEXCORE_ICONS[aliased] : undefined);

  if (!canonicalUrl && !canonicalFile && !legacyBaseComp && !legacyMeta) return null;

  const legacyBaseSlug = legacyBaseComp ? normalizeEntitySlug(legacyBaseComp.id, 'item') : '';
  const legacyMetaKey = legacyMeta ? normalizeItemKey(legacyMeta.id) : '';
  const reworked = isSet19Index
    ? SET19_REWORKED_ITEMS[trimmed] ??
      SET19_REWORKED_BY_NORM.get(lookupKey) ??
      (aliased ? SET19_REWORKED_BY_NORM.get(aliased) : undefined)
    : undefined;
  const fallbackEn =
    ITEM_EN_FALLBACK_BY_KEY[lookupKey] ||
    (slug ? ITEM_EN_FALLBACK_BY_KEY[slug] : undefined) ||
    (aliased ? ITEM_EN_FALLBACK_BY_KEY[aliased] : undefined) ||
    (legacyMetaKey ? ITEM_EN_FALLBACK_BY_KEY[legacyMetaKey] : undefined);

  const set19Emblem = isSet19Index
    ? SET19_EMBLEM_BY_NORM.get(lookupKey) ??
      (slug ? SET19_EMBLEM_BY_NORM.get(slug) : undefined) ??
      (aliased ? SET19_EMBLEM_BY_NORM.get(aliased) : undefined)
    : undefined;
  const nameVi =
    reworked?.nameVi ||
    set19Emblem?.name ||
    ITEM_NAMES_VI[lookupKey] ||
    (slug ? ITEM_NAMES_VI[slug] : undefined) ||
    (aliased ? ITEM_NAMES_VI[aliased] : undefined) ||
    legacyBaseComp?.name ||
    legacyMeta?.name ||
    trimmed;
  const nameEn =
    reworked?.nameEn ||
    fallbackEn?.nameEn ||
    resolveItemNameEn(lookupKey, slug, aliased, legacyMetaKey, legacyBaseSlug) ||
    nameVi;
  const iconUrl = reworked?.iconUrl
    ? reworked.iconUrl
    : canonicalUrl
    ? canonicalUrl
    : canonicalFile
      ? `https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/${canonicalFile}`
      : legacyBaseComp?.iconUrl || legacyMeta?.icon_url || '';

  const fallbackComposition = resolveFallbackItemComposition(
    lookupKey,
    slug,
    aliased,
    legacyMeta
  );
  const hasTwoPieceRecipe = fallbackComposition.length === 2;

  let category: ItemCategory;
  if (legacyBaseComp || BASE_COMPONENT_SLUGS.has(slug)) {
    category = 'component';
  } else if (
    legacyMeta?.category === 'emblem' ||
    lower.includes('emblem') ||
    nameVi.toLowerCase().startsWith('ấn ')
  ) {
    category = 'emblem';
  } else if (
    legacyMeta?.category === 'artifact' ||
    lower.includes('artifact') ||
    lower.includes('ornn') ||
    lower.includes('shimmerscale')
  ) {
    category = 'artifact';
  } else if (
    lower.includes('radiant') ||
    nameVi.toLowerCase().includes('ánh sáng')
  ) {
    category = 'radiant';
  } else if (hasTwoPieceRecipe || legacyMeta?.category === 'standard') {
    category = 'craftable';
  } else {
    category = 'support';
  }

  const composition: string[] =
    category === 'craftable' || category === 'emblem' ? fallbackComposition : [];

  const descVi =
    reworked?.descriptionVi ||
    legacyBaseComp?.description ||
    legacyMeta?.description ||
    '';
  const descEn = reworked?.descriptionEn || fallbackEn?.descEn || descVi;
  const statBonuses = resolveBackfilledStatBonuses({
    reworked,
    legacyMeta,
    legacyBaseComp,
    descVi,
    lookupKey,
    aliased,
  });

  const fallbackEntity: StaticEntity = {
    id: trimmed,
    set_id: index.activeSetId,
    entity_type: 'item',
    name: nameVi,
    name_en: nameEn,
    icon_url: iconUrl,
    cost: 0,
    traits: [],
    stats: {
      descriptionVi: descVi || undefined,
      descriptionEn: descEn || undefined,
      statBonuses: statBonuses.length > 0 ? statBonuses : undefined,
    },
    mechanics: {
      type: 'standard',
      name_en: nameEn,
      desc_vi: descVi || undefined,
      desc_en: descEn || undefined,
      category,
      composition,
    },
  };

  return {
    id: trimmed,
    name: lang === 'en' ? nameEn : nameVi,
    nameVi,
    nameEn,
    description: lang === 'en' ? descEn : descVi,
    descVi,
    descEn,
    iconUrl,
    category,
    composition,
    entity: fallbackEntity,
  };
}

/**
 * Resolves an augment ID (`DA_18_BigGrabBag`, `TFT_Augment_...`) or name in O(1).
 */
export function resolveAugment(
  rawSlug: string,
  options?: ResolveOptions
): ResolvedAugment | null {
  if (!rawSlug || typeof rawSlug !== 'string') return null;

  const lang: SupportedLanguage = options?.lang ?? 'vi';
  const index = getIndex(options);
  const trimmed = rawSlug.trim();
  const lower = trimmed.toLowerCase();
  const slug = normalizeEntitySlug(trimmed, 'augment');
  const foldedName = foldUnicode(lower).replace(/[^a-z0-9]/g, '');

  const hit =
    index.augments.get(trimmed) ??
    index.augments.get(lower) ??
    (slug ? index.augments.get(slug) : undefined) ??
    (foldedName ? index.augments.get(foldedName) : undefined);

  if (!hit) return null;

  return {
    ...hit,
    name: lang === 'en' ? hit.nameEn : hit.nameVi,
    description: lang === 'en' ? hit.descEn : hit.descVi,
  };
}

export interface AugmentDedupMeta {
  id: string;
  nameEn?: string;
  nameVi?: string;
  tier?: string | null;
}

export function getAugmentIdPriority(id: string): number {
  const lower = (id || '').toLowerCase();
  if (/_set\d+$/i.test(lower) || /_pairs$/i.test(lower)) return 0;
  if (lower.startsWith('tft19_')) return 4;
  if (lower.startsWith('tft10_')) return 3;
  if (lower.startsWith('tft_')) return 2;
  return 1;
}

export function normalizeAugmentApiName(id: string): string {
  const norm = (id || '')
    .trim()
    .toLowerCase()
    .replace(/_set\d+$/i, '')
    .replace(/_pairs$/i, '');
  if (norm === 'tft_augment_parentingfordummies') return 'tft10_augment_scapegoat';
  if (norm === 'tft_augment_thebaronslair') return 'tft19_augment_hangobaron';
  return norm;
}

/**
 * Deduplicates augment entries on normalized `(apiName)` and normalized `(name_en + tier)`
 * while preferring `TFT19_` > `TFT10_` > `TFT_` over `_Set7` / `_PAIRS` / legacy IDs,
 * and preserving distinct EN augments whose VI names happen to collide
 * (e.g. `Blank Slate` vs `Firesale`, `Spellblades` vs `Spellsword`).
 */
export function deduplicateAugments<T>(
  items: T[],
  getMeta: (item: T) => AugmentDedupMeta
): T[] {
  const sorted = [...items].sort((a, b) => {
    const pDiff = getAugmentIdPriority(getMeta(b).id) - getAugmentIdPriority(getMeta(a).id);
    if (pDiff !== 0) return pDiff;
    return getMeta(a).id.localeCompare(getMeta(b).id);
  });

  const seenExactIds = new Set<string>();
  const seenApiNames = new Set<string>();
  const seenNameEnTier = new Set<string>();
  const result: T[] = [];

  for (const item of sorted) {
    const meta = getMeta(item);
    const idLower = (meta.id || '').trim().toLowerCase();
    if (!idLower) continue;
    if (seenExactIds.has(idLower)) continue;

    const normApi = normalizeAugmentApiName(idLower);
    if (normApi && seenApiNames.has(normApi)) continue;

    const cleanNameEn = (meta.nameEn || meta.nameVi || '').trim().toLowerCase();
    const cleanTier = (meta.tier || '').trim().toLowerCase();
    const enTierKey = cleanNameEn ? `${cleanNameEn}::${cleanTier}` : '';
    if (enTierKey && seenNameEnTier.has(enTierKey)) continue;

    seenExactIds.add(idLower);
    if (normApi) seenApiNames.add(normApi);
    if (enTierKey) seenNameEnTier.add(enTierKey);
    result.push(item);
  }

  return result;
}

// ============================================================================
// 6. BILINGUAL STRING & COMP TITLE HELPERS
// ============================================================================

/**
 * Extracts localized display name from a `StaticEntity` for `lang: 'vi' | 'en'`.
 */
export function getLocalizedEntityName(
  entity: StaticEntity,
  lang: SupportedLanguage = 'vi'
): string {
  if (lang === 'en') {
    return entity.name_en || entity.mechanics?.name_en || entity.name;
  }
  return entity.name;
}

/**
 * Extracts localized clean description from a `StaticEntity` for `lang: 'vi' | 'en'`.
 */
export function getLocalizedEntityDescription(
  entity: StaticEntity,
  lang: SupportedLanguage = 'vi'
): string {
  if (lang === 'en') {
    return (
      entity.mechanics?.desc_en ||
      entity.stats?.descriptionEn ||
      entity.mechanics?.desc_vi ||
      entity.stats?.descriptionVi ||
      ''
    );
  }
  return (
    entity.mechanics?.desc_vi ||
    entity.stats?.descriptionVi ||
    ''
  );
}

const STYLE_RANK: Record<CompTraitInfo['style'], number> = {
  prismatic: 4,
  gold: 3,
  silver: 2,
  bronze: 1,
};

/**
 * Enriches and deduplicates `CompTraitInfo[]` in `lang: 'vi' | 'en'`, filtering out hidden dummy traits.
 */
export function enrichResolvedTraits(
  coreTraits: CompTraitInfo[],
  options?: ResolveTraitOptions
): CompTraitInfo[] {
  if (!Array.isArray(coreTraits) || coreTraits.length === 0) return [];
  const deduped = new Map<string, CompTraitInfo>();

  for (const tr of coreTraits) {
    if (!tr || tr.count <= 0) continue;
    const resolved =
      resolveTrait(tr.trait_id, options) ??
      resolveTrait(tr.name, options);
    if (!resolved) continue;

    const enriched: CompTraitInfo = {
      trait_id: resolved.id,
      name: resolved.name,
      count: tr.count,
      style: tr.style || 'bronze',
      icon_url: resolved.iconUrl || tr.icon_url,
    };

    const existing = deduped.get(resolved.id);
    if (!existing || enriched.count > existing.count) {
      deduped.set(resolved.id, enriched);
    }
  }

  return Array.from(deduped.values()).sort((a, b) => {
    const rA = STYLE_RANK[a.style] ?? 1;
    const rB = STYLE_RANK[b.style] ?? 1;
    if (rA !== rB) return rB - rA;
    return b.count - a.count;
  });
}

/**
 * Detects legacy auto-generated garbage comp names (`Krug18 Carry`, `Nidalee18_AP Carry`, `Ẩn Danh`, raw API tokens)
 * so genuine Admin-curated titles are preserved while machine-generated garbage is cleanly upgraded.
 */
export function isGarbageCompTitle(name?: string | null): boolean {
  if (!name || typeof name !== 'string') return true;
  const trimmed = name.trim();
  if (!trimmed) return true;
  if (
    /ẩn danh/i.test(trimmed) ||
    /uniquetrait/i.test(trimmed) ||
    /unique\s*trait/i.test(trimmed) ||
    /\bda_/i.test(trimmed) ||
    /\btft\d*/i.test(trimmed) ||
    /\w+18\b/i.test(trimmed) ||
    /[A-Za-z]19\b/.test(trimmed) ||
    /_(?:ap|ad|base)\b/i.test(trimmed) ||
    /small\b/i.test(trimmed) ||
    /\bcarry$/i.test(trimmed)
  ) {
    return true;
  }
  return false;
}

/**
 * Generates a clean, zero-slug bilingual composition title: `[Top Activated Trait] [Primary Carry Name]`
 * (e.g. `{ vi: 'Quái Rừng Krug', en: 'Riftbeast Krug' }` or `{ vi: 'Nguyên Sinh Nidalee', en: 'Primal Nidalee' }`).
 */
export function generateBilingualCompTitle(
  coreTraits: CompTraitInfo[],
  coreUnits: Array<{
    champion_id: string;
    name?: string;
    is_carry?: boolean;
    bis_items?: string[];
    cost?: number;
    star_level?: number;
  }>,
  index?: EntityResolverIndex
): { vi: string; en: string } {
  const idx = index ?? createEntityResolverIndex();

  // Prefer multi-unit team traits over 1-unit personal UniqueTraits when naming a comp
  const sortedTraits = [...(coreTraits || [])]
    .filter((t) => t && t.count > 0)
    .map((t) => ({
      raw: t,
      resolved:
        resolveTrait(t.trait_id, { index: idx }) ??
        resolveTrait(t.name, { index: idx }),
    }))
    .filter((x): x is { raw: CompTraitInfo; resolved: ResolvedTrait } => x.resolved !== null)
    .sort((a, b) => {
      if (a.resolved.isUnique !== b.resolved.isUnique) {
        return a.resolved.isUnique ? 1 : -1;
      }
      const rA = STYLE_RANK[a.raw.style] ?? 1;
      const rB = STYLE_RANK[b.raw.style] ?? 1;
      if (rA !== rB) return rB - rA;
      return b.raw.count - a.raw.count;
    });

  const topTrait = sortedTraits[0]?.resolved ?? null;

  // Pick primary carry (explicit is_carry -> most BiS items + cost -> highest cost)
  const resolvedUnits = (coreUnits || [])
    .map((u) => ({
      raw: u,
      resolved:
        resolveUnit(u.champion_id, { index: idx }) ??
        (u.name ? resolveUnit(u.name, { index: idx }) : null),
    }))
    .filter((x): x is { raw: (typeof coreUnits)[number]; resolved: ResolvedUnit } => x.resolved !== null);

  resolvedUnits.sort((a, b) => {
    const carryA = a.raw.is_carry ? 1 : 0;
    const carryB = b.raw.is_carry ? 1 : 0;
    if (carryA !== carryB) return carryB - carryA;
    const itemsA = a.raw.bis_items?.length ?? 0;
    const itemsB = b.raw.bis_items?.length ?? 0;
    if (itemsA !== itemsB) return itemsB - itemsA;
    const costA = a.resolved.cost;
    const costB = b.resolved.cost;
    if (costA !== costB) return costB - costA;
    return (b.raw.star_level ?? 1) - (a.raw.star_level ?? 1);
  });

  const primaryCarry = resolvedUnits[0]?.resolved ?? null;
  const secondaryCarry =
    resolvedUnits.length > 1 && resolvedUnits[1].raw.is_carry
      ? resolvedUnits[1].resolved
      : null;

  const carryVi = primaryCarry
    ? secondaryCarry && secondaryCarry.id !== primaryCarry.id
      ? `${primaryCarry.nameVi} & ${secondaryCarry.nameVi}`
      : primaryCarry.nameVi
    : '';
  const carryEn = primaryCarry
    ? secondaryCarry && secondaryCarry.id !== primaryCarry.id
      ? `${primaryCarry.nameEn} & ${secondaryCarry.nameEn}`
      : primaryCarry.nameEn
    : '';

  const traitVi = topTrait?.nameVi || primaryCarry?.traitsVi[0] || '';
  const traitEn = topTrait?.nameEn || primaryCarry?.traitsEn[0] || '';

  const vi = [traitVi, carryVi].filter(Boolean).join(' ').trim() || 'Đội Hình Chiến Thuật';
  const en = [traitEn, carryEn].filter(Boolean).join(' ').trim() || 'Tactical Lineup';

  return { vi, en };
}
