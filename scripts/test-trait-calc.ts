import { createEntityResolverIndex, resolveUnit, resolveTrait } from '../src/lib/adapters/entity-resolver';
import { TFT18_TRAIT_BREAKPOINTS } from '../src/lib/traits';
import { TFT18_BASELINE_COMPS } from '../src/lib/data/baseline-comps';
import { CompTraitInfo } from '../src/types/tft';

export function computeActiveTraitsFromUnits(
  units: Array<{ champion_id: string; name?: string; traits?: string[] }>,
  index: any,
  lang: 'vi' | 'en' = 'vi'
): CompTraitInfo[] {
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
        u.traits ??
        [];

      uniqueUnits.set(key, {
        champion_id: resolved?.id || u.champion_id,
        name: resolved?.name || u.name || '',
        traits: unitTraits,
      });
    }
  }

  const traitCounts = new Map<string, { count: number; resolved: any }>();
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

  const result: CompTraitInfo[] = [];
  for (const [traitId, { count, resolved }] of traitCounts.entries()) {
    const nameVi = resolved?.nameVi || resolved?.name || traitId;
    const tiers =
      (resolved?.entity?.stats?.breakpoints as number[] | undefined) ||
      TFT18_TRAIT_BREAKPOINTS[nameVi] ||
      TFT18_TRAIT_BREAKPOINTS[resolved?.name] ||
      [2, 4, 6];

    let activeTierIndex = -1;
    for (let i = tiers.length - 1; i >= 0; i--) {
      if (count >= tiers[i]) {
        activeTierIndex = i;
        break;
      }
    }
    if (activeTierIndex < 0) continue;

    let style: CompTraitInfo['style'] = 'bronze';
    if (tiers.length === 1) {
      style = 'gold';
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

    result.push({
      trait_id: resolved?.id || traitId,
      name: resolved?.name || nameVi,
      count,
      style,
      icon_url: resolved?.iconUrl || '',
    });
  }

  const stylePriority: Record<string, number> = {
    prismatic: 4,
    gold: 3,
    silver: 2,
    bronze: 1,
  };

  return result.sort((a, b) => {
    const pA = stylePriority[a.style || 'bronze'] || 0;
    const pB = stylePriority[b.style || 'bronze'] || 0;
    if (pA !== pB) return pB - pA;
    return b.count - a.count;
  });
}

const index = createEntityResolverIndex();
for (const comp of TFT18_BASELINE_COMPS) {
  const activeTraits = computeActiveTraitsFromUnits(comp.core_units, index, 'vi');
  console.log('Comp:', comp.custom_name, '-> Active Traits:', activeTraits.map(t => `${t.count} ${t.name} (${t.style})`));
}

for (const comp of TFT18_BASELINE_COMPS.slice(0, 2)) {
  const activeTraits = computeActiveTraitsFromUnits(comp.core_units, index, 'en');
  console.log('EN:', comp.custom_name, '->', activeTraits.map(t => `${t.count} ${t.name} (${t.style})`));
}
