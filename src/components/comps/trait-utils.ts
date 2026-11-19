import { CompTraitInfo, CompUnit, MetaComp, SupportedLanguage } from '@/types/tft';
import {
  EntityResolverIndex,
  resolveAugment,
  resolveTrait,
  resolveUnit,
} from '@/lib/adapters/entity-resolver';
import { TFT18_TRAIT_BREAKPOINTS, TraitStyle } from '@/lib/traits';
import { SET19_TRAITS } from '@/lib/adapters/set19-ground-truth';

const SET19_TRAIT_BREAKPOINTS: Record<string, number[]> = {};
for (const tr of SET19_TRAITS) {
  SET19_TRAIT_BREAKPOINTS[tr.name] = tr.breakpoints;
  SET19_TRAIT_BREAKPOINTS[tr.nameEn] = tr.breakpoints;
  SET19_TRAIT_BREAKPOINTS[tr.id] = tr.breakpoints;
}

const STYLE_PRIORITY: Record<TraitStyle, number> = {
  prismatic: 4,
  gold: 3,
  silver: 2,
  bronze: 1,
};

/**
 * Computes active trait synergies dynamically from a composition's units.
 * Strictly respects TFT rule: duplicate copies of the same champion do not double-count traits.
 * Evaluates active breakpoints and returns traits sorted by style priority then count descending.
 */
export function computeActiveTraitsFromUnits(
  units: CompUnit[],
  index: EntityResolverIndex,
  lang: SupportedLanguage = 'vi'
): CompTraitInfo[] {
  if (!Array.isArray(units) || units.length === 0) return [];

  // 1. Deduplicate by unique champion identifier
  const uniqueUnits = new Map<string, { champion_id: string; name: string; traits: string[] }>();

  for (const u of units) {
    if (!u.champion_id && !u.name) continue;
    const resolved =
      resolveUnit(u.champion_id, { index, lang }) ??
      (u.name ? resolveUnit(u.name, { index, lang }) : null);

    const key = (resolved?.id || u.champion_id || u.name || '').toLowerCase();
    if (!uniqueUnits.has(key)) {
      const unitTraits =
        (lang === 'en' ? resolved?.traitsEn : resolved?.traitsVi) ??
        resolved?.traits ??
        (u as unknown as { traits?: string[] }).traits ??
        [];

      uniqueUnits.set(key, {
        champion_id: resolved?.id || u.champion_id,
        name: resolved?.name || u.name || '',
        traits: unitTraits,
      });
    }
  }

  // 2. Count traits across unique champions
  const traitCounts = new Map<
    string,
    { count: number; resolved: ReturnType<typeof resolveTrait> }
  >();

  for (const u of uniqueUnits.values()) {
    for (const rawTrait of u.traits) {
      if (!rawTrait || typeof rawTrait !== 'string') continue;
      const trimmed = rawTrait.trim();
      if (!trimmed) continue;

      const resolvedTr = resolveTrait(trimmed, { index, lang });
      const id = resolvedTr?.id || trimmed;
      const existing = traitCounts.get(id);
      if (existing) {
        existing.count++;
      } else {
        traitCounts.set(id, { count: 1, resolved: resolvedTr });
      }
    }
  }

  // 3. Evaluate active breakpoints & tier styles
  const activeTraits: CompTraitInfo[] = [];

  for (const [traitId, { count, resolved }] of traitCounts.entries()) {
    const nameVi = resolved?.nameVi || resolved?.name || traitId;
    const isSet19 = index.activeSetId?.includes('19') ?? true;
    const tiers =
      (resolved?.entity?.stats?.breakpoints as number[] | undefined) ||
      (isSet19
        ? SET19_TRAIT_BREAKPOINTS[nameVi] ||
          SET19_TRAIT_BREAKPOINTS[resolved?.name ?? ''] ||
          SET19_TRAIT_BREAKPOINTS[traitId]
        : undefined) ||
      TFT18_TRAIT_BREAKPOINTS[nameVi] ||
      TFT18_TRAIT_BREAKPOINTS[resolved?.name ?? ''] ||
      [2, 4, 6];

    let activeTierIndex = -1;
    for (let i = tiers.length - 1; i >= 0; i--) {
      if (count >= tiers[i]) {
        activeTierIndex = i;
        break;
      }
    }
    if (activeTierIndex < 0) continue;

    let style: TraitStyle = 'bronze';
    if (tiers.length === 1) {
      style = 'gold'; // Unique 1-unit trait (Cổ Thụ, Cự Thạch, etc.)
    } else {
      const isMaxTier = activeTierIndex === tiers.length - 1;
      if (isMaxTier && tiers.length >= 3) {
        style = 'prismatic';
      } else if (activeTierIndex === 2 || (isMaxTier && tiers.length === 2)) {
        style = 'gold';
      } else if (activeTierIndex === 1) {
        style = 'silver';
      } else {
        style = 'bronze';
      }
    }

    activeTraits.push({
      trait_id: resolved?.id || traitId,
      name: resolved?.name || nameVi,
      count,
      style,
      icon_url: resolved?.iconUrl || '',
    });
  }

  // 4. Sort: Prismatic > Gold > Silver > Bronze, then count descending
  return activeTraits.sort((a, b) => {
    const pA = a.style ? STYLE_PRIORITY[a.style as TraitStyle] ?? 0 : 0;
    const pB = b.style ? STYLE_PRIORITY[b.style as TraitStyle] ?? 0 : 0;
    if (pA !== pB) return pB - pA;
    return b.count - a.count;
  });
}

export interface ResolvedAugmentBadge {
  raw: string;
  id: string;
  name: string;
  iconUrl: string;
  isEntity: true;
}

const SET19_TRAIT_AUGMENT_MAP: Record<string, { id: string; vi: string; en: string; icon: string }> = {
  kda: {
    id: 'TFT19_Augment_KDAPrismaticTour',
    vi: 'K/DA Prismatic Tour',
    en: 'K/DA Prismatic Tour',
    icon: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/augments/hexcore/kda-prismatic-tour-iii.png',
  },
  pentakill: {
    id: 'TFT19_Augment_PentakillPrismaticTour',
    vi: 'Pentakill Prismatic Tour',
    en: 'Pentakill Prismatic Tour',
    icon: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/augments/hexcore/pentakill-prismatic-tour-iii.png',
  },
  heartsteel: {
    id: 'TFT19_Augment_HeartsteelPrismaticTour',
    vi: 'Heartsteel Prismatic Tour',
    en: 'Heartsteel Prismatic Tour',
    icon: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/augments/hexcore/heartsteel-prismatic-tour-iii.png',
  },
  ionicspark: {
    id: 'TFT19_Augment_IonicSparkPrismaticTour',
    vi: 'Ionic Spark Prismatic Tour',
    en: 'Ionic Spark Prismatic Tour',
    icon: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/augments/hexcore/ionicspark-prismatic-tour-iii.png',
  },
  truedamage: {
    id: 'TFT19_Augment_TrueDamagePrismaticTour',
    vi: 'True Damage Prismatic Tour',
    en: 'True Damage Prismatic Tour',
    icon: 'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/augments/hexcore/truedamage-prismatic-tour-iii.png',
  },
};

const DEFAULT_SET19_AUGMENTS = [
  'TFT19_Augment_MaGianLan',
  'TFT19_Augment_MoHinhDaCap',
  'TFT19_Augment_ThoaThuanNhanBan',
  'TFT19_Augment_RerollExe',
];

const TRAIT_AUGMENT_MAP: Record<string, { id: string; vi: string; en: string; icon: string }> = {
  elderwood: {
    id: 'DA_18_ElderwoodTraitAugment',
    vi: 'Thiên Nhiên Che Chở',
    en: "Nature's Shelter",
    icon: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_elderwood.png',
  },
  thanrung: {
    id: 'DA_18_ElderwoodTraitAugment',
    vi: 'Thiên Nhiên Che Chở',
    en: "Nature's Shelter",
    icon: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_elderwood.png',
  },
  blossom: {
    id: 'DA_18_BlossomTraitAugment',
    vi: 'Tiếng Gọi Hoa Linh',
    en: "Blossom's Call",
    icon: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_blossom.png',
  },
  hoalinh: {
    id: 'DA_18_BlossomTraitAugment',
    vi: 'Tiếng Gọi Hoa Linh',
    en: "Blossom's Call",
    icon: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_blossom.png',
  },
  coven: {
    id: 'DA_18_CovenTraitAugment',
    vi: 'Tín Đồ Tiên Hắc Ám',
    en: 'Coven Acolyte',
    icon: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_coven.png',
  },
  tienhacam: {
    id: 'DA_18_CovenTraitAugment',
    vi: 'Tín Đồ Tiên Hắc Ám',
    en: 'Coven Acolyte',
    icon: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_coven.png',
  },
  fae: {
    id: 'DA_18_FaeTraitAugment',
    vi: 'Hóa Lớn',
    en: 'Embiggen',
    icon: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_fae.png',
  },
  tienlinh: {
    id: 'DA_18_FaeTraitAugment',
    vi: 'Hóa Lớn',
    en: 'Embiggen',
    icon: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_fae.png',
  },
  riftbeast: {
    id: 'DA_18_RiftbeastTraitAugment',
    vi: 'Quái Rừng Omega',
    en: 'Omega Riftbeast',
    icon: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_riftbeast.png',
  },
  quairung: {
    id: 'DA_18_RiftbeastTraitAugment',
    vi: 'Quái Rừng Omega',
    en: 'Omega Riftbeast',
    icon: 'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_18_riftbeast.png',
  },
};

const DEFAULT_AUGMENTS = [
  'DA_18_BigGrabBag',
  'DA_18_CaretakersAlly',
  'DA_18_BranchingOut',
  'DA_18_DuoQueue',
];

const DEFAULT_AUGMENT_ICON =
  'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/augments/hexcore/branching-out-i.png';

/**
 * Resolves or derives clean, entity-trigger-ready recommended augments for a comp.
 * Guarantees every augment has a valid icon and is wrapped in <EntityTrigger type="augment">.
 */
export function deriveCompRecommendedAugments(
  comp: MetaComp,
  visibleTraits: CompTraitInfo[],
  index: EntityResolverIndex,
  lang: SupportedLanguage = 'vi'
): ResolvedAugmentBadge[] {
  const isEn = lang === 'en';
  const isSet19 =
    (comp.set_id || index.activeSetId || process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19')
      .toUpperCase()
      .includes('19');
  const activeTraitMap = isSet19 ? SET19_TRAIT_AUGMENT_MAP : TRAIT_AUGMENT_MAP;
  const activeDefaultAugments = isSet19 ? DEFAULT_SET19_AUGMENTS : DEFAULT_AUGMENTS;
  const rawAugs = comp.guide_notes?.recommended_augments ?? [];

  if (rawAugs.length > 0) {
    return rawAugs.map((raw) => {
      const resolved = resolveAugment(raw, { index, lang });
      if (resolved) {
        let iconUrl = resolved.iconUrl;
        if (!iconUrl || iconUrl.includes('missing-t2')) {
          // Check if associated with trait
          const lowerId = resolved.id.toLowerCase();
          for (const [key, mapping] of Object.entries(activeTraitMap)) {
            if (lowerId.includes(key)) {
              iconUrl = mapping.icon;
              break;
            }
          }
          if (!iconUrl || iconUrl.includes('missing-t2')) {
            iconUrl = DEFAULT_AUGMENT_ICON;
          }
        }
        return {
          raw,
          id: resolved.id,
          name: resolved.name,
          iconUrl,
          isEntity: true,
        };
      }

      // Check trait augment mapping by text
      const cleanRaw = raw.toLowerCase().replace(/[^a-z0-9]/g, '');
      for (const [key, mapping] of Object.entries(activeTraitMap)) {
        if (cleanRaw.includes(key)) {
          return {
            raw,
            id: mapping.id,
            name: isEn ? mapping.en : mapping.vi,
            iconUrl: mapping.icon,
            isEntity: true,
          };
        }
      }

      return {
        raw,
        id: `augment_${cleanRaw || 'generic'}`,
        name: raw,
        iconUrl: DEFAULT_AUGMENT_ICON,
        isEntity: true,
      };
    });
  }

  // Derive from top active traits + universal high-tier augments
  const result: ResolvedAugmentBadge[] = [];
  const addedIds = new Set<string>();

  for (const tr of visibleTraits.slice(0, 3)) {
    const slug = (tr.trait_id || tr.name).toLowerCase().replace(/[^a-z0-9]/g, '');
    for (const [key, mapping] of Object.entries(activeTraitMap)) {
      if (slug.includes(key) && !addedIds.has(mapping.id)) {
        addedIds.add(mapping.id);
        const resolved = resolveAugment(mapping.id, { index, lang });
        result.push({
          raw: mapping.id,
          id: mapping.id,
          name: resolved?.name || (isEn ? mapping.en : mapping.vi),
          iconUrl: resolved?.iconUrl || mapping.icon,
          isEntity: true,
        });
        break;
      }
    }
  }

  // Add universal augments to reach 3-4 augments
  for (const augId of activeDefaultAugments) {
    if (result.length >= 4) break;
    if (addedIds.has(augId)) continue;
    addedIds.add(augId);

    const resolved = resolveAugment(augId, { index, lang });
    if (resolved) {
      result.push({
        raw: augId,
        id: resolved.id,
        name: resolved.name,
        iconUrl: resolved.iconUrl || DEFAULT_AUGMENT_ICON,
        isEntity: true,
      });
    }
  }

  return result;
}
