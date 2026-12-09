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

import { StaticEntity, CompTraitInfo, TraitEffectTier } from '@/types/tft';
import { officialArt } from '@/lib/assets/official-art';
import { SET19_TRAITS } from './set19-ground-truth';

interface CanonicalTraitSeed {
  id: string;
  name: string;
  name_en?: string;
  icon_url: string;
  breakpoints?: number[];
  traitEffects?: TraitEffectTier[];
  descriptionVi?: string;
  descriptionEn?: string;
  isUnique?: boolean;
}

/**
 * Official Riot Data Dragon / ground-truth Set 19 ("Nhạc Hội Muôn Màu / Prismatic Tour") trait catalog,
 * unified directly with `SET19_TRAITS` patched ground truth.
 */
export const CANONICAL_SET19_TRAITS: CanonicalTraitSeed[] = SET19_TRAITS.map((tr) => ({
  id: tr.id,
  name: tr.name,
  name_en: tr.nameEn,
  // no Data Dragon asset for this when officialArt returns undefined
  icon_url: officialArt('trait', tr.id) ?? tr.iconUrl,
  breakpoints: tr.breakpoints,
  traitEffects: tr.traitEffects,
  descriptionVi: tr.descriptionVi,
  descriptionEn: tr.descriptionEn,
  isUnique: tr.isUnique,
}));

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

  // ── Set 19 Band aliases (all pre-normalized: no spaces, accents, or punctuation) ──
  kda: 'kda',
  kdaunique: 'kda',
  popstars: 'kda',
  truedamage: 'truedamage',
  td: 'truedamage',
  heartsteel: 'heartsteel',
  pentakill: 'pentakill',
  ionicspark: 'ionicspark',
  beachpop: 'beachpop',
  classical: 'classical',
  virtuosos: 'classical',
  rock: 'rock',
  demonvision: 'rock',
  hyperpop: 'hyperpop',
  glitterbomb: 'hyperpop',
  oceansong: 'beachpop',
  gufeng: 'gufeng',
  heavenscale: 'gufeng',
  cophong: 'gufeng',
  illbeats: 'illbeats',
  jazz: 'jazz',
  rnb: 'rnb',
  rb: 'rnb',
  edm: 'edm',
  mosher: 'slayer',
  garenuniquetrait: 'synthwave',
  twistedfateuniquetrait: 'tango',
  zeriuniquetrait: 'goth',
  drmundouniquetrait: 'recordmogul',
  nunuuniquetrait: 'disco',
  relluniquetrait: 'beatmaster',
  teemouniquetrait: 'hypeman',
  amumuuniquetrait: 'emo',
  malzaharuniquetrait: 'composer',
  jannauniquetrait: 'windblessed',
  missfortuneuniquetrait: '8bit',
  alistaruniquetrait: 'country',
  gwenuniquetrait: 'melodicheart',

  // ── Set 19 Class aliases ─────────────────────────────────────────────────────
  collab: 'collab',
  hoptac: 'collab',
  manager: 'manager',
  quanly: 'manager',
  choreographer: 'choreographer',
  biendao: 'choreographer',
  encore: 'encore',
  taidien: 'encore',
  frontman: 'frontman',
  chuxuong: 'frontman',
  hatchinh: 'frontman',
  hitmaker: 'hitmaker',
  taohit: 'hitmaker',
  prodigy: 'prodigy',
  thandong: 'prodigy',
  phithuong: 'prodigy',
  renegade: 'renegade',
  ngoaidao: 'renegade',
  dote: 'slayer',
  swiftstriker: 'swiftstriker',
  tockick: 'swiftstriker',
  tockich: 'swiftstriker',
  trickshot: 'trickshot',
  xathuatsu: 'trickshot',
  arcanist: 'arcanist',
  phapsu: 'arcanist',
  bodyguard: 'bodyguard',
  vesi: 'bodyguard',
  juggernaut: 'juggernaut',
  dungsi: 'juggernaut',

  // ── Set 19 Unique / Solo traits (EN & VI folded) ─────────────────────────────
  onemonsterband: 'onemonsterband',
  doctauquaivat: 'onemonsterband',
  quaivatsolo: 'onemonsterband',
  boyband: 'boyband',
  bannhacmynam: 'boyband',
  producer: 'producer',
  nhasanxuat: 'producer',
  tango: 'tango',
  recordmogul: 'recordmogul',
  trumphathanh: 'recordmogul',
  hangdia: 'recordmogul',
  '8bit': '8bit',
  eightbit: '8bit',
  mariachi: 'mariachi',
  beatmaster: 'beatmaster',
  bacthaytiettau: 'beatmaster',
  phoinhip: 'beatmaster',
  disco: 'disco',
  goth: 'goth',
  windblessed: 'windblessed',
  phongchuc: 'windblessed',
  anphong: 'windblessed',
  freestyle: 'freestyle',
  phongcachtudo: 'freestyle',
  hypeman: 'hypeman',
  hoatnaovien: 'hypeman',
  khuaydong: 'hypeman',
  melodicheart: 'melodicheart',
  traitimgiaidieu: 'melodicheart',
  duduong: 'melodicheart',
  country: 'country',
  dongque: 'country',
  synthwave: 'synthwave',
  composer: 'composer',
  nhactruong: 'composer',
  nhacsi: 'composer',
  emo: 'emo',
  camxuc: 'emo',
  indie: 'indie',
  indiengoisaomoi: 'indie',
  ngoisaomoi: 'indie',
  tanbinh: 'indie',
  risingstar: 'indie',
  superstar: 'indie',
};

function foldUnicode(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

/**
 * Normalizes a trait ID, `apiName`, or name into a clean lowercase alphanumeric lookup token.
 * Folds Vietnamese diacritics, strips set prefixes (`TFT19_`, `TFT18_`, `DA_18_`, `DA_`),
 * trailing 2-digit set suffixes (`18`, `19`), underscores, spaces, and punctuation.
 */
export function normalizeTraitKey(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';
  const stripped = raw
    .trim()
    .toLowerCase()
    .replace(/^tft\d+_trait_/, '')
    .replace(/^tft_trait_/, '')
    .replace(/^tft\d+_/, '')
    .replace(/^tft_/, '')
    .replace(/^da_\d+_/, '')
    .replace(/^da_/, '')
    .replace(/^set\d+_/, '')
    .replace(/\d{2,}$/, '');
  return foldUnicode(stripped).replace(/[^a-z0-9]/g, '');
}

/**
 * Detects hidden, internal, or unlocalized dummy trait strings that must NEVER
 * appear as raw UI trait pills (e.g., IDs containing `UniqueTrait`, starting with
 * `DA_` / `TFT`, containing underscores or trailing set digits, or raw CDragon keys).
 * Explicitly permits `'8-Bit'` while blocking internal IDs.
 */
export function isHiddenOrDummyTrait(value?: string | null): boolean {
  if (!value || typeof value !== 'string') return true;
  const trimmed = value.trim();
  if (!trimmed) return true;

  const lower = trimmed.toLowerCase();
  if (lower === '8-bit' || lower === '8bit') return false;

  if (
    lower.includes('uniquetrait') ||
    lower.includes('dummy') ||
    lower.includes('placeholder') ||
    lower.includes('tft_trait_') ||
    lower.includes('game_trait_') ||
    lower.startsWith('da_') ||
    lower.startsWith('tft') ||
    /^set\d+_/i.test(lower) ||
    lower.startsWith('@') ||
    trimmed.includes('_') ||
    /\d{2,}$/.test(trimmed)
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
    const aliasedId = TRAIT_KEY_ALIASES[cleanId];
    if (aliasedId) map.set(aliasedId, entity);
  }

  if (entity.name && !isHiddenOrDummyTrait(entity.name)) {
    map.set(entity.name, entity);
    map.set(entity.name.toLowerCase(), entity);
    const cleanName = normalizeTraitKey(entity.name);
    if (cleanName) {
      map.set(cleanName, entity);
      const aliasedName = TRAIT_KEY_ALIASES[cleanName];
      if (aliasedName) map.set(aliasedName, entity);
    }
  }

  const nameEn = entity.name_en || entity.mechanics?.name_en;
  if (nameEn && !isHiddenOrDummyTrait(nameEn)) {
    map.set(nameEn, entity);
    map.set(nameEn.toLowerCase(), entity);
    const cleanEn = normalizeTraitKey(nameEn);
    if (cleanEn) {
      map.set(cleanEn, entity);
      const aliasedEn = TRAIT_KEY_ALIASES[cleanEn];
      if (aliasedEn) map.set(aliasedEn, entity);
    }
  }
}

/**
 * Builds an $O(1)$ lookup map from Supabase `static_entities` (`entity_type = 'trait'`),
 * seeded with verified Set 19 (or Set 18) traits as offline fallback so live DB rows take top priority.
 */
export function buildTraitEntityMap(
  entities: StaticEntity[] = [],
  activeSetId: string = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19'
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
        ...(seed.name_en ? { name_en: seed.name_en } : {}),
        icon_url: seed.icon_url,
        cost: 0,
        traits: [seed.name],
        stats: {
          breakpoints: seed.breakpoints,
          ...(seed.traitEffects ? { traitEffects: seed.traitEffects } : {}),
          descriptionVi: seed.descriptionVi,
          descriptionEn: seed.descriptionEn,
        },
        mechanics: {
          type: 'standard',
          ...(seed.name_en ? { name_en: seed.name_en } : {}),
          ...(seed.descriptionVi ? { desc_vi: seed.descriptionVi } : {}),
          ...(seed.descriptionEn ? { desc_en: seed.descriptionEn } : {}),
        },
      });
    }
  }

  // 2. Index live `static_entities` rows on top (authoritative identity + patched telemetry/icons)
  for (const entity of entities) {
    if (entity.entity_type && entity.entity_type !== 'trait') continue;
    // Skip any corrupted/dummy DB row whose localized `name` is itself internal
    if (!entity.name || isHiddenOrDummyTrait(entity.name)) continue;
    const canonicalSeed = activeSetId.toUpperCase().includes('19')
      ? CANONICAL_SET19_TRAITS.find(
          (trait) => trait.id.toLowerCase() === entity.id.toLowerCase()
        )
      : undefined;
    if (canonicalSeed) {
      indexTraitEntity(map, {
        ...entity,
        icon_url: canonicalSeed.icon_url || entity.icon_url,
        stats: {
          ...entity.stats,
          ...(canonicalSeed.breakpoints ? { breakpoints: canonicalSeed.breakpoints } : {}),
          ...(canonicalSeed.traitEffects ? { traitEffects: canonicalSeed.traitEffects } : {}),
          ...(canonicalSeed.descriptionVi ? { descriptionVi: canonicalSeed.descriptionVi } : {}),
          ...(canonicalSeed.descriptionEn ? { descriptionEn: canonicalSeed.descriptionEn } : {}),
        },
        mechanics: {
          ...entity.mechanics,
          ...(canonicalSeed.descriptionVi ? { desc_vi: canonicalSeed.descriptionVi } : {}),
          ...(canonicalSeed.descriptionEn ? { desc_en: canonicalSeed.descriptionEn } : {}),
        },
      });
    } else {
      indexTraitEntity(map, entity);
    }
  }

  return map;
}

const DEFAULT_FALLBACK_MAPS = new Map<string, Map<string, StaticEntity>>();

function getDefaultTraitMap(): Map<string, StaticEntity> {
  const setId = (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_ACTIVE_SET_ID) || 'TFT19';
  let cached = DEFAULT_FALLBACK_MAPS.get(setId);
  if (!cached) {
    cached = buildTraitEntityMap([], setId);
    DEFAULT_FALLBACK_MAPS.set(setId, cached);
  }
  return cached;
}

/**
 * Resolves a trait `id`, `apiName`, or `name` against `static_entities` (`entity_type = 'trait'`).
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
    (clean ? traitMap.get(`tft19_${clean}`) : undefined) ??
    (clean ? traitMap.get(`tft19_trait_${clean}`) : undefined) ??
    (clean ? traitMap.get(`set19_${clean}`) : undefined) ??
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
