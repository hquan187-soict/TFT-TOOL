'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { StaticEntity, MetaComp } from '@/types/tft';
import {
  TFT_BASE_COMPONENTS,
  COMPONENT_NAME_TO_ID,
  TFT_STANDARD_ITEMS,
  TFT_EMBLEM_ITEMS,
  TFT_ARTIFACT_ITEMS,
  TFT_SPECIAL_ITEMS,
  resolveItem,
} from '@/lib/items';
import {
  buildDynamicItemRecipes,
  normalizeItemKey,
} from '@/lib/adapters/item-resolver';
import { SET19_EMBLEMS, SET19_REWORKED_ITEMS } from '@/lib/adapters/set19-ground-truth';
import { isUnlockableChampion } from '@/lib/adapters/set-mechanic';
import { usePreferences } from '@/context/PreferencesContext';
import { getCostBorderColor } from '@/lib/utils';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import {
  Search,
  X,
  Puzzle,
  Sword,
  Shield,
  Wrench,
  Sparkles,
  Layers,
  Grid3X3,
} from 'lucide-react';

interface ItemCodexTabProps {
  staticItems: StaticEntity[];
  champions: StaticEntity[];
  metaComps: MetaComp[];
  activeSetId?: string;
  initialSearch?: string;
  onInspectChampion: (championId: string) => void;
}

export type CodexItemGroup =
  | 'all'
  | 'component'
  | 'combined'
  | 'emblem'
  | 'artifact'
  | 'special';

export interface UnifiedCodexItem {
  id: string;
  name: string;
  nameEn?: string;
  iconUrl: string;
  group: Exclude<CodexItemGroup, 'all'>;
  subLabelVi: string;
  subLabelEn: string;
  recipe?: [string, string];
  recipeEn?: [string, string];
  statPills: string[];
  statPillsEn: string[];
  effectVi: string;
  effectEn: string;
}

interface MatrixCellResult {
  id: string;
  normKey: string;
  nameVi: string;
  nameEn: string;
  iconUrl: string;
  isEmblemOrTactician: boolean;
  isReworkedM19: boolean;
}

const REWORKED_M19_KEYS = new Set<string>([
  'crownguard',
  'rabadonsdeathcap',
  'bluebuff',
]);

const COMPONENT_BONUS_BY_NAME: Record<string, string> = {
  'Kiếm B.F': '+10% SMCK',
  'Cung Gỗ': '+10% Tốc Đánh',
  'Gậy Quá Khổ': '+10 SMPT',
  'Nước Mắt Nữ Thần': '+15 Năng Lượng',
  'Giáp Lưới': '+20 Giáp',
  'Áo Choàng Bạc': '+20 Kháng Phép',
  'Đai Khổng Lồ': '+150 Máu',
  'Găng Đấu Tập': '+20% Chí Mạng',
};

const COMPONENT_EN_BY_ID: Record<
  string,
  { nameEn: string; shortEn: string; statEn: string; descEn: string }
> = {
  BFSword: {
    nameEn: 'B.F. Sword',
    shortEn: 'B.F. Sword',
    statEn: '+10% AD',
    descEn: '+10% Attack Damage. Core component for physical damage items.',
  },
  RecurveBow: {
    nameEn: 'Recurve Bow',
    shortEn: 'Recurve Bow',
    statEn: '+10% AS',
    descEn: '+10% Attack Speed. Core component for attack speed and armor shred items.',
  },
  NeedlesslyLargeRod: {
    nameEn: 'Needlessly Large Rod',
    shortEn: 'Large Rod',
    statEn: '+10 AP',
    descEn: '+10 Ability Power. Core component for caster items.',
  },
  TearOfTheGoddess: {
    nameEn: 'Tear of the Goddess',
    shortEn: 'Tear',
    statEn: '+15 Mana',
    descEn: '+15 Starting Mana. Helps units cast their first ability earlier.',
  },
  ChainVest: {
    nameEn: 'Chain Vest',
    shortEn: 'Chain Vest',
    statEn: '+20 Armor',
    descEn: '+20 Armor. Reduces physical damage taken on frontline tanks.',
  },
  NegatronCloak: {
    nameEn: 'Negatron Cloak',
    shortEn: 'Negatron',
    statEn: '+20 MR',
    descEn: '+20 Magic Resist. Reduces magic damage and builds utility resist items.',
  },
  GiantsBelt: {
    nameEn: "Giant's Belt",
    shortEn: "Giant's Belt",
    statEn: '+150 Health',
    descEn: '+150 Max Health. Core durability and Wound/Burn component.',
  },
  SparringGloves: {
    nameEn: 'Sparring Gloves',
    shortEn: 'Gloves',
    statEn: '+20% Crit',
    descEn: '+20% Critical Strike Chance. Unlocks spell and attack crit scaling.',
  },
  Spatula: {
    nameEn: 'Spatula',
    shortEn: 'Spatula',
    statEn: 'Origin Emblem',
    descEn: 'Combine with 8 base components for Band Emblems or Tactician items.',
  },
  FryingPan: {
    nameEn: 'Frying Pan',
    shortEn: 'Frying Pan',
    statEn: 'Class Emblem',
    descEn: 'Combine with 8 base components for Class Emblems or Tactician items.',
  },
};

const COMPONENT_NAME_VI_TO_EN: Record<string, string> = {
  'Kiếm B.F': 'B.F. Sword',
  'Cung Gỗ': 'Recurve Bow',
  'Gậy Quá Khổ': 'Needlessly Large Rod',
  'Nước Mắt Nữ Thần': 'Tear of the Goddess',
  'Giáp Lưới': 'Chain Vest',
  'Áo Choàng Bạc': 'Negatron Cloak',
  'Đai Khổng Lồ': "Giant's Belt",
  'Găng Đấu Tập': 'Sparring Gloves',
  'Xẻng Vàng': 'Spatula',
  'Chảo Vàng': 'Frying Pan',
};

const COMPONENT_BONUS_EN_BY_VI: Record<string, string> = {
  'Kiếm B.F': '+10% AD',
  'Cung Gỗ': '+10% AS',
  'Gậy Quá Khổ': '+10 AP',
  'Nước Mắt Nữ Thần': '+15 Mana',
  'Giáp Lưới': '+20 Armor',
  'Áo Choàng Bạc': '+20 MR',
  'Đai Khổng Lồ': '+150 Health',
  'Găng Đấu Tập': '+20% Crit',
};

const ITEM_EN_FALLBACK_BY_KEY: Record<string, { nameEn: string; descEn: string }> = {
  infinityedge: {
    nameEn: 'Infinity Edge',
    descEn: '+35% AD, +35% Crit Chance. Abilities can critically strike.',
  },
  lastwhisper: {
    nameEn: 'Last Whisper',
    descEn: '+15% AD, +20% AS, +20% Crit Chance. Attacks Sunder 30% Armor.',
  },
  bloodthirster: {
    nameEn: 'Bloodthirster',
    descEn: '+20% AD, +20 MR, +20% Omnivamp. Gain a 25% max Health shield below 40% Health.',
  },
  madredsbloodrazor: {
    nameEn: 'Giant Slayer',
    descEn: '+30% AD, +10% AS, +20 AP. Deal 25% bonus damage to enemies over 1750 Health.',
  },
  deathblade: {
    nameEn: 'Deathblade',
    descEn: '+50% AD, +8% Damage Amp.',
  },
  guardianangel: {
    nameEn: 'Edge of Night',
    descEn: 'At 60% Health, shed negative effects and become briefly untargetable.',
  },
  steraksgage: {
    nameEn: "Sterak's Gage",
    descEn: '+15% AD, +200 Health. Below 60% Health, gain 35% AD and a shield.',
  },
  spearofshojin: {
    nameEn: 'Spear of Shojin',
    descEn: '+20% AD, +20 AP, +15 Mana. Attacks restore 5 additional Mana.',
  },
  bluebuff: {
    nameEn: 'Blue Buff',
    descEn: SET19_REWORKED_ITEMS.TFT_Item_BlueBuff.descriptionEn,
  },
  jeweledgauntlet: {
    nameEn: 'Jeweled Gauntlet',
    descEn: '+35 AP, +35% Crit Chance. Abilities can critically strike.',
  },
  rabadonsdeathcap: {
    nameEn: "Rabadon's Deathcap",
    descEn: SET19_REWORKED_ITEMS.TFT_Item_RabadonsDeathcap.descriptionEn,
  },
  archangelsstaff: {
    nameEn: "Archangel's Staff",
    descEn: '+20 AP, +15 Mana. Gain 30 AP every 5 seconds in combat.',
  },
  leviathan: {
    nameEn: "Nashor's Tooth",
    descEn: '+30 AP, +10% AS, +150 Health. After casting, gain 40% Attack Speed for 5s.',
  },
  morellonomicon: {
    nameEn: 'Morellonomicon',
    descEn: '+25 AP, +150 Health, +10% AS. Abilities Burn 1% max Health/s and apply Wound.',
  },
  guinsoosrageblade: {
    nameEn: "Guinsoo's Rageblade",
    descEn: '+10% AS, +10 AP. Attacks grant 5% stacking Attack Speed indefinitely.',
  },
  unstableconcoction: {
    nameEn: 'Hand of Justice',
    descEn: '+15 Mana, +20% Crit Chance. Gain 15% Omnivamp or +15% AD/AP.',
  },
  titansresolve: {
    nameEn: "Titan's Resolve",
    descEn: '+10% AS, +20 Armor. Attacks or taking damage grant 2% AD/AP up to 25 stacks.',
  },
  rapidfirecannon: {
    nameEn: 'Red Buff',
    descEn: '+40% AS, +6% Damage Amp. Attacks Burn 1% max Health and apply 33% Wound.',
  },
  warmogsarmor: {
    nameEn: "Warmog's Armor",
    descEn: '+600 Health, +12% Max Health.',
  },
  dragonsclaw: {
    nameEn: "Dragon's Claw",
    descEn: '+75 MR. Regenerate 5% max Health every 2 seconds.',
  },
  bramblevest: {
    nameEn: 'Bramble Vest',
    descEn: '+70 Armor. Reduce attack damage taken by 8% and reflect magic damage when struck.',
  },
  gargoylestoneplate: {
    nameEn: 'Gargoyle Stoneplate',
    descEn: '+30 Armor, +30 MR, +100 Health. Gain +10 Armor & MR per enemy targeting the holder.',
  },
  nightharvester: {
    nameEn: 'Steadfast Heart',
    descEn: '+250 Health, +20 Armor, +20% Crit. Reduce damage taken by 8% (15% below 50% Health).',
  },
  frozenheart: {
    nameEn: "Protector's Vow",
    descEn: '+20 Armor, +30 Mana. Below 40% Health, gain a shield and grant 20 Armor/MR to nearby allies.',
  },
  crownguard: {
    nameEn: 'Crownguard',
    descEn: SET19_REWORKED_ITEMS.TFT_Item_Crownguard.descriptionEn,
  },
  redemption: {
    nameEn: 'Spirit Visage',
    descEn: '+300 Health. Restore 2% missing Health every second.',
  },
  ionicspark: {
    nameEn: 'Ionic Spark',
    descEn: '+15 AP, +25 MR, +150 Health. Shreds 30% MR of enemies within 2 hexes.',
  },
  quicksilver: {
    nameEn: 'Quicksilver',
    descEn: '+30 MR, +20% Crit Chance. Crowd control immunity for the first 14s of combat.',
  },
  redbuff: {
    nameEn: 'Sunfire Cape',
    descEn: '+20 Armor, +150 Health. Every 2s, Burn an enemy within 2 hexes for true damage.',
  },
  spectralgauntlet: {
    nameEn: 'Evenshroud',
    descEn: '+150 Health, +20 MR. Sunder 30% Armor of enemies within 2 hexes.',
  },
  adaptivehelm: {
    nameEn: 'Adaptive Helm',
    descEn: '+15 Mana, +20 MR, +15 AP. Frontline gains Armor/MR; backline gains AP.',
  },
  hextechgunblade: {
    nameEn: 'Hextech Gunblade',
    descEn: '+10% AD, +10 AP. Gain 22% Omnivamp and heal the lowest-Health ally.',
  },
  powergauntlet: {
    nameEn: "Striker's Flail",
    descEn: '+150 Health, +20% Crit, +10 AP, +10% AS. Hitting shielded enemies grants +25% Damage Amp.',
  },
  thiefsgloves: {
    nameEn: "Thief's Gloves",
    descEn: '+150 Health, +20% Crit Chance. Equip 2 random temporary items each round.',
  },
  runaanshurricane: {
    nameEn: "Kraken's Fury",
    descEn: '+10% AD, +10% AS, +20 MR. Attacks grant 3.5% stacking AD (max 15) and +15% AS at full stacks.',
  },
  statikkshiv: {
    nameEn: 'Void Staff',
    descEn: '+35 AP, +15% AS. Attacks and abilities Shred 30% MR for 5 seconds.',
  },
  forceofnature: {
    nameEn: "Tactician's Crown",
    descEn: 'Increases your maximum team size by +1.',
  },
  tacticiansring: {
    nameEn: "Tactician's Cape",
    descEn: '+1 team size. 10% chance to drop 1 gold after each round.',
  },
  tacticiansscepter: {
    nameEn: "Tactician's Shield",
    descEn: '+1 team size. Your team gains +10% maximum Health.',
  },
  ornnmuramana: {
    nameEn: 'Manazane',
    descEn: '+15% AD, +15% AS, +15 Mana. After first cast, restore 120 Mana over 5 seconds.',
  },
  ornninfinityforce: {
    nameEn: 'Trinity Force',
    descEn: '+25% AD, +25 AP, +25% AS, +25 Armor, +25 MR, +250 Health, +25 Mana.',
  },
  ornnzhonyasparadox: {
    nameEn: "Zhonya's Paradox",
    descEn: '+45 AP, +30 Armor, +30 MR. At 40% Health, enter stasis for 3s.',
  },
  ornntrickstersglass: {
    nameEn: "Trickster's Glass",
    descEn: '+15 Armor, +15 MR, +15% AS, +15% Crit. Summon a clone with 70% max Health.',
  },
  ornneternalwinter: {
    nameEn: 'Eternal Winter',
    descEn: '+200 Health, +20 Armor, +20 MR. Attackers are Chilled by 20% AS and Frozen after 7 hits.',
  },
  ornnhullbreaker: {
    nameEn: 'Hullcrusher',
    descEn: '+30% AS, +35 Armor, +35 MR. If no adjacent allies at combat start, gain +550 Health.',
  },
  artifactstatikkshiv: {
    nameEn: 'Statikk Shiv (Artifact)',
    descEn: '+30% AS, +30 AP. Attacks launch chain lightning across 4 enemies.',
  },
  artifactwitheringrelic: {
    nameEn: 'Withering Relic',
    descEn: '+250 Health, +25 AP. Damage dealt applies Burn and Wound.',
  },
  artifacttheindomitable: {
    nameEn: 'The Indomitable',
    descEn: '+400 Health, +30 Armor, +30 MR. Crowd control immunity for the first 10 seconds.',
  },
  artifactinnervatinglocket: {
    nameEn: 'Innervating Locket',
    descEn: '+150 Health, +15 Mana. On cast, heal 2% max Health and restore Mana.',
  },
  supportlocket: {
    nameEn: 'Locket of the Iron Solari',
    descEn: '+250 Health. Combat start: Shield the holder and allies within 2 hexes for 15 seconds.',
  },
  supportzzrotportal: {
    nameEn: "Zz'Rot Portal",
    descEn: '+150 Health, +15% AS. On death, summon a Voidspawn that taunts nearby foes.',
  },
  supportchalice: {
    nameEn: 'Chalice of Power',
    descEn: '+200 Health, +20 Mana. Combat start: Grant 30 AP to the holder and 2 adjacent allies.',
  },
  supportzephyr: {
    nameEn: 'Zephyr',
    descEn: '+150 Health, +15% AS. Combat start: Banish the opposite-hex enemy for 5 seconds.',
  },
  supportzekesherald: {
    nameEn: "Zeke's Herald",
    descEn: '+150 Health, +15% AD. Grant 30% Attack Speed to the holder and 2 adjacent allies.',
  },
  supportaegisofthelegion: {
    nameEn: 'Aegis of the Legion',
    descEn: '+250 Health. Combat start: Grant 30 Armor and MR to all allies in the same row.',
  },
  infinityedgeradiant: {
    nameEn: 'Zenith Edge (Radiant)',
    descEn: '+65% AD, +75% Crit Chance. Abilities can crit and gain +10% Crit Damage.',
  },
  rabadonsdeathcapradiant: {
    nameEn: "Rabadon's Ascended Deathcap",
    descEn: '+90 AP, +50% Magic Damage Amplification.',
  },
  warmogsarmorradiant: {
    nameEn: "Warmog's Pride (Radiant)",
    descEn: '+1200 Health, +20% Max Health. Regenerate 1% max Health per second.',
  },
  bluebuffradiant: {
    nameEn: 'Blue Blessing (Radiant)',
    descEn: '+40 Mana, +30% AD, +30 AP. Reduce max Mana by 10 and gain 20% Damage Amp.',
  },
  bloodthirsterradiant: {
    nameEn: 'Blessed Bloodthirster',
    descEn: '+40% AD, +40 MR, +40% Omnivamp. Gain a 40% max Health shield.',
  },
  spearofshojinradiant: {
    nameEn: 'Spear of Hirana (Radiant)',
    descEn: '+35% AD, +35 AP, +20 Mana. Attacks restore 10 additional Mana.',
  },
  guinsoosragebladeradiant: {
    nameEn: "Guinsoo's Reckoning (Radiant)",
    descEn: '+20% AS, +20 AP. Attacks grant +10% stacking Attack Speed indefinitely.',
  },
};

const EMBLEM_EN_BY_ID = new Map(
  SET19_EMBLEMS.map((e) => [e.id.toLowerCase(), e])
);

function parseStatsAndEffect(
  rawDescription?: string,
  fallbackText: string = 'Trang bị chiến thuật trong Đấu Trường Chân Lý.'
): {
  statPills: string[];
  effect: string;
} {
  if (!rawDescription) {
    return { statPills: [], effect: fallbackText };
  }

  const text = rawDescription.trim();
  const dotIdx = text.indexOf('.');

  if (text.startsWith('+') && dotIdx > 0) {
    const firstSentence = text.slice(0, dotIdx).trim();
    const rest = text.slice(dotIdx + 1).trim();
    const parts = firstSentence
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.startsWith('+'));

    if (parts.length > 0) {
      return {
        statPills: parts,
        effect: rest || firstSentence,
      };
    }
  }

  return { statPills: [], effect: text };
}

const VI_DIACRITIC_RE =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

const VI_STAT_REPLACEMENTS: Array<[RegExp, string]> = [
  [/Khuếch đại sát thương phép thuật/gi, 'Magic Damage Amp'],
  [/Khuếch đại sát thương/gi, 'Damage Amp'],
  [/Hút máu toàn phần/gi, 'Omnivamp'],
  [/Tỉ lệ Chí mạng/gi, 'Crit Chance'],
  [/Chí mạng/gi, 'Crit Chance'],
  [/Tốc độ đánh/gi, 'AS'],
  [/Tốc đánh/gi, 'AS'],
  [/Hồi năng lượng/gi, 'Mana Regen'],
  [/Năng lượng/gi, 'Mana'],
  [/Máu tối đa/gi, 'Max Health'],
  [/Máu/gi, 'Health'],
  [/Kháng phép/gi, 'MR'],
  [/Giáp/gi, 'Armor'],
  [/SMCK/gi, 'AD'],
  [/SMPT/gi, 'AP'],
  [/quy mô đội hình/gi, 'Team Size'],
  [/Tỉ lệ Né/gi, 'Dodge'],
  [/Giảm sát thương/gi, 'Damage Reduction'],
  [/Sát thương chuẩn/gi, 'True Damage'],
  [/Khống chế/gi, 'CC'],
  [/Ấn Tộc \(Origin\)/gi, 'Origin Emblem'],
  [/Ấn Hệ \(Class\)/gi, 'Class Emblem'],
  [/Tỉ lệ/gi, 'Chance'],
];

function translateStatPillToEn(pill: string): string {
  let out = pill.trim();
  if (!out) return '';
  for (const [pattern, replacement] of VI_STAT_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  return out.replace(/\s+/g, ' ').trim();
}

function translateStatPillsToEn(pills: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of pills) {
    const translated = translateStatPillToEn(raw);
    if (!translated || VI_DIACRITIC_RE.test(translated)) continue;
    const key = translated.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(translated);
  }
  return result;
}

function resolveEnStatPills(
  parsedEnPills: string[],
  fallbackDescEn?: string,
  viPills: string[] = []
): string[] {
  if (parsedEnPills.length > 0) {
    const cleaned = translateStatPillsToEn(parsedEnPills);
    if (cleaned.length > 0) return cleaned;
  }
  if (fallbackDescEn) {
    const fallbackParsed = parseStatsAndEffect(fallbackDescEn);
    if (fallbackParsed.statPills.length > 0) {
      const cleaned = translateStatPillsToEn(fallbackParsed.statPills);
      if (cleaned.length > 0) return cleaned;
    }
  }
  if (viPills.length > 0) {
    return translateStatPillsToEn(viPills);
  }
  return [];
}

function getComponentIconUrl(compName: string): string {
  const id = COMPONENT_NAME_TO_ID[compName];
  const comp = TFT_BASE_COMPONENTS.find(
    (c) => c.id === id || c.name === compName
  );
  return comp?.iconUrl || compName;
}

function getComponentEntityId(compName: string): string {
  const id = COMPONENT_NAME_TO_ID[compName] || compName;
  return id.startsWith('TFT_Item_') ? id : `TFT_Item_${id}`;
}

function getGroupBadgeStyle(group: Exclude<CodexItemGroup, 'all'>, subLabel: string): string {
  switch (group) {
    case 'component':
      return 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-strong)]';
    case 'combined':
      return 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35';
    case 'emblem':
      return subLabel.includes('Xẻng') || subLabel.includes('Chảo') || subLabel.includes('Chiến Thuật')
        ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35'
        : 'bg-orange-500/15 text-orange-800 dark:text-orange-300 border-orange-500/35';
    case 'artifact':
      return 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/35';
    case 'special':
      return 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/35';
  }
}

export function buildUnifiedCodexItems(staticItems: StaticEntity[] = []): UnifiedCodexItem[] {
  const list: UnifiedCodexItem[] = [];
  const seenNames = new Set<string>();
  const seenIds = new Set<string>();
  const byId = new Map<string, UnifiedCodexItem>();
  const byNormKey = new Map<string, UnifiedCodexItem>();

  const staticById = new Map<string, StaticEntity>();
  const staticByNorm = new Map<string, StaticEntity>();
  for (const s of staticItems) {
    if (!s?.id) continue;
    staticById.set(s.id.toLowerCase(), s);
    const nk = normalizeItemKey(s.id);
    if (nk && !staticByNorm.has(nk)) {
      staticByNorm.set(nk, s);
    }
  }

  const extractCleanDescEn = (ent?: StaticEntity): string => {
    if (!ent) return '';
    const mech = ent.mechanics as unknown as Record<string, unknown> | undefined;
    const raw =
      typeof mech?.desc_en === 'string'
        ? mech.desc_en
        : typeof ent.stats?.descriptionEn === 'string'
        ? ent.stats.descriptionEn
        : '';
    if (!raw || /[@{}<>]|%i:|TFTUnitProperty/i.test(raw)) return '';
    return raw.trim();
  };

  const extractCleanNameEn = (ent?: StaticEntity): string | undefined => {
    if (!ent) return undefined;
    const mech = ent.mechanics as unknown as Record<string, unknown> | undefined;
    const n =
      typeof ent.name_en === 'string' && ent.name_en.trim()
        ? ent.name_en.trim()
        : typeof mech?.name_en === 'string' && mech.name_en.trim()
        ? mech.name_en.trim()
        : undefined;
    return n;
  };

  const registerItem = (item: UnifiedCodexItem) => {
    const idLower = item.id.toLowerCase();
    const normKey = normalizeItemKey(item.id);
    if (seenIds.has(idLower) || (normKey && seenIds.has(normKey))) {
      return;
    }
    seenNames.add(item.name.toLowerCase());
    seenIds.add(idLower);
    if (normKey) seenIds.add(normKey);
    byId.set(idLower, item);
    if (normKey && !byNormKey.has(normKey)) byNormKey.set(normKey, item);
    list.push(item);
  };

  // 1. 10 Base Components
  for (const comp of TFT_BASE_COMPONENTS) {
    const compEn = COMPONENT_EN_BY_ID[comp.id];
    registerItem({
      id: comp.id,
      name: comp.name,
      nameEn: compEn?.nameEn || comp.id,
      iconUrl: comp.iconUrl,
      group: 'component',
      subLabelVi: 'Mảnh Cơ Bản',
      subLabelEn: 'Base Component',
      statPills: comp.statSummary ? [comp.statSummary] : [],
      statPillsEn: compEn?.statEn ? [compEn.statEn] : [],
      effectVi: comp.description || `Mảnh trang bị thành phần (${comp.name}).`,
      effectEn: compEn?.descEn || `Base item component (${compEn?.nameEn || comp.id}).`,
    });
  }

  // 2. 36 Combined Standard Items
  for (const item of Object.values(TFT_STANDARD_ITEMS)) {
    const normKey = normalizeItemKey(item.id);
    const liveMatch = staticById.get(item.id.toLowerCase()) ?? staticByNorm.get(normKey);
    const reworked = SET19_REWORKED_ITEMS[item.id];
    const fallbackEn = ITEM_EN_FALLBACK_BY_KEY[normKey];
    const nameEn =
      reworked?.nameEn ||
      extractCleanNameEn(liveMatch) ||
      fallbackEn?.nameEn ||
      item.name;
    const rawDescEn =
      reworked?.descriptionEn ||
      extractCleanDescEn(liveMatch) ||
      fallbackEn?.descEn ||
      '';

    const { statPills, effect } = parseStatsAndEffect(item.description);
    const parsedEn = parseStatsAndEffect(
      rawDescEn,
      'Tactical completed item in Teamfight Tactics.'
    );
    const statPillsEn = resolveEnStatPills(
      parsedEn.statPills,
      reworked?.descriptionEn || fallbackEn?.descEn,
      statPills
    );
    const recipeEn: [string, string] | undefined = item.recipe
      ? [
          COMPONENT_NAME_VI_TO_EN[item.recipe[0]] || item.recipe[0],
          COMPONENT_NAME_VI_TO_EN[item.recipe[1]] || item.recipe[1],
        ]
      : undefined;

    registerItem({
      id: item.id,
      name: item.name,
      nameEn,
      iconUrl: item.icon_url,
      group: 'combined',
      subLabelVi: 'Trang Bị Ghép',
      subLabelEn: 'Crafted Item',
      recipe: item.recipe,
      recipeEn,
      statPills,
      statPillsEn,
      effectVi: effect,
      effectEn: parsedEn.effect,
    });
  }

  // 3. Craftable Set 19 Emblems & Tactician Items
  for (const [, item] of Object.entries(TFT_EMBLEM_ITEMS)) {
    const normKey = normalizeItemKey(item.id);
    const embDef = EMBLEM_EN_BY_ID.get(item.id.toLowerCase());
    const fallbackEn = ITEM_EN_FALLBACK_BY_KEY[normKey];
    const liveMatch = staticById.get(item.id.toLowerCase()) ?? staticByNorm.get(normKey);

    const isTactician =
      item.recipe &&
      (item.recipe[0] === 'Xẻng Vàng' || item.recipe[0] === 'Chảo Vàng') &&
      (item.recipe[1] === 'Xẻng Vàng' || item.recipe[1] === 'Chảo Vàng');

    const recipeEn: [string, string] | undefined = item.recipe
      ? [
          COMPONENT_NAME_VI_TO_EN[item.recipe[0]] || item.recipe[0],
          COMPONENT_NAME_VI_TO_EN[item.recipe[1]] || item.recipe[1],
        ]
      : undefined;

    const subLabelVi = isTactician
      ? 'Đồ Chiến Thuật (+1 Đội Hình)'
      : item.recipe
      ? `Ấn Ghép (${item.recipe[0]})`
      : 'Ấn Không Ghép Được';

    const subLabelEn = isTactician
      ? 'Tactician (+1 Team Size)'
      : recipeEn
      ? `Craftable Emblem (${recipeEn[0]})`
      : 'Uncraftable Emblem';

    const bonusStat =
      item.recipe && !isTactician
        ? COMPONENT_BONUS_BY_NAME[item.recipe[1]] || COMPONENT_BONUS_BY_NAME[item.recipe[0]]
        : undefined;
    const bonusStatEn =
      item.recipe && !isTactician
        ? COMPONENT_BONUS_EN_BY_VI[item.recipe[1]] || COMPONENT_BONUS_EN_BY_VI[item.recipe[0]]
        : undefined;

    const { statPills, effect } = parseStatsAndEffect(item.description);
    const rawDescEn =
      embDef?.descriptionEn ||
      extractCleanDescEn(liveMatch) ||
      fallbackEn?.descEn ||
      '';
    const parsedEn = parseStatsAndEffect(
      rawDescEn,
      'Grants an additional trait to the holder.'
    );

    const mergedPills = bonusStat ? [bonusStat, ...statPills] : statPills;
    const resolvedEmblemPillsEn = resolveEnStatPills(
      parsedEn.statPills,
      fallbackEn?.descEn,
      statPills
    );
    const mergedPillsEn = bonusStatEn
      ? translateStatPillsToEn([bonusStatEn, ...resolvedEmblemPillsEn])
      : resolvedEmblemPillsEn;

    registerItem({
      id: item.id,
      name: item.name,
      nameEn: embDef?.nameEn || extractCleanNameEn(liveMatch) || fallbackEn?.nameEn || item.name,
      iconUrl: item.icon_url,
      group: 'emblem',
      subLabelVi,
      subLabelEn,
      recipe: item.recipe,
      recipeEn,
      statPills: mergedPills,
      statPillsEn: mergedPillsEn,
      effectVi: effect,
      effectEn: parsedEn.effect,
    });
  }

  // 4. Ornn Artifacts
  for (const item of Object.values(TFT_ARTIFACT_ITEMS)) {
    const normKey = normalizeItemKey(item.id);
    const liveMatch = staticById.get(item.id.toLowerCase()) ?? staticByNorm.get(normKey);
    const fallbackEn = ITEM_EN_FALLBACK_BY_KEY[normKey];
    const { statPills, effect } = parseStatsAndEffect(item.description);
    const rawDescEn = extractCleanDescEn(liveMatch) || fallbackEn?.descEn || '';
    const parsedEn = parseStatsAndEffect(rawDescEn, 'Ornn Mythic Artifact.');
    const statPillsEn = resolveEnStatPills(
      parsedEn.statPills,
      fallbackEn?.descEn,
      statPills
    );

    registerItem({
      id: item.id,
      name: item.name,
      nameEn: extractCleanNameEn(liveMatch) || fallbackEn?.nameEn || item.name,
      iconUrl: item.icon_url,
      group: 'artifact',
      subLabelVi: 'Tạo Tác Ornn',
      subLabelEn: 'Ornn Artifact',
      statPills,
      statPillsEn,
      effectVi: effect,
      effectEn: parsedEn.effect,
    });
  }

  // 5. Radiant & Support Items
  for (const item of Object.values(TFT_SPECIAL_ITEMS)) {
    if (/^(?:da_|tft18_)/i.test(item.id)) continue;

    const normKey = normalizeItemKey(item.id);
    const liveMatch = staticById.get(item.id.toLowerCase()) ?? staticByNorm.get(normKey);
    const fallbackEn = ITEM_EN_FALLBACK_BY_KEY[normKey];
    const isRadiant = item.name.includes('Ánh Sáng') || normKey.endsWith('radiant');
    const subLabelVi = isRadiant ? 'Trang Bị Ánh Sáng' : 'Trang Bị Hỗ Trợ';
    const subLabelEn = isRadiant ? 'Radiant Item' : 'Support Item';

    const { statPills, effect } = parseStatsAndEffect(item.description);
    const rawDescEn = extractCleanDescEn(liveMatch) || fallbackEn?.descEn || '';
    const parsedEn = parseStatsAndEffect(
      rawDescEn,
      isRadiant ? 'Upgraded Radiant item.' : 'Team utility Support item.'
    );
    const statPillsEn = resolveEnStatPills(
      parsedEn.statPills,
      fallbackEn?.descEn,
      statPills
    );

    registerItem({
      id: item.id,
      name: item.name,
      nameEn: extractCleanNameEn(liveMatch) || fallbackEn?.nameEn || item.name,
      iconUrl: item.icon_url,
      group: 'special',
      subLabelVi,
      subLabelEn,
      statPills,
      statPillsEn,
      effectVi: effect,
      effectEn: parsedEn.effect,
    });
  }

  // 6. Enrich additional real Artifacts / Radiant / Support items from Supabase `static_entities`
  for (const dbItem of staticItems) {
    const idLower = (dbItem.id || '').trim().toLowerCase();
    const normKey = normalizeItemKey(dbItem.id || '');
    const nameClean = (dbItem.name || '').trim();
    if (
      !idLower ||
      !nameClean ||
      nameClean.toLowerCase() === 'null' ||
      nameClean.toLowerCase().startsWith('tft_') ||
      /^(?:da_|tft18_)/i.test(idLower)
    ) {
      continue;
    }

    const dbNameEn = extractCleanNameEn(dbItem);
    const dbDescEn = extractCleanDescEn(dbItem);

    // Check collision by ID, normalized key, or localized name — merge missing EN fields instead of pushing duplicate!
    const existing =
      byId.get(idLower) ||
      (normKey ? byNormKey.get(normKey) : undefined) ||
      (seenNames.has(nameClean.toLowerCase())
        ? list.find((x) => x.name.toLowerCase() === nameClean.toLowerCase())
        : undefined);

    if (existing) {
      if (dbNameEn && (!existing.nameEn || existing.nameEn === existing.name)) {
        existing.nameEn = dbNameEn;
      }
      if (dbDescEn && (!existing.effectEn || existing.effectEn.startsWith('Upgraded') || existing.effectEn.startsWith('Team'))) {
        const parsed = parseStatsAndEffect(dbDescEn, dbDescEn);
        existing.effectEn = parsed.effect;
        if (existing.statPillsEn.length === 0 && parsed.statPills.length > 0) {
          existing.statPillsEn = translateStatPillsToEn(parsed.statPills);
        }
      }
      continue;
    }

    if (
      !dbItem.icon_url ||
      dbItem.icon_url.includes('placeholder') ||
      dbItem.icon_url.includes('mechanicicon') ||
      /\.(tex|dds)$/i.test(dbItem.icon_url)
    ) {
      continue;
    }

    const mech = dbItem.mechanics as unknown as Record<string, unknown> | undefined;
    const rawDesc =
      typeof mech?.desc_vi === 'string'
        ? mech.desc_vi
        : typeof dbItem.stats?.descriptionVi === 'string'
        ? dbItem.stats.descriptionVi
        : '';
    if (/[@{}<>]|%i:|TFTUnitProperty/i.test(rawDesc)) continue;

    const category = typeof mech?.category === 'string' ? mech.category : '';
    const isArtifact =
      category === 'artifact' || idLower.includes('artifact') || idLower.includes('ornn');
    const isRadiant =
      category === 'radiant' || idLower.includes('radiant') || nameClean.includes('Ánh Sáng');
    const isSupport = category === 'support' || idLower.includes('support');

    if (!isArtifact && !isRadiant && !isSupport) continue;

    const fallbackDbEn = ITEM_EN_FALLBACK_BY_KEY[normKey];
    const parsedEn = dbDescEn
      ? parseStatsAndEffect(dbDescEn, dbDescEn)
      : { statPills: [], effect: '' };
    const dbStatPills = dbItem.stats?.statBonuses || [];
    const statPillsEn = resolveEnStatPills(
      parsedEn.statPills,
      fallbackDbEn?.descEn,
      dbStatPills
    );

    registerItem({
      id: dbItem.id,
      name: nameClean,
      nameEn: dbNameEn || fallbackDbEn?.nameEn || nameClean,
      iconUrl: dbItem.icon_url,
      group: isArtifact ? 'artifact' : 'special',
      subLabelVi: isArtifact
        ? 'Tạo Tác Ornn'
        : isRadiant
        ? 'Trang Bị Ánh Sáng'
        : 'Trang Bị Hỗ Trợ',
      subLabelEn: isArtifact
        ? 'Ornn Artifact'
        : isRadiant
        ? 'Radiant Item'
        : 'Support Item',
      statPills: dbStatPills,
      statPillsEn,
      effectVi: rawDesc || `Trang bị ${nameClean} đồng bộ từ CommunityDragon.`,
      effectEn: parsedEn.effect || fallbackDbEn?.descEn || `${dbNameEn || nameClean} synced from CommunityDragon.`,
    });
  }

  return list;
}

function HolderMiniAvatar({
  champ,
  displayName,
  tooltip,
  lockedLabel,
  onClick,
}: {
  champ: StaticEntity;
  displayName: string;
  tooltip: string;
  lockedLabel: string;
  onClick: () => void;
}) {
  const [err, setErr] = useState(false);
  const borderColor = getCostBorderColor(champ.cost);
  const isCost7 = champ.cost === 7;
  const locked = isUnlockableChampion(champ.mechanics);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      className="shrink-0 hover:scale-110 transition-transform cursor-pointer"
      title={tooltip}
    >
      <EntityTrigger type="unit" id={champ.id} focusable={false}>
        <span
          className={`relative w-6 h-6 rounded overflow-hidden bg-[var(--bg-slot)] champion-cost-border inline-flex ${
            isCost7 ? 'champion-cost-7' : ''
          }`}
          style={{ border: `2px solid ${borderColor}` }}
        >
          {!err && champ.icon_url ? (
            <Image
              src={champ.icon_url}
              alt={displayName}
              width={24}
              height={24}
              className="w-full h-full object-cover"
              unoptimized
              onError={() => setErr(true)}
            />
          ) : (
            <span
              className="w-full h-full flex items-center justify-center text-[8px] font-bold bg-[var(--bg-slot)]"
              style={{ color: borderColor }}
            >
              {displayName.slice(0, 2)}
            </span>
          )}
          {locked && (
            <span className="sr-only">{lockedLabel}</span>
          )}
        </span>
      </EntityTrigger>
    </div>
  );
}

export const ItemCodexTab: React.FC<ItemCodexTabProps> = ({
  staticItems,
  champions,
  metaComps,
  activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19',
  initialSearch = '',
  onInspectChampion,
}) => {
  const { language, t } = usePreferences();
  const isEn = language === 'en';
  const setNumber = activeSetId.replace(/\D/g, '') || '19';

  const [groupFilter, setGroupFilter] = useState<CodexItemGroup>('all');
  const [selectedComponentId, setSelectedComponentId] = useState<string>('');
  const [search, setSearch] = useState(initialSearch);
  const [hoveredCell, setHoveredCell] = useState<{ r: number; c: number } | null>(null);
  const [focusedCodexKey, setFocusedCodexKey] = useState<string>('');

  useEffect(() => {
    if (initialSearch) {
      setSearch(initialSearch);
    }
  }, [initialSearch]);

  const allCodexItems = useMemo(
    () => buildUnifiedCodexItems(staticItems),
    [staticItems]
  );

  // Build Symmetrical 10x10 Recipe Grid via buildDynamicItemRecipes + Set 19 canonical catalog
  const matrixGrid = useMemo(() => {
    const dynamicMatrix = buildDynamicItemRecipes(staticItems, {
      setId: activeSetId,
    });

    const canonicalPairMap = new Map<string, MatrixCellResult>();
    const registerCanonical = (
      id: string,
      name: string,
      iconUrl: string,
      recipe: [string, string] | undefined,
      isEmblem: boolean
    ) => {
      if (!recipe) return;
      const slugA = normalizeItemKey(COMPONENT_NAME_TO_ID[recipe[0]] || recipe[0]);
      const slugB = normalizeItemKey(COMPONENT_NAME_TO_ID[recipe[1]] || recipe[1]);
      if (!slugA || !slugB) return;
      const pairKey = [slugA, slugB].sort().join('::');
      const normKey = normalizeItemKey(id);
      if (!canonicalPairMap.has(pairKey)) {
        const embDef = EMBLEM_EN_BY_ID.get(id.toLowerCase());
        const reworked = SET19_REWORKED_ITEMS[id];
        const fallbackEn = ITEM_EN_FALLBACK_BY_KEY[normKey];
        const nameEn = embDef?.nameEn || reworked?.nameEn || fallbackEn?.nameEn || name;
        canonicalPairMap.set(pairKey, {
          id,
          normKey,
          nameVi: name,
          nameEn,
          iconUrl,
          isEmblemOrTactician: isEmblem,
          isReworkedM19: REWORKED_M19_KEYS.has(normKey),
        });
      }
    };

    for (const item of Object.values(TFT_STANDARD_ITEMS)) {
      registerCanonical(item.id, item.name, item.icon_url, item.recipe, false);
    }
    for (const item of Object.values(TFT_EMBLEM_ITEMS)) {
      registerCanonical(item.id, item.name, item.icon_url, item.recipe, true);
    }

    const compSlugs = TFT_BASE_COMPONENTS.map((c) => normalizeItemKey(c.id));

    return TFT_BASE_COMPONENTS.map((_, rIdx) => {
      const slugR = compSlugs[rIdx];
      return TFT_BASE_COMPONENTS.map((__, cIdx) => {
        const slugC = compSlugs[cIdx];
        const dyn = dynamicMatrix.findByPair(slugR, slugC);
        const pairKey = [slugR, slugC].sort().join('::');
        const canon = canonicalPairMap.get(pairKey);

        if (dyn) {
          const normKey = normalizeItemKey(dyn.id);
          return {
            id: dyn.id,
            normKey,
            nameVi: canon?.nameVi || dyn.nameVi,
            nameEn: canon?.nameEn || dyn.nameEn || dyn.nameVi,
            iconUrl: dyn.iconUrl || canon?.iconUrl || '',
            isEmblemOrTactician:
              dyn.category === 'emblem' ||
              dyn.isTactician ||
              slugR === 'spatula' ||
              slugR === 'fryingpan' ||
              slugC === 'spatula' ||
              slugC === 'fryingpan',
            isReworkedM19: REWORKED_M19_KEYS.has(normKey),
          };
        }

        if (canon) return canon;

        return {
          id: `${slugR}_${slugC}`,
          normKey: `${slugR}${slugC}`,
          nameVi: 'Trang Bị',
          nameEn: 'Item',
          iconUrl: '',
          isEmblemOrTactician:
            slugR === 'spatula' ||
            slugR === 'fryingpan' ||
            slugC === 'spatula' ||
            slugC === 'fryingpan',
          isReworkedM19: false,
        };
      });
    });
  }, [staticItems, activeSetId]);

  const handleMatrixCellClick = useCallback((cell: MatrixCellResult) => {
    setGroupFilter('all');
    setSelectedComponentId('');
    setSearch('');
    setFocusedCodexKey(cell.normKey);

    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        const target = document.querySelector<HTMLElement>(
          `[data-codex-item-key="${cell.normKey}"]`
        );
        target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 40);
    }
  }, []);

  // Build item ID -> Top Meta Champion Holders map
  const itemHoldersMap = useMemo(() => {
    const champByName = new Map<string, StaticEntity>();
    for (const c of champions) {
      champByName.set(c.id.toLowerCase(), c);
      champByName.set(c.name.toLowerCase(), c);
    }

    const holderCounts = new Map<string, Map<string, { champ: StaticEntity; score: number }>>();
    for (const comp of metaComps) {
      const weight = Math.max(10, Number(comp.games_count) || 50);
      for (const unit of comp.core_units || []) {
        const matchedChamp =
          champByName.get(unit.champion_id.toLowerCase()) ||
          champByName.get(unit.name.toLowerCase());
        if (!matchedChamp) continue;

        for (const rawItem of unit.bis_items || []) {
          const resolved = resolveItem(rawItem);
          if (!resolved || resolved.id === 'unknown') continue;

          const sub = holderCounts.get(resolved.id) || new Map();
          const prev = sub.get(matchedChamp.id);
          if (prev) {
            prev.score += weight;
          } else {
            sub.set(matchedChamp.id, { champ: matchedChamp, score: weight });
          }
          holderCounts.set(resolved.id, sub);
        }
      }
    }

    const finalMap = new Map<string, StaticEntity[]>();
    for (const [itemId, sub] of holderCounts.entries()) {
      const sorted = Array.from(sub.values())
        .sort((a, b) => b.score - a.score)
        .slice(0, 4)
        .map((x) => x.champ);
      finalMap.set(itemId, sorted);
    }
    return finalMap;
  }, [champions, metaComps]);

  const counts = useMemo(() => {
    return {
      all: allCodexItems.length,
      component: allCodexItems.filter((i) => i.group === 'component').length,
      combined: allCodexItems.filter((i) => i.group === 'combined').length,
      emblem: allCodexItems.filter((i) => i.group === 'emblem').length,
      artifact: allCodexItems.filter((i) => i.group === 'artifact').length,
      special: allCodexItems.filter((i) => i.group === 'special').length,
    };
  }, [allCodexItems]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allCodexItems.filter((item) => {
      if (groupFilter !== 'all' && item.group !== groupFilter) return false;

      if (selectedComponentId) {
        const isSelfComponent = item.id === selectedComponentId;
        const usesComponent =
          item.recipe &&
          (COMPONENT_NAME_TO_ID[item.recipe[0]] === selectedComponentId ||
            COMPONENT_NAME_TO_ID[item.recipe[1]] === selectedComponentId);
        if (!isSelfComponent && !usesComponent) return false;
      }

      if (q) {
        const nameMatch = item.name.toLowerCase().includes(q);
        const nameEnMatch = (item.nameEn || '').toLowerCase().includes(q);
        const effectMatch =
          item.effectVi.toLowerCase().includes(q) ||
          item.effectEn.toLowerCase().includes(q);
        const statMatch =
          item.statPills.some((s) => s.toLowerCase().includes(q)) ||
          item.statPillsEn.some((s) => s.toLowerCase().includes(q));
        const recipeMatch =
          item.recipe?.some((r) => r.toLowerCase().includes(q)) ||
          item.recipeEn?.some((r) => r.toLowerCase().includes(q));
        const holderMatch = (itemHoldersMap.get(item.id) || []).some((c) => {
          const cEn = c.name_en || c.mechanics?.name_en || '';
          return (
            c.name.toLowerCase().includes(q) || cEn.toLowerCase().includes(q)
          );
        });
        return (
          nameMatch ||
          nameEnMatch ||
          effectMatch ||
          statMatch ||
          Boolean(recipeMatch) ||
          holderMatch
        );
      }

      return true;
    });
  }, [allCodexItems, groupFilter, selectedComponentId, search, itemHoldersMap]);

  const hoveredPreview = useMemo(() => {
    if (!hoveredCell) return null;
    const compR = TFT_BASE_COMPONENTS[hoveredCell.r];
    const compC = TFT_BASE_COMPONENTS[hoveredCell.c];
    const result = matrixGrid[hoveredCell.r]?.[hoveredCell.c];
    if (!compR || !compC || !result) return null;
    return { compR, compC, result };
  }, [hoveredCell, matrixGrid]);

  const GROUP_TABS: Array<{
    id: CodexItemGroup;
    label: string;
    count: number;
    icon: React.ReactNode;
  }> = [
    {
      id: 'all',
      label: t('db_item_group_all'),
      count: counts.all,
      icon: <Layers className="w-3.5 h-3.5 text-[var(--text-secondary)]" />,
    },
    {
      id: 'component',
      label: t('db_item_group_component'),
      count: counts.component,
      icon: <Puzzle className="w-3.5 h-3.5 text-[var(--text-secondary)]" />,
    },
    {
      id: 'combined',
      label: t('db_item_group_combined'),
      count: counts.combined,
      icon: <Sword className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />,
    },
    {
      id: 'emblem',
      label: t('db_item_group_emblem'),
      count: counts.emblem,
      icon: <Shield className="w-3.5 h-3.5 text-amber-800 dark:text-amber-400" />,
    },
    {
      id: 'artifact',
      label: t('db_item_group_artifact'),
      count: counts.artifact,
      icon: <Wrench className="w-3.5 h-3.5 text-emerald-800 dark:text-emerald-400" />,
    },
    {
      id: 'special',
      label: t('db_item_group_special'),
      count: counts.special,
      icon: <Sparkles className="w-3.5 h-3.5 text-purple-700 dark:text-purple-400" />,
    },
  ];

  const getComponentLabel = (comp: (typeof TFT_BASE_COMPONENTS)[number], short = false) => {
    if (isEn) {
      const enMeta = COMPONENT_EN_BY_ID[comp.id];
      return short ? (enMeta?.shortEn || comp.id) : (enMeta?.nameEn || comp.id);
    }
    return short ? comp.name.replace(' Nữ Thần', '') : comp.name;
  };

  return (
    <div className="space-y-4">
      {/* ── SYMMETRICAL 10×10 INTERACTIVE RECIPE MATRIX (SET 19) ── */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <Grid3X3 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                {t('db_matrix_title', { set: setNumber })}
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                {t('db_matrix_subtitle')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Live Equation Readout (Fixed height to prevent layout jump) */}
            <div className="h-7 px-2.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] flex items-center gap-1.5 text-[11px] font-mono tabular-nums min-w-[230px]">
              {hoveredPreview ? (
                <>
                  <span className="text-[var(--text-secondary)] truncate max-w-[90px]">
                    {getComponentLabel(hoveredPreview.compR, true)}
                  </span>
                  <span className="text-[var(--text-muted)]">+</span>
                  <span className="text-[var(--text-secondary)] truncate max-w-[90px]">
                    {getComponentLabel(hoveredPreview.compC, true)}
                  </span>
                  <span className="text-[var(--text-muted)]">=</span>
                  <span className="font-bold text-[var(--accent-primary)] truncate">
                    {isEn ? hoveredPreview.result.nameEn : hoveredPreview.result.nameVi}
                  </span>
                </>
              ) : (
                <span className="text-[var(--text-muted)]">
                  {t('db_matrix_summary', { set: setNumber })}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-[10px] font-semibold">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/35">
                {t('db_matrix_rework_badge', { set: setNumber })}
              </span>
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border"
                style={{
                  backgroundColor: 'var(--tier-a-bg)',
                  color: 'var(--tier-a)',
                  borderColor: 'color-mix(in srgb, var(--tier-a) 35%, transparent)',
                }}
              >
                {t('db_matrix_emblem_badge')}
              </span>
            </div>
          </div>
        </div>

        {/* 10x10 Grid Wrapper */}
        <div className="p-3 overflow-x-auto">
          <div
            className="inline-grid gap-1 min-w-[540px]"
            style={{ gridTemplateColumns: '42px repeat(10, minmax(38px, 1fr))' }}
            onMouseLeave={() => setHoveredCell(null)}
          >
            {/* Top-left Corner */}
            <div className="w-10 h-10 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] flex items-center justify-center text-[10px] font-mono font-bold text-[var(--text-muted)]">
              10×10
            </div>

            {/* Column Headers (10 Base Components) */}
            {TFT_BASE_COMPONENTS.map((comp, cIdx) => {
              const isColHighlighted = hoveredCell?.c === cIdx;
              const isSelectedComp = selectedComponentId === comp.id;
              const compLabel = getComponentLabel(comp);
              const toggleComp = () =>
                setSelectedComponentId((prev) => (prev === comp.id ? '' : comp.id));

              return (
                <div
                  key={`col-hdr-${comp.id}`}
                  role="button"
                  tabIndex={0}
                  onClick={toggleComp}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleComp();
                    }
                  }}
                  className={`h-10 rounded flex items-center justify-center border transition-colors cursor-pointer ${
                    isColHighlighted || isSelectedComp
                      ? 'bg-[var(--accent-subtle)] border-[var(--accent-primary)]/40'
                      : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                  title={compLabel}
                >
                  <EntityTrigger
                    type="item"
                    id={getComponentEntityId(comp.id)}
                    focusable={false}
                  >
                    <ItemIcon
                      item={comp.iconUrl}
                      name={compLabel}
                      size={26}
                      showTooltip={false}
                    />
                  </EntityTrigger>
                </div>
              );
            })}

            {/* 10 Matrix Rows */}
            {TFT_BASE_COMPONENTS.map((rowComp, rIdx) => {
              const isRowHighlighted = hoveredCell?.r === rIdx;
              const isSelectedComp = selectedComponentId === rowComp.id;
              const rowCompLabel = getComponentLabel(rowComp);
              const toggleRowComp = () =>
                setSelectedComponentId((prev) =>
                  prev === rowComp.id ? '' : rowComp.id
                );

              return (
                <React.Fragment key={`row-${rowComp.id}`}>
                  {/* Row Header */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={toggleRowComp}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleRowComp();
                      }
                    }}
                    className={`w-10 h-10 rounded flex items-center justify-center border transition-colors cursor-pointer ${
                      isRowHighlighted || isSelectedComp
                        ? 'bg-[var(--accent-subtle)] border-[var(--accent-primary)]/40'
                        : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                    title={rowCompLabel}
                  >
                    <EntityTrigger
                      type="item"
                      id={getComponentEntityId(rowComp.id)}
                      focusable={false}
                    >
                      <ItemIcon
                        item={rowComp.iconUrl}
                        name={rowCompLabel}
                        size={26}
                        showTooltip={false}
                      />
                    </EntityTrigger>
                  </div>

                  {/* 10 Result Cells */}
                  {matrixGrid[rIdx].map((cell, cIdx) => {
                    const isActive =
                      hoveredCell?.r === rIdx && hoveredCell?.c === cIdx;
                    const isCrosshair =
                      hoveredCell !== null &&
                      (hoveredCell.r === rIdx || hoveredCell.c === cIdx);
                    const isFocused = focusedCodexKey === cell.normKey;
                    const colCompLabel = getComponentLabel(TFT_BASE_COMPONENTS[cIdx]);
                    const cellName = isEn ? cell.nameEn : cell.nameVi;

                    const cellClasses = isActive
                      ? 'bg-[var(--accent-subtle)] border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/40'
                      : isCrosshair
                      ? 'bg-[var(--accent-subtle)] border-[var(--accent-primary)]/40'
                      : isFocused
                      ? 'bg-[var(--accent-subtle)] border-[var(--accent-primary)]/60'
                      : cell.isEmblemOrTactician
                      ? 'bg-amber-500/10 border-amber-500/30 hover:border-amber-500/60'
                      : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]';

                    return (
                      <div
                        key={`cell-${rIdx}-${cIdx}`}
                        role="button"
                        tabIndex={0}
                        onMouseEnter={() => setHoveredCell({ r: rIdx, c: cIdx })}
                        onFocus={() => setHoveredCell({ r: rIdx, c: cIdx })}
                        onClick={() => handleMatrixCellClick(cell)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleMatrixCellClick(cell);
                          }
                        }}
                        className={`relative h-10 rounded flex items-center justify-center border transition-colors cursor-pointer ${cellClasses}`}
                        title={`${rowCompLabel} + ${colCompLabel} = ${cellName}`}
                      >
                        <EntityTrigger
                          type="item"
                          id={cell.id}
                          focusable={false}
                        >
                          <ItemIcon
                            item={cell.iconUrl || cell.id}
                            name={cellName}
                            size={28}
                            showTooltip={false}
                          />
                        </EntityTrigger>

                        {cell.isReworkedM19 && (
                          <span
                            className="absolute -top-1 -right-1 px-1 py-0 rounded text-[7px] font-mono font-black leading-tight border shadow-xs pointer-events-none"
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              color: 'var(--accent-primary)',
                              borderColor: 'var(--accent-primary)',
                            }}
                          >
                            M19
                          </span>
                        )}
                      </div>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Filter & Component Recipe Bar ── */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-3.5 space-y-3">
        {/* Search + Counter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setFocusedCodexKey('');
              }}
              placeholder={t('db_item_search_placeholder')}
              className="w-full h-8 pl-8 pr-8 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-md text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <span className="font-mono font-bold text-xs text-[var(--text-primary)] tabular-nums px-2.5 py-1 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] self-start sm:self-auto">
            {t('db_item_count', { filtered: filteredItems.length, total: allCodexItems.length })}
          </span>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {GROUP_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setGroupFilter(tab.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors ${
                groupFilter === tab.id
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                  : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              <span className="text-[10px] font-mono opacity-75 tabular-nums">
                ({tab.count})
              </span>
            </button>
          ))}
        </div>

        {/* Interactive 10-Piece Base Component Recipe Filter */}
        <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
            <span className="font-bold uppercase tracking-wider">
              {t('db_item_comp_filter_title')}
            </span>
            {(selectedComponentId || focusedCodexKey) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedComponentId('');
                  setFocusedCodexKey('');
                }}
                className="text-rose-700 dark:text-rose-400 hover:underline font-semibold"
              >
                {t('db_item_comp_filter_clear')}
              </button>
            )}
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
            {TFT_BASE_COMPONENTS.map((comp) => {
              const active = selectedComponentId === comp.id;
              const compName = getComponentLabel(comp);
              const compShort = getComponentLabel(comp, true);
              const toggleComp = () =>
                setSelectedComponentId((prev) =>
                  prev === comp.id ? '' : comp.id
                );

              return (
                <div
                  key={comp.id}
                  role="button"
                  tabIndex={0}
                  onClick={toggleComp}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleComp();
                    }
                  }}
                  className={`flex flex-col items-center gap-1 p-1.5 rounded-md border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-subtle)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                      : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-secondary)]'
                  }`}
                  title={t('db_item_comp_filter_tooltip', { name: compName })}
                >
                  <EntityTrigger
                    type="item"
                    id={getComponentEntityId(comp.id)}
                    focusable={false}
                  >
                    <ItemIcon
                      item={comp.iconUrl}
                      name={compName}
                      size={22}
                      showTooltip={false}
                    />
                  </EntityTrigger>
                  <span className="text-[9px] font-semibold truncate max-w-full">
                    {compShort}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Item Codex Cards Grid ── */}
      {filteredItems.length === 0 ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg py-16 text-center space-y-2">
          <p className="text-sm font-semibold text-[var(--text-secondary)]">
            {t('db_item_empty')}
          </p>
          <button
            type="button"
            onClick={() => {
              setGroupFilter('all');
              setSelectedComponentId('');
              setSearch('');
              setFocusedCodexKey('');
            }}
            className="px-3 py-1.5 rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/35 text-xs font-semibold"
          >
            {t('db_item_reset')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
          {filteredItems.map((item) => {
            const holders = itemHoldersMap.get(item.id) || [];
            const itemNormKey = normalizeItemKey(item.id);
            const isReworked = REWORKED_M19_KEYS.has(itemNormKey);
            const isHighlighted = focusedCodexKey === itemNormKey;

            const primaryName = isEn ? item.nameEn || item.name : item.name;
            const secondaryName =
              !isEn && item.nameEn && item.nameEn !== item.name
                ? item.nameEn
                : null;
            const subLabel = isEn ? item.subLabelEn : item.subLabelVi;
            const displayRecipe = isEn ? item.recipeEn || item.recipe : item.recipe;
            const displayPills = isEn ? item.statPillsEn : item.statPills;
            const displayEffect = isEn
              ? item.effectEn || item.effectVi
              : item.effectVi;

            return (
              <div
                key={item.id}
                data-codex-item-key={itemNormKey}
                className={`bg-[var(--bg-surface)] border rounded-lg p-3.5 flex flex-col justify-between gap-2.5 transition-colors ${
                  isHighlighted
                    ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/40 bg-[var(--accent-subtle)]/25'
                    : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="space-y-2.5">
                  {/* Card Top: Icon + Name + Category + Recipe */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <EntityTrigger type="item" id={item.id}>
                        <ItemIcon
                          item={item.iconUrl || item.id}
                          name={primaryName}
                          size={36}
                          showTooltip={false}
                        />
                      </EntityTrigger>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                            {primaryName}
                          </h3>
                          {secondaryName && (
                            <span className="text-[10px] font-mono text-[var(--text-muted)] truncate">
                              ({secondaryName})
                            </span>
                          )}
                          {isReworked && (
                            <span className="text-[9px] font-mono font-black px-1.5 py-0.2 rounded bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/40">
                              M19
                            </span>
                          )}
                        </div>
                        <span
                          className={`inline-block mt-0.5 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${getGroupBadgeStyle(
                            item.group,
                            item.subLabelVi
                          )}`}
                        >
                          {subLabel}
                        </span>
                      </div>
                    </div>

                    {/* Exact Spatula / Pan / Component Recipe Equation */}
                    {item.recipe && displayRecipe && (
                      <div className="flex items-center gap-1 px-2 py-1 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] shrink-0">
                        <EntityTrigger
                          type="item"
                          id={getComponentEntityId(item.recipe[0])}
                        >
                          <ItemIcon
                            item={getComponentIconUrl(item.recipe[0])}
                            name={displayRecipe[0]}
                            size={18}
                            showTooltip={false}
                          />
                        </EntityTrigger>
                        <span className="text-[10px] font-mono text-[var(--text-muted)]">+</span>
                        <EntityTrigger
                          type="item"
                          id={getComponentEntityId(item.recipe[1])}
                        >
                          <ItemIcon
                            item={getComponentIconUrl(item.recipe[1])}
                            name={displayRecipe[1]}
                            size={18}
                            showTooltip={false}
                          />
                        </EntityTrigger>
                      </div>
                    )}
                  </div>

                  {/* Recipe Text Label */}
                  {displayRecipe && (
                    <div
                      className="text-[10px] font-medium bg-[var(--tier-a-bg)] border border-[var(--border-subtle)] rounded px-2 py-0.5 inline-block"
                      style={{ color: 'var(--tier-a)' }}
                    >
                      {t('db_item_recipe_prefix')} {displayRecipe[0]} + {displayRecipe[1]}
                    </div>
                  )}

                  {/* Stat Bonus Pills */}
                  {displayPills.length > 0 && (
                    <div className="flex items-center gap-1 flex-wrap">
                      {displayPills.map((pill, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] font-mono font-bold text-[var(--accent-primary)] bg-[var(--bg-slot)] border border-[var(--border-subtle)] px-1.5 py-0.5 rounded tabular-nums"
                        >
                          {pill}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Full Localized Passive Effect */}
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {displayEffect}
                  </p>
                </div>

                {/* Optional Meta Holders Row */}
                {holders.length > 0 && (
                  <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold text-[var(--text-muted)]">
                      {t('db_item_holders_label')}
                    </span>
                    <div className="flex items-center gap-1">
                      {holders.map((champ) => {
                        const champDisplay = isEn
                          ? champ.name_en || champ.mechanics?.name_en || champ.name
                          : champ.name;
                        return (
                          <HolderMiniAvatar
                            key={champ.id}
                            champ={champ}
                            displayName={champDisplay}
                            tooltip={t('db_item_holder_tooltip', {
                              name: champDisplay,
                              cost: champ.cost,
                            })}
                            lockedLabel={t('db_champ_locked_badge')}
                            onClick={() => onInspectChampion(champ.id)}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
