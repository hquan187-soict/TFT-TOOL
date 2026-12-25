'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Crosshair,
  ExternalLink,
  Pin,
  Zap,
} from 'lucide-react';
import { ChampionIcon } from '@/components/ui/ChampionIcon';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { TierCrest } from '@/components/ui/TierCrest';
import { usePreferences } from '@/context/PreferencesContext';
import { useOptionalEntityTooltip } from '@/contexts/EntityTooltipContext';
import { usePinnedComps } from '@/contexts/PinnedCompsContext';
import { createEntityResolverIndex, resolveUnit } from '@/lib/adapters/entity-resolver';
import { localizePlaystyle, resolveCompDisplayTitle } from '@/lib/comps/comp-display';
import {
  getChampionUnlockInfo,
  isTwoSlotUnit,
  isUnlockableChampion,
} from '@/lib/adapters/set-mechanic';
import { encodeTeamPlannerCode } from '@/lib/adapters/team-planner-code';
import { resolveItem } from '@/lib/items';
import { MetaComp } from '@/types/tft';
import {
  ItemTelemetryEntry,
  TelemetryTierRank,
  formatSignedDelta,
  getDeltaTextStyle,
  getTierBadgeStyle,
  lookupItemTelemetry,
} from './item-flex-utils';

export interface CarouselPriority {
  componentId: string;
  componentName: string;
  iconUrl: string;
  targetItemName: string;
  targetItemIconUrl?: string;
}

export interface MatchedSlamItem {
  id: string;
  name: string;
  matchKind: 'bis' | 'emblem' | 'flex';
  holderName?: string;
}

export interface CompMatchScore {
  comp: MetaComp;
  score: number;
  matchedItems: string[];
  slamItem: string | null;
  slamItems: MatchedSlamItem[];
  bisMatchCount: number;
  flexMatchCount: number;
  allCoreBisCraftable: boolean;
  carouselPriority: CarouselPriority | null;
}

interface CompMatcherProps {
  topComps: CompMatchScore[];
  benchLength: number;
  activeSetId: string;
  itemTelemetryMap?: Record<string, ItemTelemetryEntry>;
}

function ScoreBadge({ score, isEn }: { score: number; isEn: boolean }) {
  const style =
    score >= 70
      ? {
          color: 'var(--delta-good)',
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'color-mix(in srgb, var(--delta-good) 40%, transparent)',
        }
      : {
          color: 'var(--text-secondary)',
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
        };

  return (
    <span
      className="inline-flex flex-col items-end gap-0.5 border px-2 py-1 leading-none shrink-0"
      style={style}
    >
      <span className="tabular-nums text-base font-bold">{score}%</span>
      <span className="text-caption font-semibold">{isEn ? 'Match' : 'Khớp đồ'}</span>
    </span>
  );
}

function MatchKindTag({
  kind,
  isEn,
}: {
  kind: MatchedSlamItem['matchKind'];
  isEn: boolean;
}) {
  if (kind === 'bis') {
    return (
      <span
        className="text-caption font-bold px-1 py-px rounded border leading-none shrink-0"
        style={{
          color: 'var(--text-primary)',
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-strong)',
        }}
      >
        BiS
      </span>
    );
  }
  if (kind === 'emblem') {
    return (
      <span
        className="text-caption font-bold px-1 py-px rounded border leading-none shrink-0"
        style={{ color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
      >
        {isEn ? 'Emb' : 'Ấn'}
      </span>
    );
  }
  return (
    <span
      className="text-caption font-bold px-1 py-px rounded border leading-none shrink-0"
      style={{ color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
    >
      Flex
    </span>
  );
}

function resolveCompTierLabel(comp: MetaComp): {
  label: string;
  isSpicy: boolean;
  rank: TelemetryTierRank;
} {
  if (comp.tier_override === 'Spicy' || comp.tier_override === 'SPECIAL') {
    return { label: 'SPECIAL', isSpicy: true, rank: 'S' };
  }
  if (comp.tier_override) {
    return { label: comp.tier_override, isSpicy: false, rank: comp.tier_override };
  }
  const avg = comp.avg_placement || 4.3;
  const rank: TelemetryTierRank =
    avg <= 3.85 ? 'S' : avg <= 4.15 ? 'A' : avg <= 4.45 ? 'B' : avg <= 4.75 ? 'C' : 'D';
  return { label: rank, isSpicy: false, rank };
}

export function CompMatcher({
  topComps,
  benchLength,
  activeSetId,
  itemTelemetryMap,
}: CompMatcherProps) {
  const { language, t } = usePreferences();
  const isEn = language === 'en';
  const { isPinned, togglePinComp } = usePinnedComps();
  const tooltipCtx = useOptionalEntityTooltip();
  const fallbackResolverIndex = React.useMemo(
    () => createEntityResolverIndex([], activeSetId || 'TFT19'),
    [activeSetId]
  );
  const resolverIndex = tooltipCtx?.resolverIndex ?? fallbackResolverIndex;

  const [copiedSig, setCopiedSig] = useState<string | null>(null);
  const [limitToastSig, setLimitToastSig] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const limitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (limitTimerRef.current) clearTimeout(limitTimerRef.current);
    };
  }, []);

  const handleTogglePin = (comp: MetaComp) => {
    const res = togglePinComp(comp);
    if (res.limitReached) {
      setLimitToastSig(comp.comp_signature);
      if (limitTimerRef.current) clearTimeout(limitTimerRef.current);
      limitTimerRef.current = setTimeout(() => setLimitToastSig(null), 1800);
    } else {
      setLimitToastSig(null);
    }
  };

  const handleCopyPlannerCode = async (signature: string, code: string) => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedSig(signature);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedSig(null), 1600);
    } catch {
      // Clipboard API unavailable or blocked
    }
  };

  return (
    <section className="station-paper min-w-0 p-3 space-y-3 sm:p-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-title text-on-surface tabular-nums">
            {isEn
              ? `Top matched comps (${topComps.length})`
              : `Đội hình phù hợp (${topComps.length})`}
          </h2>
        </div>
        {topComps.length > 0 && (
          <span className="text-caption text-[var(--text-muted)] font-medium">
            {isEn
              ? 'Ranked by BiS/Flex slam, item tier & avg placement'
              : 'Xếp hạng theo khớp BiS/Flex, hạng trang bị & hạng TB'}
          </span>
        )}
      </div>

      {/* Content */}
      {benchLength === 0 ? (
        <div className="flex flex-col items-center justify-center min-h-32 text-center">
          <Crosshair size={22} className="text-[var(--text-muted)] mb-2" />
          <p className="text-caption text-[var(--text-muted)]">
            {isEn
              ? 'Select components on the bench to match Set 19 meta comps'
              : 'Chọn các mảnh đồ trên băng ghế để hệ thống đề xuất đội hình tối ưu'}
          </p>
        </div>
      ) : topComps.length === 0 ? (
        <div className="flex flex-col items-center justify-center min-h-32 text-center">
          <p className="text-caption text-[var(--text-secondary)] font-medium">
            {isEn
              ? 'No matching comps found for current bench'
              : 'Chưa tìm thấy đội hình khớp với mảnh đồ hiện tại'}
          </p>
          <p className="text-caption text-[var(--text-muted)] mt-1">
            {isEn
              ? 'Add or swap components on your bench'
              : 'Thêm hoặc thay đổi các mảnh đồ trên băng ghế'}
          </p>
        </div>
      ) : (
        <div className="hairline-divider hairline-divide-y">
          {topComps.map(
            (
              {
                comp,
                score,
                slamItems,
                allCoreBisCraftable,
                carouselPriority,
              },
              rank
            ) => {
              const compName = resolveCompDisplayTitle(comp, resolverIndex, language);
              const playstyleLabel = comp.guide_notes?.playstyle
                ? localizePlaystyle(comp.guide_notes.playstyle, language)
                : null;

              const tierInfo = resolveCompTierLabel(comp);
              const pinned = isPinned(comp.comp_signature);
              const teamPlannerCode = encodeTeamPlannerCode(comp.core_units || [], comp.set_id || activeSetId);
              const isCopied = Boolean(teamPlannerCode) && copiedSig === comp.comp_signature;
              const isLimitToast = limitToastSig === comp.comp_signature;

              // Prioritize Carry -> Main Tank -> Higher Cost -> Original Order
              const orderedUnits = [...(comp.core_units || [])]
                .map((u, idx) => ({
                  unit: u,
                  idx,
                  prio: u.is_carry ? 0 : u.is_main_tank ? 1 : 2,
                }))
                .sort(
                  (a, b) =>
                    a.prio - b.prio ||
                    b.unit.cost - a.unit.cost ||
                    a.idx - b.idx
                )
                .slice(0, 8)
                .map((entry) => entry.unit);

              const primarySlams = slamItems.slice(0, 3);
              const extraSlams = slamItems.slice(3);

              return (
                <div
                  key={comp.comp_signature}
                  className="py-3.5 px-1.5 surface-row-hover space-y-2.5"
                >
                  {/* Row 1: Rank + TierCrest + Name + Telemetry + Score */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-caption font-bold text-[var(--text-muted)] tabular-nums shrink-0">
                          #{rank + 1}
                        </span>
                        <TierCrest
                          tier={tierInfo.isSpicy ? 'Spicy' : tierInfo.rank}
                          size="sm"
                        />
                        <span className="text-body-sm font-bold text-[var(--text-primary)]">
                          {compName}
                        </span>
                        {playstyleLabel && (
                          <span className="inline-block text-caption font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-slot)] text-[var(--text-secondary)] leading-none">
                            {playstyleLabel}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-caption text-[var(--text-muted)] tabular-nums">
                        <span>
                          {isEn ? 'Avg' : 'Hạng TB'}:{' '}
                          <strong className="text-[var(--text-primary)] tabular-nums">
                            {comp.games_count > 0 ? comp.avg_placement.toFixed(2) : '—'}
                          </strong>
                        </span>
                        <span>
                          Top 4:{' '}
                          <strong className="text-[var(--text-secondary)] tabular-nums">
                            {comp.games_count > 0 ? `${comp.top4_rate.toFixed(1)}%` : '—'}
                          </strong>
                        </span>
                        {comp.games_count === 0 && <span>{isEn ? 'Guide' : 'Giáo án'}</span>}
                      </div>
                    </div>

                    <ScoreBadge score={score} isEn={isEn} />
                  </div>

                  {/* Row 2: Carry/Tank & Core Lineup with 2px Cost Borders, Locks, 2Ô & 3 BiS Icons */}
                  <div className="flex items-start gap-2 flex-wrap">
                    {orderedUnits.map((unit) => {
                      const resolved =
                        resolveUnit(unit.champion_id, { lang: language }) ??
                        (unit.name
                          ? resolveUnit(unit.name, { lang: language })
                          : null);
                      const finalId = resolved?.id || unit.champion_id;
                      const finalIcon = resolved?.iconUrl || unit.icon_url;
                      const finalName = resolved?.name || unit.name;
                      const finalCost = resolved?.cost ?? unit.cost;
                      const unlockInfo = getChampionUnlockInfo(finalId);
                      const isLocked = Boolean(
                        unit.is_locked ||
                          isUnlockableChampion(resolved?.entity.mechanics) ||
                          unlockInfo
                      );
                      const slotsRequired =
                        unit.slots_required ??
                        unlockInfo?.slotsRequired ??
                        (isTwoSlotUnit(unit) ||
                        isTwoSlotUnit(resolved?.entity.mechanics)
                          ? 2
                          : 1);
                      const bisList = (unit.bis_items || []).slice(0, 3);

                      return (
                        <div
                          key={`${comp.comp_signature}-${unit.champion_id}`}
                          className="flex flex-col items-center shrink-0"
                        >
                          <EntityTrigger
                            type="unit"
                            id={finalId}
                            ariaLabel={finalName}
                          >
                            <ChampionIcon
                              name={finalName}
                              cost={finalCost}
                              iconUrl={finalIcon}
                              starLevel={unit.star_level}
                              size="sm"
                              isCarry={unit.is_carry}
                              isMainTank={unit.is_main_tank}
                              isLocked={isLocked}
                              slotsRequired={slotsRequired}
                              bisItems={[]}
                              showName={false}
                            />
                          </EntityTrigger>

                          {bisList.length > 0 && (
                            <div className="flex items-center gap-0.5 mt-1">
                              {bisList.map((bisRaw, bisIdx) => {
                                const bisResolved = resolveItem(bisRaw);
                                const bisEntityId =
                                  bisResolved.id !== 'unknown'
                                    ? bisResolved.id
                                    : bisRaw;
                                return (
                                  <EntityTrigger
                                    key={`${unit.champion_id}-bis-${bisIdx}`}
                                    type="item"
                                    id={bisEntityId}
                                    ariaLabel={bisResolved.name}
                                  >
                                    <ItemIcon
                                      item={bisRaw}
                                      name={bisResolved.name}
                                      size={15}
                                      showTooltip={false}
                                    />
                                  </EntityTrigger>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Row 3: Actionable Insights (Slam ngay & ưu tiên đi chợ) */}
                  <div className="space-y-2 pt-2 text-caption">
                    {/* Slam now (displays ALL matched craftable BiS / Emblem / Flex items) */}
                    <div className="flex items-start gap-1.5 min-w-0 flex-wrap border border-hairline bg-secondary-container px-2 py-1.5">
                      <span className="inline-flex items-center gap-1 pt-0.5 shrink-0">
                        <Zap
                          size={12}
                          className="text-on-secondary-container shrink-0"
                        />
                        <span
                          className="font-bold text-on-secondary-container"
                        >
                          {isEn ? 'Slam now' : 'Slam ngay'}
                        </span>
                      </span>

                      {primarySlams.length > 0 ? (
                        <div className="flex items-center gap-1.5 flex-wrap flex-1 min-w-0">
                          {primarySlams.map((slam) => {
                            const slamResolved = resolveItem(slam.id);
                            const entityId =
                              slamResolved.id !== 'unknown'
                                ? slamResolved.id
                                : slam.id;
                            const slamName =
                              slam.name || slamResolved.name;
                            const slamTel =
                              lookupItemTelemetry(itemTelemetryMap, entityId) ??
                              lookupItemTelemetry(itemTelemetryMap, slamName);

                            return (
                              <EntityTrigger
                                key={`${comp.comp_signature}-slam-${entityId}`}
                                type="item"
                                id={entityId}
                                ariaLabel={slamName}
                              >
                                <div className="inline-flex items-center gap-1 min-w-0 px-1.5 py-0.5 rounded-sm bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] transition-colors">
                                  <ItemIcon
                                    item={entityId}
                                    name={slamName}
                                    size={16}
                                    showTooltip={false}
                                  />
                                  <span className="text-[var(--text-primary)] font-semibold max-w-[115px]">
                                    {slamName}
                                  </span>
                                  <MatchKindTag kind={slam.matchKind} isEn={isEn} />
                                  {slamTel && (
                                    <TierCrest tier={slamTel.tier} size="xs" />
                                  )}
                                </div>
                              </EntityTrigger>
                            );
                          })}
                        </div>
                      ) : (
                        <span className="text-[var(--text-muted)] italic pt-0.5">
                          {isEn ? 'Need 2nd piece' : 'Chưa đủ mảnh ghép'}
                        </span>
                      )}
                    </div>

                    {/* Carousel Priority (ONLY exact single missing component for uncrafted BiS) */}
                    <div className="flex items-center gap-1.5 min-w-0 flex-wrap border border-hairline bg-[var(--bg-elevated)] px-2 py-1.5">
                      <Compass
                        size={12}
                        className="text-[var(--text-primary)] shrink-0"
                      />
                      <span className="text-[var(--text-primary)] font-semibold shrink-0">
                        {isEn ? 'Carousel Priority' : 'Ưu tiên đi chợ'}
                      </span>
                      {carouselPriority ? (
                        (() => {
                          const compEntityId = `TFT_Item_${carouselPriority.componentId}`;
                          const targetResolved = resolveItem(
                            carouselPriority.targetItemName
                          );
                          const targetEntityId =
                            targetResolved.id !== 'unknown'
                              ? targetResolved.id
                              : carouselPriority.targetItemName;
                          return (
                            <div className="flex items-center gap-1 min-w-0 flex-wrap">
                              <EntityTrigger
                                type="item"
                                id={compEntityId}
                                ariaLabel={carouselPriority.componentName}
                              >
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-[var(--bg-slot)]">
                                  <ItemIcon
                                    item={compEntityId}
                                    name={carouselPriority.componentName}
                                    size={15}
                                    showTooltip={false}
                                  />
                                  <span className="text-[var(--text-primary)] font-bold max-w-[115px]">
                                    {carouselPriority.componentName}
                                  </span>
                                </span>
                              </EntityTrigger>
                              <span className="text-[var(--text-muted)] text-caption">
                                →
                              </span>
                              <EntityTrigger
                                type="item"
                                id={targetEntityId}
                                ariaLabel={targetResolved.name}
                              >
                                <span className="inline-flex items-center gap-1 text-caption text-[var(--text-secondary)]">
                                  <ItemIcon
                                    item={targetEntityId}
                                    name={targetResolved.name}
                                    size={14}
                                    showTooltip={false}
                                  />
                                  <span className="break-words max-w-[125px]">
                                    {targetResolved.name}
                                  </span>
                                </span>
                              </EntityTrigger>
                            </div>
                          );
                        })()
                      ) : allCoreBisCraftable ? (
                        <span
                          className="font-semibold"
                          style={{ color: 'var(--delta-good)' }}
                        >
                          {isEn ? 'Core BiS ready' : 'Đủ đồ chuẩn'}
                        </span>
                      ) : (
                        <span className="text-[var(--text-muted)] italic">
                          {isEn
                            ? 'Pick carry BiS piece'
                            : 'Ưu tiên mảnh đồ chủ lực'}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Row 4: Additional Craftable Flex/BiS Options (when >3 slam options match) */}
                  {extraSlams.length > 0 && (
                    <div className="flex items-center gap-1.5 pt-0.5 text-caption flex-wrap">
                      <span className="text-[var(--text-muted)] flex items-center gap-1 tabular-nums">
                        <CheckCircle2
                          size={10}
                          style={{ color: 'var(--delta-good)' }}
                        />
                        {isEn
                          ? `More craftable (${extraSlams.length}):`
                          : `Ghép thêm (${extraSlams.length}):`}
                      </span>
                      <div className="flex items-center gap-1 flex-wrap">
                        {extraSlams.map((extra, i) => {
                          const resolved = resolveItem(extra.id);
                          const entityId =
                            resolved.id !== 'unknown' ? resolved.id : extra.id;
                          const label = extra.name || resolved.name;
                          const tel =
                            lookupItemTelemetry(itemTelemetryMap, entityId) ??
                            lookupItemTelemetry(itemTelemetryMap, label);
                          return (
                            <EntityTrigger
                              key={`${entityId}-extra-${i}`}
                              type="item"
                              id={entityId}
                              ariaLabel={label}
                            >
                              <div className="inline-flex items-center gap-1 bg-[var(--bg-slot)] px-1.5 py-0.5 rounded-sm">
                                <ItemIcon
                                  item={entityId}
                                  name={label}
                                  size={14}
                                  showTooltip={false}
                                />
                                <span className="text-[var(--text-secondary)] text-caption font-medium">
                                  {label}
                                </span>
                                {tel && tel.isLive && tel.delta !== null && (
                                  <span
                                    className="text-caption tabular-nums"
                                    style={getDeltaTextStyle(tel.delta)}
                                  >
                                    {formatSignedDelta(tel.delta)}
                                  </span>
                                )}
                              </div>
                            </EntityTrigger>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Row 5: Ghim, Chép mã & mở Xếp đội */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleTogglePin(comp)}
                        aria-pressed={pinned}
                        className="station-button station-secondary px-2.5 rounded-md text-caption font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                        style={
                          isLimitToast
                            ? getTierBadgeStyle('S')
                            : pinned
                            ? {
                                color: 'var(--text-primary)',
                                backgroundColor: 'var(--bg-elevated)',
                                borderColor: 'var(--text-muted)',
                              }
                            : {
                                color: 'var(--text-secondary)',
                                backgroundColor: 'var(--bg-slot)',
                                borderColor: 'var(--border-subtle)',
                              }
                        }
                      >
                        <Pin size={11} />
                        <span>
                          {isLimitToast
                            ? isEn
                              ? 'Max 3'
                              : 'Tối đa 3'
                            : pinned
                            ? isEn
                              ? 'Pinned'
                              : 'Đã ghim'
                            : isEn
                            ? 'Pin'
                            : 'Ghim'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleCopyPlannerCode(comp.comp_signature, teamPlannerCode)}
                        disabled={!teamPlannerCode}
                        title={t(teamPlannerCode ? 'copy_team_planner' : 'team_planner_code_unavailable')}
                        className="station-button station-secondary px-2.5 rounded-md text-caption font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed"
                        style={
                          isCopied
                            ? {
                                color: 'var(--text-primary)',
                                backgroundColor: 'var(--bg-elevated)',
                                borderColor: 'var(--text-muted)',
                              }
                            : {
                                color: 'var(--text-secondary)',
                                backgroundColor: 'var(--bg-slot)',
                                borderColor: 'var(--border-subtle)',
                              }
                        }
                      >
                        {isCopied ? <Check size={11} /> : <Copy size={11} />}
                        <span>
                          {isCopied
                            ? isEn
                              ? 'Copied'
                              : 'Đã chép'
                            : isEn
                            ? 'Copy Code'
                            : 'Chép mã'}
                        </span>
                      </button>
                    </div>

                    <Link
                      href={`/builder?comp=${encodeURIComponent(
                        comp.comp_signature
                      )}`}
                      className="station-button station-secondary px-2.5 rounded-md border-[var(--border-subtle)] bg-[var(--bg-slot)] hover:border-[var(--text-muted)] hover:text-[var(--text-primary)] text-caption font-semibold text-[var(--text-secondary)] inline-flex items-center gap-1 transition-colors shrink-0"
                    >
                      <span>{isEn ? 'Open Builder' : 'Mở Builder'}</span>
                      <ExternalLink size={11} />
                    </Link>
                  </div>
                </div>
              );
            }
          )}
        </div>
      )}
    </section>
  );
}
