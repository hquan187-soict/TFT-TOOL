'use client';

import React from 'react';
import { AlertTriangle, CheckCircle2, Coins, Layers, Lock, Music2, Shield } from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';
import { ChampionIcon } from '@/components/ui/ChampionIcon';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { TierCrest } from '@/components/ui/TierCrest';
import {
  COLLAB_RULES,
  CollabEvaluationResult,
  CollabSubScore,
  CollabTier,
  CollabVerdict,
} from '@/lib/collab/types';
import { TranslationKey } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export interface CollabVerdictPanelProps {
  result: CollabEvaluationResult;
  matchedGroupId?: number | null;
}

const VERDICT_META: Record<
  CollabVerdict,
  { key: TranslationKey; colorVar: string; bgVar: string }
> = {
  auto_play: {
    key: 'collab_verdict_auto_play',
    colorVar: 'var(--tier-s)',
    bgVar: 'var(--tier-s-bg)',
  },
  flex_play: {
    key: 'collab_verdict_flex_play',
    colorVar: 'var(--tier-a)',
    bgVar: 'var(--tier-a-bg)',
  },
  situational: {
    key: 'collab_verdict_situational',
    colorVar: 'var(--tier-b)',
    bgVar: 'var(--tier-b-bg)',
  },
  skip: {
    key: 'collab_verdict_skip',
    colorVar: 'var(--tier-d)',
    bgVar: 'var(--tier-d-bg)',
  },
};

const TIER_TEXT_COLOR: Record<CollabTier, string> = {
  S: 'var(--tier-s)',
  A: 'var(--tier-a)',
  B: 'var(--tier-b)',
  C: 'var(--tier-c)',
  D: 'var(--tier-d)',
};

function getBarColor(pct: number): string {
  if (pct >= 75) return 'var(--tier-c)';
  if (pct >= 55) return 'var(--tier-b)';
  if (pct >= 38) return 'var(--tier-a)';
  return 'var(--tier-s)';
}

export const CollabVerdictPanel: React.FC<CollabVerdictPanelProps> = ({
  result,
  matchedGroupId = null,
}) => {
  const { language, t } = usePreferences();
  const isEn = language === 'en';

  const verdictMeta = VERDICT_META[result.verdict];
  const tierColor = TIER_TEXT_COLOR[result.tier];

  const pillars: Array<{ key: TranslationKey; data: CollabSubScore }> = [
    { key: 'collab_pillar_early_tempo', data: result.subScores.earlyTempo },
    { key: 'collab_pillar_trait_web', data: result.subScores.traitWeb },
    { key: 'collab_pillar_carry_synergy', data: result.subScores.carrySynergy },
    { key: 'collab_pillar_econ_to_ten', data: result.subScores.econToTen },
    {
      key: 'collab_pillar_unlock_friction',
      data: result.subScores.unlockFriction,
    },
  ];

  return (
    <section
      aria-label={t('collab_verdict_title')}
      className="surface-card hairline-divide-y"
    >
      {/* 1. Top Verdict Header */}
      <div className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <TierCrest
            tier={result.tier}
            size="lg"
            className="shrink-0 mt-0.5"
            aria-label={`Tier ${result.tier}`}
          />

          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="font-headline text-lg font-bold text-on-surface">
                {t('collab_verdict_title')}
              </h2>

              {matchedGroupId !== null && (
                <span className="px-2 py-0.5 rounded-sm text-caption font-bold bg-[var(--bg-slot)] text-[var(--text-primary)] border border-[var(--text-muted)] leading-none tabular-nums whitespace-nowrap">
                  {isEn ? `Group #${matchedGroupId}` : `Bộ #${matchedGroupId}`}
                </span>
              )}

              {/* Verdict Badge */}
              <span
                className="px-2 py-0.5 rounded-sm text-caption font-bold border leading-none whitespace-nowrap"
                style={{
                  color: verdictMeta.colorVar,
                  backgroundColor: verdictMeta.bgVar,
                  borderColor: `color-mix(in srgb, ${verdictMeta.colorVar} 35%, transparent)`,
                }}
              >
                {t(verdictMeta.key)}
              </span>

              {/* Recommendation Pill */}
              <span className="px-2 py-0.5 rounded-sm text-caption font-semibold bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--text-muted)] leading-none whitespace-nowrap">
                {result.recommendationLabel[language]}
              </span>
            </div>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {result.rationale[language]}
            </p>

            {/* Compact Cost Curve Telemetry */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-[var(--text-muted)] tabular-nums pt-0.5">
              <span>
                {isEn ? 'Avg cost:' : 'Giá TB:'}{' '}
                <strong className="text-[var(--text-primary)] font-semibold">
                  {result.costStats.avgCost.toFixed(2)}g
                </strong>
              </span>
              <span>
                1–2g:{' '}
                <strong className="text-[var(--text-primary)] font-semibold">
                  {result.costStats.earlyCount}
                </strong>
              </span>
              <span>
                3g:{' '}
                <strong className="text-[var(--text-primary)] font-semibold">
                  {result.costStats.midCount}
                </strong>
              </span>
              <span>
                4g+:{' '}
                <strong className="text-[var(--text-primary)] font-semibold">
                  {result.costStats.highCostCount}
                </strong>
              </span>
            </div>
          </div>
        </div>

        {/* Score Readout */}
        <div className="shrink-0 flex sm:flex-col items-baseline sm:items-end justify-between sm:justify-start gap-2 sm:gap-0.5 border-t sm:border-t-0 pt-2.5 sm:pt-0 border-[var(--divider-hairline)]">
          <span className="text-caption font-semibold text-[var(--text-muted)]">
            {isEn ? 'Pool score' : 'Điểm pool'}
          </span>
          <div className="flex items-baseline gap-0.5 tabular-nums">
            <span
              className="text-2xl sm:text-h1 font-bold leading-none tracking-tight"
              style={{ color: tierColor }}
            >
              {result.score}
            </span>
            <span className="text-xs font-semibold text-[var(--text-muted)]">
              /100
            </span>
          </div>
        </div>
      </div>

      {/* 3. 5 Hairline Metric Bars */}
      <div className="hairline-divide-y">
        {pillars.map(({ key, data }) => {
          const pct = Math.round((data.score / data.maxScore) * 100);
          const barColor = getBarColor(pct);
          return (
            <div key={key} className="px-4 py-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  {t(key)}
                </span>
                <span
                  className="text-xs tabular-nums font-bold shrink-0"
                  style={{ color: barColor }}
                >
                  {data.score}
                  <span className="text-caption font-normal text-[var(--text-muted)]">
                    /{data.maxScore}
                  </span>
                </span>
              </div>

              <div
                className="h-1 w-full bg-surface-highest overflow-hidden"
                role="progressbar"
                aria-valuenow={data.score}
                aria-valuemin={0}
                aria-valuemax={data.maxScore}
                aria-label={t(key)}
              >
                <div
                  className="h-full transition-[width] duration-150 motion-reduce:transition-none"
                  style={{
                    width: `${Math.max(0, Math.min(100, pct))}%`,
                    backgroundColor: barColor,
                  }}
                />
              </div>

              <p className="text-caption text-[var(--text-secondary)] leading-snug">
                {data.detail[language]}
              </p>
            </div>
          );
        })}
      </div>

      {/* 2. Stage 2 Sona Tax Strategy Card + Tactical Callouts */}
      {result.stage2Tax && result.stage2Tax.recommendedUnits.length > 0 && (
        <div className="px-4 py-3 space-y-2.5 bg-[var(--bg-slot)]/45">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Shield
                className="w-3.5 h-3.5 text-[var(--text-primary)] shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
              <h3 className="text-xs font-bold text-[var(--text-primary)]">
                {t('collab_stage2_tax_title')}
              </h3>
            </div>

            <span
              className={cn(
                'px-2 py-0.5 rounded-sm text-caption font-bold border leading-none whitespace-nowrap',
                result.stage2Tax.hasFrontlineTank
                  ? 'bg-[var(--tier-c-bg)] text-[var(--tier-c)] border-[var(--tier-c)]/35'
                  : 'bg-[var(--tier-s-bg)] text-[var(--tier-s)] border-[var(--tier-s)]/35'
              )}
            >
              {result.stage2Tax.hasFrontlineTank
                ? t('collab_stage2_tank_ok')
                : t('collab_stage2_tank_missing')}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {result.stage2Tax.recommendedUnits.map((unit) => {
              const unitName = isEn ? unit.nameEn : unit.name;
              const isFront = unit.isFrontlineTank || unit.isFrontline;
              return (
                <div
                  key={`stage2-${unit.championId}`}
                  className={cn(
                    'rounded-sm px-2.5 py-2 bg-[var(--bg-surface)] border flex items-center gap-2.5 min-w-0',
                    unit.isUnlockable
                      ? 'border-amber-500/45'
                      : 'border-[var(--border-subtle)]'
                  )}
                >
                  <EntityTrigger
                    type="unit"
                    id={unit.championId}
                    className="shrink-0"
                  >
                    <ChampionIcon
                      name={unitName}
                      cost={unit.cost}
                      iconUrl={unit.iconUrl}
                      size="sm"
                      starLevel={1}
                      isLocked={unit.isUnlockable}
                      showName={false}
                      className="[&>div:first-child]:hidden"
                    />
                  </EntityTrigger>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                        {unitName}
                      </span>
                      <span className="px-1.5 py-0.5 rounded text-caption font-bold tabular-nums bg-[var(--bg-slot)] text-[var(--text-secondary)] border border-[var(--border-subtle)] leading-none shrink-0">
                        {unit.cost}
                        {isEn ? 'g' : 'V'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1">
                      <span
                        className={cn(
                          'px-1.5 py-0.5 rounded text-caption font-semibold leading-none whitespace-nowrap',
                          isFront
                            ? 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30'
                            : 'bg-[var(--bg-slot)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
                        )}
                      >
                        {isFront
                          ? isEn
                            ? 'Frontline'
                            : 'Tuyến đầu'
                          : isEn
                          ? 'Backline'
                          : 'Tuyến sau'}
                      </span>

                      {unit.isUnlockable && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-caption font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/35 leading-none whitespace-nowrap">
                          <Lock className="w-2.5 h-2.5" strokeWidth={2.25} aria-hidden="true" />
                          {isEn ? 'Unlock' : 'Mở khóa'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-1 text-caption text-[var(--text-secondary)] leading-snug">
            <p>{result.stage2Tax.summary[language]}</p>
            <p className="text-[var(--text-muted)]">
              {result.stage2Tax.tankAdvice[language]}
            </p>
            {result.stage2Tax.unlockablesInPool.length > 0 && (
              <p className="text-amber-700 dark:text-amber-300 font-medium">
                {isEn
                  ? `Unlockables in group (${result.stage2Tax.unlockablesInPool.length}): ${result.stage2Tax.unlockablesInPool
                      .map((u) => u.nameEn)
                      .join(', ')}`
                  : `Tướng Mở khóa trong bộ (${result.stage2Tax.unlockablesInPool.length}): ${result.stage2Tax.unlockablesInPool
                      .map((u) => u.name)
                      .join(', ')}`}
              </p>
            )}
          </div>
        </div>
      )}

      {/* 2b. Tactical Callout Pills (Sona Tax / Jazz + Smeech) */}
      {(result.sonaTaxRecommended || result.jazzSmeechCombo) && (
        <div className="px-4 py-2.5 flex flex-col gap-1.5 bg-[var(--bg-slot)]/45">
          {result.sonaTaxRecommended && (
            <div className="flex items-start gap-2 rounded-sm px-2.5 py-1.5 bg-[var(--bg-elevated)] border border-[var(--text-muted)]">
              <Coins
                className="w-3.5 h-3.5 text-[var(--text-primary)] shrink-0 mt-0.5"
                strokeWidth={2}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-caption font-bold text-[var(--text-primary)] leading-tight">
                  {t('collab_sona_tax_title')}
                </p>
                <p className="text-caption text-[var(--text-secondary)] leading-snug mt-0.5">
                  {t('collab_sona_tax_desc', {
                    minCount: COLLAB_RULES.BREAKPOINTS.three.count,
                    count: COLLAB_RULES.SONA_UNLOCK.inspirations,
                    cashouts: Math.floor(
                      COLLAB_RULES.SONA_UNLOCK.inspirations /
                        COLLAB_RULES.COPY_REWARD_INTERVAL
                    ),
                    level: COLLAB_RULES.SONA_UNLOCK.level,
                  })}
                </p>
              </div>
            </div>
          )}

          {result.jazzSmeechCombo && (
            <div className="flex items-start gap-2 rounded-sm px-2.5 py-1.5 bg-[var(--tier-c-bg)] border border-[var(--tier-c)]/35">
              <Music2
                className="w-3.5 h-3.5 text-[var(--tier-c)] shrink-0 mt-0.5"
                strokeWidth={2}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-caption font-bold text-[var(--tier-c)] leading-tight">
                  {t('collab_jazz_smeech_title')}
                </p>
                <p className="text-caption text-[var(--text-secondary)] leading-snug mt-0.5">
                  {t('collab_jazz_smeech_desc')}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. 2-Column Strengths & Weaknesses */}
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--divider-hairline)]">
        {/* Strengths */}
        <div className="p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--tier-c)]">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>{t('collab_strengths')}</span>
          </div>
          {result.strengths.length > 0 ? (
            <ul className="space-y-1.5">
              {result.strengths.map((item, idx) => (
                <li
                  key={`str-${idx}`}
                  className="flex items-start gap-2 text-xs text-[var(--text-secondary)] leading-relaxed"
                >
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-sm bg-[var(--tier-c)] mt-1.5 shrink-0"
                  />
                  <span>{item[language]}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[var(--text-muted)]">
              {isEn ? 'No standout strengths detected.' : 'Chưa có điểm mạnh nổi bật.'}
            </p>
          )}
        </div>

        {/* Weaknesses & Risks */}
        <div className="p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--tier-s)]">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>{t('collab_weaknesses')}</span>
          </div>
          {result.weaknesses.length > 0 ? (
            <ul className="space-y-1.5">
              {result.weaknesses.map((item, idx) => (
                <li
                  key={`wk-${idx}`}
                  className="flex items-start gap-2 text-xs text-[var(--text-secondary)] leading-relaxed"
                >
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-sm bg-[var(--tier-s)] mt-1.5 shrink-0"
                  />
                  <span>{item[language]}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[var(--text-muted)]">
              {isEn ? 'No critical risks detected.' : 'Chưa phát hiện rủi ro lớn.'}
            </p>
          )}
        </div>
      </div>

      {/* 4. Compact Shared Traits Summary (if any) */}
      {result.sharedTraits.length > 0 && (
        <div className="px-4 py-2.5 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-caption font-semibold text-[var(--text-muted)] mr-1">
            <Layers className="w-3 h-3" strokeWidth={1.75} aria-hidden="true" />
            {isEn ? 'Shared traits:' : 'Tộc hệ trùng:'}
          </span>
          {result.sharedTraits.map((tr) => (
            <span
              key={tr.id}
              className={cn(
                'inline-flex items-center gap-1 px-2 py-0.5 rounded-sm text-caption font-medium bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-primary)] tabular-nums'
              )}
              title={tr.championNames.join(', ')}
            >
              <span className="font-bold text-[var(--text-primary)]">
                {tr.count}
              </span>
              <span>{isEn ? tr.nameEn : tr.name}</span>
              <span className="text-caption text-[var(--text-muted)]">
                ({tr.championNames.join(', ')})
              </span>
            </span>
          ))}
        </div>
      )}
    </section>
  );
};
