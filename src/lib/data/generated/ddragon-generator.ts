import fs from 'node:fs';
import path from 'node:path';
import { foldDDragonName as foldKey } from '@/lib/assets/ddragon-name';

export interface DDragonChampionEntry {
  ddId: string;
  icon: string;
  splash: string;
  nameVi: string;
  nameEn: string;
  cost: number;
}

export interface DDragonSimpleEntry {
  ddId: string;
  icon: string;
  nameVi: string;
  nameEn: string;
}

export interface DDragonAugmentEntry extends DDragonSimpleEntry {
  descVi?: string;
  descEn?: string;
}

export interface DDragonSet19Map {
  version: string;
  champions: Record<string, DDragonChampionEntry>;
  traits: Record<string, DDragonSimpleEntry>;
  items: Record<string, DDragonSimpleEntry>;
  augments: Record<string, DDragonAugmentEntry>;
  regalia: Record<string, string>;
}

interface RawDDragonImage {
  full: string;
  icon?: string;
  group: string;
}

interface RawDDragonChampion {
  id: string;
  name: string;
  tier?: number;
  cost?: number;
  image: RawDDragonImage;
}

interface RawDDragonEntity {
  id: string;
  name: string;
  description?: string;
  image: RawDDragonImage;
}

function normalizeDdChampionSlug(ddId: string): string {
  return foldKey(
    ddId
      .replace(/^DA_19_/i, '')
      .replace(/^DA_/i, '')
      .replace(/_Indie$/i, '')
      .replace(/19$/i, '')
  );
}

function normalizeDdTraitSlug(ddId: string): string {
  return foldKey(
    ddId
      .replace(/^DA_19_/i, '')
      .replace(/^DA_/i, '')
      .replace(/_UniqueTrait$/i, '')
      .replace(/_IndieTrait$/i, 'indie')
      .replace(/19$/i, '')
  );
}

function normalizeDdItemSlug(ddId: string): string {
  return foldKey(
    ddId
      .replace(/^(?:DA_Component_|DA_Item_|DA_|TFT\d*_Item_|TFT\d+_)/i, '')
      .replace(/19_Emblem$/i, 'emblem')
      .replace(/EmblemItem$/i, 'emblem')
      .replace(/^Ornn/i, 'artifact')
  );
}

function cleanDDragonDescription(raw?: string): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/?rules>/gi, ' ')
    .replace(/<\/>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || undefined;
}

const CHAMPION_DD_ALIASES: Record<string, string> = {
  TFT19_Ahri: 'DA_19_Ahri',
  TFT19_AkaliTD: 'DA_Akali_TrueDamage19',
  TFT19_AkaliKDA: 'DA_AkaliKDA19',
  TFT19_Seraphine: 'DA_Seraphine19_Indie',
  TFT19_NgoKhong: 'DA_Wukong19',
  TFT19_NunuWillump: 'DA_Nunu19',
  TFT19_KaiSa: 'DA_Kaisa19',
  TFT19_Kaisa: 'DA_Kaisa19',
  TFT19_KSante: 'DA_KSante19',
  TFT19_DrMundo: 'DA_DrMundo19',
  TFT19_LeeSin: 'DA_LeeSin19',
  TFT19_MissFortune: 'DA_MissFortune19',
  TFT19_RenataGlasc: 'DA_RenataGlasc19',
  TFT19_TwistedFate: 'DA_TwistedFate19',
  TFT19_BaronNashor: 'DA_BaronNashor19',
};

const TRAIT_DD_ALIASES: Record<string, string> = {
  TFT19_Hyperpop: 'DA_GlitterBomb19',
  TFT19_Rock: 'DA_DemonVision19',
  TFT19_BeachPop: 'DA_OceanSong19',
  TFT19_Classical: 'DA_Virtuosos19',
  TFT19_GuFeng: 'DA_Heavenscale19',
  TFT19_Slayer: 'DA_Mosher19',
  TFT19_RnB: 'DA_RnB19',
  TFT19_KDA: 'DA_KDA19',
  TFT19_EDM: 'DA_EDM19',
  TFT19_Indie: 'DA_Seraphine19_IndieTrait',
  DA_Seraphine19_RisingStarTrait: 'DA_Seraphine19_RisingStarTrait',
  DA_Seraphine19_SuperstarTrait: 'DA_Seraphine19_SuperstarTrait',
  TFT19_Freestyle: 'DA_Akali_TrueDamage19_UniqueTrait',
  TFT19_Country: 'DA_Alistar19_UniqueTrait',
  TFT19_Emo: 'DA_Amumu19_UniqueTrait',
  TFT19_OneMonsterBand: 'DA_BaronNashor19_UniqueTrait',
  TFT19_RecordMogul: 'DA_DrMundo19_UniqueTrait',
  TFT19_Synthwave: 'DA_Garen19_UniqueTrait',
  TFT19_MelodicHeart: 'DA_Gwen19_UniqueTrait',
  TFT19_Windblessed: 'DA_Janna19_UniqueTrait',
  TFT19_Composer: 'DA_Malzahar19_UniqueTrait',
  TFT19_8Bit: 'DA_MissFortune19_UniqueTrait',
  TFT19_Mariachi: 'DA_Nidalee19_UniqueTrait',
  TFT19_Disco: 'DA_Nunu19_UniqueTrait',
  TFT19_BoyBand: 'DA_Rakan19_UniqueTrait',
  TFT19_BeatMaster: 'DA_Rell19_UniqueTrait',
  TFT19_Producer: 'DA_Sona19_UniqueTrait',
  TFT19_HypeMan: 'DA_Teemo19_UniqueTrait',
  TFT19_Tango: 'DA_TwistedFate19_UniqueTrait',
  TFT19_Goth: 'DA_Zeri19_UniqueTrait',
};

const ITEM_DD_ALIASES: Record<string, string> = {
  TFT_Emblem_CHANGEME: 'TFT_Emblem_CHANGEME',
  DA_Prodigy19_Emblem: 'TFT_Emblem_CHANGEME',
  TFT19_Item_ProdigyEmblemItem: 'TFT_Emblem_CHANGEME',
  TFT19_Item_PentakillEmblemItem: 'DA_Pentakill19_Emblem',
  TFT19_Item_RockEmblemItem: 'DA_DemonVision19_Emblem',
  TFT19_Item_KDAEmblemItem: 'DA_KDA19_Emblem',
  TFT19_Item_ClassicalEmblemItem: 'DA_Virtuosos19_Emblem',
  TFT19_Item_HeartsteelEmblemItem: 'DA_Heartsteel19_Emblem',
  TFT19_Item_BeachPopEmblemItem: 'DA_Oceansong19_Emblem',
  TFT19_Item_IllbeatsEmblemItem: 'DA_IllBeats19_Emblem',
  TFT19_Item_HitmakerEmblemItem: 'DA_Hitmaker19_Emblem',
  TFT19_Item_SlayerEmblemItem: 'DA_Mosher19_Emblem',
  TFT19_Item_SwiftstrikerEmblemItem: 'DA_Swiftstriker19_Emblem',
  TFT19_Item_ArcanistEmblemItem: 'DA_Arcanist19_Emblem',
  TFT19_Item_BodyguardEmblemItem: 'DA_Bodyguard19_Emblem',
  TFT19_Item_IonicSparkEmblemItem: 'DA_IonicSpark19_Emblem',
  TFT19_Item_FrontmanEmblemItem: 'DA_Frontman19_Emblem',
  TFT19_Item_RenegadeEmblemItem: 'DA_Renegade19_Emblem',
  TFT_Item_Crownguard: 'DA_Crownguard',
  TFT_Item_RabadonsDeathcap: 'DA_RabadonsDeathcap',
  TFT_Item_BlueBuff: 'DA_BlueBuff',
};

const AUGMENT_DD_ALIASES: Record<string, string> = {
  TFT19_Augment_KDAPrismaticTour: 'DA_19_KDAPrismaticTour',
  TFT19_Augment_PentakillPrismaticTour: 'DA_19_PentakillPrismaticTour',
  TFT19_Augment_HeartsteelPrismaticTour: 'DA_19_HeartsteelPrismaticTour',
  TFT19_Augment_IonicSparkPrismaticTour: 'DA_19_IonicSparkPrismaticTour',
  TFT19_Augment_TrueDamagePrismaticTour: 'DA_19_TrueDamagePrismaticTour',
  TFT19_Augment_AnnieHero: 'DA_Annie19_HeroAugment',
  TFT19_Augment_KennenHero: 'DA_Kennen19_HeroAugment',
  TFT19_Augment_EliseHero: 'DA_Elise19_HeroAugment',
  TFT19_Augment_SettHero: 'DA_Sett19_HeroAugment',
  TFT19_Augment_LilliaHero: 'DA_Lillia19_HeroAugment',
  TFT19_Augment_RenektonHero: 'DA_Renekton19_HeroAugment',
  TFT19_Augment_MoHinhDaCap: 'DA_19_PyramidScheme',
  TFT19_Augment_MaGianLan: 'DA_19_CheatCode',
  TFT19_Augment_ThoaThuanNhanBan: 'DA_Cloning',
  TFT19_Augment_LaTaDay: 'DA_ItsMeBaby',
  TFT19_Augment_ManagementTrack: 'DA_Augment19_Manager_ManagementTrack',
  TFT19_Augment_RerollExe: 'DA_19_RerollExe',
  TFT19_Augment_HangOBaRon: 'DA_19_TheBaronsLair',
};

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'TFT-Tool-Static-Sync/1.0' },
  });
  if (!res.ok) {
    throw new Error(`Data Dragon fetch failed (${res.status}): ${url}`);
  }
  return (await res.json()) as T;
}

export interface DDragonGenerationSeed {
  champions: Array<{ id: string; nameEn: string; cost: number }>;
  traits: Array<{ id: string; nameEn: string }>;
  items: Array<{ id: string; nameEn?: string }>;
  augments: Array<{ id: string; nameEn?: string }>;
}

export interface DDragonGenerationReport {
  map: DDragonSet19Map;
  unmatchedChampions: string[];
  unmatchedTraits: string[];
  unmatchedItems: string[];
  unmatchedAugments: string[];
  costDiffs: Array<{ id: string; repoCost: number; ddCost: number }>;
}

export async function resolveNewestSetDDragonVersion(setNum = '19'): Promise<string> {
  const versions = await fetchJson<string[]>('https://ddragon.leagueoflegends.com/api/versions.json');
  const setPattern = new RegExp(`(?:^|_)1?${setNum}(?:_|$)|${setNum}(?:_|$)`, 'i');
  for (const version of versions.slice(0, 12)) {
    try {
      const champJson = await fetchJson<{ data: Record<string, RawDDragonChampion> }>(
        `https://ddragon.leagueoflegends.com/cdn/${version}/data/en_US/tft-champion.json`
      );
      const keys = Object.keys(champJson.data || {});
      if (keys.some((k) => k.includes(setNum) && setPattern.test(k))) {
        return version;
      }
    } catch {
      // Try older version if CDN has not propagated yet
    }
  }
  throw new Error(`No Data Dragon version found containing Set ${setNum} in tft-champion.json`);
}

export async function buildDDragonSet19Map(
  seed: DDragonGenerationSeed,
  explicitVersion?: string
): Promise<DDragonGenerationReport> {
  const version = explicitVersion || (await resolveNewestSetDDragonVersion('19'));
  const base = `https://ddragon.leagueoflegends.com/cdn/${version}/data`;

  const [enChamp, viChamp, enTrait, viTrait, enItem, viItem, enAug, viAug, regalia] = await Promise.all([
    fetchJson<{ data: Record<string, RawDDragonChampion> }>(`${base}/en_US/tft-champion.json`),
    fetchJson<{ data: Record<string, RawDDragonChampion> }>(`${base}/vi_VN/tft-champion.json`),
    fetchJson<{ data: Record<string, RawDDragonEntity> }>(`${base}/en_US/tft-trait.json`),
    fetchJson<{ data: Record<string, RawDDragonEntity> }>(`${base}/vi_VN/tft-trait.json`),
    fetchJson<{ data: Record<string, RawDDragonEntity> }>(`${base}/en_US/tft-item.json`),
    fetchJson<{ data: Record<string, RawDDragonEntity> }>(`${base}/vi_VN/tft-item.json`),
    fetchJson<{ data: Record<string, RawDDragonEntity> }>(`${base}/en_US/tft-augments.json`),
    fetchJson<{ data: Record<string, RawDDragonEntity> }>(`${base}/vi_VN/tft-augments.json`),
    fetchJson<{ data: { RANKED_TFT: Record<string, { image: RawDDragonImage }> } }>(
      `${base}/en_US/tft-regalia.json`
    ),
  ]);

  // 1. Champions
  const ddChampById = new Map<string, { key: string; en: RawDDragonChampion; vi?: RawDDragonChampion }>();
  const ddChampBySlug = new Map<string, { key: string; en: RawDDragonChampion; vi?: RawDDragonChampion }>();
  const ddChampByName = new Map<string, Array<{ key: string; en: RawDDragonChampion; vi?: RawDDragonChampion }>>();

  for (const [key, en] of Object.entries(enChamp.data)) {
    const rawId = (en.id || key).split('/').pop() || key;
    if (!/19/.test(rawId) && !/19/.test(key)) continue;
    const entry = { key, en, vi: viChamp.data[key] };
    ddChampById.set(rawId.toLowerCase(), entry);
    ddChampById.set(key.toLowerCase(), entry);
    ddChampBySlug.set(normalizeDdChampionSlug(rawId), entry);
    const nameKey = foldKey(en.name);
    const list = ddChampByName.get(nameKey) ?? [];
    list.push(entry);
    ddChampByName.set(nameKey, list);
  }

  const champions: Record<string, DDragonChampionEntry> = {};
  const unmatchedChampions: string[] = [];
  const costDiffs: Array<{ id: string; repoCost: number; ddCost: number }> = [];

  for (const champ of seed.champions) {
    const aliasDdId = CHAMPION_DD_ALIASES[champ.id];
    const repoSlug = foldKey(champ.id.replace(/^TFT19_/i, ''));
    const byNameList = ddChampByName.get(foldKey(champ.nameEn));
    const hit =
      (aliasDdId ? ddChampById.get(aliasDdId.toLowerCase()) : undefined) ??
      ddChampById.get(champ.id.toLowerCase()) ??
      ddChampBySlug.get(repoSlug) ??
      (byNameList && byNameList.length === 1 ? byNameList[0] : undefined);

    if (!hit) {
      unmatchedChampions.push(champ.id);
      continue;
    }

    const ddCost = typeof hit.en.cost === 'number' ? hit.en.cost : (hit.en.tier ?? champ.cost);
    if (ddCost !== champ.cost) {
      costDiffs.push({ id: champ.id, repoCost: champ.cost, ddCost });
    }

    const ddId = (hit.en.id || hit.key).split('/').pop() || hit.key;
    champions[champ.id] = {
      ddId,
      icon: hit.en.image.icon || `${ddId}.png`,
      splash: hit.en.image.full || `${ddId}_Splash.png`,
      nameVi: (hit.vi?.name || hit.en.name).trim(),
      nameEn: hit.en.name.trim(),
      cost: ddCost,
    };
  }

  // 2. Traits
  const ddTraitById = new Map<string, { key: string; en: RawDDragonEntity; vi?: RawDDragonEntity }>();
  const ddTraitBySlug = new Map<string, { key: string; en: RawDDragonEntity; vi?: RawDDragonEntity }>();
  const ddTraitByName = new Map<string, { key: string; en: RawDDragonEntity; vi?: RawDDragonEntity }>();

  for (const [key, en] of Object.entries(enTrait.data)) {
    const rawId = (en.id || key).split('/').pop() || key;
    if (!/19/.test(rawId) && !/19/.test(key)) continue;
    const entry = { key, en, vi: viTrait.data[key] };
    ddTraitById.set(rawId.toLowerCase(), entry);
    ddTraitById.set(key.toLowerCase(), entry);
    ddTraitBySlug.set(normalizeDdTraitSlug(rawId), entry);
    ddTraitByName.set(foldKey(en.name), entry);
  }

  const traits: Record<string, DDragonSimpleEntry> = {};
  const unmatchedTraits: string[] = [];

  for (const tr of seed.traits) {
    const aliasDdId = TRAIT_DD_ALIASES[tr.id];
    const repoSlug = foldKey(tr.id.replace(/^TFT19_|^DA_/i, ''));
    const hit =
      (aliasDdId ? ddTraitById.get(aliasDdId.toLowerCase()) : undefined) ??
      ddTraitById.get(tr.id.toLowerCase()) ??
      ddTraitBySlug.get(repoSlug) ??
      ddTraitByName.get(foldKey(tr.nameEn));

    if (!hit) {
      unmatchedTraits.push(tr.id);
      continue;
    }

    const ddId = (hit.en.id || hit.key).split('/').pop() || hit.key;
    traits[tr.id] = {
      ddId,
      icon: hit.en.image.full,
      nameVi: (hit.vi?.name || hit.en.name).trim(),
      nameEn: hit.en.name.trim(),
    };
  }

  for (const entry of ddTraitById.values()) {
    const ddId = (entry.en.id || entry.key).split('/').pop() || entry.key;
    if (!Object.values(traits).some((t) => t.ddId === ddId) && !traits[ddId]) {
      traits[ddId] = {
        ddId,
        icon: entry.en.image.full,
        nameVi: (entry.vi?.name || entry.en.name).trim(),
        nameEn: entry.en.name.trim(),
      };
    }
  }

  // 3. Items
  const ddItemById = new Map<string, { key: string; en: RawDDragonEntity; vi?: RawDDragonEntity }>();
  const ddItemBySlug = new Map<string, { key: string; en: RawDDragonEntity; vi?: RawDDragonEntity }>();
  const ddItemByName = new Map<string, { key: string; en: RawDDragonEntity; vi?: RawDDragonEntity }>();

  for (const [key, en] of Object.entries(enItem.data)) {
    const rawId = (en.id || key).split('/').pop() || key;
    const entry = { key, en, vi: viItem.data[key] };
    ddItemById.set(rawId.toLowerCase(), entry);
    ddItemById.set(key.toLowerCase(), entry);
    const slug = normalizeDdItemSlug(rawId);
    if (slug && !ddItemBySlug.has(slug)) ddItemBySlug.set(slug, entry);
    const nameKey = foldKey(en.name);
    if (nameKey && !ddItemByName.has(nameKey)) ddItemByName.set(nameKey, entry);
  }

  const items: Record<string, DDragonSimpleEntry> = {};
  const unmatchedItems: string[] = [];

  for (const it of seed.items) {
    const aliasDdId = ITEM_DD_ALIASES[it.id];
    const repoSlug = normalizeDdItemSlug(it.id);
    const hit =
      (aliasDdId ? ddItemById.get(aliasDdId.toLowerCase()) : undefined) ??
      ddItemById.get(it.id.toLowerCase()) ??
      (it.nameEn ? ddItemByName.get(foldKey(it.nameEn)) : undefined) ??
      ddItemBySlug.get(repoSlug);

    if (!hit) {
      unmatchedItems.push(it.id);
      continue;
    }

    const ddId = (hit.en.id || hit.key).split('/').pop() || hit.key;
    items[it.id] = {
      ddId,
      icon: hit.en.image.full,
      nameVi: (hit.vi?.name || hit.en.name).trim(),
      nameEn: hit.en.name.trim(),
    };
  }

  for (const entry of ddItemById.values()) {
    const ddId = (entry.en.id || entry.key).split('/').pop() || entry.key;
    if (!items[ddId]) {
      items[ddId] = {
        ddId,
        icon: entry.en.image.full,
        nameVi: (entry.vi?.name || entry.en.name).trim(),
        nameEn: entry.en.name.trim(),
      };
    }
  }

  // 4. Augments
  const ddAugById = new Map<string, { key: string; en: RawDDragonEntity; vi?: RawDDragonEntity }>();
  const ddAugByName = new Map<string, { key: string; en: RawDDragonEntity; vi?: RawDDragonEntity }>();

  for (const [key, en] of Object.entries(enAug.data)) {
    const rawId = (en.id || key).split('/').pop() || key;
    const entry = { key, en, vi: viAug.data[key] };
    ddAugById.set(rawId.toLowerCase(), entry);
    ddAugById.set(key.toLowerCase(), entry);
    const nameKey = foldKey(en.name);
    if (nameKey && !ddAugByName.has(nameKey)) ddAugByName.set(nameKey, entry);
  }

  const augments: Record<string, DDragonAugmentEntry> = {};
  const unmatchedAugments: string[] = [];

  for (const aug of seed.augments) {
    const aliasDdId = AUGMENT_DD_ALIASES[aug.id];
    const cleanNameEn = (aug.nameEn || '').replace(/\s*\([^)]+\)\s*$/, '').trim();
    const hit =
      (aliasDdId ? ddAugById.get(aliasDdId.toLowerCase()) : undefined) ??
      ddAugById.get(aug.id.toLowerCase()) ??
      (aug.nameEn ? ddAugByName.get(foldKey(aug.nameEn)) : undefined) ??
      (cleanNameEn ? ddAugByName.get(foldKey(cleanNameEn)) : undefined);

    if (!hit) {
      unmatchedAugments.push(aug.id);
      continue;
    }

    const ddId = (hit.en.id || hit.key).split('/').pop() || hit.key;
    augments[aug.id] = {
      ddId,
      icon: hit.en.image.full,
      nameVi: (hit.vi?.name || hit.en.name).trim(),
      nameEn: hit.en.name.trim(),
      descVi: cleanDDragonDescription(hit.vi?.description),
      descEn: cleanDDragonDescription(hit.en.description),
    };
  }

  for (const entry of ddAugById.values()) {
    const ddId = (entry.en.id || entry.key).split('/').pop() || entry.key;
    if (!augments[ddId]) {
      augments[ddId] = {
        ddId,
        icon: entry.en.image.full,
        nameVi: (entry.vi?.name || entry.en.name).trim(),
        nameEn: entry.en.name.trim(),
        descVi: cleanDDragonDescription(entry.vi?.description),
        descEn: cleanDDragonDescription(entry.en.description),
      };
    }
  }

  const sortRecord = <T>(rec: Record<string, T>): Record<string, T> =>
    Object.fromEntries(Object.keys(rec).sort((a, b) => a.localeCompare(b)).map((k) => [k, rec[k]]));

  return {
    map: {
      version,
      champions: sortRecord(champions),
      traits: sortRecord(traits),
      items: sortRecord(items),
      augments: sortRecord(augments),
      regalia: sortRecord(Object.fromEntries(
        Object.entries(regalia.data.RANKED_TFT).map(([tier, { image }]) => [tier, image.full])
      )),
    },
    unmatchedChampions,
    unmatchedTraits,
    unmatchedItems,
    unmatchedAugments,
    costDiffs,
  };
}

export function writeDDragonSet19MapFile(
  map: DDragonSet19Map,
  outputPath = path.join(process.cwd(), 'src/lib/data/generated/ddragon-tft19.json')
): boolean {
  const nextJson = `${JSON.stringify(map, null, 2)}\n`;
  if (fs.existsSync(outputPath)) {
    const prevJson = fs.readFileSync(outputPath, 'utf8');
    if (prevJson === nextJson) return false;
  }
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, nextJson, 'utf8');
  return true;
}
