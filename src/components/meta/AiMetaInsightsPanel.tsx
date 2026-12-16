'use client';

import { usePreferences } from '@/context/PreferencesContext';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, ChevronDown, ChevronUp, Info, RefreshCw } from 'lucide-react';
import type { AiCompTier, StaticEntity } from '@/types/tft';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { AiMetaCompRow } from './AiMetaCompRow';
import { formatSampleScope } from '@/components/comps/CompLiveDetails';
import { createEntityResolverIndex } from '@/lib/adapters/entity-resolver';
import { ACTIVE_SET_ID, getReleasePatch, getDisplayPatch } from '@/lib/config/set';
import { Tabs } from '@/components/ui/Tabs';
import { PageHeader } from '@/components/ui/PageHeader';
import { buttonClass } from '@/components/ui/Button';
import { avgPlacementTone } from '@/components/ui/StatCell';
import { cn, formatCount } from '@/lib/utils';
import { ChampionIcon } from '@/components/ui/ChampionIcon';
import {
  fetchTftMetaRow,
  parseAndResolveTftMeta,
  ParsedTftMetaPayload,
  TftMetaRow,
} from '@/lib/meta/ai-meta-insights';

export interface AiMetaInsightsPanelProps {
  staticEntities?: StaticEntity[];
  dataPatch: string;
  activeSetId?: string;
  initialRow?: TftMetaRow | null;
  defaultLimit?: number;
  standalone?: boolean;
}

type PanelTab = 'comps' | 'champions';
type TierFilter = 'ALL' | AiCompTier;
const TIER_FILTERS: TierFilter[] = ['ALL', 'S', 'A', 'B', 'C', 'D', 'Spicy'];

const vietnamTime = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  hour: '2-digit',
  minute: '2-digit',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hourCycle: 'h23',
});

function formatIsoVi(iso: string | null): string {
  if (!iso) return 'Chưa rõ';
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return iso;
  const parts = vietnamTime.formatToParts(ms);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((entry) => entry.type === type)?.value;
  return `${part('hour')}:${part('minute')} · ${part('day')}/${part('month')}/${part('year')}`;
}

function formatImportance(val: number | null): string {
  if (val === null) return '--';
  if (Math.abs(val) >= 100) return val.toFixed(0);
  if (Math.abs(val) >= 10) return val.toFixed(1);
  if (Math.abs(val) >= 1) return val.toFixed(2);
  return val.toFixed(4);
}

export const AiMetaInsightsPanel: React.FC<AiMetaInsightsPanelProps> = ({
  staticEntities = [],
  dataPatch,
  activeSetId = ACTIVE_SET_ID,
  initialRow = null,
  defaultLimit = 10,
  standalone = false,
}) => {
  const { language } = usePreferences();
  const en = language === 'en';
  const activeSetNumber = activeSetId.replace(/^TFT/i, '');
  const [row, setRow] = useState<TftMetaRow | null>(initialRow);
  const [isLoading, setIsLoading] = useState<boolean>(!initialRow);
  const [error, setError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState<boolean>(standalone);
  const [activeTab, setActiveTab] = useState<PanelTab>('comps');
  const [tierFilter, setTierFilter] = useState<TierFilter>('ALL');

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const result = await fetchTftMetaRow();
    if (result.error) {
      setError(result.error);
    } else {
      setRow(result.row);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (!initialRow) {
      void loadData();
    }
  }, [initialRow, loadData]);

  const parsed: ParsedTftMetaPayload | null = useMemo(() => {
    if (!row) return null;
    return parseAndResolveTftMeta(row, staticEntities, activeSetId);
  }, [row, staticEntities, activeSetId]);

  const resolverIndex = useMemo(() => createEntityResolverIndex(staticEntities, activeSetId), [staticEntities, activeSetId]);
  const hasComps = Boolean(parsed && parsed.metaComps.length > 0);
  const effectiveTab: PanelTab = hasComps ? activeTab : 'champions';

  const filteredComps = useMemo(() => {
    if (!parsed) return [];
    if (tierFilter === 'ALL') return parsed.metaComps;
    return parsed.metaComps.filter((c) => c.tier === tierFilter);
  }, [parsed, tierFilter]);

  const displayedComps = useMemo(() => {
    const compLimit = standalone ? filteredComps.length : Math.min(6, defaultLimit);
    return showAll ? filteredComps : filteredComps.slice(0, compLimit);
  }, [filteredComps, showAll, standalone, defaultLimit]);

  const displayedUnits = useMemo(() => {
    if (!parsed) return [];
    return showAll ? parsed.units : parsed.units.slice(0, defaultLimit);
  }, [parsed, showAll, defaultLimit]);

  const hasExtraMetrics = useMemo(() => {
    if (!parsed) return { top4: false, win: false, avg: false, games: false };
    return {
      top4: parsed.units.some((u) => u.top4Rate !== null),
      win: parsed.units.some((u) => u.winRate !== null),
      avg: parsed.units.some((u) => u.avgPlacement !== null),
      games: parsed.units.some((u) => u.gamesCount !== null),
    };
  }, [parsed]);

  const sampleScope = parsed ? formatSampleScope(parsed.regions, parsed.seedRankFloor, language) : null;
  const metaFacts = parsed
    ? [
        parsed.updatedAt ? `${en ? 'Updated' : 'Cập nhật'} ${formatIsoVi(parsed.updatedAt)}` : null,
        parsed.sampleMatches !== null
        ? `${formatCount(parsed.sampleMatches, language)} ${en ? 'games' : 'trận'}`
        : null,
        sampleScope ?? parsed.server,
        parsed.windowDays !== null ? (en ? `last ${parsed.windowDays} days` : `${parsed.windowDays} ngày gần nhất`) : null,
        parsed.patch
          ? `${en ? 'Patch' : 'Bản'} ${
              parsed.patch === dataPatch && dataPatch === getReleasePatch(activeSetId)
                ? getDisplayPatch(activeSetId)
                : parsed.patch
            }`
          : null,
      ].filter((fact): fact is string => Boolean(fact))
    : [];
  const showMoreClass = buttonClass({ variant: 'ghost', size: 'md' });

  return (
    <section aria-label={en ? 'AI meta analysis' : 'Phân tích meta AI'} className="flex flex-col gap-4">
      <PageHeader
        title={en ? 'AI meta analysis' : 'AI phân tích meta'}
        meta={metaFacts.length > 0 ? metaFacts.join(' · ') : en ? 'Ranked games analysed by AI' : 'Trận xếp hạng do AI phân tích'}
        actions={<>
          {parsed && (
            <details className="group relative">
              <summary className={cn(buttonClass({ variant: 'ghost', size: 'md' }), 'list-none [&::-webkit-details-marker]:hidden')}>
                <Info className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                {en ? 'About the model' : 'Về mô hình'}
              </summary>
              <dl className="absolute right-0 top-full z-30 mt-1 grid w-72 grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--dropdown-bg)] p-3 text-label shadow-[var(--shadow-popover)]">
                <dt className="text-[var(--text-muted)]">{en ? 'Model' : 'Mô hình'}</dt>
                <dd className="text-[var(--text-primary)]">{parsed.modelName}</dd>
                <dt className="text-[var(--text-muted)]">{en ? 'Source' : 'Nguồn'}</dt>
                <dd className="text-[var(--text-primary)]">Supabase · tft_meta</dd>
                {parsed.sampleMatches !== null && (
                  <>
                    <dt className="text-[var(--text-muted)]">{en ? 'Sample' : 'Mẫu'}</dt>
                    <dd className="tabular-nums text-[var(--text-primary)]">
                      {formatCount(parsed.sampleMatches, language)} {en ? 'games' : 'trận'}
                      {parsed.windowDays !== null && ` · ${parsed.windowDays} ${en ? 'days' : 'ngày'}`}
                    </dd>
                  </>
                )}
                {sampleScope && (
                  <>
                    <dt className="text-[var(--text-muted)]">{en ? 'Regions' : 'Khu vực'}</dt>
                    <dd className="text-[var(--text-primary)]">{sampleScope}</dd>
                  </>
                )}
                {parsed.modelMetrics?.top4RocAuc != null && (
                  <>
                    <dt className="text-[var(--text-muted)]">Top 4 AUC</dt>
                    <dd className="tabular-nums text-[var(--text-primary)]">{parsed.modelMetrics.top4RocAuc.toFixed(4)}</dd>
                  </>
                )}
                {parsed.modelMetrics?.placementMae != null && (
                  <>
                    <dt className="text-[var(--text-muted)]">MAE</dt>
                    <dd className="tabular-nums text-[var(--text-primary)]">{parsed.modelMetrics.placementMae.toFixed(2)}</dd>
                  </>
                )}
              </dl>
            </details>
          )}
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={isLoading}
            title={en ? 'Reload data' : 'Tải lại dữ liệu'}
            className={buttonClass({ variant: 'secondary', size: 'md' })}
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} strokeWidth={1.75} aria-hidden="true" />
            {en ? 'Refresh' : 'Làm mới'}
          </button>
        </>}
      />

      {isLoading && !parsed ? (
        <div className="flex flex-col gap-px" aria-busy="true">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-[84px] animate-pulse rounded-sm bg-[var(--bg-surface)]" />
          ))}
        </div>
      ) : error && !parsed ? (
        <div className="flex flex-col items-start justify-between gap-3 rounded-lg border border-[var(--border-subtle)] px-4 py-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5 text-body-sm">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--delta-bad)]" strokeWidth={1.75} aria-hidden="true" />
            <div>
              <div className="font-semibold text-[var(--text-primary)]">
                {en ? 'Could not load AI meta data' : 'Không tải được dữ liệu AI Meta'}
              </div>
              <div className="mt-0.5 text-[var(--text-muted)]">{en ? 'The database connection is unavailable.' : error}</div>
            </div>
          </div>
          <button type="button" onClick={() => void loadData()} className={buttonClass({ variant: 'secondary' })}>
            {en ? 'Retry' : 'Thử lại'}
          </button>
        </div>
      ) : !parsed || (parsed.units.length === 0 && parsed.metaComps.length === 0) ? (
        <div role="status" className="rounded-lg border border-[var(--border-subtle)] px-4 py-8 text-center text-body-sm text-[var(--text-muted)]">
          {en
            ? `Ranked AI analysis for Set ${activeSetNumber} is pending publication.`
            : `Chưa có bản phân tích AI cho các trận xếp hạng Mùa ${activeSetNumber}.`}
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            {hasComps ? (
              <Tabs<PanelTab>
                variant="segmented"
                ariaLabel={en ? 'AI meta view' : 'Chế độ xem AI Meta'}
                value={effectiveTab}
                onChange={setActiveTab}
                items={[
                  { value: 'comps', label: en ? 'AI comps' : 'Đội hình AI', meta: parsed.metaComps.length },
                  { value: 'champions', label: en ? 'Top champions' : 'Top tướng', meta: parsed.units.length },
                ]}
              />
            ) : (
              <h2 className="text-title text-[var(--text-primary)]">{en ? 'Top ranked champions' : 'Top tướng leo rank'}</h2>
            )}

            {effectiveTab === 'comps' && (
              <div className="flex items-center gap-1" role="group" aria-label={en ? 'Filter by tier' : 'Lọc theo hạng'}>
                {TIER_FILTERS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTierFilter(t)}
                    aria-pressed={tierFilter === t}
                    className="inline-flex h-8 min-w-8 items-center justify-center gap-1.5 rounded-md border border-[var(--border-subtle)] px-2 text-label font-semibold text-[var(--text-secondary)] transition-colors duration-[120ms] hover:text-[var(--text-primary)] aria-pressed:border-[var(--border-strong)] aria-pressed:bg-[var(--bg-elevated)] aria-pressed:text-[var(--text-primary)]"
                  >
                    {t === 'ALL' ? (
                      en ? 'All' : 'Tất cả'
                    ) : (
                      <>
                        <span aria-hidden="true" className="h-2 w-2 rounded-sm" style={{ background: `var(--tier-${t === 'Spicy' ? 'special' : t.toLowerCase()})` }} />
                        {t === 'Spicy' ? (en ? 'Spicy' : 'Bài dị') : t}
                      </>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {effectiveTab === 'comps' ? (
            <div className="comp-list border-t border-[var(--border-subtle)]">
              <h2 className="sr-only">{en ? 'AI comps' : 'Đội hình AI'}</h2>
              {displayedComps.length === 0 && (
                <p className="px-3 py-4 text-body-sm text-[var(--text-muted)]">{en ? 'No comps in this tier.' : 'Chưa có đội hình ở hạng này.'}</p>
              )}
              {displayedComps.map((comp, index) => (
                <AiMetaCompRow key={`${comp.compSignature}-${index}`} comp={comp} index={resolverIndex} language={language} />
              ))}
              {filteredComps.length > displayedComps.length && !standalone && (
                <div className="flex justify-center pt-2">
                  <button type="button" onClick={() => setShowAll((prev) => !prev)} className={showMoreClass}>
                    <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    {en ? `View all ${filteredComps.length} AI comps` : `Xem đủ ${filteredComps.length} đội hình AI`}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <ol className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--border-subtle)] md:grid-cols-2">
                {displayedUnits.map((unit, unitIdx) => (
                  <li key={`${unit.rank}-${unit.rawId}-${unitIdx}`} className="flex items-center gap-3 bg-[var(--bg-page)] px-3 py-2">
                    <span className="w-6 shrink-0 text-right text-body-sm font-semibold tabular-nums text-[var(--text-muted)]">{unit.rank}</span>
                    <EntityTrigger type="unit" id={unit.characterId} ariaLabel={en ? unit.nameEn : unit.nameVi} className="shrink-0">
                      <ChampionIcon name={en ? unit.nameEn : unit.nameVi} cost={unit.cost} iconUrl={unit.iconUrl} starLevel={1} size="sm" showName={false} />
                    </EntityTrigger>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-body-sm font-semibold text-[var(--text-primary)]">{en ? unit.nameEn : unit.nameVi}</span>
                        <span className="flex shrink-0 items-center gap-2.5 text-caption tabular-nums text-[var(--text-secondary)]">
                          {hasExtraMetrics.avg && unit.avgPlacement !== null && (
                            <span title={en ? 'Average placement' : 'Hạng trung bình'} className={avgPlacementTone(unit.avgPlacement) === 'good' ? 'text-[var(--delta-good)]' : avgPlacementTone(unit.avgPlacement) === 'bad' ? 'text-[var(--delta-bad)]' : undefined}>
                              {en ? 'Avg' : 'Hạng TB'} {unit.avgPlacement.toFixed(2)}
                            </span>
                          )}
                          {hasExtraMetrics.top4 && unit.top4Rate !== null && (
                            <span title={en ? 'Top 4 rate' : 'Tỉ lệ Top 4'}>Top 4 {unit.top4Rate.toFixed(1)}%</span>
                          )}
                          {hasExtraMetrics.win && unit.winRate !== null && (
                            <span title={en ? 'Win rate' : 'Tỉ lệ thắng'}>{en ? 'Win' : 'Thắng'} {unit.winRate.toFixed(1)}%</span>
                          )}
                          {unit.importance !== null && (
                            <span title={parsed.metricLabel} className="font-semibold text-[var(--text-primary)]">
                              {formatImportance(unit.importance)}
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="h-1 flex-1 overflow-hidden rounded-full bg-[var(--bg-container)]">
                          <div className="h-full rounded-full bg-[var(--text-secondary)]" style={{ width: `${unit.normalizedScore}%` }} />
                        </div>
                        {unit.traitsVi.length > 0 && (
                          <span className="max-w-[140px] truncate text-caption text-[var(--text-muted)]">
                            {(en ? unit.traitsEn : unit.traitsVi).join(' · ')}
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>

              {parsed.units.length > defaultLimit && (
                <div className="flex justify-center">
                  <button type="button" onClick={() => setShowAll((prev) => !prev)} className={showMoreClass}>
                    {showAll ? (
                      <>
                        <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        {en ? `Show top ${defaultLimit}` : `Thu gọn Top ${defaultLimit}`}
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        {en ? `View all ${parsed.units.length} AI champions` : `Xem đủ Top ${parsed.units.length} tướng AI`}
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
};
