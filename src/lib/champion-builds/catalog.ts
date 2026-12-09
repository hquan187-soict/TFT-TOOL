
import 'server-only';
import { cache } from 'react';
import { ACTIVE_SET_ID } from '@/lib/config/set';
import { getDatabaseReferencePayload } from '@/lib/data/catalog/database-payload';
import { createEntityResolverIndex, normalizeEntitySlug, resolveItem, resolveUnit } from '@/lib/adapters/entity-resolver';
import type { CatalogItem, CatalogUnit } from './presentation';

export const getBuildCatalog = cache(async () => {
  const payload = await getDatabaseReferencePayload();
  const { champions, traits, catalogItems } = payload;
  const index = createEntityResolverIndex([...champions, ...traits, ...catalogItems], ACTIVE_SET_ID);
  const units: Record<string, CatalogUnit> = {};
  const items: Record<string, CatalogItem> = {};
  for (const entry of champions) {
    const unit = resolveUnit(entry.id, { index });
    if (unit) units[entry.id] = {
      id: unit.id, nameVi: unit.nameVi, nameEn: unit.nameEn, cost: unit.cost,
      iconUrl: unit.iconUrl, slug: normalizeEntitySlug(unit.id, 'unit'),
    };
  }
  for (const entry of catalogItems) {
    const item = resolveItem(entry.id, { index });
    if (item) items[entry.id] = {
      id: item.id, nameVi: item.nameVi, nameEn: item.nameEn, iconUrl: item.iconUrl,
      category: item.category, slug: normalizeEntitySlug(item.id, 'item'),
    };
  }
  return { index, units, items, comps: payload.metaComps, hasLiveComps: payload.isLiveDb };
});

export function itemSubset(items: Record<string, CatalogItem>, ids: Iterable<string>) {
  return Object.fromEntries([...new Set(ids)].flatMap(id => items[id] ? [[id, items[id]]] : []));
}
