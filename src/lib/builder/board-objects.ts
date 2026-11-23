import type { BoardObjectType, BuilderSpecialState, StaticEntity } from '@/types/tft';

type ObjectPosition = NonNullable<BuilderSpecialState['boardObjects']>[number];
type BoardChampion = { champion_id: string; name: string; row: number; col: number; items: string[] };
type TraitCount = { traitId?: string; traitName: string; count: number };

const AUTO_TYPES: readonly BoardObjectType[] = ['beach_instrument', 'rakan_clone', 'rock_statue', 'zzrot_voidling'];
const GU_FENG_SCROLLS = ['beast-scroll', 'heavenly-scroll'];
const at = (row: number, col: number) => `${row}-${col}`;

export function findFreeBoardHex(
  units: Pick<BoardChampion, 'row' | 'col'>[],
  objects: ObjectPosition[],
  preferred?: { row: number; col: number } | null
): { row: number; col: number } | null {
  const occupied = new Set([...units, ...objects].map(({ row, col }) => at(row, col)));
  const start = preferred ? (preferred.row * 7 + preferred.col) % 28 : 0;
  for (let offset = 0; offset < 28; offset++) {
    const index = (start + offset) % 28;
    const row = Math.floor(index / 7);
    const col = index % 7;
    if (!occupied.has(at(row, col))) return { row, col };
  }
  return null;
}

export function isRakanUnit(unit: Pick<BoardChampion, 'champion_id' | 'name'>): boolean {
  return /(?:^|_)Rakan$/i.test(unit.champion_id) || unit.name.trim().toLowerCase() === 'rakan';
}

export function isZzrotItem(itemId: string, items: StaticEntity[] = []): boolean {
  const entity = items.find((item) => item.id.toLowerCase() === itemId.toLowerCase());
  return /zz.?rot/i.test([itemId, entity?.name, entity?.name_en].filter(Boolean).join(' '));
}

export function requiredBoardObjects(units: BoardChampion[], traits: TraitCount[], items: StaticEntity[] = []): BoardObjectType[] {
  const count = (id: string) => traits.find((trait) => trait.traitId?.toLowerCase() === id.toLowerCase() || trait.traitName.replace(/\s/g, '').toLowerCase() === id.replace(/^TFT\d+_/, '').toLowerCase())?.count ?? 0;
  const beach = count('TFT19_BeachPop');
  const rock = count('TFT19_Rock');
  return [
    ...Array<BoardObjectType>(beach >= 5 ? 2 : beach >= 3 ? 1 : 0).fill('beach_instrument'),
    ...Array<BoardObjectType>(units.some(isRakanUnit) ? 2 : 0).fill('rakan_clone'),
    ...Array<BoardObjectType>(rock >= 3 ? 1 : 0).fill('rock_statue'),
    ...units.flatMap((unit) => unit.items.filter((item) => isZzrotItem(item, items)).map((): BoardObjectType => 'zzrot_voidling')),
  ];
}

export function reconcileBoardObjects(
  previous: ObjectPosition[], units: BoardChampion[], required: BoardObjectType[]
): ObjectPosition[] {
  const occupied = new Set(units.map((unit) => at(unit.row, unit.col)));
  const needed = new Map<BoardObjectType, number>();
  for (const type of required) needed.set(type, (needed.get(type) ?? 0) + 1);
  const kept: ObjectPosition[] = [];
  for (const object of previous) {
    const key = at(object.row, object.col);
    if (occupied.has(key) || object.row < 0 || object.row > 3 || object.col < 0 || object.col > 6) continue;
    if (AUTO_TYPES.includes(object.type)) {
      const remaining = needed.get(object.type) ?? 0;
      if (!remaining) continue;
      needed.set(object.type, remaining - 1);
    }
    kept.push(object);
    occupied.add(key);
  }
  for (const [type, count] of needed) {
    for (let index = 0; index < count; index++) {
      let placed = false;
      for (let row = 0; row < 4 && !placed; row++) {
        for (let col = 0; col < 7; col++) {
          const key = at(row, col);
          if (occupied.has(key)) continue;
          kept.push({ type, row, col });
          occupied.add(key);
          placed = true;
          break;
        }
      }
    }
  }
  return kept;
}

export function countsTowardTeamSlots(type: BoardObjectType): boolean {
  return type === 'beach_instrument' || type.startsWith('dummy_');
}

export function canEquipBoardItem(itemId: string, unit: { champion_id: string; name: string; traits?: string[]; items?: string[] }): boolean {
  if (itemId === 'bard-horn') return /(?:^|_)Bard$/i.test(unit.champion_id) || unit.name.trim().toLowerCase() === 'bard';
  if (GU_FENG_SCROLLS.includes(itemId)) {
    return !(unit.items ?? []).some((item) => GU_FENG_SCROLLS.includes(item)) &&
      (unit.traits ?? []).some((trait) => /^(?:TFT\d+_GuFeng|Gu Feng|Cổ Phong)$/i.test(trait));
  }
  return true;
}

export function keepOneGuFengScroll(items: string[]): string[] {
  let seenScroll = false;
  return items.filter((item) => {
    if (!GU_FENG_SCROLLS.includes(item)) return true;
    if (seenScroll) return false;
    seenScroll = true;
    return true;
  });
}
