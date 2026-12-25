'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import { UnitStars, StarText } from '@/components/ui/UnitStars';
import { usePreferences } from '@/context/PreferencesContext';
import { ChampionIcon } from '@/components/ui/ChampionIcon';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { resolveItem } from '@/lib/items';
import { encodeFlexBoard } from '@/lib/flex/board-link';
import type { FlexCatalog } from '@/lib/flex/catalog';
import type { FlexBoard, FlexOptions, FlexPlan, FlexStage } from '@/lib/flex/solver';

function boardCount(board: FlexBoard) {
  const headcount = board.ids.length + ' tướng' + (board.ids.length === board.slots ? '' : ' (' + board.slots + ' ô)');
  return headcount + ' - ' + board.traitCount + ' tộc/hệ kích hoạt';
}

function Portraits({ catalog, board, showHolder }: { catalog: FlexCatalog; board: FlexBoard; showHolder?: string }) {
  return (
    <div className="flex-portraits flex min-w-0 items-start gap-1.5 overflow-x-auto pb-0.5">
      {board.ids.map((id) => {
        const unit = catalog.champions.find((entry) => entry.id === id);
        if (!unit) return null;
        return <EntityTrigger key={id} type="unit" id={id} focusable={Boolean(showHolder)} className="shrink-0">
          <ChampionIcon name={unit.name} cost={unit.cost} iconUrl={unit.icon} className="flex-face" size="sm"
            starLevel={board.stars[id] as 1 | 2 | 3 | 4} slotsRequired={unit.slots}
            isMainTank={board.tanks[0] === id} isCarry={(showHolder ?? board.carries[0]) === id} />
        </EntityTrigger>;
      })}
    </div>
  );
}

function stageTitle(stage: FlexStage) {
  if (stage.kind === 'opening') return 'Bàn mở khóa cấp ' + stage.board.level;
  if (stage.kind === 'tempo') return 'Bàn giữ máu cấp ' + stage.board.level;
  return 'Bàn chốt cấp ' + stage.board.level;
}

export function FlexResultRow({ plan, catalog, options }: { plan: FlexPlan; catalog: FlexCatalog; options: FlexOptions }) {
  const { language, t } = usePreferences();
  const [expanded, setExpanded] = useState(false);
  const { final, stages } = plan;
  const name = (id: string) => catalog.champions.find((unit) => unit.id === id)?.name ?? id;
  const smeech = name(catalog.smeechId);
  const carry = final.carries[0];
  const tank = final.tanks[0];
  const opening = stages.find((stage) => stage.kind === 'opening')?.board;
  const changesForm = opening && (opening.ids.length !== final.ids.length || opening.ids.some((id) => !final.ids.includes(id)));
  const ownsSmeech = options.unlocked.includes(catalog.smeechId);
  const fieldsSmeech = final.ids.includes(catalog.smeechId);
  const unusedEmblems = (options.emblems.ids?.length ?? options.emblems.count) > 0 && !plan.usesEmblems;
  const unusedCollab = options.collab.length > 0 && !plan.usesCollab;
  const [health, damage] = final.jazz === 4 ? [2, 1.75] : final.jazz === 3 ? [1.5, 1.5] : [1, 1];

  return (
    <details className="flex-plan" onToggle={(event) => setExpanded(event.currentTarget.open)}>
      <summary className="group grid min-w-0 cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-3 py-3 focus-visible:outline hover:bg-[var(--route-tint)] md:grid-cols-[minmax(10rem,15rem)_minmax(0,1fr)_auto] [&::-webkit-details-marker]:hidden">
        <div className="col-start-1 row-start-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 text-base font-bold">
            <span>{name(carry)} <UnitStars level={final.stars[carry]} label={final.stars[carry] + ' ' + t('station_star')} /></span>
            {final.jazz > 0 && <span className="text-xs text-[var(--text-primary)]">Jazz {final.jazz}</span>}
          </div>
          <p className="mt-0.5 text-xs tabular-nums text-[var(--text-secondary)]">{boardCount(final)}</p>
          {(unusedEmblems || unusedCollab || opening || (ownsSmeech && fieldsSmeech)) && (
            <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-caption text-[var(--text-secondary)]">
              {opening && <span>{fieldsSmeech ? 'Mở và dùng ' + smeech : 'Mở ' + smeech + (changesForm ? ' rồi xoay bàn' : ' · Giữ form')}</span>}
              {!opening && ownsSmeech && fieldsSmeech && <span>{smeech} đã mở</span>}
              {unusedEmblems && <span className="rounded-xs border border-[var(--border-subtle)] px-1">Không dùng ấn</span>}
              {unusedCollab && <span className="rounded-xs border border-[var(--border-subtle)] px-1">Không dùng Collab</span>}
            </div>
          )}
        </div>
        <div className="col-span-2 row-start-2 min-w-0 md:col-span-1 md:col-start-2 md:row-start-1"><Portraits catalog={catalog} board={final} /></div>
        <ChevronDown size={16} aria-hidden className="col-start-2 row-start-1 group-open:rotate-180 md:col-start-3" />
      </summary>
      {expanded && <div className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] px-3 text-sm">
        {stages.map((stage, index) => {
          const { board, transfer } = stage;
          const previous = stages[index - 1]?.board;
          const inUnits = previous ? board.ids.filter((id) => !previous.ids.includes(id)).map(name) : [];
          const outUnits = previous ? previous.ids.filter((id) => !board.ids.includes(id)).map(name) : [];
          const stageIds = new Set(board.traits.filter((trait) => trait.counted).map((trait) => trait.id));
          const previousIds = new Set(previous?.traits.filter((trait) => trait.counted).map((trait) => trait.id));
          const lost = previous ? catalog.traits.filter((trait) => previousIds.has(trait.id) && !stageIds.has(trait.id)).map((trait) => trait.name) : [];
          const gained = previous ? catalog.traits.filter((trait) => stageIds.has(trait.id) && !previousIds.has(trait.id)).map((trait) => trait.name) : [];
          const band = catalog.traits.find((trait) => trait.id === board.producerTraitId);
          const title = stageTitle(stage);
          const encoded = encodeFlexBoard(catalog, board, title);
          return <section key={stage.kind} className={stage.kind === 'final' ? 'space-y-2 py-3 bg-[var(--route-tint)] -mx-3 px-3' : 'space-y-2 py-3'}>
            <header className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-semibold">{title}</h3>
                <p className="text-xs tabular-nums text-[var(--text-secondary)]">{boardCount(board)}{board.jazz ? ' · Jazz ' + board.jazz : ''}</p>
              </div>
              <Link className="station-button station-secondary inline-flex items-center gap-1 rounded-md px-2.5 text-xs font-medium hover:border-[var(--border-strong)] focus-visible:outline"
                href={{ pathname: '/builder', query: { board: encoded } }}>Mở trong Xếp đội <ArrowUpRight size={14} aria-hidden /></Link>
            </header>
            {stage.kind !== 'final' && <Portraits catalog={catalog} board={board} showHolder={stage.holder} />}
            <div className="flex flex-wrap gap-1.5">
              {board.traits.map((hit) => {
                const trait = catalog.traits.find((entry) => entry.id === hit.id);
                if (!trait) return null;
                return <EntityTrigger key={hit.id} type="trait" id={hit.id} activeCount={hit.count} showOnTouch
                  className="rounded border border-[var(--border-subtle)] px-1.5 py-0.5 text-xs tabular-nums">
                  {trait.name} {trait.countingMode === 'stars' ? <StarText language={language} text={hit.count + '★ · mốc ' + hit.tier} /> : hit.tier}
                  {hit.id === catalog.collabId ? ' · chưa xác minh Jazz/Smeech' : !hit.counted ? ' · độc nhất' : ''}
                </EntityTrigger>;
              })}
            </div>
            {band && <p className="text-xs text-[var(--text-primary)]">{name(catalog.sonaId)} chọn {band.name} với Nhà Sản Xuất.</p>}
            <p className="text-xs text-[var(--text-secondary)]">
              {stage.kind === 'final' ? `Đồ sát thương cho ${name(stage.holder)}.` : `${name(stage.holder)} giữ đồ sát thương.`}
              {stage.kind === 'final' && (tank ? ` Đồ chống chịu cho ${name(tank)}.` : ' Bàn thiếu tank thuần.')}
            </p>
            {stage.kind === 'opening' && <p className="text-xs">Giữ bàn đến khi game xác nhận mở {smeech}{fieldsSmeech
              ? ', rồi làm mới cửa hàng để mua.' : changesForm ? ', rồi chuyển sang bàn chốt.' : '.'}</p>}
            {(inUnits.length > 0 || outUnits.length > 0) && <p className="text-xs">
              {outUnits.length > 0 && `Ra ${outUnits.join(', ')}. `}{inUnits.length > 0 && `Vào ${inUnits.join(', ')}.`}
            </p>}
            {transfer && <div className="space-y-1 text-xs">
              <p className="font-medium">Chuyển đồ từ {name(transfer.from)} sang {name(transfer.to)}</p>
              <ul className="flex flex-wrap gap-x-3 gap-y-1">
                {transfer.items.map((id) => {
                  const item = resolveItem(id);
                  return <li key={id}><EntityTrigger type="item" id={id} showOnTouch className="items-center gap-1">
                    <ItemIcon item={id} size={20} showTooltip={false} /> {item.name}
                  </EntityTrigger></li>;
                })}
              </ul>
              <p className="text-[var(--text-secondary)]">{transfer.keepsHolder
                ? `Gỡ đồ hoặc bán rồi đưa bản sao ${name(transfer.from)} vào để giữ mốc.` : `Bán ${name(transfer.from)} để lấy đồ khi ${name(transfer.to)} sẵn sàng.`}</p>
            </div>}
            {(lost.length > 0 || gained.length > 0) && <p className="text-xs text-[var(--text-secondary)]">
              {lost.length > 0 && `Mất ${lost.join(', ')}. `}{gained.length > 0 && `Thêm ${gained.join(', ')}.`}
            </p>}
            {board.emblems.length > 0 && <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)]">
              {board.emblems.map((placement) => {
                const emblem = catalog.emblems.find((entry) => entry.id === placement.id);
                return emblem && <li key={placement.holder + '/' + placement.id}>
                  <EntityTrigger type="item" id={emblem.id} showOnTouch className="items-center gap-1">
                    <ItemIcon item={emblem.id} name={emblem.name} iconUrl={emblem.iconUrl} size={20} showTooltip={false} />
                    {name(placement.holder)} cầm {emblem.name}
                  </EntityTrigger>
                </li>;
              })}
            </ul>}
          </section>;
        })}
        {(final.jazz > 0 || (plan.usesEmblems && !options.emblems.ids) || plan.prerequisites.length > 0)
          && <div className="space-y-1 py-2.5 text-xs text-[var(--text-secondary)]">
          {final.jazz > 0 && <p>Jazz cho cả đội +{final.traitCount * health}% Máu và +{final.traitCount * damage}% Khuếch Đại Sát Thương từ {final.traitCount} tộc/hệ đã xác minh.</p>}
          {plan.usesEmblems && !options.emblems.ids && <p>Cần kiếm đúng các ấn ghi ở từng bàn.</p>}
          {plan.prerequisites.length > 0 && <ul className="space-y-1">
            {plan.prerequisites.map((id) => <li key={id}>Cần mở {name(id)}. <StarText language={language} text={catalog.champions.find((unit) => unit.id === id)?.unlock ?? ''} /></li>)}
          </ul>}
        </div>}
      </div>}
    </details>
  );
}
