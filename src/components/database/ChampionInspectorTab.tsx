'use client';

import { getSet19UnitArt } from '@/lib/data/set19-unit-art';
import React, { useState, useMemo, useCallback, useEffect } from 'react';
import Image from 'next/image';
import { StaticEntity, MetaComp, ChampionCost } from '@/types/tft';
import { getCostBorderColor } from '@/lib/utils';
import {
  parseMechanicBadge,
  isUnlockableChampion,
  getSet19UnlockConditions,
  getUnlockCategoryBadge,
  isTwoSlotUnit,
  ChampionUnlockConditionInfo,
} from '@/lib/adapters/set-mechanic';
import { parseChampionTelemetry, ParsedChampionTelemetry } from '@/lib/adapters/champion-ability';
import { computeChampionConditionalBuilds } from '@/lib/adapters/champion-builds';
import { SET19_CHAMPIONS, SET19_TRAITS } from '@/lib/adapters/set19-ground-truth';
import { resolveTrait } from '@/lib/adapters/entity-resolver';
import { usePreferences } from '@/context/PreferencesContext';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { TraitIcon } from '@/components/ui/TraitIcon';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { matchesCatalogSearch } from './catalog-search';
import {
  ADIcon,
  HPIcon,
  ManaIcon,
  ArmorIcon,
  MRIcon,
  ASIcon,
  RangeIcon,
  CoinIcon,
  UnlockCrestIcon,
  renderRichAbilityText,
} from '@/components/ui/StatIcons';
import {
  Search,
  X,
  ArrowUpRight,
  AlertTriangle,
  Users,
} from 'lucide-react';

interface ChampionInspectorTabProps {
  champions: StaticEntity[];
  traits: StaticEntity[];
  metaComps: MetaComp[];
  staticItems: StaticEntity[];
  selectedChampionId: string | null;
  onSelectChampion: (championId: string | null) => void;
  initialTraitFilter?: string;
  initialSearch?: string;
  initialView?: 'encyclopedia' | 'unlockables';
}

const COST_FILTERS: Array<{ labelVi: string; labelEn: string; value: number }> = [
  { labelVi: 'Tất Cả', labelEn: 'All', value: 0 },
  { labelVi: '1 Vàng', labelEn: '1-Cost', value: 1 },
  { labelVi: '2 Vàng', labelEn: '2-Cost', value: 2 },
  { labelVi: '3 Vàng', labelEn: '3-Cost', value: 3 },
  { labelVi: '4 Vàng', labelEn: '4-Cost', value: 4 },
  { labelVi: '5 Vàng', labelEn: '5-Cost', value: 5 },
  { labelVi: '7 Vàng', labelEn: '7-Cost', value: 7 },
];

type TabSubView = 'encyclopedia' | 'unlockables';
type UnlockFilter = 'all' | 'unlockable' | 'standard';
type StrategicTierFilter = 'all' | 'flexible' | 'capstone' | 'chase';

const SET19_NAME_EN_BY_ID = new Map<string, string>(
  SET19_CHAMPIONS.map((c) => [c.id.toLowerCase(), c.nameEn])
);

const SET19_TRAITS_EN_BY_ID = new Map<string, string[]>(
  SET19_CHAMPIONS.map((c) => [c.id.toLowerCase(), c.traitsEn])
);

const TRAIT_EN_BY_VI = new Map<string, string>(
  SET19_TRAITS.map((tr) => [tr.name.trim().toLowerCase(), tr.nameEn])
);

const STRATEGIC_TIER_META: Array<{
  id: 'flexible' | 'capstone' | 'chase';
  titleVi: string;
  titleEn: string;
  subtitleVi: string;
  subtitleEn: string;
}> = [
  {
    id: 'flexible',
    titleVi: '1. Tùy Chọn Linh Hoạt',
    titleEn: '1. Flexible Early/Mid Unlocks',
    subtitleVi: 'Mở khóa sớm/giữa trận qua điều kiện ghép đồ, vị trí hoặc nâng sao đầu trận',
    subtitleEn: 'Early/mid-game unlocks via item equips, board positioning, or star-up conditions',
  },
  {
    id: 'capstone',
    titleVi: '2. Mốc Đỉnh Cao 5 Vàng & Chủ Lực',
    titleEn: '2. 5-Cost Capstones & Carries',
    subtitleVi: 'Tướng 4–5 Vàng chủ lực cuối trận mở khóa khi đạt mốc sao, vàng hoặc chỉ số tộc',
    subtitleEn: 'Late-game 4–5 cost carries unlocked via star totals, gold thresholds, or trait quests',
  },
  {
    id: 'chase',
    titleVi: '3. Mục Tiêu Săn Đuổi 7 Vàng',
    titleEn: '3. 7-Cost Chase Exodia',
    subtitleVi: '4 Tướng Exodia 7 Vàng tối thượng (Baron Nashor [2 Ô], Rakan, Smeech, Sona)',
    subtitleEn: '4 ultimate 7-Cost Exodia units (Baron Nashor [2 Slots], Rakan, Smeech, Sona)',
  },
];

function resolveChampionNameEn(champion: StaticEntity): string | undefined {
  if (typeof champion.name_en === 'string' && champion.name_en.trim()) {
    return champion.name_en.trim();
  }
  const mech = champion.mechanics as unknown as Record<string, unknown> | undefined;
  if (typeof mech?.name_en === 'string' && mech.name_en.trim()) {
    return mech.name_en.trim();
  }
  return SET19_NAME_EN_BY_ID.get(champion.id.toLowerCase()) || champion.name;
}

function resolveChampionTraitsEn(champion: StaticEntity): string[] {
  const fromMech = champion.mechanics?.traits_en;
  if (Array.isArray(fromMech) && fromMech.length > 0) return fromMech;
  const fromGt = SET19_TRAITS_EN_BY_ID.get(champion.id.toLowerCase());
  if (fromGt && fromGt.length > 0) return fromGt;
  return (champion.traits || []).map(
    (tr) => TRAIT_EN_BY_VI.get(tr.trim().toLowerCase()) || tr
  );
}

function AkaliPairCallout({
  championsById,
  onSelectChampion,
}: {
  championsById: Map<string, StaticEntity>;
  onSelectChampion: (id: string) => void;
}) {
  const { language, t } = usePreferences();
  const isEn = language === 'en';
  const akaliKda =
    championsById.get('tft19_akalikda') ??
    SET19_CHAMPIONS.find((c) => c.id === 'TFT19_AkaliKDA');
  const akaliTd =
    championsById.get('tft19_akalitd') ??
    SET19_CHAMPIONS.find((c) => c.id === 'TFT19_AkaliTD');

  const kdaId = akaliKda?.id || 'TFT19_AkaliKDA';
  const tdId = akaliTd?.id || 'TFT19_AkaliTD';
  const kdaIcon = getSet19UnitArt(kdaId) ?? (
    akaliKda && 'icon_url' in akaliKda ? akaliKda.icon_url : akaliKda?.icon || ''
  );
  const tdIcon = getSet19UnitArt(tdId) ?? (
    akaliTd && 'icon_url' in akaliTd ? akaliTd.icon_url : akaliTd?.icon || ''
  );
  const goldBorder = getCostBorderColor(5);

  return (
    <div
      className="rounded-sm border p-4 space-y-3"
      style={{
        backgroundColor: 'var(--tier-s-bg)',
        borderColor: 'color-mix(in srgb, var(--tier-s) 38%, transparent)',
      }}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div
            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide"
            style={{ color: 'var(--tier-s)' }}
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{t('db_champ_akali_title')}</span>
          </div>
          {isEn ? (
            <p className="text-xs text-[var(--text-primary)] leading-relaxed">
              Each Set 19 match allows <strong className="font-bold">only ONE Akali variant to be unlocked</strong>. As soon as you complete the quest for{' '}
              <strong>Akali K/DA</strong> (12 unique K/DA star levels), <strong>Akali True Damage</strong> becomes{' '}
              <strong style={{ color: 'var(--tier-s)' }}>permanently locked</strong> for the rest of the match — and vice versa (stacking True Damage Bling permanently locks Akali K/DA).
            </p>
          ) : (
            <p className="text-xs text-[var(--text-primary)] leading-relaxed">
              Trong mỗi trận đấu Mùa 19, <strong className="font-bold">chỉ có thể mở khóa duy nhất một phiên bản Akali</strong>. Ngay khi bạn hoàn thành điều kiện mở khóa của{' '}
              <strong>Akali K/DA</strong> (12 cấp sao K/DA khác nhau), phiên bản <strong>Akali True Damage</strong> sẽ bị{' '}
              <strong style={{ color: 'var(--tier-s)' }}>khóa vĩnh viễn</strong> trong suốt ván đấu đó — và ngược lại (tích đủ Bling True Damage sẽ khóa vĩnh viễn Akali K/DA).
            </p>
          )}
        </div>

        {/* Both Akali Portraits + Name Pills wrapped in EntityTrigger */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <div
            role="button"
            tabIndex={0}
            onClick={() => onSelectChampion(kdaId)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectChampion(kdaId);
              }
            }}
            className="rounded-sm bg-[var(--bg-surface)] border border-[var(--border-strong)] hover:border-[var(--accent-primary)] surface-interactive text-left cursor-pointer"
          >
            <EntityTrigger
              type="unit"
              id={kdaId}
              focusable={false}
              className="flex items-center gap-2 px-2.5 py-1.5"
            >
              <div
                className="relative w-10 h-10 rounded-sm overflow-hidden bg-[var(--bg-slot)] shrink-0 champion-cost-border"
                style={{ border: `2px solid ${goldBorder}` }}
              >
                {kdaIcon ? (
                  <Image
                    src={kdaIcon}
                    alt="Akali K/DA"
                    width={40}
                    height={40}
                    className="w-full h-full object-cover"
                    unoptimized
                  />
                ) : (
                  <span className="w-full h-full flex items-center justify-center text-[10px] font-bold">
                    AK
                  </span>
                )}
              </div>
              <div className="leading-tight">
                <div className="inline-flex items-center gap-1 text-xs font-bold text-[var(--text-primary)]">
                  <UnlockCrestIcon size={12} />
                  <span>Akali K/DA</span>
                </div>
                <div className="text-[10px] font-mono text-[var(--text-muted)]">
                  {isEn ? '5g · K/DA · Slayer' : '5g · K/DA · Đồ Tể'}
                </div>
              </div>
            </EntityTrigger>
          </div>

          <span
            className="text-[11px] font-mono font-black px-1.5 py-0.5 rounded-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
            style={{ color: 'var(--tier-s)' }}
          >
            VS
          </span>

          <div
            role="button"
            tabIndex={0}
            onClick={() => onSelectChampion(tdId)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectChampion(tdId);
              }
            }}
            className="rounded-sm bg-[var(--bg-surface)] border border-[var(--border-strong)] hover:border-[var(--accent-primary)] surface-interactive text-left cursor-pointer"
          >
            <EntityTrigger
              type="unit"
              id={tdId}
              focusable={false}
              className="flex items-center gap-2 px-2.5 py-1.5"
            >
              <div
                className="relative w-10 h-10 rounded-sm overflow-hidden bg-[var(--bg-slot)] shrink-0 champion-cost-border"
                style={{ border: `2px solid ${goldBorder}` }}
              >
                {tdIcon ? (
                  <Image
                    src={tdIcon}
                    alt="Akali True Damage"
                    width={40}
                    height={40}
                    className="w-full h-full object-cover"
                    unoptimized
                  />
                ) : (
                  <span className="w-full h-full flex items-center justify-center text-[10px] font-bold">
                    AT
                  </span>
                )}
              </div>
              <div className="leading-tight">
                <div className="inline-flex items-center gap-1 text-xs font-bold text-[var(--text-primary)]">
                  <UnlockCrestIcon size={12} />
                  <span>Akali True Damage</span>
                </div>
                <div className="text-[10px] font-mono text-[var(--text-muted)]">
                  {isEn ? '5g · True Damage · Freestyle' : '5g · True Damage · Tự Do'}
                </div>
              </div>
            </EntityTrigger>
          </div>
        </div>
      </div>
    </div>
  );
}

function UnlockableGuideCard({
  item,
  isSelected,
  onSelect,
}: {
  item: ChampionUnlockConditionInfo;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const { language, t } = usePreferences();
  const isEn = language === 'en';
  const [imgErr, setImgErr] = useState(false);
  const borderColor = getCostBorderColor(item.cost);
  const isCost7 = item.cost === 7;
  const badge = getUnlockCategoryBadge(item.category, language);
  const isAkali = item.championId.toLowerCase().includes('akali');
  const displayName = isEn ? item.nameEn || item.name : item.name;
  const displayTraits = isEn ? item.traitsEn : item.traits;
  const displayCondition = isEn ? item.conditionEn : item.conditionVi;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`w-full text-left p-3 surface-card surface-interactive flex flex-col justify-between gap-2.5 group cursor-pointer ${
        isSelected
          ? 'bg-[var(--bg-elevated)] border-[var(--accent-primary)]'
          : 'hover:bg-[var(--bg-elevated)]'
      }`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <EntityTrigger type="unit" id={item.championId} focusable={false}>
            <div
              className={`relative w-11 h-11 rounded-sm overflow-hidden bg-[var(--bg-slot)] shrink-0 champion-cost-border group-hover:scale-105 transition-transform ${
                isCost7 ? 'cost-7-prismatic' : ''
              }`}
              style={{ border: `2px solid ${borderColor}` }}
            >
              {!imgErr && item.iconUrl ? (
                <Image
                  src={item.iconUrl}
                  alt={displayName}
                  width={44}
                  height={44}
                  className="w-full h-full object-cover"
                  unoptimized
                  onError={() => setImgErr(true)}
                />
              ) : (
                <div
                  className="w-full h-full flex items-center justify-center text-xs font-black bg-[var(--bg-slot)]"
                  style={{ color: borderColor }}
                >
                  {displayName.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>
          </EntityTrigger>

          <div className="min-w-0">
            <EntityTrigger
              type="unit"
              id={item.championId}
              focusable={false}
              className="flex items-center gap-1.5 flex-wrap"
            >
              <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors min-w-0">
                <UnlockCrestIcon size={12} />
                <span className="truncate">{displayName}</span>
              </span>
              <span
                className="inline-flex items-center gap-0.5 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-sm tabular-nums shrink-0"
                style={{
                  color: borderColor,
                  backgroundColor: `${borderColor}18`,
                }}
              >
                <CoinIcon size={10} />
                {item.cost}g
              </span>
              {item.slotsRequired === 2 && (
                <span
                  className="text-[9px] font-mono font-black px-1.5 py-0.5 rounded-sm shrink-0"
                  style={{
                    color: 'var(--cost-7)',
                    backgroundColor: 'var(--cost-7-bg)',
                  }}
                >
                  [{t('db_champ_2slots')}]
                </span>
              )}
            </EntityTrigger>

            <div className="flex items-center gap-1 flex-wrap mt-1">
              {displayTraits.map((tr, idx) => (
                <EntityTrigger key={`${tr}-${idx}`} type="trait" id={item.traits[idx] || tr} focusable={false}>
                  <span className="text-[10px] font-medium text-[var(--text-secondary)] bg-[var(--bg-slot)] px-1.5 py-0.5 rounded-sm">
                    {tr}
                  </span>
                </EntityTrigger>
              ))}
            </div>
          </div>
        </div>

        <span
          className={`shrink-0 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-sm border ${badge.badgeClass}`}
        >
          {badge.label}
        </span>
      </div>

      <div
        className={`border-l-2 px-2.5 py-1.5 text-[11px] leading-snug ${
          isAkali
            ? 'border-[var(--tier-s)] bg-[var(--tier-s-bg)] text-[var(--text-primary)]'
            : 'border-[var(--accent-primary)] bg-[var(--bg-slot)]/70 text-[var(--text-secondary)]'
        }`}
      >
        <span className="font-semibold text-[var(--text-primary)]">{t('db_champ_condition_label')} </span>
        {displayCondition}
      </div>
    </div>
  );
}

const ASSASSIN_ROLE_TRAITS = new Set([
  'sát thủ', 'đồ tể', 'tự do', 'slayer', 'freestyle', 'assassin', 'crowd diver',
]);
const MARKSMAN_ROLE_TRAITS = new Set([
  'thợ săn', 'xạ thủ', 'tốc kích', 'xạ thuật sư', '8-bit', 'swiftstriker', 'trickshot', 'rapidfire', 'marksman',
]);
const MAGE_ROLE_TRAITS = new Set([
  'thuật sư', 'pháp sư', 'thuật sĩ', 'thần đồng', 'arcanist', 'prodigy', 'spellweaver', 'tái diễn', 'encore',
]);
const TANK_ROLE_TRAITS = new Set([
  'tiên phong', 'vệ quân', 'dũng sĩ', 'hộ vệ', 'cự thạch', 'chủ xướng', 'vệ sĩ', 'guardian', 'warden', 'sentinel', 'juggernaut', 'frontman', 'bodyguard', 'cổ thụ',
]);
const FIGHTER_ROLE_TRAITS = new Set([
  'đấu sĩ', 'liên kích', 'song đấu', 'pentakill', 'bruiser', 'edgelord', 'duelist',
]);

const ROLE_NAMES: Record<string, [string, string]> = {
  ADFighter: ['Đấu sĩ vật lý', 'Attack Fighter'],
  APFighter: ['Đấu sĩ phép', 'Magic Fighter'],
  ADTank: ['Đỡ đòn vật lý', 'Attack Tank'],
  APTank: ['Đỡ đòn phép', 'Magic Tank'],
  ADCaster: ['Thuật sư vật lý', 'Attack Caster'],
  APCaster: ['Thuật sư phép', 'Magic Caster'],
  ADCarry: ['Xạ thủ vật lý', 'Attack Marksman'],
  APCarry: ['Xạ thủ phép', 'Magic Marksman'],
  ADSpecialist: ['Chuyên gia vật lý', 'Attack Specialist'],
  APSpecialist: ['Chuyên gia phép', 'Magic Specialist'],
  HybridSpecialist: ['Chuyên gia hỗn hợp', 'Hybrid Specialist'],
  ADReaper: ['Sát thủ vật lý', 'Attack Reaper'],
  APReaper: ['Sát thủ phép', 'Magic Reaper'],
};

function deriveChampionRole(
  champion: StaticEntity,
  telemetry: ParsedChampionTelemetry,
  isEn: boolean
): string {
  const officialRole = champion.mechanics.role && ROLE_NAMES[champion.mechanics.role];
  if (officialRole) return officialRole[isEn ? 1 : 0];

  const traitsLower = [
    ...(champion.traits || []),
    ...resolveChampionTraitsEn(champion),
  ].map((tr) => tr.trim().toLowerCase());
  const range = telemetry.range;
  const ad = telemetry.adByStar[0];
  const dmgType = telemetry.ability.damageType;

  if (traitsLower.some((tr) => ASSASSIN_ROLE_TRAITS.has(tr)) && range <= 2) {
    return isEn ? 'Assassin' : 'Sát Thủ';
  }
  if (
    range >= 3 &&
    (traitsLower.some((tr) => MARKSMAN_ROLE_TRAITS.has(tr)) || dmgType === 'physical' || ad >= 55)
  ) {
    return isEn ? 'Marksman' : 'Xạ Thủ';
  }
  if (
    range >= 2 &&
    (traitsLower.some((tr) => MAGE_ROLE_TRAITS.has(tr)) || dmgType === 'magic')
  ) {
    return isEn ? 'Magic Caster' : 'Thuật Sư Phép';
  }
  if (
    range <= 2 &&
    (traitsLower.some((tr) => TANK_ROLE_TRAITS.has(tr)) ||
      (telemetry.armor >= 45 && dmgType !== 'physical') ||
      telemetry.hpByStar[0] >= 850)
  ) {
    return isEn ? 'Tank' : 'Chống Chịu';
  }
  if (
    range <= 2 &&
    (traitsLower.some((tr) => FIGHTER_ROLE_TRAITS.has(tr)) || dmgType === 'physical' || ad >= 55)
  ) {
    return isEn ? 'Physical Fighter' : 'Đấu Sĩ Vật Lý';
  }
  return range >= 3
    ? isEn
      ? 'Magic Caster'
      : 'Thuật Sư Phép'
    : isEn
    ? 'Frontline Bruiser'
    : 'Đấu Sĩ';
}

function CompactChampion({ champion, isEn, onSelect }: {
  champion: StaticEntity;
  isEn: boolean;
  onSelect: () => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const name = isEn ? resolveChampionNameEn(champion) || champion.name : champion.name;
  const traits = isEn ? resolveChampionTraitsEn(champion) : champion.traits;
  const role = deriveChampionRole(champion, parseChampionTelemetry(champion, isEn ? 'en' : 'vi'), isEn);
  return (
    <button type="button" onClick={onSelect} aria-haspopup="dialog"
      className="flex min-h-[76px] min-w-0 items-center gap-2.5 rounded-md border border-hairline bg-surface-low px-2.5 py-2 text-left hover:bg-surface-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
      <span style={{ borderColor: getCostBorderColor(champion.cost) }}
        className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-md border-2 bg-surface-container text-on-surface">
        {champion.icon_url && !imageFailed ? (
          <Image src={champion.icon_url} alt="" width={48} height={48} unoptimized loading="lazy"
            className="size-full object-cover" onError={() => setImageFailed(true)} />
        ) : name.slice(0, 1)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-sm font-semibold text-on-surface">
          {name}
          {isUnlockableChampion(champion.mechanics) && (
            <span aria-label={isEn ? 'Unlockable' : 'Cần mở khóa'} className="shrink-0"><UnlockCrestIcon size={13} /></span>
          )}
        </span>
        <span className="block text-xs leading-snug text-on-surface-muted">{traits.join(' · ')}</span>
        <span className="block text-[11px] text-on-surface-muted">{role}</span>
      </span>
      <span className="shrink-0 text-xs font-bold tabular-nums" style={{ color: getCostBorderColor(champion.cost) }}>
        {champion.cost}<span className="sr-only"> {isEn ? 'gold' : 'vàng'}</span>
      </span>
    </button>
  );
}

function ChampionGridTile({
  champion,
  previewItems,
  isSelected,
  onSelect,
}: {
  champion: StaticEntity;
  previewItems: string[];
  isSelected: boolean;
  onSelect: () => void;
}) {
  const { language, t } = usePreferences();
  const isEn = language === 'en';
  const [imgErr, setImgErr] = useState(false);
  const [abilityImgErr, setAbilityImgErr] = useState(false);
  const [cardMode, setCardMode] = useState<'ability' | 'stats'>('ability');

  const borderColor = getCostBorderColor(champion.cost);
  const isCost7 = champion.cost === 7;
  const mechanic = parseMechanicBadge(champion.mechanics, language);
  const unlockable = isUnlockableChampion(champion.mechanics);
  const twoSlot = isTwoSlotUnit({
    slotsRequired:
      champion.mechanics && 'slotsRequired' in champion.mechanics
        ? champion.mechanics.slotsRequired
        : undefined,
    champion_id: champion.id,
    name: champion.name,
  });
  const telemetry = useMemo(
    () => parseChampionTelemetry(champion, language),
    [champion, language]
  );
  const nameEn = resolveChampionNameEn(champion);
  const displayName = isEn ? nameEn || champion.name : champion.name;
  const displayTraits = isEn
    ? resolveChampionTraitsEn(champion)
    : champion.traits || [];
  const rawTraits = champion.traits || [];
  const roleLabel = deriveChampionRole(champion, telemetry, isEn);

  const abilityIconUrl =
    telemetry.ability.icon_url &&
    telemetry.ability.icon_url !== champion.icon_url &&
    !telemetry.ability.icon_url.includes('placeholder') &&
    !/\.(tex|dds)$/i.test(telemetry.ability.icon_url)
      ? telemetry.ability.icon_url
      : '';

  const bannerUrl = getSet19UnitArt(champion.id, 'background') ?? champion.icon_url;

  return (
    <article
      className={`surface-card rounded-sm overflow-hidden flex flex-col transition-colors ${
        isSelected
          ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)]'
          : ''
      }`}
    >
      {/* ── Splash-Art Banner Header (116px) ── */}
      <div
        role="button"
        tabIndex={0}
        onClick={onSelect}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect();
          }
        }}
        className={`relative h-[116px] w-full overflow-hidden cursor-pointer group select-none ${
          isCost7 ? 'cost-7-prismatic' : ''
        }`}
        style={{
          backgroundColor: '#11141D',
          borderBottom: `2px solid ${borderColor}`,
        }}
      >
        {!imgErr && bannerUrl ? (
          <Image
            src={bannerUrl}
            alt={displayName}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
            className="object-cover object-[center_20%] transition-transform duration-300 group-hover:scale-[1.04]"
            unoptimized
            onError={() => setImgErr(true)}
          />
        ) : (
          <div
            className="absolute inset-0 flex items-center justify-center text-2xl font-black tracking-tight"
            style={{
              background: `radial-gradient(circle at 70% 35%, ${borderColor}26, #11141D 72%)`,
              color: `${borderColor}88`,
            }}
          >
            {displayName.slice(0, 2).toUpperCase()}
          </div>
        )}

        {/* Smooth dark bottom vignette gradient for crisp white text in Dark & Light modes */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0d1017]/95 via-[#0d1017]/60 to-[#0d1017]/30"
        />

        {/* Banner Overlay Content */}
        <div className="relative z-10 h-full p-3 flex flex-col justify-between">
          {/* Top Row: Name (left) + Cost / Unlock / 2Ô Pills (right) */}
          <div className="flex items-start justify-between gap-2">
            <EntityTrigger
              type="unit"
              id={champion.id}
              focusable={false}
              className="min-w-0 max-w-[65%]"
            >
              <div className="min-w-0">
                <h3 className="font-semibold text-[15px] text-white leading-tight drop-shadow-sm truncate group-hover:text-[#F5C518] transition-colors">
                  {displayName}
                </h3>
                {!isEn && nameEn && nameEn !== champion.name && (
                  <span className="block text-[10px] font-mono text-white/70 leading-tight truncate">
                    {nameEn}
                  </span>
                )}
              </div>
            </EntityTrigger>

            <div className="flex items-center gap-1 shrink-0">
              {twoSlot && (
                <span
                  className="inline-flex items-center px-1.5 py-0.5 rounded-sm text-[10px] font-mono font-bold border border-teal-300/40 text-teal-200 tabular-nums"
                  style={{ backgroundColor: 'rgba(13, 16, 23, 0.80)' }}
                  title={t('db_champ_2slots_full')}
                >
                  {t('db_champ_2slots')}
                </span>
              )}
              {unlockable && (
                <span
                  className="inline-flex items-center justify-center px-1.5 py-0.5 rounded-sm border border-[#F5C451]/45"
                  style={{ backgroundColor: 'rgba(13, 16, 23, 0.82)' }}
                  title={mechanic?.tooltip || t('db_champ_locked_badge')}
                >
                  <UnlockCrestIcon size={13} />
                </span>
              )}
              <span
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm text-[11px] font-mono font-bold tabular-nums border"
                style={{
                  backgroundColor: 'rgba(13, 16, 23, 0.82)',
                  borderColor: `${borderColor}88`,
                  color: isCost7 ? '#5EEAD4' : '#FFFFFF',
                }}
              >
                <CoinIcon size={11} />
                <span>{champion.cost}g</span>
              </span>
            </div>
          </div>

          {/* Bottom Row: Trait Pills (left) + Range & Role (right) */}
          <div className="flex items-end justify-between gap-2">
            <div className="flex items-center gap-1 flex-wrap min-w-0">
              {displayTraits.slice(0, 3).map((traitLabel, tIdx) => {
                const rawTrait = rawTraits[tIdx] || traitLabel;
                const traitIcon = resolveTrait(rawTrait)?.iconUrl;
                return (
                  <EntityTrigger
                    key={`${rawTrait}-${tIdx}`}
                    type="trait"
                    id={rawTrait}
                    focusable={false}
                  >
                    <span
                      className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-sm border border-white/15 text-white/95 whitespace-nowrap"
                      style={{ backgroundColor: 'rgba(13, 16, 23, 0.78)' }}
                    >
                      {traitIcon && (
                        <TraitIcon
                          iconUrl={traitIcon}
                          name={traitLabel}
                          size={20}
                          variant="bare"
                          tone="light"
                        />
                      )}
                      {traitLabel}
                    </span>
                  </EntityTrigger>
                );
              })}
            </div>

            <div className="text-right shrink-0 leading-tight">
              <div className="inline-flex items-center gap-1 text-[10px] font-mono text-white/80 tabular-nums">
                <RangeIcon size={11} />
                <span>
                  {isEn ? `Range ${telemetry.range}` : `Tầm đánh ${telemetry.range}`}
                </span>
              </div>
              <div className="text-[10px] font-semibold text-white/95 truncate max-w-[118px]">
                {roleLabel}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── In-Card Segmented Toggle (Kỹ năng | Chỉ số) ── */}
      <div className="px-3 py-2 flex items-center justify-between gap-2 border-b border-[var(--divider-hairline)]">
        <div
          className="inline-flex items-center rounded-sm bg-[var(--bg-slot)] p-0.5"
          role="tablist"
          aria-label={isEn ? 'Champion card view' : 'Chế độ xem thẻ tướng'}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            role="tab"
            aria-selected={cardMode === 'ability'}
            onClick={(e) => {
              e.stopPropagation();
              setCardMode('ability');
            }}
            className={`px-2.5 py-1 rounded-sm text-[11px] font-semibold transition-colors ${
              cardMode === 'ability'
                ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {isEn ? 'Ability' : 'Kỹ năng'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={cardMode === 'stats'}
            onClick={(e) => {
              e.stopPropagation();
              setCardMode('stats');
            }}
            className={`px-2.5 py-1 rounded-sm text-[11px] font-semibold transition-colors ${
              cardMode === 'stats'
                ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {isEn ? 'Stats' : 'Chỉ số'}
          </button>
        </div>

        <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold tabular-nums text-[var(--text-secondary)]">
          <ManaIcon size={12} />
          <span>
            {telemetry.manaMax > 0
              ? `${telemetry.manaStart}/${telemetry.manaMax}`
              : isEn
              ? 'Passive'
              : 'Nội tại'}
          </span>
        </span>
      </div>

      {/* ── Card Body (Kỹ năng or Chỉ số) ── */}
      <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
        {cardMode === 'ability' ? (
          <div className="space-y-2">
            {/* Ability Header Row */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {abilityIconUrl && !abilityImgErr ? (
                  <div className="w-7 h-7 rounded-sm overflow-hidden bg-[var(--bg-slot)] shrink-0">
                    <Image
                      src={abilityIconUrl}
                      alt={telemetry.ability.name}
                      width={28}
                      height={28}
                      className="w-full h-full object-cover"
                      unoptimized
                      onError={() => setAbilityImgErr(true)}
                    />
                  </div>
                ) : null}
                <h4 className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                  {telemetry.ability.name}
                </h4>
              </div>

              <span className="shrink-0 text-[10px] font-mono text-[var(--text-muted)] uppercase">
                {telemetry.ability.damageType === 'physical'
                  ? isEn
                    ? 'AD'
                    : 'VL'
                  : telemetry.ability.damageType === 'true'
                  ? isEn
                    ? 'True'
                    : 'Chuẩn'
                  : telemetry.ability.damageType === 'utility'
                  ? isEn
                    ? 'Util'
                    : 'Hỗ trợ'
                  : isEn
                  ? 'AP'
                  : 'Phép'}
              </span>
            </div>

            {/* Rich Ability Description */}
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {renderRichAbilityText(telemetry.ability.description)}
            </p>

            {/* Compact Unlockable Condition Hairline Strip */}
            {unlockable && mechanic?.tooltip && (
              <div className="pt-2 border-t border-[var(--divider-hairline)] flex items-start gap-1.5 text-[11px] leading-snug text-[var(--text-secondary)]">
                <UnlockCrestIcon size={13} className="mt-0.5 shrink-0" />
                <span>
                  <strong className="font-semibold text-[var(--text-primary)]">
                    {t('db_champ_condition_label')}{' '}
                  </strong>
                  {mechanic.tooltip}
                </span>
              </div>
            )}
          </div>
        ) : (
          /* ── Chỉ số View (Clean Tabular 2-Column Stat Table) ── */
          <div className="divide-y divide-[var(--divider-hairline)] text-xs tabular-nums">
            <div className="py-1.5 first:pt-0 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                <HPIcon size={13} />
                <span>{isEn ? 'Health (1★/2★/3★)' : 'Máu (1★/2★/3★)'}</span>
              </span>
              <span className="font-mono font-semibold text-[var(--text-primary)]">
                {telemetry.hpByStar[0]} / {telemetry.hpByStar[1]} / {telemetry.hpByStar[2]}
              </span>
            </div>

            <div className="py-1.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                <ADIcon size={13} />
                <span>{isEn ? 'Attack Damage' : 'SMCK (1★/2★/3★)'}</span>
              </span>
              <span className="font-mono font-semibold text-[var(--text-primary)]">
                {telemetry.adByStar[0]} / {telemetry.adByStar[1]} / {telemetry.adByStar[2]}
              </span>
            </div>

            <div className="grid grid-cols-2 divide-x divide-[var(--divider-hairline)]">
              <div className="py-1.5 pr-2.5 flex items-center justify-between gap-1">
                <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                  <ASIcon size={13} />
                  <span>{isEn ? 'Atk Speed' : 'Tốc Đánh'}</span>
                </span>
                <span className="font-mono font-semibold text-[var(--text-primary)]">
                  {telemetry.attackSpeed.toFixed(2)}
                </span>
              </div>
              <div className="py-1.5 pl-2.5 flex items-center justify-between gap-1">
                <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                  <ManaIcon size={13} />
                  <span>Mana</span>
                </span>
                <span className="font-mono font-semibold text-[var(--text-primary)]">
                  {telemetry.manaStart}/{telemetry.manaMax}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 divide-x divide-[var(--divider-hairline)]">
              <div className="py-1.5 pr-2.5 flex items-center justify-between gap-1">
                <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                  <ArmorIcon size={13} />
                  <span>{isEn ? 'Armor' : 'Giáp'}</span>
                </span>
                <span className="font-mono font-semibold text-[var(--text-primary)]">
                  {telemetry.armor}
                </span>
              </div>
              <div className="py-1.5 pl-2.5 flex items-center justify-between gap-1">
                <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                  <MRIcon size={13} />
                  <span>{isEn ? 'MR' : 'Kháng Phép'}</span>
                </span>
                <span className="font-mono font-semibold text-[var(--text-primary)]">
                  {telemetry.magicResist}
                </span>
              </div>
            </div>

            <div className="py-1.5 last:pb-0 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                <RangeIcon size={13} />
                <span>{isEn ? 'Attack Range' : 'Tầm Đánh'}</span>
              </span>
              <span className="font-mono font-semibold text-[var(--text-primary)]">
                {telemetry.range} {t('db_champ_range_unit')}
              </span>
            </div>
          </div>
        )}

        {/* Footer Strip: Top 3 BiS Mini-Icons + Details Button */}
        <div className="pt-2.5 border-t border-[var(--divider-hairline)] flex items-center justify-between gap-2">
          <div
            className="flex items-center gap-1.5 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] mr-0.5">
              BiS
            </span>
            {previewItems.slice(0, 3).map((itemId, idx) => (
              <EntityTrigger
                key={`${itemId}-${idx}`}
                type="item"
                id={itemId}
                focusable={false}
              >
                <ItemIcon item={itemId} size={20} showTooltip={false} />
              </EntityTrigger>
            ))}
          </div>

          <button
            type="button"
            onClick={onSelect}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:underline transition-colors"
          >
            <span>{isEn ? 'Details' : 'Chi tiết'}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}

export const ChampionInspectorTab: React.FC<ChampionInspectorTabProps> = ({
  champions,
  traits,
  metaComps,
  staticItems,
  selectedChampionId,
  onSelectChampion,
  initialTraitFilter = '',
  initialSearch = '',
  initialView,
}) => {
  const { language, t } = usePreferences();
  const isEn = language === 'en';
  const [subView, setSubView] = useState<TabSubView>(
    initialView ?? 'encyclopedia'
  );
  const [search, setSearch] = useState(initialSearch);
  const [costFilter, setCostFilter] = useState<number>(0);
  const [traitFilter, setTraitFilter] = useState<string>(initialTraitFilter);
  const [classFilter, setClassFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [showDetails, setShowDetails] = useState(false);
  const [unlockFilter, setUnlockFilter] = useState<UnlockFilter>('all');
  const [strategicTierFilter, setStrategicTierFilter] =
    useState<StrategicTierFilter>('all');

  const classNames = useMemo(() => new Set(traits
    .filter((trait) => trait.mechanics.trait_category === 'class')
    .map((trait) => trait.name)), [traits]);

  useEffect(() => {
    const isClass = classNames.has(initialTraitFilter);
    setTraitFilter(isClass ? '' : initialTraitFilter);
    setClassFilter(isClass ? initialTraitFilter : '');
  }, [initialTraitFilter, classNames]);

  useEffect(() => {
    setSearch(initialSearch);
    if (initialSearch) setSubView('encyclopedia');
  }, [initialSearch]);

  // Playable 1–7g units sorted by cost ascending then localized name
  const playableChampions = useMemo(() => {
    return [...champions]
      .filter((c) => c.cost >= 1 && c.cost <= 7)
      .sort((a, b) => {
        if (a.cost !== b.cost) return a.cost - b.cost;
        if (isEn) {
          const aEn = resolveChampionNameEn(a) || a.name;
          const bEn = resolveChampionNameEn(b) || b.name;
          return aEn.localeCompare(bEn, 'en');
        }
        return a.name.localeCompare(b.name, 'vi');
      });
  }, [champions, isEn]);

  const championsById = useMemo(() => {
    const map = new Map<string, StaticEntity>();
    for (const c of playableChampions) {
      map.set(c.id.toLowerCase(), c);
    }
    return map;
  }, [playableChampions]);

  const unlockConditions = useMemo(
    () => getSet19UnlockConditions({ entities: playableChampions, lang: language }),
    [playableChampions, language]
  );

  const allTraitOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of playableChampions) {
      const viList = c.traits || [];
      const enList = resolveChampionTraitsEn(c);
      viList.forEach((rawT, idx) => {
        const viName = rawT.trim();
        if (!viName) return;
        const enName = enList[idx] || TRAIT_EN_BY_VI.get(viName.toLowerCase()) || viName;
        if (!map.has(viName)) {
          map.set(viName, enName);
        }
      });
    }
    return Array.from(map.entries())
      .map(([value, nameEn]) => ({
        value,
        label: isEn ? nameEn : value,
      }))
      .sort((a, b) => a.label.localeCompare(b.label, isEn ? 'en' : 'vi'));
  }, [playableChampions, isEn]);

  // Precompute top 3 BiS items per champion for ultra-fast card preview
  const previewItemMap = useMemo(() => {
    const map = new Map<string, string[]>();
    if (!showDetails) return map;
    for (const c of playableChampions) {
      const b = computeChampionConditionalBuilds(c, metaComps, staticItems);
      map.set(
        c.id,
        b.standard.threeItems.items.map((i) => i.id)
      );
    }
    return map;
  }, [playableChampions, metaComps, staticItems, showDetails]);

  const roleOptions = useMemo(() => Array.from(new Set(playableChampions.flatMap((champ) => {
    const role = champ.mechanics.role;
    return role && ROLE_NAMES[role] ? [role] : [];
  }))).map((role) => ({ value: role, label: ROLE_NAMES[role][isEn ? 1 : 0] }))
    .sort((a, b) => a.label.localeCompare(b.label, language)), [playableChampions, isEn, language]);

  const filteredChampions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return playableChampions.filter((champ) => {
      if (costFilter > 0 && champ.cost !== costFilter) return false;
      if (traitFilter && !(champ.traits || []).includes(traitFilter)) return false;
      if (classFilter && !champ.traits.includes(classFilter)) return false;
      if (roleFilter && champ.mechanics.role !== roleFilter) return false;

      const isLocked = isUnlockableChampion(champ.mechanics);
      if (unlockFilter === 'unlockable' && !isLocked) return false;
      if (unlockFilter === 'standard' && isLocked) return false;

      if (q) {
        const telemetry = parseChampionTelemetry(champ, language);
        return matchesCatalogSearch(q, champ.name, resolveChampionNameEn(champ), champ.id,
          ...champ.traits, ...resolveChampionTraitsEn(champ), telemetry.ability.name, telemetry.ability.description);
      }

      return true;
    });
  }, [playableChampions, costFilter, traitFilter, classFilter, roleFilter, unlockFilter, search, language]);

  const filteredUnlockables = useMemo(() => {
    const q = search.trim().toLowerCase();
    return unlockConditions.filter((u) => {
      if (costFilter > 0 && u.cost !== costFilter) return false;
      if (traitFilter && !u.traits.includes(traitFilter)) return false;
      if (classFilter && !u.traits.includes(classFilter)) return false;
      if (strategicTierFilter !== 'all' && u.category !== strategicTierFilter) {
        return false;
      }
      if (q) {
        return (
          u.name.toLowerCase().includes(q) ||
          u.nameEn.toLowerCase().includes(q) ||
          u.conditionVi.toLowerCase().includes(q) ||
          u.conditionEn.toLowerCase().includes(q) ||
          u.traits.some((tr) => tr.toLowerCase().includes(q)) ||
          u.traitsEn.some((tr) => tr.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [unlockConditions, costFilter, traitFilter, classFilter, strategicTierFilter, search]);

  const clearFilters = useCallback(() => {
    setSearch('');
    setCostFilter(0);
    setTraitFilter('');
    setClassFilter('');
    setRoleFilter('');
    setUnlockFilter('all');
    setStrategicTierFilter('all');
  }, []);

  const hasActiveFilter =
    Boolean(search) ||
    costFilter > 0 ||
    Boolean(traitFilter) ||
    Boolean(classFilter) ||
    Boolean(roleFilter) ||
    unlockFilter !== 'all' ||
    strategicTierFilter !== 'all';

  return (
    <div className="space-y-4">
      {/* ── Seamless Sub-View Switcher (94 Champions Grid vs 32 Unlockables Guide) ── */}
      <div className="surface-card p-3.5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setSubView('encyclopedia')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-sm text-xs font-bold border transition-colors ${
                subView === 'encyclopedia'
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                  : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>{t('db_champ_subview_grid')}</span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-[var(--bg-surface)] tabular-nums">
                {playableChampions.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSubView('unlockables')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-bold border transition-colors ${
                subView === 'unlockables'
                  ? 'bg-[var(--tier-a-bg)] text-[var(--tier-a)] border-[var(--tier-a)]/45'
                  : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              <UnlockCrestIcon size={14} />
              <span>{t('db_champ_subview_unlocks')}</span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-[var(--bg-surface)] tabular-nums">
                {unlockConditions.length}
              </span>
            </button>
          </div>

          <span className="font-mono font-bold text-xs text-[var(--text-primary)] tabular-nums px-2.5 py-1 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] self-start sm:self-auto">
            {subView === 'unlockables'
              ? t('db_champ_unlock_count', {
                  filtered: filteredUnlockables.length,
                  total: unlockConditions.length,
                })
              : t('db_champ_count', {
                  filtered: filteredChampions.length,
                  total: playableChampions.length,
                })}
          </span>
        </div>

        {/* Search + Trait Select + Unlock Quick Filter */}
        <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              aria-label={isEn ? 'Search champions' : 'Tìm tướng'}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                subView === 'unlockables'
                  ? t('db_champ_search_unlocks')
                  : t('db_champ_search_grid')
              }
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

          {/* Trait Select (Unified CustomSelect) */}
          <CustomSelect
            value={traitFilter}
            onChange={setTraitFilter}
            options={[
              { value: '', label: classNames.size > 0 ? (isEn ? 'All origins' : 'Mọi tộc') : t('db_champ_all_traits') },
              ...allTraitOptions.filter((option) => !classNames.has(option.value)),
            ]}
            ariaLabel={isEn ? 'Filter by origin' : 'Lọc theo tộc'}
            fixedWidthClass="w-full md:w-[150px]"
            size="sm"
          />

          {classNames.size > 0 && (
            <CustomSelect value={classFilter} onChange={setClassFilter}
              options={[{ value: '', label: isEn ? 'All classes' : 'Mọi hệ' },
                ...allTraitOptions.filter((option) => classNames.has(option.value))]}
              ariaLabel={isEn ? 'Filter by class' : 'Lọc theo hệ'}
              fixedWidthClass="w-full md:w-[150px]" size="sm" />
          )}

          {subView === 'encyclopedia' && roleOptions.length > 0 && (
            <CustomSelect value={roleFilter} onChange={setRoleFilter}
              options={[{ value: '', label: isEn ? 'All roles' : 'Mọi vai trò' }, ...roleOptions]}
              ariaLabel={isEn ? 'Filter by role' : 'Lọc theo vai trò'}
              fixedWidthClass="w-full md:w-[170px]" size="sm" />
          )}

          {/* Unlockable / Strategic Tier Pills */}
          {subView === 'encyclopedia' ? (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setUnlockFilter((prev) =>
                    prev === 'unlockable' ? 'all' : 'unlockable'
                  )
                }
                className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-semibold border transition-colors ${
                  unlockFilter === 'unlockable'
                    ? 'bg-[var(--tier-a-bg)] text-[var(--tier-a)] border-[var(--tier-a)]/40'
                    : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                <UnlockCrestIcon size={12} />
                <span>{t('db_champ_filter_unlockable', { count: unlockConditions.length })}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setUnlockFilter((prev) =>
                    prev === 'standard' ? 'all' : 'standard'
                  )
                }
                className={`h-8 px-2.5 rounded-md text-xs font-semibold border transition-colors ${
                  unlockFilter === 'standard'
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                    : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t('db_champ_filter_standard', {
                  count: playableChampions.length - unlockConditions.length,
                })}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1 shrink-0 flex-wrap">
              {(
                [
                  { id: 'all', label: t('db_champ_tier_all') },
                  { id: 'flexible', label: t('db_champ_tier_flexible') },
                  { id: 'capstone', label: t('db_champ_tier_capstone') },
                  { id: 'chase', label: t('db_champ_tier_chase') },
                ] as const
              ).map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setStrategicTierFilter(tier.id)}
                  className={`h-8 px-2.5 rounded-md text-[11px] font-semibold border transition-colors ${
                    strategicTierFilter === tier.id
                      ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                      : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tier.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {subView === 'encyclopedia' && (
          <button type="button" aria-pressed={showDetails} onClick={() => setShowDetails(!showDetails)}
            className="min-h-8 rounded-md border border-hairline px-2.5 text-xs font-semibold text-on-surface hover:bg-surface-container aria-pressed:bg-primary-container">
            {showDetails ? (isEn ? 'Compact view' : 'Xem gọn') : (isEn ? 'Show abilities and stats' : 'Hiện kỹ năng và chỉ số')}
          </button>
        )}

        {/* Bottom Row: Cost Pills 1g–7g */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            {COST_FILTERS.map(({ labelVi, labelEn, value }) => {
              const isSelected = costFilter === value;
              const dotColor =
                value > 0 ? getCostBorderColor(value as ChampionCost) : undefined;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setCostFilter(value)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors ${
                    isSelected
                      ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/45'
                      : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {dotColor && (
                    <span
                      className="w-2 h-2 rounded-sm"
                      style={{ backgroundColor: dotColor }}
                    />
                  )}
                  <span>{isEn ? labelEn : labelVi}</span>
                </button>
              );
            })}

            {hasActiveFilter && (
              <button
                type="button"
                onClick={clearFilters}
                className="px-2 py-1 rounded text-[11px] font-semibold text-rose-700 dark:text-rose-400 hover:underline transition-colors"
              >
                {t('db_champ_reset_filters')}
              </button>
            )}
          </div>

          <span className="hidden sm:inline text-[11px] text-[var(--text-muted)]">
            {t('db_champ_click_hint')}
          </span>
        </div>
      </div>

      {/* ── VIEW 1: CẨM NANG 36 TƯỚNG MỞ KHÓA (3 STRATEGIC TIERS + AKALI CALLOUT) ── */}
      {subView === 'unlockables' ? (
        <div className="space-y-5">
          {/* Unmistakable Mutually-Exclusive Akali Warning Callout */}
          <AkaliPairCallout
            championsById={championsById}
            onSelectChampion={(id) => onSelectChampion(id)}
          />

          {filteredUnlockables.length === 0 ? (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg py-14 text-center space-y-2">
              <p className="text-sm font-semibold text-[var(--text-secondary)]">
                {t('db_champ_empty_unlocks')}
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="px-3 py-1.5 rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/35 text-xs font-semibold"
              >
                {t('db_champ_show_all_unlocks')}
              </button>
            </div>
          ) : (
            STRATEGIC_TIER_META.map((tier) => {
              const itemsInTier = filteredUnlockables.filter(
                (u) => u.category === tier.id
              );
              if (itemsInTier.length === 0) return null;

              const badge = getUnlockCategoryBadge(tier.id, language);

              return (
                <section key={tier.id} className="space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 px-1">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                          {isEn ? tier.titleEn : tier.titleVi}
                        </h2>
                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border tabular-nums ${badge.badgeClass}`}
                        >
                          {t('db_champ_units_count', { count: itemsInTier.length })}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        {isEn ? tier.subtitleEn : tier.subtitleVi}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                    {itemsInTier.map((item) => (
                      <UnlockableGuideCard
                        key={item.championId}
                        item={item}
                        isSelected={selectedChampionId === item.championId}
                        onSelect={() => onSelectChampion(item.championId)}
                      />
                    ))}
                  </div>
                </section>
              );
            })
          )}
        </div>
      ) : (
        /* ── VIEW 2: FULL 94-CHAMPION ENCYCLOPEDIA GRID ── */
        <>
          {/* Compact Unlockables Reminder & Akali Quick Strip when viewing encyclopedia */}
          {(!hasActiveFilter || search.toLowerCase().includes('akali')) && (
            <AkaliPairCallout
              championsById={championsById}
              onSelectChampion={(id) => onSelectChampion(id)}
            />
          )}

          {filteredChampions.length === 0 ? (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg py-16 text-center space-y-2">
              <p className="text-sm font-semibold text-[var(--text-secondary)]">
                {t('db_champ_empty_grid')}
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="px-3 py-1.5 rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/35 text-xs font-semibold hover:opacity-90 transition-opacity"
              >
                {t('db_champ_show_all_grid')}
              </button>
            </div>
          ) : (
            <div className={`grid gap-2 sm:grid-cols-2 ${showDetails ? 'xl:grid-cols-3' : 'lg:grid-cols-3 2xl:grid-cols-4'}`}>
              {filteredChampions.map((champ) => showDetails ? (
                <ChampionGridTile
                  key={champ.id}
                  champion={champ}
                  previewItems={previewItemMap.get(champ.id) || []}
                  isSelected={selectedChampionId === champ.id}
                  onSelect={() => onSelectChampion(champ.id)}
                />
              ) : (
                <CompactChampion key={champ.id} champion={champ} isEn={isEn} onSelect={() => onSelectChampion(champ.id)} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
