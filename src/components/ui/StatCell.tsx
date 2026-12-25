import { cn } from '@/lib/utils';

export type StatTone = 'good' | 'bad' | 'neutral';

const TONE: Record<StatTone, string> = {
  good: 'text-[var(--delta-good)]',
  bad: 'text-[var(--delta-bad)]',
  neutral: 'text-[var(--text-primary)]',
};

/** Average placement quality: ≤ 4.10 good, ≥ 4.50 poor, otherwise plain text. */
export function avgPlacementTone(avg: number): StatTone {
  if (!Number.isFinite(avg)) return 'neutral';
  if (avg <= 4.1) return 'good';
  if (avg >= 4.5) return 'bad';
  return 'neutral';
}

/** One figure over its label. `value === null` means no real data: it renders "—", never a placeholder number. */
export function StatCell({ label, value, tone = 'neutral', className }: {
  label: string;
  value: string | null;
  tone?: StatTone;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-end', className)}>
      <span className={cn('text-stat font-extrabold tabular-nums', value === null ? 'text-[var(--text-muted)]' : TONE[tone])}>
        {value ?? '—'}
      </span>
      <span className="whitespace-nowrap text-caption text-[var(--text-muted)]">{label}</span>
    </div>
  );
}
