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
import { usePreferences } from '@/context/PreferencesContext';
import { usePinnedComps } from '@/contexts/PinnedCompsContext';
import { resolveUnit } from '@/lib/adapters/entity-resolver';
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
          color: 'var(--accent-primary)',
          backgroundColor: 'var(--accent-subtle)',
          borderColor: 'color-mix(in srgb, var(--accent-primary) 35%, transparent)',
        }
      : score >= 40
      ? getTierBadgeStyle('A')
      : {
          color: 'var(--text-secondary)',
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
        };

  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-bold font-mono tabular-nums shrink-0"
      style={style}
    >
      {score}% {isEn ? 'Match' : 'Khớp Đồ'}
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
        className="text-[8px] font-black uppercase px-1 py-px rounded border leading-none shrink-0"
        style={{
          color: 'var(--accent-primary)',
          backgroundColor: 'var(--accent-subtle)',
          borderColor: 'color-mix(in srgb, var(--accent-primary) 35%, transparent)',
        }}
      >
        BiS
      </span>
    );
  }
  if (kind === 'emblem') {
    return (
      <span
        className="text-[8px] font-black uppercase px-1 py-px rounded border leading-none shrink-0"
        style={getTierBadgeStyle('A')}
      >
        {isEn ? 'Emb' : 'Ấn'}
      </span>
    );
  }
  return (
    <span
      className="text-[8px] font-bold uppercase px-1 py-px rounded border leading-none shrink-0"
      style={getTierBadgeStyle('C')}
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
  if (comp.tier_override === 'Spicy') {
    return { label: 'Spicy', isSpicy: true, rank: 'S' };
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
  const { language } = usePreferences();
  const isEn = language === 'en';
  const { isPinned, togglePinComp } = usePinnedComps();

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

  const handleCopyPlannerCode = async (comp: MetaComp) => {
    const code = encodeTeamPlannerCode(comp.core_units || [], activeSetId);
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedSig(comp.comp_signature);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedSig(null), 1600);
    } catch {
      // Clipboard API unavailable or blocked
    }
  };

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-4 space-y-3 flex flex-col">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Crosshair size={14} style={{ color: 'var(--tier-a)' }} />
          <span className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-widest tabular-nums">
            {isEn
              ? `Top Matched Comps (${topComps.length})`
              : `Đội Hình Phù Hợp (${topComps.length})`}
          </span>
        </div>
        {topComps.length > 0 && (
          <span className="text-[10px] text-[var(--text-muted)] font-medium">
            {isEn
              ? 'Ranked by BiS/Flex slam, item tier & avg placement'
              : 'Xếp hạng theo khớp BiS/Flex, hạng trang bị & hạng TB'}
          </span>
        )}
      </div>

      {/* Content */}
      {benchLength === 0 ? (
        <div className="flex flex-col items-center justify-center h-32 text-center">
          <Crosshair size={22} className="text-[var(--text-muted)] opacity-50 mb-2" />
          <p className="text-[11px] text-[var(--text-muted)]">
            {isEn
              ? 'Select components on the bench to match Set 19 meta comps'
              : 'Chọn các mảnh đồ trên băng ghế để hệ thống đề xuất đội hình tối ưu'}
          </p>
        </div>
      ) : topComps.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-32 text-center">
          <p className="text-[11px] text-[var(--text-secondary)] font-medium">
            {isEn
              ? 'No matching comps found for current bench'
              : 'Chưa tìm thấy đội hình khớp với mảnh đồ hiện tại'}
          </p>
          <p className="text-[10px] text-[var(--text-muted)] mt-1">
            {isEn
              ? 'Add or swap components on your bench'
              : 'Thêm hoặc thay đổi các mảnh đồ trên băng ghế'}
          </p>
        </div>
      ) : (
        <div className="space-y-3 max-h-[580px] overflow-y-auto pr-0.5">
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
              const compName =
                (isEn ? comp.guide_notes?.custom_name_en : undefined) ||
                comp.custom_name ||
                (() => {
                  const topTrait = comp.core_traits?.[0]?.name ?? '';
                  const carry = comp.core_units?.find((u) => u.is_carry)?.name ?? '';
                  return `${topTrait} ${carry}`.trim() || comp.comp_signature;
                })();

              const tierInfo = resolveCompTierLabel(comp);
              const pinned = isPinned(comp.comp_signature);
              const isCopied = copiedSig === comp.comp_signature;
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
                  className="border border-[var(--border-subtle)] bg-[var(--bg-slot)] rounded-md p-3 hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] transition-colors duration-150 space-y-2.5"
                >
                  {/* Row 1: Rank + Name + Tier + Telemetry + Score */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] font-black text-[var(--text-muted)] tabular-nums shrink-0">
                          #{rank + 1}
                        </span>
                        <span className="text-[13px] font-bold text-[var(--text-primary)] truncate">
                          {compName}
                        </span>
                        <span
                          className="text-[9px] font-black px-1.5 py-0.5 rounded border shrink-0 leading-none"
                          style={
                            tierInfo.isSpicy
                              ? {
                                  color: 'var(--accent-primary)',
                                  backgroundColor: 'var(--accent-subtle)',
                                  borderColor:
                                    'color-mix(in srgb, var(--accent-primary) 35%, transparent)',
                                }
                              : getTierBadgeStyle(tierInfo.rank)
                          }
                        >
                          {tierInfo.isSpicy
                            ? isEn
                              ? 'Spicy'
                              : 'Bài Dị'
                            : tierInfo.label}
                        </span>
                        {comp.guide_notes?.playstyle && (
                          <span className="hidden sm:inline-block text-[9px] font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)] leading-none">
                            {comp.guide_notes.playstyle}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 text-[10px] text-[var(--text-muted)] tabular-nums">
                        <span>
                          {isEn ? 'Avg' : 'Hạng TB'}:{' '}
                          <strong className="text-[var(--text-primary)] font-mono">
                            #{comp.avg_placement.toFixed(2)}
                          </strong>
                        </span>
                        <span>
                          Top 4:{' '}
                          <strong className="text-[var(--text-secondary)] font-mono">
                            {comp.top4_rate.toFixed(1)}%
                          </strong>
                        </span>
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

                  {/* Row 3: Actionable Insights (Slam Ngay & Ưu Tiên Đi Chợ) */}
                  <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)] text-[11px]">
                    {/* Slam Ngay (displays ALL matched craftable BiS / Emblem / Flex items) */}
                    <div className="flex items-start gap-1.5 min-w-0 flex-wrap">
                      <span className="inline-flex items-center gap-1 pt-0.5 shrink-0">
                        <Zap
                          size={12}
                          style={{ color: 'var(--tier-a)' }}
                          className="shrink-0"
                        />
                        <span
                          className="font-semibold"
                          style={{ color: 'var(--tier-a)' }}
                        >
                          {isEn ? 'Slam now:' : 'Slam ngay:'}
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
                                <div className="inline-flex items-center gap-1 min-w-0 px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)]/50 transition-colors">
                                  <ItemIcon
                                    item={entityId}
                                    name={slamName}
                                    size={16}
                                    showTooltip={false}
                                  />
                                  <span className="text-[var(--text-primary)] font-semibold truncate max-w-[115px]">
                                    {slamName}
                                  </span>
                                  <MatchKindTag kind={slam.matchKind} isEn={isEn} />
                                  {slamTel && (
                                    <span
                                      className="text-[9px] font-black px-1 rounded border leading-tight tabular-nums"
                                      style={getTierBadgeStyle(slamTel.tier)}
                                    >
                                      {slamTel.tier}
                                    </span>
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
                    <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                      <Compass
                        size={12}
                        className="text-[var(--accent-primary)] shrink-0"
                      />
                      <span className="text-[var(--accent-primary)] font-semibold shrink-0">
                        {isEn ? 'Carousel:' : 'Ưu tiên Đi Chợ:'}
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
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--accent-primary)]/35">
                                  <ItemIcon
                                    item={compEntityId}
                                    name={carouselPriority.componentName}
                                    size={15}
                                    showTooltip={false}
                                  />
                                  <span className="text-[var(--text-primary)] font-bold truncate max-w-[115px]">
                                    {carouselPriority.componentName}
                                  </span>
                                </span>
                              </EntityTrigger>
                              <span className="text-[var(--text-muted)] text-[10px]">
                                →
                              </span>
                              <EntityTrigger
                                type="item"
                                id={targetEntityId}
                                ariaLabel={targetResolved.name}
                              >
                                <span className="inline-flex items-center gap-1 text-[10px] text-[var(--text-secondary)]">
                                  <ItemIcon
                                    item={targetEntityId}
                                    name={targetResolved.name}
                                    size={14}
                                    showTooltip={false}
                                  />
                                  <span className="truncate max-w-[125px]">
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
                          style={{ color: 'var(--tier-c)' }}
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
                    <div className="flex items-center gap-1.5 pt-0.5 text-[10px] flex-wrap">
                      <span className="text-[var(--text-muted)] flex items-center gap-1 tabular-nums">
                        <CheckCircle2
                          size={10}
                          style={{ color: 'var(--tier-c)' }}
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
                              <div className="inline-flex items-center gap-1 bg-[var(--bg-surface)] px-1.5 py-0.5 rounded border border-[var(--border-subtle)]">
                                <ItemIcon
                                  item={entityId}
                                  name={label}
                                  size={14}
                                  showTooltip={false}
                                />
                                <span className="text-[var(--text-secondary)] text-[9px] font-medium">
                                  {label}
                                </span>
                                {tel && (
                                  <span
                                    className="text-[9px] font-mono tabular-nums"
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

                  {/* Row 5: Ghim, Copy Mã & Mở Builder */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleTogglePin(comp)}
                        aria-pressed={pinned}
                        className="h-7 px-2 rounded border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                        style={
                          isLimitToast
                            ? getTierBadgeStyle('S')
                            : pinned
                            ? {
                                color: 'var(--accent-primary)',
                                backgroundColor: 'var(--accent-subtle)',
                                borderColor:
                                  'color-mix(in srgb, var(--accent-primary) 40%, transparent)',
                              }
                            : {
                                color: 'var(--text-secondary)',
                                backgroundColor: 'var(--bg-surface)',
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
                        onClick={() => void handleCopyPlannerCode(comp)}
                        className="h-7 px-2 rounded border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                        style={
                          isCopied
                            ? {
                                color: 'var(--accent-primary)',
                                backgroundColor: 'var(--accent-subtle)',
                                borderColor:
                                  'color-mix(in srgb, var(--accent-primary) 40%, transparent)',
                              }
                            : {
                                color: 'var(--text-secondary)',
                                backgroundColor: 'var(--bg-surface)',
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
                            : 'Copy Mã'}
                        </span>
                      </button>
                    </div>

                    <Link
                      href={`/builder?comp=${encodeURIComponent(
                        comp.comp_signature
                      )}`}
                      className="h-7 px-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] text-[11px] font-semibold text-[var(--text-secondary)] inline-flex items-center gap-1 transition-colors shrink-0"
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
    </div>
  );
}
