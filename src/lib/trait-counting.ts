export type TraitCountingMode = 'units' | 'stars';

export function traitContribution(mode: TraitCountingMode | undefined, stars: number): number {
  return mode === 'stars' ? stars : 1;
}

/** Breakpoints are in ascending order. */
export function activeTraitTier(breakpoints: readonly number[], count: number): number {
  for (let index = breakpoints.length - 1; index >= 0; index--) {
    if (count >= breakpoints[index]) return index;
  }
  return -1;
}
