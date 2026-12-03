'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { StaticEntity } from '@/types/tft';
import { getSupabaseClient } from '@/lib/supabase/client';
import {
  createEntityResolverIndex,
  normalizeEntitySlug,
  resolveItem,
  ResolvedItem,
} from '@/lib/adapters/entity-resolver';
import {
  buildDynamicItemRecipes,
  getSet19EmblemVisual,
} from '@/lib/adapters/item-resolver';
import { EmblemCompositeIcon } from '@/components/ui/EmblemCompositeIcon';
import { usePreferences } from '@/context/PreferencesContext';
import { useOptionalEntityTooltip } from '@/contexts/EntityTooltipContext';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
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
  partnerId: string;
  partnerSlug: string;
  partnerIconUrl: string;
  partnerName: string;
  isEmblemOrTactician: boolean;
  isUncategorizedEmblem: boolean;
}

const ACTIVE_SET_ID = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19';

const CANONICAL_COMPONENT_ORDER: Array<{ slug: string; fallbackId: string }> = [
  { slug: 'bfsword', fallbackId: 'TFT_Item_BFSword' },
  { slug: 'recurvebow', fallbackId: 'TFT_Item_RecurveBow' },
  { slug: 'needlesslylargerod', fallbackId: 'TFT_Item_NeedlesslyLargeRod' },
  { slug: 'tearofthegoddess', fallbackId: 'TFT_Item_TearOfTheGoddess' },
  { slug: 'chainvest', fallbackId: 'TFT_Item_ChainVest' },
  { slug: 'negatroncloak', fallbackId: 'TFT_Item_NegatronCloak' },
  { slug: 'giantsbelt', fallbackId: 'TFT_Item_GiantsBelt' },
  { slug: 'sparringgloves', fallbackId: 'TFT_Item_SparringGloves' },
  { slug: 'spatula', fallbackId: 'TFT_Item_Spatula' },
  { slug: 'fryingpan', fallbackId: 'TFT_Item_FryingPan' },
];

const SPATULA_OR_PAN = new Set<string>(['spatula', 'fryingpan']);

const COMPONENT_BASE_STAT_LABELS: Record<string, { vi: string; en: string }> = {
  bfsword: { vi: '+10% SMCK', en: '+10% AD' },
  recurvebow: { vi: '+10% Tốc Đánh', en: '+10% AS' },
  needlesslylargerod: { vi: '+10 SMPT', en: '+10 AP' },
  tearofthegoddess: { vi: '+15 Năng Lượng', en: '+15 Mana' },
  chainvest: { vi: '+20 Giáp', en: '+20 Armor' },
  negatroncloak: { vi: '+20 Kháng Phép', en: '+20 MR' },
  giantsbelt: { vi: '+150 Máu', en: '+150 HP' },
  sparringgloves: { vi: '+20% Chí Mạng', en: '+20% Crit' },
  spatula: { vi: 'Ghép Ấn Tộc & Vương Miện', en: 'Band Emblems & Crown' },
  fryingpan: { vi: 'Ghép Ấn Hệ & Khiên/Áo', en: 'Class Emblems & Tactician' },
};

// Module-level shared client-side fallback cache so W2 and W3 share one query
let cachedClientStaticEntities: StaticEntity[] | null = null;
let cachedClientSetId: string | null = null;
let inflightClientFetch: Promise<StaticEntity[]> | null = null;

export async function loadClientStaticEntities(
  activeSetId: string = ACTIVE_SET_ID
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
      const allRows: StaticEntity[] = [];
      const pageSize = 1000;
      let offset = 0;

      while (true) {
        const { data, error } = await supabase
          .from('static_entities')
          .select('id, set_id, entity_type, name, icon_url, cost, traits, stats, mechanics')
          .eq('set_id', activeSetId)
          .in('entity_type', ['item', 'augment'])
          .order('id', { ascending: true })
          .range(offset, offset + pageSize - 1);

        if (error || !Array.isArray(data) || data.length === 0) break;
        allRows.push(...(data as StaticEntity[]));
        if (data.length < pageSize) break;
        offset += pageSize;
      }

      cachedClientStaticEntities = allRows;
      return allRows;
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
        className={`flex items-center justify-center rounded bg-[var(--bg-slot)] text-caption font-bold text-[var(--text-muted)] ${className}`}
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
  const tooltipCtx = useOptionalEntityTooltip();
  const syncStaticData = tooltipCtx?.syncStaticData;
  const [fallbackEntities, setFallbackEntities] = useState<StaticEntity[]>(
    cachedClientStaticEntities || []
  );
  const [isLoadingFallback, setIsLoadingFallback] = useState<boolean>(false);
  const [pinnedSlug, setPinnedSlug] = useState<string | null>(null);
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);

  const selectedSlug = pinnedSlug ?? hoveredSlug;
  const isPinned = Boolean(pinnedSlug);

  const clearHoverTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleHoverClear = useCallback(() => {
    clearHoverTimer();
    closeTimerRef.current = setTimeout(() => {
      setHoveredSlug(null);
      closeTimerRef.current = null;
    }, 120);
  }, [clearHoverTimer]);

  useEffect(() => {
    return () => clearHoverTimer();
  }, [clearHoverTimer]);

  const hasPropEntities = Boolean(staticEntities && staticEntities.length > 0);

  useEffect(() => {
    if (hasPropEntities) return;
    let active = true;
    setIsLoadingFallback(true);
    loadClientStaticEntities().then((rows) => {
      if (!active) return;
      if (rows.length > 0) {
        setFallbackEntities(rows);
        syncStaticData?.(rows);
      }
      setIsLoadingFallback(false);
    });
    return () => {
      active = false;
    };
  }, [hasPropEntities, syncStaticData]);

  useEffect(() => {
    if (!selectedSlug) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        clearHoverTimer();
        setPinnedSlug(null);
        setHoveredSlug(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedSlug, clearHoverTimer]);

  useEffect(() => {
    if (!pinnedSlug) return;
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const targetNode = event.target as Node | null;
      if (sectionRef.current && targetNode && !sectionRef.current.contains(targetNode)) {
        clearHoverTimer();
        setPinnedSlug(null);
        setHoveredSlug(null);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [pinnedSlug, clearHoverTimer]);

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

  // Strictly compute craftable items & Set 19 emblems dynamically from `static_entities`
  const recipesByComponent = useMemo(() => {
    const grouped = new Map<string, MatrixRecipeEntry[]>();
    for (const comp of CANONICAL_COMPONENT_ORDER) {
      grouped.set(comp.slug, []);
    }

    const dynamicMatrix = buildDynamicItemRecipes(entities, { setId: ACTIVE_SET_ID });
    const seenPairKeys = new Set<string>();

    for (const recipe of dynamicMatrix.recipes) {
      const [slugA, slugB] = recipe.componentSlugs;
      const resolvedItem = resolveItem(recipe.id, {
        index: resolverIndex,
        lang: language,
      });

      const displayName =
        resolvedItem?.name || (language === 'en' ? recipe.nameEn : recipe.nameVi);
      const displayNameVi = resolvedItem?.nameVi || recipe.nameVi;
      const displayNameEn = resolvedItem?.nameEn || recipe.nameEn;
      const displayIcon = resolvedItem?.iconUrl || recipe.iconUrl;
      const isEmblemOrTactician =
        recipe.category === 'emblem' ||
        recipe.isTactician ||
        SPATULA_OR_PAN.has(slugA) ||
        SPATULA_OR_PAN.has(slugB);

      const addForComponent = (ownerSlug: string, partnerSlug: string) => {
        const list = grouped.get(ownerSlug);
        if (!list) return;
        const dedupeKey = `${ownerSlug}::${recipe.id}`;
        if (seenPairKeys.has(dedupeKey)) return;
        seenPairKeys.add(dedupeKey);

        const partnerComp = componentMap.get(partnerSlug);
        const partnerResolved =
          partnerComp ??
          resolveItem(partnerSlug, { index: resolverIndex, lang: language });

        list.push({
          id: recipe.id,
          name: displayName,
          nameVi: displayNameVi,
          nameEn: displayNameEn,
          iconUrl: displayIcon,
          partnerId:
            partnerComp?.fallbackId ||
            (partnerResolved && 'id' in partnerResolved
              ? partnerResolved.id
              : partnerSlug),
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
          isUncategorizedEmblem: recipe.category === 'emblem',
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

  const activeComponent = selectedSlug ? componentMap.get(selectedSlug) ?? null : null;
  const activeRecipes = useMemo(
    () => (selectedSlug ? recipesByComponent.get(selectedSlug) ?? [] : []),
    [selectedSlug, recipesByComponent]
  );

  const standardRecipes = useMemo(
    () => activeRecipes.filter((r) => !r.isEmblemOrTactician),
    [activeRecipes]
  );
  const emblemRecipes = useMemo(
    () => activeRecipes.filter((r) => r.isEmblemOrTactician),
    [activeRecipes]
  );

  const activeBaseStatLabel = activeComponent
    ? COMPONENT_BASE_STAT_LABELS[activeComponent.slug]?.[language === 'en' ? 'en' : 'vi']
    : undefined;

  return (
    <section
      ref={sectionRef}
      aria-label={t('wing_matrix_title')}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          clearHoverTimer();
          setHoveredSlug(null);
        }
      }}
      className="relative rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-2.5"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Layers className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" strokeWidth={1.75} />
          <div role="presentation" className="text-caption font-bold text-[var(--text-primary)] tracking-tight truncate">
            {t('wing_matrix_title')}
          </div>
        </div>
        <span className="text-caption font-medium text-[var(--text-muted)] tabular-nums shrink-0">
          5×2
        </span>
      </div>

      {/* 5x2 Base Component Grid (No competing EntityTrigger tooltip on tiles; recipe panel displays base stat) */}
      <div
        className="grid grid-cols-5 gap-1.5"
        onMouseLeave={scheduleHoverClear}
      >
        {baseComponents.map((comp) => {
          const isPinnedTile = pinnedSlug === comp.slug;
          const isActiveTile = selectedSlug === comp.slug;
          return (
            <button
              key={comp.slug}
              type="button"
              onMouseEnter={() => {
                clearHoverTimer();
                setHoveredSlug(comp.slug);
              }}
              onFocus={() => {
                clearHoverTimer();
                setHoveredSlug(comp.slug);
              }}
              onClick={() => {
                clearHoverTimer();
                setPinnedSlug((prev) => (prev === comp.slug ? null : comp.slug));
              }}
              aria-label={comp.name}
              aria-expanded={isActiveTile}
              aria-pressed={isPinnedTile}
              className={`group relative w-full aspect-square flex items-center justify-center rounded-md bg-[var(--bg-slot)] border transition-colors duration-150 focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-primary)] ${
                isPinnedTile
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)] ring-1 ring-[var(--accent-primary)]/40'
                  : isActiveTile
                  ? 'border-[var(--accent-border)] bg-[var(--bg-elevated)]'
                  : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <ItemThumb src={comp.iconUrl} alt={comp.name} size={28} className="w-7 h-7" />
            </button>
          );
        })}
      </div>

      <p className="mt-1.5 text-caption text-[var(--text-muted)] leading-snug truncate">
        {t('wing_matrix_hint')}
      </p>

      {/* Dual Hover-Preview & Click-to-Pin Recipe Matrix Panel */}
      {activeComponent && (
        <div
          role="dialog"
          aria-label={activeComponent.name}
          onMouseEnter={clearHoverTimer}
          onMouseLeave={scheduleHoverClear}
          className={`${
            inDrawer
              ? 'mt-2 '
              : 'mt-2 lg:mt-0 lg:absolute lg:z-50 lg:top-0 lg:right-full lg:left-auto lg:mr-2.5 lg:w-[336px] '
          }rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-xl p-2.5`}
        >
          {/* Panel Header */}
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
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                    {activeComponent.name}
                  </span>
                  {activeBaseStatLabel && (
                    <span className="shrink-0 text-caption font-semibold text-[var(--accent-primary)] tabular-nums">
                      {activeBaseStatLabel}
                    </span>
                  )}
                </div>
                <div className="text-caption text-[var(--text-muted)] truncate">
                  {language === 'vi' ? activeComponent.nameEn : activeComponent.nameVi}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {isPinned && (
                <span className="px-1.5 py-0.5 rounded text-caption font-semibold bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]">
                  {language === 'vi' ? 'Đã ghim' : 'Pinned'}
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  clearHoverTimer();
                  setPinnedSlug(null);
                  setHoveredSlug(null);
                }}
                className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-slot)] transition-colors"
                aria-label={t('btn_close')}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Recipe Lists */}
          {activeRecipes.length === 0 ? (
            <div className="py-3 text-center text-caption text-[var(--text-muted)]">
              {isLoadingFallback ? t('loading') : t('no_results')}
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-0.5">
              {standardRecipes.length > 0 && (
                <div>
                  <div className="text-caption font-semibold text-[var(--text-secondary)] mb-1">
                    {t('wing_matrix_builds_into')}
                  </div>
                  <div className="grid grid-cols-1 gap-1">
                    {standardRecipes.map((recipe) => (
                      <div
                        key={recipe.id}
                        className="flex items-center gap-2 px-1.5 py-1 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)]"
                      >
                        <EntityTrigger
                          type="item"
                          id={recipe.partnerId}
                          ariaLabel={recipe.partnerName}
                          className="shrink-0"
                        >
                          <ItemThumb
                            src={recipe.partnerIconUrl}
                            alt={recipe.partnerName}
                            size={18}
                            className="w-[18px] h-[18px] shrink-0"
                          />
                        </EntityTrigger>
                        <span className="text-caption font-semibold text-[var(--text-muted)] shrink-0">
                          +
                        </span>
                        <EntityTrigger
                          type="item"
                          id={recipe.id}
                          ariaLabel={recipe.name}
                          className="min-w-0 flex-1 items-center gap-2"
                        >
                          {getSet19EmblemVisual(recipe.id, recipe.name) ? (
                            <EmblemCompositeIcon
                              emblemIdOrName={recipe.id}
                              fallbackName={recipe.name}
                              iconUrl={recipe.iconUrl}
                              size={22}
                              roundedClassName="rounded-[3px]"
                            />
                          ) : (
                            <ItemThumb
                              src={recipe.iconUrl}
                              alt={recipe.name}
                              size={22}
                              className="w-[22px] h-[22px] shrink-0 border border-[var(--border-strong)]"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="text-caption font-semibold text-[var(--text-primary)] truncate">
                              {recipe.name}
                            </div>
                          </div>
                        </EntityTrigger>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {emblemRecipes.length > 0 && (
                <div>
                  <div className="text-caption font-semibold text-[var(--text-secondary)] mb-1">
                    {t('wing_matrix_emblems')}
                  </div>
                  <div className="grid grid-cols-1 gap-1">
                    {emblemRecipes.map((recipe) => (
                      <div
                        key={recipe.id}
                        className="flex items-center gap-2 px-1.5 py-1 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)]"
                      >
                        <EntityTrigger
                          type="item"
                          id={recipe.partnerId}
                          ariaLabel={recipe.partnerName}
                          className="shrink-0"
                        >
                          <ItemThumb
                            src={recipe.partnerIconUrl}
                            alt={recipe.partnerName}
                            size={18}
                            className="w-[18px] h-[18px] shrink-0"
                          />
                        </EntityTrigger>
                        <span className="text-caption font-semibold text-[var(--text-muted)] shrink-0">
                          +
                        </span>
                        <EntityTrigger
                          type="item"
                          id={recipe.id}
                          ariaLabel={recipe.name}
                          className="min-w-0 flex-1 items-center gap-2"
                        >
                          {getSet19EmblemVisual(recipe.id, recipe.name) ? (
                            <EmblemCompositeIcon
                              emblemIdOrName={recipe.id}
                              fallbackName={recipe.name}
                              iconUrl={recipe.iconUrl}
                              size={22}
                              roundedClassName="rounded-[3px]"
                            />
                          ) : (
                            <ItemThumb
                              src={recipe.iconUrl}
                              alt={recipe.name}
                              size={22}
                              className="w-[22px] h-[22px] shrink-0 border border-[var(--border-strong)]"
                            />
                          )}
                          <div className="min-w-0 flex-1 flex items-center justify-between gap-1.5">
                            <span className="text-caption font-semibold text-[var(--text-primary)] truncate">
                              {recipe.name}
                            </span>
                            <span className="shrink-0 px-1.5 py-0.5 rounded text-caption font-semibold bg-[var(--accent-subtle)] text-[var(--accent-primary)]">
                              {recipe.isUncategorizedEmblem
                                ? language === 'vi'
                                  ? 'Ấn'
                                  : 'Emblem'
                                : language === 'vi'
                                ? 'Chiến Thuật'
                                : 'Tactician'}
                            </span>
                          </div>
                        </EntityTrigger>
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
