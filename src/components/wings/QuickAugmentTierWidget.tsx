'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { EntityTelemetry, StaticEntity, TelemetryTier } from '@/types/tft';
import {
  createEntityResolverIndex,
  getLocalizedEntityDescription,
  getLocalizedEntityName,
  normalizeEntitySlug,
  resolveAugment,
} from '@/lib/adapters/entity-resolver';
import { TFT18_VERIFIED_WISPS } from '@/lib/data/tft18-codex';
import { usePreferences } from '@/context/PreferencesContext';
import { loadClientStaticEntities } from './HoverItemMatrixWidget';
import { Hexagon, Search, Sparkles, X } from 'lucide-react';

export interface QuickAugmentTierWidgetProps {
  staticEntities?: StaticEntity[];
  entityTelemetry?: EntityTelemetry[];
  inDrawer?: boolean;
}

type RarityFilter = 'all' | '1' | '2' | '3';
type TierFilter = 'all' | 'S' | 'A';

interface AugmentOrWispEntry {
  id: string;
  kind: 'augment' | 'wisp';
  nameVi: string;
  nameEn: string;
  searchFolded: string;
  descVi: string;
  descEn: string;
  iconUrl: string;
  rarity: '1' | '2' | '3' | null;
  stageTags: string[];
  tier: TelemetryTier | null;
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

function extractMechanicsTier(entity: StaticEntity): TelemetryTier | null {
  const mech = entity.mechanics as unknown as Record<string, unknown> | undefined;
  if (!mech || typeof mech.tier !== 'string') return null;
  const upper = mech.tier.toUpperCase();
  return VALID_TIERS.has(upper) ? (upper as TelemetryTier) : null;
}

function EntryThumb({
  src,
  alt,
  kind,
}: {
  src: string;
  alt: string;
  kind: 'augment' | 'wisp';
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed || src.includes('placeholder') || /\.(tex|dds)$/i.test(src)) {
    return (
      <div className="w-6 h-6 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
        {kind === 'wisp' ? (
          <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} />
        ) : (
          <Hexagon className="w-3.5 h-3.5 text-[var(--text-muted)]" strokeWidth={1.75} />
        )}
      </div>
    );
  }

  return (
    <div className="w-6 h-6 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0 overflow-hidden">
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
  inDrawer = false,
}) => {
  const { language, t } = usePreferences();
  const [fallbackEntities, setFallbackEntities] = useState<StaticEntity[]>(
    []
  );
  const [query, setQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [rarityFilter, setRarityFilter] = useState<RarityFilter>('all');
  const [hoveredEntry, setHoveredEntry] = useState<AugmentOrWispEntry | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hasPropEntities = Boolean(staticEntities && staticEntities.length > 0);

  useEffect(() => {
    if (hasPropEntities) return;
    let active = true;
    loadClientStaticEntities().then((rows) => {
      if (active && rows.length > 0) {
        setFallbackEntities(rows);
      }
    });
    return () => {
      active = false;
    };
  }, [hasPropEntities]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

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

  // Unified list of Augments (`static_entities`) + Set 18 Wisps (`TFT18_VERIFIED_WISPS` + `set18_mechanicicon`)
  const catalog = useMemo<AugmentOrWispEntry[]>(() => {
    const entries: AugmentOrWispEntry[] = [];
    const seenIds = new Set<string>();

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

    // 1. Augments from static_entities
    for (const ent of entities) {
      if (ent.entity_type !== 'augment') continue;
      const resolved = resolveAugment(ent.id, {
        index: resolverIndex,
        lang: language,
      });
      const nameVi = (resolved?.nameVi || getLocalizedEntityName(ent, 'vi') || '').trim();
      if (!nameVi || nameVi === 'null' || /[@{}<>]/.test(nameVi)) continue;

      const idLower = ent.id.toLowerCase();
      if (seenIds.has(idLower)) continue;
      seenIds.add(idLower);

      const nameEn = (resolved?.nameEn || getLocalizedEntityName(ent, 'en') || nameVi).trim();
      const descVi = sanitizeCleanDescription(
        resolved?.descVi || getLocalizedEntityDescription(ent, 'vi')
      );
      const descEn =
        sanitizeCleanDescription(
          resolved?.descEn || getLocalizedEntityDescription(ent, 'en')
        ) || descVi;
      const stageTags = resolved?.stageTags || ent.mechanics?.stage_tags || [];
      const rarity = decodeRarityFromStageTags(stageTags);
      const tier = lookupTelemetryTier(ent.id, extractMechanicsTier(ent));

      entries.push({
        id: ent.id,
        kind: 'augment',
        nameVi,
        nameEn,
        searchFolded: foldSearchText(`${nameVi} ${nameEn}`),
        descVi,
        descEn,
        iconUrl: resolved?.iconUrl || ent.icon_url,
        rarity,
        stageTags,
        tier,
      });
    }

    // 2. Set 18 Wisps (`TFT18_VERIFIED_WISPS` merged with any `set18_mechanicicon` entities)
    const wispMap = new Map<
      string,
      {
        id: string;
        nameVi: string;
        nameEn: string;
        tier: 'standard' | 'prismatic';
        iconUrl: string;
        descVi: string;
        descEn: string;
        telemetryTier: TelemetryTier | null;
      }
    >();

    for (const w of TFT18_VERIFIED_WISPS) {
      wispMap.set(w.id.toLowerCase(), {
        id: w.id,
        nameVi: w.nameVi,
        nameEn: w.nameEn,
        tier: w.tier,
        iconUrl: w.icon_url,
        descVi: sanitizeCleanDescription(w.descriptionVi),
        descEn: sanitizeCleanDescription(w.descriptionVi),
        telemetryTier: lookupTelemetryTier(w.id, null),
      });
    }

    for (const ent of entities) {
      if (!ent.icon_url?.includes('set18_mechanicicon')) continue;
      if (/upgrade/i.test(ent.id)) continue;
      const descVi = sanitizeCleanDescription(getLocalizedEntityDescription(ent, 'vi'));
      const descEn =
        sanitizeCleanDescription(getLocalizedEntityDescription(ent, 'en')) || descVi;
      const nameVi = getLocalizedEntityName(ent, 'vi').trim();
      const nameEn = getLocalizedEntityName(ent, 'en').trim();
      if (!nameVi) continue;

      const key = ent.id.toLowerCase();
      const existing = wispMap.get(key);
      wispMap.set(key, {
        id: ent.id,
        nameVi,
        nameEn: nameEn || existing?.nameEn || nameVi,
        tier: /prismatic/i.test(ent.id) ? 'prismatic' : existing?.tier || 'standard',
        iconUrl: ent.icon_url || existing?.iconUrl || '',
        descVi: descVi || existing?.descVi || '',
        descEn: descEn || existing?.descEn || descVi || '',
        telemetryTier: lookupTelemetryTier(ent.id, extractMechanicsTier(ent)),
      });
    }

    for (const w of wispMap.values()) {
      if (seenIds.has(w.id.toLowerCase())) continue;
      seenIds.add(w.id.toLowerCase());
      entries.push({
        id: w.id,
        kind: 'wisp',
        nameVi: w.nameVi,
        nameEn: w.nameEn,
        searchFolded: foldSearchText(`${w.nameVi} ${w.nameEn}`),
        descVi: w.descVi,
        descEn: w.descEn,
        iconUrl: w.iconUrl,
        rarity: w.tier === 'prismatic' ? '3' : '1',
        stageTags: [],
        tier: w.telemetryTier,
      });
    }

    return entries;
  }, [entities, resolverIndex, language, telemetryByKey]);

  const trimmedQuery = query.trim();
  const hasActiveFilter =
    trimmedQuery.length >= 2 || tierFilter !== 'all' || rarityFilter !== 'all';

  const filteredEntries = useMemo(() => {
    if (!hasActiveFilter) return [];
    const qFolded = foldSearchText(trimmedQuery);

    const matched = catalog.filter((entry) => {
      if (tierFilter !== 'all' && entry.tier !== tierFilter) return false;
      if (rarityFilter !== 'all' && entry.rarity !== rarityFilter) return false;
      if (qFolded.length >= 2 && !entry.searchFolded.includes(qFolded)) {
        return false;
      }
      return true;
    });

    // Sort: S/A telemetry tiers first, then current language name
    const tierRank: Record<string, number> = { S: 0, A: 1, B: 2, C: 3, D: 4 };
    matched.sort((a, b) => {
      const rA = a.tier ? tierRank[a.tier] ?? 5 : 5;
      const rB = b.tier ? tierRank[b.tier] ?? 5 : 5;
      if (rA !== rB) return rA - rB;
      const nameA = language === 'en' ? a.nameEn : a.nameVi;
      const nameB = language === 'en' ? b.nameEn : b.nameVi;
      return nameA.localeCompare(nameB, language === 'vi' ? 'vi' : 'en');
    });

    return matched;
  }, [catalog, hasActiveFilter, trimmedQuery, tierFilter, rarityFilter, language]);

  const visibleEntries = useMemo(
    () => filteredEntries.slice(0, 40),
    [filteredEntries]
  );

  const getRarityBadge = (entry: AugmentOrWispEntry) => {
    if (entry.kind === 'wisp' && entry.rarity === '1') {
      return {
        label: language === 'vi' ? 'Tinh Linh' : 'Wisp',
        className:
          'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
      };
    }
    switch (entry.rarity) {
      case '1':
        return {
          label: `1 · ${t('wing_augment_tier_1')}`,
          className:
            'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-strong)]',
        };
      case '2':
        return {
          label: `2 · ${t('wing_augment_tier_2')}`,
          className:
            'bg-[var(--tier-b-bg)] text-[var(--tier-b)] border-[var(--tier-b)]/35',
        };
      case '3':
        return {
          label: `3 · ${t('wing_augment_tier_3')}`,
          className:
            'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/35',
        };
      default:
        return null;
    }
  };

  const cancelScheduledClose = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleClose = () => {
    cancelScheduledClose();
    closeTimerRef.current = setTimeout(() => {
      setHoveredEntry(null);
    }, 120);
  };

  return (
    <section
      aria-label={t('wing_augment_title')}
      className="relative rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-2.5"
      onMouseLeave={scheduleClose}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Hexagon className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" strokeWidth={1.75} />
          <h3 className="text-[11px] font-bold text-[var(--text-primary)] tracking-tight truncate">
            {t('wing_augment_title')}
          </h3>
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
          onChange={(e) => setQuery(e.target.value)}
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

      {/* Filter Pills: All, S, A, 1/2/3 */}
      <div className="flex items-center gap-1 flex-wrap mb-2">
        <button
          type="button"
          onClick={() => {
            setTierFilter('all');
            setRarityFilter('all');
          }}
          className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors ${
            tierFilter === 'all' && rarityFilter === 'all'
              ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
              : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
          }`}
        >
          {t('wing_augment_all')}
        </button>

        {(['S', 'A'] as const).map((tierVal) => {
          const active = tierFilter === tierVal;
          return (
            <button
              key={tierVal}
              type="button"
              onClick={() => setTierFilter((prev) => (prev === tierVal ? 'all' : tierVal))}
              className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors ${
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

        <span className="w-px h-3 bg-[var(--border-subtle)] mx-0.5" aria-hidden="true" />

        {(
          [
            { key: '1', label: '1', title: t('wing_augment_tier_1') },
            { key: '2', label: '2', title: t('wing_augment_tier_2') },
            { key: '3', label: '3', title: t('wing_augment_tier_3') },
          ] as const
        ).map((item) => {
          const active = rarityFilter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              title={item.title}
              aria-label={item.title}
              onClick={() =>
                setRarityFilter((prev) => (prev === item.key ? 'all' : item.key))
              }
              className={`px-2 py-0.5 rounded text-[10px] font-bold tabular-nums border transition-colors ${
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

      {/* Idle State vs Results */}
      {!hasActiveFilter ? (
        <p className="text-[10px] text-[var(--text-muted)] leading-snug">
          {t('wing_augment_type_more')}
        </p>
      ) : visibleEntries.length === 0 ? (
        <div className="py-2.5 px-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)] text-center">
          {t('wing_augment_no_results')}
        </div>
      ) : (
        <div className="space-y-1 max-h-[224px] overflow-y-auto pr-0.5">
          {visibleEntries.map((entry) => {
            const displayName = language === 'en' ? entry.nameEn : entry.nameVi;
            const badge = getRarityBadge(entry);
            const isHovered = hoveredEntry?.id === entry.id;

            return (
              <button
                key={entry.id}
                type="button"
                onMouseEnter={() => {
                  cancelScheduledClose();
                  setHoveredEntry(entry);
                }}
                onFocus={() => {
                  cancelScheduledClose();
                  setHoveredEntry(entry);
                }}
                onClick={() => {
                  cancelScheduledClose();
                  setHoveredEntry((prev) => (prev?.id === entry.id ? null : entry));
                }}
                className={`w-full flex items-center gap-2 px-1.5 py-1 rounded-md border text-left transition-colors ${
                  isHovered
                    ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)]'
                    : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                }`}
              >
                <EntryThumb src={entry.iconUrl} alt={displayName} kind={entry.kind} />

                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-semibold text-[var(--text-primary)] truncate">
                    {displayName}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {badge && (
                    <span
                      className={`px-1 py-0.5 rounded text-[9px] font-semibold border tabular-nums ${badge.className}`}
                    >
                      {entry.kind === 'wisp' && entry.rarity === '1'
                        ? badge.label
                        : entry.rarity}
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
            );
          })}
        </div>
      )}

      {/* Clean Bilingual Description Preview Popover */}
      {hoveredEntry && (
        <div
          role="tooltip"
          onMouseEnter={cancelScheduledClose}
          onMouseLeave={scheduleClose}
          className={`absolute z-50 top-full left-0 right-0 mt-1.5 ${
            inDrawer
              ? ''
              : 'lg:top-0 lg:right-full lg:left-auto lg:mt-0 lg:mr-2.5 lg:w-[296px] '
          }rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-xl p-2.5`}
        >
          <div className="flex items-start gap-2 mb-1.5">
            <EntryThumb
              src={hoveredEntry.iconUrl}
              alt={language === 'en' ? hoveredEntry.nameEn : hoveredEntry.nameVi}
              kind={hoveredEntry.kind}
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-[var(--text-primary)] leading-snug">
                {language === 'en' ? hoveredEntry.nameEn : hoveredEntry.nameVi}
              </div>
              <div className="text-[10px] text-[var(--text-muted)] truncate">
                {language === 'en' ? hoveredEntry.nameVi : hoveredEntry.nameEn}
              </div>
            </div>
            {hoveredEntry.tier && (
              <span
                className="w-5 h-5 rounded flex items-center justify-center text-[10px] font-bold border shrink-0"
                style={getTierBadgeStyle(hoveredEntry.tier)}
              >
                {hoveredEntry.tier}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
            {(() => {
              const badge = getRarityBadge(hoveredEntry);
              return badge ? (
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-semibold border ${badge.className}`}
                >
                  {badge.label}
                </span>
              ) : null;
            })()}
            {hoveredEntry.stageTags
              .filter((tag) => /^\d-\d$/.test(tag))
              .map((stage) => (
                <span
                  key={stage}
                  className="px-1.5 py-0.5 rounded text-[9px] font-semibold tabular-nums bg-[var(--bg-slot)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
                >
                  {stage}
                </span>
              ))}
          </div>

          <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
            {(language === 'en' ? hoveredEntry.descEn : hoveredEntry.descVi) ||
              (language === 'en'
                ? 'No detailed description available.'
                : 'Chưa có mô tả chi tiết.')}
          </p>
        </div>
      )}
    </section>
  );
};
