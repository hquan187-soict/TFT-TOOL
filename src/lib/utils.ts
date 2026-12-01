import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Returns the hex border color for a given champion cost (Stitch Bespoke HUD 1g-7g palette)
 */
export function getCostBorderColor(cost: number): string {
  switch (cost) {
    case 1:
      return '#7B7672'; // Warm Slate (cost-1)
    case 2:
      return '#1FA876'; // Jade (cost-2)
    case 3:
      return '#3B77C9'; // Cobalt (cost-3)
    case 4:
      return '#B055D6'; // Amethyst (cost-4)
    case 5:
    case 6:
      return '#D9A441'; // Warm Gold (cost-5)
    case 7:
      return '#4FD1C5'; // Prismatic Aqua (cost-7)
    default:
      return '#D9A441';
  }
}

/**
 * Returns Tailwind border class for champion cost
 */
export function getCostBorderClass(cost: number): string {
  switch (cost) {
    case 1:
      return 'border-[#7B7672]';
    case 2:
      return 'border-[#1FA876]';
    case 3:
      return 'border-[#3B77C9]';
    case 4:
      return 'border-[#B055D6]';
    case 5:
    case 6:
      return 'border-[#D9A441]';
    case 7:
      return 'border-[#4FD1C5]';
    default:
      return 'border-[#D9A441]';
  }
}
