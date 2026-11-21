'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { LayoutGrid } from 'lucide-react';
import {
  PlayerMatchDetail,
  PlayerTraitMatch,
  PlayerUnitMatch,
} from '@/lib/riot/types';
import { ChampionCost, SupportedLanguage } from '@/types/tft';
import { cn, getCostBorderColor } from '@/lib/utils';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { usePreferences } from '@/context/PreferencesContext';
import { resolveItem } from '@/lib/adapters/entity-resolver';
import {
  formatMatchSetBadge,
  formatTimeAgoLocalized,
  getLocalizedQueueName,
  getLocalizedTraitName,
  getLocalizedUnitName,
  getPlayerText,
} from './player-i18n';
import {
  encodeSet19BoardState,
  ExtendedBuilderUnit,
} from '@/components/builder/builder-utils';

export interface MatchDetailCardProps {
  match: PlayerMatchDetail;
}

const FRONTLINE_HEX_SLOTS: Array<{ row: number; col: number }> = [
  { row: 0, col: 3 },
  { row: 0, col: 2 },
  { row: 0, col: 4 },
  { row: 0, col: 1 },
  { row: 0, col: 5 },
  { row: 0, col: 0 },
  { row: 0, col: 6 },
  { row: 1, col: 3 },
  { row: 1, col: 2 },
  { row: 1, col: 4 },
  { row: 1, col: 1 },
  { row: 1, col: 5 },
  { row: 1, col: 0 },
  { row: 1, col: 6 },
];

const BACKLINE_HEX_SLOTS: Array<{ row: number; col: number }> = [
  { row: 3, col: 3 },
  { row: 3, col: 0 },
  { row: 3, col: 6 },
  { row: 3, col: 1 },
  { row: 3, col: 5 },
  { row: 3, col: 2 },
  { row: 3, col: 4 },
  { row: 2, col: 3 },
  { row: 2, col: 0 },
  { row: 2, col: 6 },
  { row: 2, col: 1 },
  { row: 2, col: 5 },
  { row: 2, col: 2 },
  { row: 2, col: 4 },
];

function buildMatchBuilderHref(
  match: PlayerMatchDetail,
  language: SupportedLanguage
): string | null {
  if (!match.units || match.units.length === 0) return null;

  const occupied = new Set<string>();
  const claimSlot = (preferBackline: boolean): { row: number; col: number } | null => {
    const primary = preferBackline ? BACKLINE_HEX_SLOTS : FRONTLINE_HEX_SLOTS;
    const secondary = preferBackline ? FRONTLINE_HEX_SLOTS : BACKLINE_HEX_SLOTS;
    for (const slot of [...primary, ...secondary]) {
      const key = `${slot.row}-${slot.col}`;
      if (!occupied.has(key)) {
        occupied.add(key);
        return slot;
      }
    }
    return null;
  };

  // Sort itemized carries first so they claim optimal backline/priority slots
  const sortedUnits = [...match.units]
    .slice(0, 14)
    .sort((a, b) => (b.itemNames?.length || 0) - (a.itemNames?.length || 0) || b.cost - a.cost);

  const builderUnits: ExtendedBuilderUnit[] = [];

  for (const unit of sortedUnits) {
    const preferBackline = (unit.itemNames?.length || 0) >= 2;
    const slot = claimSlot(preferBackline);
    if (!slot) break;

    const championId = /^tft19_/i.test(unit.characterId)
      ? unit.characterId
      : unit.nameEn || unit.nameVi || unit.characterId;

    const clampedStar = Math.min(Math.max(Math.round(unit.tier || 1), 1), 4) as
      | 1
      | 2
      | 3
      | 4;

    builderUnits.push({
      champion_id: championId,
      name: getLocalizedUnitName(unit, language),
      row: slot.row,
      col: slot.col,
      cost: unit.cost || 1,
      star_level: clampedStar,
      items: (unit.itemNames || []).slice(0, 3),
      icon_url: unit.iconUrl || '',
    });
  }

  if (builderUnits.length === 0) return null;

  const topTrait = match.traits?.[0]
    ? getLocalizedTraitName(match.traits[0], language)
    : undefined;
  const carryName = sortedUnits[0]
    ? getLocalizedUnitName(sortedUnits[0], language)
    : undefined;
  const boardTitle =
    language === 'en'
      ? topTrait && carryName
        ? `#${match.placement} · ${topTrait} ${carryName}`
        : `Match #${match.placement}`
      : topTrait && carryName
      ? `Hạng #${match.placement} · ${topTrait} ${carryName}`
      : `Trận Hạng #${match.placement}`;

  const encoded = encodeSet19BoardState(boardTitle, builderUnits);
  return encoded ? `/builder?board=${encoded}` : null;
}

export const MatchDetailCard: React.FC<MatchDetailCardProps> = ({ match }) => {
  const { language } = usePreferences();
  const isEn = language === 'en';
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const isTop1 = match.placement === 1;
  const isTop4 = match.placement <= 4;

  const placementTheme = isTop1
    ? {
        accentBorder: '#eab308',
        badgeStyle: {
          backgroundColor: 'rgba(234, 179, 8, 0.14)',
          borderColor: 'rgba(234, 179, 8, 0.45)',
          color: '#ca8a04',
        },
        badgeClass: 'text-amber-700 dark:text-amber-300',
        label: 'TOP 1',
      }
    : isTop4
    ? {
        accentBorder: 'var(--accent-primary)',
        badgeStyle: {
          backgroundColor: 'var(--accent-subtle)',
          borderColor: 'color-mix(in srgb, var(--accent-primary) 40%, transparent)',
          color: 'var(--accent-primary)',
        },
        badgeClass: '',
        label: 'TOP 4',
      }
    : {
        accentBorder: 'var(--border-strong)',
        badgeStyle: {
          backgroundColor: 'var(--bg-slot)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-secondary)',
        },
        badgeClass: '',
        label: getPlayerText(language, 'md_bot4_label'),
      };

  const effectiveSeconds =
    match.timeEliminated > 0 ? match.timeEliminated : match.gameDuration;
  const durationMinutes = Math.floor(effectiveSeconds / 60);
  const durationSeconds = Math.floor(effectiveSeconds % 60);
  const formattedDuration = `${durationMinutes}:${durationSeconds < 10 ? '0' : ''}${durationSeconds}`;

  const builderHref = useMemo(
    () => buildMatchBuilderHref(match, language),
    [match, language]
  );
  const queueLabel = getLocalizedQueueName(
    match.queueId,
    match.gameType,
    match.queueNameVi,
    isEn
  );
  const setBadgeLabel = formatMatchSetBadge(
    match.tftSetNumber,
    match.parsedPatch,
    isEn
  );

  return (
    <article
      className="relative w-full bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] rounded-lg overflow-hidden transition-colors"
    >
      {/* Semantic Left Accent Strip */}
      <div
        className="absolute inset-y-0 left-0 w-[3px]"
        style={{ backgroundColor: placementTheme.accentBorder }}
        aria-hidden="true"
      />

      <div className="pl-4 pr-3.5 py-3 flex flex-col gap-2.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Left Column: Placement & Verified Riot Telemetry */}
          <div className="flex items-start sm:items-center gap-3 shrink-0 lg:w-[252px]">
            <div
              className={cn(
                'w-12 h-12 rounded-md flex flex-col items-center justify-center border font-mono tabular-nums shrink-0',
                placementTheme.badgeClass
              )}
              style={placementTheme.badgeStyle}
            >
              <span className="text-lg font-black leading-none">#{match.placement}</span>
              <span className="text-[9px] font-bold uppercase tracking-wider mt-0.5">
                {placementTheme.label}
              </span>
            </div>

            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                  {queueLabel}
                </span>
                {setBadgeLabel && (
                  <span
                    className="px-1.5 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[10px] font-mono font-semibold text-[var(--text-secondary)] tabular-nums shrink-0"
                    title={getPlayerText(language, 'md_set_badge_title')}
                  >
                    {setBadgeLabel}
                  </span>
                )}
                {match.isAbnormalEcon && (
                  <span
                    className="px-1.5 py-0.5 rounded bg-[var(--tier-a-bg)] border border-[var(--border-strong)] text-[9px] font-mono font-bold uppercase"
                    style={{ color: 'var(--tier-a)' }}
                    title={getPlayerText(language, 'md_afk_title')}
                  >
                    {getPlayerText(language, 'md_afk_label')}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] mt-0.5 font-mono tabular-nums">
                <span>
                  {formatTimeAgoLocalized(match.gameDatetime, isEn, isMounted)}
                </span>
                <span>•</span>
                <span title={getPlayerText(language, 'md_survival_title')}>
                  {formattedDuration}
                </span>
              </div>

              <div className="flex items-center gap-1.5 mt-1 text-[10px] font-mono tabular-nums flex-wrap">
                {match.stageFormatted && (
                  <span
                    className="px-1.5 py-0.5 rounded bg-[var(--accent-subtle)] border border-[var(--border-strong)] text-[var(--accent-primary)] font-bold"
                    title={getPlayerText(language, 'md_stage_title', {
                      lastRound: match.lastRound,
                    })}
                  >
                    {getPlayerText(language, 'md_stage_label', {
                      stage: match.stageFormatted,
                    })}
                  </span>
                )}
                <span className="px-1.5 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-secondary)] font-semibold">
                  {getPlayerText(language, 'md_level_label', {
                    level: match.level,
                  })}
                </span>
                <span
                  className="text-[var(--text-secondary)]"
                  title={getPlayerText(language, 'md_gold_title')}
                >
                  {getPlayerText(language, 'md_gold_label', {
                    gold: match.goldLeft,
                  })}
                </span>
                {match.playersEliminated > 0 && (
                  <span
                    style={{ color: 'var(--tier-s)' }}
                    title={getPlayerText(language, 'md_ko_title')}
                  >
                    {getPlayerText(language, 'md_ko_label', {
                      ko: match.playersEliminated,
                    })}
                  </span>
                )}
                {match.totalDamageToPlayers > 0 && (
                  <span
                    style={{ color: 'var(--tier-a)' }}
                    title={getPlayerText(language, 'md_dmg_title')}
                  >
                    {getPlayerText(language, 'md_dmg_label', {
                      dmg: match.totalDamageToPlayers,
                    })}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Center: Final Board Units with Stars, Cost Borders & Items wrapped in EntityTrigger */}
          <div className="flex-1 flex flex-wrap items-start gap-1.5 min-w-0">
            {match.units.length > 0 ? (
              match.units.map((unit, idx) => (
                <MatchUnitAvatar
                  key={`${match.matchId}-${unit.characterId}-${idx}`}
                  unit={unit}
                  language={language}
                />
              ))
            ) : (
              <span className="text-xs text-[var(--text-muted)] italic">
                {getPlayerText(language, 'md_empty_board')}
              </span>
            )}
          </div>

          {/* Right: Active Traits + Open in Builder CTA */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[var(--border-subtle)] lg:max-w-[210px]">
            <div className="flex flex-wrap lg:justify-end gap-1">
              {match.traits.slice(0, 5).map((trait, idx) => (
                <TraitBadge
                  key={`${match.matchId}-${trait.traitId || trait.nameVi}-${idx}`}
                  trait={trait}
                  language={language}
                />
              ))}
            </div>

            {builderHref && (
              <Link
                href={builderHref}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--bg-slot)] hover:bg-[var(--accent-subtle)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] text-[11px] font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors whitespace-nowrap shrink-0"
                title={getPlayerText(language, 'md_builder_title')}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>{getPlayerText(language, 'md_builder_cta')}</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};

// ── Unit Avatar Component with 2px Cost Border, EntityTrigger & Items ────────

const MatchUnitAvatar: React.FC<{
  unit: PlayerUnitMatch;
  language: SupportedLanguage;
}> = ({ unit, language }) => {
  const [imgError, setImgError] = useState(false);
  const cost = (unit.cost || 1) as ChampionCost;
  const borderColor = getCostBorderColor(cost);

  const starString =
    unit.tier >= 4 ? '★★★★' : unit.tier === 3 ? '★★★' : unit.tier === 2 ? '★★' : '★';
  const starColor =
    unit.tier >= 4
      ? 'text-[var(--accent-primary)]'
      : unit.tier === 3
      ? 'text-amber-700 dark:text-amber-400'
      : unit.tier === 2
      ? 'text-[var(--text-secondary)]'
      : 'text-[var(--text-muted)]';

  const unitLookupId = unit.characterId || unit.nameEn || unit.nameVi;
  const unitDisplayName = getLocalizedUnitName(unit, language);

  return (
    <div className="relative flex flex-col items-center shrink-0">
      <span className={`text-[9px] font-black leading-none mb-0.5 tabular-nums ${starColor}`}>
        {starString}
      </span>

      <EntityTrigger
        type="unit"
        id={unitLookupId}
        ariaLabel={unitDisplayName}
        className="rounded-[4px]"
      >
        <div
          className="relative w-10 h-10 rounded-[4px] overflow-hidden bg-[var(--bg-slot)] transition-transform hover:scale-105 champion-cost-border"
          style={{ border: `2px solid ${borderColor}` }}
        >
          {!imgError && unit.iconUrl && !unit.iconUrl.includes('placeholder') ? (
            <Image
              src={unit.iconUrl}
              alt={unitDisplayName}
              width={40}
              height={40}
              className="w-full h-full object-cover scale-110"
              unoptimized
              onError={() => setImgError(true)}
            />
          ) : (
            <div
              className="w-full h-full flex items-center justify-center bg-[var(--bg-slot)] text-[10px] font-black"
              style={{ color: borderColor }}
            >
              {unitDisplayName.slice(0, 2).toUpperCase()}
            </div>
          )}
        </div>
      </EntityTrigger>

      {((unit.items && unit.items.length > 0) ||
        (unit.itemNames && unit.itemNames.length > 0)) && (
        <div className="flex items-center gap-0.5 mt-0.5">
          {(unit.items && unit.items.length > 0
            ? unit.items.slice(0, 3)
            : unit.itemNames.slice(0, 3).map((itemName, idx) => ({
                id: itemName,
                nameVi: itemName,
                nameEn: itemName,
                iconUrl: unit.itemUrls?.[idx] || '',
                isSet18Emblem: false,
                isRadiant: false,
              }))
          ).map((itemMeta, idx) => {
            if (itemMeta.isSet18Emblem) {
              const emblemName =
                language === 'en'
                  ? itemMeta.nameEn || itemMeta.nameVi
                  : itemMeta.nameVi;
              return (
                <span
                  key={`${unitLookupId}-s18-emblem-${idx}-${itemMeta.id}`}
                  title={emblemName}
                  aria-label={emblemName}
                  className="w-3.5 h-3.5 rounded-[3px] inline-flex items-center justify-center bg-amber-950/90 border border-amber-500/75 shadow-xs shrink-0"
                >
                  {itemMeta.iconUrl ? (
                    <Image
                      src={itemMeta.iconUrl}
                      alt={emblemName}
                      width={10}
                      height={10}
                      className="w-2.5 h-2.5 object-contain"
                      unoptimized
                    />
                  ) : (
                    <span className="text-[7px] font-black text-amber-300 leading-none">
                      {emblemName.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                </span>
              );
            }

            const resolvedItem = resolveItem(itemMeta.id, { lang: language });
            const itemDisplayName =
              language === 'en'
                ? itemMeta.nameEn || resolvedItem?.name || itemMeta.id
                : itemMeta.nameVi || resolvedItem?.name || itemMeta.id;
            return (
              <EntityTrigger
                key={`${unitLookupId}-item-${idx}-${itemMeta.id}`}
                type="item"
                id={itemMeta.id}
                ariaLabel={itemDisplayName}
              >
                <ItemIcon
                  item={itemMeta.id}
                  name={itemDisplayName}
                  size={14}
                  showTooltip={false}
                  className={
                    itemMeta.isRadiant
                      ? 'ring-1 ring-amber-400/80 rounded-[3px]'
                      : undefined
                  }
                />
              </EntityTrigger>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ── Trait Badge Component wrapped in EntityTrigger ───────────────────────────

const TraitBadge: React.FC<{
  trait: PlayerTraitMatch;
  language: SupportedLanguage;
}> = ({ trait, language }) => {
  const [iconError, setIconError] = useState(false);
  const traitDisplayName = getLocalizedTraitName(trait, language);

  let styleClasses =
    'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)]';
  if (trait.style >= 5) {
    styleClasses =
      'bg-sky-500/15 text-sky-700 dark:text-sky-200 border-sky-500/35';
  } else if (trait.style === 4 || trait.style === 3) {
    styleClasses =
      'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35';
  } else if (trait.style === 2) {
    styleClasses =
      'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)]';
  } else if (trait.style === 1) {
    styleClasses =
      'bg-orange-500/15 text-orange-800 dark:text-orange-200 border-orange-500/35';
  }

  return (
    <EntityTrigger
      type="trait"
      id={trait.traitId || trait.nameVi}
      activeCount={trait.numUnits}
      ariaLabel={`${trait.numUnits} ${traitDisplayName}`}
    >
      <span
        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium border ${styleClasses} shrink-0`}
      >
        {!iconError && trait.iconUrl && (
          <Image
            src={trait.iconUrl}
            alt=""
            width={12}
            height={12}
            className="w-3 h-3 object-contain shrink-0 opacity-85"
            unoptimized
            onError={() => setIconError(true)}
          />
        )}
        <span className="font-bold font-mono text-[9px] tabular-nums">
          {trait.numUnits}
        </span>
        <span className="truncate max-w-[85px]">{traitDisplayName}</span>
      </span>
    </EntityTrigger>
  );
};
