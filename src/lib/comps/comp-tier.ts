import type { MetaComp } from '@/types/tft';

export type DerivedTier = 'S' | 'A' | 'B' | 'C' | 'D' | 'SPECIAL';

export function deriveCompTier(comp: MetaComp): DerivedTier {
  const raw = (comp.tier_override || '').trim().toUpperCase();
  const isAiOwnedTier = Boolean(comp.guide_notes?.live?.owned?.tier_override);
  const mapOverride = (val: string): DerivedTier | null => {
    if (
      val === 'SPECIAL' ||
      val === 'SPICY' ||
      val === 'DỊ' ||
      val === 'DI' ||
      val === 'PEAK'
    ) {
      return 'SPECIAL';
    }
    if (val === 'S' || val === 'A' || val === 'B' || val === 'C' || val === 'D') {
      return val as DerivedTier;
    }
    return null;
  };

  // Explicit admin tier_override always wins over daily_tier.
  if (!isAiOwnedTier) {
    const adminTier = mapOverride(raw);
    if (adminTier) return adminTier;
  }

  const dailyTier = comp.guide_notes?.live?.daily_tier;
  if (dailyTier === 'Peak') return 'SPECIAL';
  if (dailyTier === 'S' || dailyTier === 'A') return dailyTier;

  const aiTier = mapOverride(raw);
  if (aiTier) return aiTier;

  const sig = (comp.comp_signature || '').toLowerCase();
  const name = (comp.custom_name || '').toLowerCase();
  if (
    comp.guide_notes?.is_spicy ||
    sig.includes('spicy') ||
    name.includes('bài dị')
  ) {
    return 'SPECIAL';
  }

  const avg = Number(comp.avg_placement);
  if (!Number.isFinite(avg)) return 'B';
  if (avg <= 3.85) return 'S';
  if (avg <= 4.10) return 'A';
  if (avg <= 4.35) return 'B';
  if (avg <= 4.65) return 'C';
  return 'D';
}
