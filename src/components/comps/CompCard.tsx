'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Check, Copy, ExternalLink, Pin } from 'lucide-react';
import {
  MetaComp,
  PlaystyleTag,
  RegionCode,
  SupportedLanguage,
} from '@/types/tft';
import { cn } from '@/lib/utils';
import {
  createEntityResolverIndex,
  enrichResolvedTraits,
  EntityResolverIndex,
  generateBilingualCompTitle,
  isGarbageCompTitle,
  resolveTrait,
  resolveUnit,
} from '@/lib/adapters/entity-resolver';
import { encodeTeamPlannerCode } from '@/lib/adapters/team-planner-code';
import { buildBuilderHref } from '@/lib/adapters/comp-board';
import { useOptionalEntityTooltip } from '@/contexts/EntityTooltipContext';
import { usePinnedComps } from '@/contexts/PinnedCompsContext';
import { usePreferences } from '@/context/PreferencesContext';
import { iconButtonClass } from '@/components/ui/Button';
import { avgPlacementTone } from '@/components/ui/StatCell';
import { Toast } from '@/components/ui/Toast';
import { getSet19UnitArt } from '@/lib/data/set19-unit-art';
import { CompRow, type CompRowStat } from '@/components/comps/CompRow';
import { CompUnitPortrait } from '@/components/comps/CompUnitPortrait';
import { CompExpandedPanel } from '@/components/comps/CompExpandedPanel';
import { DifficultyBadge } from '@/components/comps/CompLiveDetails';

export interface CompCardProps {
  comp: MetaComp;
  defaultExpanded?: boolean;
  isSpicy?: boolean;
  isHotMeta?: boolean;
  suppressEditorialBadge?: boolean;
  totalGamesAnalyzed?: number;
  dataSource?: 'live_crawler' | 'pbe_curated';
}

export type DerivedTier = 'S' | 'A' | 'B' | 'C' | 'D' | 'SPECIAL';

export type EarnedStatusKind = 'pinned' | 'featured' | 'spicy' | 'trending';

export interface EarnedStatusBadge {
  kind: EarnedStatusKind;
  label: string;
  className: string;
}

// ─── Pure Exported Domain Helpers (UI & Verification Ready) ──────────────────

export function deriveCompTier(comp: MetaComp): DerivedTier {
  const raw = (comp.tier_override || '').trim().toUpperCase();
  const isAiOwnedTier = Boolean(comp.guide_notes?.live?.owned?.tier_override);
  const mapOverride = (val: string): DerivedTier | null => {
    if (
      val === 'SPECIAL' ||
      val === 'SPICY' ||
      val === 'DỊ' ||
      val === 'DI' ||
      val === 'PEAK'
    ) {
      return 'SPECIAL';
    }
    if (val === 'S' || val === 'A' || val === 'B' || val === 'C' || val === 'D') {
      return val as DerivedTier;
    }
    return null;
  };

  // Explicit admin tier_override always wins over daily_tier.
  if (!isAiOwnedTier) {
    const adminTier = mapOverride(raw);
    if (adminTier) return adminTier;
  }

  const dailyTier = comp.guide_notes?.live?.daily_tier;
  if (dailyTier === 'Peak') return 'SPECIAL';
  if (dailyTier === 'S' || dailyTier === 'A') return dailyTier;

  const aiTier = mapOverride(raw);
  if (aiTier) return aiTier;

  const sig = (comp.comp_signature || '').toLowerCase();
  const name = (comp.custom_name || '').toLowerCase();
  if (
    comp.guide_notes?.is_spicy ||
    sig.includes('spicy') ||
    name.includes('bài dị')
  ) {
    return 'SPECIAL';
  }

  const avg = Number(comp.avg_placement);
  if (!Number.isFinite(avg)) return 'B';
  if (avg <= 3.85) return 'S';
  if (avg <= 4.10) return 'A';
  if (avg <= 4.35) return 'B';
  if (avg <= 4.65) return 'C';
  return 'D';
}

export function resolveEarnedStatusPill(params: {
  isPinned?: boolean;
  isUserPinned?: boolean;
  isEditorialFeatured?: boolean;
  isSpicy: boolean;
  isHotMeta: boolean;
  avgPlacement: number;
  language: SupportedLanguage;
}): EarnedStatusBadge | null {
  const {
    isPinned,
    isUserPinned,
    isEditorialFeatured,
    isSpicy,
    isHotMeta,
    avgPlacement,
    language,
  } = params;
  const isEn = language === 'en';
  const userPinned = isUserPinned ?? Boolean(isPinned);

  if (userPinned) {
    return {
      kind: 'pinned',
      label: isEn ? 'Pinned' : 'Đã ghim',
      className: 'border-[var(--border-strong)] text-[var(--text-primary)]',
    };
  }

  if (isSpicy) {
    return {
      kind: 'spicy',
      label: isEn ? 'Off-meta' : 'Bài dị',
      className: 'border-[var(--tier-special)] text-[var(--tier-special)]',
    };
  }

  if (isHotMeta && avgPlacement <= 3.85) {
    return {
      kind: 'trending',
      label: isEn ? 'Hot' : 'Thịnh hành',
      className: 'border-[var(--border-strong)] text-[var(--text-primary)]',
    };
  }

  if (isEditorialFeatured) {
    return {
      kind: 'featured',
      label: isEn ? 'Featured' : 'Đề xuất',
      className: 'border-[var(--border-subtle)] text-[var(--text-secondary)]',
    };
  }

  return null;
}

function sanitizeCompDisplayTitle(title: string, language: SupportedLanguage): string {
  return title
    .replace(/\bCollab\s+Group\s+\d+\b/gi, language === 'en' ? 'Collab' : 'Hợp Tác')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function resolveCompDisplayTitle(
  comp: MetaComp,
  index: EntityResolverIndex,
  language: SupportedLanguage
): string {
  const auto = generateBilingualCompTitle(
    comp.core_traits || [],
    comp.core_units || [],
    index
  );

  // Names the Meta AI pipeline wrote (still listed in live.owned) use raw Riot IDs; the resolver names them better.
  const owned = comp.guide_notes?.live?.owned;
  if (language === 'en') {
    const curatedEn = comp.guide_notes?.custom_name_en;
    if (curatedEn && !owned?.['guide_notes.custom_name_en'] && !isGarbageCompTitle(curatedEn)) {
      return sanitizeCompDisplayTitle(curatedEn, language);
    }
    return auto.en;
  }

  if (comp.custom_name && !owned?.custom_name && !isGarbageCompTitle(comp.custom_name)) {
    return sanitizeCompDisplayTitle(comp.custom_name, language);
  }
  return auto.vi;
}

export function localizePlaystyle(
  playstyle: PlaystyleTag | string | undefined,
  language: SupportedLanguage
): string {
  const isEn = language === 'en';
  const ps = (playstyle || '').trim();
  const psLower = ps.toLowerCase();

  if (psLower.includes('hero augment') || psLower.includes('lõi anh hùng')) {
    return isEn ? 'Hero Augment' : 'Lõi Anh Hùng';
  }
  if (psLower === 'slow roll 5' || psLower === 'slow roll lvl 5' || psLower.includes('roll 5')) {
    return isEn ? 'Reroll 1g' : 'Reroll 1V';
  }
  if (psLower === 'slow roll 6' || psLower === 'slow roll lvl 6' || psLower.includes('roll 6')) {
    return isEn ? 'Reroll 2g' : 'Reroll 2V';
  }
  if (psLower === 'slow roll 7' || psLower === 'slow roll lvl 7' || psLower.includes('roll 7')) {
    return isEn ? 'Reroll 3g' : 'Reroll 3V';
  }
  if (psLower === 'fast 8' || psLower === 'standard 4 tiền') {
    return 'Fast 8';
  }
  if (psLower.includes('fast 9') || psLower.includes('exodia') || psLower.includes('fast 10')) {
    return 'Fast 9';
  }
  if (psLower === 'hyper roll') {
    return 'Hyper Roll';
  }

  return playstyle || 'Standard';
}

export { buildBuilderBoardUnits, buildBuilderHref } from '@/lib/adapters/comp-board';

export const CompCard: React.FC<CompCardProps> = ({
  comp,
  defaultExpanded = false,
  isSpicy,
  isHotMeta = false,
  suppressEditorialBadge = false,
  totalGamesAnalyzed,
  dataSource,
}) => {
  const panelId = useId();
  const copyToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pinToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [copiedCodeToast, setCopiedCodeToast] = useState(false);
  const [pinLimitToast, setPinLimitToast] = useState(false);

  useEffect(() => {
    return () => {
      if (copyToastTimerRef.current) clearTimeout(copyToastTimerRef.current);
      if (pinToastTimerRef.current) clearTimeout(pinToastTimerRef.current);
    };
  }, []);

  const tooltipCtx = useOptionalEntityTooltip();
  const { language, t } = usePreferences();
  const { isPinned, togglePinComp, maxPinnedComps } = usePinnedComps();

  const fallbackIndex = useMemo(
    () => createEntityResolverIndex([], comp.set_id || 'TFT19'),
    [comp.set_id]
  );
  const resolverIndex = tooltipCtx?.resolverIndex ?? fallbackIndex;
  const resolveByIconUrl = tooltipCtx?.resolveItemByIconUrl;
  const isEn = language === 'en';

  const isUserPinned = isPinned(comp.comp_signature);
  const isEditorialFeatured = Boolean(comp.is_pinned) && !suppressEditorialBadge;
  const dailyTier = comp.guide_notes?.live?.daily_tier;
  const isAiOwnedTier = Boolean(comp.guide_notes?.live?.owned?.tier_override);
  const isAdminTierOverride = Boolean(comp.tier_override && !isAiOwnedTier);
  const hasDailyWithAiTier = Boolean(dailyTier && !isAdminTierOverride);
  const effectiveSpicy = hasDailyWithAiTier
    ? dailyTier === 'Peak'
    : Boolean(
        isSpicy ??
          (comp.guide_notes?.is_spicy ||
            comp.tier_override === 'Spicy' ||
            (comp.games_count < 600 && comp.avg_placement < 3.65))
      );

  const tier = deriveCompTier(comp);
  const hasExplicitStandardOverride =
    comp.tier_override === 'S' ||
    comp.tier_override === 'A' ||
    comp.tier_override === 'B' ||
    comp.tier_override === 'C' ||
    comp.tier_override === 'D';
  const isSpecialCrest = hasDailyWithAiTier
    ? tier === 'SPECIAL'
    : tier === 'SPECIAL' ||
      comp.tier_override === 'Spicy' ||
      (effectiveSpicy && !hasExplicitStandardOverride);
  const crestTier = isSpecialCrest ? 'SPECIAL' : tier;

  const displayTitle = useMemo(
    () => resolveCompDisplayTitle(comp, resolverIndex, language),
    [comp, resolverIndex, language]
  );

  const statusPill = resolveEarnedStatusPill({
    isUserPinned,
    isEditorialFeatured,
    isSpicy: effectiveSpicy && crestTier !== 'SPECIAL',
    isHotMeta,
    avgPlacement: Number(comp.avg_placement),
    language,
  });

  const playstyleLabel = localizePlaystyle(comp.guide_notes?.playstyle, language);

  const regions = (comp.regions_seen ?? []) as RegionCode[];
  const regionLabel =
    regions.length === 0
      ? 'GLOBAL'
      : regions.length === 1
        ? regions[0].toUpperCase()
        : `${regions[0].toUpperCase()}+${regions.length - 1}`;

  // Active traits — with fallback computation from core_units when core_traits is empty
  const visibleTraits = useMemo(() => {
    const enriched = enrichResolvedTraits(comp.core_traits || [], {
      index: resolverIndex,
      lang: language,
    });
    if (enriched.length > 0) return enriched;

    const traitCountMap = new Map<string, { viName: string; count: number }>();
    for (const unit of comp.core_units || []) {
      const resolved =
        resolveUnit(unit.champion_id, { index: resolverIndex }) ??
        (unit.name ? resolveUnit(unit.name, { index: resolverIndex }) : null);
      if (!resolved) continue;
      for (const traitVi of resolved.traitsVi) {
        const existing = traitCountMap.get(traitVi);
        traitCountMap.set(traitVi, {
          viName: traitVi,
          count: (existing?.count ?? 0) + 1,
        });
      }
    }

    const rawTraits: import('@/types/tft').CompTraitInfo[] = [];
    for (const [traitVi, { count }] of traitCountMap.entries()) {
      const traitResolved = resolveTrait(traitVi, { index: resolverIndex });
      const isUnique = traitResolved?.isUnique || false;
      if (count < 2 && !isUnique) continue;
      rawTraits.push({
        trait_id: traitResolved?.id || traitVi,
        name: traitVi,
        count,
        style: isUnique ? 'gold' : 'bronze',
      });
    }

    return enrichResolvedTraits(rawTraits, { index: resolverIndex, lang: language });
  }, [comp.core_traits, comp.core_units, resolverIndex, language]);

  // Icon + count chips need less room than named chips, so the row shows up to six.
  const topTraits = useMemo(() => {
    const activeOnly = visibleTraits.filter(
      (tr) => tr.count >= 2 || tr.style === 'gold' || tr.style === 'prismatic'
    );
    return (activeOnly.length > 0 ? activeOnly : visibleTraits).slice(0, 6);
  }, [visibleTraits]);

  const splashUrl = useMemo(() => {
    const units = comp.core_units ?? [];
    const carry =
      units.find((unit) => unit.is_carry) ??
      [...units].sort((a, b) => (b.bis_items?.length ?? 0) - (a.bis_items?.length ?? 0))[0];
    if (!carry) return undefined;
    const id = resolveUnit(carry.champion_id, { index: resolverIndex })?.id ?? carry.champion_id;
    return getSet19UnitArt(id, 'background');
  }, [comp.core_units, resolverIndex]);

  // Team Planner code & /builder URL
  const teamPlannerCode = useMemo(
    () =>
      encodeTeamPlannerCode(
        comp.core_units || [],
        comp.set_id || 'TFT19'
      ),
    [comp.core_units, comp.set_id]
  );

  const builderHref = useMemo(
    () => buildBuilderHref(comp, displayTitle, resolverIndex, resolveByIconUrl),
    [comp, displayTitle, resolverIndex, resolveByIconUrl]
  );

  const handleCopyTeamPlanner = async (e: React.MouseEvent) => {
    e.stopPropagation();
    let copied = false;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(teamPlannerCode);
        copied = true;
      } catch {
        copied = false;
      }
    }
    if (!copied && typeof document !== 'undefined') {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = teamPlannerCode;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      if (copyToastTimerRef.current) clearTimeout(copyToastTimerRef.current);
      setCopiedCodeToast(true);
      copyToastTimerRef.current = setTimeout(() => setCopiedCodeToast(false), 2400);
    }
  };

  const handleTogglePin = (e: React.MouseEvent) => {
    e.stopPropagation();
    const res = togglePinComp(comp);
    if (res.limitReached) {
      if (pinToastTimerRef.current) clearTimeout(pinToastTimerRef.current);
      setPinLimitToast(true);
      pinToastTimerRef.current = setTimeout(() => setPinLimitToast(false), 2600);
    }
  };

  const avgNum = Number(comp.avg_placement);
  const winRateNum = Number(comp.win_rate);
  const top4Num = Number(comp.top4_rate);

  const hasTotalGames =
    typeof totalGamesAnalyzed === 'number' && totalGamesAnalyzed > 0;
  const isPbeCurated =
    dataSource === 'pbe_curated' ||
    (dataSource === undefined &&
      ((comp.patch || '').toLowerCase().includes('pbe') || !hasTotalGames));
  const pickRateStr = hasTotalGames
    ? `${((comp.games_count / totalGamesAnalyzed) * 100).toFixed(1)}%`
    : comp.games_count > 999
      ? `${(comp.games_count / 1000).toFixed(1)}k`
      : String(comp.games_count);

  // Honest stats: curated guides or 0-board watch rows show "—" until ranked boards exist.
  const rank = !isPbeCurated && comp.games_count > 0;
  const stats: CompRowStat[] = [
    { label: isEn ? 'Avg place' : 'Hạng TB', value: rank ? avgNum.toFixed(2) : null, tone: avgPlacementTone(avgNum) },
    { label: 'Top 4', value: rank ? `${top4Num.toFixed(1)}%` : null },
    { label: isEn ? 'Win' : 'Thắng', value: rank ? `${winRateNum.toFixed(1)}%` : null, extra: true },
    {
      label: hasTotalGames ? (isEn ? 'Pick' : 'Tỉ lệ chọn') : (isEn ? 'Games' : 'Trận'),
      value: rank ? pickRateStr : null,
      extra: true,
    },
  ];

  // Data source: AI-measured rows vs admin-curated rows that only receive AI stats. Live rows share one
  // sample (regions sit in the expanded panel), so the source replaces the region label to keep 84 px rows.
  const livePeak = !isPbeCurated ? comp.guide_notes?.live?.peak : undefined;
  const liveSource = !isPbeCurated ? comp.guide_notes?.live?.source : undefined;
  const sourceLabel = liveSource === 'ai_live' ? 'AI' : liveSource === 'curated_with_ai_stats' ? 'Admin' : undefined;
  const liveDifficulty = liveSource && !livePeak ? comp.guide_notes?.live?.difficulty : undefined;
  const peakStatusLabel = livePeak
    ? livePeak.status === 'confirmed'
      ? (isEn ? 'Confirmed' : 'Đã kiểm chứng')
      : (isEn ? 'Needs data' : 'Chờ dữ liệu')
    : null;

  const pinLabel = isUserPinned ? t('wing_pinned_unpin') : t('wing_pinned_title');
  const copyLabel = isEn ? 'Copy Team Planner code' : 'Chép mã Team Planner';
  const builderLabel = isEn ? 'Open in Team Builder' : 'Mở trong Xếp đội';

  return (
    <>
      <CompRow
        tier={crestTier}
        title={displayTitle}
        meta={[playstyleLabel, isPbeCurated ? (isEn ? 'Guide' : 'Giáo án') : sourceLabel ?? regionLabel]}
        badge={
          (peakStatusLabel || statusPill || liveDifficulty) && (
            <>
              {peakStatusLabel && (
                <span className="inline-flex items-center whitespace-nowrap rounded-sm border border-[var(--border-subtle)] px-1.5 text-caption font-semibold text-[var(--text-secondary)]">
                  {peakStatusLabel}
                </span>
              )}
              {liveDifficulty && <DifficultyBadge difficulty={liveDifficulty} language={language} />}
              {statusPill && (
                <span className={cn('whitespace-nowrap rounded-sm border px-1.5 text-caption font-semibold', statusPill.className)}>
                  {statusPill.label}
                </span>
              )}
            </>
          )
        }
        traits={topTraits}
        units={(comp.core_units ?? []).map((unit, idx) => (
          <CompUnitPortrait
            key={`${unit.champion_id}-${idx}`}
            unit={unit}
            index={resolverIndex}
            language={language}
            resolveByIconUrl={resolveByIconUrl}
          />
        ))}
        splashUrl={splashUrl}
        stats={stats}
        statsTitle={rank ? undefined : isEn ? 'No ranked data for this patch yet' : 'Chưa có dữ liệu rank cho bản này'}
        actions={
          <>
            <button type="button" onClick={handleCopyTeamPlanner} aria-label={copyLabel} title={copyLabel} className={iconButtonClass()}>
              {copiedCodeToast ? (
                <Check className="h-4 w-4 text-[var(--delta-good)]" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
            <button type="button" onClick={handleTogglePin} aria-pressed={isUserPinned} aria-label={pinLabel} title={pinLabel} className={iconButtonClass()}>
              <Pin className="h-4 w-4" strokeWidth={1.75} fill={isUserPinned ? 'currentColor' : 'none'} aria-hidden="true" />
            </button>
            <Link href={builderHref} onClick={(e) => e.stopPropagation()} aria-label={builderLabel} title={builderLabel} className={iconButtonClass()}>
              <ExternalLink className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </>
        }
        expanded={expanded}
        onToggle={() => setExpanded((prev) => !prev)}
        panelId={panelId}
        language={language}
      >
        <CompExpandedPanel comp={comp} />
      </CompRow>

      <Toast open={copiedCodeToast}>
        <Check className="h-4 w-4 shrink-0 text-[var(--delta-good)]" strokeWidth={1.75} aria-hidden="true" />
        <span>{t('copied_team_planner')}</span>
        <code className="truncate rounded-sm bg-[var(--bg-slot)] px-1.5 py-0.5 font-mono text-caption text-[var(--text-secondary)]">
          {teamPlannerCode}
        </code>
      </Toast>
      <Toast open={pinLimitToast}>
        <Pin className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span>
          {isEn
            ? `You can pin up to ${maxPinnedComps} comps. Unpin one in Quick utilities first.`
            : `Chỉ ghim tối đa ${maxPinnedComps} đội hình. Bỏ ghim bớt trong Tiện ích nhanh trước.`}
        </span>
      </Toast>
    </>
  );
};

export default CompCard;
