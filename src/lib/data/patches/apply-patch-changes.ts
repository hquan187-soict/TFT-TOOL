import type {
  ChampionAbility,
  ChampionStats,
  PatchApplyStatus,
  PatchChange,
  PatchRelease,
  StaticEntity,
  TraitEffectTier,
} from '@/types/tft';

export interface ManualOverrideOp {
  reason?: string;
  replaceOnly?: boolean;
  target: 'champion' | 'trait' | 'item' | 'augment' | 'rewardTable';
  entityId: string;
  textReplacements?: Array<{ find: string; replace: string }>;
  rewardReplacements?: Array<{ group: string; find: string; replace: string[] }>;
  rewardReviewed?: string;
  append?: { marker: string; vi: string; en: string };
  scaling?: { label: string; values: string; replaceBefore?: string };
}

export type ManualOverridesMap = Record<string, ManualOverrideOp | ManualOverrideOp[]>;

export interface PatchableChampionDef {
  id: string;
  name: string;
  nameEn: string;
  cost: number;
  range?: number;
  stats?: Partial<ChampionStats>;
  ability?: ChampionAbility;
}

export interface PatchableTelemetryEntry {
  stats: Partial<ChampionStats>;
  ability: ChampionAbility;
}

export interface PatchableTraitDef {
  id: string;
  name: string;
  nameEn: string;
  descriptionVi: string;
  descriptionEn: string;
  breakpoints: number[];
  traitEffects?: TraitEffectTier[];
}

export interface PatchableAugmentDef {
  id: string;
  name: string;
  nameEn: string;
  descriptionVi: string;
  descriptionEn: string;
}

export interface PatchableEmblemDef {
  id: string;
  name: string;
  nameEn: string;
  traitId: string;
  descriptionVi: string;
  descriptionEn: string;
}

export interface PatchableCatalogChampion {
  id: string;
  nameVi?: string;
  nameEn?: string;
  cost: number;
  role?: string;
  stats: Partial<ChampionStats>;
}

export interface PatchableCatalogTrait {
  id: string;
  nameVi: string;
  nameEn: string;
  category: NonNullable<StaticEntity['mechanics']['trait_category']>;
  championIds: string[];
  stats: StaticEntity['stats'];
}

export interface PatchableRewardRow {
  label: string;
  chance?: string;
  rewards: string[];
}

export interface PatchableRewardGroup {
  titleVi: string;
  subtitleVi?: string;
  rows: PatchableRewardRow[];
}

export interface PatchableRewardTable {
  id: string;
  titleVi: string;
  summaryVi: string;
  notesVi?: string[];
  groups: PatchableRewardGroup[];
}

export interface PatchableDataInput<
  TChamp extends PatchableChampionDef = PatchableChampionDef,
  TTrait extends PatchableTraitDef = PatchableTraitDef,
  TAug extends PatchableAugmentDef = PatchableAugmentDef,
  TEmb extends PatchableEmblemDef = PatchableEmblemDef,
  TCatChamp extends PatchableCatalogChampion = PatchableCatalogChampion,
  TCatTrait extends PatchableCatalogTrait = PatchableCatalogTrait,
  TReward extends PatchableRewardTable = PatchableRewardTable,
> {
  champions?: TChamp[];
  championTelemetry?: Record<string, PatchableTelemetryEntry>;
  traits?: TTrait[];
  augments?: TAug[];
  emblems?: TEmb[];
  catalogChampions?: TCatChamp[];
  catalogTraits?: TCatTrait[];
  catalogItems?: StaticEntity[];
  catalogAugments?: StaticEntity[];
  rewardTables?: TReward[];
}

export interface ApplyPatchResult<TData extends PatchableDataInput> {
  data: TData;
  statuses: Record<string, PatchApplyStatus>;
  appliedCount: number;
  alreadyAppliedCount: number;
  manualCount: number;
  displayOnlyCount: number;
  unresolvedManualIds: string[];
}

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

function stripUnitSuffix(raw: string): string {
  return raw
    .replace(/\s*(?:AD\/AP|AP\/AD|AP|AD|%|s|gold|of shielding\/healing|of Base)\s*$/gi, '')
    .trim();
}

function splitSlashTuple(raw: string): string[] {
  return stripUnitSuffix(raw)
    .split('/')
    .map((p) => p.trim())
    .filter(Boolean);
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildTupleRegex(parts: string[]): RegExp {
  const joined = parts.map((p) => escapeRegExp(p)).join('(\\s*/\\s*)');
  // A trailing '.'/',' only blocks the match when it starts a decimal ("65%." ends a sentence).
  return new RegExp(`(?<![\\d.,])${joined}(?!\\d|[.,]\\d)`, 'g');
}

function replaceTupleInText(
  text: string | undefined,
  beforeParts: string[],
  afterParts: string[]
): { next: string | undefined; changed: boolean; alreadyMatched: boolean } {
  if (!text) return { next: text, changed: false, alreadyMatched: false };
  if (beforeParts.length === 0 || beforeParts.length !== afterParts.length) {
    return { next: text, changed: false, alreadyMatched: false };
  }
  const beforeRe = buildTupleRegex(beforeParts);
  let changed = false;
  let next = text.replace(beforeRe, (...args: unknown[]) => {
    changed = true;
    const seps = args.slice(1, beforeParts.length) as string[];
    let out = afterParts[0];
    for (let i = 1; i < afterParts.length; i++) {
      out += (seps[i - 1] ?? '/') + afterParts[i];
    }
    return out;
  });
  if (changed) {
    // A catalog tooltip can repeat its two-star value immediately before the full star table.
    if (beforeParts.length >= 3 && beforeParts[1] !== afterParts[1]) {
      const tuple = buildTupleRegex(afterParts).source;
      const preview = new RegExp(`(:\\s*)${escapeRegExp(beforeParts[1])}(?=\\s*\\[${tuple})`, 'g');
      next = next.replace(preview, (_, prefix: string) => prefix + afterParts[1]);
    }
    return { next, changed: true, alreadyMatched: false };
  }
  const afterRe = buildTupleRegex(afterParts);
  return { next: text, changed: false, alreadyMatched: afterRe.test(text) };
}

function replaceThirdStarInText(
  text: string | undefined,
  beforeVal: string,
  afterVal: string
): { next: string | undefined; changed: boolean; alreadyMatched: boolean } {
  if (!text) return { next: text, changed: false, alreadyMatched: false };
  const makeRe = (val: string) =>
    new RegExp(
      `(?<![\\d.])(\\d+(?:\\.\\d+)?)(\\s*/\\s*)(\\d+(?:\\.\\d+)?)(\\s*/\\s*)${escapeRegExp(val)}(?![\\d.])`,
      'g'
    );
  let changed = false;
  const next = text.replace(makeRe(beforeVal), (_m, s1: string, sep1: string, s2: string, sep2: string) => {
    changed = true;
    return `${s1}${sep1}${s2}${sep2}${afterVal}`;
  });
  if (changed) {
    return { next, changed: true, alreadyMatched: false };
  }
  return { next: text, changed: false, alreadyMatched: makeRe(afterVal).test(text) };
}

function replaceTextExact(
  text: string | undefined,
  find: string,
  replace: string
): { next: string | undefined; changed: boolean; alreadyMatched: boolean } {
  if (!text) return { next: text, changed: false, alreadyMatched: false };
  if (text.includes(find)) {
    return { next: text.split(find).join(replace), changed: true, alreadyMatched: false };
  }
  return { next: text, changed: false, alreadyMatched: text.includes(replace) };
}

function scaleHpByStar(
  oldByStar: [number, number, number] | number[] | undefined,
  oldHp: number,
  newHp: number
): [number, number, number] {
  const s2 = Math.round(newHp * 1.8);
  const ratio3 =
    oldByStar && oldByStar.length === 3 && oldHp > 0
      ? oldByStar[2] / oldHp
      : 3.24;
  const s3 = Math.round(newHp * ratio3);
  return [newHp, s2, s3];
}

const ENTITY_MIRRORS: Record<string, string[]> = {
  DA_Renekton19_HeroAugment: ['TFT19_Augment_RenektonHero'],
  DA_19_HeartsteelPrismaticTour: ['TFT19_Augment_HeartsteelPrismaticTour'],
  TFT_Emblem_CHANGEME: ['TFT19_Item_ProdigyEmblemItem'],
};

function matchesEntityId(candidateId: string, targetId: string): boolean {
  const cLower = candidateId.toLowerCase();
  const tLower = targetId.toLowerCase();
  if (cLower === tLower) return true;
  const mirrors = ENTITY_MIRRORS[targetId];
  return Boolean(mirrors && mirrors.some((m) => m.toLowerCase() === cLower));
}

function datasetHasEntity(data: PatchableDataInput, entityId: string): boolean {
  const ids: string[] = [
    ...(data.champions || []).map((x) => x.id),
    ...Object.keys(data.championTelemetry || {}),
    ...(data.traits || []).map((x) => x.id),
    ...(data.augments || []).map((x) => x.id),
    ...(data.emblems || []).map((x) => x.id),
    ...(data.catalogChampions || []).map((x) => x.id),
    ...(data.catalogTraits || []).map((x) => x.id),
    ...(data.catalogItems || []).map((x) => x.id),
    ...(data.catalogAugments || []).map((x) => x.id),
    ...(data.rewardTables || []).map((x) => x.id),
  ];
  return ids.some((id) => matchesEntityId(id, entityId));
}

function applyToChampionAbility(
  ab: ChampionAbility | undefined,
  change: PatchChange
): { changed: boolean; alreadyApplied: boolean } {
  if (!ab) return { changed: false, alreadyApplied: false };
  let changed = false;
  let already = false;

  const isThreeStar = /^3-star\b/i.test(change.statLabelEn);
  const beforeClean = stripUnitSuffix(change.before);
  const afterClean = stripUnitSuffix(change.after);

  if (isThreeStar) {
    const rVi = replaceThirdStarInText(ab.description, beforeClean, afterClean);
    if (rVi.changed && rVi.next) {
      ab.description = rVi.next;
      changed = true;
    } else if (rVi.alreadyMatched) {
      already = true;
    }
    const rEn = replaceThirdStarInText(ab.description_en, beforeClean, afterClean);
    if (rEn.changed && rEn.next) {
      ab.description_en = rEn.next;
      changed = true;
    } else if (rEn.alreadyMatched) {
      already = true;
    }
    for (const sc of ab.scaling || []) {
      const rSc = replaceThirdStarInText(sc.values, beforeClean, afterClean);
      if (rSc.changed && rSc.next) {
        sc.values = rSc.next;
        changed = true;
      } else if (rSc.alreadyMatched) {
        already = true;
      }
    }
    return { changed, alreadyApplied: !changed && already };
  }

  const beforeParts = splitSlashTuple(change.before);
  const afterParts = splitSlashTuple(change.after);
  if (beforeParts.length === 0 || beforeParts.length !== afterParts.length) {
    return { changed: false, alreadyApplied: false };
  }

  // Only auto-apply 1-element tuples when unambiguous (percentage or large >= 3-digit number)
  if (beforeParts.length === 1) {
    const isPercent = change.before.includes('%') && change.after.includes('%');
    const bToken = isPercent ? `${beforeParts[0]}%` : beforeParts[0];
    const aToken = isPercent ? `${afterParts[0]}%` : afterParts[0];
    if (!isPercent && beforeParts[0].length < 3) {
      return { changed: false, alreadyApplied: false };
    }

    const rVi = replaceTupleInText(ab.description, [bToken], [aToken]);
    if (rVi.changed && rVi.next) {
      ab.description = rVi.next;
      changed = true;
    } else if (rVi.alreadyMatched) {
      already = true;
    }
    const rEn = replaceTupleInText(ab.description_en, [bToken], [aToken]);
    if (rEn.changed && rEn.next) {
      ab.description_en = rEn.next;
      changed = true;
    } else if (rEn.alreadyMatched) {
      already = true;
    }
    for (const sc of ab.scaling || []) {
      const rSc = replaceTupleInText(sc.values, [bToken], [aToken]);
      if (rSc.changed && rSc.next) {
        sc.values = rSc.next;
        changed = true;
      } else if (rSc.alreadyMatched) {
        already = true;
      }
    }
    return { changed, alreadyApplied: !changed && already };
  }

  // 2+ value slash tuple (e.g. "28/42" -> "27/40", "33/50/80" -> "35/53/85")
  const rVi = replaceTupleInText(ab.description, beforeParts, afterParts);
  if (rVi.changed && rVi.next) {
    ab.description = rVi.next;
    changed = true;
  } else if (rVi.alreadyMatched) {
    already = true;
  }
  const rEn = replaceTupleInText(ab.description_en, beforeParts, afterParts);
  if (rEn.changed && rEn.next) {
    ab.description_en = rEn.next;
    changed = true;
  } else if (rEn.alreadyMatched) {
    already = true;
  }
  for (const sc of ab.scaling || []) {
    const rSc = replaceTupleInText(sc.values, beforeParts, afterParts);
    if (rSc.changed && rSc.next) {
      sc.values = rSc.next;
      changed = true;
    } else if (rSc.alreadyMatched) {
      already = true;
    }
  }

  return { changed, alreadyApplied: !changed && already };
}

function applyStatChange(
  stats: Partial<ChampionStats> | undefined,
  change: PatchChange
): { handled: boolean; changed: boolean; alreadyApplied: boolean } {
  if (!stats) return { handled: false, changed: false, alreadyApplied: false };
  const label = change.statLabelEn.trim().toLowerCase();

  if (label === 'health') {
    const b = Number(stripUnitSuffix(change.before));
    const a = Number(stripUnitSuffix(change.after));
    if (!Number.isFinite(b) || !Number.isFinite(a)) {
      return { handled: true, changed: false, alreadyApplied: false };
    }
    if (stats.hp === a) {
      return { handled: true, changed: false, alreadyApplied: true };
    }
    if (stats.hp === b) {
      const prevHp = stats.hp;
      stats.hp = a;
      stats.hpByStar = scaleHpByStar(stats.hpByStar, prevHp, a);
      return { handled: true, changed: true, alreadyApplied: false };
    }
    return { handled: true, changed: false, alreadyApplied: false };
  }

  if (label === 'total mana') {
    const b = Number(stripUnitSuffix(change.before));
    const a = Number(stripUnitSuffix(change.after));
    if (!Number.isFinite(b) || !Number.isFinite(a)) {
      return { handled: true, changed: false, alreadyApplied: false };
    }
    if (stats.maxMana === a) {
      return { handled: true, changed: false, alreadyApplied: true };
    }
    if (stats.maxMana === b) {
      stats.maxMana = a;
      return { handled: true, changed: true, alreadyApplied: false };
    }
    return { handled: true, changed: false, alreadyApplied: false };
  }

  if (label === 'base ad' || label === 'resists') {
    const before = Number(change.before);
    const after = Number(change.after);
    const keys = label === 'base ad' ? ['attackDamage'] as const : ['armor', 'magicResist'] as const;
    const changed = keys.every(key => stats[key] === before);
    if (changed) {
      for (const key of keys) stats[key] = after;
      if (label === 'base ad') stats.adByStar = scaleHpByStar(stats.adByStar, before, after);
    }
    return { handled: true, changed, alreadyApplied: !changed && keys.every(key => stats[key] === after) };
  }

  if (label === 'mana' || label === 'base mana') {
    const bParts = splitSlashTuple(change.before).map(Number);
    const aParts = splitSlashTuple(change.after).map(Number);
    if (bParts.length !== 2 || aParts.length !== 2) {
      return { handled: true, changed: false, alreadyApplied: false };
    }
    if (stats.initialMana === aParts[0] && stats.maxMana === aParts[1]) {
      return { handled: true, changed: false, alreadyApplied: true };
    }
    if (stats.initialMana === bParts[0] && stats.maxMana === bParts[1]) {
      stats.initialMana = aParts[0];
      stats.maxMana = aParts[1];
      return { handled: true, changed: true, alreadyApplied: false };
    }
    return { handled: true, changed: false, alreadyApplied: false };
  }

  return { handled: false, changed: false, alreadyApplied: false };
}

function applyToTraitEffects(
  effects: TraitEffectTier[] | undefined,
  change: PatchChange
): { changed: boolean; alreadyApplied: boolean } {
  if (!effects || effects.length === 0) return { changed: false, alreadyApplied: false };
  let changed = false;
  let already = false;

  const isPct = change.before.includes('%') || change.after.includes('%');
  const bParts = splitSlashTuple(change.before).map((p) => (isPct ? `${p}%` : p));
  const aParts = splitSlashTuple(change.after).map((p) => (isPct ? `${p}%` : p));
  if (bParts.length === 0 || bParts.length !== aParts.length) {
    return { changed: false, alreadyApplied: false };
  }

  if (bParts.length === 1) {
    const pieceMatch = /^(\d+)-piece\b/i.exec(change.statLabelEn);
    const targetMinUnits = pieceMatch ? Number(pieceMatch[1]) : undefined;
    for (const tier of effects) {
      if (targetMinUnits !== undefined && tier.minUnits !== targetMinUnits) continue;
      for (const key of ['descriptionVi', 'descriptionEn'] as const) {
        const res = replaceTupleInText(tier[key], bParts, aParts);
        if (res.changed && res.next) {
          tier[key] = res.next;
          changed = true;
        } else if (res.alreadyMatched) {
          already = true;
        }
      }
    }
    return { changed, alreadyApplied: !changed && already };
  }

  // Multi-tier sequence (e.g. Illbeats 10/15/18 -> 10/16/18 across minUnits 2, 3, 4; Pentakill 15/30/35% -> 15/35/40%)
  const uniqueMinUnits = Array.from(new Set(effects.map((e) => e.minUnits))).sort((a, b) => a - b);
  if (uniqueMinUnits.length >= bParts.length) {
    for (let idx = 0; idx < bParts.length; idx++) {
      const minU = uniqueMinUnits[idx];
      const bToken = bParts[idx];
      const aToken = aParts[idx];
      if (bToken === aToken) continue;
      for (const tier of effects) {
        if (tier.minUnits !== minU) continue;
        for (const key of ['descriptionVi', 'descriptionEn'] as const) {
          const res = replaceTupleInText(tier[key], [bToken], [aToken]);
          if (res.changed && res.next) {
            tier[key] = res.next;
            changed = true;
          } else if (res.alreadyMatched) {
            already = true;
          }
        }
      }
    }
  }

  return { changed, alreadyApplied: !changed && already };
}

function applyManualOp(
  data: PatchableDataInput,
  op: ManualOverrideOp
): { changed: boolean; alreadyApplied: boolean } {
  let changed = false;
  let already = false;

  const runTextOps = (
    text: string | undefined,
    appendLang?: 'vi' | 'en'
  ): string | undefined => {
    let out = text;
    let replacedHere = false;
    if (out !== undefined && op.textReplacements) {
      for (const rep of op.textReplacements) {
        const res = replaceTextExact(out, rep.find, rep.replace);
        if (res.changed && res.next !== undefined) {
          out = res.next;
          changed = true;
          replacedHere = true;
        } else if (res.alreadyMatched) {
          already = true;
          replacedHere = true;
        }
      }
    }
    // `append` is the fallback for texts the replacements could not reach; the marker is shared by both languages.
    if (out !== undefined && op.append && appendLang && !replacedHere) {
      const clause = (appendLang === 'vi' ? op.append.vi : op.append.en).trim();
      if (out.includes(op.append.marker) || out.includes(clause)) {
        already = true;
      } else {
        out = `${out}${appendLang === 'vi' ? op.append.vi : op.append.en}`;
        changed = true;
      }
    }
    return out;
  };

  const applyScalingOp = (ab: ChampionAbility | undefined) => {
    if (!ab || !op.scaling) return;
    if (!ab.scaling) ab.scaling = [];
    const existing = ab.scaling.find(
      (s) =>
        s.label.toLowerCase() === op.scaling!.label.toLowerCase() ||
        (op.scaling!.replaceBefore && s.values === op.scaling!.replaceBefore)
    );
    if (existing) {
      if (existing.values === op.scaling.values) {
        already = true;
      } else {
        existing.values = op.scaling.values;
        changed = true;
      }
    } else {
      ab.scaling.push({ label: op.scaling.label, values: op.scaling.values });
      changed = true;
    }
  };

  if (op.target === 'champion') {
    for (const c of data.champions || []) {
      if (!matchesEntityId(c.id, op.entityId) || !c.ability) continue;
      c.ability.description = runTextOps(c.ability.description, 'vi') ?? c.ability.description;
      c.ability.description_en = runTextOps(c.ability.description_en, 'en');
      applyScalingOp(c.ability);
    }
    if (data.championTelemetry) {
      for (const [id, tel] of Object.entries(data.championTelemetry)) {
        if (!matchesEntityId(id, op.entityId)) continue;
        tel.ability.description = runTextOps(tel.ability.description, 'vi') ?? tel.ability.description;
        tel.ability.description_en = runTextOps(tel.ability.description_en, 'en');
        applyScalingOp(tel.ability);
      }
    }
    for (const cc of data.catalogChampions || []) {
      if (!matchesEntityId(cc.id, op.entityId)) continue;
      const ab = cc.stats.ability as ChampionAbility | undefined;
      if (ab && 'description' in ab) {
        ab.description = runTextOps(ab.description, 'vi') ?? ab.description;
        ab.description_en = runTextOps(ab.description_en, 'en');
        applyScalingOp(ab);
      }
    }
  } else if (op.target === 'trait') {
    for (const tr of data.traits || []) {
      if (!matchesEntityId(tr.id, op.entityId)) continue;
      tr.descriptionVi = runTextOps(tr.descriptionVi, 'vi') ?? tr.descriptionVi;
      tr.descriptionEn = runTextOps(tr.descriptionEn, 'en') ?? tr.descriptionEn;
      for (const eff of tr.traitEffects || []) {
        eff.descriptionVi = runTextOps(eff.descriptionVi, 'vi');
        eff.descriptionEn = runTextOps(eff.descriptionEn, 'en');
      }
    }
    for (const ctr of data.catalogTraits || []) {
      if (!matchesEntityId(ctr.id, op.entityId)) continue;
      ctr.stats.descriptionVi = runTextOps(ctr.stats.descriptionVi, 'vi');
      ctr.stats.descriptionEn = runTextOps(ctr.stats.descriptionEn, 'en');
      for (const eff of ctr.stats.traitEffects || []) {
        eff.descriptionVi = runTextOps(eff.descriptionVi, 'vi');
        eff.descriptionEn = runTextOps(eff.descriptionEn, 'en');
      }
    }
  } else if (op.target === 'augment') {
    for (const aug of data.augments || []) {
      if (!matchesEntityId(aug.id, op.entityId)) continue;
      aug.descriptionVi = runTextOps(aug.descriptionVi, 'vi') ?? aug.descriptionVi;
      aug.descriptionEn = runTextOps(aug.descriptionEn, 'en') ?? aug.descriptionEn;
    }
    for (const caug of data.catalogAugments || []) {
      if (!matchesEntityId(caug.id, op.entityId)) continue;
      caug.mechanics.desc_vi = runTextOps(caug.mechanics.desc_vi, 'vi');
      caug.mechanics.desc_en = runTextOps(caug.mechanics.desc_en, 'en');
      caug.stats.descriptionVi = runTextOps(caug.stats.descriptionVi, 'vi');
      caug.stats.descriptionEn = runTextOps(caug.stats.descriptionEn, 'en');
    }
  } else if (op.target === 'item') {
    for (const emb of data.emblems || []) {
      if (!matchesEntityId(emb.id, op.entityId)) continue;
      emb.descriptionVi = runTextOps(emb.descriptionVi, 'vi') ?? emb.descriptionVi;
      emb.descriptionEn = runTextOps(emb.descriptionEn, 'en') ?? emb.descriptionEn;
    }
    for (const it of data.catalogItems || []) {
      if (!matchesEntityId(it.id, op.entityId)) continue;
      if (it.stats.statBonuses) {
        it.stats.statBonuses = it.stats.statBonuses.map(stat => runTextOps(stat) ?? stat);
      }
      it.mechanics.desc_vi = runTextOps(it.mechanics.desc_vi, 'vi');
      it.mechanics.desc_en = runTextOps(it.mechanics.desc_en, 'en');
      it.stats.descriptionVi = runTextOps(it.stats.descriptionVi, 'vi');
      it.stats.descriptionEn = runTextOps(it.stats.descriptionEn, 'en');
    }
  } else if (op.target === 'rewardTable') {
    for (const table of data.rewardTables || []) {
      if (table.id !== op.entityId) continue;
      for (const grp of table.groups) {
        for (const { group, find, replace } of op.rewardReplacements ?? []) {
          if (grp.titleVi !== group) continue;
          const row = grp.rows.find((row) => row.rewards.includes(find));
          if (row) {
            const index = row.rewards.indexOf(find);
            if (replace.length === 1 && replace[0] === find) {
              already = true;
            } else {
              row.rewards.splice(index, 1, ...replace);
              changed = true;
            }
          } else if (replace.length > 0 && grp.rows.some((row) =>
            row.rewards.some((_, index) => replace.every((value, offset) => row.rewards[index + offset] === value))
          )) {
            already = true;
          }
        }
        for (const row of grp.rows) {
          row.rewards = row.rewards.map((rw) => runTextOps(rw) ?? rw);
        }
      }
    }
  }

  return { changed, alreadyApplied: !changed && already };
}

export function applyPatchChanges<TData extends PatchableDataInput>(
  base: TData,
  releases: PatchRelease[],
  manualOverrides: ManualOverridesMap = {}
): ApplyPatchResult<TData> {
  const data = deepClone(base);
  const statuses: Record<string, PatchApplyStatus> = {};

  for (const release of releases) {
    for (const change of release.changes) {
      if (change.applyStatus === 'display-only' || !change.entityId) {
        statuses[change.id] = 'display-only';
        continue;
      }

      const entityId = change.entityId;
      const override = manualOverrides[change.id];
      const manualOps = Array.isArray(override) ? override : override ? [override] : [];
      // Each dataset holds a subset of entities; a change for an entity it lacks is not its concern.
      if (!datasetHasEntity(data, entityId) && !manualOps.some((op) => datasetHasEntity(data, op.entityId))) {
        continue;
      }
      let changed = false;
      let already = false;

      // Explicit replacements disambiguate identical values in unrelated stats.
      const automatic = !manualOps.some(op => op.replaceOnly);
      if (automatic && change.category === 'champion') {
        for (const champ of data.champions || []) {
          if (!matchesEntityId(champ.id, entityId)) continue;
          const stRes = applyStatChange(champ.stats, change);
          if (stRes.changed) changed = true;
          else if (stRes.alreadyApplied) already = true;
          if (!stRes.handled) {
            const abRes = applyToChampionAbility(champ.ability, change);
            if (abRes.changed) changed = true;
            else if (abRes.alreadyApplied) already = true;
          }
        }
        if (data.championTelemetry) {
          for (const [id, tel] of Object.entries(data.championTelemetry)) {
            if (!matchesEntityId(id, entityId)) continue;
            const stRes = applyStatChange(tel.stats, change);
            if (stRes.changed) changed = true;
            else if (stRes.alreadyApplied) already = true;
            if (!stRes.handled) {
              const abRes = applyToChampionAbility(tel.ability, change);
              if (abRes.changed) changed = true;
              else if (abRes.alreadyApplied) already = true;
            }
          }
        }
        for (const cc of data.catalogChampions || []) {
          if (!matchesEntityId(cc.id, entityId)) continue;
          const stRes = applyStatChange(cc.stats, change);
          if (stRes.changed) changed = true;
          else if (stRes.alreadyApplied) already = true;
          if (!stRes.handled) {
            const ab = cc.stats.ability as ChampionAbility | undefined;
            if (ab && 'description' in ab) {
              const abRes = applyToChampionAbility(ab, change);
              if (abRes.changed) changed = true;
              else if (abRes.alreadyApplied) already = true;
            }
          }
        }
      } else if (automatic && change.category === 'trait') {
        for (const tr of data.traits || []) {
          if (!matchesEntityId(tr.id, entityId)) continue;
          const effRes = applyToTraitEffects(tr.traitEffects, change);
          if (effRes.changed) changed = true;
          else if (effRes.alreadyApplied) already = true;

          const bParts = splitSlashTuple(change.before);
          const aParts = splitSlashTuple(change.after);
          if (bParts.length >= 2) {
            for (const key of ['descriptionVi', 'descriptionEn'] as const) {
              const res = replaceTupleInText(tr[key], bParts, aParts);
              if (res.changed && res.next) {
                tr[key] = res.next;
                changed = true;
              } else if (res.alreadyMatched) {
                already = true;
              }
            }
          }
        }
        for (const ctr of data.catalogTraits || []) {
          if (!matchesEntityId(ctr.id, entityId)) continue;
          const effRes = applyToTraitEffects(ctr.stats.traitEffects, change);
          if (effRes.changed) changed = true;
          else if (effRes.alreadyApplied) already = true;
        }
      } else if (automatic && change.category === 'item') {
        const bParts = splitSlashTuple(change.before);
        const aParts = splitSlashTuple(change.after);
        const isPct = change.before.includes('%');
        const bTokens = bParts.map((p) => (isPct ? `${p}%` : p));
        const aTokens = aParts.map((p) => (isPct ? `${p}%` : p));

        for (const it of data.catalogItems || []) {
          if (!matchesEntityId(it.id, entityId)) continue;
          const rVi = replaceTupleInText(it.mechanics.desc_vi, bTokens, aTokens);
          if (rVi.changed && rVi.next) {
            it.mechanics.desc_vi = rVi.next;
            changed = true;
          } else if (rVi.alreadyMatched) already = true;
          const rEn = replaceTupleInText(it.mechanics.desc_en, bTokens, aTokens);
          if (rEn.changed && rEn.next) {
            it.mechanics.desc_en = rEn.next;
            changed = true;
          } else if (rEn.alreadyMatched) already = true;
          const sVi = replaceTupleInText(it.stats.descriptionVi, bTokens, aTokens);
          if (sVi.changed && sVi.next) {
            it.stats.descriptionVi = sVi.next;
            changed = true;
          }
          const sEn = replaceTupleInText(it.stats.descriptionEn, bTokens, aTokens);
          if (sEn.changed && sEn.next) {
            it.stats.descriptionEn = sEn.next;
            changed = true;
          }
        }
        for (const emb of data.emblems || []) {
          if (!matchesEntityId(emb.id, entityId)) continue;
          const rVi = replaceTupleInText(emb.descriptionVi, bTokens, aTokens);
          if (rVi.changed && rVi.next) {
            emb.descriptionVi = rVi.next;
            changed = true;
          } else if (rVi.alreadyMatched) already = true;
          const rEn = replaceTupleInText(emb.descriptionEn, bTokens, aTokens);
          if (rEn.changed && rEn.next) {
            emb.descriptionEn = rEn.next;
            changed = true;
          } else if (rEn.alreadyMatched) already = true;
        }
      } else if (automatic && change.category === 'augment') {
        const bParts = splitSlashTuple(change.before);
        const aParts = splitSlashTuple(change.after);
        for (const aug of data.augments || []) {
          if (!matchesEntityId(aug.id, entityId)) continue;
          const rVi = replaceTupleInText(aug.descriptionVi, bParts, aParts);
          if (rVi.changed && rVi.next) {
            aug.descriptionVi = rVi.next;
            changed = true;
          } else if (rVi.alreadyMatched) already = true;
          const rEn = replaceTupleInText(aug.descriptionEn, bParts, aParts);
          if (rEn.changed && rEn.next) {
            aug.descriptionEn = rEn.next;
            changed = true;
          } else if (rEn.alreadyMatched) already = true;
        }
        for (const caug of data.catalogAugments || []) {
          if (!matchesEntityId(caug.id, entityId)) continue;
          const rVi = replaceTupleInText(caug.mechanics.desc_vi, bParts, aParts);
          if (rVi.changed && rVi.next) {
            caug.mechanics.desc_vi = rVi.next;
            changed = true;
          } else if (rVi.alreadyMatched) already = true;
          const rEn = replaceTupleInText(caug.mechanics.desc_en, bParts, aParts);
          if (rEn.changed && rEn.next) {
            caug.mechanics.desc_en = rEn.next;
            changed = true;
          } else if (rEn.alreadyMatched) already = true;
        }
      }

      // Reward tables have no automatic patching, even when another dataset matched.
      const needsManualOverride = !changed && !already;
      for (const op of manualOps) {
        if (!needsManualOverride && op.target !== 'rewardTable') continue;
        const result = applyManualOp(data, op);
        changed ||= result.changed;
        already ||= result.alreadyApplied;
      }

      if (changed) {
        statuses[change.id] = 'applied';
      } else if (already) {
        statuses[change.id] = 'already-applied';
      } else {
        statuses[change.id] = 'manual';
      }
    }
  }

  let appliedCount = 0;
  let alreadyAppliedCount = 0;
  let manualCount = 0;
  let displayOnlyCount = 0;
  const unresolvedManualIds: string[] = [];

  for (const [id, st] of Object.entries(statuses)) {
    if (st === 'applied') appliedCount++;
    else if (st === 'already-applied') alreadyAppliedCount++;
    else if (st === 'manual') {
      manualCount++;
      unresolvedManualIds.push(id);
    } else if (st === 'display-only') displayOnlyCount++;
  }

  return {
    data,
    statuses,
    appliedCount,
    alreadyAppliedCount,
    manualCount,
    displayOnlyCount,
    unresolvedManualIds,
  };
}
