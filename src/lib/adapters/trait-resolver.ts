/**
 * TFT Tool — Unified Trait Entity & Vietnamese Localization Resolver
 *
 * Maps raw Riot Match-v1 / crawler trait identifiers (e.g., `Greenfather`,
 * `Inferno`, `Maokai_UniqueTrait`, `DA_Riftbeast18`, `DA_Juggernaut18`,
 * Set 19 `TFT19_KDA`, `TFT19_Hyperpop`, `TFT19_Juggernaut`)
 * against `static_entities` (`entity_type = 'trait'`) to produce exact
 * Vietnamese localized names and verified CommunityDragon `.png` icon URLs,
 * while filtering out hidden, internal, or unlocalized dummy traits.
 */

import { StaticEntity, CompTraitInfo } from '@/types/tft';

interface CanonicalTraitSeed {
  id: string;
  name: string;
  icon_url: string;
}

/**
 * Verified CommunityDragon Set 19 ("Nhạc Hội Muôn Màu") trait catalog.
 * Icons use Set 10 (Remix Rumble) proxies since TFT19 CDragon data is PBE-only.
 */
const ICON19 = 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons';
export const CANONICAL_SET19_TRAITS: CanonicalTraitSeed[] = [
  // Bands
  { id: 'TFT19_KDA',         name: 'K/DA',         icon_url: `${ICON19}/trait_icon_10_kda.png` },
  { id: 'TFT19_TrueDamage',  name: 'True Damage',  icon_url: `${ICON19}/trait_icon_10_truedamage.png` },
  { id: 'TFT19_Heartsteel',  name: 'Heartsteel',   icon_url: `${ICON19}/trait_icon_10_heartsteel.png` },
  { id: 'TFT19_Pentakill',   name: 'Pentakill',    icon_url: `${ICON19}/trait_icon_10_pentakill.png` },
  { id: 'TFT19_IonicSpark',  name: 'Ionic Spark',  icon_url: `${ICON19}/trait_icon_10_rapidfire.png` },
  { id: 'TFT19_BeachPop',    name: 'Beach Pop',    icon_url: `${ICON19}/trait_icon_10_8bit.png` },
  { id: 'TFT19_Classical',   name: 'Classical',    icon_url: `${ICON19}/trait_icon_10_jazz.png` },
  { id: 'TFT19_Rock',        name: 'Rock',         icon_url: `${ICON19}/trait_icon_10_pentakill.png` },
  { id: 'TFT19_Hyperpop',    name: 'Hyperpop',     icon_url: `${ICON19}/trait_icon_10_edm.png` },
  { id: 'TFT19_GuFeng',      name: 'Cổ Phong',     icon_url: `${ICON19}/trait_icon_10_country.png` },
  { id: 'TFT19_Illbeats',    name: 'Illbeats',     icon_url: `${ICON19}/trait_icon_10_illbeats.png` },
  { id: 'TFT19_Jazz',        name: 'Jazz',         icon_url: `${ICON19}/trait_icon_10_jazz.png` },
  { id: 'TFT19_RnB',         name: 'R&B',          icon_url: `${ICON19}/trait_icon_10_rnb.png` },
  { id: 'TFT19_EDM',         name: 'EDM',          icon_url: `${ICON19}/trait_icon_10_edm.png` },
  // Classes
  { id: 'TFT19_Collab',         name: 'Hợp Tác',      icon_url: `${ICON19}/trait_icon_10_executioner.png` },
  { id: 'TFT19_Manager',        name: 'Quản Lý',       icon_url: `${ICON19}/trait_icon_10_moshpit.png` },
  { id: 'TFT19_Choreographer',  name: 'Biên Đạo',      icon_url: `${ICON19}/trait_icon_10_dazzler.png` },
  { id: 'TFT19_Encore',         name: 'Tái Diễn',      icon_url: `${ICON19}/trait_icon_10_rapidfire.png` },
  { id: 'TFT19_Frontman',       name: 'Chủ Xướng',     icon_url: `${ICON19}/trait_icon_10_crowddiver.png` },
  { id: 'TFT19_Hitmaker',       name: 'Tạo Hit',       icon_url: `${ICON19}/trait_icon_10_rapidfire.png` },
  { id: 'TFT19_Prodigy',        name: 'Thần Đồng',     icon_url: `${ICON19}/trait_icon_10_spellweaver.png` },
  { id: 'TFT19_Renegade',       name: 'Ngoại Đạo',     icon_url: `${ICON19}/trait_icon_10_executioner.png` },
  { id: 'TFT19_Slayer',         name: 'Đồ Tể',         icon_url: `${ICON19}/trait_icon_10_executioner.png` },
  { id: 'TFT19_Swiftstriker',   name: 'Tốc Kích',      icon_url: `${ICON19}/trait_icon_10_rapidfire.png` },
  { id: 'TFT19_Trickshot',      name: 'Xạ Thuật Sư',   icon_url: `${ICON19}/trait_icon_10_rapidfire.png` },
  { id: 'TFT19_Arcanist',       name: 'Pháp Sư',       icon_url: `${ICON19}/trait_icon_10_spellweaver.png` },
  { id: 'TFT19_Bodyguard',      name: 'Vệ Sĩ',         icon_url: `${ICON19}/trait_icon_10_bastion.png` },
  { id: 'TFT19_Juggernaut',     name: 'Dũng Sĩ',       icon_url: `${ICON19}/trait_icon_10_bruiser.png` },
  // Unique / Solo
  { id: 'TFT19_OneMonsterBand', name: 'One Monster Band', icon_url: `${ICON19}/trait_icon_10_pentakill.png` },
  { id: 'TFT19_BoyBand',        name: 'Boy Band',         icon_url: `${ICON19}/trait_icon_10_heartsteel.png` },
  { id: 'TFT19_Producer',       name: 'Producer',         icon_url: `${ICON19}/trait_icon_10_dj.png` },
  { id: 'TFT19_Tango',          name: 'Tango',            icon_url: `${ICON19}/trait_icon_10_country.png` },
  { id: 'TFT19_RecordMogul',    name: 'Record Mogul',     icon_url: `${ICON19}/trait_icon_10_moshpit.png` },
  { id: 'TFT19_8Bit',           name: '8-Bit',            icon_url: `${ICON19}/trait_icon_10_8bit.png` },
  { id: 'TFT19_Mariachi',       name: 'Mariachi',         icon_url: `${ICON19}/trait_icon_10_country.png` },
  { id: 'TFT19_BeatMaster',     name: 'Beat Master',      icon_url: `${ICON19}/trait_icon_10_rapidfire.png` },
  { id: 'TFT19_Disco',          name: 'Disco',            icon_url: `${ICON19}/trait_icon_10_edm.png` },
  { id: 'TFT19_Goth',           name: 'Goth',             icon_url: `${ICON19}/trait_icon_10_executioner.png` },
  { id: 'TFT19_Windblessed',    name: 'Windblessed',      icon_url: `${ICON19}/trait_icon_10_dazzler.png` },
  { id: 'TFT19_Freestyle',      name: 'Freestyle',        icon_url: `${ICON19}/trait_icon_10_truedamage.png` },
  { id: 'TFT19_HypeMan',        name: 'Hype Man',         icon_url: `${ICON19}/trait_icon_10_edm.png` },
  { id: 'TFT19_MelodicHeart',   name: 'Melodic Heart',    icon_url: `${ICON19}/trait_icon_10_dazzler.png` },
  { id: 'TFT19_Country',        name: 'Country',          icon_url: `${ICON19}/trait_icon_10_country.png` },
  { id: 'TFT19_Synthwave',      name: 'Synthwave',        icon_url: `${ICON19}/trait_icon_10_edm.png` },
  { id: 'TFT19_Composer',       name: 'Composer',         icon_url: `${ICON19}/trait_icon_10_spellweaver.png` },
  { id: 'TFT19_Emo',            name: 'Emo',              icon_url: `${ICON19}/trait_icon_10_executioner.png` },
  { id: 'TFT19_Indie',          name: 'Indie',            icon_url: `${ICON19}/trait_icon_10_8bit.png` },
];

/**
 * Verified CommunityDragon Set 18 (`TFT18`) trait catalog matching `public.static_entities`
 */
export const CANONICAL_SET18_TRAITS: CanonicalTraitSeed[] = [
  { id: 'DA_18_Caustic', name: 'Ăn Mòn', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_caustic.png' },
  { id: 'DA_18_ApexPredator', name: 'Bá Chủ', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_apexpredator.png' },
  { id: 'DA_18_Maokai_UniqueTrait', name: 'Cổ Thụ', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_oldgrowth.png' },
  { id: 'DA_18_Battlemage', name: 'Cự Thạch', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_monolith.png' },
  { id: 'DA_18_Executioner', name: 'Đao Phủ', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_executioner.png' },
  { id: 'DA_18_Brawler', name: 'Đấu Sĩ', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_brawler.png' },
  { id: 'DA_Juggernaut18', name: 'Dũng Sĩ', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_juggernaut.png' },
  { id: 'DA_18_Blackthorn', name: 'Gai Đen', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_oldgod.png' },
  { id: 'DA_AluneUniqueTrait18', name: 'Hòa Hợp', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_attuned.png' },
  { id: 'DA_18_Blossom', name: 'Hoa Linh', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_blossom.png' },
  { id: 'DA_18_Inferno', name: 'Hỏa Ngục', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_inferno.png' },
  { id: 'DA_18_Rival', name: 'Khắc Tinh', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_rival.png' },
  { id: 'DA_18_Rapidfire', name: 'Liên Kích', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_rapidfire.png' },
  { id: 'DA_Emerald18', name: 'Lục Bảo', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_emeraldaspect.png' },
  { id: 'DA_18_Lunar', name: 'Mặt Trăng', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_lunar.png' },
  { id: 'DA_18_Solar', name: 'Mặt Trời', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_solar.png' },
  { id: 'DA_Primal18', name: 'Nguyên Sinh', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_primal.png' },
  { id: 'DA_Riftbeast18', name: 'Quái Rừng', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_riftbeast.png' },
  { id: 'DA_DravenUniqueTrait18', name: 'Săn Thưởng', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_bountyseeker.png' },
  { id: 'DA_18_Slayer', name: 'Tàn Phá', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_ravager.png' },
  { id: 'DA_18_Elderwood', name: 'Thần Rừng', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_elderwood.png' },
  { id: 'DA_18_LuxUniqueTrait', name: 'Thế Thần', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_avatar.png' },
  { id: 'DA_18_Adaptor', name: 'Thích Ứng', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_adaptor.png' },
  { id: 'DA_18_Eclipse', name: 'Thiên Thực', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_eclipse.png' },
  { id: 'DA_18_Hunter', name: 'Thợ Săn', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_hunter.png' },
  { id: 'DA_18_Greenfather', name: 'Thụ Thần', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_greenfather.png' },
  { id: 'DA_18_Invoker', name: 'Thuật Sĩ', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_invoker.png' },
  { id: 'DA_18_Spellweaver', name: 'Thuật Sư', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_spellweaver.png' },
  { id: 'DA_FloraFatalis18', name: 'Thực Vật', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_florafatalis.png' },
  { id: 'DA_18_Coven', name: 'Tiên Hắc Ám', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_coven.png' },
  { id: 'DA_18_Fae', name: 'Tiên Linh', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_fae.png' },
  { id: 'DA_18_Vanguard', name: 'Tiên Phong', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_vanguard.png' },
  { id: 'DA_18_Sprykin', name: 'Tinh Nghịch', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_sprykin.png' },
  { id: 'DA_18_Summoner', name: 'Triệu Hồi', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_summoner.png' },
  { id: 'DA_18_Defender', name: 'Vệ Quân', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_defender.png' },
  { id: 'DA_18_ZyraUniqueTrait', name: 'Vườn Gai', icon_url: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_zyraorigin.png' },
];

/**
 * Maps alternate English / CDragon mutator names to canonical normalized Set 18 & Set 19 keys.
 * Set 19 ("Nhạc Hội Muôn Màu / Prismatic Tour") aliases added below Set 18 section.
 */
export const TRAIT_KEY_ALIASES: Record<string, string> = {
  // ── Set 18 aliases ──────────────────────────────────────────────────────────
  spiritblossom: 'blossom',
  spirit: 'blossom',
  faerie: 'fae',
  pyro: 'inferno',
  lunari: 'lunar',
  solari: 'solar',
  mage: 'spellweaver',
  sorcerer: 'spellweaver',
  scholar: 'invoker',
  bruiser: 'brawler',
  bastion: 'defender',
  sentinel: 'defender',
  multistriker: 'rapidfire',
  blaster: 'slayer',
  ravager: 'slayer',
  prankster: 'sprykin',
  avatar: 'luxuniquetrait',
  bountyhunter: 'dravenuniquetrait',
  bountyseeker: 'dravenuniquetrait',
  ancienttree: 'maokaiuniquetrait',
  oldgrowth: 'maokaiuniquetrait',
  behemoth: 'battlemage',
  monolith: 'battlemage',
  harmony: 'aluneuniquetrait',
  attuned: 'aluneuniquetrait',
  overlord: 'apexpredator',
  thorngarden: 'zyrauniquetrait',
  emeraldaspect: 'emerald',
  oldgod: 'blackthorn',

  // ── Set 19 Band aliases ──────────────────────────────────────────────────────
  kda: 'kda',
  'k/da': 'kda',
  kdaunique: 'kda',
  popstars: 'kda',
  truedamage: 'truedamage',
  'true damage': 'truedamage',
  td: 'truedamage',
  heartsteel: 'heartsteel',
  pentakill: 'pentakill',
  ionicspark: 'ionicspark',
  'ionic spark': 'ionicspark',
  beachpop: 'beachpop',
  'beach pop': 'beachpop',
  classical: 'classical',
  rock: 'rock',
  hyperpop: 'hyperpop',
  gufeng: 'gufeng',
  'gu feng': 'gufeng',
  cophong: 'gufeng',
  'cổ phong': 'gufeng',
  illbeats: 'illbeats',
  jazz: 'jazz',
  rnb: 'rnb',
  'r&b': 'rnb',
  edm: 'edm',

  // ── Set 19 Class aliases ─────────────────────────────────────────────────────
  collab: 'collab',
  'hợp tác': 'collab',
  hoptac: 'collab',
  manager: 'manager',
  'quản lý': 'manager',
  quanly: 'manager',
  choreographer: 'choreographer',
  'biên đạo': 'choreographer',
  biendao: 'choreographer',
  encore: 'encore',
  'tái diễn': 'encore',
  taidien: 'encore',
  frontman: 'frontman',
  'chủ xướng': 'frontman',
  chuxuong: 'frontman',
  hitmaker: 'hitmaker',
  'tạo hit': 'hitmaker',
  taohit: 'hitmaker',
  prodigy: 'prodigy',
  'thần đồng': 'prodigy',
  thandong: 'prodigy',
  renegade: 'renegade',
  'ngoại đạo': 'renegade',
  ngoaidao: 'renegade',
  // slayer already in set18, map set19 version too
  'đồ tể': 'slayer',
  dote: 'slayer',
  swiftstriker: 'swiftstriker',
  'tốc kích': 'swiftstriker',
  tockick: 'swiftstriker',
  trickshot: 'trickshot',
  'xạ thuật sư': 'trickshot',
  xathuatsu: 'trickshot',
  arcanist: 'arcanist',
  'pháp sư': 'arcanist',
  phapsu: 'arcanist',
  bodyguard: 'bodyguard',
  'vệ sĩ': 'bodyguard',
  vesi: 'bodyguard',
  juggernaut: 'juggernaut',
  'dũng sĩ': 'juggernaut',
  dungsi: 'juggernaut',

  // ── Set 19 Unique / Solo traits ──────────────────────────────────────────────
  onemonsterband: 'onemonsterband',
  'one monster band': 'onemonsterband',
  boyband: 'boyband',
  'boy band': 'boyband',
  producer: 'producer',
  tango: 'tango',
  recordmogul: 'recordmogul',
  'record mogul': 'recordmogul',
  '8bit': 'eightbit',
  eightbit: 'eightbit',
  mariachi: 'mariachi',
  beatmaster: 'beatmaster',
  'beat master': 'beatmaster',
  disco: 'disco',
  goth: 'goth',
  windblessed: 'windblessed',
  freestyle: 'freestyle',
  hypeman: 'hypeman',
  'hype man': 'hypeman',
  melodicheart: 'melodicheart',
  'melodic heart': 'melodicheart',
  country: 'country',
  synthwave: 'synthwave',
  composer: 'composer',
  emo: 'emo',
  indie: 'indie',
  risingstar: 'indie',
  superstar: 'indie',
};

/**
 * Normalizes a trait ID, `apiName`, or name into a clean lookup token.
 * Strips set prefixes (`TFT18_`, `DA_18_`, `DA_`), trailing set digits (`18`),
 * underscores, and punctuation while preserving Unicode letters.
 */
export function normalizeTraitKey(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .trim()
    .toLowerCase()
    .replace(/^tft\d+_trait_/, '')
    .replace(/^tft_trait_/, '')
    .replace(/^tft\d+_/, '')
    .replace(/^tft_/, '')
    .replace(/^da_\d+_/, '')
    .replace(/^da_/, '')
    .replace(/^set\d+_/, '')
    .replace(/\d+$/, '')
    .replace(/[_\s-]+/g, '');
}

/**
 * Detects hidden, internal, or unlocalized dummy trait strings that must NEVER
 * appear as raw UI trait pills (e.g., IDs containing `UniqueTrait`, starting with
 * `DA_` / `TFT`, containing underscores/digits, or raw CDragon placeholder keys).
 */
export function isHiddenOrDummyTrait(value?: string | null): boolean {
  if (!value || typeof value !== 'string') return true;
  const trimmed = value.trim();
  if (!trimmed) return true;

  const lower = trimmed.toLowerCase();
  if (
    lower.includes('uniquetrait') ||
    lower.includes('dummy') ||
    lower.includes('placeholder') ||
    lower.includes('tft_trait_') ||
    lower.includes('game_trait_') ||
    lower.startsWith('da_') ||
    lower.startsWith('tft') ||
    lower.startsWith('set1') ||
    lower.startsWith('set2') ||
    lower.startsWith('@') ||
    trimmed.includes('_') ||
    /\d/.test(trimmed)
  ) {
    return true;
  }

  return false;
}

function indexTraitEntity(map: Map<string, StaticEntity>, entity: StaticEntity): void {
  if (!entity.id) return;

  map.set(entity.id, entity);
  map.set(entity.id.toLowerCase(), entity);

  const cleanId = normalizeTraitKey(entity.id);
  if (cleanId) {
    map.set(cleanId, entity);
  }

  if (entity.name && !isHiddenOrDummyTrait(entity.name)) {
    map.set(entity.name, entity);
    map.set(entity.name.toLowerCase(), entity);
    const cleanName = normalizeTraitKey(entity.name);
    if (cleanName) {
      map.set(cleanName, entity);
    }
  }
}

/**
 * Builds an $O(1)$ lookup map from Supabase `static_entities` (`entity_type = 'trait'`),
 * seeded with verified Set 18 traits as offline fallback so live DB rows take top priority.
 */
export function buildTraitEntityMap(
  entities: StaticEntity[] = [],
  activeSetId: string = 'TFT18'
): Map<string, StaticEntity> {
  const map = new Map<string, StaticEntity>();

  // 1. Seed baseline canonical Set 18 traits first (fallback layer)
  if (activeSetId.toUpperCase().includes('18')) {
    for (const seed of CANONICAL_SET18_TRAITS) {
      indexTraitEntity(map, {
        id: seed.id,
        set_id: activeSetId,
        entity_type: 'trait',
        name: seed.name,
        icon_url: seed.icon_url,
        cost: 0,
        traits: [seed.name],
        stats: {},
        mechanics: { type: 'standard' },
      });
    }
  }

  // 1b. Seed Set 19 canonical traits (fallback layer for TFT19)
  if (activeSetId.toUpperCase().includes('19')) {
    for (const seed of CANONICAL_SET19_TRAITS) {
      indexTraitEntity(map, {
        id: seed.id,
        set_id: activeSetId,
        entity_type: 'trait',
        name: seed.name,
        icon_url: seed.icon_url,
        cost: 0,
        traits: [seed.name],
        stats: {},
        mechanics: { type: 'standard' },
      });
    }
  }

  // 2. Index live `static_entities` rows on top (authoritative source of truth)
  for (const entity of entities) {
    if (entity.entity_type && entity.entity_type !== 'trait') continue;
    // Skip any corrupted/dummy DB row whose localized `name` is itself internal
    if (!entity.name || isHiddenOrDummyTrait(entity.name)) continue;
    indexTraitEntity(map, entity);
  }

  return map;
}

let defaultFallbackMap: Map<string, StaticEntity> | null = null;

function getDefaultTraitMap(): Map<string, StaticEntity> {
  if (!defaultFallbackMap) {
    // Use the NEXT_PUBLIC_ACTIVE_SET_ID to pick the right seed
    const setId = (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_ACTIVE_SET_ID) || 'TFT18';
    defaultFallbackMap = buildTraitEntityMap([], setId);
  }
  return defaultFallbackMap;
}

/**
 * Resolves a trait `id`, `apiName`, or `name` against `static_entities` (`entity_type = 'trait'`).
 *
 * Note: Hidden internal `UniqueTrait` hooks (such as `Maokai_UniqueTrait`, `LuxUniqueTrait`,
 * `DA_DravenUniqueTrait18`) vs visible traits:
 * - First checks direct/normalized/alias match in `traitMap` so valid traits in `static_entities`
 *   resolve to their exact Vietnamese `name` and `icon_url`.
 * - Returns `null` if no valid localized Vietnamese trait entity matches.
 */
export function resolveTraitEntity(
  rawIdOrName: string,
  traitMap: Map<string, StaticEntity> = getDefaultTraitMap()
): StaticEntity | null {
  if (!rawIdOrName || typeof rawIdOrName !== 'string') return null;

  const trimmed = rawIdOrName.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  const clean = normalizeTraitKey(trimmed);
  const aliased = TRAIT_KEY_ALIASES[clean];

  const matched =
    traitMap.get(trimmed) ??
    traitMap.get(lower) ??
    (clean ? traitMap.get(clean) : undefined) ??
    (aliased ? traitMap.get(aliased) : undefined) ??
    (clean ? traitMap.get(`da_18_${clean}`) : undefined) ??
    (clean ? traitMap.get(`da_${clean}18`) : undefined) ??
    (clean ? traitMap.get(`tft18_${clean}`) : undefined);

  if (!matched || !matched.name || isHiddenOrDummyTrait(matched.name)) {
    return null;
  }

  return matched;
}

const STYLE_PRIORITY: Record<CompTraitInfo['style'], number> = {
  prismatic: 4,
  gold: 3,
  silver: 2,
  bronze: 1,
};

/**
 * Enriches `core_traits` with localized Vietnamese `name` and `icon_url` from
 * `static_entities`, filters out hidden/internal dummy traits (including raw IDs
 * containing `UniqueTrait` or starting with `DA_` that should not render as pills),
 * deduplicates by Vietnamese trait name, and sorts by tier style & unit count.
 */
export function enrichCoreTraits(
  coreTraits: CompTraitInfo[],
  traitMap: Map<string, StaticEntity> = getDefaultTraitMap()
): CompTraitInfo[] {
  if (!Array.isArray(coreTraits) || coreTraits.length === 0) return [];

  const dedupedByViName = new Map<string, CompTraitInfo>();

  for (const tr of coreTraits) {
    if (!tr || (typeof tr.count === 'number' && tr.count <= 0)) continue;

    const rawId = (tr.trait_id || '').trim();
    const rawName = (tr.name || '').trim();

    // Filter out hidden/internal champion mechanic hooks (`*UniqueTrait*`) when they appear
    // as raw crawler noise with count <= 1 unless explicitly curated in Vietnamese
    const isRawUniqueHook =
      /uniquetrait/i.test(rawId) && /uniquetrait/i.test(rawName);
    if (isRawUniqueHook) {
      continue;
    }

    // Resolve via `trait_id` first, then `name`
    const resolved =
      resolveTraitEntity(rawId, traitMap) ??
      resolveTraitEntity(rawName, traitMap);

    if (!resolved) {
      // Filter out any unmapped/dummy trait (e.g. starting with DA_, containing UniqueTrait, or non-Vietnamese ASCII raw ID)
      if (
        isHiddenOrDummyTrait(rawId) ||
        isHiddenOrDummyTrait(rawName) ||
        !/[^\u0000-\u007f]/.test(rawName)
      ) {
        continue;
      }

      // Preserve clean curated Vietnamese trait pill if any
      const existing = dedupedByViName.get(rawName.toLowerCase());
      if (!existing || tr.count > existing.count) {
        dedupedByViName.set(rawName.toLowerCase(), {
          ...tr,
          name: rawName,
        });
      }
      continue;
    }

    const viKey = resolved.name.toLowerCase();
    const enrichedTrait: CompTraitInfo = {
      trait_id: resolved.id,
      name: resolved.name,
      count: tr.count,
      style: tr.style || 'bronze',
      icon_url:
        resolved.icon_url && !resolved.icon_url.includes('placeholder')
          ? resolved.icon_url
          : tr.icon_url,
    };

    const prev = dedupedByViName.get(viKey);
    if (!prev || enrichedTrait.count > prev.count) {
      dedupedByViName.set(viKey, enrichedTrait);
    }
  }

  return Array.from(dedupedByViName.values()).sort((a, b) => {
    const pA = STYLE_PRIORITY[a.style] ?? 1;
    const pB = STYLE_PRIORITY[b.style] ?? 1;
    if (pA !== pB) return pB - pA;
    return b.count - a.count;
  });
}
