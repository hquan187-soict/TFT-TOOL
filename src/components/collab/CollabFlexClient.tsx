'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Check, Link2, RotateCcw, Shuffle } from 'lucide-react';
import { EntityTelemetry, MetaComp, StaticEntity } from '@/types/tft';
import { usePreferences } from '@/context/PreferencesContext';
import { useOptionalEntityTooltip } from '@/contexts/EntityTooltipContext';
import { COLLAB_GROUPS, isCanonicalCollabEligibleId } from '@/data/tft19-collab-groups';
import { COLLAB_RULES, isEligibleCollabCandidate } from '@/lib/collab/types';
import { narrowCollabPresetGroups } from '@/lib/collab/preset-groups';
import { evaluateCollabPool } from '@/lib/collab/collab-evaluator';
import { suggestCollabComps } from '@/lib/collab/collab-solver';
import { matchCollabToMetaComps } from '@/lib/collab-meta-matcher';
import { CollabPoolPicker } from './CollabPoolPicker';
import { CollabVerdictPanel } from './CollabVerdictPanel';
import { CollabCompSuggestions } from './CollabCompSuggestions';
import { CollabCheatSheet } from './CollabCheatSheet';
import { cn } from '@/lib/utils';

export interface CollabFlexClientProps {
  champions: StaticEntity[];
  traits: StaticEntity[];
  metaComps: MetaComp[];
  telemetry: EntityTelemetry[];
  sonaChampion: StaticEntity;
  initialUnitIds: string[];
  initialCollabId?: number | null;
  activeSetId: string;
  embedded?: boolean;
}

function pickRandomPresetGroupUnits(
  champByLowerId: Map<string, StaticEntity>,
  excludeGroupId?: number | null
): string[] {
  const pool =
    excludeGroupId && COLLAB_GROUPS.length > 1
      ? COLLAB_GROUPS.filter((g) => g.id !== excludeGroupId)
      : COLLAB_GROUPS;
  const pickedGroup = pool[Math.floor(Math.random() * pool.length)];
  if (!pickedGroup) return [];
  return pickedGroup.units
    .map((id) => champByLowerId.get(id.toLowerCase())?.id ?? id)
    .slice(0, COLLAB_RULES.MAX_RANDOM_SLOTS);
}

export const CollabFlexClient: React.FC<CollabFlexClientProps> = ({
  champions,
  traits,
  metaComps,
  telemetry,
  sonaChampion,
  initialUnitIds,
  activeSetId,
  embedded = false,
}) => {
  const { language, t } = usePreferences();
  const isEn = language === 'en';
  const syncStaticData = useOptionalEntityTooltip()?.syncStaticData;

  useEffect(() => {
    syncStaticData?.([...champions, ...traits, sonaChampion], telemetry, metaComps);
  }, [syncStaticData, champions, traits, sonaChampion, metaComps, telemetry]);

  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    initialUnitIds.slice(0, COLLAB_RULES.MAX_RANDOM_SLOTS)
  );
  const [prioritizeSonaUnlock, setPrioritizeSonaUnlock] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasMountedRef = useRef(false);
  const suggestionsSectionRef = useRef<HTMLDivElement | null>(null);

  const champByLowerId = useMemo(() => {
    const map = new Map<string, StaticEntity>();
    for (const champ of champions) {
      map.set(champ.id.toLowerCase(), champ);
    }
    return map;
  }, [champions]);

  const selectedChampions = useMemo(() => {
    const list: StaticEntity[] = [];
    for (const id of selectedIds) {
      const champ = champByLowerId.get(id.toLowerCase());
      if (champ) list.push(champ);
    }
    return list;
  }, [selectedIds, champByLowerId]);

  const narrowingResult = useMemo(
    () => narrowCollabPresetGroups(selectedIds, champions),
    [selectedIds, champions]
  );

  const lockedPreset = useMemo(() => {
    if (
      narrowingResult.exactGroup &&
      narrowingResult.exactGroup.isExactFullMatch
    ) {
      return narrowingResult.exactGroup.group;
    }
    return null;
  }, [narrowingResult]);

  const activeCollabId: number | null = lockedPreset?.id ?? null;

  // Sync ?collab=<id> or ?units=... cleanly via replaceState without full page reload
  useEffect(() => {
    if (embedded) return;
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }

    const url = new URL(window.location.href);
    if (activeCollabId !== null) {
      url.searchParams.set('collab', String(activeCollabId));
      url.searchParams.delete('units');
    } else if (selectedIds.length > 0) {
      url.searchParams.delete('collab');
      url.searchParams.set('units', selectedIds.join(','));
    } else {
      url.searchParams.delete('collab');
      url.searchParams.delete('units');
    }
    const nextUrl = `${url.pathname}${url.search}${url.hash}`;
    window.history.replaceState(window.history.state, '', nextUrl);
  }, [selectedIds, activeCollabId, embedded]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleToggleUnit = useCallback(
    (championId: string) => {
      const lower = championId.toLowerCase();
      const targetChamp = champByLowerId.get(lower);

      setSelectedIds((prev) => {
        const existsIdx = prev.findIndex((id) => id.toLowerCase() === lower);
        if (existsIdx >= 0) {
          return prev.filter((_, idx) => idx !== existsIdx);
        }
        if (
          !targetChamp ||
          !isCanonicalCollabEligibleId(targetChamp.id) ||
          !isEligibleCollabCandidate(targetChamp)
        ) {
          return prev;
        }
        if (prev.length >= COLLAB_RULES.MAX_RANDOM_SLOTS) {
          return prev;
        }
        return [...prev, targetChamp.id];
      });
    },
    [champByLowerId]
  );

  const handleRemoveUnit = useCallback((championId: string) => {
    const lower = championId.toLowerCase();
    setSelectedIds((prev) => prev.filter((id) => id.toLowerCase() !== lower));
  }, []);

  const handleApplyPreset = useCallback(
    (unitIds: string[]) => {
      const next: string[] = [];
      const seen = new Set<string>();
      for (const rawId of unitIds) {
        const lower = rawId.toLowerCase();
        if (seen.has(lower)) continue;
        const found = champByLowerId.get(lower);
        if (
          !found ||
          !isCanonicalCollabEligibleId(found.id) ||
          !isEligibleCollabCandidate(found)
        ) {
          continue;
        }
        seen.add(lower);
        next.push(found.id);
        if (next.length >= COLLAB_RULES.MAX_RANDOM_SLOTS) break;
      }
      if (next.length > 0) {
        setSelectedIds(next);
      }
    },
    [champByLowerId]
  );

  const handleRandomize = useCallback(() => {
    const nextIds = pickRandomPresetGroupUnits(champByLowerId, activeCollabId);
    if (nextIds.length > 0) {
      setSelectedIds(nextIds);
    }
  }, [champByLowerId, activeCollabId]);

  const handleReset = useCallback(() => {
    setSelectedIds([]);
  }, []);

  const handleJumpToMeta = useCallback(() => {
    suggestionsSectionRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }, []);

  const handleCopyLink = useCallback(async () => {
    if (typeof window === 'undefined') return;
    const base = `${window.location.origin}/collab`;
    const shareUrl =
      activeCollabId !== null
        ? `${base}?collab=${activeCollabId}`
        : selectedIds.length > 0
        ? `${base}?units=${encodeURIComponent(selectedIds.join(','))}`
        : base;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = shareUrl;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedLink(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard permission denials silently
    }
  }, [selectedIds, activeCollabId]);

  const canEvaluate =
    selectedChampions.length >= COLLAB_RULES.MIN_RANDOM_SLOTS;
  const canSuggestMeta =
    selectedChampions.length >= 2 || lockedPreset !== null;

  const evaluation = useMemo(() => {
    if (!canEvaluate) return null;
    return evaluateCollabPool(
      selectedChampions,
      sonaChampion,
      champions,
      traits,
      metaComps,
      telemetry
    );
  }, [
    canEvaluate,
    selectedChampions,
    sonaChampion,
    champions,
    traits,
    metaComps,
    telemetry,
  ]);

  const metaMatches = useMemo(() => {
    if (!canSuggestMeta) return null;
    return matchCollabToMetaComps(selectedChampions, metaComps, {
      championsLookup: champions,
      traitsLookup: traits,
      prioritizeSonaUnlock,
    });
  }, [
    canSuggestMeta,
    selectedChampions,
    metaComps,
    champions,
    traits,
    prioritizeSonaUnlock,
  ]);

  const suggestions = useMemo(() => {
    if (!canSuggestMeta) return [];
    return suggestCollabComps(
      selectedChampions,
      sonaChampion,
      champions,
      traits,
      metaComps,
      evaluation
    );
  }, [
    canSuggestMeta,
    selectedChampions,
    sonaChampion,
    champions,
    traits,
    metaComps,
    evaluation,
  ]);

  const unitsNeeded = Math.max(
    0,
    COLLAB_RULES.MIN_RANDOM_SLOTS - selectedChampions.length
  );

  return (
    <div className="space-y-4" data-set-id={activeSetId}>
      {/* ── Header Strip ────────────────────────────────────────────────────── */}
      <div className={embedded ? 'border-b border-hairline pb-2' : 'tactical-hatch border-b border-hairline px-2 py-3 sm:px-4 space-y-3'}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {!embedded && <div className="min-w-0">
            <h1 className="font-headline text-[28px] sm:text-4xl leading-none font-bold text-on-surface">
              {t('collab_title')}
            </h1>
            <p className="text-xs leading-relaxed text-on-surface-muted">
              {t('collab_subtitle')}
            </p>
          </div>}

          {/* Action Buttons */}
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRandomize}
              className="chamfer-sm bg-primary text-on-primary font-bold hover:bg-accent-hover h-9 px-3.5 text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Shuffle className="w-3.5 h-3.5" strokeWidth={2.25} aria-hidden="true" />
              <span>{t('collab_btn_random')}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className={cn(
                'h-8 px-3 rounded-sm border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap',
                copiedLink
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)]'
                  : 'bg-[var(--bg-slot)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-elevated)]'
              )}
            >
              {copiedLink ? (
                <Check className="w-3.5 h-3.5" strokeWidth={2.5} aria-hidden="true" />
              ) : (
                <Link2 className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
              )}
              <span>
                {copiedLink
                  ? t('collab_btn_copied')
                  : t('collab_btn_copy_link')}
              </span>
            </button>

            {selectedIds.length > 0 && <Link
              href={`/flex-toc-he?units=${encodeURIComponent(selectedIds.join(','))}`}
              className="inline-flex h-8 items-center rounded-sm border border-[var(--border-subtle)] px-3 text-xs font-semibold hover:border-[var(--accent-border)]"
            >{language === 'en' ? 'Use pool in Trait Flex' : 'Dùng pool cho Flex Tộc Hệ'}</Link>}
            <button
              type="button"
              onClick={handleReset}
              disabled={selectedIds.length === 0}
              className={cn(
                'h-8 px-3 rounded-sm border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap',
                selectedIds.length === 0
                  ? 'bg-[var(--bg-slot)]/50 text-[var(--text-muted)] border-[var(--border-subtle)] opacity-50 cursor-not-allowed'
                  : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer'
              )}
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
              <span>{t('collab_btn_reset')}</span>
            </button>
          </div>
        </div>

        {/* Compact Collab Rule Pills */}
        {!embedded && <div className="hairline-divider pt-2.5 flex flex-wrap items-center gap-1.5">
          {[
            t('collab_rule_3'),
            t('collab_rule_5'),
            t('collab_rule_copy'),
            t('collab_rule_sona'),
          ].map((ruleText, idx) => (
            <span
              key={`rule-${idx}`}
              className={cn(
                'inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-semibold border tabular-nums',
                idx === 3
                  ? 'bg-[var(--cost-7-bg)] text-[var(--cost-7)] border-[var(--cost-7)]/35'
                  : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
              )}
            >
              {ruleText}
            </span>
          ))}
        </div>}
      </div>

      {/* ── Main 2-Column Desktop Layout ─────────────────────────────────────── */}
      <div className={cn('grid grid-cols-1 gap-4 items-start', embedded ? 'floating-collab-grid' : 'lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]')}>
        {/* Left: Collab Pool Picker */}
        <CollabPoolPicker
          champions={champions}
          sonaChampion={sonaChampion}
          selectedIds={selectedIds}
          onToggleUnit={handleToggleUnit}
          onRemoveUnit={handleRemoveUnit}
          onApplyPreset={handleApplyPreset}
          onReset={handleReset}
          onJumpToMeta={canSuggestMeta ? handleJumpToMeta : undefined}
        />

        {/* Right: Evaluation Verdict + Dynamic Meta Comp Suggestions */}
        <div className="min-w-0 space-y-4">
          {!canEvaluate || !evaluation ? (
            <section
              aria-live="polite"
              className="border border-hairline bg-surface-low p-4 sm:p-5 flex flex-col items-start space-y-2"
            >
              <div className="space-y-1 max-w-md">
                <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)] tracking-tight">
                  {t('collab_empty_title')}
                </h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {t('collab_empty_desc')}
                </p>
              </div>

              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-sm bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                {isEn
                  ? `Need ${unitsNeeded} more unit${unitsNeeded === 1 ? '' : 's'} to evaluate`
                  : `Cần thêm ${unitsNeeded} tướng nữa để bắt đầu đánh giá`}
              </div>

            </section>
          ) : (
            <CollabVerdictPanel
              result={evaluation}
              matchedGroupId={activeCollabId ?? narrowingResult.exactGroup?.group.id ?? null}
            />
          )}

          {canSuggestMeta && (
            <div ref={suggestionsSectionRef}>
              <CollabCompSuggestions
                suggestions={suggestions}
                metaMatches={metaMatches}
                prioritizeSonaUnlock={prioritizeSonaUnlock}
                onTogglePrioritizeSonaUnlock={setPrioritizeSonaUnlock}
              />
            </div>
          )}
        </div>
      </div>

      {/* ── Collapsible Cashout & Sona BiS Cheat Sheet ──────────────────────── */}
      {!embedded && <CollabCheatSheet />}
    </div>
  );
};
