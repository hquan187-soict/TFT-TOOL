import { cn } from '@/lib/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANT: Record<ButtonVariant, string> = {
  // Light neutral in the dark theme, near-black in the light theme: no hue on actions.
  primary:
    'bg-[var(--accent-solid)] text-[var(--on-accent)] hover:bg-[color-mix(in_srgb,var(--accent-solid)_86%,var(--bg-page))]',
  secondary:
    'border border-[var(--border-strong)] bg-[var(--bg-container)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]',
  ghost:
    'text-[var(--text-secondary)] hover:bg-[var(--bg-container)] hover:text-[var(--text-primary)]',
};

const SIZE: Record<ButtonSize, string> = {
  sm: 'h-7 px-2.5 gap-1',
  md: 'h-10 md:h-8 px-3 gap-1.5',
  lg: 'h-10 px-4 gap-1.5',
};

/** Button styling for any element, e.g. `<Link className={buttonClass({ variant: 'primary' })}>`. */
export function buttonClass(
  { variant = 'secondary', size = 'md' }: { variant?: ButtonVariant; size?: ButtonSize } = {},
  className?: string
): string {
  return cn(
    'inline-flex items-center justify-center shrink-0 whitespace-nowrap rounded-md text-label font-semibold',
    'transition-colors duration-[120ms] cursor-pointer disabled:opacity-50 disabled:pointer-events-none',
    VARIANT[variant],
    SIZE[size],
    className
  );
}

/** 32px square ghost action (40px under md for touch). Always pair with `aria-label` and `title`. */
export function iconButtonClass(className?: string): string {
  return cn(
    'inline-flex h-10 w-10 md:h-8 md:w-8 shrink-0 items-center justify-center rounded-md text-[var(--text-secondary)]',
    'transition-colors duration-[120ms] cursor-pointer hover:bg-[var(--bg-container)] hover:text-[var(--text-primary)]',
    'aria-pressed:text-[var(--text-primary)] aria-expanded:text-[var(--text-primary)] aria-expanded:bg-[var(--bg-container)]',
    className
  );
}
