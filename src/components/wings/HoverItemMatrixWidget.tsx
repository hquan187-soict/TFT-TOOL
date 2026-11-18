'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { StaticEntity } from '@/types/tft';
import { getSupabaseClient } from '@/lib/supabase/client';
import {
  createEntityResolverIndex,
  normalizeEntitySlug,
  resolveItem,
  ResolvedItem,
} from '@/lib/adapters/entity-resolver';
import { usePreferences } from '@/context/PreferencesContext';
import { Layers, X } from 'lucide-react';

export interface HoverItemMatrixWidgetProps {
  staticEntities?: StaticEntity[];
  inDrawer?: boolean;
}

interface BaseComponentSlot {
  slug: string;
  fallbackId: string;
  iconUrl: string;
  name: string;
  nameVi: string;
  nameEn: string;
}

interface MatrixRecipeEntry {
  id: string;
  name: string;
  nameVi: string;
  nameEn: string;
  iconUrl: string;
  partnerSlug: string;
  partnerIconUrl: string;
  partnerName: string;
  isEmblemOrTactician: boolean;
  isUncategorizedEmblem: boolean;
}

const CANONICAL_COMPONENT_ORDER: Array<{ slug: string; fallbackId: string }> = [
  { slug: 'bfsword', fallbackId: 'DA_Component_BFSword' },
  { slug: 'recurvebow', fallbackId: 'DA_Component_RecurveBow' },
  { slug: 'needlesslylargerod', fallbackId: 'DA_Component_NeedlesslyLargeRod' },
  { slug: 'tearofthegoddess', fallbackId: 'DA_Component_TearOfTheGoddess' },
  { slug: 'chainvest', fallbackId: 'DA_Component_ChainVest' },
  { slug: 'negatroncloak', fallbackId: 'DA_Component_NegatronCloak' },
  { slug: 'giantsbelt', fallbackId: 'DA_Component_GiantsBelt' },
  { slug: 'sparringgloves', fallbackId: 'DA_Component_SparringGloves' },
  { slug: 'spatula', fallbackId: 'DA_Component_Spatula' },
  { slug: 'fryingpan', fallbackId: 'DA_Component_FryingPan' },
];

const SPATULA_OR_PAN = new Set<string>(['spatula', 'fryingpan']);

// Module-level shared client-side fallback cache so W2 and W3 share one query
let cachedClientStaticEntities: StaticEntity[] | null = null;
let cachedClientSetId: string | null = null;
let inflightClientFetch: Promise<StaticEntity[]> | null = null;

export async function loadClientStaticEntities(
  activeSetId: string = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT18'
): Promise<StaticEntity[]> {
  if (cachedClientStaticEntities && cachedClientSetId === activeSetId) {
    return cachedClientStaticEntities;
  }
  if (inflightClientFetch && cachedClientSetId === activeSetId) {
    return inflightClientFetch;
  }

  const supabase = getSupabaseClient();
  if (!supabase) return [];

  cachedClientSetId = activeSetId;
  inflightClientFetch = (async () => {
    try {
      const { data, error } = await supabase
        .from('static_entities')
        .select('id, set_id, entity_type, name, icon_url, cost, traits, stats, mechanics')
        .eq('set_id', activeSetId)
        .in('entity_type', ['item', 'augment'])
        .limit(1000);

      if (error || !Array.isArray(data)) {
        return [];
      }
      cachedClientStaticEntities = data as StaticEntity[];
      return cachedClientStaticEntities;
    } catch {
      return [];
    } finally {
      inflightClientFetch = null;
    }
  })();

  return inflightClientFetch;
}

function ItemThumb({
  src,
  alt,
  size,
  className = '',
}: {
  src: string;
  alt: string;
  size: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed || src.includes('placeholder')) {
    return (
      <div
        className={`flex items-center justify-center rounded bg-[var(--bg-slot)] text-[9px] font-bold text-[var(--text-muted)] ${className}`}
        style={{ width: size, height: size }}
      >
        {alt.slice(0, 2).toUpperCase()}
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={size}
      height={size}
      unoptimized
      onError={() => setFailed(true)}
      className={`object-cover rounded ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

export const HoverItemMatrixWidget: React.FC<HoverItemMatrixWidgetProps> = ({
  staticEntities,
  inDrawer = false,
}) => {
  const { language, t } = usePreferences();
  const [fallbackEntities, setFallbackEntities] = useState<StaticEntity[]>(
    cachedClientStaticEntities || []
  );
  const [isLoadingFallback, setIsLoadingFallback] = useState<boolean>(false);
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [pinnedSlug, setPinnedSlug] = useState<string | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hasPropEntities = Boolean(staticEntities && staticEntities.length > 0);

  useEffect(() => {
    if (hasPropEntities) return;
    let active = true;
    setIsLoadingFallback(true);
    loadClientStaticEntities().then((rows) => {
      if (!active) return;
      if (rows.length > 0) {
        setFallbackEntities(rows);
      }
      setIsLoadingFallback(false);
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

  // Resolve the exact 10 base components via entity-resolver + static_entities
  const baseComponents = useMemo<BaseComponentSlot[]>(() => {
    const dbComponentBySlug = new Map<string, ResolvedItem>();

    for (const ent of entities) {
      if (ent.entity_type !== 'item') continue;
      if (ent.mechanics?.category !== 'component') continue;
      const slug = normalizeEntitySlug(ent.id, 'item');
      const resolved = resolveItem(ent.id, { index: resolverIndex, lang: language });
      if (slug && resolved && !dbComponentBySlug.has(slug)) {
        dbComponentBySlug.set(slug, resolved);
      }
    }

    return CANONICAL_COMPONENT_ORDER.map(({ slug, fallbackId }) => {
      const fromDb = dbComponentBySlug.get(slug);
      const resolved =
        fromDb ?? resolveItem(fallbackId, { index: resolverIndex, lang: language });

      return {
        slug,
        fallbackId: resolved?.id || fallbackId,
        iconUrl: resolved?.iconUrl || '',
        name: resolved?.name || slug,
        nameVi: resolved?.nameVi || slug,
        nameEn: resolved?.nameEn || slug,
      };
    });
  }, [entities, resolverIndex, language]);

  const componentMap = useMemo(() => {
    const map = new Map<string, BaseComponentSlot>();
    for (const comp of baseComponents) {
      map.set(comp.slug, comp);
    }
    return map;
  }, [baseComponents]);

  // Strictly resolve craftable items & emblems from `static_entities` via `entity-resolver`
  const recipesByComponent = useMemo(() => {
    const grouped = new Map<string, MatrixRecipeEntry[]>();
    for (const comp of CANONICAL_COMPONENT_ORDER) {
      grouped.set(comp.slug, []);
    }

    const seenPairKeys = new Set<string>();

    for (const ent of entities) {
      if (ent.entity_type !== 'item') continue;
      const category = ent.mechanics?.category;
      if (category !== 'craftable' && category !== 'emblem') continue;
      const composition = ent.mechanics?.composition;
      if (!Array.isArray(composition) || composition.length !== 2) continue;

      const slugA = normalizeEntitySlug(composition[0], 'item');
      const slugB = normalizeEntitySlug(composition[1], 'item');
      if (!slugA || !slugB) continue;

      const resolvedItem = resolveItem(ent.id, {
        index: resolverIndex,
        lang: language,
      });
      if (!resolvedItem) continue;

      const isEmblemOrTactician =
        resolvedItem.category === 'emblem' ||
        SPATULA_OR_PAN.has(slugA) ||
        SPATULA_OR_PAN.has(slugB);

      const addForComponent = (ownerSlug: string, partnerSlug: string) => {
        const list = grouped.get(ownerSlug);
        if (!list) return;
        const dedupeKey = `${ownerSlug}::${resolvedItem.id}`;
        if (seenPairKeys.has(dedupeKey)) return;
        seenPairKeys.add(dedupeKey);

        const partnerComp = componentMap.get(partnerSlug);
        const partnerResolved =
          partnerComp ??
          resolveItem(partnerSlug, { index: resolverIndex, lang: language });

        list.push({
          id: resolvedItem.id,
          name: resolvedItem.name,
          nameVi: resolvedItem.nameVi,
          nameEn: resolvedItem.nameEn,
          iconUrl: resolvedItem.iconUrl,
          partnerSlug,
          partnerIconUrl:
            partnerComp?.iconUrl ||
            (partnerResolved && 'iconUrl' in partnerResolved
              ? partnerResolved.iconUrl
              : ''),
          partnerName:
            partnerComp?.name ||
            (partnerResolved && 'name' in partnerResolved
              ? partnerResolved.name
              : partnerSlug),
          isEmblemOrTactician,
          isUncategorizedEmblem: resolvedItem.category === 'emblem',
        });
      };

      addForComponent(slugA, slugB);
      if (slugB !== slugA) {
        addForComponent(slugB, slugA);
      }
    }

    // Sort deterministically by canonical partner component order
    const orderIdx = new Map<string, number>();
    CANONICAL_COMPONENT_ORDER.forEach((c, idx) => orderIdx.set(c.slug, idx));

    for (const [key, list] of grouped.entries()) {
      list.sort((a, b) => {
        if (a.isEmblemOrTactician !== b.isEmblemOrTactician) {
          return a.isEmblemOrTactician ? 1 : -1;
        }
        const idxA = orderIdx.get(a.partnerSlug) ?? 99;
        const idxB = orderIdx.get(b.partnerSlug) ?? 99;
        return idxA - idxB;
      });
      grouped.set(key, list);
    }

    return grouped;
  }, [entities, resolverIndex, language, componentMap]);

  const displayedSlug = pinnedSlug ?? activeSlug;
  const activeComponent = displayedSlug ? componentMap.get(displayedSlug) ?? null : null;
  const activeRecipes = useMemo(
    () => (displayedSlug ? recipesByComponent.get(displayedSlug) ?? [] : []),
    [displayedSlug, recipesByComponent]
  );

  const standardRecipes = useMemo(
    () => activeRecipes.filter((r) => !r.isEmblemOrTactician),
    [activeRecipes]
  );
  const emblemRecipes = useMemo(
    () => activeRecipes.filter((r) => r.isEmblemOrTactician),
    [activeRecipes]
  );

  const cancelScheduledClose = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleClose = () => {
    cancelScheduledClose();
    closeTimerRef.current = setTimeout(() => {
      setActiveSlug(null);
    }, 130);
  };

  const handleEnterComponent = (slug: string) => {
    cancelScheduledClose();
    setActiveSlug(slug);
  };

  return (
    <section
      aria-label={t('wing_matrix_title')}
      className="relative rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-2.5"
      onMouseLeave={() => {
        if (!pinnedSlug) scheduleClose();
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Layers className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" strokeWidth={1.75} />
          <h3 className="text-[11px] font-bold text-[var(--text-primary)] tracking-tight truncate">
            {t('wing_matrix_title')}
          </h3>
        </div>
        <span className="text-[10px] font-medium text-[var(--text-muted)] tabular-nums shrink-0">
          5×2
        </span>
      </div>

      {/* 5x2 Base Component Grid */}
      <div className="grid grid-cols-5 gap-1.5">
        {baseComponents.map((comp) => {
          const isSelected = displayedSlug === comp.slug;
          return (
            <button
              key={comp.slug}
              type="button"
              onMouseEnter={() => handleEnterComponent(comp.slug)}
              onFocus={() => handleEnterComponent(comp.slug)}
              onClick={() => {
                cancelScheduledClose();
                setPinnedSlug((prev) => (prev === comp.slug ? null : comp.slug));
                setActiveSlug(comp.slug);
              }}
              title={comp.name}
              aria-label={comp.name}
              aria-expanded={isSelected}
              className={`group relative flex items-center justify-center aspect-square rounded-md bg-[var(--bg-slot)] border transition-colors duration-150 focus:outline-none ${
                isSelected
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)]'
                  : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <ItemThumb src={comp.iconUrl} alt={comp.name} size={28} className="w-7 h-7" />
            </button>
          );
        })}
      </div>

      <p className="mt-1.5 text-[10px] text-[var(--text-muted)] leading-snug truncate">
        {t('wing_matrix_hint')}
      </p>

      {/* Zero-click floating popover positioned cleanly to the left of Right Wing on lg+ */}
      {activeComponent && (
        <div
          role="dialog"
          aria-label={activeComponent.name}
          onMouseEnter={cancelScheduledClose}
          onMouseLeave={() => {
            if (!pinnedSlug) scheduleClose();
          }}
          className={`absolute z-50 top-full left-0 right-0 mt-1.5 ${
            inDrawer
              ? ''
              : 'lg:top-0 lg:right-full lg:left-auto lg:mt-0 lg:mr-2.5 lg:w-[336px] '
          }rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-xl p-2.5`}
        >
          {/* Invisible hover-intent bridge across the 10px gap on desktop */}
          {!inDrawer && (
            <div
              aria-hidden="true"
              className="hidden lg:block absolute top-0 -right-3 w-3 h-full"
            />
          )}

          {/* Popover Header */}
          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-md bg-[var(--bg-slot)] border border-[var(--border-strong)] flex items-center justify-center shrink-0">
                <ItemThumb
                  src={activeComponent.iconUrl}
                  alt={activeComponent.name}
                  size={22}
                  className="w-[22px] h-[22px]"
                />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                  {activeComponent.name}
                </div>
                <div className="text-[10px] text-[var(--text-muted)] truncate">
                  {language === 'vi' ? activeComponent.nameEn : activeComponent.nameVi}
                </div>
              </div>
            </div>

            {pinnedSlug && (
              <button
                type="button"
                onClick={() => {
                  setPinnedSlug(null);
                  setActiveSlug(null);
                }}
                className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-slot)] transition-colors"
                aria-label={t('btn_close')}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Recipe Lists */}
          {activeRecipes.length === 0 ? (
            <div className="py-3 text-center text-[11px] text-[var(--text-muted)]">
              {isLoadingFallback ? t('loading') : t('no_results')}
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-0.5">
              {standardRecipes.length > 0 && (
                <div>
                  <div className="text-[10px] font-semibold text-[var(--text-secondary)] mb-1">
                    {t('wing_matrix_builds_into')}
                  </div>
                  <div className="grid grid-cols-1 gap-1">
                    {standardRecipes.map((recipe) => (
                      <div
                        key={recipe.id}
                        className="flex items-center gap-2 px-1.5 py-1 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)]"
                      >
                        <ItemThumb
                          src={recipe.partnerIconUrl}
                          alt={recipe.partnerName}
                          size={18}
                          className="w-[18px] h-[18px] shrink-0"
                        />
                        <span className="text-[10px] font-semibold text-[var(--text-muted)] shrink-0">
                          +
                        </span>
                        <ItemThumb
                          src={recipe.iconUrl}
                          alt={recipe.name}
                          size={22}
                          className="w-[22px] h-[22px] shrink-0 border border-[var(--border-strong)]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-semibold text-[var(--text-primary)] truncate">
                            {recipe.name}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {emblemRecipes.length > 0 && (
                <div>
                  <div className="text-[10px] font-semibold text-[var(--text-secondary)] mb-1">
                    {t('wing_matrix_emblems')}
                  </div>
                  <div className="grid grid-cols-1 gap-1">
                    {emblemRecipes.map((recipe) => (
                      <div
                        key={recipe.id}
                        className="flex items-center gap-2 px-1.5 py-1 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)]"
                      >
                        <ItemThumb
                          src={recipe.partnerIconUrl}
                          alt={recipe.partnerName}
                          size={18}
                          className="w-[18px] h-[18px] shrink-0"
                        />
                        <span className="text-[10px] font-semibold text-[var(--text-muted)] shrink-0">
                          +
                        </span>
                        <ItemThumb
                          src={recipe.iconUrl}
                          alt={recipe.name}
                          size={22}
                          className="w-[22px] h-[22px] shrink-0 border border-[var(--border-strong)]"
                        />
                        <div className="min-w-0 flex-1 flex items-center justify-between gap-1.5">
                          <span className="text-[11px] font-semibold text-[var(--text-primary)] truncate">
                            {recipe.name}
                          </span>
                          <span className="shrink-0 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-[var(--accent-subtle)] text-[var(--accent-primary)]">
                            {recipe.isUncategorizedEmblem
                              ? language === 'vi'
                                ? 'Ấn'
                                : 'Emblem'
                              : language === 'vi'
                              ? 'Chiến Thuật'
                              : 'Tactician'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
