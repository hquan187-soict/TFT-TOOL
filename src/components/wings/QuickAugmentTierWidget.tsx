'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { EntityTelemetry, StaticEntity, TelemetryTier } from '@/types/tft';
import {
  createEntityResolverIndex,
  deduplicateAugments,
  getLocalizedEntityDescription,
  getLocalizedEntityName,
  normalizeEntitySlug,
  resolveAugment,
} from '@/lib/adapters/entity-resolver';
import { SET19_AUGMENTS, SET19_HERO_AUGMENT_IDS } from '@/lib/adapters/set19-ground-truth';
import { usePreferences } from '@/context/PreferencesContext';
import { useOptionalEntityTooltip } from '@/contexts/EntityTooltipContext';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { loadClientStaticEntities } from './HoverItemMatrixWidget';
import { Hexagon, Search, X } from 'lucide-react';

export interface QuickAugmentTierWidgetProps {
  staticEntities?: StaticEntity[];
  entityTelemetry?: EntityTelemetry[];
  inDrawer?: boolean;
}

type RarityFilter = 'all' | '1' | '2' | '3';
type TierFilter = 'all' | 'S' | 'A';
type SpecialFilter = 'all' | 'quest' | 'hero';

interface AugmentCatalogEntry {
  id: string;
  nameVi: string;
  nameEn: string;
  searchFolded: string;
  descVi: string;
  descEn: string;
  iconUrl: string;
  rarity: '1' | '2' | '3' | null;
  stageTags: string[];
  tier: TelemetryTier | null;
  isPrismaticQuest: boolean;
  isHeroAugment: boolean;
}

const VALID_TIERS = new Set<string>(['S', 'A', 'B', 'C', 'D']);

function foldSearchText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function sanitizeCleanDescription(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '';
  const cleaned = raw
    .replace(/@[^@]+@/g, '')
    .replace(/\{[0-9a-fA-F]{8}\}/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/%i:[A-Za-z0-9_]+%/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!cleaned || cleaned === 'null') return '';
  return cleaned;
}

function getTierBadgeStyle(tier: TelemetryTier): React.CSSProperties {
  const lower = tier.toLowerCase();
  return {
    color: `var(--tier-${lower})`,
    backgroundColor: `var(--tier-${lower}-bg)`,
    borderColor: `var(--tier-${lower})`,
  };
}

function decodeRarityFromStageTags(tags?: string[]): '1' | '2' | '3' | null {
  if (!Array.isArray(tags)) return null;
  if (tags.includes('prismatic')) return '3';
  if (tags.includes('gold')) return '2';
  if (tags.includes('silver')) return '1';
  return null;
}

function inferRarityFallback(
  stageTags: string[],
  mechRarity?: string,
  gtTier?: 'silver' | 'gold' | 'prismatic',
  isPrismaticQuest?: boolean,
  iconUrl?: string
): '1' | '2' | '3' | null {
  const fromTags = decodeRarityFromStageTags(stageTags);
  if (fromTags) return fromTags;
  if (isPrismaticQuest || mechRarity === 'prismatic' || gtTier === 'prismatic') return '3';
  if (mechRarity === 'gold' || gtTier === 'gold') return '2';
  if (mechRarity === 'silver' || gtTier === 'silver') return '1';
  if (iconUrl) {
    const lower = iconUrl.toLowerCase();
    if (/[-_]iii\./.test(lower)) return '3';
    if (/[-_]ii\./.test(lower)) return '2';
    if (/[-_]i\./.test(lower)) return '1';
  }
  return null;
}

function extractMechanicsTier(entity: StaticEntity): TelemetryTier | null {
  const mech = entity.mechanics as unknown as Record<string, unknown> | undefined;
  if (!mech || typeof mech.tier !== 'string') return null;
  const upper = mech.tier.toUpperCase();
  return VALID_TIERS.has(upper) ? (upper as TelemetryTier) : null;
}

function EntryThumb({
  src,
  alt,
  isPrismaticQuest,
  isHeroAugment,
}: {
  src: string;
  alt: string;
  isPrismaticQuest: boolean;
  isHeroAugment: boolean;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const borderCls = isPrismaticQuest
    ? 'border-[var(--accent-primary)]/60'
    : isHeroAugment
    ? 'border-amber-500/60'
    : 'border-[var(--border-subtle)]';

  if (!src || failed || src.includes('placeholder') || /\.(tex|dds)$/i.test(src)) {
    return (
      <div
        className={`w-6 h-6 rounded bg-[var(--bg-slot)] border flex items-center justify-center shrink-0 ${borderCls}`}
      >
        <Hexagon
          className={`w-3.5 h-3.5 ${
            isPrismaticQuest
              ? 'text-[var(--accent-primary)]'
              : isHeroAugment
              ? 'text-amber-500'
              : 'text-[var(--text-muted)]'
          }`}
          strokeWidth={1.75}
        />
      </div>
    );
  }

  return (
    <div
      className={`w-6 h-6 rounded bg-[var(--bg-slot)] border flex items-center justify-center shrink-0 overflow-hidden ${borderCls}`}
    >
      <Image
        src={src}
        alt={alt}
        width={22}
        height={22}
        unoptimized
        onError={() => setFailed(true)}
        className="w-[22px] h-[22px] object-cover"
      />
    </div>
  );
}

export const QuickAugmentTierWidget: React.FC<QuickAugmentTierWidgetProps> = ({
  staticEntities,
  entityTelemetry,
}) => {
  const { language, t } = usePreferences();
  const tooltipCtx = useOptionalEntityTooltip();
  const syncStaticData = tooltipCtx?.syncStaticData;
  const [fallbackEntities, setFallbackEntities] = useState<StaticEntity[]>(
    []
  );
  const [query, setQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [rarityFilter, setRarityFilter] = useState<RarityFilter>('all');
  const [specialFilter, setSpecialFilter] = useState<SpecialFilter>('all');
  const [browseAll, setBrowseAll] = useState(false);

  const hasPropEntities = Boolean(staticEntities && staticEntities.length > 0);

  useEffect(() => {
    if (hasPropEntities) return;
    let active = true;
    loadClientStaticEntities().then((rows) => {
      if (active && rows.length > 0) {
        setFallbackEntities(rows);
        syncStaticData?.(rows);
      }
    });
    return () => {
      active = false;
    };
  }, [hasPropEntities, syncStaticData]);

  const entities = useMemo(
    () => (hasPropEntities ? staticEntities ?? [] : fallbackEntities),
    [hasPropEntities, staticEntities, fallbackEntities]
  );

  const resolverIndex = useMemo(
    () => createEntityResolverIndex(entities),
    [entities]
  );

  // Build safe O(1) telemetry map (gracefully empty if entity_telemetry lacks augments)
  const telemetryByKey = useMemo(() => {
    const map = new Map<string, EntityTelemetry>();
    if (!Array.isArray(entityTelemetry) || entityTelemetry.length === 0) {
      return map;
    }
    for (const row of entityTelemetry) {
      if (!row || !row.id) continue;
      map.set(row.id, row);
      map.set(row.id.toLowerCase(), row);
      const slug = normalizeEntitySlug(row.id, 'augment');
      if (slug && !map.has(slug)) {
        map.set(slug, row);
      }
    }
    return map;
  }, [entityTelemetry]);

  // Unified Set 19 Augment Catalog (`static_entities` + `SET19_AUGMENTS` Quests/Hero Augments; 0 Set 18 Wisps)
  const catalog = useMemo<AugmentCatalogEntry[]>(() => {
    const candidates: AugmentCatalogEntry[] = [];

    const gtById = new Map(SET19_AUGMENTS.map((a) => [a.id.toLowerCase(), a]));
    const gtByName = new Map(SET19_AUGMENTS.map((a) => [a.name.toLowerCase(), a]));

    const lookupTelemetryTier = (id: string, fallbackTier: TelemetryTier | null): TelemetryTier | null => {
      const slug = normalizeEntitySlug(id, 'augment');
      const hit =
        telemetryByKey.get(id) ??
        telemetryByKey.get(id.toLowerCase()) ??
        (slug ? telemetryByKey.get(slug) : undefined);
      if (hit && VALID_TIERS.has(hit.tier)) {
        return hit.tier;
      }
      return fallbackTier;
    };

    // 1. Synced Set 19 & Evergreen Augments from static_entities (exclude all Set 18 leftovers & Set revival suffixes)
    for (const ent of entities) {
      if (ent.entity_type !== 'augment') continue;
      if (
        /^(?:da_18_|da_|tft18_)/i.test(ent.id) ||
        /_item$/i.test(ent.id) ||
        /_set\d+$/i.test(ent.id) ||
        /_pairs$/i.test(ent.id) ||
        ent.icon_url?.includes('set18_mechanicicon') ||
        ent.icon_url?.includes('zaps/wands') ||
        (!ent.mechanics?.rarity &&
          !ent.mechanics?.stage_tags?.length &&
          !ent.mechanics?.desc_vi &&
          !gtById.has(ent.id.toLowerCase()))
      ) {
        continue;
      }

      const resolved = resolveAugment(ent.id, {
        index: resolverIndex,
        lang: language,
      });
      const nameVi = (resolved?.nameVi || getLocalizedEntityName(ent, 'vi') || '').trim();
      if (!nameVi || nameVi === 'null' || /[@{}<>]/.test(nameVi)) continue;

      const idLower = ent.id.toLowerCase();
      const nameEn = (resolved?.nameEn || getLocalizedEntityName(ent, 'en') || nameVi).trim();
      const descVi = sanitizeCleanDescription(
        resolved?.descVi || getLocalizedEntityDescription(ent, 'vi')
      );
      const descEn =
        sanitizeCleanDescription(
          resolved?.descEn || getLocalizedEntityDescription(ent, 'en')
        ) || descVi;

      const mech = ent.mechanics;
      const gtMatch = gtById.get(idLower) ?? gtByName.get(nameVi.toLowerCase());
      const resolvedNameVi =
        gtMatch?.isPrismaticQuest && gtMatch.name ? gtMatch.name : nameVi;
      const isPrismaticQuest = Boolean(
        mech?.is_prismatic_quest ||
          mech?.isPrismaticQuest ||
          gtMatch?.isPrismaticQuest ||
          /PrismaticTour/i.test(ent.id)
      );
      const isHeroAugment = Boolean(
        mech?.is_hero_augment ||
          mech?.isHeroAugment ||
          gtMatch?.isHeroAugment ||
          SET19_HERO_AUGMENT_IDS.has(idLower)
      );

      const stageTags = resolved?.stageTags || mech?.stage_tags || [];
      const iconUrl = resolved?.iconUrl || ent.icon_url;
      const rarity = inferRarityFallback(
        stageTags,
        mech?.rarity,
        gtMatch?.tier,
        isPrismaticQuest,
        iconUrl
      );
      const tier = lookupTelemetryTier(ent.id, extractMechanicsTier(ent));

      candidates.push({
        id: ent.id,
        nameVi: resolvedNameVi,
        nameEn,
        searchFolded: foldSearchText(`${resolvedNameVi} ${nameVi} ${nameEn}`),
        descVi,
        descEn,
        iconUrl,
        rarity,
        stageTags,
        tier,
        isPrismaticQuest,
        isHeroAugment,
      });
    }

    // 2. Append Set 19 Quests / 6 Hero Augments / Key Set 19 Augments (preferring TFT19_)
    for (const aug of SET19_AUGMENTS) {
      const rarity: '1' | '2' | '3' =
        aug.tier === 'prismatic' ? '3' : aug.tier === 'gold' ? '2' : '1';

      candidates.push({
        id: aug.id,
        nameVi: aug.name,
        nameEn: aug.nameEn,
        searchFolded: foldSearchText(`${aug.name} ${aug.nameEn}`),
        descVi: sanitizeCleanDescription(aug.descriptionVi),
        descEn: sanitizeCleanDescription(aug.descriptionEn),
        iconUrl: aug.iconUrl,
        rarity,
        stageTags: [aug.tier],
        tier: lookupTelemetryTier(aug.id, null),
        isPrismaticQuest: Boolean(aug.isPrismaticQuest),
        isHeroAugment: Boolean(aug.isHeroAugment),
      });
    }

    return deduplicateAugments(candidates, (entry) => ({
      id: entry.id,
      nameEn: entry.nameEn,
      nameVi: entry.nameVi,
      tier: entry.rarity,
    }));
  }, [entities, resolverIndex, language, telemetryByKey]);

  const hasTierTelemetry = useMemo(
    () => catalog.some((entry) => entry.tier !== null),
    [catalog]
  );

  const trimmedQuery = query.trim();
  const hasSpecificFilter =
    trimmedQuery.length >= 2 ||
    tierFilter !== 'all' ||
    rarityFilter !== 'all' ||
    specialFilter !== 'all';
  const hasActiveFilter = browseAll || hasSpecificFilter;
  const isAllBrowseActive = browseAll && !hasSpecificFilter;

  const filteredEntries = useMemo(() => {
    if (!hasActiveFilter) return [];
    const qFolded = foldSearchText(trimmedQuery);

    const matched = catalog.filter((entry) => {
      if (tierFilter !== 'all' && entry.tier !== tierFilter) return false;
      if (rarityFilter !== 'all' && entry.rarity !== rarityFilter) return false;
      if (specialFilter === 'quest' && !entry.isPrismaticQuest) return false;
      if (specialFilter === 'hero' && !entry.isHeroAugment) return false;
      if (qFolded.length >= 2 && !entry.searchFolded.includes(qFolded)) {
        return false;
      }
      return true;
    });

    // Sort: S/A telemetry tiers first, then Prismatic Quests & Hero Augments, then alphabetical
    const tierRank: Record<string, number> = { S: 0, A: 1, B: 2, C: 3, D: 4 };
    matched.sort((a, b) => {
      const rA = a.tier ? tierRank[a.tier] ?? 5 : 5;
      const rB = b.tier ? tierRank[b.tier] ?? 5 : 5;
      if (rA !== rB) return rA - rB;
      const specA = a.isPrismaticQuest ? 0 : a.isHeroAugment ? 1 : 2;
      const specB = b.isPrismaticQuest ? 0 : b.isHeroAugment ? 1 : 2;
      if (specA !== specB) return specA - specB;
      const nameA = language === 'en' ? a.nameEn : a.nameVi;
      const nameB = language === 'en' ? b.nameEn : b.nameVi;
      return nameA.localeCompare(nameB, language === 'vi' ? 'vi' : 'en');
    });

    return matched;
  }, [catalog, hasActiveFilter, trimmedQuery, tierFilter, rarityFilter, specialFilter, language]);

  const visibleEntries = useMemo(
    () => filteredEntries.slice(0, 40),
    [filteredEntries]
  );

  const getRarityBadge = (entry: AugmentCatalogEntry) => {
    switch (entry.rarity) {
      case '1':
        return {
          label: '1',
          className:
            'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-strong)]',
        };
      case '2':
        return {
          label: '2',
          className:
            'bg-[var(--tier-b-bg)] text-[var(--tier-b)] border-[var(--tier-b)]/35',
        };
      case '3':
        return {
          label: '3',
          className:
            'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/35',
        };
      default:
        return null;
    }
  };

  return (
    <section
      aria-label={t('wing_augment_title')}
      className="relative rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-2.5"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Hexagon className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" strokeWidth={1.75} />
          <div role="presentation" className="text-[11px] font-bold text-[var(--text-primary)] tracking-tight truncate">
            {t('wing_augment_title')}
          </div>
        </div>
        {hasActiveFilter && (
          <span className="text-[10px] font-medium text-[var(--text-muted)] tabular-nums shrink-0">
            {filteredEntries.length}
          </span>
        )}
      </div>

      {/* Compact Instant Search Input */}
      <div className="relative mb-1.5">
        <Search
          className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
          strokeWidth={1.75}
        />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            const val = e.target.value;
            setQuery(val);
            if (val.trim().length >= 2) {
              setBrowseAll(false);
            }
          }}
          placeholder={t('wing_augment_placeholder')}
          aria-label={t('wing_augment_placeholder')}
          className="w-full min-h-[32px] h-8 pl-8 pr-7 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:outline-none text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label={t('btn_close')}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Structured 2-Row Filters: Row 1 Category (+ S/A only when live telemetry exists), Row 2 Rarity */}
      <div className="space-y-1.5 mb-2">
        <div className="flex items-center gap-1 flex-wrap">
          <button
            type="button"
            aria-pressed={isAllBrowseActive}
            onClick={() => {
              if (isAllBrowseActive) {
                setBrowseAll(false);
                return;
              }
              setQuery('');
              setTierFilter('all');
              setRarityFilter('all');
              setSpecialFilter('all');
              setBrowseAll(true);
            }}
            className={`px-2 py-0.5 rounded text-[10.5px] font-semibold border transition-colors ${
              isAllBrowseActive
                ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40 font-bold'
                : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
            }`}
          >
            {t('wing_augment_all')}
          </button>

          <button
            type="button"
            title={language === 'en' ? 'Prismatic Quest' : 'Nhiệm Vụ Kim Cương'}
            aria-label={language === 'en' ? 'Prismatic Quest' : 'Nhiệm Vụ Kim Cương'}
            onClick={() => {
              setBrowseAll(false);
              setSpecialFilter((prev) => (prev === 'quest' ? 'all' : 'quest'));
            }}
            className={`px-2 py-0.5 rounded text-[10.5px] font-bold border transition-colors ${
              specialFilter === 'quest'
                ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/50'
                : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
            }`}
          >
            {t('wing_augment_quest')}
          </button>

          <button
            type="button"
            onClick={() => {
              setBrowseAll(false);
              setSpecialFilter((prev) => (prev === 'hero' ? 'all' : 'hero'));
            }}
            className={`px-2 py-0.5 rounded text-[10.5px] font-bold border transition-colors ${
              specialFilter === 'hero'
                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/50'
                : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
            }`}
          >
            {t('wing_augment_hero')}
          </button>

          {hasTierTelemetry &&
            (['S', 'A'] as const).map((tierVal) => {
              const active = tierFilter === tierVal;
              return (
                <button
                  key={tierVal}
                  type="button"
                  onClick={() => {
                    setBrowseAll(false);
                    setTierFilter((prev) => (prev === tierVal ? 'all' : tierVal));
                  }}
                  className={`px-2 py-0.5 rounded text-[10.5px] font-bold border transition-colors ${
                    active
                      ? 'border-current'
                      : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                  style={active ? getTierBadgeStyle(tierVal) : undefined}
                >
                  {tierVal}
                </button>
              );
            })}
        </div>

        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { key: '1', label: language === 'en' ? 'Silver' : 'Bạc', title: t('wing_augment_tier_1') },
              { key: '2', label: language === 'en' ? 'Gold' : 'Vàng', title: t('wing_augment_tier_2') },
              { key: '3', label: language === 'en' ? 'Prismatic' : 'KC', title: t('wing_augment_tier_3') },
            ] as const
          ).map((item) => {
            const active = rarityFilter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                title={item.title}
                aria-label={item.title}
                aria-pressed={active}
                onClick={() => {
                  setBrowseAll(false);
                  setRarityFilter((prev) => (prev === item.key ? 'all' : item.key));
                }}
                className={`py-0.5 px-1.5 rounded text-[10.5px] font-bold border transition-colors text-center ${
                  active
                    ? item.key === '3'
                      ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                      : item.key === '2'
                      ? 'bg-[var(--tier-b-bg)] text-[var(--tier-b)] border-[var(--tier-b)]/40'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)]'
                    : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Idle State vs Results */}
      {!hasActiveFilter ? (
        <p className="text-[10.5px] text-[var(--text-muted)] leading-snug">
          {t('wing_augment_type_more')}
        </p>
      ) : visibleEntries.length === 0 ? (
        <div className="py-2.5 px-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-center space-y-1.5">
          <p className="text-[11px] text-[var(--text-muted)]">
            {t('wing_augment_no_results')}
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setTierFilter('all');
              setRarityFilter('all');
              setSpecialFilter('all');
              setBrowseAll(false);
            }}
            className="inline-flex items-center px-2.5 py-1 rounded text-[10.5px] font-semibold bg-[var(--bg-elevated)] text-[var(--accent-primary)] border border-[var(--border-strong)] hover:border-[var(--accent-primary)]/50 transition-colors cursor-pointer"
          >
            {language === 'en' ? 'Reset' : 'Đặt lại'}
          </button>
        </div>
      ) : (
        <div className="space-y-1 max-h-[224px] overflow-y-auto pr-0.5">
          {visibleEntries.map((entry) => {
            const displayName = language === 'en' ? entry.nameEn : entry.nameVi;
            const badge = getRarityBadge(entry);

            const rowHighlightClass = entry.isPrismaticQuest
              ? 'bg-[var(--accent-subtle)]/40 border-[var(--accent-primary)]/50 hover:border-[var(--accent-primary)]'
              : entry.isHeroAugment
              ? 'bg-amber-500/10 border-amber-500/45 hover:border-amber-500/70'
              : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]';

            return (
              <EntityTrigger
                key={entry.id}
                type="augment"
                id={entry.id}
                focusable={false}
                ariaLabel={displayName}
                className="w-full"
              >
                <button
                  type="button"
                  className={`w-full flex items-center gap-2 px-1.5 py-1 rounded-md border text-left transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-primary)] ${rowHighlightClass}`}
                >
                  <EntryThumb
                    src={entry.iconUrl}
                    alt={displayName}
                    isPrismaticQuest={entry.isPrismaticQuest}
                    isHeroAugment={entry.isHeroAugment}
                  />

                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-semibold text-[var(--text-primary)] truncate">
                      {displayName}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {entry.isPrismaticQuest && specialFilter !== 'quest' && (
                      <span className="px-1 py-0.5 rounded text-[9px] font-bold border bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40">
                        {t('wing_augment_quest')}
                      </span>
                    )}
                    {entry.isHeroAugment && specialFilter !== 'hero' && (
                      <span className="px-1 py-0.5 rounded text-[9px] font-bold border bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/45">
                        {t('wing_augment_hero')}
                      </span>
                    )}
                    {badge && !entry.isPrismaticQuest && (
                      <span
                        className={`px-1 py-0.5 rounded text-[9px] font-semibold border tabular-nums ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    )}
                    {entry.tier && (
                      <span
                        className="w-[18px] h-[18px] rounded flex items-center justify-center text-[10px] font-bold border"
                        style={getTierBadgeStyle(entry.tier)}
                      >
                        {entry.tier}
                      </span>
                    )}
                  </div>
                </button>
              </EntityTrigger>
            );
          })}
        </div>
      )}
    </section>
  );
};
