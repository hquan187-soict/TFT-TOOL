'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { Check, Copy, Disc3, Music, Pin, ScrollText, Sparkles, X } from 'lucide-react';
import {
  PinnedCompSnapshot,
  PinnedCoreUnitSnapshot,
  usePinnedComps,
} from '@/contexts/PinnedCompsContext';
import { useOptionalEntityTooltip } from '@/contexts/EntityTooltipContext';
import { usePreferences } from '@/context/PreferencesContext';
import { resolveItem } from '@/lib/adapters/entity-resolver';
import { SET19_SPECIALS, type Set19Special } from '@/lib/data/set19-specials';
import { encodeTeamPlannerCode } from '@/lib/adapters/team-planner-code';
import { cn, getCostBorderColor } from '@/lib/utils';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { TierRating } from '@/types/tft';

const SET19_SPECIAL_LOOKUP: Map<string, Set19Special> = (() => {
  const map = new Map<string, Set19Special>();
  for (const spec of SET19_SPECIALS) {
    map.set(spec.id.toLowerCase(), spec);
    const compactId = spec.id.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (compactId) map.set(compactId, spec);
    const enKey = spec.nameEn.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (enKey) map.set(enKey, spec);
  }
  return map;
})();

function findSet19Special(rawItem: string): Set19Special | undefined {
  const trimmed = rawItem.trim();
  if (!trimmed) return undefined;
  const lower = trimmed.toLowerCase();
  const stripped = lower
    .replace(/^(?:tft\d*_|da_\d*_|item_)+/i, '')
    .replace(/[^a-z0-9]/g, '');
  return SET19_SPECIAL_LOOKUP.get(lower) ?? SET19_SPECIAL_LOOKUP.get(stripped);
}

function renderSpecialItemBadge(spec: Set19Special, label: string): React.ReactNode {
  const id = spec.id;
  const Icon =
    id === 'beast-scroll' || id === 'heavenly-scroll' ? (
      <ScrollText className="w-3 h-3 text-amber-600 dark:text-amber-400" aria-hidden="true" />
    ) : id === 'bard-horn' ? (
      <Music className="w-3 h-3 text-amber-600 dark:text-[#F5C518]" aria-hidden="true" />
    ) : id === 'record-contract' ? (
      <Disc3 className="w-3 h-3 text-purple-600 dark:text-purple-400" aria-hidden="true" />
    ) : (
      <Sparkles className="w-3 h-3 text-[var(--accent-primary)]" aria-hidden="true" />
    );

  return (
    <span
      title={label}
      className="w-[18px] h-[18px] rounded-[3px] bg-[var(--bg-slot)] border border-[var(--border-strong)] inline-flex items-center justify-center shrink-0"
    >
      {Icon}
    </span>
  );
}

interface TierBadgeStyle {
  label: string;
  color: string;
  backgroundColor: string;
  borderColor: string;
}

function getTierBadgeStyle(tier: TierRating, language: 'vi' | 'en'): TierBadgeStyle {
  switch (tier) {
    case 'S':
      return {
        label: 'S',
        color: 'var(--tier-s)',
        backgroundColor: 'var(--tier-s-bg)',
        borderColor: 'rgba(217, 92, 92, 0.28)',
      };
    case 'A':
      return {
        label: 'A',
        color: 'var(--tier-a)',
        backgroundColor: 'var(--tier-a-bg)',
        borderColor: 'rgba(217, 138, 70, 0.28)',
      };
    case 'B':
      return {
        label: 'B',
        color: 'var(--tier-b)',
        backgroundColor: 'var(--tier-b-bg)',
        borderColor: 'rgba(201, 172, 71, 0.28)',
      };
    case 'C':
      return {
        label: 'C',
        color: 'var(--tier-c)',
        backgroundColor: 'var(--tier-c-bg)',
        borderColor: 'rgba(79, 168, 134, 0.28)',
      };
    case 'D':
      return {
        label: 'D',
        color: 'var(--tier-d)',
        backgroundColor: 'var(--tier-d-bg)',
        borderColor: 'rgba(120, 128, 140, 0.28)',
      };
    case 'Spicy':
    default:
      return {
        label: language === 'vi' ? 'Bài Dị' : 'Spicy',
        color: 'var(--accent-primary)',
        backgroundColor: 'var(--accent-subtle)',
        borderColor: 'var(--border-strong)',
      };
  }
}

interface PinnedUnitTileProps {
  unit: PinnedCoreUnitSnapshot;
  displayName: string;
  compact?: boolean;
}

const PinnedUnitTile: React.FC<PinnedUnitTileProps> = ({
  unit,
  displayName,
  compact = false,
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [unit.icon_url]);

  const borderColor = getCostBorderColor(unit.cost);
  const imgSize = compact ? 36 : 40;

  return (
    <div className="flex flex-col items-center min-w-0 w-full">
      <div
        className={cn(
          'relative rounded-md overflow-hidden bg-[var(--bg-elevated)] shrink-0',
          compact ? 'w-9 h-9' : 'w-10 h-10'
        )}
        style={{ border: `2px solid ${borderColor}` }}
      >
        {!imgError && unit.icon_url ? (
          <Image
            src={unit.icon_url}
            alt={displayName}
            width={imgSize}
            height={imgSize}
            className="w-full h-full object-cover"
            unoptimized
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-[var(--text-primary)]">
            {displayName.slice(0, 2).toUpperCase()}
          </div>
        )}

        {(unit.is_carry || unit.is_main_tank) && (
          <span
            aria-label={unit.is_carry ? 'Carry' : 'Tank'}
            title={unit.is_carry ? 'Chủ lực (Carry)' : 'Chống chịu (Tank)'}
            className="absolute top-0 right-0 px-1 text-[9.5px] font-bold leading-[13px] rounded-bl-[3px]"
            style={
              unit.is_carry
                ? {
                    color: 'var(--tier-a)',
                    backgroundColor: 'var(--bg-page)',
                  }
                : {
                    color: 'var(--accent-primary)',
                    backgroundColor: 'var(--bg-page)',
                  }
            }
          >
            {unit.is_carry ? 'C' : 'T'}
          </span>
        )}
      </div>
      <span className="mt-1 w-full text-center text-[10px] font-medium text-[var(--text-secondary)] truncate leading-tight">
        {displayName}
      </span>
    </div>
  );
};

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }
  return false;
}

export const PinnedCompsWidget: React.FC = () => {
  const { pinnedComps, unpinComp, maxPinnedComps, isMounted } = usePinnedComps();
  const { t, language } = usePreferences();
  const tooltipCtx = useOptionalEntityTooltip();

  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [copiedSignature, setCopiedSignature] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const safeIndex =
    pinnedComps.length > 0 ? Math.min(activeIndex, pinnedComps.length - 1) : 0;

  const activeComp: PinnedCompSnapshot | null =
    isMounted && pinnedComps.length > 0 ? pinnedComps[safeIndex] ?? null : null;

  const bisUnits = useMemo(() => {
    if (!activeComp) return [];
    const withItems = activeComp.core_units.filter(
      (unit) => Array.isArray(unit.bis_items) && unit.bis_items.length > 0
    );
    return [...withItems]
      .sort((a, b) => {
        const scoreA = a.is_carry ? 2 : a.is_main_tank ? 1 : 0;
        const scoreB = b.is_carry ? 2 : b.is_main_tank ? 1 : 0;
        return scoreB - scoreA;
      })
      .slice(0, 3);
  }, [activeComp]);

  const handleCopyPlannerCode = async (comp: PinnedCompSnapshot) => {
    const code =
      comp.team_planner_code || encodeTeamPlannerCode(comp.core_units);
    if (!code) return;
    const copied = await copyTextToClipboard(code);
    if (!copied) return;
    setCopiedSignature(comp.signature);
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => {
      setCopiedSignature(null);
    }, 1800);
  };

  return (
    <section aria-label={t('wing_pinned_title')} className="space-y-2.5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Pin
            className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0"
            strokeWidth={1.75}
          />
          <div role="presentation" className="text-xs font-bold tracking-tight text-[var(--text-primary)] truncate">
            {t('wing_pinned_title')}
          </div>
        </div>
        <span className="text-[11px] font-semibold text-[var(--text-muted)] tabular-nums shrink-0 min-w-[44px] text-right">
          {t('wing_pinned_count', {
            count: isMounted ? pinnedComps.length : 0,
            max: maxPinnedComps,
          })}
        </span>
      </div>

      {/* Empty State */}
      {!activeComp ? (
        <div className="rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] p-3.5 text-center space-y-1.5">
          <div className="w-7 h-7 mx-auto rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-muted)]">
            <Pin className="w-3.5 h-3.5" strokeWidth={1.75} />
          </div>
          <p className="text-xs font-semibold text-[var(--text-primary)]">
            {t('wing_pinned_empty')}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
            {t('wing_pinned_empty_hint')}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {/* 1 / 2 / 3 Switcher Tabs */}
          {pinnedComps.length > 1 && (
            <div
              role="tablist"
              aria-label={t('wing_pinned_title')}
              className="flex items-center gap-1"
            >
              {pinnedComps.map((comp, idx) => {
                const isActive = idx === safeIndex;
                return (
                  <button
                    key={comp.signature}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveIndex(idx)}
                    className={`min-w-[28px] h-6 px-2 rounded-md text-[11px] font-bold tabular-nums border transition-colors ${
                      isActive
                        ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--border-strong)]'
                        : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                    }`}
                    title={comp.custom_name || comp.comp_name}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          )}

          {/* Active Comp Header */}
          {(() => {
            const tierStyle = getTierBadgeStyle(activeComp.tier, language);
            const compTitle =
              activeComp.custom_name ||
              (language === 'en'
                ? activeComp.comp_name_en || activeComp.comp_name
                : activeComp.comp_name);
            const rollBadge = activeComp.roll_timing || activeComp.playstyle;
            const isCopied = copiedSignature === activeComp.signature;

            return (
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="min-w-[24px] h-6 px-1.5 rounded-md border text-[11px] font-bold inline-flex items-center justify-center shrink-0 tabular-nums whitespace-nowrap"
                      style={{
                        color: tierStyle.color,
                        backgroundColor: tierStyle.backgroundColor,
                        borderColor: tierStyle.borderColor,
                      }}
                    >
                      {tierStyle.label}
                    </span>
                    <div className="min-w-0">
                      <div
                        className="text-xs font-bold text-[var(--text-primary)] truncate leading-snug"
                        title={compTitle}
                      >
                        {compTitle}
                      </div>
                      {rollBadge && (
                        <span className="inline-block mt-0.5 text-[10px] font-semibold text-[var(--text-secondary)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded px-1.5 py-0.5 tabular-nums truncate max-w-full">
                          {rollBadge}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => unpinComp(activeComp.signature)}
                    title={t('wing_pinned_unpin')}
                    aria-label={t('wing_pinned_unpin')}
                    className="w-6 h-6 rounded-md inline-flex items-center justify-center shrink-0 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-transparent hover:border-[var(--border-subtle)] transition-colors"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </button>
                </div>

                {/* Core Units Cost-Bordered Grid (fits 9+ Exodia units cleanly in 5 cols without truncating Sona) */}
                {(() => {
                  const visibleUnits = activeComp.core_units.slice(0, 10);
                  const useFiveCols = visibleUnits.length > 8;
                  return (
                    <div className="rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] p-2">
                      <div
                        className={cn(
                          'grid',
                          useFiveCols ? 'grid-cols-5 gap-1' : 'grid-cols-4 gap-1.5'
                        )}
                      >
                        {visibleUnits.map((unit, idx) => {
                          const unitName =
                            language === 'en'
                              ? unit.name_en || unit.name
                              : unit.name;
                          return (
                            <EntityTrigger
                              key={`${unit.champion_id}-${idx}`}
                              type="unit"
                              id={unit.champion_id}
                              className="w-full min-w-0 justify-center"
                              ariaLabel={`${unitName} (${unit.cost}g)`}
                            >
                              <PinnedUnitTile
                                unit={unit}
                                displayName={unitName}
                                compact={useFiveCols}
                              />
                            </EntityTrigger>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {/* Carry / Tank BiS Items */}
                {bisUnits.length > 0 && (
                  <div className="rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] px-2 py-1.5 space-y-1.5">
                    {bisUnits.map((unit) => {
                      const unitName =
                        language === 'en'
                          ? unit.name_en || unit.name
                          : unit.name;
                      return (
                        <div
                          key={`bis-${unit.champion_id}`}
                          className="flex items-center justify-between gap-2 min-w-0"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            {unit.is_carry ? (
                              <span
                                aria-label="Carry"
                                className="text-[10px] font-bold uppercase tracking-wider px-1 py-0.5 rounded shrink-0 leading-none"
                                style={{
                                  color: 'var(--tier-a)',
                                  backgroundColor: 'var(--tier-a-bg)',
                                }}
                              >
                                CARRY
                              </span>
                            ) : unit.is_main_tank ? (
                              <span
                                aria-label="Tank"
                                className="text-[10px] font-bold uppercase tracking-wider px-1 py-0.5 rounded shrink-0 leading-none"
                                style={{
                                  color: 'var(--accent-primary)',
                                  backgroundColor: 'var(--accent-subtle)',
                                }}
                              >
                                TANK
                              </span>
                            ) : (
                              <span
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{
                                  backgroundColor: getCostBorderColor(unit.cost),
                                }}
                              />
                            )}
                            <span className="text-[11px] font-medium text-[var(--text-secondary)] truncate">
                              {unitName}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {unit.bis_items.slice(0, 3).map((item, idx) => {
                              const resolved = resolveItem(item, {
                                index: tooltipCtx?.resolverIndex,
                                lang: language,
                              });
                              const special = findSet19Special(item);
                              const itemLabel =
                                (special
                                  ? language === 'en'
                                    ? special.nameEn
                                    : special.nameVi
                                  : undefined) ||
                                resolved?.name ||
                                item;
                              const resolvedIconOrId = resolved?.iconUrl || item;

                              return (
                                <EntityTrigger
                                  key={`${unit.champion_id}-${item}-${idx}`}
                                  type="item"
                                  id={special ? special.id : resolved?.id || item}
                                  ariaLabel={itemLabel}
                                >
                                  {special && !resolved?.iconUrl ? (
                                    renderSpecialItemBadge(special, itemLabel)
                                  ) : (
                                    <ItemIcon
                                      item={resolvedIconOrId}
                                      name={itemLabel}
                                      size={18}
                                      showTooltip={false}
                                    />
                                  )}
                                </EntityTrigger>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* 1-Click Copy Team Planner Code */}
                <button
                  type="button"
                  onClick={() => handleCopyPlannerCode(activeComp)}
                  className={`w-full h-8 px-2.5 rounded-md border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    isCopied
                      ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--border-strong)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                      <span className="truncate">{t('wing_pinned_copied')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                      <span className="truncate">{t('wing_pinned_copy_code')}</span>
                    </>
                  )}
                </button>
              </div>
            );
          })()}
        </div>
      )}
    </section>
  );
};
