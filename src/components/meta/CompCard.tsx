'use client';

import React, { useState, useMemo } from 'react';
import Image from 'next/image';
import { MetaComp, TierRating, RegionCode, CompTraitInfo } from '@/types/tft';
import { ChampionIcon } from '../ui/ChampionIcon';
import { HexBoard } from '../ui/HexBoard';
import { ItemIcon } from '../ui/ItemIcon';
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  Terminal,
  Pin,
} from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';
import { usePinnedComps } from '@/contexts/PinnedCompsContext';
import { encodeTeamPlannerCode } from '@/lib/adapters/team-planner-code';
import { enrichCoreTraits } from '@/lib/adapters/trait-resolver';

interface CompCardProps {
  comp: MetaComp;
  defaultExpanded?: boolean;
  isSpicy?: boolean;
}

// ─── Region Badges (Text only, zero emoji) ───────────────────────────────────

const REGION_STYLES: Record<RegionCode, string> = {
  vn2: 'text-rose-700 dark:text-rose-300 bg-rose-500/10 border-rose-500/25',
  kr: 'text-sky-700 dark:text-sky-300 bg-sky-500/10 border-sky-500/25',
  na1: 'text-violet-700 dark:text-violet-300 bg-violet-500/10 border-violet-500/25',
  euw1: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/25',
};

function RegionBadge({ region }: { region: RegionCode }) {
  return (
    <span
      className={`text-[9px] font-bold px-1.5 py-0.5 rounded border uppercase tracking-wider select-none ${
        REGION_STYLES[region] || 'text-[var(--text-muted)] bg-[var(--bg-slot)] border-[var(--border-subtle)]'
      }`}
    >
      {region.toUpperCase()}
    </span>
  );
}

// ─── Trait Style Dot & Crisp Trait Icon ─────────────────────────────────────

function traitStyleDot(style: 'bronze' | 'silver' | 'gold' | 'prismatic'): string {
  switch (style) {
    case 'prismatic':
      return 'bg-sky-400';
    case 'gold':
      return 'bg-amber-400';
    case 'silver':
      return 'bg-zinc-400';
    case 'bronze':
    default:
      return 'bg-amber-700';
  }
}

function traitIconChipBg(style: CompTraitInfo['style']): string {
  switch (style) {
    case 'prismatic':
      return 'bg-sky-500/15 border-sky-500/40';
    case 'gold':
      return 'bg-amber-500/15 border-amber-500/40';
    case 'silver':
      return 'bg-[var(--bg-slot)] border-[var(--border-strong)]';
    case 'bronze':
    default:
      return 'bg-orange-500/15 border-amber-700/40';
  }
}

function TraitPillIcon({
  iconUrl,
  name,
  style,
  size = 12,
}: {
  iconUrl?: string;
  name: string;
  style: CompTraitInfo['style'];
  size?: number;
}) {
  const [imgErr, setImgErr] = useState(false);

  if (!iconUrl || imgErr) {
    return <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${traitStyleDot(style)}`} />;
  }

  return (
    <span
      className={`inline-flex items-center justify-center rounded-[3px] border p-[1.5px] shrink-0 ${traitIconChipBg(
        style
      )}`}
    >
      <Image
        src={iconUrl}
        alt={name}
        width={size}
        height={size}
        className="object-contain invert dark:invert-0"
        unoptimized
        onError={() => setImgErr(true)}
      />
    </span>
  );
}

// ─── Crisp Desaturated Pastel Tier Square (S–D + Spicy) ─────────────────────

function TierSquare({ tier }: { tier: TierRating }) {
  switch (tier) {
    case 'S':
      return (
        <div
          className="w-8 h-8 rounded-md font-black text-sm flex items-center justify-center shrink-0 tracking-tight border"
          style={{
            color: 'var(--tier-s)',
            backgroundColor: 'var(--tier-s-bg)',
            borderColor: 'color-mix(in srgb, var(--tier-s) 32%, transparent)',
          }}
        >
          S
        </div>
      );
    case 'Spicy':
      return (
        <div
          className="w-8 h-8 rounded-md font-black text-xs flex items-center justify-center shrink-0 tracking-tight uppercase border"
          style={{
            color: 'var(--accent-primary)',
            backgroundColor: 'var(--accent-subtle)',
            borderColor: 'color-mix(in srgb, var(--accent-primary) 32%, transparent)',
          }}
        >
          DỊ
        </div>
      );
    case 'A':
      return (
        <div
          className="w-8 h-8 rounded-md font-black text-sm flex items-center justify-center shrink-0 tracking-tight border"
          style={{
            color: 'var(--tier-a)',
            backgroundColor: 'var(--tier-a-bg)',
            borderColor: 'color-mix(in srgb, var(--tier-a) 32%, transparent)',
          }}
        >
          A
        </div>
      );
    case 'C':
      return (
        <div
          className="w-8 h-8 rounded-md font-black text-sm flex items-center justify-center shrink-0 tracking-tight border"
          style={{
            color: 'var(--tier-c)',
            backgroundColor: 'var(--tier-c-bg)',
            borderColor: 'color-mix(in srgb, var(--tier-c) 32%, transparent)',
          }}
        >
          C
        </div>
      );
    case 'D':
      return (
        <div
          className="w-8 h-8 rounded-md font-black text-sm flex items-center justify-center shrink-0 tracking-tight border"
          style={{
            color: 'var(--tier-d)',
            backgroundColor: 'var(--tier-d-bg)',
            borderColor: 'color-mix(in srgb, var(--tier-d) 32%, transparent)',
          }}
        >
          D
        </div>
      );
    case 'B':
    default:
      return (
        <div
          className="w-8 h-8 rounded-md font-black text-sm flex items-center justify-center shrink-0 tracking-tight border"
          style={{
            color: 'var(--tier-b)',
            backgroundColor: 'var(--tier-b-bg)',
            borderColor: 'color-mix(in srgb, var(--tier-b) 32%, transparent)',
          }}
        >
          B
        </div>
      );
  }
}

export const CompCard: React.FC<CompCardProps> = ({
  comp,
  defaultExpanded = false,
  isSpicy = false,
}) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [copiedCodeToast, setCopiedCodeToast] = useState(false);
  const [pinLimitToast, setPinLimitToast] = useState(false);
  const { t, language } = usePreferences();
  const { isPinned, togglePinComp, maxPinnedComps } = usePinnedComps();

  const pinned = isPinned(comp.comp_signature);

  // Compute tier
  const tier: TierRating =
    isSpicy && !comp.tier_override
      ? 'Spicy'
      : (comp.tier_override ?? 'B');

  // Localized & filtered active traits (defense-in-depth over server enrichment)
  const visibleTraits = useMemo(
    () => enrichCoreTraits(comp.core_traits || []),
    [comp.core_traits]
  );

  // Auto fallback name
  const autoName = (() => {
    const traitPart = visibleTraits
      .slice(0, 2)
      .map((tr) => tr.name)
      .join(' + ');
    const carryName = comp.core_units?.find((u) => u.is_carry)?.name;
    return [traitPart, carryName].filter(Boolean).join(' • ') || comp.comp_signature;
  })();

  const displayName = comp.custom_name || autoName;
  const regions = (comp.regions_seen ?? []) as RegionCode[];

  // In-Game Team Planner Code
  const teamPlannerCode = encodeTeamPlannerCode(
    comp.core_units || [],
    comp.set_id || 'TFTSet18'
  );

  const handleCopyTeamPlanner = (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      navigator.clipboard.writeText(teamPlannerCode);
      setCopiedCodeToast(true);
      setTimeout(() => setCopiedCodeToast(false), 2600);
    } catch {
      // ignore clipboard error
    }
  };

  const handleTogglePin = (e: React.MouseEvent) => {
    e.stopPropagation();
    const res = togglePinComp(comp);
    if (res.limitReached) {
      setPinLimitToast(true);
      setTimeout(() => setPinLimitToast(false), 2600);
    }
  };

  // Top active traits for compact center strip
  const topTraits = visibleTraits.slice(0, 4);

  return (
    <div className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg overflow-hidden transition-colors hover:border-[var(--border-strong)] shadow-sm">
      {/* Toast Notification when Team Planner code is copied */}
      {copiedCodeToast && (
        <div className="bg-[var(--accent-subtle)] border-b border-[var(--border-strong)] px-4 py-2 flex items-center justify-between text-xs text-[var(--accent-primary)] animate-in fade-in duration-150">
          <div className="flex items-center gap-2 font-medium">
            <Check className="w-4 h-4 shrink-0" />
            <span>{t('copied_team_planner')}</span>
          </div>
          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] tabular-nums">
            {teamPlannerCode}
          </span>
        </div>
      )}

      {/* Inline Feedback when Pinned Comps limit (3) is reached */}
      {pinLimitToast && (
        <div className="bg-[var(--tier-a-bg)] border-b border-[var(--border-subtle)] px-4 py-2 flex items-center justify-between text-xs animate-in fade-in duration-150" style={{ color: 'var(--tier-a)' }}>
          <div className="flex items-center gap-2 font-medium">
            <Pin className="w-3.5 h-3.5 shrink-0" />
            <span>
              {language === 'vi'
                ? `Chỉ ghim tối đa ${maxPinnedComps} đội hình. Hãy bỏ ghim 1 bài ở cánh trái trước.`
                : `Maximum ${maxPinnedComps} pinned comps reached. Unpin one in the left wing first.`}
            </span>
          </div>
          <span className="font-mono text-[10px] font-bold tabular-nums">
            {t('wing_pinned_count', { count: maxPinnedComps, max: maxPinnedComps })}
          </span>
        </div>
      )}

      {/* ================================================================ */}
      {/* ── HIGH-DENSITY COLLAPSED ROW (MetaTFT-Inspired 3-Zone Layout) ─ */}
      {/* ================================================================ */}
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        className="px-3.5 py-3 cursor-pointer flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 select-none hover:bg-[var(--bg-elevated)] transition-colors"
      >
        {/* ── LEFT ZONE: Tier Square + Comp Name + Tags ────────────────── */}
        <div className="flex items-center gap-3 min-w-[230px] max-w-sm">
          <TierSquare tier={tier} />

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-black text-[var(--text-primary)] truncate">
                {displayName}
              </h3>

              {/* HOT META Tag */}
              {comp.is_pinned && (
                <span
                  className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded border shrink-0"
                  style={{
                    color: 'var(--tier-a)',
                    backgroundColor: 'var(--tier-a-bg)',
                    borderColor: 'color-mix(in srgb, var(--tier-a) 30%, transparent)',
                  }}
                >
                  {t('hot_meta')}
                </span>
              )}

              {/* Bài Dị Tag */}
              {isSpicy && !comp.is_pinned && (
                <span
                  className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded border shrink-0"
                  style={{
                    color: 'var(--accent-primary)',
                    backgroundColor: 'var(--accent-subtle)',
                    borderColor: 'color-mix(in srgb, var(--accent-primary) 30%, transparent)',
                  }}
                >
                  {t('spicy_badge')}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <span className="text-[10px] font-medium text-[var(--text-muted)] bg-[var(--bg-slot)] px-1.5 py-0.5 rounded border border-[var(--border-subtle)]">
                {comp.guide_notes?.playstyle || 'Standard'}
              </span>
              <span className="text-[10px] text-[var(--text-muted)] font-medium tabular-nums">
                {comp.games_count.toLocaleString()} {t('matches')}
              </span>
              <div className="flex items-center gap-1 ml-0.5">
                {regions.map((r) => (
                  <RegionBadge key={r} region={r} />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── CENTER ZONE: Trait Strip + 48px Champions with BiS Items ── */}
        <div className="flex flex-col gap-1.5 flex-1 items-start lg:items-center min-w-0">
          {/* Active Trait Strip Directly Above Lineup */}
          {topTraits.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {topTraits.map((tr) => (
                <span
                  key={tr.trait_id || tr.name}
                  className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[10px] font-semibold text-[var(--text-secondary)]"
                >
                  <TraitPillIcon
                    iconUrl={tr.icon_url}
                    name={tr.name}
                    style={tr.style}
                    size={11}
                  />
                  <span className="tabular-nums font-bold text-[var(--text-primary)]">
                    {tr.count}
                  </span>
                  <span>{tr.name}</span>
                </span>
              ))}
            </div>
          )}

          {/* Horizontal Row of 48px Core Champions */}
          <div className="flex items-center overflow-x-auto pb-0.5 lg:pb-0 scrollbar-none w-full justify-start">
            <div className="flex items-center gap-1.5 lg:mx-auto w-fit shrink-0">
              {comp.core_units?.map((unit, idx) => (
                <ChampionIcon
                  key={`${unit.champion_id}-${idx}`}
                  name={unit.name}
                  cost={unit.cost}
                  iconUrl={unit.icon_url}
                  starLevel={unit.star_level}
                  isCarry={unit.is_carry}
                  isMainTank={unit.is_main_tank}
                  bisItems={unit.bis_items}
                  mechanicBadge={unit.mechanic_badge}
                  size="md"
                />
              ))}
            </div>
          </div>
        </div>

        {/* ── RIGHT ZONE: Telemetry Columns + Pin + Copy Code + Chevron ── */}
        <div className="flex items-center justify-between lg:justify-end gap-2.5 pt-2 lg:pt-0 border-t lg:border-t-0 border-[var(--border-subtle)] shrink-0">
          {/* Aligned Telemetry Columns */}
          <div className="grid grid-cols-4 gap-2.5 text-center sm:gap-3">
            {/* Avg Placement */}
            <div className="min-w-[48px]">
              <div className="text-[9px] uppercase font-bold text-[var(--text-muted)] tracking-wider truncate">
                {t('avg_place')}
              </div>
              <div className="text-xs sm:text-sm font-black tabular-nums" style={{ color: 'var(--tier-c)' }}>
                #{Number(comp.avg_placement).toFixed(2)}
              </div>
            </div>

            {/* Top 4 Rate */}
            <div className="min-w-[48px]">
              <div className="text-[9px] uppercase font-bold text-[var(--text-muted)] tracking-wider truncate">
                {t('top4_rate')}
              </div>
              <div className="text-xs sm:text-sm font-black text-[var(--accent-primary)] tabular-nums">
                {Number(comp.top4_rate).toFixed(1)}%
              </div>
            </div>

            {/* Win Rate */}
            <div className="min-w-[44px]">
              <div className="text-[9px] uppercase font-bold text-[var(--text-muted)] tracking-wider truncate">
                {t('win_rate')}
              </div>
              <div className="text-xs sm:text-sm font-black tabular-nums" style={{ color: 'var(--tier-b)' }}>
                {Number(comp.win_rate).toFixed(1)}%
              </div>
            </div>

            {/* Sample Size */}
            <div className="min-w-[44px]">
              <div className="text-[9px] uppercase font-bold text-[var(--text-muted)] tracking-wider truncate">
                {t('games_count')}
              </div>
              <div className="text-xs sm:text-sm font-bold text-[var(--text-secondary)] tabular-nums">
                {comp.games_count > 999
                  ? `${(comp.games_count / 1000).toFixed(1)}k`
                  : comp.games_count}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Pin / Unpin for Mid-Game Pivot Wing */}
            <button
              type="button"
              onClick={handleTogglePin}
              className={`p-1.5 rounded-md border transition-colors ${
                pinned
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]'
                  : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:border-[var(--border-strong)]'
              }`}
              title={pinned ? t('wing_pinned_unpin') : t('wing_pinned_title')}
              aria-label={pinned ? t('wing_pinned_unpin') : t('wing_pinned_title')}
              aria-pressed={pinned}
            >
              <Pin className="w-4 h-4" strokeWidth={pinned ? 2.25 : 1.75} />
            </button>

            {/* Quick Copy Team Planner Code Button */}
            <button
              type="button"
              onClick={handleCopyTeamPlanner}
              className={`p-1.5 rounded-md border transition-colors ${
                copiedCodeToast
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]'
                  : 'bg-[var(--bg-slot)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:border-[var(--border-strong)]'
              }`}
              title={t('copy_team_planner')}
              aria-label="Copy In-Game Team Planner Code"
            >
              {copiedCodeToast ? (
                <Check className="w-4 h-4" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>

            {/* Toggle Chevron */}
            <div className="p-1 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
              {isExpanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ================================================================ */}
      {/* ── EXPANDED TACTICAL VIEW (Tactical Board & Strategy Guide) ──── */}
      {/* ================================================================ */}
      {isExpanded && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-4 sm:p-5 space-y-4 animate-in fade-in duration-150">
          {/* Action Bar inside Expanded View with Copy Team Planner Button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-[var(--border-subtle)]">
            {/* Active Traits Bar */}
            {visibleTraits.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mr-1">
                  {language === 'vi' ? 'Mốc Kích Hoạt:' : 'Active Traits:'}
                </span>
                {visibleTraits.map((trait) => (
                  <div
                    key={trait.trait_id || trait.name}
                    className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)]"
                  >
                    <TraitPillIcon
                      iconUrl={trait.icon_url}
                      name={trait.name}
                      style={trait.style}
                      size={12}
                    />
                    <span>{trait.name}</span>
                    <span className="text-[var(--text-muted)] font-bold tabular-nums">({trait.count})</span>
                  </div>
                ))}
              </div>
            ) : (
              <div />
            )}

            {/* In-Game Team Planner Copy Button */}
            <button
              type="button"
              onClick={handleCopyTeamPlanner}
              className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-[var(--accent-subtle)] hover:bg-[var(--bg-slot)] border border-[var(--border-strong)] text-xs font-bold text-[var(--accent-primary)] transition-colors shrink-0 self-start sm:self-auto"
            >
              {copiedCodeToast ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>
                    {language === 'vi' ? 'Đã Chép Mã!' : 'Copied Code!'}
                  </span>
                </>
              ) : (
                <>
                  <Terminal className="w-3.5 h-3.5" />
                  <span>{t('copy_team_planner')}</span>
                </>
              )}
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-slot)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                {comp.set_id || 'TFTSet18'}
              </span>
            </button>
          </div>

          {/* Two-Column Tactical Layout: 28-Hex Board + Strategy Notes */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left: 28-Hex Positioning Board (True Hexagonal CSS) */}
            <div className="lg:col-span-7 bg-[var(--bg-surface)] p-3 sm:p-4 rounded-lg border border-[var(--border-subtle)]">
              <div className="flex items-center justify-between mb-2 px-1">
                <span className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">
                  {language === 'vi'
                    ? 'Trận Địa 28 Ô (Giai Đoạn Cuối Trận)'
                    : '28-Hex Board (Late Game Positioning)'}
                </span>
                <span className="text-[10px] text-[var(--text-muted)]">
                  {language === 'vi' ? 'Mẫu chuẩn Thách Đấu' : 'Challenger Template'}
                </span>
              </div>
              <HexBoard positions={comp.board_positioning} />
            </div>

            {/* Right: Tactical Notes & Item Priorities */}
            <div className="lg:col-span-5 flex flex-col gap-3">
              {/* Tactical Notes */}
              <div className="bg-[var(--bg-surface)] p-3 sm:p-4 rounded-lg border border-[var(--border-subtle)] space-y-3 flex-1">
                <span className="text-xs font-bold uppercase tracking-wider block" style={{ color: 'var(--tier-a)' }}>
                  {t('pro_tips')}
                </span>

                {/* Early game note */}
                {comp.guide_notes?.early_game && (
                  <div className="bg-[var(--bg-slot)] p-2.5 rounded border border-[var(--border-subtle)] text-xs">
                    <span className="text-[10px] font-bold uppercase tracking-wide block mb-0.5" style={{ color: 'var(--tier-c)' }}>
                      {t('early_game')}:
                    </span>
                    <p className="text-[var(--text-secondary)] leading-relaxed text-[11px]">
                      {comp.guide_notes.early_game}
                    </p>
                  </div>
                )}

                {/* Roll timing note */}
                {comp.guide_notes?.roll_timing && (
                  <div className="bg-[var(--bg-slot)] p-2.5 rounded border border-[var(--border-subtle)] text-xs">
                    <span className="text-[10px] font-bold text-[var(--accent-primary)] uppercase tracking-wide block mb-0.5">
                      {t('roll_timing')}:
                    </span>
                    <p className="text-[var(--text-secondary)] leading-relaxed text-[11px]">
                      {comp.guide_notes.roll_timing}
                    </p>
                  </div>
                )}

                {/* Bullet Tips */}
                {comp.guide_notes?.vietnamese_tips && comp.guide_notes.vietnamese_tips.length > 0 && (
                  <ul className="space-y-1.5 text-[11px] text-[var(--text-secondary)]">
                    {comp.guide_notes.vietnamese_tips.map((tip, tipIdx) => (
                      <li key={tipIdx} className="flex items-start gap-2 leading-relaxed">
                        <span className="text-[var(--accent-primary)] font-bold shrink-0">•</span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Carousel Item Priority with Real Item Icons */}
              {comp.guide_notes?.item_priority && comp.guide_notes.item_priority.length > 0 && (
                <div className="bg-[var(--bg-surface)] p-3 rounded-lg border border-[var(--border-subtle)]">
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block mb-2">
                    {language === 'vi' ? 'Ưu Tiên Đồ Vòng Đi Chợ:' : 'Carousel Item Priority:'}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {comp.guide_notes.item_priority.map((it, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-1.5 px-2 py-1 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)]"
                      >
                        <ItemIcon item={it} size={16} />
                        <span className="text-[11px] text-[var(--text-secondary)] font-medium">{it}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recommended Augments */}
              {comp.guide_notes?.recommended_augments && comp.guide_notes.recommended_augments.length > 0 && (
                <div className="bg-[var(--bg-surface)] p-3 rounded-lg border border-[var(--border-subtle)]">
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block mb-1.5">
                    {t('recommended_augments')}:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {comp.guide_notes.recommended_augments.map((aug, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] font-semibold text-[var(--text-secondary)] bg-[var(--bg-slot)] border border-[var(--border-subtle)] px-2 py-0.5 rounded"
                      >
                        {aug}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
