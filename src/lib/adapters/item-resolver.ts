/**
 * TFT Tool — Unified Item Entity & Icon Asset Resolver
 *
 * Resolves item IDs, raw names, and CDragon URLs into authentic CommunityDragon
 * static entity metadata and valid HTTP 200 .png icon URLs.
 * Handles Riot Match-v5 `participant.units[].itemNames`, Set-specific mutators (e.g., `DA_...`, `TFT18_...`),
 * legacy URL normalization, and Vietnamese localized names.
 */

import { equipmentForSet, findSetEquipment } from '@/lib/data/catalog/equipment';
import { getSet19UnitArt } from '@/lib/data/set19-unit-art';
import { EntityTelemetryRelation, ItemCategory, MetaComp, StaticEntity } from '@/types/tft';
import {
  SET19_BASELINE_COMPS,
  SET19_CHAMPIONS,
  SET19_EMBLEMS,
  Set19EmblemDef,
} from './set19-ground-truth';

/** Generated Set 19 items belong to the special catalog, even in stale database rows. */
export function isSet19SpecialItem(id: string, nameVi?: string, nameEn?: string): boolean {
  const value = `${id} ${nameVi || ''} ${nameEn || ''}`.toLowerCase();
  return /scroll.?of.?the.?beast|scroll.?of.?heavenly.?prayer|horn.?of.?the.?traveler|record.?contract|cuộn quái thú|cuộn thỉnh nguyện|kèn của lữ khách|hợp đồng thu âm|energetic.?charm|fearless.?charm|passion.?charm|joyous.?charm|bùa chú năng động|bùa chú can đảm|bùa chú đam mê|bùa chú hân hoan/.test(value);
}

// ─── Known Item Canonical Icons & Aliases ───────────────────────────────────

/**
 * Maps normalized item identifier keys to verified CommunityDragon icon filenames
 * under https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/
 */
export const CANONICAL_HEXCORE_ICONS: Record<string, string> = {
  // Physical / AD
  infinityedge: 'tft_item_infinityedge.png',
  lastwhisper: 'tft_item_lastwhisper.png',
  bloodthirster: 'tft_item_bloodthirster.png',
  madredsbloodrazor: 'tft_item_madredsbloodrazor.png',
  giantslayer: 'tft_item_madredsbloodrazor.png',
  deathblade: 'tft_item_deathblade.png',
  guardianangel: 'tft_item_guardianangel.png',
  edgeofnight: 'tft_item_guardianangel.png',
  steraksgage: 'tft_item_steraksgage.png',
  runaanshurricane: 'tft_item_krakenslayer.png',
  krakenslayer: 'tft_item_krakenslayer.png',
  krakensfury: 'tft_item_krakenslayer.png',

  // Magic / AP
  spearofshojin: 'tft_item_spearofshojin.png',
  bluebuff: 'tft_item_bluebuff.png',
  jeweledgauntlet: 'tft_item_jeweledgauntlet.png',
  rabadonsdeathcap: 'tft_item_rabadonsdeathcap.png',
  archangelsstaff: 'tft_item_archangelsstaff.png',
  leviathan: 'tft_item_leviathan.png',
  nashorstooth: 'tft_item_leviathan.png',
  morellonomicon: 'tft_item_morellonomicon.png',
  voidstaff: 'tft_item_voidstaff.png',
  hextechgunblade: 'tft_item_hextechgunblade.png',

  // Attack Speed / Hybrid
  guinsoosrageblade: 'tft_item_guinsoosrageblade.png',
  unstableconcoction: 'tft_item_unstableconcoction.png',
  handofjustice: 'tft_item_unstableconcoction.png',
  titansresolve: 'tft_item_titansresolve.png',
  rapidfirecannon: 'tft_item_rapidfirecannon.png',
  redbuff: 'tft_item_redbuff.png',
  redemption: 'tft_item_spiritvisagerr.png',
  spiritvisage: 'tft_item_spiritvisagerr.png',
  spiritvisagerr: 'tft_item_spiritvisagerr.png',
  powergauntlet: 'tft_item_powergauntlet.png',
  strikersflail: 'tft_item_powergauntlet.png',
  guardbreaker: 'tft_item_powergauntlet.png',
  statikkshiv: 'tft_item_voidstaff.png',
  artifactstattikshiv: 'tft_item_artifact_stattikshiv.png',
  artifactstatikkshiv: 'tft_item_artifact_stattikshiv.png',

  // Defense / Tank
  warmogsarmor: 'tft_item_warmogsarmor.png',
  dragonsclaw: 'tft_item_dragonsclaw.png',
  bramblevest: 'tft_item_bramblevest.png',
  gargoylestoneplate: 'tft_item_gargoylestoneplate.png',
  nightharvester: 'tft_item_nightharvester.png',
  steadfastheart: 'tft_item_nightharvester.png',
  frozenheart: 'tft_item_frozenheart.png',
  protectorsvow: 'tft_item_frozenheart.png',
  crownguard: 'tft_item_crownguard.png',
  ionicspark: 'tft_item_ionicspark.png',
  quicksilver: 'tft_item_quicksilver.png',
  sunfirecape: 'tft_item_redbuff.png',
  spectralgauntlet: 'tft_item_spectralgauntlet.png',
  evenshroud: 'tft_item_spectralgauntlet.png',
  adaptivehelm: 'tft_item_adaptivehelm.png',

  // Utility / Special
  thiefsgloves: 'tft_item_thiefsgloves.png',
  forceofnature: 'tft_item_forceofnature.png',
  tacticianscrown: 'tft_item_forceofnature.png',
  tacticiansring: 'tft_item_tacticiansring.png',
  tacticianscape: 'tft_item_tacticiansring.png',
  tacticiansscepter: 'tft_item_tacticiansscepter.png',
  tacticiansshield: 'tft_item_tacticiansscepter.png',
  spatula: 'tft_item_spatula.png',
  fryingpan: 'tft_item_fryingpan.png',
  bfsword: 'tft_item_bfsword.png',
  recurvebow: 'tft_item_recurvebow.png',
  needlesslylargerod: 'tft_item_needlesslylargerod.png',
  tearofthegoddess: 'tft_item_tearofthegoddess.png',
  chainvest: 'tft_item_chainvest.png',
  negatroncloak: 'tft_item_negatroncloak.png',
  giantsbelt: 'tft_item_giantsbelt.png',
  sparringgloves: 'tft_item_sparringgloves.png',

  // Ornn Artifacts
  ornnmuramana: 'tft4_item_ornnmuramana.png',
  muramana: 'tft4_item_ornnmuramana.png',
  manazane: 'tft4_item_ornnmuramana.png',
  ornninfinityforce: 'tft4_item_ornninfinityforce.png',
  infinityforce: 'tft4_item_ornninfinityforce.png',
  ornnzhonyasparadox: 'tft4_item_ornnzhonyasparadox.png',
  zhonyasparadox: 'tft4_item_ornnzhonyasparadox.png',
  ornntrickstersglass: 'tft9_item_ornntrickstersglass.png',
  trickstersglass: 'tft9_item_ornntrickstersglass.png',
  ornneternalwinter: 'tft4_item_ornneternalwinter.png',
  eternalwinter: 'tft4_item_ornneternalwinter.png',
  ornnhullbreaker: 'tft9_ornnitem_hullbreaker.png',
  ornnitemhullbreaker: 'tft9_ornnitem_hullbreaker.png',
  hullbreaker: 'tft9_ornnitem_hullbreaker.png',
  hullcrusher: 'tft9_ornnitem_hullbreaker.png',
  artifactwitheringrelic: 'tft_item_artifact_witheringrelic.png',
  witheringrelic: 'tft_item_artifact_witheringrelic.png',
  artifacttheindomitable: 'tft_item_artifact_theindomitable.png',
  theindomitable: 'tft_item_artifact_theindomitable.png',
  artifactinnervatinglocket: 'tft_item_artifact_innervatinglocket.png',
  innervatinglocket: 'tft_item_artifact_innervatinglocket.png',
  artifactaegisofdawn: 'tft_item_artifact_aegisofdawn.png',
  artifactaegisofdusk: 'tft_item_artifact_aegisofdusk.png',
  artifactblightingjewel: 'tft_item_artifact_blightingjewel.png',
  artifactdawncore: 'tft_item_artifact_dawncore.png',
  artifacteternalpact: 'tft16_artifact_eternalpact.png',
  artifactfishbones: 'tft_item_artifact_fishbones.png',
  artifactforbiddenidol: 'tft_item_artifact_forbiddenidol.png',
  artifacthellfirehatchet: 'tft_item_artifact_hellfirehatchet.png',
  artifacthorizonfocus: 'tft_item_artifact_horizonfocus.png',
  artifactlightshieldcrest: 'tft_item_artifact_lightshieldcrest.png',
  artifactludenstempest: 'tft_item_artifact_ludenstempest.png',
  artifactmittens: 'tft_item_artifact_mittens.png',
  artifactnavoriflickerblades: 'tft_item_artifact_navoriflickerplade.png',
  artifactrapidfirecannon: 'tft_item_artifact_rapidfirecannon.png',
  artifactseekersarmguard: 'tft_item_artifact_seekersarmguard.png',
  artifactsilvermeredawn: 'tft_item_artifact_silvermeredawn.png',
  artifacttitanichydra: 'tft_item_artifact_titanichydra.png',
  artifactvoidgauntlet: 'tft16_artifact_voidgauntlet.png',
  artifactwitsend: 'tft_item_artifact_witsend.png',
  artifacttalismanofascension: 'tft_item_artifact_talismanofascension.png',
  ornnthecollector: 'tft4_item_ornnthecollector.png',
  shimmerscalegamblersbladerevival: 'tft7_item_shimmerscalegamblersblade.png',
  shimmerscalemogulsmailrevival: 'tft7_item_shimmerscalemogulsmail.png',

  // Support Items
  supportlocket: 'tft_item_crownguard.png',
  supportzzrotportal: 'tft_item_warmogsarmor.png',
  supportchalice: 'tft_item_archangelsstaff.png',
  supportzephyr: 'tft_item_quicksilver.png',
  supportzekesherald: 'tft_item_steraksgage.png',
  supportaegisofthelegion: 'tft_item_gargoylestoneplate.png',

  // Radiant Items
  infinityedgeradiant: 'tft_item_infinityedge.png',
  rabadonsdeathcapradiant: 'tft_item_rabadonsdeathcap.png',
  warmogsarmorradiant: 'tft_item_warmogsarmor.png',
  bluebuffradiant: 'tft_item_bluebuff.png',
  bloodthirsterradiant: 'tft_item_bloodthirster.png',
  spearofshojinradiant: 'tft_item_spearofshojin.png',
  guinsoosragebladeradiant: 'tft_item_guinsoosrageblade.png',
};

const SET19_EMBLEM_ICON_MAP: Record<string, string> = (() => {
  const m: Record<string, string> = {};
  for (const emb of SET19_EMBLEMS) {
    const clean = emb.key.replace(/[^a-z0-9]/g, '');
    m[clean] = emb.iconUrl;
    const alt = emb.id
      .toLowerCase()
      .replace(/^tft\d+_item_/, '')
      .replace(/emblemitem$/i, 'emblem')
      .replace(/[^a-z0-9]/g, '');
    m[alt] = emb.iconUrl;
  }
  return m;
})();

export interface Set19EmblemVisual {
  emblemDef: Set19EmblemDef;
  id: string;
  nameVi: string;
  nameEn: string;
  traitId: string;
  traitIconUrl: string;
  iconUrl: string;
  isCompositeEmblem: boolean;
  baseComponentId: 'Spatula' | 'FryingPan';
  accentType: 'band' | 'class';
  monogram: string;
}

export function isProxySet18EmblemUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const lower = url.toLowerCase();
  return lower.includes('/spatula/set18/') || lower.includes('tft18_emblem_');
}

export function isAuthenticSet19EmblemPng(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  if (isProxySet18EmblemUrl(url)) return false;
  const lower = url.toLowerCase();
  return (
    lower.startsWith('/emblem/') ||
    lower.includes('ddragon.leagueoflegends.com/cdn/') && lower.includes('/img/tft-item/') ||
    lower.includes('/spatula/set19/') ||
    lower.includes('tft19_emblem_')
  );
}

function foldEmblemKey(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

const LEGACY_SET18_PROXY_EMBLEM_MAP: Record<string, string> = {
  tft18_emblem_blackthorn: 'TFT19_Item_PentakillEmblemItem',
  tft18_emblem_inferno: 'TFT19_Item_RockEmblemItem',
  tft18_emblem_fae: 'TFT19_Item_KDAEmblemItem',
  tft18_emblem_lunar: 'TFT19_Item_ClassicalEmblemItem',
  tft18_emblem_primal: 'TFT19_Item_HeartsteelEmblemItem',
  tft18_emblem_sprykin: 'TFT19_Item_BeachPopEmblemItem',
  tft18_emblem_elderwood: 'TFT19_Item_GuFengEmblemItem',
  tft18_emblem_blossom: 'TFT19_Item_HyperpopEmblemItem',
  tft18_emblem_executioner: 'TFT19_Item_SlayerEmblemItem',
  tft18_emblem_rapidfire: 'TFT19_Item_SwiftstrikerEmblemItem',
  tft18_emblem_spellweaver: 'TFT19_Item_ArcanistEmblemItem',
  tft18_emblem_invoker: 'TFT19_Item_ProdigyEmblemItem',
  tft18_emblem_defender: 'TFT19_Item_BodyguardEmblemItem',
  tft18_emblem_vanguard: 'TFT19_Item_IonicSparkEmblemItem',
  tft18_emblem_juggernaut: 'TFT19_Item_JuggernautEmblemItem',
  tft18_emblem_ravager: 'TFT19_Item_RenegadeEmblemItem',
};

const SET19_EMBLEM_VISUAL_LOOKUP: Map<string, Set19EmblemDef> = (() => {
  const map = new Map<string, Set19EmblemDef>();
  for (const emb of SET19_EMBLEMS) {
    const keys = [
      emb.id,
      emb.id.toLowerCase(),
      emb.key,
      emb.key.replace(/[^a-z0-9]/g, ''),
      emb.name.toLowerCase(),
      emb.nameEn.toLowerCase(),
      foldEmblemKey(emb.name),
      foldEmblemKey(emb.nameEn),
      emb.id
        .toLowerCase()
        .replace(/^tft\d+_item_/, '')
        .replace(/emblemitem$/i, 'emblem')
        .replace(/[^a-z0-9]/g, ''),
      `emblem${foldEmblemKey(emb.traitEn)}`,
      `emblem${foldEmblemKey(emb.traitVi)}`,
      `${foldEmblemKey(emb.traitVi)}emblem`,
      `${foldEmblemKey(emb.traitEn)}emblem`,
    ];
    for (const k of keys) {
      if (k && !map.has(k)) {
        map.set(k, emb);
      }
    }
  }
  for (const [legacyFilename, targetId] of Object.entries(LEGACY_SET18_PROXY_EMBLEM_MAP)) {
    const emb = map.get(targetId);
    if (!emb) continue;
    const legacyTrait = legacyFilename.replace(/^tft18_emblem_/, '');
    const legacyKeys = [
      legacyFilename,
      `${legacyFilename}.png`,
      foldEmblemKey(legacyFilename),
      `emblem${legacyTrait}`,
      `${legacyTrait}emblem`,
    ];
    for (const lk of legacyKeys) {
      if (lk && !map.has(lk)) {
        map.set(lk, emb);
      }
    }
  }
  return map;
})();

function toEmblemMonogram(nameEn: string): string {
  const words = nameEn
    .replace(/emblem/i, '')
    .trim()
    .split(/[\s/]+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0].charAt(0)}${words[1].charAt(0)}`.toUpperCase();
  }
  return (words[0] || nameEn).slice(0, 2).toUpperCase();
}

export function getSet19EmblemVisual(
  idOrNameOrUrl?: string | null,
  fallbackName?: string | null
): Set19EmblemVisual | null {
  const lookup = (candidate?: string | null): Set19EmblemDef | undefined => {
    if (!candidate || typeof candidate !== 'string') return undefined;
    const trimmed = candidate.trim();
    if (!trimmed) return undefined;
    const lower = trimmed.toLowerCase();
    const folded = foldEmblemKey(trimmed);
    const norm = normalizeItemKey(trimmed);
    const aliased = ITEM_ALIASES[norm];
    return (
      SET19_EMBLEM_VISUAL_LOOKUP.get(trimmed) ??
      SET19_EMBLEM_VISUAL_LOOKUP.get(lower) ??
      SET19_EMBLEM_VISUAL_LOOKUP.get(folded) ??
      SET19_EMBLEM_VISUAL_LOOKUP.get(norm) ??
      (aliased ? SET19_EMBLEM_VISUAL_LOOKUP.get(aliased) : undefined)
    );
  };

  // Prefer explicit id/name first so shared traitIconUrls never collide
  const isUrlLike = Boolean(idOrNameOrUrl && idOrNameOrUrl.includes('/'));
  const emb =
    (!isUrlLike ? lookup(idOrNameOrUrl) : undefined) ??
    lookup(fallbackName) ??
    (isUrlLike ? lookup(idOrNameOrUrl) : undefined);

  if (!emb) return null;

  return {
    emblemDef: emb,
    id: emb.id,
    nameVi: emb.name,
    nameEn: emb.nameEn,
    traitId: emb.traitId,
    traitIconUrl: emb.traitIconUrl,
    iconUrl: emb.iconUrl,
    isCompositeEmblem: emb.isCompositeEmblem && !isAuthenticSet19EmblemPng(emb.iconUrl),
    baseComponentId: emb.baseComponentId,
    accentType: emb.accentType,
    monogram: toEmblemMonogram(emb.nameEn),
  };
}

/**
 * Verified CommunityDragon icon URLs stored outside the standard `/items/hexcore/` directory
 */
export const CANONICAL_FULL_ICON_URLS: Record<string, string> = {
  artifactlichbane:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/ornn_items/tft_item_artifact_lichbane.png',
  ornnhullbreaker:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/ornn_items/tft9_ornnitem_hullbreaker.png',
  hullbreaker:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/ornn_items/tft9_ornnitem_hullbreaker.png',
  hullcrusher:
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/ornn_items/tft9_ornnitem_hullbreaker.png',
  ...SET19_EMBLEM_ICON_MAP,
};

/**
 * Known internal alias mappings for Set mutators and old names
 */
export const ITEM_ALIASES: Record<string, string> = {
  steadfastheart: 'nightharvester',
  strikersflail: 'powergauntlet',
  guardbreaker: 'powergauntlet',
  evenshroud: 'spectralgauntlet',
  nashorstooth: 'leviathan',
  handofjustice: 'unstableconcoction',
  giantslayer: 'madredsbloodrazor',
  protectorsvow: 'frozenheart',
  edgeofnight: 'guardianangel',
  sunfirecape: 'redbuff',
  voidstaff: 'statikkshiv',
  spiritvisage: 'redemption',
  spiritvisagerr: 'redemption',
  krakenslayer: 'runaanshurricane',
  krakensfury: 'runaanshurricane',
  tacticiansring: 'tacticianscape',
  tacticiansscepter: 'tacticiansshield',
  // Set 19 Emblem aliases
  emblemkda: 'kdaemblem',
  emblemtruedamage: 'truedamageemblem',
  emblemheartsteel: 'heartsteelemblem',
  emblempentakill: 'pentakillemblem',
  emblemionicspark: 'ionicsparkemblem',
  emblembeachpop: 'beachpopemblem',
  emblemclassical: 'classicalemblem',
  emblemrock: 'rockemblem',
  emblemhyperpop: 'hyperpopemblem',
  emblemgufeng: 'gufengemblem',
  emblemcophong: 'gufengemblem',
  cophongemblem: 'gufengemblem',
  emblemillbeats: 'illbeatsemblem',
  emblemjazz: 'jazzemblem',
  emblemrnb: 'rnbemblem',
  emblemedm: 'edmemblem',
  emblemcollab: 'collabemblem',
  emblemhoptac: 'collabemblem',
  emblemmanager: 'manageremblem',
  emblemquanly: 'manageremblem',
  emblemchoreographer: 'choreographeremblem',
  emblembiendao: 'choreographeremblem',
  emblemencore: 'encoremblem',
  emblemtaidien: 'encoremblem',
  emblemfrontman: 'frontmanemblem',
  emblemchuxuong: 'frontmanemblem',
  emblemhitmaker: 'hitmakeremblem',
  emblemtaohit: 'hitmakeremblem',
  emblemprodigy: 'prodigyemblem',
  emblemthandong: 'prodigyemblem',
  emblemrenegade: 'renegadeemblem',
  emblemngoaidao: 'renegadeemblem',
  emblemslayer: 'slayeremblem',
  emblemdote: 'slayeremblem',
  emblemswiftstriker: 'swiftstrikeremblem',
  emblemtockick: 'swiftstrikeremblem',
  emblemtockich: 'swiftstrikeremblem',
  emblemtrickshot: 'trickshotemblem',
  emblemxathuatsu: 'trickshotemblem',
  emblemarcanist: 'arcanistemblem',
  emblemphapsu: 'arcanistemblem',
  emblembodyguard: 'bodyguardemblem',
  emblemvesi: 'bodyguardemblem',
  emblemjuggernaut: 'juggernautemblem',
  emblemdungsi: 'juggernautemblem',
  // Legacy Set 18 proxy emblem aliases -> Set 19 emblems
  emblemblackthorn: 'pentakillemblem',
  blackthornemblem: 'pentakillemblem',
  embleminferno: 'rockemblem',
  infernoemblem: 'rockemblem',
  emblemfae: 'kdaemblem',
  faeemblem: 'kdaemblem',
  emblemlunar: 'classicalemblem',
  lunaremblem: 'classicalemblem',
  emblemprimal: 'heartsteelemblem',
  primalemblem: 'heartsteelemblem',
  emblemsprykin: 'beachpopemblem',
  sprykinemblem: 'beachpopemblem',
  emblemelderwood: 'gufengemblem',
  elderwoodemblem: 'gufengemblem',
  emblemblossom: 'hyperpopemblem',
  blossomemblem: 'hyperpopemblem',
  emblemexecutioner: 'slayeremblem',
  executioneremblem: 'slayeremblem',
  emblemrapidfire: 'swiftstrikeremblem',
  rapidfireemblem: 'swiftstrikeremblem',
  emblemspellweaver: 'arcanistemblem',
  spellweaveremblem: 'arcanistemblem',
  embleminvoker: 'prodigyemblem',
  invokeremblem: 'prodigyemblem',
  emblemdefender: 'bodyguardemblem',
  defenderemblem: 'bodyguardemblem',
  emblemvanguard: 'ionicsparkemblem',
  vanguardemblem: 'ionicsparkemblem',
  emblemravager: 'renegadeemblem',
  ravageremblem: 'renegadeemblem',
  noset: 'ionicspark',
  ornnitemhullbreaker: 'ornnhullbreaker',
};

/**
 * Built-in Vietnamese localized names for standard completed items
 */
export const ITEM_NAMES_VI: Record<string, string> = {
  infinityedge: 'Vô Cực Kiếm',
  lastwhisper: 'Cung Xanh',
  bloodthirster: 'Huyết Kiếm',
  madredsbloodrazor: 'Diệt Khổng Lồ',
  giantslayer: 'Diệt Khổng Lồ',
  deathblade: 'Kiếm Tử Thần',
  guardianangel: 'Áo Choàng Bóng Tối',
  edgeofnight: 'Áo Choàng Bóng Tối',
  steraksgage: 'Móng Vuốt Sterak',
  hextechgunblade: 'Kiếm Súng Hextech',
  spearofshojin: 'Ngọn Giáo Shojin',
  bluebuff: 'Bùa Xanh',
  jeweledgauntlet: 'Găng Bảo Thạch',
  rabadonsdeathcap: 'Mũ Phù Thủy Rabadon',
  archangelsstaff: 'Quyền Trượng Thiên Thần',
  leviathan: 'Nanh Nashor',
  nashorstooth: 'Nanh Nashor',
  morellonomicon: 'Quỷ Thư Morello',
  voidstaff: 'Trượng Hư Vô',
  guinsoosrageblade: 'Cuồng Đao Guinsoo',
  unstableconcoction: 'Bàn Tay Công Lý',
  handofjustice: 'Bàn Tay Công Lý',
  titansresolve: 'Quyền Năng Khổng Lồ',
  rapidfirecannon: 'Bùa Đỏ',
  redbuff: 'Áo Choàng Lửa',
  powergauntlet: 'Chùy Đoản Côn',
  strikersflail: 'Chùy Đoản Côn',
  guardbreaker: 'Chùy Đoản Côn',
  warmogsarmor: 'Giáp Máu Warmog',
  dragonsclaw: 'Vuốt Rồng',
  bramblevest: 'Áo Choàng Gai',
  gargoylestoneplate: 'Thú Tượng Thạch Giáp',
  nightharvester: 'Trái Tim Kiên Định',
  steadfastheart: 'Trái Tim Kiên Định',
  frozenheart: 'Lời Thề Hộ Vệ',
  protectorsvow: 'Lời Thề Hộ Vệ',
  crownguard: 'Vương Miện Hoàng Gia',
  redemption: 'Giáp Tâm Linh',
  spiritvisage: 'Giáp Tâm Linh',
  spiritvisagerr: 'Giáp Tâm Linh',
  ionicspark: 'Nỏ Sét',
  quicksilver: 'Áo Choàng Thủy Ngân',
  sunfirecape: 'Áo Choàng Lửa',
  spectralgauntlet: 'Giáp Vai Nguyệt Thần',
  evenshroud: 'Giáp Vai Nguyệt Thần',
  adaptivehelm: 'Mũ Thích Nghi',
  thiefsgloves: 'Găng Đạo Tặc',
  runaanshurricane: 'Thịnh Nộ Thủy Quái',
  krakenslayer: 'Thịnh Nộ Thủy Quái',
  krakensfury: 'Thịnh Nộ Thủy Quái',
  statikkshiv: 'Trượng Hư Vô',
  artifactstattikshiv: 'Dao Điện Statikk',
  artifactstatikkshiv: 'Dao Điện Statikk',
  forceofnature: 'Vương Miện Chiến Thuật',
  tacticianscrown: 'Vương Miện Chiến Thuật',
  tacticiansring: 'Áo Choàng Chiến Thuật',
  tacticianscape: 'Áo Choàng Chiến Thuật',
  tacticiansscepter: 'Lá Chắn Chiến Thuật',
  tacticiansshield: 'Lá Chắn Chiến Thuật',
  spatula: 'Xẻng Vàng',
  fryingpan: 'Chảo Vàng',
  bfsword: 'Kiếm B.F',
  recurvebow: 'Cung Gỗ',
  needlesslylargerod: 'Gậy Quá Khổ',
  tearofthegoddess: 'Nước Mắt Nữ Thần',
  chainvest: 'Giáp Lưới',
  negatroncloak: 'Áo Choàng Bạc',
  giantsbelt: 'Đai Khổng Lồ',
  sparringgloves: 'Găng Đấu Tập',
  // Set 19 Emblems VI
  kdaemblem: 'Ấn K/DA',
  truedamageemblem: 'Ấn True Damage',
  heartsteelemblem: 'Ấn Heartsteel',
  pentakillemblem: 'Ấn Pentakill',
  ionicsparkemblem: 'Ấn Ionic Spark',
  beachpopemblem: 'Ấn Beach Pop',
  classicalemblem: 'Ấn Classical',
  rockemblem: 'Ấn Rock',
  hyperpopemblem: 'Ấn Hyperpop',
  gufengemblem: 'Ấn Cổ Phong',
  cophongemblem: 'Ấn Cổ Phong',
  illbeatsemblem: 'Ấn Illbeats',
  jazzemblem: 'Ấn Jazz',
  rnbemblem: 'Ấn R&B',
  edmemblem: 'Ấn EDM',
  collabemblem: 'Ấn Hợp Tác',
  manageremblem: 'Ấn Quản Lý',
  choreographeremblem: 'Ấn Biên Đạo',
  encoremblem: 'Ấn Tái Diễn',
  frontmanemblem: 'Ấn Chủ Xướng',
  hitmakeremblem: 'Ấn Tạo Hit',
  prodigyemblem: 'Ấn Thần Đồng',
  renegadeemblem: 'Ấn Ngoại Đạo',
  slayeremblem: 'Ấn Đồ Tể',
  swiftstrikeremblem: 'Ấn Tốc Kích',
  trickshotemblem: 'Ấn Xạ Thuật Sư',
  arcanistemblem: 'Ấn Pháp Sư',
  bodyguardemblem: 'Ấn Vệ Sĩ',
  juggernautemblem: 'Ấn Dũng Sĩ',
  // Set 19 Ornn Artifacts VI
  ornnmuramana: 'Thánh Kiếm Manazane',
  muramana: 'Thánh Kiếm Manazane',
  manazane: 'Thánh Kiếm Manazane',
  ornninfinityforce: 'Tam Luyện Kiếm',
  infinityforce: 'Tam Luyện Kiếm',
  ornnzhonyasparadox: 'Lưỡng Cực Zhonya',
  zhonyasparadox: 'Lưỡng Cực Zhonya',
  ornntrickstersglass: 'Gương Lừa Gạt',
  trickstersglass: 'Gương Lừa Gạt',
  ornneternalwinter: 'Mùa Đông Vĩnh Cửu',
  eternalwinter: 'Mùa Đông Vĩnh Cửu',
  ornnhullbreaker: 'Thần Búa Tiến Công',
  hullbreaker: 'Thần Búa Tiến Công',
  hullcrusher: 'Thần Búa Tiến Công',
  artifactwitheringrelic: 'Di Vật Tàn Úa',
  witheringrelic: 'Di Vật Tàn Úa',
  artifacttheindomitable: 'Bất Khuất',
  theindomitable: 'Bất Khuất',
  artifactinnervatinglocket: 'Dây Chuyền Tự Lực',
  innervatinglocket: 'Dây Chuyền Tự Lực',
  artifactaegisofdawn: 'Khiên Hừng Đông',
  artifactaegisofdusk: 'Khiên Hoàng Hôn',
  artifactblightingjewel: 'Đá Hắc Hóa',
  artifactdawncore: 'Lõi Bình Minh',
  artifacteternalpact: 'Khế Ước Vĩnh Hằng',
  artifactfishbones: 'Pháo Xương Cá',
  artifactforbiddenidol: 'Dị Vật Tai Ương',
  artifacthellfirehatchet: 'Rìu Hỏa Ngục',
  artifacthorizonfocus: 'Kính Nhắm Ma Pháp',
  artifactlichbane: 'Kiếm Tai Ương',
  artifactlightshieldcrest: 'Huy Hiệu Thánh Khiên',
  artifactludenstempest: 'Bão Tố Luden',
  artifactmittens: 'Găng Đấu Sĩ',
  artifactnavoriflickerblades: 'Đao Chớp',
  artifactrapidfirecannon: 'Đại Bác Liên Thanh',
  artifactseekersarmguard: 'Giáp Tay Seeker',
  artifactsilvermeredawn: 'Chùy Bạch Ngân',
  artifacttitanichydra: 'Rìu Đại Mãng Xà',
  artifactvoidgauntlet: 'Găng Hư Không',
  artifactwitsend: 'Đao Tím',
  artifacttalismanofascension: 'Bùa Thăng Hoa',
  ornnthecollector: 'Đại Bác Hải Tặc',
  shimmerscalegamblersbladerevival: 'Kiếm Của Tay Bạc',
  shimmerscalemogulsmailrevival: 'Giáp Đại Hãn',
  // Support Items VI
  supportlocket: 'Dây Chuyền Solari',
  supportzzrotportal: "Thông Đạo Zz'Rot",
  supportchalice: 'Chén Sức Mạnh',
  supportzephyr: 'Phong Kiếm',
  supportzekesherald: 'Cờ Lệnh Zeke',
  supportaegisofthelegion: 'Lá Chắn Quân Đoàn',
  // Radiant Items VI
  infinityedgeradiant: 'Vô Cực Kiếm Ánh Sáng',
  rabadonsdeathcapradiant: 'Mũ Phù Thủy Ánh Sáng',
  warmogsarmorradiant: 'Giáp Máu Ánh Sáng',
  bluebuffradiant: 'Bùa Xanh Ánh Sáng',
  bloodthirsterradiant: 'Huyết Kiếm Ánh Sáng',
  spearofshojinradiant: 'Ngọn Giáo Hirana (Ánh Sáng)',
  guinsoosragebladeradiant: 'Cuồng Đao Ánh Sáng',
};

// ─── Key Normalization Helper ───────────────────────────────────────────────

/**
 * Normalizes item identifiers, CDragon URLs, or technical API names into a clean,
 * lowercase alphanumeric token suitable for Map indexing and lookup.
 */
export function normalizeItemKey(str: string): string {
  if (!str || typeof str !== 'string') return '';
  let s = str.trim().toLowerCase();

  // If URL, isolate filename (strip query/hash if present)
  if (s.includes('/')) {
    s = (s.split('/').pop() || s).split(/[?#]/)[0];
  }

  // Strip extension
  s = s.replace(/\.(png|dds|tex)$/i, '');

  // Strip common item prefixes
  s = s.replace(/^tft\d+_item_/, '');
  s = s.replace(/^tft_item_/, '');
  s = s.replace(/^tft\d+_/, '');
  s = s.replace(/^tft_/, '');
  s = s.replace(/^da_\d+_/, '');
  s = s.replace(/^da_item_/, '');
  s = s.replace(/^da_component_/, '');
  s = s.replace(/^da_/, '');
  s = s.replace(/^item_/, '');

  // Normalize Riot Match-v1 emblem suffix (`*EmblemItem` -> `*emblem`)
  s = s.replace(/emblemitem$/i, 'emblem');

  // Strip non-alphanumeric characters
  return s.replace(/[^a-z0-9]/g, '');
}

/**
 * Formats a clean token into a friendly title (e.g. `infinityedge` -> `Infinity Edge`)
 */
function toFriendlyTitle(key: string): string {
  if (!key) return 'Trang Bị';
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/[-_]/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

// ─── Map Builder for Static Entities ────────────────────────────────────────

/**
 * Indexes a list of static entities by raw ID, lowercase ID, normalized key,
 * Vietnamese name, and icon filename for instant $O(1)$ resolution.
 */
export function buildItemEntityMap(entities: StaticEntity[]): Map<string, StaticEntity> {
  const map = new Map<string, StaticEntity>();

  // Pass 1A: Register primary IDs first so localized names (e.g. RapidFireCannon's
  // `name_en: "Red Buff"`) never hijack another item's canonical ID (`TFT_Item_RedBuff`).
  for (const item of entities) {
    if (!item.id) continue;

    map.set(item.id, item);
    map.set(item.id.toLowerCase(), item);

    const cleanId = normalizeItemKey(item.id);
    if (cleanId && !map.has(cleanId)) {
      map.set(cleanId, item);
    }
  }

  // Pass 1B: Register localized VI/EN names only if key is not already claimed
  for (const item of entities) {
    if (!item.id) continue;

    if (item.name) {
      if (!map.has(item.name)) map.set(item.name, item);
      const nameLower = item.name.toLowerCase();
      if (!map.has(nameLower)) map.set(nameLower, item);
      const cleanName = normalizeItemKey(item.name);
      if (cleanName && !map.has(cleanName)) {
        map.set(cleanName, item);
      }
    }

    const nameEn = item.name_en || item.mechanics?.name_en;
    if (nameEn) {
      if (!map.has(nameEn)) map.set(nameEn, item);
      const enLower = nameEn.toLowerCase();
      if (!map.has(enLower)) map.set(enLower, item);
      const cleanEn = normalizeItemKey(nameEn);
      if (cleanEn && !map.has(cleanEn)) {
        map.set(cleanEn, item);
      }
    }
  }

  // Pass 2: Icon URL keys (scoped + non-colliding fallback) so shared icon filenames
  // like `tft_item_artifact_stattikshiv.png` never hijack another item's canonical ID.
  for (const item of entities) {
    if (!item.id || !item.icon_url) continue;
    map.set(item.icon_url, item);
    map.set(item.icon_url.toLowerCase(), item);
    const fn = normalizeItemKey(item.icon_url);
    if (fn) {
      if (!map.has(`__icon__:${fn}`)) {
        map.set(`__icon__:${fn}`, item);
      }
      if (!map.has(fn) && !CANONICAL_HEXCORE_ICONS[fn] && !ITEM_NAMES_VI[fn]) {
        map.set(fn, item);
      }
    }
  }

  return map;
}

// ─── Resilient Item Resolver ────────────────────────────────────────────────

const DEFAULT_ITEM_SET_ID =
  (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_ACTIVE_SET_ID) || 'TFT19';

function extractEmblemStatBonuses(descVi?: string): string[] {
  if (!descVi) return [];
  const trimmed = descVi.trim();
  if (!trimmed.startsWith('+')) return [];
  const dotIdx = trimmed.indexOf('.');
  const firstSentence = dotIdx > 0 ? trimmed.slice(0, dotIdx) : trimmed;
  return firstSentence
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.startsWith('+'));
}

function toCanonicalEmblemEntity(
  emblemVisual: Set19EmblemVisual,
  itemMap: Map<string, StaticEntity>
): StaticEntity {
  const derivedStatBonuses = extractEmblemStatBonuses(emblemVisual.emblemDef.descriptionVi);
  const fromMap =
    itemMap.get(emblemVisual.id) ?? itemMap.get(emblemVisual.id.toLowerCase());
  if (fromMap) {
    const safeIcon =
      !fromMap.icon_url ||
      fromMap.icon_url.includes('placeholder') ||
      fromMap.icon_url.includes('assets/items/tft/') ||
      isProxySet18EmblemUrl(fromMap.icon_url)
        ? emblemVisual.traitIconUrl || emblemVisual.iconUrl
        : fromMap.icon_url;
    const existingStats = fromMap.stats || {};
    const existingStatBonuses =
      Array.isArray(existingStats.statBonuses) && existingStats.statBonuses.length > 0
        ? existingStats.statBonuses
        : derivedStatBonuses;
    return {
      ...fromMap,
      name: fromMap.name || emblemVisual.nameVi,
      name_en: fromMap.name_en || fromMap.mechanics?.name_en || emblemVisual.nameEn,
      icon_url: safeIcon,
      stats: {
        ...existingStats,
        descriptionVi: existingStats.descriptionVi || emblemVisual.emblemDef.descriptionVi,
        descriptionEn: existingStats.descriptionEn || emblemVisual.emblemDef.descriptionEn,
        ...(existingStatBonuses.length > 0 ? { statBonuses: existingStatBonuses } : {}),
      },
    };
  }
  return {
    id: emblemVisual.id,
    set_id: DEFAULT_ITEM_SET_ID,
    entity_type: 'item',
    name: emblemVisual.nameVi,
    name_en: emblemVisual.nameEn,
    icon_url: emblemVisual.traitIconUrl || emblemVisual.iconUrl,
    cost: 0,
    traits: [emblemVisual.emblemDef.traitVi],
    stats: {
      descriptionVi: emblemVisual.emblemDef.descriptionVi,
      descriptionEn: emblemVisual.emblemDef.descriptionEn,
      ...(derivedStatBonuses.length > 0 ? { statBonuses: derivedStatBonuses } : {}),
    },
    mechanics: {
      type: 'standard',
      category: 'emblem',
      name_en: emblemVisual.nameEn,
      desc_vi: emblemVisual.emblemDef.descriptionVi,
      desc_en: emblemVisual.emblemDef.descriptionEn,
      composition: emblemVisual.emblemDef.composition,
      associated_traits: [emblemVisual.traitId],
    },
  };
}

/**
 * Resolves any raw item input (Riot API itemName, static entity ID, URL, or Vietnamese name)
 * into a complete, valid StaticEntity contract with guaranteed CDragon PNG URL.
 *
 * @param rawItemId The raw item identifier (e.g., `TFT_Item_InfinityEdge`, `TFT19_Item_KDAEmblemItem`)
 * @param itemMap Optional lookup map populated from Supabase `static_entities`
 */
export function resolveItemEntity(
  rawItemId: string,
  itemMap: Map<string, StaticEntity> = new Map()
): StaticEntity {
  if (!rawItemId || typeof rawItemId !== 'string') {
    return {
      id: 'unknown',
      set_id: DEFAULT_ITEM_SET_ID,
      entity_type: 'item',
      name: 'Trang Bị',
      icon_url: '',
      cost: 0,
      traits: [],
      stats: {},
      mechanics: { type: 'standard' },
    };
  }

  const setId = itemMap.values().next().value?.set_id ?? DEFAULT_ITEM_SET_ID;
  const catalogItem = findSetEquipment(setId, rawItemId);
  if (catalogItem) {
    const live = itemMap.get(catalogItem.id) ?? itemMap.get(catalogItem.id.toLowerCase());
    return live?.mechanics.catalog_source === 'active-set'
      ? { ...live, icon_url: catalogItem.icon_url }
      : catalogItem;
  }

  const rawTrimmed = rawItemId.trim();
  const rawLower = rawTrimmed.toLowerCase();
  const clean = normalizeItemKey(rawTrimmed);
  const alias = ITEM_ALIASES[clean];

  // 1. Direct and normalized lookup in caller-provided itemMap
  const isUrlOrFilename = rawTrimmed.includes('/') || /\.(png|dds|tex)$/i.test(rawTrimmed);
  const matched =
    itemMap.get(rawTrimmed) ??
    itemMap.get(rawLower) ??
    itemMap.get(clean) ??
    (alias ? itemMap.get(alias) : undefined) ??
    (isUrlOrFilename ? itemMap.get(`__icon__:${clean}`) : undefined) ??
    itemMap.get(`tft19_item_${clean}`) ??
    itemMap.get(`tft19_${clean}`) ??
    itemMap.get(`tft_item_${clean}`) ??
    itemMap.get(`da_${clean}`) ??
    itemMap.get(`tft18_item_${clean}`);

  if (matched) {
    let iconUrl = matched.icon_url;
    // Fix legacy dummy path: assets/items/tft/ -> assets/maps/tft/icons/items/hexcore/
    if (iconUrl.includes('assets/items/tft/')) {
      iconUrl = iconUrl.replace('assets/items/tft/', 'assets/maps/tft/icons/items/hexcore/');
    }
    // Verify canonical URL or hexcore filename if available (purge Set 18 emblem proxies)
    const emblemVisual = getSet19EmblemVisual(matched.id, matched.name);
    const canonicalUrl = CANONICAL_FULL_ICON_URLS[clean] || (alias ? CANONICAL_FULL_ICON_URLS[alias] : undefined);
    const canonicalFile = CANONICAL_HEXCORE_ICONS[clean] || (alias ? CANONICAL_HEXCORE_ICONS[alias] : undefined);
    if (
      !iconUrl ||
      iconUrl.includes('placeholder') ||
      iconUrl.includes('assets/items/tft/') ||
      isProxySet18EmblemUrl(iconUrl)
    ) {
      if (emblemVisual) {
        iconUrl = emblemVisual.traitIconUrl || emblemVisual.iconUrl;
      } else if (canonicalUrl) {
        iconUrl = canonicalUrl;
      } else if (canonicalFile) {
        iconUrl = `https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/${canonicalFile}`;
      } else if (isProxySet18EmblemUrl(iconUrl)) {
        iconUrl = '';
      }
    }

    const prefersDbName = Boolean(matched.name && matched.mechanics?.desc_vi);
    return {
      ...matched,
      name: prefersDbName
        ? matched.name
        : ITEM_NAMES_VI[clean] || (alias ? ITEM_NAMES_VI[alias] : undefined) || matched.name,
      icon_url: iconUrl,
    };
  }

  // 1B. Pre-substring Set 19 Emblem resolution (prevents "An Ionic Spark" from colliding
  // with `TFT_Item_IonicSpark` in substring scan, handles unaccented VI emblem names,
  // and remaps legacy Set 18 proxy emblem URLs without `fallbackName`).
  const preEmblemVisual = getSet19EmblemVisual(rawTrimmed);
  if (preEmblemVisual) {
    return toCanonicalEmblemEntity(preEmblemVisual, itemMap);
  }

  // 2. Substring scan in itemMap if clean key is distinctive (>= 4 characters)
  if (clean.length >= 4) {
    const cleanIsRadiant = clean.endsWith('radiant');
    const cleanIsArtifact = clean.startsWith('artifact') || clean.startsWith('ornn');
    const cleanIsSupport = clean.startsWith('support');
    const cleanIsSetExclusive =
      /^tft\d+_item_/i.test(rawTrimmed) && !clean.endsWith('emblem');
    for (const [k, v] of itemMap.entries()) {
      if (
        k.includes('/') ||
        k.startsWith('__icon__:') ||
        k.includes('.') ||
        k.includes(' ')
      ) {
        continue;
      }
      const normKey = normalizeItemKey(k);
      const normEntityId = normalizeItemKey(v.id);
      const entityCategory = v.mechanics?.category;
      const kIsRadiant =
        normKey.endsWith('radiant') ||
        normEntityId.endsWith('radiant') ||
        entityCategory === 'radiant';
      const kIsArtifact =
        normKey.startsWith('artifact') ||
        normKey.startsWith('ornn') ||
        normEntityId.startsWith('artifact') ||
        normEntityId.startsWith('ornn') ||
        entityCategory === 'artifact';
      const kIsSupport =
        normKey.startsWith('support') ||
        normEntityId.startsWith('support') ||
        entityCategory === 'support';
      const vIsSetExclusive =
        /^tft\d+_item_/i.test(v.id) && !normEntityId.endsWith('emblem');

      if (
        cleanIsRadiant !== kIsRadiant ||
        cleanIsArtifact !== kIsArtifact ||
        cleanIsSupport !== kIsSupport ||
        (vIsSetExclusive && !cleanIsSetExclusive)
      ) {
        continue;
      }
      if (
        normKey === clean ||
        (normKey.length >= 4 && (normKey.includes(clean) || clean.includes(normKey)))
      ) {
        let iconUrl = v.icon_url;
        if (iconUrl.includes('assets/items/tft/')) {
          iconUrl = iconUrl.replace('assets/items/tft/', 'assets/maps/tft/icons/items/hexcore/');
        }
        if (isProxySet18EmblemUrl(iconUrl)) {
          const ev = getSet19EmblemVisual(v.id, v.name);
          iconUrl = ev ? (ev.traitIconUrl || ev.iconUrl) : '';
        }
        return {
          ...v,
          name: ITEM_NAMES_VI[clean] || (alias ? ITEM_NAMES_VI[alias] : undefined) || v.name,
          icon_url: iconUrl,
        };
      }
    }
  }

  // 3. Canonical Hexcore & Full-URL Dictionary Match
  const folded = foldEmblemKey(rawTrimmed);
  const foldedAlias = !alias && folded ? ITEM_ALIASES[folded] : undefined;
  const effectiveAlias = alias || foldedAlias;
  const canonicalUrl =
    CANONICAL_FULL_ICON_URLS[clean] ||
    (effectiveAlias ? CANONICAL_FULL_ICON_URLS[effectiveAlias] : undefined) ||
    (folded ? CANONICAL_FULL_ICON_URLS[folded] : undefined);
  let canonicalFile =
    CANONICAL_HEXCORE_ICONS[clean] ||
    (effectiveAlias ? CANONICAL_HEXCORE_ICONS[effectiveAlias] : undefined) ||
    (folded ? CANONICAL_HEXCORE_ICONS[folded] : undefined);
  let localizedName =
    ITEM_NAMES_VI[clean] ||
    (effectiveAlias ? ITEM_NAMES_VI[effectiveAlias] : undefined) ||
    (folded ? ITEM_NAMES_VI[folded] : undefined);

  // Generic Radiant fallback (e.g. TFT5_Item_ArchangelsStaffRadiant)
  if (!canonicalUrl && !canonicalFile && clean.endsWith('radiant')) {
    const baseClean = clean.slice(0, -'radiant'.length);
    const baseAlias = ITEM_ALIASES[baseClean];
    canonicalFile =
      CANONICAL_HEXCORE_ICONS[baseClean] ||
      (baseAlias ? CANONICAL_HEXCORE_ICONS[baseAlias] : undefined);
    const baseVi =
      ITEM_NAMES_VI[baseClean] ||
      (baseAlias ? ITEM_NAMES_VI[baseAlias] : undefined);
    if (!localizedName && baseVi) {
      localizedName = `${baseVi} Ánh Sáng`;
    }
  }

  const resolvedCanonicalUrl =
    canonicalUrl ||
    (canonicalFile
      ? `https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/${canonicalFile}`
      : undefined);

  if (resolvedCanonicalUrl) {
    return {
      id: rawTrimmed,
      set_id: DEFAULT_ITEM_SET_ID,
      entity_type: 'item',
      name: localizedName || toFriendlyTitle(clean),
      icon_url: resolvedCanonicalUrl,
      cost: 0,
      traits: [],
      stats: {},
      mechanics: { type: 'standard' },
    };
  }

  // 4. URL Sanitization: If input is a URL, normalize to hexcore directory and block Set 18 proxy leaks
  if (rawTrimmed.startsWith('http://') || rawTrimmed.startsWith('https://')) {
    let cleanUrl = rawTrimmed;
    if (cleanUrl.includes('assets/items/tft/')) {
      cleanUrl = cleanUrl.replace('assets/items/tft/', 'assets/maps/tft/icons/items/hexcore/');
    }
    if (isProxySet18EmblemUrl(cleanUrl)) {
      const urlEmblemVisual = getSet19EmblemVisual(cleanUrl);
      if (urlEmblemVisual) {
        return toCanonicalEmblemEntity(urlEmblemVisual, itemMap);
      }
      cleanUrl = '';
    }
    return {
      id: clean || rawTrimmed,
      set_id: DEFAULT_ITEM_SET_ID,
      entity_type: 'item',
      name: localizedName || (clean ? toFriendlyTitle(clean) : 'Trang Bị'),
      icon_url: cleanUrl,
      cost: 0,
      traits: [],
      stats: {},
      mechanics: { type: 'standard' },
    };
  }

  // 5. Default Safe Fallback: Avoid emitting guaranteed-404 URLs for unmapped emblems/unknown tokens
  const isLikelyEmblemOrUnknown = clean.endsWith('emblem') || !clean || clean === 'unknown';
  return {
    id: rawTrimmed,
    set_id: DEFAULT_ITEM_SET_ID,
    entity_type: 'item',
    name: localizedName || toFriendlyTitle(clean || rawTrimmed),
    icon_url: isLikelyEmblemOrUnknown
      ? ''
      : `https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_${clean}.png`,
    cost: 0,
    traits: [],
    stats: {},
    mechanics: { type: 'standard' },
  };
}

// ─── Dynamic 2-Piece Recipe Engine (Set-Agnostic) ───────────────────────────

export interface DynamicRecipeEntry {
  id: string;
  slug: string;
  nameVi: string;
  nameEn: string;
  iconUrl: string;
  category: 'craftable' | 'emblem';
  isTactician: boolean;
  components: [string, string];
  componentSlugs: [string, string];
  descriptionVi: string;
  descriptionEn: string;
}

export interface DynamicRecipeMatrix {
  components: StaticEntity[];
  recipes: DynamicRecipeEntry[];
  byComponentSlug: Map<string, DynamicRecipeEntry[]>;
  findByPair: (slugA: string, slugB: string) => DynamicRecipeEntry | null;
  findCraftableFromBench: (benchIds: string[]) => DynamicRecipeEntry[];
}

const TACTICIAN_SLUGS = new Set<string>([
  'forceofnature',
  'tacticianscrown',
  'tacticiansring',
  'tacticianscape',
  'tacticiansscepter',
  'tacticiansshield',
]);

/**
 * Computes 100% of 2-piece recipes (standard completed items, Spatula & Frying Pan Emblems,
 * and Tactician items) dynamically from `static_entities` (`mechanics.composition`),
 * excluding Set 18 leftovers when targeting Set 19+.
 */
export function buildDynamicItemRecipes(
  entities: StaticEntity[],
  options?: { setId?: string }
): DynamicRecipeMatrix {
  const activeSetId = options?.setId || DEFAULT_ITEM_SET_ID;
  const excludeSet18 = activeSetId.toUpperCase().includes('19');

  const components: StaticEntity[] = [];
  const seenCompSlugs = new Set<string>();
  const recipes: DynamicRecipeEntry[] = [];
  const seenRecipeIds = new Set<string>();
  const pairLookup = new Map<string, DynamicRecipeEntry>();
  const byComponentSlug = new Map<string, DynamicRecipeEntry[]>();

  for (const ent of excludeSet18 ? equipmentForSet(activeSetId, entities) : entities) {
    if (!ent || ent.entity_type !== 'item') continue;
    if (options?.setId && ent.set_id && ent.set_id !== options.setId) continue;
    if (excludeSet18 && isSet19SpecialItem(ent.id, ent.name, ent.name_en || ent.mechanics?.name_en)) continue;

    if (ent.mechanics?.category === 'component') {
      const compSlug = normalizeItemKey(ent.id);
      if (compSlug && !seenCompSlugs.has(compSlug)) {
        seenCompSlugs.add(compSlug);
        components.push(ent);
      }
      continue;
    }

    const cat = ent.mechanics?.category;
    if (cat !== 'craftable' && cat !== 'emblem') continue;
    const comp = ent.mechanics?.composition;
    if (!Array.isArray(comp) || comp.length !== 2) continue;

    const slugA = normalizeItemKey(comp[0]);
    const slugB = normalizeItemKey(comp[1]);
    if (!slugA || !slugB) continue;
    if (seenRecipeIds.has(ent.id)) continue;
    seenRecipeIds.add(ent.id);

    const itemSlug = normalizeItemKey(ent.id);
    const isTactician =
      TACTICIAN_SLUGS.has(itemSlug) ||
      ((slugA === 'spatula' || slugA === 'fryingpan') &&
        (slugB === 'spatula' || slugB === 'fryingpan'));

    const nameVi = ent.name?.trim() || ent.id;
    const nameEn = ent.name_en?.trim() || ent.mechanics?.name_en?.trim() || nameVi;
    const descriptionVi = ent.mechanics?.desc_vi || ent.stats?.descriptionVi || '';
    const descriptionEn = ent.mechanics?.desc_en || ent.stats?.descriptionEn || descriptionVi;

    const entry: DynamicRecipeEntry = {
      id: ent.id,
      slug: itemSlug,
      nameVi,
      nameEn,
      iconUrl: ent.icon_url,
      category: cat,
      isTactician,
      components: [comp[0], comp[1]],
      componentSlugs: [slugA, slugB],
      descriptionVi,
      descriptionEn,
    };

    recipes.push(entry);

    const sortedPair = [slugA, slugB].sort().join('::');
    if (!pairLookup.has(sortedPair)) {
      pairLookup.set(sortedPair, entry);
    }

    const listA = byComponentSlug.get(slugA) || [];
    listA.push(entry);
    byComponentSlug.set(slugA, listA);

    if (slugB !== slugA) {
      const listB = byComponentSlug.get(slugB) || [];
      listB.push(entry);
      byComponentSlug.set(slugB, listB);
    }
  }

  return {
    components,
    recipes,
    byComponentSlug,
    findByPair: (rawA: string, rawB: string): DynamicRecipeEntry | null => {
      const a = normalizeItemKey(rawA);
      const b = normalizeItemKey(rawB);
      if (!a || !b) return null;
      return pairLookup.get([a, b].sort().join('::')) ?? null;
    },
    findCraftableFromBench: (benchIds: string[]): DynamicRecipeEntry[] => {
      const freq = new Map<string, number>();
      for (const raw of benchIds) {
        const s = normalizeItemKey(raw);
        if (s) freq.set(s, (freq.get(s) ?? 0) + 1);
      }
      return recipes.filter((r) => {
        const [a, b] = r.componentSlugs;
        if (a === b) return (freq.get(a) ?? 0) >= 2;
        return (freq.get(a) ?? 0) >= 1 && (freq.get(b) ?? 0) >= 1;
      });
    },
  };
}

// ─── Deterministic Set 19 Top 3 Best Champion Holders ───────────────────────

const HOLDER_AD_TRAITS = new Set([
  'Swiftstriker', 'Trickshot', 'Hitmaker', 'Slayer', 'Renegade', '8-Bit', 'Goth',
]);
const HOLDER_AP_TRAITS = new Set([
  'Arcanist', 'Prodigy', 'Encore', 'Composer', 'Windblessed', 'Choreographer', 'Producer',
]);
const HOLDER_TANK_TRAITS = new Set([
  'Bodyguard', 'Juggernaut', 'Frontman', 'Country', 'Record Mogul', 'Beat Master',
]);

type ItemHolderRole = 'ad_crit' | 'as_onhit' | 'ap_caster' | 'bruiser_heal' | 'frontline_tank' | 'flex';

function classifyItemHolderRole(
  itemIdOrSlug: string,
  nameEn = '',
  nameVi = '',
  descVi = ''
): ItemHolderRole {
  const hay = `${itemIdOrSlug} ${nameEn} ${nameVi} ${descVi}`.toLowerCase();
  if (
    /warmog|dragons?claw|bramble|gargoyle|nightharvester|steadfast|frozenheart|protectors?vow|crownguard|ionicspark|spectral|evenshroud|redemption|spiritvisage|sunfire|eternalwinter|hullbreaker|indomitable|innervating|aegisof|forbiddenidol|lightshield|mogulsmail|randuin|moonstone|virtue|shroud|knightsvow|zzrot|chalice/.test(
      hay
    )
  ) {
    if (/chalice/.test(hay)) return 'ap_caster';
    return 'frontline_tank';
  }
  if (
    /bluebuff|shojin|jeweled|rabadon|archangel|morello|voidstaff|statikk|stattik|adaptive|nashor|leviathan|hextech|manazane|muramana|zhonya|blighting|dawncore|eternalpact|horizonfocus|lichbane|luden|seekers|ap|smpt|năng lượng|mana/.test(
      hay
    )
  ) {
    return 'ap_caster';
  }
  if (
    /bloodthirster|titans?resolve|sterak|guardianangel|edgeofnight|handofjustice|unstableconcoction|quicksilver|infinityforce|hellfire|mittens|silvermere|titanichydra|talisman|voidgauntlet|obsidian/.test(
      hay
    )
  ) {
    return 'bruiser_heal';
  }
  if (
    /guinsoo|kraken|runaan|rapidfire|redbuff|collector|gamblers|fishbones|flickerblade|witsend|zeke|tốc đánh|attack speed/.test(
      hay
    )
  ) {
    return 'as_onhit';
  }
  if (
    /infinityedge|lastwhisper|deathblade|giant|madred|powergauntlet|strikersflail|guardbreaker|ad|smck|chí mạng/.test(
      hay
    )
  ) {
    return 'ad_crit';
  }
  return 'flex';
}

function getEmblemComponentRole(compId?: string): ItemHolderRole {
  switch (compId) {
    case 'TFT_Item_BFSword':
    case 'TFT_Item_SparringGloves':
      return 'ad_crit';
    case 'TFT_Item_RecurveBow':
      return 'as_onhit';
    case 'TFT_Item_NeedlesslyLargeRod':
    case 'TFT_Item_TearOfTheGoddess':
      return 'ap_caster';
    case 'TFT_Item_ChainVest':
    case 'TFT_Item_NegatronCloak':
    case 'TFT_Item_GiantsBelt':
      return 'frontline_tank';
    default:
      return 'flex';
  }
}

/**
 * Computes up to `limit` (default 3) deterministic best Set 19 champion holders (`top_relations`)
 * for any Set 19 Emblem (strictly non-native-trait synergistic holders) or item.
 */
export function computeSet19ItemTopHolders(
  itemIdOrSlug: string,
  options?: {
    category?: ItemCategory;
    traitId?: string;
    metaComps?: MetaComp[];
    nameVi?: string;
    nameEn?: string;
    descVi?: string;
    limit?: number;
  }
): EntityTelemetryRelation[] {
  const limit = Math.max(1, options?.limit ?? 3);
  const comps = options?.metaComps && options.metaComps.length > 0 ? options.metaComps : SET19_BASELINE_COMPS;
  const normTarget = normalizeItemKey(itemIdOrSlug);
  const emblemVisual = getSet19EmblemVisual(itemIdOrSlug, options?.nameVi || options?.nameEn);

  // 1. Set 19 Emblem: score non-native champions by trait synergy, comp co-occurrence, stat fit, and cost
  if (emblemVisual || options?.category === 'emblem') {
    const emb = emblemVisual?.emblemDef;
    if (emb) {
      const nativeUnits = SET19_CHAMPIONS.filter(
        (c) => c.traitsEn.includes(emb.traitEn) || c.traits.includes(emb.traitVi)
      );
      const nativeSharedTraits = new Set<string>();
      for (const nu of nativeUnits) {
        for (const tr of nu.traitsEn) {
          if (tr !== emb.traitEn) nativeSharedTraits.add(tr);
        }
      }

      const compTraitCoUnits = new Set<string>();
      for (const comp of comps) {
        const hasTrait = (comp.core_traits || []).some(
          (t) =>
            t.trait_id.toLowerCase() === emb.traitId.toLowerCase() ||
            t.name.toLowerCase() === emb.traitVi.toLowerCase()
        );
        if (hasTrait) {
          for (const u of comp.core_units || []) {
            compTraitCoUnits.add(u.champion_id.toLowerCase());
          }
        }
      }

      const compRole = getEmblemComponentRole(emb.composition[1]);
      const isBandEmblem = emb.accentType === 'band';

      const scored = SET19_CHAMPIONS.filter(
        (c) => !c.traitsEn.includes(emb.traitEn) && !c.traits.includes(emb.traitVi)
      ).map((c) => {
        let score = 0;
        const range = c.range ?? 1;
        const isAd = c.traitsEn.some((t) => HOLDER_AD_TRAITS.has(t));
        const isAp = c.traitsEn.some((t) => HOLDER_AP_TRAITS.has(t));
        const isTank = c.traitsEn.some((t) => HOLDER_TANK_TRAITS.has(t));

        // Prefer high-cap 4g & 5g splash carries/frontline over 1g units
        if (c.cost === 4) score += 34;
        else if (c.cost === 5) score += 30;
        else if (c.cost === 3) score += 18;
        else if (c.cost === 7) score += c.id === 'TFT19_BaronNashor' ? 6 : 22;
        else if (c.cost === 2) score += 8;
        else score += 2;

        // Shared complementary traits with native members of the target trait
        for (const tr of c.traitsEn) {
          if (nativeSharedTraits.has(tr)) {
            score += isBandEmblem ? 14 : 11;
          }
        }

        // Co-occurrence in baseline comps featuring this trait
        if (compTraitCoUnits.has(c.id.toLowerCase())) {
          score += 20;
        }

        // Stat / Role affinity from the emblem's base component & target trait
        if (emb.traitEn === 'Slayer' || emb.traitEn === 'Renegade') {
          score += isAd ? 26 : range <= 2 && !isTank ? 16 : isAp ? -10 : -14;
        } else if (emb.traitEn === 'Swiftstriker') {
          score += isAd && range >= 3 ? 28 : range >= 3 && !isAp ? 14 : -16;
        } else if (emb.traitEn === 'Arcanist' || emb.traitEn === 'Prodigy') {
          score += isAp ? 28 : range >= 3 && !isAd ? 12 : isAd ? -18 : -16;
        } else if (emb.traitEn === 'Bodyguard' || emb.traitEn === 'Juggernaut') {
          score += isTank ? 30 : range <= 2 && !isAd && !isAp ? 10 : -18;
        } else if (compRole === 'ad_crit' || compRole === 'as_onhit') {
          score += isAd ? 22 : range >= 3 && !isAp ? 10 : isTank ? -14 : 4;
        } else if (compRole === 'ap_caster') {
          score += isAp ? 22 : range >= 3 && !isAd ? 10 : isTank ? -14 : 2;
        } else if (compRole === 'frontline_tank') {
          score += isTank ? 22 : range <= 2 ? 8 : -14;
        }

        if (!c.isLocked) score += 3;
        return { champ: c, score };
      });

      scored.sort(
        (a, b) =>
          b.score - a.score ||
          b.champ.cost - a.champ.cost ||
          a.champ.name.localeCompare(b.champ.name, 'en')
      );

      return scored.slice(0, limit).map(({ champ }) => ({
        id: champ.id,
        name: champ.name,
        name_en: champ.nameEn,
        icon_url: getSet19UnitArt(champ.id) ?? champ.icon,
        games_count: 0,
        avg_placement: 4.05,
      }));
    }
  }

  // 2. Non-emblem items (and Tactician items): check meta_comps BiS matches first, then role-fill to limit
  const compScores = new Map<string, { champ: (typeof SET19_CHAMPIONS)[number]; score: number }>();
  const champById = new Map(SET19_CHAMPIONS.map((c) => [c.id.toLowerCase(), c]));

  for (const comp of comps) {
    const avgPlace = Number(comp.avg_placement) || 4.2;
    const weight = Math.max(10, Number(comp.games_count) || 50) * Math.max(0.5, 5.5 - avgPlace);
    for (const u of comp.core_units || []) {
      const champ = champById.get(u.champion_id.toLowerCase());
      if (!champ) continue;
      const matchesBiS = (u.bis_items || []).some((raw) => {
        const key = normalizeItemKey(raw);
        return key === normTarget || ITEM_ALIASES[key] === normTarget || ITEM_ALIASES[normTarget] === key;
      });
      if (!matchesBiS) continue;
      const prev = compScores.get(champ.id);
      if (prev) prev.score += weight;
      else compScores.set(champ.id, { champ, score: weight });
    }
  }

  const chosen: Array<(typeof SET19_CHAMPIONS)[number]> = Array.from(compScores.values())
    .sort((a, b) => b.score - a.score || b.champ.cost - a.champ.cost)
    .slice(0, limit)
    .map((x) => x.champ);

  if (chosen.length < limit) {
    const chosenIds = new Set(chosen.map((c) => c.id));
    const role = classifyItemHolderRole(itemIdOrSlug, options?.nameEn, options?.nameVi, options?.descVi);

    const rankedRoleFill = SET19_CHAMPIONS.filter((c) => !chosenIds.has(c.id))
      .map((c) => {
        const range = c.range ?? 1;
        const isAd = c.traitsEn.some((t) => HOLDER_AD_TRAITS.has(t));
        const isAp = c.traitsEn.some((t) => HOLDER_AP_TRAITS.has(t));
        const isTank = c.traitsEn.some((t) => HOLDER_TANK_TRAITS.has(t));
        let score = c.cost === 4 ? 32 : c.cost === 5 ? 30 : c.cost === 3 ? 16 : c.cost === 7 ? 14 : 6;

        if (role === 'ad_crit' || role === 'as_onhit') {
          score += (isAd && range >= 3 ? 35 : isAd ? 22 : range >= 3 && !isAp ? 14 : -15);
        } else if (role === 'ap_caster') {
          score += (isAp && range >= 3 ? 35 : isAp ? 22 : range >= 3 && !isAd ? 12 : -15);
        } else if (role === 'bruiser_heal') {
          score += (range <= 2 && !isTank ? 30 : range <= 2 ? 18 : -10);
          if (c.traitsEn.includes('Slayer') || c.traitsEn.includes('Renegade')) score += 12;
        } else if (role === 'frontline_tank') {
          score += (isTank && range <= 2 ? 35 : range <= 2 ? 18 : -20);
        } else {
          score += c.cost >= 4 ? 15 : 5;
        }

        if (!c.isLocked) score += 2;
        return { champ: c, score };
      })
      .sort(
        (a, b) =>
          b.score - a.score ||
          b.champ.cost - a.champ.cost ||
          a.champ.name.localeCompare(b.champ.name, 'en')
      );

    for (const candidate of rankedRoleFill) {
      if (chosen.length >= limit) break;
      chosen.push(candidate.champ);
      chosenIds.add(candidate.champ.id);
    }
  }

  return chosen.slice(0, limit).map((champ) => ({
    id: champ.id,
    name: champ.name,
    name_en: champ.nameEn,
    icon_url: getSet19UnitArt(champ.id) ?? champ.icon,
    games_count: 0,
    avg_placement: 4.15,
  }));
}
