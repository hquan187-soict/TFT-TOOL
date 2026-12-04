import type { CompGuideNotes, MetaComp } from '@/types/tft';

/** Guide fields copied from a reference comp when the AI row has none of its own. */
const GUIDE_KEYS = [
  'early_game',
  'early_game_units',
  'roll_timing',
  'recommended_augments',
  'item_priority',
  'unlock_chains',
  'reference',
] as const satisfies readonly (keyof CompGuideNotes)[];

const MIN_SHARED_UNITS = 4;
const MIN_SHARED_RATIO = 0.5;

function isEmpty(value: unknown): boolean {
  return value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);
}

function unitIds(comp: MetaComp): Set<string> {
  return new Set(comp.core_units.map((u) => u.champion_id.toLowerCase()));
}

/** Best reference guide for an AI comp: shares its carries and most of its board. */
function findReference(comp: MetaComp, references: readonly MetaComp[]): MetaComp | null {
  const ids = unitIds(comp);
  const carries = comp.core_units.filter((u) => u.is_carry).map((u) => u.champion_id.toLowerCase());
  let best: MetaComp | null = null;
  let bestScore = 0;
  for (const ref of references) {
    const refIds = unitIds(ref);
    if (!carries.every((id) => refIds.has(id))) continue;
    let shared = 0;
    for (const id of ids) if (refIds.has(id)) shared += 1;
    const ratio = shared / Math.max(1, Math.min(ids.size, refIds.size));
    if (shared < MIN_SHARED_UNITS || ratio < MIN_SHARED_RATIO) continue;
    // Prefer main guides over variants when the overlap ties
    const score = ratio + (ref.guide_notes?.reference?.is_variant ? 0 : 0.001);
    if (score > bestScore) {
      best = ref;
      bestScore = score;
    }
  }
  return best;
}

/**
 * Adds the matching hand-curated guide (roll timing, early board, augments, tips) to each
 * ranked AI comp. Values an admin wrote on the AI row always win; AI-generated tips
 * (still listed in `live.owned`) are replaced by the guide's tips.
 */
export function attachReferenceGuides(comps: MetaComp[], references: readonly MetaComp[]): MetaComp[] {
  if (references.length === 0) return comps;
  return comps.map((comp) => {
    const ref = findReference(comp, references);
    const refNotes = ref?.guide_notes;
    if (!refNotes) return comp;
    const notes: CompGuideNotes = { ...comp.guide_notes };
    const target = notes as unknown as Record<string, unknown>;
    const source = refNotes as unknown as Record<string, unknown>;
    for (const key of GUIDE_KEYS) {
      if (isEmpty(target[key]) && !isEmpty(source[key])) target[key] = source[key];
    }
    const aiWroteTips = Boolean(notes.live?.owned?.['guide_notes.vietnamese_tips']);
    if ((aiWroteTips || isEmpty(notes.vietnamese_tips)) && !isEmpty(refNotes.vietnamese_tips)) {
      notes.vietnamese_tips = refNotes.vietnamese_tips;
    }
    return { ...comp, guide_notes: notes };
  });
}
