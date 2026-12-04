/**
 * `meta_comps.guide_notes.live.owned` lists the fields the Meta AI wrote, keyed as
 * `custom_name` (column) or `guide_notes.custom_name_en` (note key). When an admin saves a
 * different value, that key is dropped so the web shows the admin's value right away.
 */

// Key order must not count as an edit (Postgres jsonb reorders object keys).
function stableJson(value: unknown): string {
  return JSON.stringify(value ?? null, (_key, val: unknown) =>
    val && typeof val === 'object' && !Array.isArray(val)
      ? Object.fromEntries(Object.entries(val).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : val
  );
}

export function keepUneditedOwnedKeys(
  owned: Record<string, string>,
  before: Record<string, unknown>,
  after: Record<string, unknown>
): Record<string, string> {
  const read = (row: Record<string, unknown>, key: string): unknown => {
    if (!key.startsWith('guide_notes.')) return row[key];
    const notes = row.guide_notes as Record<string, unknown> | null | undefined;
    return notes?.[key.slice('guide_notes.'.length)];
  };
  return Object.fromEntries(
    Object.entries(owned).filter(([key]) => stableJson(read(before, key)) === stableJson(read(after, key)))
  );
}
