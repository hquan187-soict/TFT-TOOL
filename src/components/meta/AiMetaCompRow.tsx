'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, Copy, ExternalLink } from 'lucide-react';
import type { CompUnit, SupportedLanguage } from '@/types/tft';
import type { EntityResolverIndex } from '@/lib/adapters/entity-resolver';
import { buildCompBoardCode } from '@/lib/adapters/comp-board';
import type { AiMetaComp } from '@/lib/meta/ai-meta-insights';
import { CompUnitPortrait } from '@/components/comps/CompUnitPortrait';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { TierCrest } from '@/components/ui/TierCrest';
import { TraitBadge } from '@/components/ui/TraitBadge';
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
  const detailsId = useId();
  const [expanded, setExpanded] = useState(false);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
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
  const boardCode = buildCompBoardCode({
    core_units: portraits.filter((_, i) => units[i].isResolved),
    board_positioning: [],
  }, title, index);
  const itemHolders = units.filter((unit) => unit.role !== 'support' && unit.bisItems.length > 0);
  const copyLabel = en ? 'Copy Team Builder code' : 'Sao chép mã Xếp Cờ';
  const builderLabel = en ? 'Open in Team Builder' : 'Mở trong Xếp Cờ';
  const metrics = [
    { label: en ? 'Avg. Place' : 'Hạng TB', value: comp.avgPlacement.toFixed(2), color: 'text-secondary' },
    { label: en ? 'Top 4 Rate' : 'Tỉ lệ Top 4', value: `${comp.top4Rate}%`, color: 'text-on-surface' },
    { label: en ? 'Win Rate' : 'Tỉ lệ thắng', value: `${comp.winRate}%`, color: 'text-delta-good' },
    { label: en ? 'Boards' : 'Số bàn', value: comp.gamesCount.toLocaleString(en ? 'en-US' : 'vi-VN'), color: 'text-on-surface' },
  ];

  async function copyBoard() {
    try {
      await navigator.clipboard.writeText(boardCode);
      setCopyState('copied');
    } catch {
      setCopyState('error');
    }
  }

  return (
    <article className="min-w-0 bg-surface-lowest px-3 py-2.5 transition-colors hover:bg-surface-container">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
        <div className="flex min-w-0 basis-48 grow items-start gap-2">
          <TierCrest tier={comp.tier} size={30} />
          <div className="min-w-0 space-y-1">
            <h3 className="break-words font-headline text-[15px] font-bold leading-tight text-on-surface">{title}</h3>
            <div className="flex flex-wrap gap-1">
              {comp.coreTraits.slice(0, 3).map((trait) => (
                <TraitBadge key={trait.traitId} trait={{
                  trait_id: trait.traitId,
                  name: en ? trait.nameEn : trait.nameVi,
                  count: trait.numUnits,
                  icon_url: trait.iconUrl,
                  style: trait.isUnique ? 'unique' : TRAIT_STYLES[trait.style],
                }} />
              ))}
            </div>
          </div>
        </div>

        <div className="order-last flex min-w-0 basis-full flex-wrap items-start gap-y-1 xl:order-none xl:basis-auto xl:grow">
          {portraits.map((unit) => (
            <CompUnitPortrait key={unit.champion_id} unit={unit} index={index} language={language} showAllStars showCompItemsInTooltip />
          ))}
        </div>

        <dl className="grid shrink-0 grid-cols-4 gap-x-2.5 tabular-nums">
          {metrics.map((metric) => (
            <div className="text-right" key={metric.label}>
              <dt className="whitespace-nowrap text-[10px] font-semibold text-on-surface-muted">{metric.label}</dt>
              <dd className={`font-mono text-[13px] font-bold ${metric.color}`}>{metric.value}</dd>
            </div>
          ))}
        </dl>

        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          {boardCode && (
            <>
              <button type="button" onClick={() => void copyBoard()} title={copyLabel} aria-label={copyLabel}
                className="chamfer-sm inline-flex h-9 items-center gap-1.5 bg-primary px-2.5 text-xs font-semibold text-on-primary hover:opacity-90">
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                {copyState === 'copied' ? (en ? 'Copied' : 'Đã Chép') : (en ? 'Copy Code' : 'Copy Mã')}
              </button>
              <Link href={`/builder?code=${boardCode}`} prefetch={false} title={builderLabel} aria-label={builderLabel}
                className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-hairline bg-surface-low text-on-surface-muted hover:text-on-surface">
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <span role="status" className={copyState === 'error' ? 'max-w-20 text-xs text-delta-bad' : 'sr-only'}>
                {copyState === 'error' ? (en ? 'Copy failed' : 'Chép mã thất bại') : copyState === 'copied' ? (en ? 'Code copied' : 'Đã sao chép mã') : ''}
              </span>
            </>
          )}
          {itemHolders.length > 0 && (
            <button type="button" aria-expanded={expanded} aria-controls={detailsId}
              aria-label={en ? 'Recommended items' : 'Trang bị gợi ý'} onClick={() => setExpanded((value) => !value)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-hairline bg-surface-low text-on-surface-muted hover:text-on-surface">
              <ChevronDown className={`h-4 w-4 ${expanded ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {itemHolders.length > 0 && (
        <div id={detailsId} hidden={!expanded} className="mt-2 border-t border-hairline pt-2">
          <dl className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
            {itemHolders.map((holder) => (
              <div key={holder.characterId} className="flex flex-wrap items-center gap-1.5">
                <dt className="font-semibold text-on-surface">{en ? holder.nameEn : holder.nameVi}</dt>
                {holder.bisItems.map((item) => (
                  <dd key={item.itemId}>
                    <EntityTrigger id={item.itemId} type="item" className="items-center gap-1 rounded-sm border border-hairline px-1.5 py-0.5 text-on-surface-muted">
                      {en ? item.nameEn : item.nameVi}
                      {item.delta !== null && (
                        <span className={`font-mono tabular-nums ${item.delta <= 0 ? 'text-delta-good' : 'text-delta-bad'}`}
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
        </div>
      )}
    </article>
  );
}
