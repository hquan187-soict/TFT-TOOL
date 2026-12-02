import type { CompUnit, MetaComp } from '@/types/tft';
import { type EntityResolverIndex, type ResolvedItem, resolveItem, resolveUnit } from './entity-resolver';
import { type BuilderHexUnit, encodeBoardState } from '@/lib/builder-codec';

export function buildBuilderBoardUnits(
  comp: Pick<MetaComp, 'core_units' | 'board_positioning'>,
  index: EntityResolverIndex,
  resolveByIconUrl?: (url: string) => ResolvedItem | null
): BuilderHexUnit[] {
  const coreByCanonical = new Map<string, CompUnit>();
  const coreByRawLower = new Map<string, CompUnit>();

  for (const unit of comp.core_units ?? []) {
    const resolved =
      resolveUnit(unit.champion_id, { index }) ??
      (unit.name ? resolveUnit(unit.name, { index }) : null);
    const canonicalId = resolved?.id ?? unit.champion_id;
    coreByCanonical.set(canonicalId, unit);
    coreByRawLower.set(unit.champion_id.toLowerCase(), unit);
  }

  const normalizeItemIds = (rawItems: string[] | undefined): string[] => {
    if (!rawItems || rawItems.length === 0) return [];
    return rawItems.slice(0, 3).map((raw) => {
      const resolved =
        resolveItem(raw, { index }) ?? resolveByIconUrl?.(raw) ?? null;
      return resolved?.id ?? raw;
    });
  };

  const occupiedHexes = new Set<string>();
  const placedUnitIds = new Set<string>();
  const result: BuilderHexUnit[] = [];

  for (const pos of comp.board_positioning ?? []) {
    const resolved = resolveUnit(pos.champion_id, { index });
    const canonicalId = resolved?.id ?? pos.champion_id;
    const matchedCore =
      coreByCanonical.get(canonicalId) ??
      coreByRawLower.get(pos.champion_id.toLowerCase());

    const row = Math.min(Math.max(Number(pos.row) || 0, 0), 3);
    const col = Math.min(Math.max(Number(pos.col) || 0, 0), 6);
    const hexKey = `${row}-${col}`;
    if (occupiedHexes.has(hexKey)) continue;

    occupiedHexes.add(hexKey);
    placedUnitIds.add(canonicalId);

    const rawItems =
      pos.items && pos.items.length > 0
        ? pos.items
        : matchedCore?.bis_items ?? [];

    result.push({
      champion_id: canonicalId,
      name: resolved?.nameVi ?? matchedCore?.name ?? canonicalId,
      row,
      col,
      cost: resolved?.cost ?? pos.cost ?? matchedCore?.cost ?? 1,
      star_level: matchedCore?.star_level ?? 2,
      items: normalizeItemIds(rawItems),
      bias: pos.bias,
      icon_url: resolved?.iconUrl || pos.icon_url || matchedCore?.icon_url || '',
      traits: resolved?.traitsVi ?? [],
    });
  }

  const findFreeHex = (preferFront: boolean): { row: number; col: number } | null => {
    const rowOrder = preferFront ? [0, 1, 2, 3] : [3, 2, 1, 0];
    const colOrder = [3, 2, 4, 1, 5, 0, 6];
    for (const r of rowOrder) {
      for (const c of colOrder) {
        if (!occupiedHexes.has(`${r}-${c}`)) {
          return { row: r, col: c };
        }
      }
    }
    return null;
  };

  for (const unit of comp.core_units ?? []) {
    const resolved =
      resolveUnit(unit.champion_id, { index }) ??
      (unit.name ? resolveUnit(unit.name, { index }) : null);
    const canonicalId = resolved?.id ?? unit.champion_id;
    if (placedUnitIds.has(canonicalId)) continue;

    const range = resolved?.entity?.stats.range;
    const free = findFreeHex(Boolean(unit.is_main_tank) || (!unit.is_carry && (range ? range <= 2 : unit.cost <= 2)));
    if (!free) break;

    occupiedHexes.add(`${free.row}-${free.col}`);
    placedUnitIds.add(canonicalId);

    result.push({
      champion_id: canonicalId,
      name: resolved?.nameVi ?? unit.name,
      row: free.row,
      col: free.col,
      cost: resolved?.cost ?? unit.cost ?? 1,
      star_level: unit.star_level ?? 2,
      items: normalizeItemIds(unit.bis_items),
      icon_url: resolved?.iconUrl || unit.icon_url || '',
      traits: resolved?.traitsVi ?? [],
    });
  }

  return result;
}

export function buildBuilderHref(
  comp: Pick<MetaComp, 'core_units' | 'board_positioning'>,
  displayTitle: string,
  index: EntityResolverIndex,
  resolveByIconUrl?: (url: string) => ResolvedItem | null
): string {
  const code = buildCompBoardCode(comp, displayTitle, index, resolveByIconUrl);
  return code ? `/builder?code=${code}` : '/builder';
}

export function buildCompBoardCode(
  comp: Pick<MetaComp, 'core_units' | 'board_positioning'>,
  displayTitle: string,
  index: EntityResolverIndex,
  resolveByIconUrl?: (url: string) => ResolvedItem | null
): string {
  const units = buildBuilderBoardUnits(comp, index, resolveByIconUrl);
  return units.length > 0 ? encodeBoardState(displayTitle, units) : '';
}
