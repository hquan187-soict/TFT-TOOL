import type {
  ChampionAbility,
  ChampionStats,
  PatchReleaseFile,
  StaticEntity,
  TraitEffectTier,
} from '@/types/tft';
import { getOfficialArtMeta, officialArt } from '@/lib/assets/official-art';
import {
  applyPatchChanges,
  type ManualOverridesMap,
  type PatchableCatalogChampion,
  type PatchableCatalogTrait,
} from '@/lib/data/patches/apply-patch-changes';
import releasesJson from '@/lib/data/patches/tft19-releases.json';
import manualOverridesJson from '@/lib/data/patches/tft19-manual-overrides.json';
import abilityVi from '../i18n/tft19-ability-vi.json';
import rawCatalogChampions from './tft19-pbe-11-18-champions.json';
import rawCatalogTraits from './tft19-pbe-11-18-traits.json';
import rawCatalogItems from './tft19-pbe-11-18-items.json';
import rawCatalogAugments from './tft19-pbe-11-18-augments.json';

export interface Set19CatalogChampionRow {
  id: string;
  role: string;
  cost?: number;
  stats: ChampionStats & { ability?: ChampionAbility };
}

export interface Set19CatalogTraitRow {
  id: string;
  nameEn: string;
  nameVi: string;
  category: NonNullable<StaticEntity['mechanics']['trait_category']>;
  stats: StaticEntity['stats'];
  championIds: string[];
}

const TRAIT_EFFECT_VI_BACKFILL: Record<string, Record<number, string[]>> = {
  TFT19_Pentakill: {
    3: ['15% SMCK và SMPT, hành quyết 2 kẻ địch.'],
    7: [
      '35% SMCK và SMPT. Hành quyết 4 kẻ địch. Kẻ địch đầu tiên bị hạ gục triệu hồi Nữ Kỵ Sĩ Thép thay cho ma sương.',
      '35% SMCK và SMPT. QUẨY TUNG SÂN KHẤU!!!!!!!',
    ],
  },
  TFT19_KDA: {
    3: ['POP/STARS: Kỹ năng tiêu hao ít hơn 10% Năng Lượng.'],
    5: ['DRUM GO DUM: Tạo Lá Chắn 12% Máu tối đa trong 8 giây.'],
    7: ['VILLAIN: Nhận 45% Tốc Độ Đánh và Khuếch Đại Sát Thương giảm dần trong 8 giây.'],
    10: ['I\'LL SHOW YOU: Cường hóa toàn bộ hiệu ứng trước đó thêm 1,25 lần.'],
    13: ['WATCH ME: Làm choáng toàn bộ kẻ địch trong 0,8 giây.'],
    15: ['FIRESTARTER: Kẻ địch chịu sát thương phép bằng 10% Máu tối đa trong 8 giây.'],
    21: ['GIRLS: Thành viên K/DA thăng hoa lên 4 sao.'],
  },
  TFT19_Synthwave: {
    1: ['Khi còn 35% Máu, nhận Lá Chắn trong 6 giây bằng 50% lượng Hồi Máu và Lá Chắn nhận được trong giao tranh.'],
  },
  TFT19_BeachPop: {
    3: ['Đặt nhạc cụ lên sân cường hóa đồng minh liền kề: hồi 2% Máu mỗi 3 giây; tướng Beach Pop nhận thêm Tốc Độ Đánh và hồi Năng Lượng mỗi 3 giây.'],
    5: ['Đặt thêm nhạc cụ lên sân cường hóa đồng minh liền kề: hồi 2% Máu mỗi 3 giây; tướng Beach Pop nhận thêm Tốc Độ Đánh và hồi Năng Lượng mỗi 3 giây.'],
    7: ['Đặt nhạc cụ lên sân cường hóa đồng minh liền kề ở quy mô tối đa: hồi 2% Máu mỗi 3 giây; tướng Beach Pop nhận thêm Tốc Độ Đánh và hồi Năng Lượng mỗi 3 giây.'],
  },
  TFT19_TrueDamage: {
    3: [
      'Mặt A · Thắng: Tướng True Damage gây thêm 18% sát thương chuẩn. Nhận 2 Bling khi hạ gục + 15 khi thắng giao tranh.',
      'Mặt B · Thua: Sau khi thua, nhận 20 Bling + 4 mỗi trận thua liên tiếp trên Mặt B. Nếu thắng, mất 20% Bling.',
    ],
    5: [
      '30% sát thương chuẩn. 4 Bling khi hạ gục + 20 khi thắng giao tranh.',
      '67% sát thương chuẩn. 10 Bling khi hạ gục + 30 khi thắng giao tranh. Kim Cương: KNOW MY NAME vang lên, gây thêm 99% sát thương chuẩn và nhân đôi Bling.',
      'Mỗi vòng sau giao tranh, hồi 2 Máu Linh Thú và nhận 2 XP.',
      'Mỗi vòng sau giao tranh, hồi 2 Máu Linh Thú và nhận 2 XP. Kim Cương: GIANTS vang lên, gây thêm 99% sát thương chuẩn và rơi vàng khi hạ gục.',
    ],
  },
  TFT19_Heartsteel: {
    1: ['Thành viên Heartsteel ban hiệu ứng cộng thêm cho cả đội.'],
    3: ['Chọn một Bias để cường hóa Kỹ Năng của tướng Heartsteel.'],
    5: ['Chọn thêm một Bias thứ 2.'],
    7: [
      'Tướng Heartsteel nhận thêm 120% hiệu ứng Heartsteel đang kích hoạt.',
      'Tướng Heartsteel nhận thêm 120% hiệu ứng Heartsteel đang kích hoạt. Kim Cương: HEARTSTEEL ĐÃ TRỞ LẠI!',
    ],
  },
  TFT19_EDM: {
    2: ['Kỹ Năng của tướng EDM được nâng cấp mạnh mẽ và hiệu quả hơn.'],
  },
  TFT19_RnB: {
    1: ['Đội của bạn giảm 6% sát thương nhận vào từ Kỹ Năng.'],
    2: ['Mel và Rell mạnh nhất của bạn được kết nối linh hồn: 70% sát thương Mel nhận chuyển sang Rell; Rell hồi máu bằng 25% sát thương Mel gây ra.'],
  },
};

export function backfillTraitEffectsVi(traits: PatchableCatalogTrait[]): void {
  for (const trait of traits) {
    const effects = trait.stats.traitEffects;
    if (!effects || effects.length === 0) continue;
    const backfillMap = TRAIT_EFFECT_VI_BACKFILL[trait.id];
    const seenByMinUnits = new Map<number, number>();
    for (const tier of effects as TraitEffectTier[]) {
      const idx = seenByMinUnits.get(tier.minUnits) ?? 0;
      seenByMinUnits.set(tier.minUnits, idx + 1);
      if (tier.descriptionVi && tier.descriptionVi.trim().length > 0) continue;
      const customVi = backfillMap?.[tier.minUnits]?.[idx] ?? backfillMap?.[tier.minUnits]?.[0];
      if (customVi) {
        tier.descriptionVi = customVi;
      } else if (tier.descriptionEn) {
        tier.descriptionVi = tier.descriptionEn;
      }
    }
  }
}

function buildPatchedCatalog() {
  const releaseFile = releasesJson as PatchReleaseFile;
  const manualOverrides = manualOverridesJson as unknown as ManualOverridesMap;

  const baseChampions: PatchableCatalogChampion[] = (
    rawCatalogChampions as unknown as Set19CatalogChampionRow[]
  ).map((c) => {
    const ddMeta = getOfficialArtMeta('champion', c.id);
    const ddCost =
      ddMeta && 'cost' in ddMeta && typeof ddMeta.cost === 'number' ? ddMeta.cost : 0;
    const clonedStats = JSON.parse(JSON.stringify(c.stats)) as Partial<ChampionStats>;
    const localized = abilityVi[c.id as keyof typeof abilityVi];
    if (localized && clonedStats.ability && 'description' in clonedStats.ability) {
      clonedStats.ability.description = localized.description;
    }
    if (
      c.id === 'TFT19_KaiSa' &&
      clonedStats.ability &&
      'description' in clonedStats.ability
    ) {
      clonedStats.ability.description = clonedStats.ability.description.replace(
        /39\/59\/95/g,
        '33/50/80'
      );
      if (clonedStats.ability.description_en) {
        clonedStats.ability.description_en = clonedStats.ability.description_en.replace(
          /39\/59\/95/g,
          '33/50/80'
        );
      }
    }
    return {
      id: c.id,
      role: c.role,
      cost: ddCost,
      stats: clonedStats,
    };
  });

  const baseTraits: PatchableCatalogTrait[] = JSON.parse(
    JSON.stringify(rawCatalogTraits)
  ) as PatchableCatalogTrait[];
  backfillTraitEffectsVi(baseTraits);

  const baseItems: StaticEntity[] = JSON.parse(
    JSON.stringify(rawCatalogItems)
  ) as StaticEntity[];

  const baseAugments: StaticEntity[] = JSON.parse(
    JSON.stringify(rawCatalogAugments)
  ) as StaticEntity[];

  const result = applyPatchChanges(
    {
      catalogChampions: baseChampions,
      catalogTraits: baseTraits,
      catalogItems: baseItems,
      catalogAugments: baseAugments,
    },
    releaseFile.releases,
    manualOverrides
  );

  const patchedChampions: Set19CatalogChampionRow[] = (
    result.data.catalogChampions ?? []
  ).map((c) => ({
    id: c.id,
    role: c.role ?? 'HybridSpecialist',
    cost: c.cost,
    stats: c.stats as ChampionStats & { ability?: ChampionAbility },
  }));

  const patchedTraits: Set19CatalogTraitRow[] = (
    result.data.catalogTraits ?? []
  ).map((t) => {
    const ddMeta = getOfficialArtMeta('trait', t.id);
    return {
      id: t.id,
      nameEn: ddMeta?.nameEn || t.nameEn,
      nameVi: t.nameVi,
      category: t.category,
      stats: t.stats,
      championIds: t.championIds,
    };
  });

  const patchedItems: StaticEntity[] = (result.data.catalogItems ?? []).map((item) => {
    const ddUrl = officialArt('item', item.id);
    const ddMeta = getOfficialArtMeta('item', item.id);
    return {
      ...item,
      name: ddMeta?.nameVi || item.name,
      name_en: ddMeta?.nameEn || item.name_en,
      // no Data Dragon asset for this (e.g. DA_GlitterBomb19_Emblem, Heartsteel selectors)
      icon_url: ddUrl ?? item.icon_url,
    };
  });

  const patchedAugments: StaticEntity[] = (result.data.catalogAugments ?? []).map(
    (aug) => {
      const ddUrl = officialArt('augment', aug.id);
      const ddMeta = getOfficialArtMeta('augment', aug.id);
      return {
        ...aug,
        name: ddMeta?.nameVi || aug.name,
        name_en: ddMeta?.nameEn || aug.name_en,
        // no Data Dragon asset for this (e.g. PyramidScheme levels, BundleOShroomsSilver)
        icon_url: ddUrl ?? aug.icon_url,
      };
    }
  );

  return {
    patchedChampions,
    patchedTraits,
    patchedItems,
    patchedAugments,
    summary: {
      currentLabel: releaseFile.currentLabel,
      appliedCount: result.appliedCount,
      alreadyAppliedCount: result.alreadyAppliedCount,
      manualCount: result.manualCount,
      displayOnlyCount: result.displayOnlyCount,
      unresolvedManualIds: result.unresolvedManualIds,
      statuses: result.statuses,
    },
  };
}

const BUILT = buildPatchedCatalog();

export const PATCHED_SET19_CATALOG_CHAMPIONS: readonly Set19CatalogChampionRow[] =
  BUILT.patchedChampions;

export const PATCHED_SET19_CATALOG_TRAITS: readonly Set19CatalogTraitRow[] =
  BUILT.patchedTraits;

export const PATCHED_SET19_CATALOG_ITEMS: readonly StaticEntity[] =
  BUILT.patchedItems;

export const PATCHED_SET19_CATALOG_AUGMENTS: readonly StaticEntity[] =
  BUILT.patchedAugments;

export const SET19_CATALOG_PATCH_SUMMARY = BUILT.summary;
