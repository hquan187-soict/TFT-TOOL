'use client';

import { getSet19UnitArt } from '@/lib/data/set19-unit-art';
import React, { useState, useMemo, useEffect } from 'react';
import Image from 'next/image';
import { StaticEntity, TraitEffectTier } from '@/types/tft';
import {
  SET19_TRAITS,
  SET19_EMBLEMS,
  SET19_CHAMPIONS,
  Set19EmblemDef,
} from '@/lib/adapters/set19-ground-truth';
import {
  getSet19PrismaticQuests,
  getSet19BandMechanics,
  isUnlockableChampion,
  Set19BandMechanicInfo,
} from '@/lib/adapters/set-mechanic';
import {
  buildTraitEntityMap,
  normalizeTraitKey,
  resolveTraitEntity,
  TRAIT_KEY_ALIASES,
} from '@/lib/adapters/trait-resolver';
import {
  TFT_BASE_COMPONENTS,
  COMPONENT_NAME_TO_ID,
} from '@/lib/items';
import { usePreferences } from '@/context/PreferencesContext';
import { getCostBorderColor } from '@/lib/utils';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { TraitIcon } from '@/components/ui/TraitIcon';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { UnlockCrestIcon } from '@/components/ui/StatIcons';
import { Search, X, Crown, Music } from 'lucide-react';
import { matchesCatalogSearch } from './catalog-search';

interface TraitsCodexTabProps {
  traits: StaticEntity[];
  champions: StaticEntity[];
  augments?: StaticEntity[];
  activeSetId?: string;
  initialSearch?: string;
  onInspectChampion: (championId: string) => void;
}

type TraitCategoryFilter = 'all' | 'band' | 'unique' | 'class' | 'emblem';

interface ResolvedTraitEntry {
  id: string;
  name: string;
  nameEn?: string;
  category: 'band' | 'class' | 'unique';
  countingMode: 'units' | 'stars';
  icon_url: string;
  descriptionVi: string;
  descriptionEn: string;
  breakpoints: number[];
  tierEffects: TraitEffectTier[];
  emblem?: Set19EmblemDef;
  uncraftableEmblemIcon?: string;
  champions: StaticEntity[];
}

interface BandMechanicCardData {
  traitId: string;
  nameVi: string;
  nameEn: string;
  mechanicTitleVi: string;
  mechanicTitleEn: string;
  summaryVi: string;
  summaryEn: string;
  breakpoints: number[];
  countingMode: 'units' | 'stars';
  iconUrl: string;
  milestones: Set19BandMechanicInfo['milestones'];
}

const COMPONENT_VI_TO_EN: Record<string, string> = {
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

const QUEST_STARTER_IDS: Record<string, [string, string]> = {
  TFT19_Augment_KDAPrismaticTour: ['TFT19_Neeko', 'TFT19_Lillia'],
  TFT19_Augment_PentakillPrismaticTour: ['TFT19_Olaf', 'TFT19_Viego'],
  TFT19_Augment_HeartsteelPrismaticTour: ['TFT19_Sett', 'TFT19_Ezreal'],
  TFT19_Augment_IonicSparkPrismaticTour: ['TFT19_Annie', 'TFT19_Varus'],
  TFT19_Augment_TrueDamagePrismaticTour: ['TFT19_Kennen', 'TFT19_Qiyana'],
};

const EMBLEM_BY_TRAIT_ID = new Map<string, Set19EmblemDef>(
  SET19_EMBLEMS.map((e) => [e.traitId.toLowerCase(), e])
);

const UNCRAFTABLE_EMBLEM_ICONS: Record<string, string> = {
  tft19_choreographer: '/emblem/choreographer.png',
  tft19_hyperpop: '/emblem/hyperpop.png',
  tft19_jazz: '/emblem/jazz.png',
  tft19_juggernaut: '/emblem/juggernaut.png',
  tft19_manager: '/emblem/manager.png',
  tft19_truedamage: '/emblem/true-damage.png',
};

const TRAIT_ICON_BY_ID = new Map<string, string>(
  SET19_TRAITS.map((t) => [t.id.toLowerCase(), t.iconUrl])
);

const ROCK_MECHANIC_CARD: BandMechanicCardData = {
  traitId: 'TFT19_Rock',
  nameVi: 'Rock',
  nameEn: 'Rock',
  mechanicTitleVi: 'Thần Tượng Địa Ngục (Infernal Idol)',
  mechanicTitleEn: 'Infernal Idol',
  summaryVi:
    'Triệu hồi Thần Tượng Địa Ngục (Infernal Idol) lên sân đấu. Thần Tượng nhận thêm Máu, Giáp và Kháng Phép tỉ lệ thuận theo tổng cấp sao (★) của các tướng Rock.',
  summaryEn:
    'Summons an Infernal Idol onto the battlefield. The Idol gains bonus Health, Armor, and Magic Resist scaling with the total star levels (★) of your Rock champions.',
  breakpoints: [3, 4, 6, 7],
  countingMode: 'units',
  iconUrl: TRAIT_ICON_BY_ID.get('tft19_rock') || '',
  milestones: [
    {
      threshold: '3',
      labelVi: 'Thức Tỉnh Thần Tượng',
      labelEn: 'Awaken Idol',
      rewardVi:
        'Triệu hồi Thần Tượng Địa Ngục tuyến đầu, nhận Máu/Giáp/Kháng Phép cơ bản theo tổng số sao Rock.',
      rewardEn: 'Summons Infernal Idol scaling HP/Armor/MR with Rock stars.',
    },
    {
      threshold: '4 / 6',
      labelVi: 'Hòa Âm Địa Ngục',
      labelEn: 'Infernal Chorus',
      rewardVi:
        'Khuếch đại mạnh chỉ số Máu, Giáp, Kháng Phép trên mỗi sao (★) Rock và giúp mở khóa Vayne 4 Vàng.',
      rewardEn: 'Boosts HP/Armor/MR per Rock star level and unlocks 4-cost Vayne.',
    },
    {
      threshold: '7',
      labelVi: 'Đại Nhạc Hội Địa Ngục',
      labelEn: 'Max Infernal Idol',
      rewardVi:
        'Thần Tượng Địa Ngục đạt ngưỡng chống chịu tối đa, càn quét giao tranh cuối trận.',
      rewardEn: 'Peak Infernal Idol scaling across all combat stats.',
    },
  ],
};

function canonicalTraitGroupKey(raw: string): string {
  const norm = normalizeTraitKey(raw);
  return TRAIT_KEY_ALIASES[norm] || norm;
}

function isCleanTraitText(str?: string): boolean {
  if (!str || !str.trim()) return false;
  return !/[@{}<>]|%i:/i.test(str);
}

function getComponentIconByName(compName: string): string {
  const compId = COMPONENT_NAME_TO_ID[compName];
  const found = TFT_BASE_COMPONENTS.find(
    (c) => c.id === compId || c.name === compName
  );
  return found?.iconUrl || compName;
}

function getComponentEntityId(compName: string): string {
  const id = COMPONENT_NAME_TO_ID[compName] || compName;
  return id.startsWith('TFT_Item_') ? id : `TFT_Item_${id}`;
}

function getTierStyleClasses(style: TraitEffectTier['style']): string {
  switch (style) {
    case 'prismatic':
      return 'bg-sky-500/15 text-sky-800 dark:text-sky-200 border-sky-500/40';
    case 'gold':
      return 'bg-amber-500/15 text-amber-800 dark:text-amber-200 border-amber-500/40';
    case 'silver':
      return 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)]';
    case 'bronze':
    default:
      return 'bg-orange-500/15 text-orange-800 dark:text-orange-200 border-orange-500/35';
  }
}

function TraitUnitAvatar({
  iconUrl,
  name,
  cost,
  isLocked,
  lockedLabel,
}: {
  iconUrl: string;
  name: string;
  cost: number;
  isLocked: boolean;
  lockedLabel: string;
}) {
  const [err, setErr] = useState(false);
  const borderColor = getCostBorderColor(cost);
  const isCost7 = cost === 7;

  return (
    <div className="relative w-9 h-9 shrink-0">
      <div
        className={`relative w-full h-full rounded-sm overflow-hidden bg-[var(--bg-slot)] champion-cost-border transition-transform duration-150 group-hover:scale-105 ${
          isCost7 ? 'cost-7-prismatic' : ''
        }`}
        style={{ border: `2px solid ${borderColor}` }}
      >
        {!err && iconUrl ? (
          <Image
            src={iconUrl}
            alt={name}
            width={36}
            height={36}
            className="w-full h-full object-cover"
            unoptimized
            onError={() => setErr(true)}
          />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center text-[10px] font-bold bg-[var(--bg-slot)]"
            style={{ color: borderColor }}
          >
            {name.slice(0, 2)}
          </div>
        )}
      </div>

      {isLocked && (
        <span
          className="absolute -top-1 -right-1 z-10 w-3.5 h-3.5 rounded-sm bg-[#111318]/90 border border-[#F5C451]/45 flex items-center justify-center pointer-events-none"
          title={lockedLabel}
        >
          <UnlockCrestIcon size={9} />
        </span>
      )}
    </div>
  );
}

function StarterUnitPill({
  unit,
  isEn,
  onInspectChampion,
}: {
  unit: StaticEntity;
  isEn: boolean;
  onInspectChampion: (id: string) => void;
}) {
  const [err, setErr] = useState(false);
  const borderColor = getCostBorderColor(unit.cost);
  const isCost7 = unit.cost === 7;
  const displayName = isEn
    ? unit.name_en || unit.mechanics?.name_en || unit.name
    : unit.name;

  return (
    <button
      type="button"
      onClick={() => onInspectChampion(unit.id)}
      className="inline-flex rounded-sm bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
    >
      <EntityTrigger
        type="unit"
        id={unit.id}
        focusable={false}
        className="flex items-center gap-1.5 pr-2"
      >
        <div
          className={`w-6 h-6 rounded-l-[6px] overflow-hidden bg-[var(--bg-surface)] shrink-0 champion-cost-border ${
            isCost7 ? 'cost-7-prismatic' : ''
          }`}
          style={{ border: `2px solid ${borderColor}` }}
        >
          {!err && unit.icon_url ? (
            <Image
              src={unit.icon_url}
              alt={displayName}
              width={24}
              height={24}
              className="w-full h-full object-cover"
              unoptimized
              onError={() => setErr(true)}
            />
          ) : (
            <span
              className="w-full h-full flex items-center justify-center text-[8px] font-bold"
              style={{ color: borderColor }}
            >
              {displayName.slice(0, 2)}
            </span>
          )}
        </div>
        <span className="text-[11px] font-semibold text-[var(--text-primary)] whitespace-nowrap">
          {displayName}
        </span>
      </EntityTrigger>
    </button>
  );
}

function TraitCard({
  trait,
  onInspectChampion,
}: {
  trait: ResolvedTraitEntry;
  onInspectChampion: (championId: string) => void;
}) {
  const { language, t } = usePreferences();
  const isEn = language === 'en';
  const isStars = trait.countingMode === 'stars' || trait.id === 'TFT19_KDA';
  const formatBp = (bp: number) => (isStars ? `${bp}★` : `${bp}`);

  const primaryName = isEn ? trait.nameEn || trait.name : trait.name;
  const secondaryName =
    !isEn && trait.nameEn && trait.nameEn !== trait.name ? trait.nameEn : null;
  const primaryDesc = isEn
    ? trait.descriptionEn || trait.descriptionVi
    : trait.descriptionVi || trait.descriptionEn;

  const categoryBadge =
    trait.category === 'band'
      ? {
          label: isEn ? 'ORIGIN' : 'TỘC',
          cls: 'text-sky-700 dark:text-sky-300 bg-sky-500/15',
        }
      : trait.category === 'class'
      ? {
          label: isEn ? 'CLASS' : 'HỆ',
          cls: 'text-emerald-800 dark:text-emerald-300 bg-emerald-500/15',
        }
      : {
          label: isEn ? 'UNIQUE' : 'ĐỘC NHẤT',
          cls: 'text-amber-800 dark:text-amber-300 bg-amber-500/15',
        };

  return (
    <article className="flex flex-col justify-between gap-3 rounded-md border border-hairline bg-surface-low p-3">
      <div className="space-y-3">
        {/* Header: Trait Icon + Name + Category + Highlighted Breakpoints + Emblem Recipe */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
          <EntityTrigger type="trait" id={trait.id} className="flex items-center gap-3 min-w-0">
            <TraitIcon iconUrl={trait.icon_url} name={primaryName} size={34} variant="tile" />

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="text-sm sm:text-[15px] font-bold text-[var(--text-primary)] tracking-tight">
                  {primaryName}
                </h3>
                {secondaryName && (
                  <span className="text-xs font-mono text-[var(--text-muted)]">
                    ({secondaryName})
                  </span>
                )}
                <span
                  className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-sm ${categoryBadge.cls}`}
                >
                  {categoryBadge.label}
                </span>
              </div>

              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className="font-mono font-bold text-[11px] text-[var(--accent-primary)] tabular-nums">
                  {trait.breakpoints.map((bp) => `(${formatBp(bp)})`).join(' / ')}
                </span>
                <span className="text-[11px] text-[var(--text-muted)] font-mono tabular-nums">
                  · {isEn ? `${trait.champions.length} units` : `${trait.champions.length} tướng`}
                </span>
              </div>
            </div>
          </EntityTrigger>

          {/* Optional Emblem Recipe Equation (Inline, Zero Nested Carditis) */}
          {trait.emblem && (
            <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-sm bg-[var(--bg-slot)]/80 shrink-0 self-start">
              <EntityTrigger
                type="item"
                id={getComponentEntityId(trait.emblem.recipeVi[0])}
              >
                <ItemIcon
                  item={getComponentIconByName(trait.emblem.recipeVi[0])}
                  name={
                    isEn
                      ? COMPONENT_VI_TO_EN[trait.emblem.recipeVi[0]] || trait.emblem.recipeVi[0]
                      : trait.emblem.recipeVi[0]
                  }
                  size={18}
                  showTooltip={false}
                />
              </EntityTrigger>
              <span className="text-[11px] font-mono text-[var(--text-muted)]">+</span>
              <EntityTrigger
                type="item"
                id={getComponentEntityId(trait.emblem.recipeVi[1])}
              >
                <ItemIcon
                  item={getComponentIconByName(trait.emblem.recipeVi[1])}
                  name={
                    isEn
                      ? COMPONENT_VI_TO_EN[trait.emblem.recipeVi[1]] || trait.emblem.recipeVi[1]
                      : trait.emblem.recipeVi[1]
                  }
                  size={18}
                  showTooltip={false}
                />
              </EntityTrigger>
              <span className="text-[11px] font-mono text-[var(--text-muted)]">→</span>
              <EntityTrigger type="item" id={trait.emblem.id}>
                <ItemIcon
                  item={trait.emblem.iconUrl}
                  name={isEn ? trait.emblem.nameEn : trait.emblem.name}
                  size={20}
                  showTooltip={false}
                />
              </EntityTrigger>
              <span className="text-[11px] font-semibold text-[var(--accent-primary)] max-w-[120px] truncate">
                {isEn ? trait.emblem.nameEn : trait.emblem.name}
              </span>
            </div>
          )}
          {trait.uncraftableEmblemIcon && (
            <div className="inline-flex items-center gap-1.5 rounded-sm bg-[var(--bg-slot)]/80 px-2 py-1 text-[11px] text-[var(--text-secondary)] shrink-0 self-start">
              <ItemIcon item={trait.uncraftableEmblemIcon} name={isEn ? `${trait.nameEn} Emblem` : `Ấn ${trait.name}`} size={20} showTooltip={false} />
              <span>{isEn ? 'Emblem · Uncraftable' : 'Ấn · Không ghép được'}</span>
            </div>
          )}
        </div>

        {/* Localized Effect Summary */}
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          {primaryDesc}
        </p>

        {/* Activation Breakpoints Detail Rows (1-Layer Hairline Dividers) */}
        {trait.tierEffects.length > 0 && (
          <div className="border-t border-[var(--divider-hairline)] divide-y divide-[var(--divider-hairline)]">
            {trait.tierEffects.map((eff, idx) => (
              <div
                key={`${trait.id}-${eff.minUnits}-${idx}`}
                className="py-1.5 flex items-center gap-2.5 text-xs"
              >
                <span
                  className={`min-w-8 px-1.5 py-0.5 rounded text-center font-mono font-black text-[11px] border tabular-nums shrink-0 ${getTierStyleClasses(
                    eff.style
                  )}`}
                >
                  ({formatBp(eff.minUnits)})
                </span>
                <span className="text-[11px] text-[var(--text-primary)] leading-snug">
                  {isEn
                    ? eff.descriptionEn || eff.descriptionVi
                    : eff.descriptionVi || eff.descriptionEn}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Belonging Champion Avatars Row (Sorted 1g -> 7g, 2px Cost Borders + EntityTrigger) */}
      <div className="pt-2.5 border-t border-[var(--divider-hairline)]">
        <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2 tabular-nums">
          {t('db_traits_units_header', { count: trait.champions.length })}
        </div>

        {trait.champions.length > 0 ? (
          <div className="flex items-start gap-2.5 flex-wrap">
            {trait.champions.map((champ) => {
              const locked = isUnlockableChampion(champ.mechanics);
              const champDisplay = isEn
                ? champ.name_en || champ.mechanics?.name_en || champ.name
                : champ.name;

              return (
                <button
                  key={champ.id}
                  type="button"
                  onClick={() => onInspectChampion(champ.id)}
                  className="group flex flex-col items-center gap-1 w-10 text-center cursor-pointer"
                  title={`${champDisplay} (${champ.cost}g)`}
                >
                  <EntityTrigger
                    type="unit"
                    id={champ.id}
                    focusable={false}
                    className="flex flex-col items-center gap-1 w-full"
                  >
                    <TraitUnitAvatar
                      iconUrl={champ.icon_url}
                      name={champDisplay}
                      cost={champ.cost}
                      isLocked={locked}
                      lockedLabel={t('db_champ_locked_badge')}
                    />
                    <span className="text-[10px] leading-tight font-medium text-[var(--text-secondary)] group-hover:text-[var(--accent-primary)] truncate w-full">
                      {champDisplay}
                    </span>
                  </EntityTrigger>
                </button>
              );
            })}
          </div>
        ) : (
          <span className="text-[11px] text-[var(--text-muted)]">
            {t('db_traits_units_empty')}
          </span>
        )}
      </div>
    </article>
  );
}

export const TraitsCodexTab: React.FC<TraitsCodexTabProps> = ({
  traits,
  champions,
  augments = [],
  activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19',
  initialSearch = '',
  onInspectChampion,
}) => {
  const { language, t } = usePreferences();
  const isEn = language === 'en';
  const setNumber = activeSetId.replace(/\D/g, '') || '19';
  const [search, setSearch] = useState(initialSearch);
  const [categoryFilter, setCategoryFilter] = useState<TraitCategoryFilter>('all');
  const [expandedBandId, setExpandedBandId] = useState<string>('TFT19_KDA');

  useEffect(() => {
    if (initialSearch) {
      setSearch(initialSearch);
    }
  }, [initialSearch]);

  // Champion lookup map for Prismatic Quest starter units
  const championsById = useMemo(() => {
    const map = new Map<string, StaticEntity>();
    for (const c of SET19_CHAMPIONS) {
      map.set(c.id.toLowerCase(), {
        id: c.id,
        set_id: 'TFT19',
        entity_type: 'champion',
        name: c.name,
        name_en: c.nameEn,
        icon_url: getSet19UnitArt(c.id) ?? c.icon,
        cost: c.cost,
        traits: c.traits,
        stats: {},
        mechanics: { type: c.isLocked ? 'unlockable' : 'standard', name_en: c.nameEn },
      });
    }
    for (const c of champions) {
      map.set(c.id.toLowerCase(), c);
    }
    return map;
  }, [champions]);

  // Section A: 5 Prismatic Quests
  const prismaticQuests = useMemo(
    () => getSet19PrismaticQuests({ entities: augments }),
    [augments]
  );

  // Section B: 10 Special Band Mechanics (9 from set-mechanic.ts + Rock)
  const bandMechanics = useMemo<BandMechanicCardData[]>(() => {
    const base9 = getSet19BandMechanics().map((b) => ({
      traitId: b.traitId,
      nameVi: b.nameVi,
      nameEn: b.nameEn,
      mechanicTitleVi: b.mechanicTitleVi,
      mechanicTitleEn: b.mechanicTitleEn,
      summaryVi: b.summaryVi,
      summaryEn: b.summaryEn,
      breakpoints: b.breakpoints,
      countingMode: (b.traitId === 'TFT19_KDA' ? 'stars' : 'units') as
        | 'units'
        | 'stars',
      iconUrl: TRAIT_ICON_BY_ID.get(b.traitId.toLowerCase()) || '',
      milestones: b.milestones,
    }));

    return [...base9, ROCK_MECHANIC_CARD];
  }, []);

  const resolvedTraits = useMemo((): ResolvedTraitEntry[] => {
    const champsByTrait = new Map<string, StaticEntity[]>();
    const champsByCanonicalKey = new Map<string, StaticEntity[]>();

    for (const champ of champions) {
      if (champ.cost < 1 || champ.cost > 7) continue;
      for (const rawT of champ.traits || []) {
        const tName = rawT.trim();
        if (!tName) continue;
        const list = champsByTrait.get(tName) || [];
        if (!list.some((existing) => existing.id === champ.id)) {
          list.push(champ);
        }
        champsByTrait.set(tName, list);

        const canonKey = canonicalTraitGroupKey(tName);
        if (canonKey) {
          const canonList = champsByCanonicalKey.get(canonKey) || [];
          if (!canonList.some((existing) => existing.id === champ.id)) {
            canonList.push(champ);
          }
          champsByCanonicalKey.set(canonKey, canonList);
        }
      }
    }

    for (const list of champsByTrait.values()) {
      list.sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name, 'vi'));
    }
    for (const list of champsByCanonicalKey.values()) {
      list.sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name, 'vi'));
    }

    const dbByName = new Map<string, StaticEntity>();
    for (const dbTrait of traits) {
      if (dbTrait.name && !dbTrait.name.startsWith('tft_')) {
        dbByName.set(dbTrait.name.toLowerCase(), dbTrait);
      }
    }

    const resolvedTraitMap = buildTraitEntityMap(traits, activeSetId);

    const seedById = new Map(SET19_TRAITS.map((trait) => [trait.id, trait]));
    const directory = traits.map((trait) => {
      const seed = seedById.get(trait.id);
      return {
        id: trait.id,
        name: trait.name,
        nameEn: trait.name_en || trait.name,
        type: trait.mechanics.trait_category ?? seed?.type ?? 'band',
        countingMode: seed?.countingMode,
        iconUrl: trait.icon_url,
        breakpoints: trait.stats.breakpoints ?? [],
        descriptionVi: trait.stats.descriptionVi || trait.stats.descriptionEn || trait.mechanics.desc_vi || '',
        descriptionEn: trait.stats.descriptionEn || trait.stats.descriptionVi || trait.mechanics.desc_en || '',
      };
    });

    return directory.map((st) => {
      const dbMatch =
        traits.find((trait) => trait.id === st.id) ||
        dbByName.get(st.name.toLowerCase()) ||
        resolveTraitEntity(st.name, resolvedTraitMap) ||
        resolveTraitEntity(st.nameEn, resolvedTraitMap) ||
        resolveTraitEntity(st.id, resolvedTraitMap);

      const canonKey = canonicalTraitGroupKey(st.name);
      const bp =
        dbMatch?.stats?.breakpoints && dbMatch.stats.breakpoints.length > 0
          ? dbMatch.stats.breakpoints
          : st.breakpoints;

      const memberIds = dbMatch?.mechanics.associated_units;
      const associated = memberIds
        ? champions.filter((champion) => memberIds.includes(champion.id))
        : champsByTrait.get(st.name) || (canonKey ? champsByCanonicalKey.get(canonKey) : undefined) || [];

      const isStars = st.countingMode === 'stars' || st.id === 'TFT19_KDA';
      const emblem = EMBLEM_BY_TRAIT_ID.get(st.id.toLowerCase());

      const descEnFromDb = dbMatch?.stats?.descriptionEn ||
        (dbMatch?.mechanics.trait_category ? st.descriptionEn : dbMatch?.mechanics.desc_en);

      return {
        id: dbMatch?.id || st.id,
        name: st.name,
        nameEn: dbMatch?.name_en || dbMatch?.mechanics?.name_en || st.nameEn,
        category: st.type,
        countingMode: st.countingMode || 'units',
        icon_url: st.iconUrl,
        descriptionVi: isCleanTraitText(dbMatch?.stats?.descriptionVi)
          ? dbMatch!.stats.descriptionVi!
          : st.descriptionVi,
        descriptionEn: isCleanTraitText(descEnFromDb)
          ? descEnFromDb!
          : st.descriptionEn,
        breakpoints: bp,
        tierEffects:
          dbMatch?.stats?.traitEffects && dbMatch.stats.traitEffects.length > 0
            ? dbMatch.stats.traitEffects
            : bp.map((count, idx) => ({
                minUnits: count,
                style:
                  bp.length === 1
                    ? 'gold'
                    : idx === bp.length - 1 && bp.length >= 3
                    ? 'prismatic'
                    : idx >= 2 || idx === bp.length - 1
                    ? 'gold'
                    : idx === 1
                    ? 'silver'
                    : 'bronze',
                descriptionVi: isStars
                  ? `Đạt tổng ${count}★ sao ${st.name} trên sân`
                  : `Kích hoạt mốc ${count} ${st.name}`,
                descriptionEn: isStars
                  ? `Reach ${count} total ${st.nameEn} stars on board`
                  : `Activate ${count} ${st.nameEn}`,
              })),
        emblem,
        uncraftableEmblemIcon: UNCRAFTABLE_EMBLEM_ICONS[st.id.toLowerCase()],
        champions: associated,
      };
    });
  }, [traits, champions, activeSetId]);

  const counts = useMemo(() => {
    return {
      all: resolvedTraits.length,
      band: resolvedTraits.filter((t) => t.category === 'band').length,
      unique: resolvedTraits.filter((t) => t.category === 'unique').length,
      class: resolvedTraits.filter((t) => t.category === 'class').length,
      emblem: resolvedTraits.filter((t) => Boolean(t.emblem || t.uncraftableEmblemIcon)).length,
    };
  }, [resolvedTraits]);

  const filteredTraits = useMemo(() => {
    return resolvedTraits.filter((tr) => {
      if (categoryFilter === 'band' && tr.category !== 'band') return false;
      if (categoryFilter === 'unique' && tr.category !== 'unique') return false;
      if (categoryFilter === 'class' && tr.category !== 'class') return false;
      if (categoryFilter === 'emblem' && !tr.emblem && !tr.uncraftableEmblemIcon) return false;

      return matchesCatalogSearch(search, tr.name, tr.nameEn, tr.descriptionVi, tr.descriptionEn,
        tr.emblem?.name, tr.emblem?.nameEn,
        ...tr.tierEffects.flatMap((effect) => [effect.descriptionEn, effect.descriptionVi]),
        ...tr.champions.flatMap((champion) => [champion.name, champion.name_en || champion.mechanics?.name_en]));
    });
  }, [resolvedTraits, categoryFilter, search]);

  const groupedTraits = useMemo(() => {
    const groups: Array<{
      id: 'band' | 'class' | 'unique';
      titleVi: string;
      titleEn: string;
      items: ResolvedTraitEntry[];
    }> = [
      {
        id: 'band',
        titleVi: 'Tộc (Ban Nhạc & Xuất Thân)',
        titleEn: 'Origins (Bands)',
        items: filteredTraits.filter((tr) => tr.category === 'band'),
      },
      {
        id: 'class',
        titleVi: 'Hệ (Vai Trò & Chiến Đấu)',
        titleEn: 'Classes',
        items: filteredTraits.filter((tr) => tr.category === 'class'),
      },
      {
        id: 'unique',
        titleVi: 'Độc Nhất (Nghệ Sĩ Độc Tấu)',
        titleEn: 'Unique (Solo)',
        items: filteredTraits.filter((tr) => tr.category === 'unique'),
      },
    ];
    return groups.filter((g) => g.items.length > 0);
  }, [filteredTraits]);

  const CATEGORY_PILLS: Array<{ id: TraitCategoryFilter; label: string }> = [
    { id: 'all', label: t('db_traits_cat_all', { count: counts.all }) },
    { id: 'band', label: t('db_traits_cat_band', { count: counts.band }) },
    { id: 'unique', label: t('db_traits_cat_unique', { count: counts.unique }) },
    { id: 'class', label: t('db_traits_cat_class', { count: counts.class }) },
    {
      id: 'emblem',
      label: t('db_traits_cat_emblem', { count: counts.emblem }),
    },
  ];

  return (
    <div className="space-y-5">
      {/* ── SECTION C: FULL 47-TRAIT DIRECTORY (14 BANDS, 19 SOLO ARTISTS, 14 CLASSES) ── */}
      <div className="surface-card p-3.5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              aria-label={isEn ? 'Search traits' : 'Tìm tộc hệ'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('db_traits_search_placeholder')}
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
            {t('db_traits_count', {
              filtered: filteredTraits.length,
              total: resolvedTraits.length,
            })}
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {CATEGORY_PILLS.map((pill) => (
            <button
              key={pill.id}
              type="button"
              aria-pressed={categoryFilter === pill.id}
              onClick={() => setCategoryFilter(pill.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors tabular-nums ${
                categoryFilter === pill.id
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                  : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Traits Directory (Grouped by Tộc / Hệ / Độc Nhất when viewing All) ── */}
      {filteredTraits.length === 0 ? (
        <div className="surface-card py-16 text-center space-y-2">
          <p className="text-sm font-semibold text-[var(--text-secondary)]">
            {t('db_traits_empty')}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategoryFilter('all');
            }}
            className="px-3 py-1.5 rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/35 text-xs font-semibold"
          >
            {t('db_traits_reset')}
          </button>
        </div>
      ) : categoryFilter === 'all' ? (
        <div className="space-y-6">
          {groupedTraits.map((group) => (
            <section key={group.id} className="space-y-3">
              <div className="flex items-center justify-between gap-2 px-1 pb-1.5 border-b border-[var(--divider-hairline)]">
                <h3 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                  {isEn ? group.titleEn : group.titleVi}
                </h3>
                <span className="text-[11px] font-mono font-bold text-[var(--text-muted)] tabular-nums">
                  {group.items.length}
                </span>
              </div>
              <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                {group.items.map((trait) => (
                  <TraitCard
                    key={trait.id}
                    trait={trait}
                    onInspectChampion={onInspectChampion}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
          {filteredTraits.map((trait) => (
            <TraitCard
              key={trait.id}
              trait={trait}
              onInspectChampion={onInspectChampion}
            />
          ))}
        </div>
      )}
      {prismaticQuests.length > 0 && (
        <details className="space-y-3 rounded-md border border-hairline bg-surface-low p-3">
          <summary className="cursor-pointer text-sm font-semibold text-on-surface">
            {isEn ? 'Prismatic quests and band mechanics' : 'Nhiệm vụ Kim Cương và cơ chế ban nhạc'}
          </summary>
      {/* ── SECTION A: 5 PRISMATIC QUESTS TABLE ── */}
      <section className="surface-card overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Crown className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                {t('db_traits_quests_title', { set: setNumber })}
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                {t('db_traits_quests_subtitle', { set: setNumber })}
              </p>
            </div>
          </div>

          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/35 tabular-nums self-start sm:self-auto">
            {t('db_traits_quests_badge')}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[var(--bg-slot)] border-b border-[var(--border-subtle)] text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <th className="py-2.5 px-3 whitespace-nowrap">{t('db_traits_col_quest')}</th>
                <th className="py-2.5 px-3 whitespace-nowrap">{t('db_traits_col_trait')}</th>
                <th className="py-2.5 px-3 whitespace-nowrap">{t('db_traits_col_stage')}</th>
                <th className="py-2.5 px-3 whitespace-nowrap">{t('db_traits_col_starters')}</th>
                <th className="py-2.5 px-3 min-w-[210px]">{t('db_traits_col_req')}</th>
                <th className="py-2.5 px-3 min-w-[210px]">{t('db_traits_col_reward')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
              {prismaticQuests.map((quest) => {
                const pairIds = QUEST_STARTER_IDS[quest.id] || [];
                const starterUnits = pairIds
                  .map((id) => championsById.get(id.toLowerCase()))
                  .filter((u): u is StaticEntity => Boolean(u));
                const traitIcon =
                  TRAIT_ICON_BY_ID.get(quest.traitId.toLowerCase()) || '';
                const questName = isEn ? quest.nameEn || quest.nameVi : quest.nameVi;

                return (
                  <tr
                    key={quest.id}
                    className="hover:bg-[var(--bg-elevated)] transition-colors align-top"
                  >
                    {/* Augment Icon + Name */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <EntityTrigger type="augment" id={quest.id}>
                        <div className="flex items-center gap-2 cursor-default">
                          <div className="w-8 h-8 rounded bg-[var(--bg-slot)] border border-[var(--accent-primary)]/40 overflow-hidden shrink-0">
                            <Image
                              src={quest.iconUrl}
                              alt={questName}
                              width={32}
                              height={32}
                              className="w-full h-full object-cover"
                              unoptimized
                            />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-[var(--text-primary)]">
                              {questName}
                            </div>
                            <div className="text-[10px] font-mono text-[var(--accent-primary)]">
                              {t('db_aug_prismatic')}
                            </div>
                          </div>
                        </div>
                      </EntityTrigger>
                    </td>

                    {/* Trait Icon + Name */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <EntityTrigger type="trait" id={quest.traitId}>
                        <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] cursor-default">
                          <TraitIcon
                            iconUrl={traitIcon}
                            name={quest.traitName}
                            size={28}
                            variant="bare"
                          />
                          <span className="text-xs font-bold text-[var(--text-primary)]">
                            {quest.traitName}
                          </span>
                        </div>
                      </EntityTrigger>
                    </td>

                    {/* Stage Appearance */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="inline-flex items-center px-2 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] font-mono font-bold text-[11px] text-[var(--text-secondary)] tabular-nums">
                        2-1 / 3-2 / 4-2
                      </span>
                    </td>

                    {/* Exact 2 Starter Units */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        {starterUnits.map((unit) => (
                          <StarterUnitPill
                            key={unit.id}
                            unit={unit}
                            isEn={isEn}
                            onInspectChampion={onInspectChampion}
                          />
                        ))}
                      </div>
                    </td>

                    {/* Quest Requirement */}
                    <td className="py-2.5 px-3 text-[11px] text-[var(--text-secondary)] leading-snug">
                      {isEn ? quest.questRequirementEn : quest.questRequirementVi}
                    </td>

                    {/* Ultimate Reward */}
                    <td className="py-2.5 px-3 text-[11px] font-medium text-[var(--text-primary)] leading-snug">
                      {isEn ? quest.rewardSummaryEn : quest.rewardSummaryVi}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── SECTION B: 10 SPECIAL BAND MECHANICS & LOOT TABLES ── */}
      <section className="surface-card overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--divider-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Music className="w-4 h-4 shrink-0" style={{ color: 'var(--tier-b)' }} />
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                {t('db_traits_bands_title')}
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                {t('db_traits_bands_subtitle')}
              </p>
            </div>
          </div>

          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-sm bg-[var(--bg-slot)] text-[var(--text-secondary)] tabular-nums self-start sm:self-auto">
            {t('db_traits_bands_badge')}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-px bg-[var(--divider-hairline)]">
          {bandMechanics.map((band) => {
            const isExpanded = expandedBandId === band.traitId;
            const formatBp = (bp: number) =>
              band.countingMode === 'stars' ? `${bp}★` : `${bp}`;
            const bandName = isEn ? band.nameEn : band.nameVi;
            const bandTitle = isEn ? band.mechanicTitleEn : band.mechanicTitleVi;
            const bandSummary = isEn ? band.summaryEn : band.summaryVi;

            return (
              <div
                key={band.traitId}
                className={`p-4 space-y-2.5 transition-colors ${
                  isExpanded
                    ? 'bg-[var(--bg-elevated)]'
                    : 'bg-[var(--bg-surface)] surface-row-hover'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <EntityTrigger
                    type="trait"
                    id={band.traitId}
                    className="flex items-center gap-2.5 min-w-0"
                  >
                    <TraitIcon iconUrl={band.iconUrl} name={bandName} size={34} variant="tile" />

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="text-sm font-bold text-[var(--text-primary)]">
                          {bandName}
                        </h3>
                        <span className="text-[11px] font-semibold text-[var(--accent-primary)]">
                          · {bandTitle}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[10px] font-mono font-bold text-[var(--text-secondary)] tabular-nums">
                          {t('db_traits_breakpoints_prefix')} {band.breakpoints.map(formatBp).join(' / ')}
                        </span>
                      </div>
                    </div>
                  </EntityTrigger>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setCategoryFilter('band');
                        setSearch(
                          band.traitId === 'TFT19_GuFeng'
                            ? isEn
                              ? 'Gu Feng'
                              : 'Cổ Phong'
                            : bandName
                        );
                      }}
                      className="px-2 py-1 rounded text-[10px] font-semibold bg-[var(--bg-slot)] hover:text-[var(--accent-primary)] text-[var(--text-secondary)] transition-colors"
                      title={
                        isEn
                          ? `Filter traits by ${bandName}`
                          : `Lọc danh mục theo ${bandName}`
                      }
                    >
                      {t('db_traits_band_units')}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedBandId((prev) =>
                          prev === band.traitId ? '' : band.traitId
                        )
                      }
                      className="px-2 py-1 rounded text-[10px] font-semibold bg-[var(--bg-slot)] hover:text-[var(--accent-primary)] text-[var(--text-primary)] transition-colors"
                    >
                      {isExpanded ? t('db_traits_band_collapse') : t('db_traits_band_details')}
                    </button>
                  </div>
                </div>

                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {bandSummary}
                </p>

                {/* Always show compact milestone table when expanded, or concise preview pills when collapsed */}
                {isExpanded ? (
                  <div className="border-t border-[var(--divider-hairline)] divide-y divide-[var(--divider-hairline)]">
                    {band.milestones.map((m) => (
                      <div
                        key={`${band.traitId}-${m.threshold}`}
                        className="py-1.5 flex items-start gap-2 text-[11px]"
                      >
                        <span className="font-mono font-bold shrink-0 tabular-nums text-[var(--accent-primary)]">
                          {isEn ? m.thresholdEn || m.threshold : m.threshold}
                        </span>
                        <span className="font-semibold text-[var(--text-primary)] shrink-0">
                          {isEn ? m.labelEn : m.labelVi}:
                        </span>
                        <span className="text-[var(--text-secondary)] leading-snug">
                          {isEn ? m.rewardEn : m.rewardVi}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                    {band.milestones.map((m) => (
                      <span
                        key={`${band.traitId}-pill-${m.threshold}`}
                        className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--bg-slot)]/75 text-[var(--text-secondary)] tabular-nums"
                      >
                        <strong className="text-[var(--accent-primary)]">
                          {isEn ? m.thresholdEn || m.threshold : m.threshold}
                        </strong>{' '}
                        {isEn ? m.labelEn : m.labelVi}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

        </details>
      )}
    </div>
  );
};
