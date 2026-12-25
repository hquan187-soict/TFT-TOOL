import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';
import type { SupportedLanguage } from '@/types/tft';

// Register the type-role sizes from tailwind.config.ts; otherwise twMerge reads
// `text-caption` as a text color and drops it next to a real color class.
const twMerge = extendTailwindMerge({
  extend: {
    theme: { text: ['micro', 'caption', 'label', 'body-sm', 'body', 'title', 'h2', 'h1', 'stat'] },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatCount(n: number, language: SupportedLanguage): string {
  return Math.round(n).toLocaleString(language === 'en' ? 'en-US' : 'vi-VN');
}

export function formatPercent(n: number): string {
  return `${n.toFixed(1)}%`;
}

/**
 * Returns the CSS border color for a given champion cost (1g-7g)
 */
export function getCostBorderColor(cost: number): string {
  switch (cost) {
    case 1:
      return 'var(--cost-1)';
    case 2:
      return 'var(--cost-2)';
    case 3:
      return 'var(--cost-3)';
    case 4:
      return 'var(--cost-4)';
    case 5:
    case 6:
      return 'var(--cost-5)';
    case 7:
      return 'var(--cost-7)';
    default:
      return 'var(--cost-5)';
  }
}

/**
 * Returns Tailwind border class for champion cost
 */
export function getCostBorderClass(cost: number): string {
  switch (cost) {
    case 1:
      return 'border-cost-1';
    case 2:
      return 'border-cost-2';
    case 3:
      return 'border-cost-3';
    case 4:
      return 'border-cost-4';
    case 5:
    case 6:
      return 'border-cost-5';
    case 7:
      return 'border-cost-7';
    default:
      return 'border-cost-5';
  }
}
