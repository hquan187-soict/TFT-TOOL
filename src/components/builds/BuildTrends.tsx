
'use client';

import { useEffect, useRef, useState } from 'react';
import type { BuildAgg } from '@/types/tft';
import { average } from '@/lib/champion-builds/merge';
import { cn } from '@/lib/utils';
import { EmptyBuilds, muted, panel, useBuildText } from './BuildPanels';

export interface TrendPoint { date: string; counts: BuildAgg; matches: number }

function TrendChart({ points, title, dates, digits }: { points: number[]; title: string; dates: string[]; digits: number }) {
  const [active, setActive] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(330);
  const { decimal } = useBuildText();
  useEffect(() => {
    if (!svg.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(1, entry.contentRect.width)));
    observer.observe(svg.current);
    return () => observer.disconnect();
  }, []);
  const height = 128;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const margin = Math.max((max - min) * .1, .025);
  const lower = Math.max(0, min - margin);
  const upper = max + margin;
  const y = (value: number) => 102 - ((value - lower) / (upper - lower)) * 89;
  const x = (i: number) => 52 + (i / (points.length - 1)) * (width - 80);
  const labels = [lower, (lower + upper) / 2, upper];
  const labelInterval = Math.ceil(points.length / Math.max(2, Math.min(5, Math.floor((width - 80) / 56))));
  return (
    <figure className={cn(panel, 'min-w-0 px-3 pt-2 text-label')}>
      <figcaption className="flex min-h-5 items-center justify-between gap-2 font-semibold">
        {title}
        {active !== null && <span className={cn(muted, 'tabular-nums')}>{dates[active]} · {decimal(points[active], digits)}</span>}
      </figcaption>
      <svg ref={svg} viewBox={'0 0 ' + width + ' ' + height}
        className="w-full overflow-visible text-[var(--text-secondary)]" role="img" aria-label={title}>
        {labels.map((value, index) => (
          <g key={index}>
            <line x1={50} x2={width - 20} y1={y(value)} y2={y(value)} stroke="var(--border-subtle)" />
            <text x={44} y={y(value) + 4} textAnchor="end" fill="currentColor" className="text-label tabular-nums">{decimal(value, digits)}</text>
          </g>
        ))}
        <polyline fill="none" stroke="var(--route-text)" strokeWidth="2" points={points.map((value, i) => x(i) + ',' + y(value)).join(' ')} />
        {points.map((value, i) => (
          <g key={dates[i]} onPointerEnter={() => setActive(i)} onPointerLeave={() => setActive(null)}>
            <circle cx={x(i)} cy={y(value)} r={i === active ? 5 : 3} fill="var(--route-text)" />
            <circle cx={x(i)} cy={y(value)} r={14} fill="transparent" />
            {((i % labelInterval === 0 && x(points.length - 1) - x(i) >= 48) || i === points.length - 1) &&
              <text x={x(i)} y={height - 7} textAnchor="middle" fill="currentColor" className="text-label tabular-nums">{dates[i]}</text>}
          </g>
        ))}
      </svg>
    </figure>
  );
}

export function BuildTrends({ series }: { series: TrendPoint[] }) {
  const { text, decimal, locale } = useBuildText();
  const valid = series.filter(row => row.counts[0] && row.matches);
  if (valid.length < 2) {
    return <EmptyBuilds message={text('Cần ít nhất 2 ngày dữ liệu', 'At least 2 days of data are needed')} />;
  }
  const dates = valid.map(row => new Date(row.date + 'T12:00:00Z').toLocaleDateString(locale, {
    month: 'numeric', day: 'numeric', timeZone: 'UTC',
  }));
  const placements = valid.map(row => average(row.counts)!);
  const picks = valid.map(row => row.counts[0] / row.matches);
  const avgLabel = text('Hạng TB', 'Avg placement');
  const pickLabel = text('Tỷ lệ chọn', 'Picks per lobby');
  return (
    <>
      <div className="grid gap-2 xl:grid-cols-2">
        <TrendChart dates={dates} points={placements} title={avgLabel} digits={2} />
        <TrendChart dates={dates} points={picks} title={pickLabel} digits={2} />
      </div>
      <div className="sr-only">
        <table>
          <caption>{text('Xu hướng theo ngày', 'Daily trends')}</caption>
          <thead><tr><th scope="col">{text('Ngày', 'Date')}</th><th scope="col">{avgLabel}</th><th scope="col">{pickLabel}</th></tr></thead>
          <tbody>{valid.map((row, index) => <tr key={row.date}>
            <th scope="row">{row.date}</th><td>{decimal(placements[index])}</td><td>{decimal(picks[index])}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </>
  );
}
