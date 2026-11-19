'use client';

import React, { useCallback, useMemo, useState } from 'react';
import Image from 'next/image';
import { ChevronDown, Lock, Search, ShieldAlert, X } from 'lucide-react';
import { ChampionCost, MetaComp, StaticEntity } from '@/types/tft';
import { getCostBorderColor } from '@/lib/utils';
import {
  getUnlockCategory,
  getUnlockCategoryBadge,
  getUnlockCondition,
  isTwoSlotUnit,
  isUnlockableChampion,
} from '@/lib/adapters/set-mechanic';
import {
  ChampionConditionalBuilds,
  computeChampionConditionalBuilds,
} from '@/lib/adapters/champion-builds';
import { isNonPlayableUnit } from '@/lib/adapters/entity-resolver';
import { SET19_CHAMPIONS, SET19_TRAITS } from '@/lib/adapters/set19-ground-truth';
import { ItemMeta } from '@/lib/items';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { usePreferences } from '@/context/PreferencesContext';
import { buildSet19FallbackChampions, foldDiacritics } from './item-flex-utils';

const COST_FILTERS: Array<{ labelVi: string; labelEn: string; value: number }> = [
  { labelVi: 'Tất Cả', labelEn: 'All', value: 0 },
  { labelVi: '1g', labelEn: '1g', value: 1 },
  { labelVi: '2g', labelEn: '2g', value: 2 },
  { labelVi: '3g', labelEn: '3g', value: 3 },
  { labelVi: '4g', labelEn: '4g', value: 4 },
  { labelVi: '5g', labelEn: '5g', value: 5 },
  { labelVi: '7g', labelEn: '7g', value: 7 },
];

interface ChampionCardProps {
  champion: StaticEntity;
  builds: ChampionConditionalBuilds;
  resolveTraitId: (traitName: string) => string;
  isOpen: boolean;
  isEn: boolean;
  onToggle: () => void;
}

function ChampionCard({
  champion,
  builds,
  resolveTraitId,
  isOpen,
  isEn,
  onToggle,
}: ChampionCardProps) {
  const [imgErr, setImgErr] = useState(false);
  const borderColor = getCostBorderColor(champion.cost);
  const isCost7 = champion.cost === 7;
  const isUnlockable = isUnlockableChampion(champion.mechanics);
  const unlockCategory = getUnlockCategory(champion.mechanics);
  const unlockBadge = isUnlockable
    ? getUnlockCategoryBadge(unlockCategory, isEn ? 'en' : 'vi')
    : null;
  const unlockCondition = isUnlockable
    ? getUnlockCondition(champion.mechanics, isEn ? 'en' : 'vi')
    : null;
  const slotsRequired =
    (champion.mechanics &&
    'slotsRequired' in champion.mechanics &&
    typeof champion.mechanics.slotsRequired === 'number'
      ? champion.mechanics.slotsRequired
      : undefined) ?? (isTwoSlotUnit({ champion_id: champion.id, name: champion.name }) ? 2 : 1);
  const isTwoSlot = slotsRequired === 2;

  const displayName =
    (isEn
      ? champion.name_en || champion.mechanics?.name_en
      : champion.name) || champion.name;
  const displayTraits =
    (isEn && champion.mechanics?.traits_en && champion.mechanics.traits_en.length > 0
      ? champion.mechanics.traits_en
      : champion.traits) || [];

  const bisItems: ItemMeta[] = builds.standard.threeItems.items.slice(0, 3);
  const flexItems: ItemMeta[] = builds.standard.threeItemsFlex.items.slice(0, 3);
  const topArtifact = builds.withArtifact[0]?.items[0];
  const topEmblem = builds.withEmblem[0]?.items[0];
  const stats = champion.stats;

  return (
    <div
      className={`border rounded-md overflow-hidden transition-colors duration-150 ${
        isOpen
          ? 'border-[var(--accent-primary)]/50 bg-[var(--bg-surface)]'
          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
      }`}
    >
      {/* ── Collapsed Row Button ── */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="w-full text-left flex items-center gap-2.5 p-2.5 select-none cursor-pointer"
      >
        {/* Avatar */}
        <EntityTrigger
          type="unit"
          id={champion.id}
          focusable={false}
          ariaLabel={displayName}
          className="shrink-0"
        >
          <div
            className={`relative rounded-[8px] overflow-hidden bg-[var(--bg-slot)] champion-cost-border ${
              isCost7 ? 'cost-7-prismatic champion-cost-7' : ''
            }`}
            style={{
              width: 42,
              height: 42,
              border: isCost7 ? '2px solid var(--cost-7)' : `2px solid ${borderColor}`,
              boxShadow: isCost7 ? undefined : `0 0 6px ${borderColor}20`,
            }}
          >
            {!imgErr && champion.icon_url ? (
              <Image
                src={champion.icon_url}
                alt={displayName}
                width={42}
                height={42}
                className="w-full h-full object-cover"
                unoptimized
                onError={() => setImgErr(true)}
              />
            ) : (
              <div
                className="w-full h-full flex items-center justify-center text-[11px] font-bold bg-[var(--bg-slot)]"
                style={{ color: borderColor }}
              >
                {displayName.slice(0, 2)}
              </div>
            )}

            {isUnlockable && (
              <span
                aria-hidden="true"
                className="absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded bg-amber-500/95 text-neutral-950 flex items-center justify-center shadow"
              >
                <Lock className="w-2.5 h-2.5" strokeWidth={2.5} aria-hidden="true" />
              </span>
            )}
          </div>
        </EntityTrigger>

        {/* Name, Badges & Trait Pills */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
              {displayName}
            </span>

            <span
              className="text-[9px] font-bold px-1.5 py-0.5 rounded tabular-nums border leading-none"
              style={{
                color: borderColor,
                borderColor: `${borderColor}55`,
                backgroundColor: `${borderColor}18`,
              }}
            >
              {champion.cost}g
            </span>

            {isTwoSlot && (
              <span
                className="text-[9px] font-black px-1.5 py-0.5 rounded border leading-none tabular-nums"
                style={{
                  color: 'var(--cost-7)',
                  backgroundColor: 'var(--cost-7-bg)',
                  borderColor: 'color-mix(in srgb, var(--cost-7) 45%, transparent)',
                }}
              >
                2 Ô
              </span>
            )}

            {unlockBadge && (
              <span
                className={`inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded border leading-none ${unlockBadge.badgeClass}`}
              >
                <Lock className="w-2.5 h-2.5 shrink-0" strokeWidth={2.4} aria-hidden="true" />
                <span>{unlockBadge.label}</span>
              </span>
            )}
          </div>

          {/* Trait pills */}
          {displayTraits.length > 0 && (
            <div className="flex items-center gap-1 mt-1 flex-wrap">
              {displayTraits.slice(0, 4).map((trait, idx) => {
                const rawTrait = champion.traits?.[idx] || trait;
                return (
                  <EntityTrigger
                    key={`${champion.id}-trait-${rawTrait}`}
                    type="trait"
                    id={resolveTraitId(rawTrait)}
                    focusable={false}
                    ariaLabel={trait}
                  >
                    <span className="text-[9px] font-medium text-[var(--text-secondary)] bg-[var(--bg-slot)] px-1.5 py-0.5 rounded border border-[var(--border-subtle)] leading-none">
                      {trait}
                    </span>
                  </EntityTrigger>
                );
              })}
            </div>
          )}

          {/* Compact Unlock Condition Preview */}
          {unlockCondition && (
            <p className="text-[10px] text-[var(--text-muted)] mt-1 flex items-center gap-1 min-w-0">
              <Lock className="w-2.5 h-2.5 shrink-0 text-amber-500" strokeWidth={2.2} aria-hidden="true" />
              <span className="truncate">{unlockCondition}</span>
            </p>
          )}
        </div>

        {/* 3 BiS Items Preview (Guaranteed for all 94 champions) */}
        <div className="flex items-center gap-1 shrink-0">
          {bisItems.map((item, i) => (
            <EntityTrigger
              key={`${champion.id}-bis-mini-${item.id}-${i}`}
              type="item"
              id={item.id}
              focusable={false}
              ariaLabel={item.name}
            >
              <ItemIcon
                item={item.id}
                name={item.name}
                size={22}
                showTooltip={false}
              />
            </EntityTrigger>
          ))}
        </div>

        <ChevronDown
          size={14}
          className={`shrink-0 text-[var(--text-muted)] transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* ── Expanded Detail Panel ── */}
      {isOpen && (
        <div className="border-t border-[var(--border-subtle)] p-3 bg-[var(--bg-slot)] space-y-3">
          {/* Archetype + Slot Size */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
              {isEn ? builds.archetypeLabelEn : builds.archetypeLabelVi}
            </span>
            {isTwoSlot && (
              <span
                className="text-[10px] font-bold px-2 py-0.5 rounded border"
                style={{
                  color: 'var(--cost-7)',
                  backgroundColor: 'var(--cost-7-bg)',
                  borderColor: 'color-mix(in srgb, var(--cost-7) 40%, transparent)',
                }}
              >
                {isEn ? '2 Ô · Occupies 2 Hex Slots' : '2 Ô · Chiếm 2 ô bàn cờ'}
              </span>
            )}
          </div>

          {/* Unlockable condition callout */}
          {isUnlockable && unlockCondition && (
            <div
              className="border rounded p-2.5 space-y-1"
              style={{
                backgroundColor: 'var(--tier-a-bg)',
                borderColor: 'color-mix(in srgb, var(--tier-a) 35%, transparent)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-[10px] font-bold uppercase tracking-widest flex items-center gap-1"
                  style={{ color: 'var(--tier-a)' }}
                >
                  <ShieldAlert size={11} />
                  {isEn ? 'Set 19 Unlock Condition' : 'Điều Kiện Mở Khóa Mùa 19'}
                </span>
                {unlockBadge && (
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${unlockBadge.badgeClass}`}
                  >
                    {unlockBadge.label}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
                {unlockCondition}
              </p>
            </div>
          )}

          {/* Base Stats Grid (when available from DB) */}
          {stats && Object.keys(stats).length > 0 && (
            <div>
              <span className="text-[9px] font-bold uppercase tracking-widest text-[var(--text-muted)] mb-1.5 block">
                {isEn ? 'Base Stats (1★)' : 'Chỉ Số Cơ Bản (1 Sao)'}
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {stats.hp !== undefined && <StatCell label={isEn ? 'HP' : 'Máu'} value={stats.hp} />}
                {stats.attackDamage !== undefined && (
                  <StatCell label={isEn ? 'AD' : 'SMCK'} value={stats.attackDamage} />
                )}
                {stats.attackSpeed !== undefined && (
                  <StatCell label={isEn ? 'AS' : 'Tốc Đánh'} value={stats.attackSpeed} isDecimal />
                )}
                {stats.armor !== undefined && (
                  <StatCell label={isEn ? 'Armor' : 'Giáp'} value={stats.armor} />
                )}
                {stats.magicResist !== undefined && (
                  <StatCell label={isEn ? 'MR' : 'Kháng Phép'} value={stats.magicResist} />
                )}
                {stats.range !== undefined && (
                  <StatCell label={isEn ? 'Range' : 'Tầm Đánh'} value={stats.range} />
                )}
                {stats.initialMana !== undefined && stats.maxMana !== undefined && (
                  <StatCell
                    label={isEn ? 'Mana' : 'Năng Lượng'}
                    value={`${stats.initialMana}/${stats.maxMana}`}
                    isString
                  />
                )}
              </div>
            </div>
          )}

          {/* Traits */}
          {displayTraits.length > 0 && (
            <div>
              <span className="text-[9px] font-bold uppercase tracking-widest text-[var(--text-muted)] mb-1.5 block">
                {isEn ? 'Traits' : 'Tộc & Hệ'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {displayTraits.map((trait, idx) => {
                  const rawTrait = champion.traits?.[idx] || trait;
                  return (
                    <EntityTrigger
                      key={`${champion.id}-detail-trait-${rawTrait}`}
                      type="trait"
                      id={resolveTraitId(rawTrait)}
                      focusable={false}
                      ariaLabel={trait}
                    >
                      <span className="text-[11px] font-semibold text-[var(--text-primary)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2 py-1 rounded">
                        {trait}
                      </span>
                    </EntityTrigger>
                  );
                })}
              </div>
            </div>
          )}

          {/* Recommended BiS & Flex Builds */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded p-2 space-y-1.5">
              <span className="text-[9px] font-bold uppercase tracking-widest text-[var(--accent-primary)] block">
                {isEn ? '3 Core BiS Items' : '3 Đồ Chuẩn (BiS)'}
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                {bisItems.map((item, i) => (
                  <EntityTrigger
                    key={`${champion.id}-bis-full-${item.id}-${i}`}
                    type="item"
                    id={item.id}
                    focusable={false}
                    ariaLabel={item.name}
                  >
                    <div className="flex items-center gap-1.5 pr-1.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)]">
                      <ItemIcon
                        item={item.id}
                        name={item.name}
                        size={24}
                        showTooltip={false}
                      />
                      <span className="text-[10px] font-medium text-[var(--text-secondary)]">
                        {item.name}
                      </span>
                    </div>
                  </EntityTrigger>
                ))}
              </div>
            </div>

            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded p-2 space-y-1.5">
              <span className="text-[9px] font-bold uppercase tracking-widest text-[var(--text-muted)] block">
                {isEn ? 'Flex & Conditional' : 'Đồ Linh Hoạt & Tạo Tác / Ấn'}
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {flexItems.map((item, i) => (
                  <EntityTrigger
                    key={`${champion.id}-flex-${item.id}-${i}`}
                    type="item"
                    id={item.id}
                    focusable={false}
                    ariaLabel={item.name}
                  >
                    <ItemIcon
                      item={item.id}
                      name={item.name}
                      size={22}
                      showTooltip={false}
                    />
                  </EntityTrigger>
                ))}
                {topArtifact && (
                  <EntityTrigger
                    type="item"
                    id={topArtifact.id}
                    focusable={false}
                    ariaLabel={topArtifact.name}
                  >
                    <div className="p-0.5 rounded border border-[var(--border-strong)] bg-[var(--bg-slot)]">
                      <ItemIcon
                        item={topArtifact.id}
                        name={topArtifact.name}
                        size={22}
                        showTooltip={false}
                      />
                    </div>
                  </EntityTrigger>
                )}
                {topEmblem && (
                  <EntityTrigger
                    type="item"
                    id={topEmblem.id}
                    focusable={false}
                    ariaLabel={topEmblem.name}
                  >
                    <div className="p-0.5 rounded border border-[var(--border-strong)] bg-[var(--tier-a-bg)]">
                      <ItemIcon
                        item={topEmblem.id}
                        name={topEmblem.name}
                        size={22}
                        showTooltip={false}
                      />
                    </div>
                  </EntityTrigger>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCell({
  label,
  value,
  isDecimal = false,
  isString = false,
}: {
  label: string;
  value: number | string;
  isDecimal?: boolean;
  isString?: boolean;
}) {
  const displayValue =
    isDecimal && typeof value === 'number'
      ? value.toFixed(2)
      : isString
      ? value
      : typeof value === 'number'
      ? value.toLocaleString()
      : value;

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded p-1.5 text-center">
      <div className="text-[11px] font-bold font-mono tabular-nums text-[var(--text-primary)]">
        {displayValue}
      </div>
      <div className="text-[8px] text-[var(--text-muted)] uppercase tracking-wider mt-0.5">
        {label}
      </div>
    </div>
  );
}

interface ChampionEncyclopediaProps {
  champions: StaticEntity[];
  items?: StaticEntity[];
  traits: StaticEntity[];
  metaComps: MetaComp[];
  activeSetId: string;
}

export function ChampionEncyclopedia({
  champions,
  items = [],
  traits,
  metaComps,
  activeSetId,
}: ChampionEncyclopediaProps) {
  const { language } = usePreferences();
  const isEn = language === 'en';
  const isSet19 = activeSetId.toUpperCase().includes('19');

  const [search, setSearch] = useState('');
  const [costFilter, setCostFilter] = useState<number>(0);
  const [traitFilter, setTraitFilter] = useState<string>('');
  const [unlockableOnly, setUnlockableOnly] = useState(false);
  const [openChampion, setOpenChampion] = useState<string | null>(null);

  // Guarantee all 94 playable Set 19 champions (1g–7g) even if DB is empty/partial
  const effectiveChampions = useMemo((): StaticEntity[] => {
    const validIncoming = (champions || []).filter(
      (c) =>
        c &&
        c.id &&
        !isNonPlayableUnit(c.id) &&
        c.cost >= 1 &&
        c.cost <= 7 &&
        (!isSet19 || !/^(?:da_18_|da_|tft18_)/i.test(c.id))
    );

    if (!isSet19) {
      return validIncoming;
    }

    const fallbackChamps = buildSet19FallbackChampions(activeSetId);
    if (validIncoming.length === 0) {
      return fallbackChamps;
    }

    const byKey = new Map<string, StaticEntity>();
    const gtById = new Map(SET19_CHAMPIONS.map((c) => [c.id.toLowerCase(), c]));

    for (const champ of validIncoming) {
      const gt = gtById.get(champ.id.toLowerCase());
      const merged: StaticEntity = gt
        ? {
            ...champ,
            name_en: champ.name_en || champ.mechanics?.name_en || gt.nameEn,
            traits: gt.traits,
            stats: {
              ...champ.stats,
              range: champ.stats?.range && champ.stats.range > 1 ? champ.stats.range : gt.range ?? champ.stats?.range ?? 1,
            },
            mechanics: gt.isLocked
              ? {
                  ...champ.mechanics,
                  type: 'unlockable',
                  name_en: champ.mechanics?.name_en || gt.nameEn,
                  traits_en: gt.traitsEn,
                  isLocked: true,
                  unlockCategory:
                    (champ.mechanics && 'unlockCategory' in champ.mechanics
                      ? champ.mechanics.unlockCategory
                      : undefined) || gt.unlockCategory,
                  unlockCondition_vi:
                    (champ.mechanics && 'unlockCondition_vi' in champ.mechanics
                      ? champ.mechanics.unlockCondition_vi
                      : undefined) || gt.unlockCondition_vi,
                  unlockCondition_en:
                    (champ.mechanics && 'unlockCondition_en' in champ.mechanics
                      ? champ.mechanics.unlockCondition_en
                      : undefined) || gt.unlockCondition_en,
                  slotsRequired:
                    (champ.mechanics && 'slotsRequired' in champ.mechanics
                      ? champ.mechanics.slotsRequired
                      : undefined) ?? gt.slotsRequired,
                }
              : {
                  ...champ.mechanics,
                  type: champ.mechanics?.type || 'standard',
                  name_en: champ.mechanics?.name_en || gt.nameEn,
                  traits_en: gt.traitsEn,
                },
          }
        : champ;
      byKey.set(champ.id.toLowerCase(), merged);
    }

    for (const fb of fallbackChamps) {
      if (!byKey.has(fb.id.toLowerCase())) {
        byKey.set(fb.id.toLowerCase(), fb);
      }
    }

    return Array.from(byKey.values()).sort(
      (a, b) => a.cost - b.cost || a.name.localeCompare(b.name, 'vi')
    );
  }, [champions, isSet19, activeSetId]);

  // Trait ID lookup so <EntityTrigger type="trait" id={...}> resolves cleanly
  const traitIdLookup = useMemo(() => {
    const map = new Map<string, string>();
    for (const tr of SET19_TRAITS) {
      map.set(tr.id.toLowerCase(), tr.id);
      map.set(tr.name.toLowerCase(), tr.id);
      map.set(tr.nameEn.toLowerCase(), tr.id);
    }
    for (const tr of traits) {
      if (!tr?.id) continue;
      map.set(tr.id.toLowerCase(), tr.id);
      if (tr.name) map.set(tr.name.toLowerCase(), tr.id);
      const en = tr.name_en || tr.mechanics?.name_en;
      if (en) map.set(en.toLowerCase(), tr.id);
    }
    return map;
  }, [traits]);

  const resolveTraitId = useCallback(
    (traitName: string): string => {
      if (!traitName) return traitName;
      return traitIdLookup.get(traitName.trim().toLowerCase()) || traitName;
    },
    [traitIdLookup]
  );

  // Precompute conditional BiS builds for ALL 94 champions
  const buildsByChampId = useMemo(() => {
    const map = new Map<string, ChampionConditionalBuilds>();
    for (const champ of effectiveChampions) {
      map.set(
        champ.id,
        computeChampionConditionalBuilds(champ, metaComps, items, language)
      );
    }
    return map;
  }, [effectiveChampions, metaComps, items, language]);

  const unlockCount = useMemo(
    () =>
      effectiveChampions.filter((c) => isUnlockableChampion(c.mechanics)).length,
    [effectiveChampions]
  );

  // Bilingual trait options for filter dropdown (canonical VI key + localized VI/EN label)
  const traitOptions = useMemo((): Array<{ key: string; labelVi: string; labelEn: string }> => {
    const enByVi = new Map<string, string>();
    for (const tr of SET19_TRAITS) {
      enByVi.set(tr.name, tr.nameEn);
    }
    for (const tr of traits) {
      if (tr?.name) {
        const en = tr.name_en || tr.mechanics?.name_en;
        if (en) enByVi.set(tr.name, en);
      }
    }

    const traitMap = new Map<string, { key: string; labelVi: string; labelEn: string }>();
    for (const champ of effectiveChampions) {
      const viList = champ.traits ?? [];
      const enList = champ.mechanics?.traits_en ?? [];
      viList.forEach((tVi, idx) => {
        if (!tVi || traitMap.has(tVi)) return;
        const labelEn = enList[idx] || enByVi.get(tVi) || tVi;
        traitMap.set(tVi, { key: tVi, labelVi: tVi, labelEn });
      });
    }

    return Array.from(traitMap.values()).sort((a, b) =>
      isEn
        ? a.labelEn.localeCompare(b.labelEn, 'en')
        : a.labelVi.localeCompare(b.labelVi, 'vi')
    );
  }, [effectiveChampions, traits, isEn]);

  // Filtered champions
  const filtered = useMemo((): StaticEntity[] => {
    const qRaw = search.toLowerCase().trim();
    const qFolded = foldDiacritics(qRaw);
    return effectiveChampions.filter((champ) => {
      if (costFilter > 0 && champ.cost !== costFilter) return false;
      if (traitFilter && !champ.traits?.includes(traitFilter)) return false;
      if (unlockableOnly && !isUnlockableChampion(champ.mechanics)) return false;
      if (qRaw) {
        const nameVi = champ.name.toLowerCase();
        const nameEn = (
          champ.name_en ||
          champ.mechanics?.name_en ||
          ''
        ).toLowerCase();
        const idLower = champ.id.toLowerCase();
        const traitsVi = champ.traits || [];
        const traitsEn = champ.mechanics?.traits_en || [];
        const unlockText = (
          getUnlockCondition(champ.mechanics, isEn ? 'en' : 'vi') || ''
        ).toLowerCase();

        const matchesDirect =
          nameVi.includes(qRaw) ||
          nameEn.includes(qRaw) ||
          idLower.includes(qRaw) ||
          unlockText.includes(qRaw) ||
          traitsVi.some((t) => t.toLowerCase().includes(qRaw)) ||
          traitsEn.some((t) => t.toLowerCase().includes(qRaw));

        if (matchesDirect) return true;

        return (
          foldDiacritics(nameVi).includes(qFolded) ||
          foldDiacritics(unlockText).includes(qFolded) ||
          traitsVi.some((t) => foldDiacritics(t).includes(qFolded))
        );
      }
      return true;
    });
  }, [effectiveChampions, costFilter, traitFilter, unlockableOnly, search, isEn]);

  const toggleChampion = useCallback((id: string) => {
    setOpenChampion((prev) => (prev === id ? null : id));
  }, []);

  return (
    <div className="space-y-4">
      {/* ── Filter Bar ── */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-3 space-y-3">
        {/* Search + Trait + Unlock Toggle + Count */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search
              size={12}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="text"
              placeholder={
                isEn
                  ? 'Search champion (VI/EN), trait or unlock condition...'
                  : 'Tìm tướng (VI/EN), tộc/hệ hoặc điều kiện mở khóa...'
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-md pl-7 pr-8 py-1.5 text-[12px] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label={isEn ? 'Clear search' : 'Xóa tìm kiếm'}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Trait select */}
          <div className="relative">
            <select
              value={traitFilter}
              onChange={(e) => setTraitFilter(e.target.value)}
              aria-label={isEn ? 'Filter by trait' : 'Lọc theo tộc/hệ'}
              className="appearance-none bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded-md pl-2.5 pr-7 py-1.5 text-[11px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              <option value="">
                {isEn ? 'All Traits' : 'Tất Cả Tộc/Hệ'}
              </option>
              {traitOptions.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {isEn ? opt.labelEn : opt.labelVi}
                </option>
              ))}
            </select>
            <ChevronDown
              size={11}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
            />
          </div>

          {/* Unlockable toggle */}
          <button
            type="button"
            onClick={() => setUnlockableOnly((v) => !v)}
            aria-pressed={unlockableOnly}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1.5 rounded-md border transition-colors cursor-pointer tabular-nums"
            style={
              unlockableOnly
                ? {
                    color: 'var(--tier-a)',
                    backgroundColor: 'var(--tier-a-bg)',
                    borderColor:
                      'color-mix(in srgb, var(--tier-a) 40%, transparent)',
                  }
                : {
                    color: 'var(--text-secondary)',
                    backgroundColor: 'transparent',
                    borderColor: 'var(--border-subtle)',
                  }
            }
          >
            <Lock className="w-3 h-3 shrink-0" strokeWidth={2.2} aria-hidden="true" />
            <span>{isEn ? `Unlockable (${unlockCount})` : `Mở Khóa (${unlockCount})`}</span>
          </button>

          {/* Result count */}
          <span className="text-[11px] text-[var(--text-muted)] font-mono tabular-nums ml-auto">
            {filtered.length}/{effectiveChampions.length} {isEn ? 'units' : 'tướng'}
          </span>
        </div>

        {/* Cost filter pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {COST_FILTERS.map(({ labelVi, labelEn, value }) => (
            <button
              key={value}
              type="button"
              onClick={() => setCostFilter(value)}
              className={`text-[11px] font-semibold px-2.5 py-1 rounded border transition-colors cursor-pointer tabular-nums ${
                costFilter === value
                  ? value === 0
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                    : getCostPillClass(value as ChampionCost)
                  : 'bg-transparent text-[var(--text-muted)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              }`}
            >
              {isEn ? labelEn : labelVi}
            </button>
          ))}
        </div>
      </div>

      {/* ── Champion List ── */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Search size={28} className="text-[var(--text-muted)] opacity-50 mb-3" />
          <p className="text-sm text-[var(--text-secondary)]">
            {isEn ? 'No champions found' : 'Không tìm thấy tướng nào'}
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {isEn ? 'Try adjusting your filters' : 'Thử thay đổi bộ lọc'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {filtered.map((champ) => {
            const builds =
              buildsByChampId.get(champ.id) ??
              computeChampionConditionalBuilds(champ, metaComps, items);
            return (
              <ChampionCard
                key={champ.id}
                champion={champ}
                builds={builds}
                resolveTraitId={resolveTraitId}
                isOpen={openChampion === champ.id}
                isEn={isEn}
                onToggle={() => toggleChampion(champ.id)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

function getCostPillClass(cost: ChampionCost): string {
  switch (cost) {
    case 1:
      return 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/40';
    case 2:
      return 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30';
    case 3:
      return 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30';
    case 4:
      return 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30';
    case 5:
      return 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30';
    case 7:
      return 'bg-teal-500/15 text-teal-800 dark:text-teal-300 border-teal-500/35';
    default:
      return 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/40';
  }
}
