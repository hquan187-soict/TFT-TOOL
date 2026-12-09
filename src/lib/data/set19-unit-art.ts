import { officialArt } from '@/lib/assets/official-art';
import unitArt from './set19-unit-art.json';

const stems = new Map(Object.entries(unitArt));

/**
 * Set 19 champion portrait/splash resolver.
 * Prefers official Riot Data Dragon CDN art, falling back to local DataTFT PNGs.
 */
export function getSet19UnitArt(
  championId?: string | null,
  kind: 'icon' | 'background' = 'icon'
): string | undefined {
  const official = officialArt(
    kind === 'background' ? 'champion-splash' : 'champion',
    championId
  );
  if (official) return official;

  // no Data Dragon asset for this
  const stem = championId ? stems.get(championId.toLowerCase()) : undefined;
  return stem ? `/units/${kind}/${stem}_${kind}.png` : undefined;
}
