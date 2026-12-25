import { cn } from '@/lib/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANT: Record<ButtonVariant, string> = {
  primary: 'station-primary',
  secondary: 'station-secondary',
  ghost: 'bg-transparent underline underline-offset-4 text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
};

const SIZE: Record<ButtonSize, string> = {
  sm: 'px-2.5 gap-1 text-label',
  md: 'px-3 gap-1.5 text-body',
  lg: 'px-4 py-2.5 gap-1.5 text-body',
};

/** Button styling for any element, e.g. `<Link className={buttonClass({ variant: 'primary' })}>`. */
export function buttonClass(
  { variant = 'secondary', size = 'md' }: { variant?: ButtonVariant; size?: ButtonSize } = {},
  className?: string
): string {
  return cn(
    'station-button inline-flex items-center justify-center rounded-md font-bold text-center',
    'transition-colors duration-[120ms] cursor-pointer disabled:pointer-events-none',
    VARIANT[variant],
    SIZE[size],
    className
  );
}

/** Square ghost action. Always pair with `aria-label` and `title`. */
export function iconButtonClass(className?: string): string {
  return cn(
    'station-target inline-flex shrink-0 items-center justify-center rounded-md text-[var(--text-secondary)]',
    'transition-colors duration-[120ms] cursor-pointer hover:bg-[var(--bg-highest)] hover:text-[var(--text-primary)]',
    'aria-pressed:text-[var(--text-primary)] aria-expanded:text-[var(--text-primary)] aria-expanded:bg-[var(--bg-container)]',
    className
  );
}
