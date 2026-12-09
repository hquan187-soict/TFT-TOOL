import type { BoardObjectType, BoardUnit, BuilderSpecialState, StaticEntity } from '@/types/tft';
import { isProducerUnit } from '@/lib/adapters/set-mechanic';
import { SET19_TRAITS } from '@/lib/adapters/set19-ground-truth';
import { normalizeTraitKey } from '@/lib/adapters/trait-resolver';
import { findSetEquipment, SET19_EQUIPMENT } from '@/lib/data/catalog/equipment';
import { PATCHED_SET19_CATALOG_TRAITS as referenceTraits } from '@/lib/data/catalog/patched-catalog';

type ObjectPosition = NonNullable<BuilderSpecialState['boardObjects']>[number];
type BoardChampion = { champion_id: string; name: string; row: number; col: number; items: string[] };
type TraitCount = { traitId?: string; traitName: string; count: number };

const AUTO_TYPES: readonly BoardObjectType[] = ['beach_instrument', 'rakan_clone', 'rock_statue', 'zzrot_voidling'];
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

type EquipmentUnit = Pick<BoardUnit, 'champion_id' | 'name' | 'row' | 'col' | 'traits' | 'items' | 'bias'>;
type TraitConfig = BuilderSpecialState['traitConfig'];

const traitKeys = new Map(SET19_TRAITS.flatMap((trait) =>
  [trait.id, trait.name, trait.nameEn].map((alias) => [normalizeTraitKey(alias), trait.id] as const)
));
for (const trait of referenceTraits) traitKeys.set(normalizeTraitKey(trait.nameVi), trait.id);

function conflictsWithEmblem(item: StaticEntity, unit: EquipmentUnit, setId: string, config?: TraitConfig, existing: string[] = unit.items) {
  if (item.mechanics.category !== 'emblem') return false;
  const granted = item.mechanics.associated_traits ?? [];
  if (!granted.length) return false;
  const traits = [...(unit.traits ?? [])];
  if (config?.sonaBand && isProducerUnit(unit.champion_id)) traits.push(config.sonaBand);
  const owned = new Set(traits.map((value) => traitKeys.get(normalizeTraitKey(value))));
  for (const id of existing) {
    for (const trait of findSetEquipment(setId, id)?.mechanics.associated_traits ?? []) owned.add(trait);
  }
  return granted.some((trait) => owned.has(trait));
}

export function biasNumber(id: string): 1 | 2 | undefined {
  if (id === SET19_EQUIPMENT.bias1) return 1;
  if (id === SET19_EQUIPMENT.bias2) return 2;
}

function isScroll(id: string) {
  return id === SET19_EQUIPMENT.beast || id === SET19_EQUIPMENT.prayer;
}

function isMember(unit: EquipmentUnit, trait: 'heartsteel' | 'gu-feng', config?: TraitConfig) {
  const matcher = trait === 'heartsteel' ? /^(?:TFT19_)?Heartsteel$/i : /^(?:TFT19_GuFeng|Gu Feng|Cổ Phong)$/i;
  return (unit.traits ?? []).some((name) => matcher.test(name)) ||
    Boolean(config?.sonaBand && matcher.test(config.sonaBand) && isProducerUnit(unit.champion_id)) ||
    (trait === 'heartsteel' && unit.items.some((item) =>
      findSetEquipment('TFT19', item)?.id === SET19_EQUIPMENT.heartsteel));
}

function countMembers(units: readonly EquipmentUnit[], trait: 'heartsteel' | 'gu-feng', config?: TraitConfig) {
  return new Set(units.filter((unit) => isMember(unit, trait, config))
    .map((unit) => unit.champion_id.toLowerCase())).size;
}

export function isBoardItemAvailable(id: string, units: readonly EquipmentUnit[], config?: TraitConfig) {
  const bias = biasNumber(id);
  return !bias || countMembers(units, 'heartsteel', config) >= (bias === 1 ? 3 : 5);
}

export function canEquipBoardItem(itemId: string, unit: EquipmentUnit, units: readonly EquipmentUnit[], setId: string, config?: TraitConfig): boolean {
  if (setId.toUpperCase() !== 'TFT19') return unit.items.length < 3;
  const item = findSetEquipment(setId, itemId);
  if (!item) return false;
  const bias = biasNumber(item.id);
  if (bias) {
    return !unit.bias && isMember(unit, 'heartsteel', config) &&
      isBoardItemAvailable(item.id, units, config) &&
      !units.some((candidate) => candidate.bias === bias);
  }
  if (unit.items.length >= 3) return false;
  if (conflictsWithEmblem(item, unit, setId, config)) return false;
  if (item.id === SET19_EQUIPMENT.horn) {
    return /(?:^|_)Bard$/i.test(unit.champion_id) &&
      !unit.items.some((candidate) => findSetEquipment(setId, candidate)?.id === item.id);
  }
  return !isScroll(item.id) || (isMember(unit, 'gu-feng', config) &&
    countMembers(units, 'gu-feng', config) >= 4 &&
    !units.some((candidate) => candidate.items.some((raw) =>
      isScroll(findSetEquipment(setId, raw)?.id ?? ''))));
}

export function equipBoardItem<T extends EquipmentUnit>(units: T[], target: Pick<T, 'row' | 'col'>, item: string, setId: string, config?: TraitConfig): T[] {
  const unit = units.find((candidate) => candidate.row === target.row && candidate.col === target.col);
  if (!unit || !canEquipBoardItem(item, unit, units, setId, config)) return units;
  const id = findSetEquipment(setId, item)?.id ?? item;
  const bias = biasNumber(id);
  return units.map((candidate) => candidate === unit
    ? bias ? { ...unit, bias } : { ...unit, items: [...unit.items, id] }
    : candidate);
}

export function normalizeBoardEquipment<T extends EquipmentUnit>(units: T[], setId: string, config?: TraitConfig): T[] {
  if (setId.toUpperCase() !== 'TFT19') return units;
  const heartsteel = countMembers(units, 'heartsteel', config);
  const guFeng = countMembers(units, 'gu-feng', config);
  const takenBias = new Set<number>();
  let hasScroll = false;
  let changed = false;
  const next = units.map((unit) => {
    const ids = unit.items.flatMap((raw) => {
      const item = findSetEquipment(setId, raw);
      return item ? [item.id] : [];
    });
    const legacyIndex = config?.heartsteelBias?.indexOf(unit.champion_id);
    let bias = unit.bias ?? ids.map(biasNumber).find(Boolean) ??
      (legacyIndex === 0 ? 1 : legacyIndex === 1 ? 2 : undefined);
    if (bias && (takenBias.has(bias) || !isMember(unit, 'heartsteel', config) || heartsteel < (bias === 1 ? 3 : 5))) {
      bias = undefined;
    }
    if (bias) takenBias.add(bias);
    const items: string[] = [];
    for (const id of ids) {
      if (items.length === 3) break;
      const item = findSetEquipment(setId, id);
      if (!item || biasNumber(id) || conflictsWithEmblem(item, unit, setId, config, items)) continue;
      if (id === SET19_EQUIPMENT.horn && (!/(?:^|_)Bard$/i.test(unit.champion_id) || items.includes(id))) continue;
      if (isScroll(id)) {
        if (hasScroll || guFeng < 4 || !isMember(unit, 'gu-feng', config)) continue;
        hasScroll = true;
      }
      items.push(id);
    }
    if (bias === unit.bias && items.length === unit.items.length &&
      items.every((id, index) => id === unit.items[index])) return unit;
    changed = true;
    return { ...unit, items, bias };
  });
  return changed ? next : units;
}
