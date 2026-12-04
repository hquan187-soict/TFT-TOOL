'use client';

import React from 'react';
import type {
  AiPlaystyleKey,
  CompDifficulty,
  CompDifficultyLevel,
  CompLiveStats,
  CompUnit,
  SupportedLanguage,
} from '@/types/tft';
import {
  EntityResolverIndex,
  resolveAugment,
  resolveItem,
  resolveUnit,
} from '@/lib/adapters/entity-resolver';
import { cn } from '@/lib/utils';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { StatCell } from '@/components/ui/StatCell';
import DeltaBadge from '@/components/ui/DeltaBadge';

const PLAYSTYLE_LABELS: Record<AiPlaystyleKey, [string, string]> = {
  slow_roll_1g: ['Reroll 1V', 'Reroll 1g'],
  slow_roll_2g: ['Reroll 2V', 'Reroll 2g'],
  slow_roll_3g: ['Reroll 3V', 'Reroll 3g'],
  fast_8: ['Fast 8', 'Fast 8'],
  fast_9: ['Fast 9', 'Fast 9'],
  flex: ['Linh hoạt', 'Flex'],
};

const DIFFICULTY_LABELS: Record<CompDifficultyLevel, [string, string]> = {
  easy: ['Dễ', 'Easy'],
  medium: ['Trung bình', 'Medium'],
  hard: ['Khó', 'Hard'],
};

const REASON_LABELS: Record<string, [string, string, string]> = {
  avg_level: ['cấp TB', 'avg level', ''],
  avg_board_gold: ['giá trị bàn', 'board value', ' vàng'],
  high_cost_share: ['tướng 5+ vàng', '5+ cost units', '%'],
  placement_std: ['độ lệch hạng', 'placement spread', ''],
  emblem_rate: ['cần ấn', 'emblem rate', '%'],
  three_star_rate: ['tỉ lệ 3 sao', '3-star rate', '%'],
};

const REGION_LABELS: Record<string, string> = { vn2: 'VN', kr: 'KR', na1: 'NA', euw1: 'EUW' };
const RANK_FLOOR_LABELS: Record<string, [string, string]> = {
  master: ['Cao Thủ', 'Master'],
  emerald: ['Lục Bảo', 'Emerald'],
  gold: ['Vàng', 'Gold'],
};

export function aiPlaystyleLabel(key: AiPlaystyleKey, language: SupportedLanguage): string {
  return PLAYSTYLE_LABELS[key][language === 'en' ? 1 : 0];
}

export function formatSampleScope(
  regions: string[] | undefined,
  rankFloor: string | null | undefined,
  language: SupportedLanguage
): string | null {
  const en = language === 'en';
  const regionText = (regions ?? []).map((r) => REGION_LABELS[r] ?? r.toUpperCase()).join(', ');
  const floor = rankFloor ? RANK_FLOOR_LABELS[rankFloor] : undefined;
  const floorText = floor ? (en ? `${floor[1]}+` : `từ ${floor[0]}`) : '';
  return [regionText, floorText].filter(Boolean).join(' · ') || null;
}

/** Neutral difficulty chip: a 3-step meter plus the level, with the score and top reasons in the title. */
export function DifficultyBadge({ difficulty, language }: { difficulty: CompDifficulty; language: SupportedLanguage }) {
  const en = language === 'en';
  const steps = difficulty.level === 'easy' ? 1 : difficulty.level === 'medium' ? 2 : 3;
  const label = DIFFICULTY_LABELS[difficulty.level][en ? 1 : 0];
  const title = `${en ? 'Difficulty' : 'Độ khó'} ${difficulty.score}/100`;
  return (
    <span
      title={title}
      aria-label={`${title}: ${label}`}
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-sm border border-[var(--border-subtle)] px-1.5 text-caption font-semibold text-[var(--text-secondary)]"
    >
      <span aria-hidden="true" className="flex items-end gap-px">
        {[1, 2, 3].map((step) => (
          <span
            key={step}
            className={cn('w-[3px] rounded-[1px]', step <= steps ? 'bg-[var(--text-secondary)]' : 'bg-[var(--border-strong)]')}
            style={{ height: `${4 + step * 2}px` }}
          />
        ))}
      </span>
      {label}
    </span>
  );
}

function fmt(value: number | null | undefined, digits: number, suffix = ''): string | null {
  return typeof value === 'number' && Number.isFinite(value) ? `${value.toFixed(digits)}${suffix}` : null;
}

function PlacementBars({ dist, language }: { dist: number[]; language: SupportedLanguage }) {
  const en = language === 'en';
  const max = Math.max(...dist, 1);
  return (
    <figure className="flex flex-col gap-1">
      <figcaption className="text-caption text-[var(--text-muted)]">
        {en ? 'Placement distribution' : 'Phân bố thứ hạng'}
      </figcaption>
      <ol className="flex h-14 items-end gap-1">
        {dist.map((value, idx) => (
          <li key={idx} className="flex h-full flex-1 flex-col items-center justify-end gap-0.5" title={`#${idx + 1}: ${value.toFixed(1)}%`}>
            <span className="sr-only">{`${en ? 'Place' : 'Hạng'} ${idx + 1}: ${value.toFixed(1)}%`}</span>
            <span
              aria-hidden="true"
              className="w-full max-w-5 rounded-t-[2px]"
              style={{
                height: `${Math.max((value / max) * 100, 3)}%`,
                background: idx < 4 ? 'var(--delta-good)' : 'var(--text-muted)',
                opacity: idx < 4 ? 0.85 : 0.55,
              }}
            />
          </li>
        ))}
      </ol>
      <div aria-hidden="true" className="flex gap-1">
        {dist.map((_, idx) => (
          <span key={idx} className="flex-1 text-center text-caption tabular-nums text-[var(--text-muted)]">{idx + 1}</span>
        ))}
      </div>
    </figure>
  );
}

export interface CompLiveDetailsProps {
  live: CompLiveStats;
  index: EntityResolverIndex;
  language: SupportedLanguage;
  /** Comp board, used to list BiS deltas for the carries and the main tank. */
  units?: CompUnit[];
  /** Boards behind this comp, for the sample line. */
  gamesCount?: number;
  className?: string;
}

/** Ranked telemetry the Meta AI pipeline measured for one comp. Renders nothing for curated rows without live data. */
export function CompLiveDetails({ live, index, language, units = [], gamesCount, className }: CompLiveDetailsProps) {
  const en = language === 'en';
  const dist = live.placement_dist?.length === 8 ? live.placement_dist : null;
  const stats = [
    { label: en ? 'Avg level' : 'Cấp TB', value: fmt(live.avg_level, 1) },
    { label: en ? 'Board value' : 'Giá trị bàn', value: fmt(live.avg_board_gold, 0, en ? 'g' : 'v') },
    { label: en ? '3-star rate' : 'Tỉ lệ 3 sao', value: fmt(live.three_star_rate, 1, '%') },
    { label: en ? 'Contested' : 'Bị tranh bài', value: fmt(live.contested_rate, 1, '%') },
    { label: en ? 'Avg last round' : 'Vòng cuối TB', value: live.avg_elimination_stage ?? null },
    { label: en ? 'Avg damage' : 'Sát thương TB', value: fmt(live.avg_damage_to_players, 0) },
  ];
  const hasStats = stats.some((s) => s.value !== null);

  const bisRows = units
    .filter((u) => u.is_carry || u.is_main_tank)
    .flatMap((u) => {
      const items = live.unit_bis?.[u.champion_id] ?? [];
      if (items.length === 0) return [];
      const unit = resolveUnit(u.champion_id, { index, lang: language });
      return [{ id: u.champion_id, name: unit?.name ?? u.name, items }];
    });
  const augments = (live.best_augments ?? []).flatMap((aug) => {
    const resolved = resolveAugment(aug.augment_id, { index, lang: language });
    const name = resolved?.name ?? (en ? aug.name_en : aug.name_vi);
    // Unresolvable raw IDs (e.g. `TFT19_Augment_…`) are hidden rather than printed.
    return name && name !== aug.augment_id ? [{ ...aug, id: resolved?.id ?? aug.augment_id, name }] : [];
  });

  const reasons = live.difficulty?.reasons.flatMap((r) => {
    const label = REASON_LABELS[r.key];
    return label ? [`${label[en ? 1 : 0]} ${r.value}${en && r.key === 'avg_board_gold' ? 'g' : label[2]}`] : [];
  }) ?? [];
  const sampleScope = formatSampleScope(live.sample_regions, live.seed_rank_floor, language);
  const sampleFacts = [
    gamesCount && gamesCount > 0 ? `${gamesCount.toLocaleString(en ? 'en-US' : 'vi-VN')} ${en ? 'boards' : 'bàn'}` : null,
    live.sample_matches ? `${en ? 'of' : 'trong'} ${live.sample_matches.toLocaleString(en ? 'en-US' : 'vi-VN')} ${en ? 'games' : 'trận'}` : null,
    live.window_days ? (en ? `last ${live.window_days} days` : `${live.window_days} ngày gần nhất`) : null,
    sampleScope,
    typeof live.model_auc === 'number' ? `AUC ${live.model_auc.toFixed(2)}` : null,
    typeof live.model_mae === 'number' ? `MAE ${live.model_mae.toFixed(2)}` : null,
  ].filter((fact): fact is string => Boolean(fact));

  if (!live.peak && !dist && !hasStats && bisRows.length === 0 && augments.length === 0 && !live.difficulty) {
    return null;
  }

  const peak = live.peak;
  const peakEv = peak?.evidence;
  const peakBaselineLabel = peakEv
    ? (en ? peakEv.baseline_label_en : peakEv.baseline_label_vi) || ''
    : '';
  const peakDays = peak?.days_seen ?? 1;

  return (
    <section aria-label={en ? 'Ranked statistics' : 'Số liệu xếp hạng'} className={cn('flex flex-col gap-3', className)}>
      {peak && peakEv && (
        <div className="flex flex-col gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5">
          <span className="text-label font-semibold text-[var(--tier-special)]">
            {en ? 'Why Peak' : 'Vì sao là Peak'}
          </span>
          <p className="text-body-sm font-medium text-[var(--text-primary)]">
            {en ? peak.headline_en : peak.headline_vi}
          </p>
          <p className="flex flex-wrap items-center gap-1.5 text-caption tabular-nums text-[var(--text-secondary)]">
            {peakEv.boards > 0 ? (
              <>
                <span>
                  {en
                    ? `${peakEv.boards} boards · avg ${peakEv.avg_placement.toFixed(2)} · vs ${peakEv.baseline_avg_placement.toFixed(2)}${peakBaselineLabel ? ` ${peakBaselineLabel}` : ''} · delta`
                    : `${peakEv.boards} bàn · hạng TB ${peakEv.avg_placement.toFixed(2)} · so với ${peakEv.baseline_avg_placement.toFixed(2)}${peakBaselineLabel ? ` ${peakBaselineLabel}` : ''} · chênh`}
                </span>
                <DeltaBadge delta={peakEv.delta} size="sm" className="min-w-0" />
              </>
            ) : (
              <span>
                {en
                  ? '0 boards · no matching games in the current window'
                  : '0 bàn · chưa có trận phù hợp trong cửa sổ hiện tại'}
              </span>
            )}
          </p>
          <p className="text-caption text-[var(--text-muted)]">
            {peak.status === 'confirmed'
              ? en
                ? `Held performance across ${peakDays} days.`
                : `Đã giữ hiệu quả qua ${peakDays} ngày.`
              : en
                ? 'Small sample, needs more games to confirm.'
                : 'Mẫu còn nhỏ, cần thêm trận để kết luận.'}
          </p>
        </div>
      )}

      {(dist || hasStats || bisRows.length > 0 || augments.length > 0 || live.difficulty) && (
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
          <span className="text-label font-semibold text-[var(--text-muted)]">
            {en ? 'Ranked statistics' : 'Số liệu xếp hạng'}
          </span>
          {sampleFacts.length > 0 && (
            <span className="text-caption tabular-nums text-[var(--text-muted)]">{sampleFacts.join(' · ')}</span>
          )}
        </div>
      )}

      {(dist || hasStats) && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
          {dist && <PlacementBars dist={dist} language={language} />}
          {hasStats && (
            <div className="grid grid-cols-3 gap-x-4 gap-y-2 self-end lg:grid-cols-6">
              {stats.map((stat) => (
                <StatCell key={stat.label} label={stat.label} value={stat.value} className="items-start" />
              ))}
            </div>
          )}
        </div>
      )}

      {(live.difficulty || live.trend) && (
        <div className="flex flex-col gap-1 text-body-sm text-[var(--text-secondary)]">
          {live.difficulty && (
            <p>
              <span className="font-semibold text-[var(--text-primary)]">
                {en ? 'Difficulty' : 'Độ khó'}: {DIFFICULTY_LABELS[live.difficulty.level][en ? 1 : 0]}
              </span>{' '}
              <span className="tabular-nums">({live.difficulty.score}/100)</span>
              {reasons.length > 0 && <span className="tabular-nums">: {reasons.join(', ')}</span>}
            </p>
          )}
          {live.trend && (
            <p className="flex flex-wrap items-center gap-1.5">
              <span>{en ? 'Since last update:' : 'So với lần cập nhật trước:'}</span>
              <span>{en ? 'avg place' : 'hạng TB'}</span>
              <DeltaBadge delta={live.trend.avg_placement_delta} size="sm" className="min-w-0" />
              <span className="tabular-nums">
                {en ? 'play rate' : 'tỉ lệ chơi'} {live.trend.play_rate_delta > 0 ? '+' : ''}
                {live.trend.play_rate_delta.toFixed(1)}%
              </span>
            </p>
          )}
        </div>
      )}

      {bisRows.length > 0 && (
        <dl className="flex flex-col gap-1.5 text-body-sm">
          {bisRows.map((row) => (
            <div key={row.id} className="flex flex-wrap items-center gap-1.5">
              <dt className="w-full font-semibold text-[var(--text-primary)] sm:w-auto sm:min-w-24">{row.name}</dt>
              {row.items.map((item) => {
                const resolved = resolveItem(item.item_id, { index, lang: language });
                return (
                  <dd key={item.item_id}>
                    <EntityTrigger id={resolved?.id ?? item.item_id} type="item" className="items-center gap-1 rounded-sm border border-[var(--border-subtle)] px-1.5 py-0.5 text-[var(--text-secondary)]">
                      {resolved?.name ?? item.name_vi ?? item.item_id}
                      <DeltaBadge delta={item.delta} size="sm" className="min-w-0" />
                    </EntityTrigger>
                  </dd>
                );
              })}
            </div>
          ))}
        </dl>
      )}

      {augments.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="text-caption text-[var(--text-muted)]">{en ? 'Best augments' : 'Lõi nâng cấp tốt nhất'}</span>
          <div className="flex flex-wrap gap-1.5">
            {augments.map((aug) => (
              <EntityTrigger key={aug.id} id={aug.id} type="augment" className="items-center gap-1 rounded-sm border border-[var(--border-subtle)] px-1.5 py-0.5 text-body-sm text-[var(--text-secondary)]">
                {aug.name}
                <DeltaBadge delta={aug.delta} size="sm" className="min-w-0" />
              </EntityTrigger>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
