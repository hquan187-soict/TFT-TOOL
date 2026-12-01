import type { StaticEntity } from '@/types/tft';
import { SET19_EMBLEMS, SET19_TRAITS } from '@/lib/adapters/set19-ground-truth';
import referenceItems from './tft19-pbe-11-18-items.json';

export const SET19_EQUIPMENT = {
  horn: 'DA_Bard19_UniqueItem',
  beast: 'DA_Heavenscale19_DangerousItem',
  prayer: 'DA_Heavenscale19_HeavenlyPrayer',
  bias1: 'TFT19_Heartsteel19_Selector1',
  bias2: 'TFT19_Heartsteel19_Selector2',
  heartsteel: 'DA_Heartsteel19_Emblem',
};

const localArtwork = new Set<string>([
  SET19_EQUIPMENT.horn, SET19_EQUIPMENT.beast, SET19_EQUIPMENT.prayer,
  SET19_EQUIPMENT.bias1, SET19_EQUIPMENT.bias2,
]);

function key(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/đ/g, 'd').replace(/[^a-z0-9]/g, '');
}

function itemSuffix(value: string): string {
  return value.replace(/^(?:tft\d*_item_|tft\d+_|da_(?:component_|item_)?)/i, '')
    .replace(/emblemitem$/i, 'emblem').replace(/^ornn/i, 'artifact');
}

const traitIds = new Map(SET19_TRAITS.map((trait) => [key(trait.nameEn), trait.id]));
const catalog = (referenceItems as StaticEntity[]).map((item): StaticEntity => {
  const traitId = item.mechanics.category === 'emblem'
    ? traitIds.get(key((item.name_en ?? '').replace(/ Emblem$/i, '')))
    : undefined;
  return {
    ...item,
    icon_url: localArtwork.has(item.id) ? `/item/${item.id}.png` : item.icon_url,
    mechanics: {
      ...item.mechanics,
      ...(traitId && { associated_traits: [traitId] }),
      name_en: item.name_en,
    },
  };
});

const legacyNames: Record<string, string> = {
  "DA_Artifact_DeathsDefiance": "Death's Defiance",
  "DA_Artifact_MogulsMail": "Giáp Đại Gia",
  "DA_Virtuosos19_Emblem": "Ấn Cổ Phong",
  "DA_Frontman19_Emblem": "Ấn Chủ Xướng",
  "TFT_Emblem_CHANGEME": "Ấn Thần Đồng",
  "DA_Artifact_CappaJuice": "Cappa Juice",
  "DA_ZekesHerald": "Cờ Lệnh Zeke",
  "DA_ChaliceOfPower": "Chén Sức Mạnh",
  "TFT19_Heartsteel19_Selector1": "Chọn Bias #1",
  "TFT19_Heartsteel19_Selector2": "Chọn Bias #2",
  "DA_IonicSpark19_SmallADConsumable": "Bùa Chú Can Đảm",
  "DA_IonicSpark19_SmallAPConsumable": "Bùa Chú Đam Mê",
  "DA_IonicSpark19_SmallASConsumable": "Bùa Chú Năng Động",
  "DA_IonicSpark19_SmallHPConsumable": "Bùa Chú Hân Hoan"
};

export function previousEquipmentName(itemId: string): string | undefined {
  return legacyNames[itemId];
}

const byKey = new Map<string, StaticEntity>();
function add(raw: string, item: StaticEntity) {
  const normalized = key(raw);
  if (normalized && !byKey.has(normalized)) byKey.set(normalized, item);
}
for (const item of catalog) add(item.id, item);
for (const item of catalog) {
  add(itemSuffix(item.id), item);
  add(item.name, item);
  add(item.name_en ?? '', item);
  if (item.icon_url) add(item.icon_url, item);
}
for (const item of catalog) add(previousEquipmentName(item.id) ?? '', item);
for (const emblem of SET19_EMBLEMS) {
  const item = catalog.find((candidate) => candidate.mechanics.associated_traits?.includes(emblem.traitId));
  if (item) add(emblem.id, item);
}

// Riot's old internal names can identify an entirely different current item.
const aliases: Record<string, string> = {
  tft_item_redbuff: 'DA_SunfireCape',
  tft_item_rapidfirecannon: 'DA_RedBuff',
  tft_item_statikkshiv: 'DA_VoidStaff',
  tft_item_runaanshurricane: 'DA_KrakensFury',
  tft_item_krakenslayer: 'DA_KrakensFury',
  tft_item_leviathan: 'DA_NashorsTooth',
  tft_item_redemption: 'DA_SpiritVisage',
  tft_item_frozenheart: 'DA_ProtectorsVow',
  tft_item_guardianangel: 'DA_EdgeOfNight',
  tft_item_madredsbloodrazor: 'DA_GiantSlayer',
  tft_item_nightharvester: 'DA_SteadfastHeart',
  tft_item_powergauntlet: 'DA_StrikersFlail',
  tft_item_spectralgauntlet: 'DA_Evenshroud',
  tft_item_unstableconcoction: 'DA_HandOfJustice',
  tft_item_forceofnature: 'DA_TacticiansCrown',
  tft_item_tacticiansring: 'DA_TacticiansCape',
  tft_item_tacticiansscepter: 'DA_TacticiansShield',
  tft_item_supportzzrotportal: 'DA_ZZRotPortal',
  tft_item_supportzekesherald: 'DA_ZekesHerald',
  tft_item_supportchalice: 'DA_ChaliceOfPower',
  tft_item_chalice: 'DA_ChaliceOfPower',
  tft_item_artifact_stattikshiv: 'DA_Artifact_StatikkShiv',
  tft_item_artifact_talismanofascension: 'DA_Item_Artifact_TalismanOfAscension',
  tft_item_artifact_navoriflickerblades: 'DA_Artifact_NavoriFlickerblade',
  tft9_item_ornnhullbreaker: 'DA_Artifact_Hullcrusher',
  tft4_item_ornnthecollector: 'DA_Artifact_GoldCollector',
  tft4_item_ornnmuramana: 'DA_Artifact_Manazane',
  tft4_item_ornnranduinssanctum: 'DA_RanduinsOmen',
  tft7_item_shimmerscalemogulsmail: 'DA_Artifact_MogulsMail',
  tft7_item_shimmerscalegamblersblade: 'DA_Artifact_GamblersBlade',
  'prismatic-crownguard': 'DA_CrownguardRadiant',
  'bard-horn': SET19_EQUIPMENT.horn,
  'beast-scroll': SET19_EQUIPMENT.beast,
  'heavenly-scroll': SET19_EQUIPMENT.prayer,
  'heartsteel-emblem': SET19_EQUIPMENT.heartsteel,
  bias1: SET19_EQUIPMENT.bias1,
  bias2: SET19_EQUIPMENT.bias2,
};
for (const [alias, id] of Object.entries(aliases)) {
  const item = byKey.get(key(id));
  if (item) add(alias, item);
}
for (const [alias, id] of Object.entries(aliases)) {
  if (!alias.startsWith('tft_item_') || alias === 'tft_item_redbuff') continue;
  const radiant = byKey.get(key(id + 'Radiant'));
  if (radiant) add(alias.replace('tft_item_', 'tft5_item_') + 'radiant', radiant);
}

export function findSetEquipment(setId: string, raw: string): StaticEntity | undefined {
  if (setId.toUpperCase() !== 'TFT19' || !raw) return undefined;
  const input = raw.trim();
  const basename = input.split('/').at(-1)?.replace(/[?#].*$/, '').replace(/\.(?:png|webp|tex|dds)$/i, '') ?? input;
  return byKey.get(key(input)) ?? byKey.get(key(basename)) ?? byKey.get(key(itemSuffix(basename)));
}

export function equipmentForSet(setId: string, live: StaticEntity[]): StaticEntity[] {
  if (setId.toUpperCase() !== 'TFT19') return live.filter((item) =>
    item.entity_type === 'item' && item.set_id.toUpperCase() === setId.toUpperCase()
  );
  const current = new Map(live.filter((item) =>
    item.entity_type === 'item' && item.set_id.toUpperCase() === 'TFT19' &&
    item.mechanics.catalog_source === 'active-set'
  ).map((item) => [item.id, item]));
  return catalog.map((item) => {
    const row = current.get(item.id);
    return row ? {
      ...item,
      name: row.name || item.name,
      name_en: row.name_en || item.name_en,
      icon_url: localArtwork.has(item.id) ? item.icon_url : row.icon_url || item.icon_url,
      stats: { ...item.stats, ...row.stats },
      mechanics: { ...item.mechanics, ...row.mechanics },
    } : item;
  });
}
