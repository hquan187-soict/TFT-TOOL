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
 * Returns the hex border color for a given champion cost (AGENTS.md cost border mandate, 1g-7g)
 */
export function getCostBorderColor(cost: number): string {
  switch (cost) {
    case 1:
      return '#64748b';
    case 2:
      return '#22c55e';
    case 3:
      return '#3b82f6';
    case 4:
      return '#a855f7';
    case 5:
    case 6:
      return '#eab308';
    case 7:
      return '#2dd4bf';
    default:
      return '#eab308';
  }
}

/**
 * Returns Tailwind border class for champion cost
 */
export function getCostBorderClass(cost: number): string {
  switch (cost) {
    case 1:
      return 'border-[#64748b]';
    case 2:
      return 'border-[#22c55e]';
    case 3:
      return 'border-[#3b82f6]';
    case 4:
      return 'border-[#a855f7]';
    case 5:
    case 6:
      return 'border-[#eab308]';
    case 7:
      return 'border-[#2dd4bf]';
    default:
      return 'border-[#eab308]';
  }
}
