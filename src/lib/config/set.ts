/**
 * Canonical Active Set configuration shared across server & client modules.
 */
import type { PatchReleaseFile } from '@/types/tft';
import releasesJson from '@/lib/data/patches/tft19-releases.json';

export const ACTIVE_SET_ID = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19';

export const ACTIVE_SET_DIGITS = ACTIVE_SET_ID.replace(/\D/g, '') || '19';

export const IS_SET_19 = ACTIVE_SET_ID.toUpperCase().includes('19');

export function getConfiguredPatch(
  setId = ACTIVE_SET_ID,
  configuredPatch = process.env.CURRENT_PATCH
): string {
  const setNumber = setId.replace(/\D/g, '') || ACTIVE_SET_DIGITS;
  const patch = configuredPatch?.trim();
  const match = patch ? /^(\d+\.\d+)[a-zA-Z]?$/.exec(patch) : null;
  if (match && match[1].split('.')[0] === setNumber) {
    return match[1];
  }
  return `${setNumber}.1`;
}

/** Official patch releases (newest last) for a set, or [] when none are tracked. */
export function getPatchReleases(setId = ACTIVE_SET_ID): PatchReleaseFile['releases'] {
  const releaseFile = releasesJson as PatchReleaseFile;
  return setId.toUpperCase() === releaseFile.setId.toUpperCase() ? releaseFile.releases : [];
}

export function getDisplayPatch(
  setId = ACTIVE_SET_ID,
  configuredPatch = process.env.CURRENT_PATCH
): string {
  const dataPatch = getConfiguredPatch(setId, configuredPatch);
  const releaseFile = releasesJson as PatchReleaseFile;
  if (setId.toUpperCase() === releaseFile.setId.toUpperCase()) {
    const currentRelease = releaseFile.releases.find(
      (r) => r.label === releaseFile.currentLabel
    );
    if (currentRelease && currentRelease.basePatch === dataPatch) {
      return releaseFile.currentLabel;
    }
  }
  return dataPatch;
}
