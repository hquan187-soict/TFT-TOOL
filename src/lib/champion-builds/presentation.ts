
import type { ItemCategory } from '@/types/tft';

export interface CatalogItem {
  id: string;
  nameVi: string;
  nameEn: string;
  iconUrl: string;
  category: ItemCategory;
  slug: string;
}

export interface CatalogUnit {
  id: string;
  nameVi: string;
  nameEn: string;
  iconUrl: string;
  cost: number;
  slug: string;
}

export function buildsHref(slug: string, item = false) {
  return (item ? '/builds/items/' : '/builds/') + encodeURIComponent(slug);
}
