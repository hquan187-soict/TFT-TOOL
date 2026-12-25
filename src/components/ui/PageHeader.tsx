import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** H1, one muted line of facts (patch · updated · source), and an action area, on one row. */
export function PageHeader({ title, meta, actions, className }: {
  title: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn('flex flex-wrap items-end justify-between gap-x-4 gap-y-2', className)}>
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-h1 text-[var(--text-primary)]">{title}</h1>
        {meta && <p className="text-body tabular-nums text-[var(--text-muted)]">{meta}</p>}
      </div>
      {actions && <div className="flex max-w-full flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
