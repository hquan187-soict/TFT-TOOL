import type { ChampionAbility, StaticEntity } from '@/types/tft';
import { getPatchReleases } from '@/lib/config/set';
import { officialArt } from '@/lib/assets/official-art';
import { SET19_TRAITS } from '@/lib/adapters/set19-ground-truth';
import { equipmentForSet } from './equipment';
import {
  PATCHED_SET19_CATALOG_AUGMENTS,
  PATCHED_SET19_CATALOG_CHAMPIONS,
  PATCHED_SET19_CATALOG_TRAITS,
} from './patched-catalog';

type TraitReference = {
  id: string;
  nameVi: string;
  nameEn: string;
  category: NonNullable<StaticEntity['mechanics']['trait_category']>;
  championIds: string[];
  stats: StaticEntity['stats'];
};

const latest = getPatchReleases('TFT19').at(-1)!;
const references = {
  TFT19: {
    version: latest.label,
    publishedThrough: Date.parse(`${latest.publishedDate}T23:59:59.999Z`),
    units: new Map(PATCHED_SET19_CATALOG_CHAMPIONS.map((unit) => [unit.id, unit])),
    traits: [...PATCHED_SET19_CATALOG_TRAITS] as TraitReference[],
    augments: [...PATCHED_SET19_CATALOG_AUGMENTS] as StaticEntity[],
  },
};

const EXTRA_TRAIT_ICONS: Record<string, string> = {
  DA_Seraphine19_SuperstarTrait: '/traits/unique/superstar.png',
  DA_Seraphine19_RisingStarTrait: '/traits/unique/rising-star.png',
};
const fallbackTraits = new Map(SET19_TRAITS.map((trait) => [trait.id, trait]));

function starStats(values?: number[]): [number, number, number] | undefined {
  return values && values.length === 3 ? [values[0], values[1], values[2]] : undefined;
}

export function applyDatabaseReference(activeSetId: string, data: {
  champions: StaticEntity[];
  traits: StaticEntity[];
  items: StaticEntity[];
  augments: StaticEntity[];
}) {
  const reference = references[activeSetId.toUpperCase() as keyof typeof references];
  if (!reference) {
    return {
      champions: data.champions,
      traits: data.traits,
      catalogItems: data.items,
      catalogAugments: data.augments,
      referenceVersion: undefined,
    };
  }

  const liveTraits = new Map(data.traits.map((trait) => [trait.id, trait]));
  const catalogAugments = new Map(reference.augments.map((augment) => [augment.id.toLowerCase(), augment]));
  for (const live of data.augments) {
    const id = live.id.toLowerCase();
    if (
      live.entity_type !== 'augment' ||
      live.set_id.toUpperCase() !== activeSetId.toUpperCase() ||
      /^tft18_|_item$/.test(id) ||
      !(Date.parse(live.updated_at ?? '') > reference.publishedThrough)
    ) continue;

    const previous = catalogAugments.get(id);
    catalogAugments.set(id, previous ? {
      ...previous,
      ...live,
      name_en: live.name_en || previous.name_en,
      icon_url: previous.icon_url.startsWith('/') ? previous.icon_url : live.icon_url || previous.icon_url,
      stats: { ...previous.stats, ...live.stats },
      mechanics: {
        ...previous.mechanics,
        ...live.mechanics,
        desc_en: live.mechanics.desc_en || live.stats.descriptionEn || previous.mechanics.desc_en,
        desc_vi: live.mechanics.desc_vi || live.stats.descriptionVi || previous.mechanics.desc_vi,
      },
    } : live);
  }
  return {
    referenceVersion: reference.version,
    champions: data.champions.map((champion) => {
      const row = reference.units.get(champion.id);
      const ddIcon = officialArt('champion', champion.id);
      if (!row) {
        return ddIcon ? { ...champion, icon_url: ddIcon } : champion;
      }
      const { ability, hpByStar, adByStar, ...stats } = row.stats;
      const currentAbility = champion.stats.ability;
      const abilityIcon = currentAbility && (
        'icon_url' in currentAbility ? currentAbility.icon_url :
        'icon' in currentAbility ? currentAbility.icon : undefined
      );
      const englishTraits = champion.mechanics.traits_en ?? [];
      const localizedTraits = englishTraits.length === champion.traits.length
        ? champion.traits.map((name, index) => reference.traits.find((trait) => trait.nameEn === englishTraits[index])?.nameVi ?? name)
        : champion.traits;
      return {
        ...champion,
        // no Data Dragon asset for this if ddIcon is undefined
        icon_url: ddIcon ?? champion.icon_url,
        cost: row.cost && row.cost > 0 ? row.cost : champion.cost,
        traits: localizedTraits,
        stats: {
          ...champion.stats,
          ...stats,
          hpByStar: starStats(hpByStar),
          adByStar: starStats(adByStar),
          ...(ability && {
            ability: {
              ...ability,
              damageType: ability.damageType as ChampionAbility['damageType'],
              icon_url: abilityIcon,
            },
          }),
        },
        mechanics: { ...champion.mechanics, role: row.role },
      };
    }),
    traits: reference.traits.map((row): StaticEntity => {
      const live = liveTraits.get(row.id);
      const fallback = fallbackTraits.get(row.id);
      const descriptionVi = row.stats.descriptionVi || live?.mechanics.desc_vi || fallback?.descriptionVi;
      const descriptionEn = row.stats.descriptionEn || live?.mechanics.desc_en || fallback?.descriptionEn;
      // no Data Dragon asset for this when EXTRA_TRAIT_ICONS/local fallback is used
      const traitIcon =
        officialArt('trait', row.id) ?? fallback?.iconUrl ?? live?.icon_url ?? EXTRA_TRAIT_ICONS[row.id] ?? '';
      return {
        ...live,
        id: row.id,
        set_id: activeSetId,
        entity_type: 'trait',
        name: row.nameVi,
        name_en: row.nameEn,
        icon_url: traitIcon,
        cost: 0,
        traits: live?.traits ?? [],
        stats: { ...live?.stats, ...row.stats, descriptionVi, descriptionEn },
        mechanics: {
          type: 'standard',
          ...live?.mechanics,
          trait_category: row.category,
          associated_units: row.championIds,
          name_en: row.nameEn,
          desc_en: descriptionEn,
          desc_vi: descriptionVi,
        },
      };
    }),
    catalogItems: equipmentForSet(activeSetId, data.items),
    catalogAugments: Array.from(catalogAugments.values()),
  };
}

/** Catalog augments matching the given ids or English names, for refs the live DB does not carry. */
export function referenceAugments(activeSetId: string, refs: string[]): StaticEntity[] {
  const reference = references[activeSetId.toUpperCase() as keyof typeof references];
  if (!reference || refs.length === 0) return [];
  const wanted = new Set(refs.map((ref) => ref.trim().toLowerCase()));
  return reference.augments.filter((augment) =>
    wanted.has(augment.id.toLowerCase()) || wanted.has((augment.name_en ?? '').toLowerCase()));
}
