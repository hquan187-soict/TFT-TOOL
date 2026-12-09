import ddragonData from '@/lib/data/generated/ddragon-tft19.json';
import { foldDDragonName } from './ddragon-name';
import type { RankTier } from '@/types/tft';
import type {
  DDragonAugmentEntry,
  DDragonChampionEntry,
  DDragonSet19Map,
  DDragonSimpleEntry,
} from '@/lib/data/generated/ddragon-generator';

export type OfficialArtKind =
  | 'champion'
  | 'champion-splash'
  | 'trait'
  | 'item'
  | 'augment';

const ddMap = ddragonData as DDragonSet19Map;
const DDRAGON_IMG_BASE = `https://ddragon.leagueoflegends.com/cdn/${ddMap.version}/img`;

function buildCaseInsensitiveIndex<T extends { ddId?: string }>(
  record: Record<string, T>
): Map<string, T> {
  const index = new Map<string, T>();
  for (const [repoId, entry] of Object.entries(record)) {
    index.set(repoId, entry);
    index.set(repoId.toLowerCase(), entry);
    if (entry.ddId) {
      index.set(entry.ddId.toLowerCase(), entry);
    }
  }
  return index;
}

const championIndex = buildCaseInsensitiveIndex<DDragonChampionEntry>(ddMap.champions);
const traitIndex = buildCaseInsensitiveIndex<DDragonSimpleEntry>(ddMap.traits);
const itemIndex = buildCaseInsensitiveIndex<DDragonSimpleEntry>(ddMap.items);
const augmentIndex = buildCaseInsensitiveIndex<DDragonAugmentEntry>(ddMap.augments);
const itemsByName = new Map<string, DDragonSimpleEntry>();
for (const item of Object.values(ddMap.items)) {
  for (const name of [item.nameVi, item.nameEn]) {
    const key = foldDDragonName(name);
    if (key && !itemsByName.has(key)) itemsByName.set(key, item);
  }
}

const itemNameAliases: Readonly<Record<string, string>> = {
  ruongtrangbimaymananhsang: 'DA_RadiantLuckyItemChest',
  hoptrangbimayman: 'DA_LuckyItemChest',
  radiantitemchest: 'DA_RadiantLuckyItemChest',
  tinyduplicator: 'TFT_Consumable_ChampionDuplicator_I',
  goldenmagnet: 'DA_Consumable_GoldenItemRemover',
  vocucluc: 'DA_Artifact_InfinityForce',
  nghichlyzhonya: 'DA_Artifact_ZhonyasParadox',
  chuyphankich: 'DA_StrikersFlail',
};

function lookupEntry(
  kind: OfficialArtKind,
  repoId?: string | null
): DDragonChampionEntry | DDragonSimpleEntry | DDragonAugmentEntry | undefined {
  if (!repoId || typeof repoId !== 'string') return undefined;
  const trimmed = repoId.trim();
  if (!trimmed) return undefined;
  const lower = trimmed.toLowerCase();

  switch (kind) {
    case 'champion':
    case 'champion-splash':
      return championIndex.get(trimmed) ?? championIndex.get(lower);
    case 'trait':
      return traitIndex.get(trimmed) ?? traitIndex.get(lower);
    case 'item':
      return itemIndex.get(trimmed) ?? itemIndex.get(lower);
    case 'augment':
      return augmentIndex.get(trimmed) ?? augmentIndex.get(lower);
  }
}

export function getOfficialDDragonVersion(): string {
  return ddMap.version;
}

export function officialItemByName(name: string) {
  const key = foldDDragonName(name);
  const item = itemsByName.get(key) ?? itemIndex.get(itemNameAliases[key]?.toLowerCase());
  if (!item) return undefined;
  const { ddId, nameVi, nameEn, icon } = item;
  return { ddId, nameVi, nameEn, url: `${DDRAGON_IMG_BASE}/tft-item/${icon}` };
}

const regaliaByTier = new Map(
  Object.entries(ddMap.regalia ?? {}).map(([tier, file]) => [tier.toUpperCase(), file])
);

export function officialRankArt(tier: RankTier): string | undefined {
  const file = regaliaByTier.get(tier === 'UNRANKED' ? 'PROVISIONAL' : tier);
  return file ? `${DDRAGON_IMG_BASE}/tft-regalia/${file}` : undefined;
}

export function officialArt(
  kind: OfficialArtKind,
  repoId?: string | null
): string | undefined {
  const entry = lookupEntry(kind, repoId);
  if (!entry) return undefined;

  switch (kind) {
    case 'champion':
      return `${DDRAGON_IMG_BASE}/tft-champion/${entry.icon}`;
    case 'champion-splash': {
      const champ = entry as DDragonChampionEntry;
      return `${DDRAGON_IMG_BASE}/tft-champion/${champ.splash || champ.icon}`;
    }
    case 'trait':
      return `${DDRAGON_IMG_BASE}/tft-trait/${entry.icon}`;
    case 'item':
      return `${DDRAGON_IMG_BASE}/tft-item/${entry.icon}`;
    case 'augment':
      return `${DDRAGON_IMG_BASE}/tft-augment/${entry.icon}`;
  }
}

export function getOfficialArtMeta(
  kind: 'augment',
  repoId?: string | null
): DDragonAugmentEntry | undefined;
export function getOfficialArtMeta(
  kind: OfficialArtKind,
  repoId?: string | null
): DDragonChampionEntry | DDragonSimpleEntry | DDragonAugmentEntry | undefined;
export function getOfficialArtMeta(
  kind: OfficialArtKind,
  repoId?: string | null
): DDragonChampionEntry | DDragonSimpleEntry | DDragonAugmentEntry | undefined {
  return lookupEntry(kind, repoId);
}

export function isOfficialDDragonUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  return url.startsWith('https://ddragon.leagueoflegends.com/cdn/');
}
