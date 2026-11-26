'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Cpu,
  Database,
  Layers,
  RefreshCw,
  Shield,
  Sparkles,
  Swords,
} from 'lucide-react';
import { StaticEntity } from '@/types/tft';
import { ChampionIcon } from '@/components/ui/ChampionIcon';
import {
  AiMetaComp,
  fetchTftMetaRow,
  parseAndResolveTftMeta,
  ParsedTftMetaPayload,
  TftMetaRow,
} from '@/lib/meta/ai-meta-insights';

export interface AiMetaInsightsPanelProps {
  staticEntities?: StaticEntity[];
  activeSetId?: string;
  initialRow?: TftMetaRow | null;
  defaultLimit?: number;
  standalone?: boolean;
}

type PanelTab = 'comps' | 'champions';
type TierFilter = 'ALL' | 'S' | 'A' | 'B';

function formatIsoVi(iso: string | null): string {
  if (!iso) return 'Chưa rõ';
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return iso;
  const d = new Date(ms);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${hh}:${mm} · ${dd}/${mo}/${yyyy}`;
}

function formatImportance(val: number | null): string {
  if (val === null) return '--';
  if (Math.abs(val) >= 100) return val.toFixed(0);
  if (Math.abs(val) >= 10) return val.toFixed(1);
  if (Math.abs(val) >= 1) return val.toFixed(2);
  return val.toFixed(4);
}

function tierBadgeClass(tier: AiMetaComp['tier']): string {
  switch (tier) {
    case 'S':
      return 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-500/45';
    case 'A':
      return 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/40';
    case 'B':
      return 'bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-500/40';
    default:
      return 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-subtle)]';
  }
}

export const AiMetaInsightsPanel: React.FC<AiMetaInsightsPanelProps> = ({
  staticEntities = [],
  activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19',
  initialRow = null,
  defaultLimit = 10,
  standalone = false,
}) => {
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
    } else if (result.row) {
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

  return (
    <section
      aria-label="Phân tích Meta AI từ Supabase"
      className="surface-card overflow-hidden"
    >
      {/* ── Compact Telemetry Header ── */}
      <div className="px-4 py-2.5 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-[6px] bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center shrink-0">
            <Cpu className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          </div>
          <h2 className="text-sm font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
            AI Meta Insights · {hasComps ? 'Đội Hình & Tướng Leo Rank' : 'Top Tướng Leo Rank'}
          </h2>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-semibold text-emerald-400 whitespace-nowrap">
            <Database className="w-2.5 h-2.5" />
            Supabase Live · tft_meta #1
          </span>
          {parsed?.server && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-[5px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[10px] font-semibold text-[var(--text-secondary)] whitespace-nowrap">
              {parsed.server}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] tabular-nums shrink-0">
          {parsed?.updatedAt && (
            <span className="whitespace-nowrap">
              Cập nhật:{' '}
              <strong className="text-[var(--text-secondary)] font-semibold">
                {formatIsoVi(parsed.updatedAt)}
              </strong>
            </span>
          )}
          {!standalone && (
            <Link
              href="/ai-meta"
              className="px-2 py-1 rounded-[6px] bg-[var(--bg-slot)] hover:bg-[var(--accent-subtle)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors whitespace-nowrap"
            >
              Xem toàn trang
            </Link>
          )}
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={isLoading}
            title="Tải lại dữ liệu từ Supabase"
            className="h-7 px-2 rounded-[6px] bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline font-semibold">Làm mới</span>
          </button>
        </div>
      </div>

      {/* ── Body States ── */}
      {isLoading && !parsed ? (
        <div className="p-3 grid grid-cols-1 md:grid-cols-2 gap-2 animate-pulse">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-16 rounded-[8px] bg-[var(--bg-slot)] border border-[var(--border-subtle)]"
            />
          ))}
        </div>
      ) : error && !parsed ? (
        <div className="px-4 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-rose-400">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-[var(--text-primary)]">
                Không thể tải dữ liệu AI Meta từ Supabase
              </div>
              <div className="text-[var(--text-muted)] mt-0.5">{error}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadData()}
            className="px-3 py-1.5 rounded-[6px] bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)]"
          >
            Thử lại
          </button>
        </div>
      ) : parsed && parsed.units.length === 0 && parsed.metaComps.length === 0 ? (
        <div className="px-4 py-6 text-xs text-[var(--text-muted)] text-center">
          Bảng <code className="text-[var(--text-primary)]">tft_meta</code> (id = 1) hiện chưa có dữ liệu AI Meta để hiển thị.
        </div>
      ) : parsed ? (
        <div className="p-3 space-y-3">
          {/* Sub-meta strip + Model Metrics */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)] px-1 tabular-nums">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <Activity className="w-3 h-3 text-[var(--accent-primary)]" />
                <span>
                  Mô hình:{' '}
                  <strong className="text-[var(--text-secondary)]">
                    {parsed.modelName}
                  </strong>
                </span>
              </span>
              {parsed.patch && (
                <span>
                  Bản vá:{' '}
                  <strong className="text-[var(--text-secondary)]">
                    {parsed.patch}
                  </strong>
                </span>
              )}
              {parsed.sampleMatches !== null && (
                <span>
                  Mẫu:{' '}
                  <strong className="text-[var(--text-secondary)]">
                    {parsed.sampleMatches.toLocaleString('vi-VN')} trận
                  </strong>
                </span>
              )}
              {parsed.modelMetrics?.top4RocAuc !== null &&
                parsed.modelMetrics?.top4RocAuc !== undefined && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] font-mono text-[10px]">
                    <span>AUC</span>
                    <strong className="text-emerald-400">
                      {parsed.modelMetrics.top4RocAuc.toFixed(4)}
                    </strong>
                    {parsed.modelMetrics.placementMae !== null && (
                      <>
                        <span className="text-[var(--border-subtle)]">|</span>
                        <span>MAE</span>
                        <strong className="text-[var(--accent-primary)]">
                          {parsed.modelMetrics.placementMae.toFixed(2)}
                        </strong>
                      </>
                    )}
                  </span>
                )}
            </div>

            {/* Tab Switcher + Tier Filters */}
            {hasComps && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-[7px] bg-[var(--bg-slot)] p-0.5 border border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => setActiveTab('comps')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[5px] text-[11px] font-semibold transition-colors ${
                      effectiveTab === 'comps'
                        ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Layers className="w-3 h-3" />
                    <span>Đội hình AI ({parsed.metaComps.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('champions')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[5px] text-[11px] font-semibold transition-colors ${
                      effectiveTab === 'champions'
                        ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Top Tướng ({parsed.units.length})</span>
                  </button>
                </div>

                {effectiveTab === 'comps' && (
                  <div className="inline-flex items-center gap-1">
                    {(['ALL', 'S', 'A', 'B'] as TierFilter[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTierFilter(t)}
                        className={`px-2 py-0.5 rounded-[5px] text-[10px] font-bold border transition-colors ${
                          tierFilter === t
                            ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)]'
                            : 'bg-[var(--bg-slot)] text-[var(--text-muted)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {t === 'ALL' ? 'Tất cả' : `Tier ${t}`}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── TAB 1: META COMPS (CLUSTERING + BiS DELTA) ── */}
          {effectiveTab === 'comps' ? (
            <div className="space-y-2.5">
          {displayedComps.map((comp, compIdx) => {
            const keyHolders = comp.coreUnits
              .filter((u) => u.bisItems.length > 0 && (u.role === 'carry' || u.role === 'tank'))
              .slice(0, 3);

            return (
              <article
                key={`${comp.compSignature}-${compIdx}`}
                className="rounded-[9px] bg-[var(--bg-slot)]/75 hover:bg-[var(--bg-elevated)]/80 border border-[var(--border-subtle)] p-3 space-y-2.5 transition-colors"
              >
                    {/* Comp Header Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-[6px] border flex items-center justify-center text-xs font-black shrink-0 ${tierBadgeClass(
                            comp.tier
                          )}`}
                        >
                          {comp.tier}
                        </span>
                        <h3 className="text-sm font-bold text-[var(--text-primary)] truncate">
                          {comp.name}
                        </h3>
                        <div className="flex flex-wrap items-center gap-1">
                          {comp.coreTraits.slice(0, 4).map((tr) => (
                            <span
                              key={tr.traitId}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[5px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[10px] font-semibold text-[var(--text-secondary)]"
                            >
                              <span className="text-[var(--accent-primary)] font-mono">
                                {tr.numUnits}
                              </span>
                              <span>{tr.nameVi}</span>
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Comp KPI Strip */}
                      <div className="flex items-center gap-2.5 text-[11px] font-mono tabular-nums shrink-0">
                        <span
                          className="text-[var(--text-primary)] font-bold"
                          title="Hạng trung bình thực tế"
                        >
                          Avg {comp.avgPlacement.toFixed(2)}
                        </span>
                        <span
                          className="text-emerald-400 font-semibold"
                          title="Tỷ lệ vào Top 4"
                        >
                          T4 {comp.top4Rate}%
                        </span>
                        <span
                          className="text-amber-400 font-semibold"
                          title="Tỷ lệ Top 1"
                        >
                          W {comp.winRate}%
                        </span>
                        <span className="text-[var(--text-muted)]">
                          {comp.gamesCount} trận
                        </span>
                      </div>
                    </div>

                    {/* Core 8–9 Champions Row */}
                    <div className="flex flex-wrap items-start gap-2 pt-1">
                      {comp.coreUnits.map((unit) => {
                        const isThreeStarTarget = (unit.threeStarRate ?? 0) >= 35;
                        return (
                          <div
                            key={unit.characterId}
                            className="flex flex-col items-center gap-0.5 w-[52px]"
                            title={`${unit.nameVi} · Xuất hiện ${unit.playRateInComp ?? '--'}% · TB ${unit.avgStar ?? '--'}★`}
                          >
                            <div className="relative">
                              <ChampionIcon
                                name={unit.nameVi}
                                cost={unit.cost}
                                iconUrl={unit.iconUrl}
                                starLevel={isThreeStarTarget ? 3 : 2}
                                size="sm"
                                showName={false}
                              />
                              {unit.role === 'carry' && (
                                <span
                                  className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-amber-500 text-black flex items-center justify-center shadow"
                                  title="Chủ lực (Carry)"
                                >
                                  <Swords className="w-2.5 h-2.5" />
                                </span>
                              )}
                              {unit.role === 'tank' && (
                                <span
                                  className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-sky-500 text-black flex items-center justify-center shadow"
                                  title="Chống chịu (Tank)"
                                >
                                  <Shield className="w-2.5 h-2.5" />
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-[var(--text-secondary)] truncate w-full text-center leading-tight">
                              {unit.nameVi}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* BiS Items Row for Carries & Main Tank */}
                    {keyHolders.length > 0 && (
                      <div className="pt-2 border-t border-[var(--border-subtle)]/70 flex flex-wrap gap-2">
                        {keyHolders.map((holder) => (
                          <div
                            key={`${comp.compSignature}-${holder.characterId}`}
                            className="inline-flex flex-wrap items-center gap-1.5 px-2 py-1 rounded-[6px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[10px]"
                          >
                            <span className="font-bold text-[var(--text-primary)]">
                              {holder.nameVi}
                            </span>
                            <span className="uppercase text-[9px] font-semibold px-1 py-0.2 rounded bg-[var(--bg-slot)] text-[var(--text-muted)]">
                              {holder.role}
                            </span>
                            <span className="text-[var(--border-subtle)]">·</span>
                            <div className="flex flex-wrap items-center gap-1">
                              {holder.bisItems.map((it) => (
                                <span
                                  key={it.itemId}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                                  title={`${it.nameVi} · Avg ${it.avgPlacement ?? '--'} (${it.games ?? 0} trận)`}
                                >
                                  {it.iconUrl && (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={it.iconUrl}
                                      alt={it.nameVi}
                                      className="w-3.5 h-3.5 rounded-[3px] object-cover"
                                    />
                                  )}
                                  <span>{it.nameVi}</span>
                                  {it.delta !== null && (
                                    <strong
                                      className={`font-mono ${
                                        it.delta <= 0
                                          ? 'text-emerald-400'
                                          : 'text-rose-400'
                                      }`}
                                    >
                                      {it.delta > 0 ? `+${it.delta.toFixed(2)}` : it.delta.toFixed(2)}
                                    </strong>
                                  )}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}

              {filteredComps.length > displayedComps.length && !standalone && (
                <div className="pt-1 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setShowAll((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[7px] bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    <ChevronDown className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    <span>Xem đủ {filteredComps.length} đội hình AI</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* ── TAB 2: TOP CHAMPIONS (SHAP IMPACT) ── */
            <div className="space-y-2.5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                {displayedUnits.map((unit, unitIdx) => (
                  <div
                    key={`${unit.rank}-${unit.rawId}-${unitIdx}`}
                    className="flex items-center gap-3 px-3 py-2 rounded-[8px] bg-[var(--bg-slot)]/70 hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] transition-colors"
                  >
                    <div
                      className={`w-7 h-7 rounded-[6px] flex items-center justify-center text-xs font-mono font-bold tabular-nums shrink-0 border ${
                        unit.rank <= 3
                          ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)]'
                          : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                      }`}
                    >
                      #{unit.rank}
                    </div>

                    <div className="shrink-0 -mt-3">
                      <ChampionIcon
                        name={unit.nameVi}
                        cost={unit.cost}
                        iconUrl={unit.iconUrl}
                        starLevel={1}
                        size="sm"
                        showName={false}
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-[13px] font-bold text-[var(--text-primary)] truncate">
                            {unit.nameVi}
                          </span>
                          <span className="hidden sm:inline text-[10px] font-mono text-[var(--text-muted)] truncate">
                            {unit.characterId}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums shrink-0">
                          {hasExtraMetrics.top4 && unit.top4Rate !== null && (
                            <span
                              className="text-emerald-400 font-semibold"
                              title="Tỷ lệ vào Top 4"
                            >
                              T4 {unit.top4Rate}%
                            </span>
                          )}
                          {hasExtraMetrics.avg && unit.avgPlacement !== null && (
                            <span
                              className="text-[var(--text-secondary)] font-semibold"
                              title="Hạng trung bình"
                            >
                              Avg {unit.avgPlacement}
                            </span>
                          )}
                          {hasExtraMetrics.win && unit.winRate !== null && (
                            <span
                              className="text-amber-400 font-semibold"
                              title="Tỷ lệ Top 1"
                            >
                              W {unit.winRate}%
                            </span>
                          )}
                          {unit.importance !== null && (
                            <span
                              className="px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--accent-primary)] font-bold"
                              title={parsed.metricLabel}
                            >
                              {formatImportance(unit.importance)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 rounded-full bg-[var(--bg-surface)] overflow-hidden border border-[var(--border-subtle)]">
                          <div
                            className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                            style={{ width: `${unit.normalizedScore}%` }}
                          />
                        </div>
                        {unit.traitsVi.length > 0 && (
                          <span className="text-[10px] text-[var(--text-muted)] truncate max-w-[140px]">
                            {unit.traitsVi.join(' · ')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {parsed.units.length > defaultLimit && (
                <div className="pt-1 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setShowAll((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[7px] bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    {showAll ? (
                      <>
                        <ChevronUp className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                        <span>Thu gọn Top {defaultLimit}</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                        <span>Xem đủ Top {parsed.units.length} tướng AI</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
};
