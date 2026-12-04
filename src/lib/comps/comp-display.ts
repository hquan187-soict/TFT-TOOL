import type {
  CompTraitInfo,
  MetaComp,
  PlaystyleTag,
  SupportedLanguage,
} from '@/types/tft';
import {
  EntityResolverIndex,
  generateBilingualCompTitle,
  isGarbageCompTitle,
} from '@/lib/adapters/entity-resolver';

function sanitizeCompDisplayTitle(title: string, language: SupportedLanguage): string {
  return title
    .replace(/\bCollab\s+Group\s+\d+\b/gi, language === 'en' ? 'Collab' : 'Hợp Tác')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function resolveCompDisplayTitle(
  comp: MetaComp,
  index: EntityResolverIndex,
  language: SupportedLanguage
): string {
  const auto = generateBilingualCompTitle(
    comp.core_traits || [],
    comp.core_units || [],
    index
  );

  // Names the Meta AI pipeline wrote (still listed in live.owned) use raw Riot IDs; the resolver names them better.
  const owned = comp.guide_notes?.live?.owned;
  if (language === 'en') {
    const curatedEn = comp.guide_notes?.custom_name_en;
    if (curatedEn && !owned?.['guide_notes.custom_name_en'] && !isGarbageCompTitle(curatedEn)) {
      return sanitizeCompDisplayTitle(curatedEn, language);
    }
    return sanitizeCompDisplayTitle(auto.en, language);
  }

  if (comp.custom_name && !owned?.custom_name && !isGarbageCompTitle(comp.custom_name)) {
    return sanitizeCompDisplayTitle(comp.custom_name, language);
  }
  return sanitizeCompDisplayTitle(auto.vi, language);
}

const AI_TRAIT_STYLES: Record<number, CompTraitInfo['style']> = {
  1: 'bronze',
  2: 'silver',
  3: 'gold',
  4: 'prismatic',
  5: 'prismatic',
};

export interface AiMetaTitleTraitInput {
  traitId: string;
  nameVi: string;
  nameEn: string;
  isUnique: boolean;
  numUnits: number;
  style: number;
}

export interface AiMetaTitleUnitInput {
  characterId: string;
  nameVi: string;
  cost: number;
  starLevel: number;
  role: 'carry' | 'tank' | 'support';
  bisItems: Array<{ itemId: string }>;
}

/**
 * Generates bilingual VI/EN comp titles for `AiMetaComp` rows using the exact same
 * `generateBilingualCompTitle` rules as `resolveCompDisplayTitle`, skipping unique traits.
 */
export function resolveAiMetaCompTitles(
  coreTraits: AiMetaTitleTraitInput[],
  coreUnits: AiMetaTitleUnitInput[],
  index: EntityResolverIndex
): { vi: string; en: string } {
  const nonUniqueTraits = coreTraits.filter(
    (t) =>
      !t.isUnique &&
      !/unique\s*trait/i.test(t.nameVi) &&
      !/unique\s*trait/i.test(t.nameEn) &&
      !/uniquegen|uniquetrait/i.test(t.traitId)
  );
  const traitsForTitle = nonUniqueTraits.length > 0 ? nonUniqueTraits : coreTraits;

  const compTraits: CompTraitInfo[] = traitsForTitle.map((t) => ({
    trait_id: t.traitId,
    name: t.nameVi,
    count: t.numUnits,
    style: AI_TRAIT_STYLES[t.style] ?? 'bronze',
  }));

  const compUnits = coreUnits.map((u) => ({
    champion_id: u.characterId,
    name: u.nameVi,
    is_carry: u.role === 'carry',
    bis_items: u.bisItems.map((b) => b.itemId),
    cost: u.cost,
    star_level: u.starLevel,
  }));

  const generated = generateBilingualCompTitle(compTraits, compUnits, index);
  return {
    vi: sanitizeCompDisplayTitle(generated.vi, 'vi'),
    en: sanitizeCompDisplayTitle(generated.en, 'en'),
  };
}

export function localizePlaystyle(
  playstyle: PlaystyleTag | string | undefined | null,
  language: SupportedLanguage
): string {
  const isEn = language === 'en';
  const ps = (playstyle || '').trim();
  const psLower = ps.toLowerCase();

  if (psLower.includes('hero augment') || psLower.includes('lõi anh hùng')) {
    return isEn ? 'Hero Augment' : 'Lõi Anh Hùng';
  }
  if (
    psLower === 'slow_roll_1g' ||
    psLower === '1-cost reroll' ||
    psLower === 'slow roll 5' ||
    psLower === 'slow roll lvl 5' ||
    psLower.includes('roll 5') ||
    psLower === 'reroll 1v' ||
    psLower === 'reroll 1g'
  ) {
    return isEn ? 'Reroll 1g' : 'Reroll 1V';
  }
  if (
    psLower === 'slow_roll_2g' ||
    psLower === '2-cost reroll' ||
    psLower === 'slow roll 6' ||
    psLower === 'slow roll lvl 6' ||
    psLower.includes('roll 6') ||
    psLower === 'reroll lvl 6' ||
    psLower === 'reroll 2v' ||
    psLower === 'reroll 2g'
  ) {
    return isEn ? 'Reroll 2g' : 'Reroll 2V';
  }
  if (
    psLower === 'slow_roll_3g' ||
    psLower === '3-cost reroll' ||
    psLower === 'slow roll 7' ||
    psLower === 'slow roll lvl 7' ||
    psLower.includes('roll 7') ||
    psLower === 'reroll 3v' ||
    psLower === 'reroll 3g'
  ) {
    return isEn ? 'Reroll 3g' : 'Reroll 3V';
  }
  if (psLower === 'fast_8' || psLower === 'fast 8' || psLower === 'standard 4 tiền') {
    return 'Fast 8';
  }
  if (
    psLower === 'fast_9' ||
    psLower.includes('fast 9') ||
    psLower.includes('exodia') ||
    psLower.includes('fast 10') ||
    psLower.includes('lên 9')
  ) {
    return 'Fast 9';
  }
  if (psLower === 'hyper roll') {
    return 'Hyper Roll';
  }
  if (psLower === 'flex') {
    return 'Flex';
  }

  return ps || 'Standard';
}
