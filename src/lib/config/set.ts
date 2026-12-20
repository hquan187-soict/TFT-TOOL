/**
 * Canonical Active Set configuration shared across server & client modules.
 */
import type { PatchReleaseFile } from '@/types/tft';
import releasesJson from '@/lib/data/patches/tft19-releases.json';

export const ACTIVE_SET_ID = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19';

export const ACTIVE_SET_DIGITS = ACTIVE_SET_ID.replace(/\D/g, '') || '19';

export const IS_SET_19 = ACTIVE_SET_ID.toUpperCase().includes('19');

/** Fallback only when no published data exists. CURRENT_PATCH is an emergency pin. */
export function getConfiguredPatch(
  setId = ACTIVE_SET_ID,
  configuredPatch = process.env.CURRENT_PATCH
): string {
  const setNumber = setId.replace(/\D/g, '') || ACTIVE_SET_DIGITS;
  const patch = configuredPatch?.trim().toUpperCase();
  const match = patch ? /^(\d+\.\d+[B-Z]?)$/.exec(patch) : null;
  if (match && match[1].split('.')[0] === setNumber) {
    return match[1];
  }
  return getDisplayPatch(setId);
}

/** Official patch releases (newest last) for a set, or [] when none are tracked. */
export function getPatchReleases(setId = ACTIVE_SET_ID): PatchReleaseFile['releases'] {
  const releaseFile = releasesJson as PatchReleaseFile;
  return setId.toUpperCase() === releaseFile.setId.toUpperCase() ? releaseFile.releases : [];
}

export function getReleasePatch(setId = ACTIVE_SET_ID): string {
  const current = getPatchReleases(setId).find(r => r.label === releasesJson.currentLabel);
  return current?.basePatch ?? `${setId.replace(/\D/g, '') || ACTIVE_SET_DIGITS}.1`;
}

export function getDisplayPatch(setId = ACTIVE_SET_ID): string {
  return setId.toUpperCase() === releasesJson.setId.toUpperCase()
    ? releasesJson.currentLabel : getReleasePatch(setId);
}

/** Publication days are ambiguous across regions. Use only complete UTC days, like the ranked crawler. */
export function getReleaseForDay(setId: string, day: string) {
  const releases = getPatchReleases(setId);
  for (let i = releases.length - 1; i >= 0; i--) {
    const release = releases[i];
    if (day === release.publishedDate) return undefined;
    if (day > release.publishedDate) return release;
  }
  return undefined;
}
