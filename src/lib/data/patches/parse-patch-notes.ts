import ddragonData from '@/lib/data/generated/ddragon-tft19.json';
import type { DDragonSet19Map } from '@/lib/data/generated/ddragon-generator';
import refTraits from '@/lib/data/catalog/tft19-pbe-11-18-traits.json';
import refItems from '@/lib/data/catalog/tft19-pbe-11-18-items.json';
import refAugments from '@/lib/data/catalog/tft19-pbe-11-18-augments.json';
import type {
  PatchChange,
  PatchChangeCategory,
  PatchChangeDirection,
  PatchRelease,
  PatchReleaseFile,
} from '@/types/tft';

/**
 * Explicit date -> label overrides in case Riot's mid-patch naming ever diverges.
 * Note: Riot's Dec 2 KNOWN ISSUES section explicitly references "our 19.1B patch".
 */
export const LABEL_OVERRIDES: Record<string, string> = {};

const MONTH_MAP: Record<string, string> = {
  january: '01',
  february: '02',
  march: '03',
  april: '04',
  may: '05',
  june: '06',
  july: '07',
  august: '08',
  september: '09',
  october: '10',
  november: '11',
  december: '12',
};

const ENTITY_EXPLICIT_ALIASES: Record<string, { id: string; nameEn: string; category: PatchChangeCategory; cost?: number }> = {
  "kai'sa": { id: 'TFT19_KaiSa', nameEn: "Kai'Sa", category: 'champion', cost: 3 },
  kaisa: { id: 'TFT19_KaiSa', nameEn: "Kai'Sa", category: 'champion', cost: 3 },
  'akali (true damage)': { id: 'TFT19_AkaliTD', nameEn: 'Akali (True Damage)', category: 'champion', cost: 5 },
  'akali (k/da)': { id: 'TFT19_AkaliKDA', nameEn: 'Akali (K/DA)', category: 'champion', cost: 5 },
  wukong: { id: 'TFT19_NgoKhong', nameEn: 'Wukong', category: 'champion', cost: 4 },
  'nunu & willump': { id: 'TFT19_NunuWillump', nameEn: 'Nunu & Willump', category: 'champion', cost: 5 },
  'twisted fate': { id: 'TFT19_TwistedFate', nameEn: 'Twisted Fate', category: 'champion', cost: 5 },
  'lee sin': { id: 'TFT19_LeeSin', nameEn: 'Lee Sin', category: 'champion', cost: 5 },
  'dr. mundo': { id: 'TFT19_DrMundo', nameEn: 'Dr. Mundo', category: 'champion', cost: 5 },
  'miss fortune': { id: 'TFT19_MissFortune', nameEn: 'Miss Fortune', category: 'champion', cost: 5 },
  'renata glasc': { id: 'TFT19_RenataGlasc', nameEn: 'Renata Glasc', category: 'champion', cost: 2 },
  'baron nashor': { id: 'TFT19_BaronNashor', nameEn: 'Baron Nashor', category: 'champion', cost: 7 },
  "k'sante": { id: 'TFT19_KSante', nameEn: "K'Sante", category: 'champion', cost: 3 },
  'heartsteel prismatic tour': { id: 'DA_19_HeartsteelPrismaticTour', nameEn: 'Heartsteel Prismatic Tour', category: 'augment' },
  'lifeguard on duty': { id: 'DA_Renekton19_HeroAugment', nameEn: 'Lifeguard on Duty', category: 'augment' },
  'the collector (artifact)': { id: 'DA_Artifact_GoldCollector', nameEn: 'The Collector (Artifact)', category: 'item' },
  'gold collector': { id: 'DA_Artifact_GoldCollector', nameEn: 'Gold Collector', category: 'item' },
  'prodigy emblem': { id: 'TFT_Emblem_CHANGEME', nameEn: 'Prodigy Emblem', category: 'item' },
  'k/da': { id: 'TFT19_KDA', nameEn: 'K/DA', category: 'trait' },
  illbeats: { id: 'TFT19_Illbeats', nameEn: 'Illbeats', category: 'trait' },
  'ionic spark': { id: 'TFT19_IonicSpark', nameEn: 'Ionic Spark', category: 'trait' },
  pentakill: { id: 'TFT19_Pentakill', nameEn: 'Pentakill', category: 'trait' },
  'beach pop': { id: 'TFT19_BeachPop', nameEn: 'Beach Pop', category: 'trait' },
  classical: { id: 'TFT19_Classical', nameEn: 'Classical', category: 'trait' },
  'gu feng': { id: 'TFT19_GuFeng', nameEn: 'Gu Feng', category: 'trait' },
  hyperpop: { id: 'TFT19_Hyperpop', nameEn: 'Hyperpop', category: 'trait' },
  rock: { id: 'TFT19_Rock', nameEn: 'Rock', category: 'trait' },
  heartsteel: { id: 'TFT19_Heartsteel', nameEn: 'Heartsteel', category: 'trait' },
  'true damage': { id: 'TFT19_TrueDamage', nameEn: 'True Damage', category: 'trait' },
  jazz: { id: 'TFT19_Jazz', nameEn: 'Jazz', category: 'trait' },
  'r&b': { id: 'TFT19_RnB', nameEn: 'R&B', category: 'trait' },
  edm: { id: 'TFT19_EDM', nameEn: 'EDM', category: 'trait' },
};

interface EntityLookupEntry {
  id: string;
  nameEn: string;
  category: PatchChangeCategory;
  cost?: number;
}

const ddMap = ddragonData as DDragonSet19Map;

const ENTITY_NAME_LOOKUP: {
  byNormalized: Map<string, EntityLookupEntry>;
  sortedNamesDesc: string[];
} = (() => {
  const byNormalized = new Map<string, EntityLookupEntry>();
  const register = (rawName: string | undefined, entry: EntityLookupEntry) => {
    if (!rawName) return;
    const norm = normalizeNameKey(rawName);
    if (norm && !byNormalized.has(norm)) {
      byNormalized.set(norm, entry);
    }
  };

  for (const [alias, meta] of Object.entries(ENTITY_EXPLICIT_ALIASES)) {
    register(alias, { id: meta.id, nameEn: meta.nameEn, category: meta.category, cost: meta.cost });
  }

  for (const [id, info] of Object.entries(ddMap.champions)) {
    register(info.nameEn, { id, nameEn: info.nameEn, category: 'champion', cost: info.cost });
  }
  for (const tr of refTraits) {
    register(tr.nameEn, { id: tr.id, nameEn: tr.nameEn, category: 'trait' });
  }
  for (const [id, info] of Object.entries(ddMap.traits)) {
    if (!id.startsWith('DA_') || !byNormalized.has(normalizeNameKey(info.nameEn))) {
      register(info.nameEn, { id, nameEn: info.nameEn, category: 'trait' });
    }
  }
  for (const it of refItems) {
    register(it.name_en || it.name, { id: it.id, nameEn: it.name_en || it.name, category: 'item' });
  }
  for (const aug of refAugments) {
    register(aug.name_en || aug.name, {
      id: aug.id,
      nameEn: aug.name_en || aug.name,
      category: 'augment',
    });
  }

  const sortedNamesDesc = Array.from(byNormalized.keys()).sort((a, b) => b.length - a.length);
  return { byNormalized, sortedNamesDesc };
})();

const STAT_DICT_VI: Array<[RegExp, string]> = [
  [/^3-star ability damage$/i, 'Sát thương kỹ năng 3★'],
  [/^3-star level mana reduction$/i, 'Giảm năng lượng mốc 3★'],
  [/^ability armor penetration$/i, 'Xuyên giáp kỹ năng'],
  [/^ability base damage$/i, 'Sát thương kỹ năng cơ bản'],
  [/^ability damage small strikes$/i, 'Sát thương nhát chém nhỏ'],
  [/^ability damage$/i, 'Sát thương kỹ năng'],
  [/^ad\/ap$/i, 'SMCK / SMPT'],
  [/^aoe damage$/i, 'Sát thương diện rộng'],
  [/^base fame per cast$/i, 'Danh tiếng mỗi lần tung chiêu'],
  [/^bonus ability damage per sword$/i, 'Sát thương cộng thêm mỗi kiếm'],
  [/^chakram damage$/i, 'Sát thương Thăng Hoa Luân'],
  [/^damage mitigated requirement$/i, 'Yêu cầu sát thương chặn'],
  [/^double up:\s*damage mitigated$/i, 'Cặp Đôi Hoàn Hảo: Sát thương chặn'],
  [/^double up:\s*magic damage required$/i, 'Cặp Đôi Hoàn Hảo: Yêu cầu sát thương phép'],
  [/^damage reduction$/i, 'Giảm sát thương'],
  [/^fame needed$/i, 'Danh tiếng cần thiết'],
  [/^final strike damage(?:\s*\(ad or ap\))?$/i, 'Sát thương đòn kết liễu (SMCK/SMPT)'],
  [/^foxfire damage$/i, 'Sát thương Lửa Hồ Ly'],
  [/^gold chance$/i, 'Tỉ lệ rơi vàng'],
  [/^heal$/i, 'Hồi máu'],
  [/^health$/i, 'Máu'],
  [/^heartsteel bias armor penetration$/i, 'Xuyên giáp Bias Heartsteel'],
  [/^in-ability durability$/i, 'Chống chịu khi tung chiêu'],
  [/^kda mana regen per 3$/i, 'Hồi năng lượng K/DA mỗi 3 giây'],
  [/^magic damage required$/i, 'Yêu cầu sát thương phép'],
  [/^mana per 1% hp$/i, 'Năng lượng mỗi 1% Máu'],
  [/^mana$/i, 'Năng lượng'],
  [/^number of decibels$/i, 'Số Decibel'],
  [/^passive ad per second$/i, 'SMCK nội tại mỗi giây'],
  [/^physical damage required$/i, 'Yêu cầu sát thương vật lý'],
  [/^primary target damage$/i, 'Sát thương mục tiêu chính'],
  [/^single target damage$/i, 'Sát thương đơn mục tiêu'],
  [/^slam damage$/i, 'Sát thương cú nện'],
  [/^split ability damage$/i, 'Sát thương kỹ năng chia đều'],
  [/^synthwave shield amount$/i, 'Lượng lá chắn Synthwave'],
  [/^synthwave shield duration$/i, 'Thời gian lá chắn Synthwave'],
  [/^total mana$/i, 'Năng lượng tối đa'],
  [/^% strikes on primary target$/i, 'Tỉ lệ đòn chém lên mục tiêu chính'],
  [/^3rd strike damage$/i, 'Sát thương đòn thứ 3'],
  [/^4-of-a-kind cashouts$/i, 'Thưởng 4 lá cùng giá'],
  [/^4-piece enhanced bonuses$/i, 'Tăng cường mốc 4'],
  [/^5-piece ad\/ap$/i, 'SMCK/SMPT mốc 5'],
  [/^reward value lowered on stage 3\/4\/5$/i, 'Giảm giá trị phần thưởng ở Giai đoạn 3/4/5'],
  [/^lowered the chance of 3-cost rewards on stage 3\/4$/i, 'Giảm tỉ lệ thưởng tướng 3 vàng ở Giai đoạn 3/4'],
];

const STAT_FRAGMENT_DICT_VI: Array<[RegExp, string]> = [
  [/ability damage/gi, 'Sát thương kỹ năng'],
  [/damage reduction/gi, 'Giảm sát thương'],
  [/armor penetration/gi, 'Xuyên giáp'],
  [/shield amount/gi, 'Lượng lá chắn'],
  [/shield duration/gi, 'Thời gian lá chắn'],
  [/total mana/gi, 'Năng lượng tối đa'],
  [/mana/gi, 'Năng lượng'],
  [/health/gi, 'Máu'],
  [/heal/gi, 'Hồi máu'],
  [/duration/gi, 'Thời gian'],
  [/ad\/ap/gi, 'SMCK/SMPT'],
];

export function translateStatLabelVi(
  statLabelEn: string,
  unknownLabels?: Set<string>
): string {
  const clean = statLabelEn.trim();
  for (const [re, vi] of STAT_DICT_VI) {
    if (re.test(clean)) return vi;
  }
  for (const [re, vi] of STAT_FRAGMENT_DICT_VI) {
    if (re.test(clean)) {
      unknownLabels?.add(clean);
      return clean.replace(re, vi);
    }
  }
  unknownLabels?.add(clean);
  return clean;
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#x27;|&#39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\u200b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' '));
}

function normalizeNameKey(raw: string): string {
  return decodeHtmlEntities(raw)
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function slugify(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseLeadingNumbers(raw: string): number[] {
  // Handle cashout expressions like "2x 4-costs" vs "1x 4-cost + 1x 3-cost"
  const cashoutTerms = [...raw.matchAll(/(\d+)\s*x\s*(\d+)-costs?/gi)];
  if (cashoutTerms.length > 0) {
    const weighted = cashoutTerms.reduce(
      (sum, m) => sum + Number(m[1]) * Number(m[2]),
      0
    );
    return [weighted];
  }
  const matches = raw.match(/\d[\d,]*(?:\.\d+)?/g);
  if (!matches) return [];
  return matches.map((m) => Number(m.replace(/,/g, ''))).filter((n) => Number.isFinite(n));
}

export function computeChangeDirection(
  statLabelEn: string,
  before: string,
  after: string
): PatchChangeDirection {
  if (!before || !after) {
    const combined = `${statLabelEn}`.toLowerCase();
    if (/\b(lowered|reduced|nerf)\b/.test(combined)) return 'nerf';
    if (/\b(increased|buff|raised)\b/.test(combined)) return 'buff';
    return 'adjust';
  }

  const bNums = parseLeadingNumbers(before);
  const aNums = parseLeadingNumbers(after);
  if (bNums.length === 0 || aNums.length === 0) return 'adjust';

  let ups = 0;
  let downs = 0;
  const len = Math.min(bNums.length, aNums.length);
  for (let i = 0; i < len; i++) {
    if (aNums[i] > bNums[i]) ups++;
    else if (aNums[i] < bNums[i]) downs++;
  }
  if (ups === 0 && downs === 0) return 'adjust';
  if (ups > 0 && downs > 0) return 'adjust';

  const label = statLabelEn.toLowerCase();
  const isManaLowerBetter =
    /\bmana\b/.test(label) && !/\bmana\s*(regen|reduction|restore|refund|gain)\b/.test(label);
  const inverted =
    /\b(fame needed|required|requirement|cooldown|cost)\b/.test(label) ||
    /^double up:\s*damage mitigated/i.test(label) ||
    isManaLowerBetter;

  const isHigher = ups > 0;
  return inverted ? (isHigher ? 'nerf' : 'buff') : isHigher ? 'buff' : 'nerf';
}

function parseDateHeadingToIso(heading: string, defaultYear: number): string | null {
  const clean = decodeHtmlEntities(heading).toLowerCase();
  const match = /\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{1,2})(?:st|nd|rd|th)?\b/i.exec(
    clean
  );
  if (!match) return null;
  const mm = MONTH_MAP[match[1].toLowerCase()];
  const dd = match[2].padStart(2, '0');
  return mm ? `${defaultYear}-${mm}-${dd}` : null;
}

function extractPublishedDateFromHtml(html: string): string {
  const isoMatch =
    /"datePublished"\s*:\s*"(\d{4}-\d{2}-\d{2})/i.exec(html) ??
    /<time[^>]*datetime="(\d{4}-\d{2}-\d{2})/i.exec(html);
  if (isoMatch) return isoMatch[1];
  return '2026-12-01';
}

interface ParsedLiNode {
  ownText: string;
  children: ParsedLiNode[];
}

function parseUlList(ulHtml: string): ParsedLiNode[] {
  const nodes: ParsedLiNode[] = [];
  let i = 0;
  const lower = ulHtml.toLowerCase();

  while (i < ulHtml.length) {
    const liStart = lower.indexOf('<li', i);
    if (liStart < 0) break;
    const tagEnd = ulHtml.indexOf('>', liStart);
    if (tagEnd < 0) break;

    let depth = 1;
    let pos = tagEnd + 1;
    while (pos < ulHtml.length && depth > 0) {
      const nextOpen = lower.indexOf('<li', pos);
      const nextClose = lower.indexOf('</li>', pos);
      if (nextClose < 0) {
        pos = ulHtml.length;
        break;
      }
      if (nextOpen >= 0 && nextOpen < nextClose && /[\s>]/.test(ulHtml[nextOpen + 3] || '>')) {
        depth++;
        pos = nextOpen + 3;
      } else {
        depth--;
        if (depth === 0) {
          const inner = ulHtml.slice(tagEnd + 1, nextClose);
          nodes.push(parseLiInner(inner));
          pos = nextClose + 5;
          break;
        }
        pos = nextClose + 5;
      }
    }
    i = pos;
  }

  return nodes;
}

function parseLiInner(innerHtml: string): ParsedLiNode {
  const lower = innerHtml.toLowerCase();
  const firstUl = lower.indexOf('<ul');
  if (firstUl < 0) {
    return { ownText: stripTags(innerHtml), children: [] };
  }
  const ownText = stripTags(innerHtml.slice(0, firstUl));
  const rest = innerHtml.slice(firstUl);

  // Extract direct child <ul> blocks
  const children: ParsedLiNode[] = [];
  let pos = 0;
  const restLower = rest.toLowerCase();
  while (pos < rest.length) {
    const ulOpen = restLower.indexOf('<ul', pos);
    if (ulOpen < 0) break;
    let depth = 1;
    let scan = rest.indexOf('>', ulOpen) + 1;
    while (scan < rest.length && depth > 0) {
      const nextO = restLower.indexOf('<ul', scan);
      const nextC = restLower.indexOf('</ul>', scan);
      if (nextC < 0) {
        scan = rest.length;
        break;
      }
      if (nextO >= 0 && nextO < nextC) {
        depth++;
        scan = nextO + 3;
      } else {
        depth--;
        if (depth === 0) {
          children.push(...parseUlList(rest.slice(ulOpen, nextC + 5)));
          scan = nextC + 5;
          break;
        }
        scan = nextC + 5;
      }
    }
    pos = scan;
  }

  return { ownText, children };
}

function extractTopLevelUls(sectionHtml: string): string[] {
  const uls: string[] = [];
  const lower = sectionHtml.toLowerCase();
  let pos = 0;
  while (pos < sectionHtml.length) {
    const start = lower.indexOf('<ul', pos);
    if (start < 0) break;
    const tagEnd = sectionHtml.indexOf('>', start);
    if (tagEnd < 0) break;
    let depth = 1;
    let scan = tagEnd + 1;
    while (scan < sectionHtml.length && depth > 0) {
      const nextO = lower.indexOf('<ul', scan);
      const nextC = lower.indexOf('</ul>', scan);
      if (nextC < 0) {
        scan = sectionHtml.length;
        break;
      }
      if (nextO >= 0 && nextO < nextC) {
        depth++;
        scan = nextO + 3;
      } else {
        depth--;
        if (depth === 0) {
          uls.push(sectionHtml.slice(start, nextC + 5));
          scan = nextC + 5;
          break;
        }
        scan = nextC + 5;
      }
    }
    pos = scan;
  }
  return uls;
}

function resolveEntityName(rawName: string): EntityLookupEntry | undefined {
  const norm = normalizeNameKey(rawName);
  return ENTITY_NAME_LOOKUP.byNormalized.get(norm);
}

function splitFlatEntityLine(line: string): {
  entityNameEn: string;
  statLabelEn: string;
  before: string;
  after: string;
} | null {
  const arrowParts = line.split('→');
  if (arrowParts.length !== 2) return null;
  const leftSide = arrowParts[0].trim();
  const after = arrowParts[1].trim();

  const colonIdx = leftSide.lastIndexOf(':');
  if (colonIdx < 0) return null;
  const prefix = leftSide.slice(0, colonIdx).trim();
  const before = leftSide.slice(colonIdx + 1).trim();

  // Check if prefix itself has "Entity: Stat"
  const innerColon = prefix.indexOf(':');
  if (innerColon > 0) {
    const candidateEntity = prefix.slice(0, innerColon).trim();
    const stat = prefix.slice(innerColon + 1).trim();
    if (resolveEntityName(candidateEntity)) {
      return { entityNameEn: candidateEntity, statLabelEn: stat, before, after };
    }
  }

  // Match longest known entity name at start of prefix
  const normPrefix = normalizeNameKey(prefix);
  for (const name of ENTITY_NAME_LOOKUP.sortedNamesDesc) {
    if (
      normPrefix === name ||
      normPrefix.startsWith(`${name} `)
    ) {
      const entityNameEn = prefix.slice(0, name.length).trim();
      const statLabelEn = prefix.slice(name.length).trim();
      return {
        entityNameEn: ENTITY_NAME_LOOKUP.byNormalized.get(name)?.nameEn || entityNameEn,
        statLabelEn: statLabelEn || 'Change',
        before,
        after,
      };
    }
  }

  return { entityNameEn: prefix, statLabelEn: '', before, after };
}

function headingMeta(headingText: string): {
  kind: 'balance' | 'bugfix' | 'skip';
  category?: PatchChangeCategory;
  unitCost?: number;
} {
  const clean = headingText.trim().toUpperCase();
  if (clean === 'BUG FIXES') return { kind: 'bugfix' };
  if (clean === 'KNOWN ISSUES') return { kind: 'skip' };
  if (clean === 'TRAITS') return { kind: 'balance', category: 'trait' };
  if (clean === 'AUGMENTS') return { kind: 'balance', category: 'augment' };
  if (clean === 'ITEMS') return { kind: 'balance', category: 'item' };
  if (clean === 'BALANCE CHANGES') return { kind: 'balance' };
  const costMatch = /^(\d+)-COST(?:\s*\+)?\s*UNITS?$/.exec(clean);
  if (costMatch) {
    return { kind: 'balance', category: 'champion', unitCost: Number(costMatch[1]) };
  }
  return { kind: 'skip' };
}

function parseRichTextSections(
  richHtml: string,
  releaseLabel: string,
  unmappedEntities: Set<string>,
  unknownLabels: Set<string>
): { changes: PatchChange[]; bugFixCount: number } {
  const changes: PatchChange[] = [];
  let bugFixCount = 0;

  // Split by <h2>...</h2> headings
  const headingMatches = [...richHtml.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)];
  const usedIds = new Map<string, number>();

  const makeUniqueId = (baseId: string): string => {
    const count = (usedIds.get(baseId) ?? 0) + 1;
    usedIds.set(baseId, count);
    return count === 1 ? baseId : `${baseId}-${count}`;
  };

  for (let idx = 0; idx < headingMatches.length; idx++) {
    const hMatch = headingMatches[idx];
    const hText = stripTags(hMatch[1]);
    const meta = headingMeta(hText);
    if (meta.kind === 'skip') continue;

    const startIdx = (hMatch.index ?? 0) + hMatch[0].length;
    const endIdx =
      idx + 1 < headingMatches.length
        ? headingMatches[idx + 1].index ?? richHtml.length
        : richHtml.length;
    const sectionHtml = richHtml.slice(startIdx, endIdx);
    const uls = extractTopLevelUls(sectionHtml);

    if (meta.kind === 'bugfix') {
      for (const ul of uls) {
        bugFixCount += parseUlList(ul).length;
      }
      continue;
    }

    const pushLeafChange = (
      entityNameEn: string,
      statLabelEn: string,
      before: string,
      after: string,
      isDisplayOnly = false
    ) => {
      const entity = resolveEntityName(entityNameEn);
      if (!entity) {
        unmappedEntities.add(entityNameEn);
      }
      const category = meta.category ?? entity?.category ?? 'champion';
      const unitCost = meta.unitCost ?? entity?.cost;
      const entityId = entity?.id ?? null;
      const statVi = translateStatLabelVi(statLabelEn, unknownLabels);
      const id = makeUniqueId(
        `${releaseLabel}:${entityId ?? 'system'}:${slugify(statLabelEn)}`
      );

      changes.push({
        id,
        category,
        entityId,
        entityNameEn: entity?.nameEn || entityNameEn,
        statLabelEn,
        statLabelVi: statVi,
        before,
        after,
        direction: computeChangeDirection(statLabelEn, before, after),
        ...(unitCost !== undefined ? { unitCost } : {}),
        applyStatus: isDisplayOnly ? 'display-only' : 'manual',
      });
    };

    for (const ul of uls) {
      const items = parseUlList(ul);
      for (const item of items) {
        if (item.children.length > 0) {
          // Nested format: outer li is entity name
          const entityNameEn = item.ownText;
          for (const child of item.children) {
            if (child.children.length > 0) {
              // 3rd level (e.g. "Double Up Requirements" inside Heartsteel Prismatic Tour)
              const subPrefix = /double up/i.test(child.ownText)
                ? 'Double Up'
                : child.ownText;
              for (const grandChild of child.children) {
                const arrow = grandChild.ownText.split('→');
                if (arrow.length !== 2) continue;
                const colonIdx = arrow[0].lastIndexOf(':');
                if (colonIdx < 0) continue;
                const statLabelEn = `${subPrefix}: ${arrow[0].slice(0, colonIdx).trim()}`;
                const before = arrow[0].slice(colonIdx + 1).trim();
                const after = arrow[1].trim();
                pushLeafChange(entityNameEn, statLabelEn, before, after, true);
              }
            } else {
              const arrow = child.ownText.split('→');
              if (arrow.length !== 2) continue;
              const colonIdx = arrow[0].lastIndexOf(':');
              if (colonIdx < 0) continue;
              const statLabelEn = arrow[0].slice(0, colonIdx).trim();
              const before = arrow[0].slice(colonIdx + 1).trim();
              const after = arrow[1].trim();
              pushLeafChange(entityNameEn, statLabelEn, before, after, false);
            }
          }
        } else {
          // Flat format: either "Collab: ..." system note or "Entity[:] Stat: before → after"
          const line = item.ownText;
          if (!line) continue;
          if (!line.includes('→')) {
            const colonIdx = line.indexOf(':');
            const entityNameEn = colonIdx > 0 ? line.slice(0, colonIdx).trim() : 'System';
            const statLabelEn = colonIdx > 0 ? line.slice(colonIdx + 1).trim() : line;
            const statVi = translateStatLabelVi(statLabelEn, unknownLabels);
            const id = makeUniqueId(`${releaseLabel}:system:${slugify(statLabelEn)}`);
            changes.push({
              id,
              category: 'system',
              entityId: null,
              entityNameEn,
              statLabelEn,
              statLabelVi: statVi,
              before: '',
              after: '',
              direction: computeChangeDirection(statLabelEn, '', ''),
              applyStatus: 'display-only',
            });
            continue;
          }

          const split = splitFlatEntityLine(line);
          if (!split) continue;
          pushLeafChange(
            split.entityNameEn,
            split.statLabelEn,
            split.before,
            split.after,
            false
          );
        }
      }
    }
  }

  return { changes, bugFixCount };
}

export interface ParsedPatchArticleResult {
  releases: PatchRelease[];
  unmappedEntities: string[];
  unknownStatLabels: string[];
}

export function parsePatchArticleHtml(
  html: string,
  basePatch: string,
  sourceUrl: string
): ParsedPatchArticleResult {
  const unmappedEntities = new Set<string>();
  const unknownLabels = new Set<string>();

  const mainPublishedDate = extractPublishedDateFromHtml(html);
  const year = Number(mainPublishedDate.slice(0, 4)) || 2026;

  // Locate MID-PATCH UPDATES section if present
  const midSectionMatch = /<section[^>]*id="MID-PATCH UPDATES"[^>]*>([\s\S]*?)<\/section>/i.exec(
    html
  );
  const preMidHtml = midSectionMatch ? html.slice(0, midSectionMatch.index) : html;

  // Base release (for 19.2+, parse main article balance sections; for 19.1 set launch, changes is [])
  const mainRichBlocks = [...preMidHtml.matchAll(/data-testid="rich-text-html"[^>]*>([\s\S]*?)<\/div><\/div><\/div>/gi)];
  let baseChanges: PatchChange[] = [];
  let baseBugFixCount = 0;
  for (const blk of mainRichBlocks) {
    const parsed = parseRichTextSections(blk[1], basePatch, unmappedEntities, unknownLabels);
    baseChanges = baseChanges.concat(parsed.changes);
    baseBugFixCount += parsed.bugFixCount;
  }

  const releases: PatchRelease[] = [
    {
      label: basePatch,
      basePatch,
      publishedDate: mainPublishedDate,
      sourceUrl,
      changes: baseChanges,
      bugFixCount: baseBugFixCount,
    },
  ];

  if (midSectionMatch) {
    const midHtml = midSectionMatch[1];
    const changeBlocks = midHtml.split(/<div[^>]*data-testid="character-change-\d+"[^>]*>/i).slice(1);

    interface RawMidBlock {
      publishedDate: string;
      richHtml: string;
    }

    const rawMidBlocks: RawMidBlock[] = [];
    for (const block of changeBlocks) {
      const titleMatch = /data-testid="character-ability-title"[^>]*>([\s\S]*?)<\/p>/i.exec(block);
      const isoDate = titleMatch ? parseDateHeadingToIso(stripTags(titleMatch[1]), year) : null;
      const richIdx = block.indexOf('data-testid="rich-text-html"');
      if (!isoDate || richIdx < 0) continue;
      const richStart = block.indexOf('>', richIdx) + 1;
      rawMidBlocks.push({
        publishedDate: isoDate,
        richHtml: block.slice(richStart),
      });
    }

    // Walk mid-patch dates oldest -> newest so letter suffixes (B, C, D...) assign chronologically
    rawMidBlocks.sort((a, b) => a.publishedDate.localeCompare(b.publishedDate));

    let letterCode = 'B'.charCodeAt(0);
    for (const blk of rawMidBlocks) {
      // Probe without mutating sets first? We assign tentative label, then re-key if needed.
      const tentativeLabel =
        LABEL_OVERRIDES[blk.publishedDate] ?? `${basePatch}${String.fromCharCode(letterCode)}`;
      const parsed = parseRichTextSections(
        blk.richHtml,
        tentativeLabel,
        unmappedEntities,
        unknownLabels
      );

      if (parsed.changes.length === 0) {
        // Bug-fix-only date: no letter assigned; fold bugFixCount into previous release
        const prev = releases[releases.length - 1];
        if (prev) {
          prev.bugFixCount += parsed.bugFixCount;
        }
        continue;
      }

      if (!LABEL_OVERRIDES[blk.publishedDate]) {
        letterCode++;
      }

      releases.push({
        label: tentativeLabel,
        basePatch,
        publishedDate: blk.publishedDate,
        sourceUrl: `${sourceUrl}#MID-PATCH%20UPDATES`,
        changes: parsed.changes,
        bugFixCount: parsed.bugFixCount,
      });
    }
  }

  return {
    releases,
    unmappedEntities: Array.from(unmappedEntities),
    unknownStatLabels: Array.from(unknownLabels),
  };
}

export function buildPatchReleaseFile(
  articles: Array<{ html: string; basePatch: string; sourceUrl: string }>
): ParsedPatchArticleResult & { file: PatchReleaseFile } {
  const allReleases: PatchRelease[] = [];
  const allUnmapped = new Set<string>();
  const allUnknownLabels = new Set<string>();

  for (const art of articles) {
    const parsed = parsePatchArticleHtml(art.html, art.basePatch, art.sourceUrl);
    allReleases.push(...parsed.releases);
    for (const u of parsed.unmappedEntities) allUnmapped.add(u);
    for (const l of parsed.unknownStatLabels) allUnknownLabels.add(l);
  }

  const currentLabel =
    allReleases.length > 0 ? allReleases[allReleases.length - 1].label : '19.1';

  return {
    file: {
      setId: 'TFT19',
      currentLabel,
      releases: allReleases,
    },
    releases: allReleases,
    unmappedEntities: Array.from(allUnmapped),
    unknownStatLabels: Array.from(allUnknownLabels),
  };
}
