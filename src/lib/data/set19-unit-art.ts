import unitArt from './set19-unit-art.json';

const stems = new Map(Object.entries(unitArt));

/** Local DataTFT art keyed by the Set 19 champion ID, including distinct variants. */
export function getSet19UnitArt(
  championId?: string | null,
  kind: 'icon' | 'background' = 'icon'
): string | undefined {
  const stem = championId ? stems.get(championId.toLowerCase()) : undefined;
  return stem ? `/units/${kind}/${stem}_${kind}.png` : undefined;
}
