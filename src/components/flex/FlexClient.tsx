'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Plus, Search, X } from 'lucide-react';
import { CollabPoolPicker, foldChampionSearch } from '@/components/collab/CollabPoolPicker';
import { ChampionIcon } from '@/components/ui/ChampionIcon';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { usePreferences } from '@/context/PreferencesContext';
import { StarText } from '@/components/ui/UnitStars';
import { buttonClass } from '@/components/ui/Button';
import { FlexResultRow } from './FlexResultRow';
import type { StaticEntity } from '@/types/tft';
import type { FlexCatalog } from '@/lib/flex/catalog';
import type { FlexOptions, FlexPlan, findFlexBoards } from '@/lib/flex/solver';

const panel = 'station-paper';
const button = buttonClass({ size: 'sm' });
const switchClass = [
  'relative grid h-[44px] w-[44px] shrink-0 cursor-pointer appearance-none place-items-center rounded-none',
  'before:h-5 before:w-9 before:rounded-full before:bg-[var(--border-strong)] before:transition-colors checked:before:bg-[var(--text-primary)]',
  'after:absolute after:left-[6px] after:h-4 after:w-4 after:rounded-full after:bg-[var(--bg-page)] after:transition-transform checked:after:translate-x-4',
].join(' ');
const disclosure = 'group flex min-h-9 cursor-pointer list-none items-center justify-between gap-2 rounded-sm px-2 text-sm font-semibold hover:bg-[var(--bg-elevated)] focus-visible:outline [&::-webkit-details-marker]:hidden';
const initial: FlexOptions = {
  level: 9, goals: { smeech: true, jazz: false }, collab: [], emblems: { count: 0 },
  unlocked: [], stars: {}, include: [], exclude: [],
};
const goals = initial.goals!;
const levels = [8, 9, 10] as const;
const starCounts = [1, 2, 3, 4] as const;
const maxEmblems = 6;
type Result = ReturnType<typeof findFlexBoards>;
type ResultState = { data: Result; options: FlexOptions };
type WorkerMessage = { result?: Result; error?: boolean };
type Group = 'all' | 'emblems' | 'collab' | 'both' | 'neither';

function toggle(values: string[], id: string) {
  return values.includes(id) ? values.filter((entry) => entry !== id) : [...values, id];
}

function groupOf(plan: FlexPlan): Group {
  if (plan.usesEmblems && plan.usesCollab) return 'both';
  if (plan.usesEmblems) return 'emblems';
  return plan.usesCollab ? 'collab' : 'neither';
}

function groupsFor(options: FlexOptions): { id: Group; label: string }[] {
  const emblems = (options.emblems.ids?.length ?? options.emblems.count) > 0;
  const collab = options.collab.length > 0;
  const groups: { id: Group; label: string }[] = [{ id: 'all', label: 'Tất cả' }];
  if (emblems) groups.push({ id: 'emblems', label: collab ? 'Chỉ dùng ấn' : 'Dùng ấn' });
  if (collab) groups.push({ id: 'collab', label: emblems ? 'Chỉ dùng Collab' : 'Dùng Collab' });
  if (emblems && collab) groups.push({ id: 'both', label: 'Dùng cả ấn lẫn Collab' });
  if (emblems || collab) groups.push({ id: 'neither', label: emblems && collab ? 'Không dùng cả hai' : emblems ? 'Không dùng ấn' : 'Không dùng Collab' });
  return groups;
}

export function FlexClient({ catalog, setId }: { catalog: FlexCatalog; setId: string }) {
  const { language, t } = usePreferences();
  const [options, setOptions] = useState(initial);
  const [collabEnabled, setCollabEnabled] = useState(false);
  const [pool, setPool] = useState<string[]>([]);
  const [emblemMode, setEmblemMode] = useState<'exact' | 'count'>('exact');
  const [emblemCount, setEmblemCount] = useState(0);
  const [emblems, setEmblems] = useState<string[]>([]);
  const [pickedEmblem, setPickedEmblem] = useState('');
  const [pickedChampion, setPickedChampion] = useState('');
  const [championSearch, setChampionSearch] = useState('');
  const [costFilter, setCostFilter] = useState('');
  const [traitFilter, setTraitFilter] = useState('');
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(false);
  const [result, setResult] = useState<ResultState>();
  const [group, setGroup] = useState<Group>('all');
  const worker = useRef<Worker | null>(null);

  const picker = useMemo<StaticEntity[]>(() => catalog.champions.map((unit) => ({
    id: unit.id, set_id: setId, entity_type: 'champion', name: unit.name, name_en: unit.nameEn,
    icon_url: unit.icon, cost: unit.cost, traits: unit.traits, stats: {},
    mechanics: unit.locked
      ? { type: 'unlockable', isLocked: true, unlockCategory: unit.unlockCategory, unlockConditionVi: unit.unlock }
      : { type: 'standard' },
  })), [catalog, setId]);
  const sona = picker.find((unit) => unit.id === catalog.sonaId);
  const championById = new Map(catalog.champions.map((unit) => [unit.id, unit]));
  const activeChampion = championById.get(pickedChampion);
  const emblemById = new Map(catalog.emblems.map((emblem) => [emblem.id, emblem]));
  const activeEmblem = emblemById.get(pickedEmblem);
  const roster = useMemo(() => {
    const query = foldChampionSearch(championSearch);
    return catalog.champions.filter((unit) =>
      (!query || foldChampionSearch(unit.name).includes(query) || foldChampionSearch(unit.nameEn).includes(query))
      && (!costFilter || unit.cost === Number(costFilter)) && (!traitFilter || unit.traits.includes(traitFilter)))
      .sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name, 'vi'));
  }, [catalog, championSearch, costFilter, traitFilter]);
  const traitOptions = useMemo(() => [
    { value: '', label: 'Mọi tộc/hệ' },
    ...catalog.traits.filter((trait) => catalog.champions.some((unit) => unit.traits.includes(trait.id)))
      .map((trait) => ({ value: trait.id, label: trait.name })).sort((a, b) => a.label.localeCompare(b.label, 'vi')),
  ], [catalog]);
  const costOptions = useMemo(() => [
    { value: '', label: 'Mọi giá' },
    ...[...new Set(catalog.champions.map((unit) => unit.cost))].sort((a, b) => a - b)
      .map((cost) => ({ value: String(cost), label: cost + ' vàng' })),
  ], [catalog]);

  useEffect(() => {
    const fromUrl = new Set(new URLSearchParams(window.location.search).get('units')?.slice(0, 512).toLowerCase().split(',') ?? []);
    const incoming = catalog.champions.filter((unit) => unit.collabEligible && fromUrl.has(unit.id.toLowerCase())).slice(0, 6).map((unit) => unit.id);
    if (incoming.length) {
      setPool(incoming);
      setCollabEnabled(true);
    }
    return () => worker.current?.terminate();
  }, [catalog]);

  function cancel() {
    worker.current?.terminate();
    worker.current = null;
    setSearching(false);
  }

  function invalidate() {
    cancel();
    setResult(undefined);
    setError(false);
  }

  function change(patch: Partial<FlexOptions>) {
    invalidate();
    setOptions((current) => ({ ...current, ...patch }));
  }

  function changePool(next: string[]) {
    invalidate();
    setPool(next.slice(0, 6));
  }

  function search() {
    invalidate();
    setGroup('all');
    const active: FlexOptions = {
      ...options,
      collab: collabEnabled ? pool : [],
      emblems: emblemMode === 'count' ? { count: emblemCount } : { count: emblems.length, ids: emblems },
    };
    try {
      const current = new Worker(new URL('../../lib/flex/flex.worker.ts', import.meta.url));
      worker.current = current;
      setSearching(true);
      current.onmessage = ({ data }: MessageEvent<WorkerMessage>) => {
        if (worker.current !== current) return;
        if (data.result) setResult({ data: data.result, options: active });
        if (data.error) setError(true);
        cancel();
      };
      current.onerror = () => { if (worker.current === current) { setError(true); cancel(); } };
      current.postMessage({ catalog, options: active });
    } catch {
      cancel();
      setError(true);
    }
  }

  const allPlans = result?.data.plans ?? [];
  const plans = group === 'all' ? allPlans : allPlans.filter((plan) => groupOf(plan) === group);
  const groups = result ? groupsFor(result.options) : [];
  const { smeech, jazz } = options.goals ?? goals;
  const smeechName = championById.get(catalog.smeechId)?.name;
  const jazzName = catalog.traits.find((trait) => trait.id === catalog.jazzId)?.name;
  const selectedCount = emblemMode === 'exact' ? emblems.length : emblemCount;

  return (
    <div className="station-tools flex-planner space-y-3">
      <div className={panel + ' divide-y divide-[var(--border-subtle)] px-3'}>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 py-3">
          <div role="group" aria-label="Cấp độ" className="station-segment flex">
            {levels.map((level) => <button type="button" className={button} key={level} aria-pressed={options.level === level}
              onClick={() => change({ level })}>Cấp {level}</button>)}
          </div>
          <div role="group" aria-label="Mục tiêu" className="flex flex-wrap gap-1">
            {smeechName && <button type="button" className={button} aria-pressed={smeech} onClick={() => change({ goals: { smeech: !smeech, jazz } })}>Mở {smeechName}</button>}
            {jazzName && <button type="button" className={button} aria-pressed={jazz} onClick={() => change({ goals: { smeech, jazz: !jazz } })}>Đánh {jazzName}</button>}
          </div>
          {!smeech && !jazz && <span className="text-xs text-[var(--text-secondary)]">Ưu tiên nhiều tộc/hệ</span>}
        </div>

        <details open className="py-1">
          <summary className={disclosure}>
            <span>Ấn <span className="ml-1 text-xs font-normal tabular-nums text-[var(--text-secondary)]">{selectedCount}/{maxEmblems}</span></span>
            <ChevronDown size={15} className="group-open:rotate-180" aria-hidden />
          </summary>
          <div className="space-y-2 px-2 pb-2 pt-1">
            <div role="group" aria-label="Cách nhập ấn" className="flex flex-wrap items-center gap-1">
              <button type="button" className={button} aria-pressed={emblemMode === 'exact'} onClick={() => { invalidate(); setEmblemMode('exact'); }}>Chọn icon</button>
              <button type="button" className={button} aria-pressed={emblemMode === 'count'} onClick={() => { invalidate(); setEmblemMode('count'); }}>Chưa biết loại</button>
              {emblemMode === 'count' && <CustomSelect ariaLabel="Số ấn" fixedWidthClass="w-24" value={String(emblemCount)}
                onChange={(value) => { invalidate(); setEmblemCount(Number(value)); }}
                options={Array.from({ length: maxEmblems + 1 }, (_, count) => ({ value: String(count), label: count + ' ấn' }))} />}
            </div>
            {emblemMode === 'exact' && <>
              <div role="group" aria-label="Chọn ấn bằng biểu tượng" className="flex flex-wrap gap-1">
                {catalog.emblems.map((emblem) => (
                  <EntityTrigger key={emblem.id} type="item" id={emblem.id} focusable={false} showOnTouch>
                    <button type="button" aria-label={emblem.name} title={emblem.name} aria-pressed={pickedEmblem === emblem.id}
                      className={button + ' h-10 w-10 !p-0'} onClick={() => setPickedEmblem(emblem.id)}>
                      <ItemIcon item={emblem.id} name={emblem.name} iconUrl={emblem.iconUrl} size={32} showTooltip={false} />
                    </button>
                  </EntityTrigger>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" className={button} disabled={!activeEmblem || emblems.length >= maxEmblems}
                  onClick={() => { if (activeEmblem) { invalidate(); setEmblems([...emblems, activeEmblem.id]); } }}>
                  <Plus size={15} aria-hidden /> Thêm ấn
                </button>
                <span className="text-xs text-[var(--text-secondary)]">{activeEmblem?.name}</span>
              </div>
              {emblems.length > 0 && <ul aria-label="Ấn đã thêm" className="flex flex-wrap gap-1">
                {emblems.map((id, index) => {
                  const emblem = emblemById.get(id)!;
                  return <li key={id + '/' + index}><EntityTrigger type="item" id={id} focusable={false} showOnTouch>
                    <button type="button" className={button + ' px-1.5'} aria-label={'Bỏ ' + emblem.name} title={'Bỏ ' + emblem.name}
                      onClick={() => { invalidate(); setEmblems(emblems.filter((_, slot) => slot !== index)); }}>
                      <ItemIcon item={id} name={emblem.name} iconUrl={emblem.iconUrl} size={23} showTooltip={false} />
                      <X size={13} aria-hidden />
                    </button>
                  </EntityTrigger></li>;
                })}
              </ul>}
            </>}
          </div>
        </details>

        {sona && <div className="py-2">
          <label className="inline-flex min-h-[var(--target)] items-center gap-2 px-2 text-sm font-semibold">
            <input type="checkbox" role="switch" className={switchClass} checked={collabEnabled} onChange={(event) => { invalidate(); setCollabEnabled(event.target.checked); }} />
            Nhập pool Collab {collabEnabled && <span className="text-xs font-normal tabular-nums text-[var(--text-secondary)]">{pool.length}/6</span>}
          </label>
          {collabEnabled && <CollabPoolPicker champions={picker} sonaChampion={sona} selectedIds={pool}
            onToggleUnit={(id) => changePool(toggle(pool, id))} onRemoveUnit={(id) => changePool(pool.filter((entry) => entry !== id))}
            onApplyPreset={changePool} onReset={() => changePool([])} />}
        </div>}

        <div className="py-1">
          <details open>
            <summary className={disclosure}>
              <span>Chọn tướng {activeChampion && <span className="ml-1 font-normal text-[var(--text-secondary)]">{activeChampion.name}</span>}</span>
              <ChevronDown size={15} className="group-open:rotate-180" aria-hidden />
            </summary>
            <div className="space-y-2 px-2 pb-2 pt-1">
              <div className="flex flex-wrap gap-1.5">
                <label className="relative min-w-[10rem] flex-1">
                  <Search size={15} aria-hidden className="pointer-events-none absolute left-2 top-2.5 text-[var(--text-muted)]" />
                  <input type="search" aria-label="Tìm tên tướng" placeholder="Tìm tên tướng" value={championSearch}
                    onChange={(event) => setChampionSearch(event.target.value)}
                    className="h-9 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-slot)] pl-7 pr-2 text-sm focus-visible:outline" />
                </label>
                <CustomSelect ariaLabel="Lọc giá tướng" value={costFilter} onChange={setCostFilter} options={costOptions} fixedWidthClass="w-24" size="md" />
                <CustomSelect ariaLabel="Lọc tộc/hệ của tướng" value={traitFilter} onChange={setTraitFilter} options={traitOptions} fixedWidthClass="w-40" size="md" />
              </div>
              <div role="group" aria-label="Tướng khớp bộ lọc" className="grid max-h-52 grid-cols-[repeat(auto-fill,minmax(max(86px,5.5rem),1fr))] gap-1.5 overflow-y-auto p-1">
                {roster.map((unit) => <EntityTrigger key={unit.id} type="unit" id={unit.id} focusable={false} showOnTouch>
                  <button type="button" aria-label={unit.name + ', ' + unit.cost + ' vàng'} aria-pressed={pickedChampion === unit.id || options.include.includes(unit.id)}
                    className={button + ' w-full h-full !p-1'}
                    onClick={() => {
                      if (pickedChampion !== unit.id && !options.include.includes(unit.id)) {
                        change({
                          include: [...options.include, unit.id],
                          exclude: options.exclude.filter((id) => id !== unit.id),
                        });
                      }
                      setPickedChampion(unit.id);
                    }}>
                    <ChampionIcon name={unit.name} cost={unit.cost} iconUrl={unit.icon} size="sm" starLevel={1} isLocked={unit.locked}
                      slotsRequired={unit.slots} className="[&>div:first-child]:hidden flex-face" />
                  </button>
                </EntityTrigger>)}
              </div>
              {!roster.length && <p className="text-sm text-[var(--text-secondary)]">Không tìm thấy tướng theo bộ lọc.</p>}
              {activeChampion && <div className="flex flex-wrap items-center gap-1.5">
                <button type="button" className={button} aria-pressed={options.include.includes(pickedChampion)}
                  onClick={() => change({ include: toggle(options.include, pickedChampion), exclude: options.exclude.filter((id) => id !== pickedChampion) })}>Phải có</button>
                <button type="button" className={button} aria-pressed={options.exclude.includes(pickedChampion)}
                  onClick={() => change({ exclude: toggle(options.exclude, pickedChampion), include: options.include.filter((id) => id !== pickedChampion),
                    holder: options.holder === pickedChampion ? undefined : options.holder })}>Loại tướng</button>
                {activeChampion.cost <= 5 && activeChampion.archetype !== 'tank_support' && activeChampion.damageType !== 'utility'
                  && <button type="button" className={button} aria-pressed={options.holder === pickedChampion}
                    onClick={() => change({ holder: options.holder === pickedChampion ? undefined : pickedChampion,
                      exclude: options.exclude.filter((id) => id !== pickedChampion) })}>Đang cầm đồ</button>}
                {activeChampion.locked && <button type="button" className={button} aria-pressed={options.unlocked.includes(pickedChampion)}
                  onClick={() => change({ unlocked: toggle(options.unlocked.filter((id) => !catalog.akaliIds.includes(pickedChampion) || !catalog.akaliIds.includes(id) || pickedChampion === id), pickedChampion) })}>Đã mở</button>}
                <CustomSelect ariaLabel={'Số sao của ' + activeChampion.name} fixedWidthClass="w-24"
                  value={String(options.stars[pickedChampion] ?? (pickedChampion === catalog.smeechId ? 1 : 2))}
                  onChange={(value) => change({ stars: { ...options.stars, [pickedChampion]: Number(value) } })}
                  options={starCounts.map((stars) => ({ value: String(stars), label: stars + ' ' + t('station_star') }))} />
              </div>}
            </div>
          </details>
          {(options.include.length > 0 || options.exclude.length > 0 || options.holder) && <div className="flex flex-wrap gap-1 px-2 pb-2">
            {(['include', 'exclude'] as const).flatMap((mode) => options[mode].map((id) => (
              <button type="button" key={mode + '/' + id} className={button + ' !text-xs'}
                onClick={() => change({ [mode]: options[mode].filter((entry) => entry !== id) })}>
                {mode === 'include' ? 'Phải có' : 'Loại'} {championById.get(id)?.name} <X size={12} aria-hidden />
              </button>
            )))}
            {options.holder && <button type="button" className={button + ' !text-xs'} onClick={() => change({ holder: undefined })}>
              {championById.get(options.holder)?.name} đang cầm đồ <X size={12} aria-hidden />
            </button>}
          </div>}
        </div>

        <div className="flex flex-wrap items-center gap-2 py-2.5">
          <button type="button" className={buttonClass({ variant: 'primary' })} onClick={search} disabled={searching}>
            <Search size={15} aria-hidden /> Tìm đội hình
          </button>
          {searching && <button type="button" className={button} onClick={cancel}>Hủy tìm</button>}
        </div>
      </div>

      <div role="status" className="text-sm text-[var(--text-secondary)]">
        {error ? 'Bộ tìm kiếm gặp lỗi. Hãy thử tìm lại.' : searching ? 'Đang tìm bàn và thử các đường xoay…'
          : result ? 'Cấp ' + result.options.level + ' · ' + allPlans.length + ' đội hình' + (result.data.timedOut ? ' trong thời gian tìm' : '') : ''}
      </div>
      {searching && <div className="station-paper divide-y divide-[var(--border-subtle)]" aria-busy="true">
        {[1, 2, 3].map(row => <div key={row} className="flex items-center gap-2 p-3">
          <div className="h-10 w-1/4 rounded-sm bg-surface-container" />
          <div className="h-12 flex-1 rounded-sm bg-surface-container" />
        </div>)}
      </div>}
      {groups.length > 1 && <div role="group" aria-label="Lọc kết quả theo tài nguyên" className="flex flex-wrap gap-1">
        {groups.map(({ id, label }) => <button type="button" key={id} className={button + ' !text-xs'} aria-pressed={group === id} onClick={() => setGroup(id)}>
          {label} <span className="tabular-nums text-[var(--text-secondary)]">{id === 'all' ? allPlans.length : allPlans.filter((plan) => groupOf(plan) === id).length}</span>
        </button>)}
      </div>}
      {result && plans.length === 0 && <p className={panel + ' p-3 text-sm'}>
        <StarText language={language} text={group !== 'all' ? 'Chưa tìm được đội hình cho lựa chọn này.' :
          result.options.goals?.smeech && !result.options.unlocked.includes(catalog.smeechId) && result.data.closestOpening < 9
            ? 'Bàn mở khóa cao nhất đạt ' + result.data.closestOpening + ' tộc/hệ. Cần 9 tộc/hệ để mở ' + smeechName + '.'
            : 'Chưa tìm được bàn chốt có carry 4–5 vàng 2★ và đáp ứng các lựa chọn hiện tại. Thử điều chỉnh sao, tướng bắt buộc hoặc tướng đang cầm đồ.'} />
      </p>}
      {result && ([false, true] as const).map((conditional) => {
        const rows = plans.filter((plan) => plan.conditional === conditional);
        if (!rows.length) return null;
        return <section key={String(conditional)} className="station-paper divide-y divide-[var(--border-subtle)]">
          <h2 className="px-3 py-2 text-label font-bold text-[var(--route-text)]">{conditional ? 'Bài có điều kiện' : 'Bài khả thi'}</h2>
          {rows.map((plan) => <FlexResultRow key={[plan.usesEmblems, plan.usesCollab, plan.final.ids.toSorted().join(',')].join('/')}
            catalog={catalog} plan={plan} options={result.options} />)}
        </section>;
      })}
    </div>
  );
}

