/**
 * Canonical Active Set configuration shared across server & client modules.
 */
export const ACTIVE_SET_ID = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19';

export const ACTIVE_SET_DIGITS = ACTIVE_SET_ID.replace(/\D/g, '') || '19';

export const IS_SET_19 = ACTIVE_SET_ID.toUpperCase().includes('19');
