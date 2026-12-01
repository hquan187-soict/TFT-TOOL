function normalizeSearch(value: string): string {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
}

export function matchesCatalogSearch(query: string, ...fields: Array<string | undefined>): boolean {
  const terms = normalizeSearch(query).split(',').map((term) => term.trim()).filter(Boolean);
  if (terms.length === 0) return true;
  const text = normalizeSearch(fields.filter(Boolean).join(' '));
  return terms.some((term) => text.includes(term));
}
