/**
 * Canonical Active Set configuration shared across server & client modules.
 */
export const ACTIVE_SET_ID = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19';

export const ACTIVE_SET_DIGITS = ACTIVE_SET_ID.replace(/\D/g, '') || '19';

export const IS_SET_19 = ACTIVE_SET_ID.toUpperCase().includes('19');

export function getConfiguredPatch(setId = ACTIVE_SET_ID, configuredPatch = process.env.CURRENT_PATCH): string {
  const setNumber = setId.replace(/\D/g, '') || ACTIVE_SET_DIGITS;
  const patch = configuredPatch?.trim();
  return patch && /^\d+\.\d+$/.test(patch) && patch.split('.')[0] === setNumber
    ? patch
    : `${setNumber}.1`;
}
