/**
 * TFT Tool — Builder Item Role Taxonomy
 *
 * Categorizes all craftable, artifact, radiant, and support items into
 * intuitive player-first gameplay roles:
 * `ad` | `ap` | `tank` | `mana` | `fighter` | `utility`
 *
 * Uses explicit canonical ID mapping first, then deterministic stat/keyword
 * classification so 100% of items classify cleanly with zero orphans.
 */

export type ConcreteItemRole =
  | 'ad'
  | 'ap'
  | 'tank'
  | 'mana'
  | 'fighter'
  | 'utility';

export type ItemRole = 'all' | ConcreteItemRole;

export const ITEM_ROLE_ORDER: ConcreteItemRole[] = [
  'ad',
  'ap',
  'tank',
  'mana',
  'fighter',
  'utility',
];

export const ITEM_ROLE_LABELS: Record<
  ItemRole,
  { vi: string; en: string; shortVi: string; shortEn: string }
> = {
  all: { vi: 'Tất Cả', en: 'All', shortVi: 'Tất Cả', shortEn: 'All' },
  ad: { vi: 'Sát Thương (AD)', en: 'Attack Damage (AD)', shortVi: 'AD', shortEn: 'AD' },
  ap: { vi: 'Phép Thuật (AP)', en: 'Ability Power (AP)', shortVi: 'AP', shortEn: 'AP' },
  tank: { vi: 'Chống Chịu (Tank)', en: 'Tank / Defense', shortVi: 'Tank', shortEn: 'Tank' },
  mana: { vi: 'Năng Lượng (Mana)', en: 'Mana / Caster', shortVi: 'Mana', shortEn: 'Mana' },
  fighter: { vi: 'Đấu Sĩ (Fighter)', en: 'Fighter / Bruiser', shortVi: 'Đấu Sĩ', shortEn: 'Fighter' },
  utility: { vi: 'Đa Dụng (Utility)', en: 'Utility / Support', shortVi: 'Đa Dụng', shortEn: 'Utility' },
};

function normalizeRoleLookupKey(rawId: string): string {
  return rawId
    .toLowerCase()
    .replace(/^tft\d*_item_/i, '')
    .replace(/^da_(?:item_|component_)?/i, '')
    .replace(/^item_/i, '')
    .replace(/^ornn/i, '')
    .replace(/^artifact_/i, '')
    .replace(/^support/i, '')
    .replace(/radiant$/i, '')
    .replace(/[^a-z0-9]/g, '');
}

const CANONICAL_ROLE_BY_KEY: Record<string, ConcreteItemRole> = {
  // AD (Physical / Crit / Attack Speed)
  infinityedge: 'ad',
  lastwhisper: 'ad',
  madredsbloodrazor: 'ad',
  giantslayer: 'ad',
  deathblade: 'ad',
  guinsoosrageblade: 'ad',
  rapidfirecannon: 'ad',
  redbuff: 'ad',
  powergauntlet: 'ad',
  strikersflail: 'ad',
  guardbreaker: 'ad',
  runaanshurricane: 'ad',
  krakenslayer: 'ad',
  collector: 'ad',
  goldcollector: 'ad',
  sniperfocus: 'ad',
  snipersfocus: 'ad',
  flickerblade: 'ad',
  rapidfire: 'ad',

  // AP (Spell Damage / Shred / Burn)
  jeweledgauntlet: 'ap',
  rabadonsdeathcap: 'ap',
  archangelsstaff: 'ap',
  leviathan: 'ap',
  nashorstooth: 'ap',
  morellonomicon: 'ap',
  ionicspark: 'ap',
  hextechgunblade: 'ap',
  statikkshiv: 'ap',
  stattikshiv: 'ap',
  voidstaff: 'ap',
  ludensecho: 'ap',
  ludens: 'ap',
  lichbane: 'ap',
  blightingjewel: 'ap',
  witheringrelic: 'ap',
  seekerofthetruth: 'ap',
  seekersarmguard: 'ap',

  // Tank (HP / Armor / MR / Mitigation)
  warmogsarmor: 'tank',
  dragonsclaw: 'tank',
  bramblevest: 'tank',
  gargoylestoneplate: 'tank',
  nightharvester: 'tank',
  steadfastheart: 'tank',
  frozenheart: 'tank',
  protectorsvow: 'tank',
  crownguard: 'tank',
  redemption: 'tank',
  sunfirecape: 'tank',
  spiritvisage: 'tank',
  spectralgauntlet: 'tank',
  evenshroud: 'tank',
  eternalwinter: 'tank',
  anima_visage: 'tank',
  animavisage: 'tank',
  theindomitable: 'tank',
  innervatinglocket: 'tank',
  mogulsmail: 'tank',
  unendingdespair: 'tank',
  randuinsomen: 'tank',
  aegisofthelegion: 'tank',

  // Mana (Cast Frequency / Starting Mana)
  spearofshojin: 'mana',
  bluebuff: 'mana',
  adaptivehelm: 'mana',
  muramana: 'mana',
  manazane: 'mana',
  chalice: 'mana',
  dawncore: 'mana',
  horizonfocus: 'mana',

  // Fighter (Omnivamp / Hybrid Bruiser / Survivability)
  bloodthirster: 'fighter',
  guardianangel: 'fighter',
  edgeofnight: 'fighter',
  steraksgage: 'fighter',
  unstableconcoction: 'fighter',
  handofjustice: 'fighter',
  titansresolve: 'fighter',
  quicksilver: 'fighter',
  deathsdefiance: 'fighter',
  hullcrusher: 'fighter',
  silvermeredawn: 'fighter',
  prowlersclaw: 'fighter',
  witsend: 'fighter',
  mittens: 'fighter',
  trenchcoat: 'fighter',
  suspicioustrenchcoat: 'fighter',

  // Utility (Flex / Support / Aura / CC)
  thiefsgloves: 'utility',
  tacticianscrown: 'utility',
  forceofnature: 'utility',
  tacticiansring: 'utility',
  tacticiansscepter: 'utility',
  zhonyasparadox: 'utility',
  trickstersglass: 'utility',
  locketoftheironsolari: 'utility',
  zzrotportal: 'utility',
  zephyr: 'utility',
  zekesherald: 'utility',
  bansheesveil: 'utility',
  shroudofstillness: 'utility',
  virtueofthemartyr: 'utility',
  spite: 'utility',
  forbiddenidol: 'utility',
  gamblersblade: 'utility',
  diamondhands: 'utility',
  goldmancersstaff: 'utility',
  blacksmithsgloves: 'utility',
};

export interface ClassifiableItemInput {
  id: string;
  name?: string;
  nameEn?: string;
  description?: string;
  subType?: 'radiant' | 'support';
}

export function classifyItemRole(item: ClassifiableItemInput): ConcreteItemRole {
  const key = normalizeRoleLookupKey(item.id);
  const direct = CANONICAL_ROLE_BY_KEY[key];
  if (direct) return direct;

  if (item.subType === 'support') {
    return 'utility';
  }

  const text = `${item.name ?? ''} ${item.nameEn ?? ''} ${item.description ?? ''}`.toLowerCase();

  // Mana cues
  if (
    /năng lượng|mana|hồi mana|mana mỗi giây|after casting/i.test(text) &&
    !/kháng phép.*giáp|giáp.*máu/i.test(text)
  ) {
    return 'mana';
  }

  // Tank cues
  if (
    /giáp|kháng phép|máu tối đa|lá chắn|khiêu khích|giảm sát thương nhận|hồi máu mỗi giây|armor|magic resist|max health|shield/i.test(
      text
    ) &&
    !/hút máu toàn phần|omnivamp|chí mạng phép/i.test(text)
  ) {
    return 'tank';
  }

  // Fighter cues
  if (/hút máu|omnivamp|đấu sĩ|tàng hình|kháng khống chế|lên máu|tích cộng dồn giáp/i.test(text)) {
    return 'fighter';
  }

  // AP cues
  if (/smpt|phép thuật|kỹ năng.*chí mạng|ability power|spell|magic damage/i.test(text)) {
    return 'ap';
  }

  // AD cues
  if (/smck|tốc độ đánh|tốc đánh|xuyên giáp|vật lý|attack damage|attack speed|critical/i.test(text)) {
    return 'ad';
  }

  return 'utility';
}
