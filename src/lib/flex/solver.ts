import { activeTraitTier, traitContribution } from '@/lib/trait-counting';
import type { FlexCatalog, FlexChampion } from './catalog';

export type FlexGoal = 'smeech' | 'jazz' | 'traits';
export type FlexOptions = {
  level: 8 | 9 | 10;
  goal?: FlexGoal;
  goals?: { smeech: boolean; jazz: boolean };
  collab: string[];
  emblems: { count: number; ids?: string[] };
  unlocked: string[];
  stars: Record<string, number>;
  include: string[];
  exclude: string[];
  holder?: string;
};

type Level = FlexOptions['level'];
type SearchPhase = 'opening' | 'final';
type EmblemPlacement = { id: string; holder: string };
type TraitHit = { id: string; count: number; tier: number; counted: boolean };
export type FlexBoard = {
  ids: string[];
  level: Level;
  stars: Record<string, number>;
  slots: number;
  traits: TraitHit[];
  traitCount: number;
  jazz: number;
  emblems: EmblemPlacement[];
  tanks: string[];
  carries: string[];
  holders: string[];
  producerTraitId?: string;
  collabIds: string[];
  usesCollab: boolean;
};
export type FlexTransfer = { from: string; to: string; items: string[]; keepsHolder: boolean };
export type FlexStage = {
  kind: 'tempo' | 'opening' | 'final';
  board: FlexBoard;
  holder: string;
  transfer?: FlexTransfer;
};
export type FlexPlan = {
  final: FlexBoard;
  stages: FlexStage[];
  conditional: boolean;
  prerequisites: string[];
  usesEmblems: boolean;
  usesCollab: boolean;
};

type Trait = FlexCatalog['traits'][number];
type Prepared = FlexChampion & { stars: number; indexes: number[]; carry: boolean };
const isTank = (unit: FlexChampion) => unit.role.endsWith('Tank');
const isDamageDealer = (unit: FlexChampion) => !isTank(unit) && unit.damageType !== 'utility'
  && /Carry|Caster|Marksman|Fighter|Assassin|Specialist|Reaper/.test(unit.role);
const wantsSmeech = (options: FlexOptions) => options.goals?.smeech ?? options.goal === 'smeech';
const wantsJazz = (options: FlexOptions) => options.goals?.jazz ?? options.goal === 'jazz';
const smeechThreshold = 9;

function prepare(catalog: FlexCatalog, options: FlexOptions) {
  const traitIndex = new Map(catalog.traits.map((trait, index) => [trait.id, index]));
  const jazz = traitIndex.get(catalog.jazzId) ?? -1;
  const collab = traitIndex.get(catalog.collabId) ?? -1;
  const pool = new Set(options.collab);
  const champions = new Map(catalog.champions.map((unit) => {
    const ids = new Set(unit.traits);
    if (unit.collabEligible && pool.has(unit.id)) ids.add(catalog.collabId);
    const stars = Math.max(1, Math.min(4, Math.trunc(options.stars[unit.id] || (unit.id === catalog.smeechId ? 1 : 2))));
    return [unit.id, {
      ...unit,
      stars,
      carry: stars >= 2 && (unit.cost === 4 || unit.cost === 5) && unit.id !== catalog.smeechId && isDamageDealer(unit),
      indexes: [...ids].flatMap((id) => {
        const index = traitIndex.get(id);
        return index === undefined ? [] : [index];
      }),
    }] as const;
  }));
  const countable = catalog.traits.map((trait) => !trait.isUnique && trait.id !== catalog.collabId);
  // shortcut: Collab is displayed at its real breakpoint, but does not certify a Jazz/Smeech threshold until verified in a live match.
  const emblems = catalog.emblems.flatMap((emblem) => {
    const index = traitIndex.get(emblem.traitId);
    return index === undefined ? [] : [{ ...emblem, index }];
  });
  const producerIndexes = catalog.producerTraitIds.flatMap((id) => {
    const index = traitIndex.get(id);
    return index === undefined ? [] : [index];
  });
  return { catalog, options, champions, jazz, collab, countable, emblems, producerIndexes };
}

type Context = ReturnType<typeof prepare>;

function addUnit(counts: Uint8Array, unit: Prepared, traits: Trait[]) {
  for (const index of unit.indexes) counts[index] += traitContribution(traits[index].countingMode, unit.stars);
}

function boardStats(context: Context, counts: Uint8Array) {
  let total = 0;
  let progress = 0;
  for (let i = 0; i < counts.length; i++) {
    if (!context.countable[i]) continue;
    const first = context.catalog.traits[i].breakpoints[0];
    if (!first) continue;
    if (counts[i] >= first) total++;
    else progress += (counts[i] / first) ** 2;
  }
  const jazzy = context.catalog.traits[context.jazz];
  const jazz = jazzy ? jazzy.breakpoints[activeTraitTier(jazzy.breakpoints, counts[context.jazz])] ?? 0 : 0;
  return { total, progress, jazz };
}

function jazzValue(jazz: number, total: number): number {
  return (jazz === 4 ? 1.875 : jazz === 3 ? 1.5 : jazz === 2 ? 1 : 0) * total;
}

function placeEmblems(
  context: Context, units: Prepared[], counts: Uint8Array, phase: SearchPhase,
  previous?: FlexBoard, producerBand = -1,
): EmblemPlacement[] {
  const { options, emblems, catalog } = context;
  const supplied = options.emblems.ids?.slice(0, 6);
  const limit = supplied?.length ?? Math.max(0, Math.min(6, Math.trunc(options.emblems.count)));
  if (limit === 0) return [];
  const placed = previous?.emblems.filter((item) => units.some((unit) => item.holder === unit.id)) ?? [];
  for (const item of placed) {
    const emblem = emblems.find((entry) => entry.id === item.id);
    const holder = units.find((unit) => unit.id === item.holder);
    if (emblem && holder) counts[emblem.index] += traitContribution(catalog.traits[emblem.index].countingMode, holder.stars);
  }
  const retainedCount = placed.length;
  const initialCounts = counts.slice();
  const buffsJazz = phase === 'final' && wantsJazz(options);
  for (let turn = placed.length; turn < limit; turn++) {
    let best: { id: string; holder: string; index: number; delta: number; value: number } | undefined;
    for (const emblem of emblems) {
      const { index, id } = emblem;
      if (!context.countable[index]) continue;
      if (supplied && supplied.filter((item) => item === id).length <= placed.filter((item) => item.id === id).length) continue;
      const trait = catalog.traits[index];
      const tier = activeTraitTier(trait.breakpoints, counts[index]);
      const supportsCarry = units.some((unit) => unit.carry && unit.indexes.includes(index));
      if (tier >= 0 && !supportsCarry && !(buffsJazz && index === context.jazz)) continue;
      const gap = (trait.breakpoints[tier + 1] ?? 0) - counts[index];
      if (gap <= 0) continue;
      for (const unit of units) {
        if (unit.indexes.includes(index) || (unit.id === catalog.sonaId && index === producerBand)) continue;
        const onHolder = placed.filter((item) => item.holder === unit.id);
        if (onHolder.length >= (unit.carry || unit.id === options.holder ? 1 : 3) || onHolder.some((item) => item.id === id)) continue;
        const delta = traitContribution(trait.countingMode, unit.stars);
        if (gap > delta * (limit - turn)) continue;
        if (supplied && gap > delta * (supplied.filter((entry) => entry === id).length - placed.filter((entry) => entry.id === id).length)) continue;
        const value = (gap <= delta ? 10 : 4 * delta / gap)
          + (buffsJazz && index === context.jazz ? 18 : 0)
          - (unit.carry || isTank(unit) || unit.id === options.holder ? 1 : 0) - 0.2 * onHolder.length;
        if (!best || value > best.value) best = { id, holder: unit.id, index, value, delta };
      }
    }
    if (!best) break;
    counts[best.index] += best.delta;
    placed.push({ id: best.id, holder: best.holder });
  }
  const useful = new Set(context.emblems.filter(({ index }) =>
    activeTraitTier(catalog.traits[index].breakpoints, counts[index])
      > activeTraitTier(catalog.traits[index].breakpoints, initialCounts[index])).map(({ id }) => id));
  placed.slice(retainedCount).forEach(({ id }) => {
    if (useful.has(id)) return;
    const emblem = emblems.find((entry) => entry.id === id);
    if (emblem) counts[emblem.index] = initialCounts[emblem.index];
  });
  return placed.filter((item, index) => index < retainedCount || useful.has(item.id));
}

function inspect(
  context: Context, ids: string[], level: Level, phase: SearchPhase = 'final', previous?: FlexBoard, forcedBand?: string,
): FlexBoard {
  const { catalog, champions } = context;
  const units = [...new Set(ids)].flatMap((id) => {
    const unit = champions.get(id);
    return unit ? [unit] : [];
  });
  const nativeCounts = new Uint8Array(catalog.traits.length);
  for (const unit of units) addUnit(nativeCounts, unit, catalog.traits);
  const sona = level === 10 ? units.find((unit) => unit.id === catalog.sonaId) : undefined;
  const bands = sona && context.producerIndexes.length
    ? context.producerIndexes.filter((index) => (!forcedBand || catalog.traits[index].id === forcedBand)
      && !previous?.emblems.some((item) => item.holder === sona.id
        && context.emblems.some((emblem) => emblem.id === item.id && emblem.index === index)))
    : [];
  const slots = units.reduce((sum, unit) => sum + unit.slots, 0);
  const tanks = units.filter(isTank).sort((a, b) => b.stars - a.stars || b.cost - a.cost).map((unit) => unit.id);
  const holders = units.filter((unit) => unit.id !== catalog.smeechId && unit.id !== catalog.sonaId
    && isDamageDealer(unit) && (unit.carry || (unit.cost === 3 && unit.stars >= 2) || unit.id === context.options.holder))
    .map((unit) => unit.id);
  const boards = (bands.length ? bands : [-1]).map((band) => {
    const counts = nativeCounts.slice();
    if (band >= 0 && sona) counts[band] += traitContribution(catalog.traits[band].countingMode, sona.stars);
    const assignments = placeEmblems(context, units, counts, phase, previous, band);
    const { total, jazz } = boardStats(context, counts);
    const traits = catalog.traits.flatMap((trait, index) => {
      const tier = activeTraitTier(trait.breakpoints, counts[index]);
      return tier < 0 ? [] : [{ id: trait.id, count: counts[index], tier: trait.breakpoints[tier], counted: context.countable[index] }];
    });
    const active = new Set(traits.map((trait) => trait.id));
    const carries = units.filter((unit) => unit.carry)
      .map((unit) => ({
        id: unit.id,
        score: unit.stars * 6 + (level === 8 ? (unit.cost === 4 ? 1.5 : 0) : unit.cost - 4)
          + unit.traits.filter((trait) => active.has(trait)).length * 2,
      }))
      .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)).map((unit) => unit.id);
    const usesCollab = active.has(catalog.collabId) && units.some((unit) => unit.collabEligible && context.options.collab.includes(unit.id));
    return {
      ids: units.map((unit) => unit.id),
      level,
      stars: Object.fromEntries(units.map((unit) => [unit.id, unit.stars])),
      slots, traits,
      traitCount: total, jazz, emblems: assignments,
      tanks, carries, holders,
      producerTraitId: band >= 0 ? catalog.traits[band].id : undefined,
      collabIds: usesCollab ? [...context.options.collab] : [],
      usesCollab,
    };
  });
  return boards.sort((a, b) => rank(context, b, phase) - rank(context, a, phase))[0];
}

export function inspectFlexBoard(catalog: FlexCatalog, options: FlexOptions, ids: string[], producerTraitId?: string): FlexBoard {
  return inspect(prepare(catalog, options), ids, options.level, 'final', undefined, producerTraitId);
}

function boardStrength(context: Context, board: FlexBoard) {
  const tank = context.champions.get(board.tanks[0]);
  const carry = context.champions.get(board.carries[0]);
  const active = new Set(board.traits.map((trait) => trait.id));
  const carryTraits = carry?.traits.filter((trait) => active.has(trait)).length ?? 0;
  return (tank ? Math.min(5, tank.cost) * 0.6 + tank.stars * 0.6 : -4)
    + (carry ? 3 + carry.stars * 1.5 + carryTraits * 1.6 : 0)
    + Math.min(2, board.tanks.length) * 0.8 - board.ids.filter((id) => (context.champions.get(id)?.cost ?? 9) <= 2).length * 0.35;
}

function rank(context: Context, board: FlexBoard, phase: SearchPhase) {
  const jazz = jazzValue(board.jazz, board.traitCount);
  const traits = phase === 'opening' ? board.traitCount * 10
    : wantsJazz(context.options) ? jazz * 5 + board.traitCount * 2
      : board.traitCount * 4 + jazz * (wantsSmeech(context.options) ? 1 : 0.1);
  return traits + boardStrength(context, board) + (board.usesCollab ? 4 : 0)
    - board.emblems.length * 0.08;
}

type State = { ids: string[]; counts: Uint8Array; hasCarry: boolean; score: number };

function search(
  context: Context, candidates: Prepared[], required: Prepared[], level: Level, phase: SearchPhase, stopAt: number,
): FlexBoard[] {
  const { catalog, options } = context;
  const counts = new Uint8Array(catalog.traits.length);
  const buckets: State[][] = Array.from({ length: level + 1 }, () => []);
  const requiredSlots = required.reduce((sum, unit) => sum + unit.slots, 0);
  if (requiredSlots > level || required.filter((unit) => catalog.akaliIds.includes(unit.id)).length > 1) return [];
  for (const unit of required) addUnit(counts, unit, catalog.traits);
  buckets[requiredSlots].push({ ids: required.map((unit) => unit.id), counts, hasCarry: required.some((unit) => unit.carry), score: 0 });
  const width = 48;
  const jazzGoal = phase === 'final' && wantsJazz(options);
  const suppliedEmblems = context.emblems.flatMap((emblem) => {
    const copies = options.emblems.ids?.filter((id) => id === emblem.id).length ?? 0;
    return copies ? [{ index: emblem.index, copies }] : [];
  });
  for (let slots = requiredSlots; slots < level; slots++) {
    if (Date.now() > stopAt) break;
    const states = buckets[slots].slice(0, width);
    for (const state of states) {
      for (const unit of candidates) {
        const nextSlots = slots + unit.slots;
        if (nextSlots > level || state.ids.includes(unit.id)) continue;
        if (catalog.akaliIds.includes(unit.id) && state.ids.some((id) => catalog.akaliIds.includes(id))) continue;
        const hasCarry = state.hasCarry || unit.carry;
        if (phase === 'final' && nextSlots === level && !hasCarry) continue;
        const next = state.counts.slice();
        addUnit(next, unit, catalog.traits);
        const { total, progress, jazz } = boardStats(context, next);
        const jazzCopies = context.jazz < 0 ? 0 : next[context.jazz];
        const jazzBonus = jazzGoal ? 2.2 * jazzCopies + jazzValue(jazz, total) * 0.6 : jazz * 0.15;
        const ids = [...state.ids, unit.id].sort();
        const producer = ids.includes(catalog.sonaId) && context.producerIndexes.some((index) =>
          next[index] < catalog.traits[index].breakpoints[0] && next[index] + 1 >= catalog.traits[index].breakpoints[0]);
        const carries = ids.filter((id) => context.champions.get(id)?.carry);
        const carrySynergy = carries.reduce((best, id) => Math.max(best,
          context.champions.get(id)?.indexes.filter((index) => next[index] >= catalog.traits[index].breakpoints[0]).length ?? 0), 0);
        const collabBonus = options.collab.length && context.collab >= 0 ? Math.min(5, next[context.collab]) * 2.6 : 0;
        const emblemBonus = suppliedEmblems.reduce((bonus, { index, copies }) => {
          const trait = catalog.traits[index];
          const potential = copies * (trait.countingMode === 'stars' ? 2 : 1);
          const gap = trait.breakpoints[0] - next[index];
          return bonus + (gap > 0 && gap <= potential ? 3.2 : 0);
        }, 0);
        const score = total * 3 + progress * 1.45 + jazzBonus + (producer ? 2.8 : 0)
          + collabBonus + emblemBonus + (phase === 'final' && hasCarry ? 1.8 + carrySynergy * 0.65 : 0);
        buckets[nextSlots].push({ ids, counts: next, hasCarry, score });
      }
    }
    for (let index = slots + 1; index <= Math.min(slots + 2, level); index++) {
      const keys = new Set<string>();
      buckets[index] = buckets[index].sort((a, b) => b.score - a.score).filter((state) => {
        const key = state.ids.join('|');
        if (keys.has(key)) return false;
        keys.add(key);
        return true;
      }).slice(0, width);
    }
  }
  return buckets[level].filter((state) => phase !== 'final' || state.hasCarry)
    .map((state) => inspect(context, state.ids, level, phase))
    .sort((a, b) => rank(context, b, phase) - rank(context, a, phase));
}

function referenceItems(unit: FlexChampion): string[] {
  const items = [...unit.coreItems, ...unit.alternateItems];
  // Ranged auto-attack carries can pass Rageblade even when it is outside their preferred trio.
  if (unit.range > 2 && /Carry|Marksman/.test(unit.role) && !items.includes('DA_GuinsoosRageblade')) {
    items.push('DA_GuinsoosRageblade');
  }
  return items;
}

export function flexTransferItems(from: FlexChampion, to: FlexChampion): string[] {
  if (from.cost > to.cost || (from.range > 2) !== (to.range > 2)) return [];
  const family = (unit: FlexChampion) => unit.range <= 2 ? 'melee' : unit.role.endsWith('Caster') ? 'caster' : 'ranged';
  if (family(from) !== family(to)) return [];
  if (family(from) !== 'ranged' && from.damageType !== to.damageType) return [];
  const targetItems = referenceItems(to);
  return referenceItems(from).filter((item) => targetItems.includes(item));
}

function routeItems(context: Context, boards: FlexBoard[], kinds: FlexStage['kind'][]) {
  type Path = { stages: FlexStage[]; items: string[]; score: number };
  const holder = context.options.holder;
  const first = boards[0];
  const initial = kinds[0] === 'final' ? first.carries : first.holders;
  let paths: Path[] = initial.filter((id) => !holder || id === holder).map((id) => ({
    stages: [{ kind: kinds[0], board: first, holder: id }],
    items: referenceItems(context.champions.get(id)!),
    score: 0,
  }));
  for (let index = 1; index < boards.length; index++) {
    const board = boards[index];
    const kind = kinds[index];
    const next: Path[] = [];
    for (const path of paths) {
      const before = path.stages[index - 1];
      const from = before.holder;
      for (const to of kind === 'final' ? board.carries : board.holders) {
        if (from === to) {
          next.push({ ...path, stages: [...path.stages, { kind, board, holder: to }], score: path.score + 3 });
          continue;
        }
        const available = flexTransferItems(context.champions.get(from)!, context.champions.get(to)!);
        const availableSlots = 3 - board.emblems.filter((item) => item.holder === to).length;
        const items = path.items.filter((item) => available.includes(item)).slice(0, availableSlots);
        if (!items.length) continue;
        const transfer = { from, to, items, keepsHolder: board.ids.includes(from) };
        next.push({ stages: [...path.stages, { kind, board, holder: to, transfer }], items,
          score: path.score + items.length - 3 - (transfer.keepsHolder ? 1 : 0) });
      }
    }
    paths = next.sort((a, b) => b.score - a.score).slice(0, 16);
    if (!paths.length) return;
  }
  const last = boards.at(-1)!;
  const best = paths.sort((a, b) => (b.score - last.carries.indexOf(b.stages.at(-1)!.holder))
    - (a.score - last.carries.indexOf(a.stages.at(-1)!.holder)))[0];
  if (!best) return;
  const finalStage = best.stages.at(-1)!;
  finalStage.board = { ...last, carries: [finalStage.holder, ...last.carries.filter((id) => id !== finalStage.holder)] };
  return best;
}

function lineupKey(board: FlexBoard) {
  return board.ids.toSorted().join(',');
}

function legalRoster(context: Context, ids: string[]) {
  return ids.filter((id) => context.catalog.akaliIds.includes(id)).length <= 1;
}

function nearbyFinals(context: Context, opening: FlexBoard, candidates: Prepared[], level: Level, stopAt: number) {
  const boards: FlexBoard[] = [];
  const required = context.options.include;
  const valid = (ids: string[]) => required.every((id) => ids.includes(id)) && legalRoster(context, ids)
    && ids.some((id) => context.champions.get(id)?.carry);
  if (opening.level === level && valid(opening.ids)) boards.push(inspect(context, opening.ids, level, 'final', opening));
  for (const added of candidates) {
    if (Date.now() > stopAt) break;
    if (opening.ids.includes(added.id)) continue;
    if (opening.slots + added.slots === level && valid([...opening.ids, added.id])) {
      boards.push(inspect(context, [...opening.ids, added.id], level, 'final', opening));
    }
    if (opening.level !== level && added.slots === 1) continue;
    for (const removed of opening.ids) {
      if (opening.slots + added.slots - (context.champions.get(removed)?.slots ?? 0) !== level) continue;
      const ids = opening.ids.map((id) => id === removed ? added.id : id);
      if (valid(ids)) boards.push(inspect(context, ids, level, 'final', opening));
    }
  }
  const ranked = boards.filter((board) => !wantsJazz(context.options) || board.jazz > 0)
    .sort((a, b) => rank(context, b, 'final') - rank(context, a, 'final'));
  const withSmeech = ranked.find((board) => board.ids.includes(context.catalog.smeechId));
  return [...new Set([...ranked.slice(0, 6), ...(withSmeech ? [withSmeech] : [])])];
}

function searchScenario(context: Context, stopAt: number) {
  const { catalog, options, champions } = context;
  const unlocked = new Set(options.unlocked);
  const excluded = new Set(options.exclude);
  const needsOpening = (wantsSmeech(options) || options.include.includes(catalog.smeechId))
    && (options.level === 8 || !unlocked.has(catalog.smeechId));
  const target = needsOpening && options.level === 8 ? 9 : options.level;
  const optionalSmeech = wantsJazz(options) && target >= 9 && !unlocked.has(catalog.smeechId)
    && !excluded.has(catalog.smeechId) && !needsOpening;
  const plans = new Map<string, { plan: FlexPlan; score: number }>();
  let closestOpening = 0;

  function record(boards: FlexBoard[], kinds: FlexStage['kind'][], opensSmeech: boolean) {
    const last = boards.at(-1)!;
    if (!last.carries.length || (wantsJazz(options) && !last.jazz)) return;
    if (!options.include.every((id) => last.ids.includes(id))) return;
    const route = routeItems(context, boards, kinds);
    if (!route) return;
    const final = route.stages.at(-1)!.board;
    const prerequisites = [...new Set(boards.flatMap((board) => board.ids))].filter((id) =>
      champions.get(id)?.locked && !unlocked.has(id) && (id !== catalog.smeechId || !opensSmeech));
    const usesEmblems = boards.some((board) => board.emblems.length > 0);
    const usesCollab = prerequisites.includes(catalog.sonaId) || boards.some((board) => board.usesCollab);
    const conditional = prerequisites.length > 0 || (usesEmblems && !options.emblems.ids);
    const changes = boards.slice(1).reduce((sum, board, index) =>
      sum + board.ids.filter((id) => !boards[index].ids.includes(id)).length, 0);
    const score = rank(context, final, 'final') + route.score * 0.8 - changes * 0.8
      - prerequisites.length * 1.2 - (conditional ? 2 : 0);
    const key = [Number(usesEmblems), Number(usesCollab), lineupKey(final)].join('/');
    const previous = plans.get(key);
    if (!previous || (previous.plan.conditional && !conditional) || (previous.plan.conditional === conditional && score > previous.score)) {
      plans.set(key, { plan: { final, stages: route.stages, prerequisites, conditional, usesEmblems, usesCollab }, score });
    }
  }

  function available(level: Level, assumeUnlocks: boolean, mayUseSmeech: boolean) {
    return [...champions.values()].filter((unit) => !excluded.has(unit.id)
      && (unit.id !== catalog.smeechId || (level >= 9 && mayUseSmeech))
      && (unit.id !== catalog.sonaId || (level === 10 && (unlocked.has(unit.id) || options.collab.length >= 3)))
      && (!unit.locked || unlocked.has(unit.id) || assumeUnlocks || (unit.id === catalog.smeechId && mayUseSmeech))
      && (!catalog.akaliIds.includes(unit.id) || !catalog.akaliIds.some((id) => id !== unit.id && unlocked.has(id))));
  }

  function findBoards(candidates: Prepared[], pinned: string[], level: Level, phase: SearchPhase) {
    const required = [...new Set(pinned)].map((id) => candidates.find((unit) => unit.id === id));
    if (required.some((unit) => unit === undefined)) return [];
    return search(context, candidates, required.filter((unit) => unit !== undefined), level, phase, stopAt);
  }

  // Search the practical pool first, then share the remaining budget with unlock-dependent boards.
  for (const assumeUnlocks of [false, true]) {
    if (Date.now() > stopAt) break;
    const mayUseSmeech = needsOpening || optionalSmeech || unlocked.has(catalog.smeechId);
    const finalPool = available(target, assumeUnlocks, mayUseSmeech);
    const finals = findBoards(finalPool, options.include, target, 'final');
    const mark = options.holder ? [options.holder] : [];
    if (!needsOpening) {
      for (const final of finals) {
        if ((!optionalSmeech || !final.ids.includes(catalog.smeechId))
          && (!options.holder || final.carries.includes(options.holder))) record([final], ['final'], false);
      }
      if (options.holder) {
        const tempoPool = available(target, assumeUnlocks, unlocked.has(catalog.smeechId));
        const tempoBoards = findBoards(tempoPool, mark, target, 'opening').slice(0, 8);
        for (const tempo of tempoBoards) {
          if (Date.now() > stopAt) break;
          const successors = [...nearbyFinals(context, tempo, finalPool, target, stopAt), ...finals.slice(0, 10)];
          for (const final of successors) {
            if (!optionalSmeech || !final.ids.includes(catalog.smeechId)) {
              if (options.holder && final.carries.includes(options.holder) && lineupKey(tempo) === lineupKey(final)) continue;
              record([tempo, inspect(context, final.ids, target, 'final', tempo)], ['tempo', 'final'], false);
            }
          }
        }
      }
      if (!optionalSmeech) continue;
    }

    const openingLevels = target === 10 ? [9, 10] as const : [9] as const;
    for (const level of openingLevels) {
      const openingPool = available(level, assumeUnlocks, false);
      const openingPins = options.level === 8 ? [] : mark.filter((id) =>
        level === 10 || id !== catalog.sonaId);
      const needTempo = options.level === 8;
      const eligible = findBoards(openingPool, openingPins, level, 'opening');
      closestOpening = Math.max(closestOpening, ...eligible.map((board) => board.traitCount));
      const openings = eligible.filter((board) => board.traitCount >= smeechThreshold);
      for (const [index, opening] of openings.slice(0, 18).entries()) {
        if (Date.now() > stopAt) break;
        let start: FlexBoard[] = [];
        if (needTempo) {
          start = opening.ids.filter((id) => id !== options.holder).map((id) =>
            inspect(context, opening.ids.filter((entry) => entry !== id), 8, 'opening'))
            .filter((board) => board.slots === 8 && (!options.holder || board.holders.includes(options.holder)) && board.holders.length > 0)
            .sort((a, b) => rank(context, b, 'opening') - rank(context, a, 'opening')).slice(0, 4);
          if (!start.length && options.holder && index < 3) {
            start = findBoards(available(8, assumeUnlocks, false), mark, 8, 'opening').slice(0, 3);
          }
          if (!start.length) continue;
        }
        const nearby = index < 6 ? nearbyFinals(context, opening, finalPool, target, stopAt) : [];
        const ordered = finals.map((board) => ({
          board, shared: board.ids.filter((id) => opening.ids.includes(id)).length,
        })).sort((a, b) => b.shared - a.shared).slice(0, 10);
        for (const candidate of [...nearby, ...ordered.map(({ board }) => board)]) {
          if (Date.now() > stopAt) break;
          if (optionalSmeech && !candidate.ids.includes(catalog.smeechId)) continue;
          if (needTempo) {
            for (const tempo of start) {
              const withItems = inspect(context, opening.ids, level, 'opening', tempo);
              if (withItems.traitCount < smeechThreshold) continue;
              const final = inspect(context, candidate.ids, target, 'final', withItems);
              record([tempo, withItems, final], ['tempo', 'opening', 'final'], true);
            }
          } else {
            const final = inspect(context, candidate.ids, target, 'final', opening);
            record([opening, final], ['opening', 'final'], true);
          }
        }
      }
    }
  }
  return { plans: [...plans.values()], closestOpening, timedOut: Date.now() > stopAt };
}

export function findFlexBoards(catalog: FlexCatalog, options: FlexOptions) {
  const eligible = new Set(catalog.champions.filter((unit) => unit.collabEligible).map((unit) => unit.id));
  const collab = [...new Set(options.collab.filter((id) => eligible.has(id)))].slice(0, 6);
  const emblems = options.emblems.ids
    ? { count: options.emblems.ids.length, ids: options.emblems.ids.filter((id) =>
      catalog.emblems.some((item) => item.id === id)).slice(0, 6) }
    : { count: Math.max(0, Math.min(6, Math.trunc(options.emblems.count))) };
  const hasEmblems = (emblems.ids?.length ?? emblems.count) > 0;
  const variants = (collab.length ? [false, true] : [false]).flatMap((usesCollab) =>
    (hasEmblems ? [false, true] : [false]).map((usesEmblems) => ({ usesCollab, usesEmblems })));
  const deadline = Date.now() + variants.length * 1450;
  const ranked = variants.flatMap((variant, index) => {
    const context = prepare(catalog, { ...options, collab: variant.usesCollab ? collab : [], emblems: variant.usesEmblems ? emblems : { count: 0 } });
    const stopAt = Date.now() + Math.max(300, (deadline - Date.now()) / (variants.length - index));
    return searchScenario(context, stopAt);
  });
  const deduped = new Map<string, { plan: FlexPlan; score: number }>();
  for (const entry of ranked.flatMap((variant) => variant.plans).sort((a, b) => Number(a.plan.conditional) - Number(b.plan.conditional) || b.score - a.score)) {
    const { plan } = entry;
    const key = [Number(plan.usesEmblems), Number(plan.usesCollab), lineupKey(plan.final)].join('/');
    if (!deduped.has(key)) deduped.set(key, entry);
  }
  const groups = new Map<string, FlexPlan[]>();
  for (const { plan } of deduped.values()) {
    const key = [plan.usesEmblems, plan.usesCollab, plan.conditional].join('/');
    const group = groups.get(key) ?? [];
    group.push(plan);
    groups.set(key, group);
  }
  const selected = new Set([...groups.values()].flatMap((group) => {
    const top = group.slice(0, 10);
    if (wantsSmeech(options) && top.length === 10) {
      const hasSmeech = (plan: FlexPlan) => plan.final.ids.includes(catalog.smeechId);
      const alternative = group.find((plan) => hasSmeech(plan) !== hasSmeech(top[0]));
      if (alternative && !top.includes(alternative)) top[9] = alternative;
    }
    return top;
  }));
  const plans = [...deduped.values()].map(({ plan }) => plan).filter((plan) => selected.has(plan));
  return { plans, closestOpening: Math.max(0, ...ranked.map((entry) => entry.closestOpening)),
    timedOut: ranked.some((entry) => entry.timedOut) };
}
