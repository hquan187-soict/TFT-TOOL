import { SET19_CHAMPIONS, SET19_EMBLEMS, SET19_TRAITS } from '@/lib/adapters/set19-ground-truth';
import { getSet19UnitArt } from '@/lib/data/set19-unit-art';
import { isCanonicalCollabEligibleId } from '@/data/tft19-collab-groups';
import { COLLAB_RULES } from '@/lib/collab/types';
import { SET19_PRODUCER_TRAITS } from '@/lib/adapters/set-mechanic';
import { getChampionBuildReference } from '@/lib/data/catalog/set19-champion-build-reference';
import { ACTIVE_SET_ID } from '@/lib/config/set';
import { PATCHED_SET19_CATALOG_CHAMPIONS as championRoles } from '@/lib/data/catalog/patched-catalog';

export function makeFlexCatalog() {
  const traitsByName = new Map(SET19_TRAITS.map((entry) => [entry.nameEn, entry]));
  const roles = new Map(championRoles.map((entry) => [entry.id, entry]));
  return {
    traits: SET19_TRAITS.map(({ id, name, nameEn, isUnique, breakpoints, countingMode }) => ({
      id, name, nameEn, isUnique, breakpoints, countingMode,
    })),
    champions: SET19_CHAMPIONS.map((entry) => {
      const role = roles.get(entry.id);
      const build = getChampionBuildReference({ id: entry.id, set_id: ACTIVE_SET_ID });
      return {
        id: entry.id, name: entry.name, nameEn: entry.nameEn, cost: entry.cost,
        icon: getSet19UnitArt(entry.id) ?? entry.icon,
        traits: entry.traitsEn.flatMap((name) => {
          const trait = traitsByName.get(name);
          return trait ? [trait.id] : [];
        }),
        role: role?.role ?? '',
        range: entry.range ?? role?.stats.range ?? 1,
        damageType: entry.ability?.damageType ?? role?.stats.ability?.damageType,
        archetype: build?.[0],
        coreItems: build?.[1] ?? [],
        alternateItems: build?.[2] ?? [],
        slots: entry.slotsRequired ?? 1,
        collabEligible: isCanonicalCollabEligibleId(entry.id),
        locked: entry.isLocked,
        unlockCategory: entry.unlockCategory,
        unlock: entry.unlockCondition_vi,
      };
    }),
    emblems: SET19_EMBLEMS.map(({ id, name, traitId, iconUrl }) => ({ id, name, traitId, iconUrl })),
    producerTraitIds: SET19_PRODUCER_TRAITS.map((trait) => trait.id),
    jazzId: 'TFT19_Jazz',
    collabId: COLLAB_RULES.COLLAB_TRAIT_ID,
    smeechId: 'TFT19_Smeech',
    sonaId: COLLAB_RULES.SONA_CHAMPION_ID,
    akaliIds: ['TFT19_AkaliKDA', 'TFT19_AkaliTD'],
  };
}

export type FlexCatalog = ReturnType<typeof makeFlexCatalog>;
export type FlexChampion = FlexCatalog['champions'][number];
