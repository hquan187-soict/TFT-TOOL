
'use client';

import { ChevronDown, ChevronUp, Info } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { Cat } from '@/components/ui/StationArt';
import { TierCrest } from '@/components/ui/TierCrest';
import { ChampionIcon } from '@/components/ui/ChampionIcon';
import { CustomSelect, type CustomSelectOption } from '@/components/ui/CustomSelect';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { avgPlacementTone } from '@/components/ui/StatCell';
import { usePreferences } from '@/context/PreferencesContext';
import { bandsForRank, copyLabel, DAY_OPTIONS, patchLabel, rankLabel, rankOptions } from '@/lib/champion-builds/labels';
import { buildsHref, type CatalogItem, type CatalogUnit } from '@/lib/champion-builds/presentation';
import { cn, formatCount } from '@/lib/utils';
import type { BuildContext, ChampionBuildTier } from '@/types/tft';

export const panel = 'station-paper';
export const muted = 'text-on-surface-muted';
export const linkStyle = 'build-link font-bold text-[var(--route-text)] hover:underline underline-offset-4 focus-visible:underline';
export const inputStyle = 'min-h-[var(--target)] rounded-md border-2 border-[var(--edge)] bg-[var(--bg-surface)] px-2.5 text-label';

export function useBuildText() {
  const { language } = usePreferences();
  const en = language === 'en';
  const locale = en ? 'en-US' : 'vi-VN';
  return {
    en, language, locale,
    text: (vi: string, english: string) => en ? english : vi,
    count: (n: number) => formatCount(n, language),
    decimal: (n: number | null, digits = 2) => n === null ? '—' : n.toLocaleString(locale, {
      minimumFractionDigits: digits, maximumFractionDigits: digits,
    }),
    percentage: (n: number) => n.toLocaleString(locale, {
      style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1,
    }),
  };
}

export function useBuildUrl() {
  const router = useRouter();
  const params = useSearchParams();
  function update(values: Record<string, string | null>, server = false) {
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries(values)) {
      if (value === null) url.searchParams.delete(key);
      else url.searchParams.set(key, value);
    }
    if (server) router.push(url.pathname + url.search, { scroll: false });
    else window.history.replaceState(null, '', url.pathname + url.search);
  }
  return { params, update };
}

export function useScopeHref() {
  const params = useSearchParams();
  return (slug: string, item = false) => {
    const scopeParams = new URLSearchParams();
    for (const key of ['rank', 'patch', 'days']) {
      const value = params.get(key);
      if (value) scopeParams.set(key, value);
    }
    return buildsHref(slug, item) + (scopeParams.size ? '?' + scopeParams.toString() : '');
  };
}

export function BuildHeader({ title, set, context, boards, back, compact }: {
  title: string; set: string; context: BuildContext; boards: number; back?: boolean; compact?: boolean;
}) {
  const { text, en, count, locale } = useBuildText();
  const scope = context.scopes.find(row => row.key === context.filters.patch);
  const lastUpdated = scope?.updatedAt || context.scopes.reduce((latest, row) => row.updatedAt > latest ? row.updatedAt : latest, '');
  const age = lastUpdated ? Math.max(0, (Date.now() - Date.parse(lastUpdated)) / 60000) : null;
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const updated = age === null ? '—' : age < 60 ? relative.format(-Math.floor(age), 'minute')
    : age < 1440 ? relative.format(-Math.floor(age / 60), 'hour') : relative.format(-Math.floor(age / 1440), 'day');
  return (
    <header className={cn('flex flex-wrap items-center justify-between gap-2 py-2',
      compact && 'md:py-1')}>
      <div className="min-w-0">
        {back && <Link href="/builds" className={cn(linkStyle, 'text-label')}>{text('Đồ theo tướng', 'Champion Builds')}</Link>}
        <h1 className="text-h1 font-bold leading-tight">{title}</h1>
        <p className={cn(muted, 'text-caption')}>{text('Mùa', 'Set')} {set} · {scope ? patchLabel(scope, en) : context.filters.patch}</p>
      </div>
      <div className={cn(muted, 'text-body-sm tabular-nums')}>
        <span title={lastUpdated ? new Date(lastUpdated).toLocaleString(locale, { timeZone: 'Asia/Ho_Chi_Minh' }) : undefined} suppressHydrationWarning>
          {text('Cập nhật', 'Updated')}: {updated}
        </span>
        <span className="mx-1.5" aria-hidden="true">·</span>
        {text('Đội hình đã phân tích', 'Boards analyzed')}: <strong className="text-[var(--text-primary)]">{boards ? count(boards) : '—'}</strong>
      </div>
    </header>
  );
}

function ScopeSelect({ name, value, options, onChange, wide }: {
  name: string; value: string; options: CustomSelectOption[]; onChange: (value: string) => void; wide: boolean;
}) {
  return (
    <>
      <select className={cn(inputStyle, 'max-w-40 shrink-0', wide ? 'min-[1400px]:hidden' : 'md:hidden')}
        aria-label={name} value={value} onChange={e => onChange(e.target.value)}>
        {options.map(option => <option value={option.value} key={option.value}>{option.label}</option>)}
      </select>
      <CustomSelect className={wide ? 'hidden min-[1400px]:block' : 'hidden md:block'} fixedWidthClass="w-auto min-w-[88px]"
        ariaLabel={name} value={value} options={options} onChange={onChange} />
    </>
  );
}

export function BuildFilterBar({ context, children, extra }: { context: BuildContext; children?: ReactNode; extra?: ReactNode }) {
  const { en, text } = useBuildText();
  const { update } = useBuildUrl();
  const { floor, filters, scopes } = context;
  const wide = Boolean(extra);
  const rankHint = text('Bậc ước tính theo trung vị rank người chơi đã biết trong trận', 'Estimated from the median known rank in the lobby');
  return (
    <div className="sticky top-[var(--header-h)] min-h-[var(--build-filter-h)] z-20 flex min-w-0 items-center gap-2 bg-[var(--bg-page)] py-1 md:py-0.5">
      <div className={cn('flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto scrollbar-none',
        wide ? 'min-[1400px]:flex-wrap min-[1400px]:overflow-visible' : 'md:flex-wrap md:overflow-visible')}>
        <ScopeSelect wide={wide} name={text('Bậc xếp hạng', 'Rank')} value={filters.rank} options={rankOptions(floor).map(rank => ({
          value: rank, label: rankLabel(rank, en), hint: bandsForRank(rank, floor).includes('unknown')
            ? text('Gồm trận chưa rõ bậc', 'Includes unknown lobbies') : undefined,
        }))} onChange={rank => update({ rank }, true)} />
        <button type="button" aria-label={rankHint} title={rankHint} className={cn(muted, 'station-target grid shrink-0 place-items-center')}>
          <Info size={15} aria-hidden="true" />
        </button>
        <ScopeSelect wide={wide} name={text('Phiên bản', 'Patch')} value={filters.patch}
          options={scopes.map(scope => ({ value: scope.key, label: patchLabel(scope, en) }))}
          onChange={patch => update({ patch }, true)} />
        <ScopeSelect wide={wide} name={text('Khoảng ngày', 'Days')} value={String(filters.days)} options={DAY_OPTIONS.map(days => ({
          value: String(days), label: days === 'all' ? text('Mọi ngày', 'All days') : text(days + ' ngày', days + (days === 1 ? ' day' : ' days')),
        }))} onChange={days => update({ days }, true)} />
        {children}
      </div>
      {extra}
    </div>
  );
}

export function Average({ value }: { value: number | null }) {
  const { decimal } = useBuildText();
  const tone = value === null ? 'neutral' : avgPlacementTone(value);
  return <span className={cn('font-semibold tabular-nums', tone === 'good' && 'text-[var(--delta-good)]',
    tone === 'bad' && 'text-[var(--delta-bad)]', value === null && muted)}>{decimal(value)}</span>;
}

export function PlacementDelta({ value }: { value: number | null }) {
  const { decimal } = useBuildText();
  const tone = value && Math.abs(value) >= .005 ? value : 0;
  return (
    <span className={cn('tabular-nums', tone < 0 ? 'text-[var(--delta-good)]' : tone > 0 ? 'text-[var(--delta-bad)]' : muted)}>
      {tone > 0 ? '+' : ''}{decimal(value === null ? null : tone)}
    </span>
  );
}

export function TierCell({ tier }: { tier: ChampionBuildTier | null }) {
  if (!tier) return <span className={muted}>—</span>;
  return <TierCrest tier={tier} size="sm" />;
}

export function ChampionLabel({ unit }: { unit: CatalogUnit }) {
  const { en } = useBuildText();
  const href = useScopeHref();
  const name = en ? unit.nameEn : unit.nameVi;
  return (
    <Link href={href(unit.slug)} prefetch={false} aria-label={name}
      className={cn(linkStyle, 'flex min-h-10 min-w-0 items-center gap-1 sm:gap-2 md:min-h-9')}>
      <ChampionIcon name={name} iconUrl={unit.iconUrl} cost={unit.cost} size="sm" compact showName={false} />
      <span className="leading-tight">{name}</span>
    </Link>
  );
}

export function ItemIcons({ ids, catalog, size = 24, copy = 1, labelled = false }: {
  ids: readonly string[]; catalog: Record<string, CatalogItem>; size?: number; copy?: number; labelled?: boolean;
}) {
  const { en } = useBuildText();
  const href = useScopeHref();
  return (
    <span className={cn('inline-flex items-center gap-1', labelled ? 'min-w-0 max-w-full' : 'w-max')}>
      {ids.map((id, index) => {
        const item = catalog[id];
        if (!item) return null;
        const name = copyLabel(en ? item.nameEn : item.nameVi, copy, en);
        return (
          <Link href={href(item.slug, true)} prefetch={false} key={id + index} title={name} aria-label={name}
            className={cn(linkStyle, 'inline-flex min-w-0 items-center gap-2', labelled && 'min-h-10')}>
            <span className="relative inline-flex shrink-0">
              <ItemIcon item={id} name={name} iconUrl={item.iconUrl} size={size} showTooltip />
              {copy > 1 && <span className="absolute -bottom-0.5 right-0 rounded-xs bg-[var(--bg-slot)] px-0.5 text-caption font-bold leading-none">x{copy}</span>}
            </span>
            {labelled && <span className="leading-tight">{name}</span>}
          </Link>
        );
      })}
    </span>
  );
}

export function EmptyBuilds({ filtered = false, message }: { filtered?: boolean; message?: string }) {
  const { text } = useBuildText();
  return (
    <div role="status" className={cn(panel, 'space-y-3 px-3 py-6 text-center text-body-sm')}>
      <Cat />
      <p>{message ?? (filtered ? text('Không có kết quả cho bộ lọc này', 'No results for these filters')
        : text('Chưa có dữ liệu cho phiên bản này', 'No data for this patch yet'))}</p>
      <Link href="/builds" className={linkStyle}>{text('Đồ theo tướng', 'Champion Builds')}</Link>
    </div>
  );
}

interface Column<T> {
  key: string;
  label: string;
  render: (row: T) => ReactNode;
  sort?: (row: T) => number | string | null;
  className?: string;
}

function compare(a: number | string | null, b: number | string | null, dir: string) {
  if (a === null) return b === null ? 0 : 1;
  if (b === null) return -1;
  const order = typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'vi');
  return dir === 'desc' ? -order : order;
}

export function StatsTable<T>({ name, rows, columns, rowKey, defaultSort = 'avg', defaultDirection = 'asc', href, small }: {
  name: string; rows: T[]; columns: Column<T>[]; rowKey: (row: T) => string; defaultSort?: string; defaultDirection?: string;
  href?: (row: T) => string | undefined; small?: (row: T) => boolean;
}) {
  const { params, update } = useBuildUrl();
  const router = useRouter();
  const { text } = useBuildText();
  const selected = columns.find(column => column.key === params.get('sort') && column.sort)
    ?? columns.find(column => column.key === defaultSort);
  const dir = params.get('dir') === 'desc' ? 'desc' : params.get('dir') === 'asc' ? 'asc' : defaultDirection;
  const sort = selected?.sort;
  const ordered = sort ? [...rows].sort((a, b) => compare(sort(a), sort(b), dir)) : rows;
  const pageKey = name + params.toString() + rows.length;
  const [page, setPage] = useState({ key: pageKey, limit: 50 });
  const limit = page.key === pageKey ? page.limit : 50;
  return (
    <div className={cn(panel, 'station-table schedule overflow-x-auto')}>
      <table aria-label={name} className="build-table w-full min-w-[42rem] border-collapse text-right text-label tabular-nums">
        <thead className="bg-[var(--board)] text-[var(--board-head)]">
          <tr>{columns.map(column => (
            <th key={column.key} scope="col" aria-sort={selected?.key === column.key ? (dir === 'asc' ? 'ascending' : 'descending') : undefined}
              className={cn('px-2.5 py-1 text-caption font-bold whitespace-nowrap', column.className)}>
              {column.sort ? (
                <button type="button" className="station-button inline-flex items-center justify-end gap-1 hover:underline"
                  onClick={() => update({ sort: column.key, dir: selected?.key === column.key && dir === 'asc' ? 'desc' : 'asc' })}>
                  {column.label}
                  {selected?.key === column.key && (dir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />)}
                </button>
              ) : column.label}
            </th>
          ))}</tr>
        </thead>
        <tbody>
          {ordered.slice(0, limit).map(row => {
            const rowHref = href?.(row);
            return (
              <tr key={rowKey(row)} className={cn('h-11 border-t border-hairline hover:bg-[var(--route-tint)]',
                rowHref && 'cursor-pointer', small?.(row) && muted)}
                onClick={rowHref ? event => {
                  if (!(event.target as HTMLElement).closest('a,button')) router.push(rowHref);
                } : undefined}>
                {columns.map(column => <td key={column.key} className={cn('px-2.5 py-1', column.className)}>{column.render(row)}</td>)}
              </tr>
            );
          })}
        </tbody>
      </table>
      {ordered.length > limit && (
        <button type="button" className="station-button w-full border-t border-[var(--border-subtle)] text-label font-semibold hover:bg-[var(--bg-container)]"
          onClick={() => setPage({ key: pageKey, limit: limit + 50 })}>{text('Xem thêm', 'Show more')}</button>
      )}
    </div>
  );
}
