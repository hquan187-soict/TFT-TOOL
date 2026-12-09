'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { Check, Copy, ExternalLink } from 'lucide-react';
import type { CompLiveStats, CompUnit, SupportedLanguage } from '@/types/tft';
import type { EntityResolverIndex } from '@/lib/adapters/entity-resolver';
import { buildCompBoardCode } from '@/lib/adapters/comp-board';
import { encodeTeamPlannerCode } from '@/lib/adapters/team-planner-code';
import { ACTIVE_SET_ID } from '@/lib/config/set';
import type { AiMetaComp } from '@/lib/meta/ai-meta-insights';
import { getSet19UnitArt } from '@/lib/data/set19-unit-art';
import { CompRow } from '@/components/comps/CompRow';
import { CompUnitPortrait } from '@/components/comps/CompUnitPortrait';
import { aiPlaystyleLabel, CompLiveDetails, DifficultyBadge } from '@/components/comps/CompLiveDetails';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { iconButtonClass } from '@/components/ui/Button';
import { avgPlacementTone } from '@/components/ui/StatCell';
import { Toast } from '@/components/ui/Toast';
import { formatCount } from '@/lib/utils';
import type { TraitVisualStyle } from '@/components/ui/TraitIcon';

const TRAIT_STYLES: Partial<Record<number, TraitVisualStyle>> = {
  1: 'bronze', 2: 'silver', 3: 'gold', 4: 'prismatic', 5: 'prismatic',
};

export function AiMetaCompRow({ comp, index, language }: {
  comp: AiMetaComp;
  index: EntityResolverIndex;
  language: SupportedLanguage;
}) {
  const en = language === 'en';
  const panelId = useId();
  const [expanded, setExpanded] = useState(false);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  const title = en ? comp.nameEn : comp.name;
  const seenUnits = new Set<string>();
  const units = comp.coreUnits.filter((unit) => {
    if (seenUnits.has(unit.characterId)) return false;
    seenUnits.add(unit.characterId);
    return true;
  });
  const portraits: CompUnit[] = units.map((unit) => ({
    champion_id: unit.characterId,
    name: en ? unit.nameEn : unit.nameVi,
    icon_url: unit.iconUrl,
    cost: unit.cost,
    star_level: unit.starLevel,
    is_carry: unit.role === 'carry',
    is_main_tank: unit.role === 'tank',
    bis_items: unit.bisItems.map((item) => item.itemId),
  }));
  const resolvedPortraits = portraits.filter((_, i) => units[i].isResolved);
  const boardCode = buildCompBoardCode({
    core_units: resolvedPortraits,
    board_positioning: [],
  }, title, index);
  const teamPlannerCode = encodeTeamPlannerCode(resolvedPortraits, ACTIVE_SET_ID);
  const itemHolders = units.filter((unit) => unit.role !== 'support' && unit.bisItems.length > 0);
  const carry = units.find((unit) => unit.role === 'carry') ?? units[0];
  // Same shape as meta_comps.guide_notes.live so the homepage and AI Meta share one details block
  const live: CompLiveStats = {
    source: 'ai_live',
    placement_dist: comp.placementDist ?? undefined,
    avg_level: comp.avgLevel ?? undefined,
    avg_board_gold: comp.avgBoardGold ?? undefined,
    avg_elimination_stage: comp.eliminationStage,
    avg_damage_to_players: comp.avgDamage ?? undefined,
    three_star_rate: comp.threeStarRate ?? undefined,
    contested_rate: comp.contestedRate ?? undefined,
    difficulty: comp.difficulty ?? undefined,
    trend: comp.trend,
    best_augments: comp.bestAugments,
  };
  const copyLabel = teamPlannerCode
    ? en ? 'Copy Team Planner code' : 'Chép mã Team Planner'
    : en ? 'No team code for this patch yet' : 'Chưa có mã đội cho bản này';
  const builderLabel = en ? 'Open in Team Builder' : 'Mở trong Xếp đội';

  async function copyPlannerCode() {
    if (!teamPlannerCode) return;
    try {
      await navigator.clipboard.writeText(teamPlannerCode);
      setCopyState('copied');
    } catch {
      setCopyState('error');
    }
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setCopyState('idle'), 2400);
  }

  return (
    <>
      <CompRow
        tier={comp.tier}
        title={title}
        meta={comp.playstyle ? ['AI', aiPlaystyleLabel(comp.playstyle, language)] : ['AI']}
        badge={comp.difficulty ? <DifficultyBadge difficulty={comp.difficulty} language={language} /> : undefined}
        traits={comp.coreTraits.map((trait) => ({
          trait_id: trait.traitId,
          name: en ? trait.nameEn : trait.nameVi,
          count: trait.numUnits,
          icon_url: trait.iconUrl,
          style: trait.isUnique ? 'unique' : TRAIT_STYLES[trait.style],
        }))}
        units={portraits.map((unit) => (
          <CompUnitPortrait key={unit.champion_id} unit={unit} index={index} language={language} showAllStars showCompItemsInTooltip />
        ))}
        splashUrl={carry ? getSet19UnitArt(carry.characterId, 'background') : undefined}
        stats={[
          {
            label: en ? 'Avg place' : 'Hạng TB',
            value: comp.avgPlacement !== null ? comp.avgPlacement.toFixed(2) : null,
            tone: comp.avgPlacement !== null ? avgPlacementTone(comp.avgPlacement) : undefined,
          },
          {
            label: 'Top 4',
            value: comp.top4Rate !== null ? `${comp.top4Rate.toFixed(1)}%` : null,
          },
          {
            label: en ? 'Win' : 'Thắng',
            value: comp.winRate !== null ? `${comp.winRate.toFixed(1)}%` : null,
            extra: true,
          },
          {
            label: en ? 'Boards' : 'Số bàn',
            value: comp.gamesCount > 0 ? formatCount(comp.gamesCount, language) : null,
            extra: true,
          },
        ]}
        actions={
          <>
            <button
              type="button"
              onClick={() => void copyPlannerCode()}
              disabled={!teamPlannerCode}
              title={copyLabel}
              aria-label={copyLabel}
              className={iconButtonClass('disabled:opacity-40 disabled:cursor-not-allowed')}
            >
              {copyState === 'copied' ? (
                <Check className="h-4 w-4 text-[var(--delta-good)]" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
            {boardCode && (
              <Link href={`/builder?code=${boardCode}`} prefetch={false} title={builderLabel} aria-label={builderLabel} className={iconButtonClass()}>
                <ExternalLink className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            )}
          </>
        }
        expanded={expanded}
        onToggle={() => setExpanded((value) => !value)}
        panelId={panelId}
        language={language}
      >
        <div className="flex flex-col gap-3 border-t border-[var(--border-subtle)] px-4 py-3">
          <CompLiveDetails live={live} index={index} language={language} gamesCount={comp.gamesCount} />
          {itemHolders.length > 0 ? (
            <dl className="flex flex-wrap gap-x-5 gap-y-2 text-body-sm">
              {itemHolders.map((holder) => (
                <div key={holder.characterId} className="flex flex-wrap items-center gap-1.5">
                  <dt className="font-semibold text-[var(--text-primary)]">{en ? holder.nameEn : holder.nameVi}</dt>
                  {holder.bisItems.map((item) => (
                    <dd key={item.itemId}>
                      <EntityTrigger id={item.itemId} type="item" className="items-center gap-1 rounded-sm border border-[var(--border-subtle)] px-1.5 py-0.5 text-[var(--text-secondary)]">
                        {en ? item.nameEn : item.nameVi}
                        {item.delta !== null && (
                          <span className={`tabular-nums ${item.delta <= 0 ? 'text-[var(--delta-good)]' : 'text-[var(--delta-bad)]'}`}
                            title={en ? 'Average placement difference' : 'Chênh lệch hạng trung bình'}>
                            {item.delta > 0 ? '+' : ''}{item.delta.toFixed(2)}
                          </span>
                        )}
                      </EntityTrigger>
                    </dd>
                  ))}
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-body-sm text-[var(--text-muted)]">
              {en ? 'No item data for this comp yet.' : 'Chưa có dữ liệu trang bị cho đội hình này.'}
            </p>
          )}
        </div>
      </CompRow>

      <Toast open={copyState !== 'idle'}>
        {copyState === 'copied' ? (
          <>
            <Check className="h-4 w-4 shrink-0 text-[var(--delta-good)]" strokeWidth={1.75} aria-hidden="true" />
            <span>{en ? 'Copied! Paste into the in-game Team Planner' : 'Đã chép mã đội! Dán vào Team Planner trong game'}</span>
            <code className="truncate rounded-sm bg-[var(--bg-slot)] px-1.5 py-0.5 font-mono text-caption text-[var(--text-secondary)]">
              {teamPlannerCode}
            </code>
          </>
        ) : (
          <span className="text-[var(--delta-bad)]">{en ? 'Copy failed' : 'Chép mã thất bại'}</span>
        )}
      </Toast>
    </>
  );
}
