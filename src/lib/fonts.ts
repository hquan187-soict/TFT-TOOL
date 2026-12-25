// Optional UI fonts from the settings menu. M PLUS Rounded 1c is self-hosted; these
// load from Google Fonts only after the user picks one, so the default page fetches none.
export const OPTIONAL_FONT_SPECS: Record<string, string> = {
  'be-vietnam-pro': 'Be+Vietnam+Pro:wght@400;500;600;700',
  'plus-jakarta-sans': 'Plus+Jakarta+Sans:wght@400;500;600;700',
  'jetbrains-mono': 'JetBrains+Mono:wght@400;500;600;700',
};

export const OPTIONAL_FONT_LINK_ID = 'optional-ui-font';

export function optionalFontHref(fontFamily: string): string | null {
  const spec = OPTIONAL_FONT_SPECS[fontFamily];
  return spec ? `https://fonts.googleapis.com/css2?family=${spec}&display=swap` : null;
}

/** Adds, swaps, or removes the optional font stylesheet for the chosen font family. */
export function syncOptionalFontLink(fontFamily: string): void {
  if (typeof document === 'undefined') return;
  const href = optionalFontHref(fontFamily);
  const existing = document.getElementById(OPTIONAL_FONT_LINK_ID) as HTMLLinkElement | null;
  if (!href) {
    existing?.remove();
    return;
  }
  if (existing) {
    if (existing.getAttribute('href') !== href) existing.setAttribute('href', href);
    return;
  }
  const link = document.createElement('link');
  link.id = OPTIONAL_FONT_LINK_ID;
  link.rel = 'stylesheet';
  link.href = href;
  document.head.appendChild(link);
}
