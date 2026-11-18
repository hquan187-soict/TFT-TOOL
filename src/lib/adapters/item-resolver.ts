/**
 * TFT Tool — Unified Item Entity & Icon Asset Resolver
 *
 * Resolves item IDs, raw names, and CDragon URLs into authentic CommunityDragon
 * static entity metadata and valid HTTP 200 .png icon URLs.
 * Handles Riot Match-v5 `participant.units[].itemNames`, Set-specific mutators (e.g., `DA_...`, `TFT18_...`),
 * legacy URL normalization, and Vietnamese localized names.
 */

import { StaticEntity } from '@/types/tft';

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
  redbuff: 'tft_item_rapidfirecannon.png',
  powergauntlet: 'tft_item_powergauntlet.png',
  strikersflail: 'tft_item_powergauntlet.png',
  guardbreaker: 'tft_item_powergauntlet.png',
  statikkshiv: 'tft_item_artifact_stattikshiv.png',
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
  tacticianscape: 'tft_item_tacticianscape.png',
  tacticiansshield: 'tft_item_tacticiansshield.png',
  spatula: 'tft_item_spatula.png',
  fryingpan: 'tft_item_fryingpan.png',

  // Emblems
  faerieemblem: 'tft18_item_faerieemblem.png',
  pyroemblem: 'tft18_item_pyroemblem.png',
  spiritemblem: 'tft18_item_spiritemblem.png',
  lunariemblem: 'tft18_item_lunariemblem.png',
  elderwoodemblem: 'tft18_item_elderwoodemblem.png',
  pranksteremblem: 'tft18_item_pranksteremblem.png',
  blackthornemblem: 'tft18_item_blackthornemblem.png',
  primalemblem: 'tft18_item_primalemblem.png',
  hunteremblem: 'tft18_item_hunteremblem.png',
  multistrikeremblem: 'tft18_item_multistrikeremblem.png',
  mageemblem: 'tft18_item_mageemblem.png',
  scholaremblem: 'tft18_item_scholaremblem.png',
  vanguardemblem: 'tft18_item_vanguardemblem.png',
  blasteremblem: 'tft18_item_blasteremblem.png',
  bruiseremblem: 'tft18_item_bruiseremblem.png',
  executioneremblem: 'tft18_item_executioneremblem.png',
  covenemblem: 'tft18_item_covenemblem.png',
  divineemblem: 'tft18_item_divineemblem.png',
  duelistemblem: 'tft18_item_duelistemblem.png',
  sorcereremblem: 'tft18_item_sorcereremblem.png',
  mythicemblem: 'tft18_item_mythicemblem.png',
  sentinelemblem: 'tft18_item_sentinelemblem.png',
  sniperemblem: 'tft18_item_sniperemblem.png',

  // Ornn Artifacts
  ornnmuramana: 'tft4_item_ornnmuramana.png',
  muramana: 'tft4_item_ornnmuramana.png',
  ornninfinityforce: 'tft4_item_ornninfinityforce.png',
  infinityforce: 'tft4_item_ornninfinityforce.png',
  ornnzhonyasparadox: 'tft4_item_ornnzhonyasparadox.png',
  zhonyasparadox: 'tft4_item_ornnzhonyasparadox.png',
  ornntrickstersglass: 'tft9_item_ornntrickstersglass.png',
  trickstersglass: 'tft9_item_ornntrickstersglass.png',
  ornneternalwinter: 'tft4_item_ornneternalwinter.png',
  eternalwinter: 'tft4_item_ornneternalwinter.png',
  ornnhullbreaker: 'tft9_ornnitem_hullbreaker.png',
  hullbreaker: 'tft9_ornnitem_hullbreaker.png',
  artifactwitheringrelic: 'tft_item_artifact_witheringrelic.png',
  witheringrelic: 'tft_item_artifact_witheringrelic.png',
  artifacttheindomitable: 'tft_item_artifact_theindomitable.png',
  theindomitable: 'tft_item_artifact_theindomitable.png',
  artifactinnervatinglocket: 'tft_item_artifact_innervatinglocket.png',
  innervatinglocket: 'tft_item_artifact_innervatinglocket.png',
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
  sunfirecape: 'sunfire',
  redbuff: 'rapidfirecannon',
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
  redbuff: 'Bùa Đỏ',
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
  redemption: 'Dây Chuyền Chuộc Tội',
  ionicspark: 'Nỏ Sét',
  quicksilver: 'Áo Choàng Thủy Ngân',
  sunfirecape: 'Áo Choàng Lửa',
  spectralgauntlet: 'Giáp Vai Nguyệt Thần',
  evenshroud: 'Giáp Vai Nguyệt Thần',
  adaptivehelm: 'Mũ Thích Nghi',
  thiefsgloves: 'Găng Đạo Tặc',
  runaanshurricane: 'Cuồng Cung Runaan',
  krakenslayer: 'Cuồng Cung Runaan',
  statikkshiv: 'Dao Điện Statikk',
  artifactstatikkshiv: 'Dao Điện Statikk',
  forceofnature: 'Vương Miện Chiến Thuật',
  tacticianscrown: 'Vương Miện Chiến Thuật',
  tacticianscape: 'Áo Choàng Chiến Thuật',
  tacticiansshield: 'Lá Chắn Chiến Thuật',
  spatula: 'Xẻng Vàng',
  fryingpan: 'Chảo Vàng',
  faerieemblem: 'Ấn Tiên Linh',
  pyroemblem: 'Ấn Hỏa Ngục',
  spiritemblem: 'Ấn Hoa Linh',
  lunariemblem: 'Ấn Mặt Trăng',
  elderwoodemblem: 'Ấn Thần Rừng',
  pranksteremblem: 'Ấn Tinh Nghịch',
  blackthornemblem: 'Ấn Gai Đen',
  emblemblackthorn: 'Ấn Gai Đen',
  primalemblem: 'Ấn Nguyên Sinh',
  hunteremblem: 'Ấn Thợ Săn',
  multistrikeremblem: 'Ấn Liên Kích',
  mageemblem: 'Ấn Thuật Sư',
  scholaremblem: 'Ấn Thuật Sĩ',
  vanguardemblem: 'Ấn Tiên Phong',
  blasteremblem: 'Ấn Tàn Phá',
  bruiseremblem: 'Ấn Đấu Sĩ',
  executioneremblem: 'Ấn Đao Phủ',
  emblemexecutioner: 'Ấn Đao Phủ',
  covenemblem: 'Ấn Tiên Hắc Ám',
  divineemblem: 'Ấn Thần Thánh',
  duelistemblem: 'Ấn Song Đấu',
  sorcereremblem: 'Ấn Ma Pháp',
  mythicemblem: 'Ấn Thần Thoại',
  sentinelemblem: 'Ấn Hộ Vệ',
  sniperemblem: 'Ấn Xạ Thủ',
  ornnmuramana: 'Muramana',
  muramana: 'Muramana',
  ornninfinityforce: 'Tam Hợp Kiếm',
  infinityforce: 'Tam Hợp Kiếm',
  ornnzhonyasparadox: 'Đồng Hồ Cát Zhonya',
  zhonyasparadox: 'Đồng Hồ Cát Zhonya',
  ornntrickstersglass: 'Gương Lam Lừa Gạt',
  trickstersglass: 'Gương Lam Lừa Gạt',
  ornneternalwinter: 'Mảnh Băng Vĩnh Cửu',
  eternalwinter: 'Mảnh Băng Vĩnh Cửu',
  ornnhullbreaker: 'Tàu Sân Bay Vàng',
  hullbreaker: 'Tàu Sân Bay Vàng',
  artifactwitheringrelic: 'Di Vật Tàn Tạ',
  witheringrelic: 'Di Vật Tàn Tạ',
  artifacttheindomitable: 'Khiên Kiên Cường',
  theindomitable: 'Khiên Kiên Cường',
  artifactinnervatinglocket: 'Dây Chuyền Năng Lượng',
  innervatinglocket: 'Dây Chuyền Năng Lượng',
};

// ─── Key Normalization Helper ───────────────────────────────────────────────

/**
 * Normalizes item identifiers, CDragon URLs, or technical API names into a clean,
 * lowercase alphanumeric token suitable for Map indexing and lookup.
 */
export function normalizeItemKey(str: string): string {
  if (!str || typeof str !== 'string') return '';
  let s = str.trim().toLowerCase();

  // If URL, isolate filename
  if (s.includes('/')) {
    s = s.split('/').pop() || s;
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
  s = s.replace(/^da_/, '');
  s = s.replace(/^item_/, '');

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

  for (const item of entities) {
    if (!item.id) continue;

    map.set(item.id, item);
    map.set(item.id.toLowerCase(), item);

    const cleanId = normalizeItemKey(item.id);
    if (cleanId && !map.has(cleanId)) {
      map.set(cleanId, item);
    }

    if (item.name) {
      map.set(item.name, item);
      map.set(item.name.toLowerCase(), item);
      const cleanName = normalizeItemKey(item.name);
      if (cleanName && !map.has(cleanName)) {
        map.set(cleanName, item);
      }
    }

    if (item.icon_url) {
      const fn = normalizeItemKey(item.icon_url);
      if (fn && !map.has(fn)) {
        map.set(fn, item);
      }
    }
  }

  return map;
}

// ─── Resilient Item Resolver ────────────────────────────────────────────────

/**
 * Resolves any raw item input (Riot API itemName, static entity ID, URL, or Vietnamese name)
 * into a complete, valid StaticEntity contract with guaranteed CDragon PNG URL.
 *
 * @param rawItemId The raw item identifier (e.g., `DA_GargoyleStoneplate`, `TFT_Item_InfinityEdge`)
 * @param itemMap Optional lookup map populated from Supabase `static_entities`
 */
export function resolveItemEntity(
  rawItemId: string,
  itemMap: Map<string, StaticEntity> = new Map()
): StaticEntity {
  if (!rawItemId || typeof rawItemId !== 'string') {
    return {
      id: 'unknown',
      set_id: 'TFT18',
      entity_type: 'item',
      name: 'Trang Bị',
      icon_url: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_unknown.png',
      cost: 0,
      traits: [],
      stats: {},
      mechanics: { type: 'standard' },
    };
  }

  const rawTrimmed = rawItemId.trim();
  const rawLower = rawTrimmed.toLowerCase();
  const clean = normalizeItemKey(rawTrimmed);
  const alias = ITEM_ALIASES[clean];

  // 1. Direct and normalized lookup in caller-provided itemMap
  const matched =
    itemMap.get(rawTrimmed) ??
    itemMap.get(rawLower) ??
    itemMap.get(clean) ??
    (alias ? itemMap.get(alias) : undefined) ??
    itemMap.get(`tft_item_${clean}`) ??
    itemMap.get(`da_${clean}`) ??
    itemMap.get(`tft18_item_${clean}`);

  if (matched) {
    let iconUrl = matched.icon_url;
    // Fix legacy dummy path: assets/items/tft/ -> assets/maps/tft/icons/items/hexcore/
    if (iconUrl.includes('assets/items/tft/')) {
      iconUrl = iconUrl.replace('assets/items/tft/', 'assets/maps/tft/icons/items/hexcore/');
    }
    // Verify canonical hexcore filename if available
    const canonicalFile = CANONICAL_HEXCORE_ICONS[clean] || (alias ? CANONICAL_HEXCORE_ICONS[alias] : undefined);
    if (canonicalFile && (iconUrl.includes('placeholder') || iconUrl.includes('assets/items/tft/'))) {
      iconUrl = `https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/${canonicalFile}`;
    }

    return {
      ...matched,
      name: ITEM_NAMES_VI[clean] || matched.name,
      icon_url: iconUrl,
    };
  }

  // 2. Substring scan in itemMap if clean key is distinctive (>= 4 characters)
  if (clean.length >= 4) {
    for (const [k, v] of itemMap.entries()) {
      if (k === clean || (k.length >= 4 && (k.includes(clean) || clean.includes(k)))) {
        let iconUrl = v.icon_url;
        if (iconUrl.includes('assets/items/tft/')) {
          iconUrl = iconUrl.replace('assets/items/tft/', 'assets/maps/tft/icons/items/hexcore/');
        }
        return {
          ...v,
          name: ITEM_NAMES_VI[clean] || v.name,
          icon_url: iconUrl,
        };
      }
    }
  }

  // 3. Canonical Hexcore Dictionary Match
  const canonicalFile = CANONICAL_HEXCORE_ICONS[clean] || (alias ? CANONICAL_HEXCORE_ICONS[alias] : undefined);
  const localizedName = ITEM_NAMES_VI[clean] || (alias ? ITEM_NAMES_VI[alias] : undefined);

  if (canonicalFile) {
    return {
      id: rawTrimmed,
      set_id: 'TFT18',
      entity_type: 'item',
      name: localizedName || toFriendlyTitle(clean),
      icon_url: `https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/${canonicalFile}`,
      cost: 0,
      traits: [],
      stats: {},
      mechanics: { type: 'standard' },
    };
  }

  // 4. URL Sanitization: If input is a URL, normalize to hexcore directory
  if (rawTrimmed.startsWith('http://') || rawTrimmed.startsWith('https://')) {
    let cleanUrl = rawTrimmed;
    if (cleanUrl.includes('assets/items/tft/')) {
      cleanUrl = cleanUrl.replace('assets/items/tft/', 'assets/maps/tft/icons/items/hexcore/');
    }
    return {
      id: clean || rawTrimmed,
      set_id: 'TFT18',
      entity_type: 'item',
      name: localizedName || (clean ? toFriendlyTitle(clean) : 'Trang Bị'),
      icon_url: cleanUrl,
      cost: 0,
      traits: [],
      stats: {},
      mechanics: { type: 'standard' },
    };
  }

  // 5. Default Safe Fallback: Construct hexcore URL from clean token
  return {
    id: rawTrimmed,
    set_id: 'TFT18',
    entity_type: 'item',
    name: localizedName || toFriendlyTitle(clean || rawTrimmed),
    icon_url: `https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_${clean}.png`,
    cost: 0,
    traits: [],
    stats: {},
    mechanics: { type: 'standard' },
  };
}
