import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Returns the hex border color for a given champion cost
 */
export function getCostBorderColor(cost: number): string {
  switch (cost) {
    case 1:
      return '#64748b'; // Slate
    case 2:
      return '#22c55e'; // Emerald
    case 3:
      return '#3b82f6'; // Blue
    case 4:
      return '#a855f7'; // Purple
    case 5:
    default:
      return '#eab308'; // Gold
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
    default:
      return 'border-[#eab308]';
  }
}
