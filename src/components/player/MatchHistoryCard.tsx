'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { PlayerMatchDetail, PlayerUnitMatch, PlayerTraitMatch } from '@/lib/riot/types';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { getCostBorderColor } from '@/lib/utils';
import { ChampionCost, SupportedLanguage } from '@/types/tft';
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

interface MatchHistoryCardProps {
  match: PlayerMatchDetail;
}

export const MatchHistoryCard: React.FC<MatchHistoryCardProps> = ({ match }) => {
  const { language } = usePreferences();
  const isEn = language === 'en';
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const isTop1 = match.placement === 1;
  const isTop4 = match.placement <= 4;

  const placementBadgeStyle = isTop1
    ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40'
    : isTop4
    ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/40'
    : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)]';

  // Use participant timeEliminated when available so early exits show their actual survival time
  const effectiveSeconds =
    match.timeEliminated > 0 ? match.timeEliminated : match.gameDuration;
  const durationMinutes = Math.floor(effectiveSeconds / 60);
  const durationSeconds = Math.floor(effectiveSeconds % 60);
  const formattedDuration = `${durationMinutes}:${durationSeconds < 10 ? '0' : ''}${durationSeconds}`;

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
    <div className="w-full bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] rounded-lg p-3.5 transition-colors">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Left Column: Placement & Verified Riot Telemetry */}
        <div className="flex items-center gap-3 shrink-0 lg:w-[235px]">
          <div
            className={`w-12 h-12 rounded-md flex flex-col items-center justify-center border font-mono tabular-nums shrink-0 ${placementBadgeStyle}`}
          >
            <span className="text-lg font-black leading-none">#{match.placement}</span>
            <span className="text-[9px] font-bold uppercase tracking-wider mt-0.5">
              {isTop1 ? 'TOP 1' : isTop4 ? 'TOP 4' : getPlayerText(language, 'md_bot4_label')}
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
              <span>{formatTimeAgoLocalized(match.gameDatetime, isEn, isMounted)}</span>
              <span>•</span>
              <span title={getPlayerText(language, 'md_survival_title')}>{formattedDuration}</span>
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
                className="text-[var(--text-muted)]"
                title={getPlayerText(language, 'md_gold_title')}
              >
                {getPlayerText(language, 'md_gold_label', {
                  gold: match.goldLeft,
                })}
              </span>
              {match.playersEliminated > 0 && (
                <span style={{ color: 'var(--tier-s)' }} title={getPlayerText(language, 'md_ko_title')}>
                  {getPlayerText(language, 'md_ko_label', {
                    ko: match.playersEliminated,
                  })}
                </span>
              )}
              {match.totalDamageToPlayers > 0 && (
                <span style={{ color: 'var(--tier-a)' }} title={getPlayerText(language, 'md_dmg_title')}>
                  {getPlayerText(language, 'md_dmg_label', {
                    dmg: match.totalDamageToPlayers,
                  })}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Center: Champion Final Board Units */}
        <div className="flex-1 flex flex-wrap items-center gap-1.5 min-w-0">
          {match.units.length > 0 ? (
            match.units.map((unit, idx) => (
              <MatchUnitAvatar key={idx} unit={unit} language={language} />
            ))
          ) : (
            <span className="text-xs text-[var(--text-muted)] italic">
              {getPlayerText(language, 'md_empty_board')}
            </span>
          )}
        </div>

        {/* Right: Active Traits */}
        <div className="flex flex-wrap lg:flex-col lg:items-end gap-1 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[var(--border-subtle)] max-w-full lg:max-w-[195px]">
          {match.traits.slice(0, 5).map((trait, idx) => (
            <TraitBadge key={idx} trait={trait} language={language} />
          ))}
        </div>
      </div>
    </div>
  );
};

// ── Unit Avatar Component with 2px Cost Border & Items ──────────────────────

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
    unit.tier >= 3
      ? 'text-amber-700 dark:text-amber-400'
      : unit.tier === 2
      ? 'text-[var(--text-secondary)]'
      : 'text-[var(--text-muted)]';

  const unitDisplayName = getLocalizedUnitName(unit, language);
  const tooltipLabel =
    language === 'en'
      ? `${unitDisplayName} (${unit.cost}g • ${unit.tier}★)`
      : unit.nameEn && unit.nameEn !== unit.nameVi
      ? `${unit.nameVi} (${unit.nameEn}) — ${unit.cost} vàng • ${unit.tier} sao`
      : `${unit.nameVi} (${unit.cost} vàng • ${unit.tier} sao)`;

  return (
    <div
      className="relative flex flex-col items-center group shrink-0"
      title={tooltipLabel}
    >
      <span className={`text-[9px] font-black leading-none ${starColor}`}>
        {starString}
      </span>

      <div
        className="relative w-10 h-10 rounded-[4px] overflow-hidden bg-[var(--bg-slot)] transition-transform group-hover:scale-105 champion-cost-border"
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

      {((unit.items && unit.items.length > 0) ||
        (unit.itemUrls && unit.itemUrls.length > 0)) && (
        <div className="flex items-center gap-0.5 mt-0.5">
          {(unit.items && unit.items.length > 0
            ? unit.items.slice(0, 3)
            : unit.itemUrls.slice(0, 3).map((itemUrl, idx) => ({
                id: unit.itemNames?.[idx] || itemUrl,
                nameVi: unit.itemNames?.[idx] || itemUrl,
                nameEn: unit.itemNames?.[idx] || itemUrl,
                iconUrl: itemUrl,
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
                  key={idx}
                  title={emblemName}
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
                ? itemMeta.nameEn || resolvedItem?.name
                : itemMeta.nameVi || resolvedItem?.name;
            return (
              <ItemIcon
                key={idx}
                item={itemMeta.id}
                name={itemDisplayName}
                size={14}
                showTooltip={true}
                className={
                  itemMeta.isRadiant
                    ? 'ring-1 ring-amber-400/80 rounded-[3px]'
                    : undefined
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

// ── Trait Badge Component ───────────────────────────────────────────────────

const TraitBadge: React.FC<{
  trait: PlayerTraitMatch;
  language: SupportedLanguage;
}> = ({ trait, language }) => {
  const traitDisplayName = getLocalizedTraitName(trait, language);
  let styleClasses = 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)]';
  if (trait.style >= 5) {
    styleClasses = 'bg-sky-500/15 text-sky-700 dark:text-sky-200 border-sky-500/35';
  } else if (trait.style === 4 || trait.style === 3) {
    styleClasses = 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35';
  } else if (trait.style === 2) {
    styleClasses = 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)]';
  } else if (trait.style === 1) {
    styleClasses = 'bg-orange-500/15 text-orange-800 dark:text-orange-200 border-orange-500/35';
  }

  return (
    <div
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium border ${styleClasses} shrink-0`}
      title={
        language === 'en'
          ? `${traitDisplayName}: ${trait.numUnits} units`
          : `${trait.nameVi}: ${trait.numUnits} tướng`
      }
    >
      <span className="font-bold font-mono text-[9px] tabular-nums">{trait.numUnits}</span>
      <span className="truncate max-w-[85px]">{traitDisplayName}</span>
    </div>
  );
};
