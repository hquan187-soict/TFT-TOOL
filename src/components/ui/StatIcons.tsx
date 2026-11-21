'use client';

import React from 'react';

export interface StatIconProps {
  size?: number;
  className?: string;
}

const DEFAULT_BASE = 'inline-block align-[-2px] shrink-0';

function mergeCls(className?: string): string {
  return className ? `${DEFAULT_BASE} ${className}` : DEFAULT_BASE;
}

/** Attack Damage (AD / SMCK) — #E88D4F crossed blade */
export const ADIcon: React.FC<StatIconProps> = ({ size = 13, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
    className={mergeCls(className)}
  >
    <path
      d="M12.5 2.2L13.8 3.5L6.8 10.5L5.5 9.2L12.5 2.2Z"
      fill="#E88D4F"
    />
    <path
      d="M4.2 8.2L7.8 11.8M2.5 13.5L5.2 10.8"
      stroke="#E88D4F"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path
      d="M3.5 2.2L2.2 3.5L5.5 6.8L6.8 5.5L3.5 2.2Z"
      fill="#E88D4F"
      fillOpacity="0.72"
    />
    <path
      d="M13.5 13.5L10.8 10.8"
      stroke="#E88D4F"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeOpacity="0.8"
    />
  </svg>
);

/** Ability Power (AP / SMPT) — #5CC8FF arcane wand/spark */
export const APIcon: React.FC<StatIconProps> = ({ size = 13, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
    className={mergeCls(className)}
  >
    <path
      d="M9.8 1.6L10.7 4.3L13.4 5.2L10.7 6.1L9.8 8.8L8.9 6.1L6.2 5.2L8.9 4.3L9.8 1.6Z"
      fill="#5CC8FF"
    />
    <path
      d="M2.5 13.5L8.2 7.8"
      stroke="#5CC8FF"
      strokeWidth="1.75"
      strokeLinecap="round"
    />
    <circle cx="4" cy="4.2" r="1" fill="#5CC8FF" fillOpacity="0.8" />
    <circle cx="13" cy="11.2" r="0.9" fill="#5CC8FF" fillOpacity="0.65" />
  </svg>
);

/** Health (HP / Máu) — #4ADE80 emerald heart/vitality */
export const HPIcon: React.FC<StatIconProps> = ({ size = 13, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
    className={mergeCls(className)}
  >
    <path
      d="M8 13.6C8 13.6 2.2 9.9 2.2 5.7C2.2 3.8 3.6 2.4 5.4 2.4C6.5 2.4 7.4 3 8 3.9C8.6 3 9.5 2.4 10.6 2.4C12.4 2.4 13.8 3.8 13.8 5.7C13.8 9.9 8 13.6 8 13.6Z"
      fill="#4ADE80"
      fillOpacity="0.22"
      stroke="#4ADE80"
      strokeWidth="1.45"
      strokeLinejoin="round"
    />
    <path
      d="M8 5.8V9.6M6.1 7.7H9.9"
      stroke="#4ADE80"
      strokeWidth="1.35"
      strokeLinecap="round"
    />
  </svg>
);

/** Mana (Năng Lượng) — #38BDF8 cerulean mana droplet */
export const ManaIcon: React.FC<StatIconProps> = ({ size = 13, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
    className={mergeCls(className)}
  >
    <path
      d="M8 1.8C8 1.8 3.4 7 3.4 10.1C3.4 12.6 5.45 14.4 8 14.4C10.55 14.4 12.6 12.6 12.6 10.1C12.6 7 8 1.8 8 1.8Z"
      fill="#38BDF8"
      fillOpacity="0.24"
      stroke="#38BDF8"
      strokeWidth="1.45"
      strokeLinejoin="round"
    />
    <path
      d="M6.1 10.3C6.1 11.4 6.9 12.2 8 12.3"
      stroke="#38BDF8"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
  </svg>
);

/** Armor (Giáp) — #E5A94C steel-amber shield */
export const ArmorIcon: React.FC<StatIconProps> = ({ size = 13, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
    className={mergeCls(className)}
  >
    <path
      d="M8 1.8L13.2 3.8V7.8C13.2 11 10.9 13.2 8 14.3C5.1 13.2 2.8 11 2.8 7.8V3.8L8 1.8Z"
      fill="#E5A94C"
      fillOpacity="0.2"
      stroke="#E5A94C"
      strokeWidth="1.45"
      strokeLinejoin="round"
    />
    <path
      d="M8 4.4V11.6"
      stroke="#E5A94C"
      strokeWidth="1.25"
      strokeLinecap="round"
    />
  </svg>
);

/** Magic Resist (MR / Kháng Phép) — #B78BFA violet arcane ward */
export const MRIcon: React.FC<StatIconProps> = ({ size = 13, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
    className={mergeCls(className)}
  >
    <path
      d="M8 1.9L13.4 5.1L12.1 11.6L8 14.2L3.9 11.6L2.6 5.1L8 1.9Z"
      fill="#B78BFA"
      fillOpacity="0.2"
      stroke="#B78BFA"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <circle cx="8" cy="8" r="2.1" fill="#B78BFA" />
  </svg>
);

/** Attack Speed (AS / Tốc Đánh) — #F5C451 warm gold recurve/speed bolt */
export const ASIcon: React.FC<StatIconProps> = ({ size = 13, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
    className={mergeCls(className)}
  >
    <path
      d="M9.4 1.6L4.2 8.6H8L6.6 14.4L11.8 7.4H8L9.4 1.6Z"
      fill="#F5C451"
      fillOpacity="0.24"
      stroke="#F5C451"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
  </svg>
);

/** Attack Range (Tầm Đánh) — #A0A6B2 crosshair/hex range */
export const RangeIcon: React.FC<StatIconProps> = ({ size = 13, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
    className={mergeCls(className)}
  >
    <circle
      cx="8"
      cy="8"
      r="4.6"
      stroke="#A0A6B2"
      strokeWidth="1.35"
    />
    <circle cx="8" cy="8" r="1.4" fill="#A0A6B2" />
    <path
      d="M8 1.5V3.4M8 12.6V14.5M1.5 8H3.4M12.6 8H14.5"
      stroke="#A0A6B2"
      strokeWidth="1.35"
      strokeLinecap="round"
    />
  </svg>
);

/** Compact Gold Coin for cost pills — #F5C451 */
export const CoinIcon: React.FC<StatIconProps> = ({ size = 13, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
    className={mergeCls(className)}
  >
    <circle
      cx="8"
      cy="8"
      r="5.6"
      fill="#F5C451"
      fillOpacity="0.22"
      stroke="#F5C451"
      strokeWidth="1.45"
    />
    <path
      d="M8 4.8V11.2M6.4 6.5C6.4 5.9 7.1 5.5 8 5.5C8.9 5.5 9.5 5.9 9.5 6.5C9.5 7.2 8.8 7.5 8 7.8C7.2 8.1 6.5 8.4 6.5 9.2C6.5 9.8 7.1 10.3 8 10.3C8.9 10.3 9.6 9.8 9.6 9.2"
      stroke="#F5C451"
      strokeWidth="1.25"
      strokeLinecap="round"
    />
  </svg>
);

/** Sleek 14×14 Unlockable Lock Crest — #F5C451 */
export const UnlockCrestIcon: React.FC<StatIconProps> = ({ size = 14, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
    className={mergeCls(className)}
  >
    <path
      d="M5.2 7V5.2C5.2 3.65 6.45 2.4 8 2.4C9.55 2.4 10.8 3.65 10.8 5.2V7"
      stroke="#F5C451"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <rect
      x="3.3"
      y="7"
      width="9.4"
      height="6.8"
      rx="2"
      fill="#F5C451"
      fillOpacity="0.18"
      stroke="#F5C451"
      strokeWidth="1.45"
    />
    <circle cx="8" cy="10.4" r="1.15" fill="#F5C451" />
  </svg>
);

const LETTER_OR_DIGIT_RE = /[\p{L}\p{N}]/u;

// Longest-first alternation for scaling tuples and localized stat keywords.
const RICH_ABILITY_TOKEN_RE =
  /(\[?\d+(?:\.\d+)?%?(?:\s*\/\s*\d+(?:\.\d+)?%?){1,2}\]?|Sức Mạnh Công Kích|Sức Mạnh Phép Thuật|Tốc Độ Đánh|Tốc Đánh|Attack Speed|Kháng Phép|Magic Resist|Năng Lượng|Health|Armor|Mana|Giáp|Máu|SMCK|SMPT|AD|AP)/giu;

function renderStatIconForTerm(term: string): React.ReactNode | null {
  if (term === 'AD') return <ADIcon size={12} className="mr-0.5" />;
  if (term === 'AP') return <APIcon size={12} className="mr-0.5" />;

  const lower = term.toLowerCase();
  if (lower === 'ad' || lower === 'ap') return null;

  switch (lower) {
    case 'sức mạnh công kích':
    case 'smck':
      return <ADIcon size={12} className="mr-0.5" />;
    case 'sức mạnh phép thuật':
    case 'smpt':
      return <APIcon size={12} className="mr-0.5" />;
    case 'tốc độ đánh':
    case 'tốc đánh':
    case 'attack speed':
      return <ASIcon size={12} className="mr-0.5" />;
    case 'kháng phép':
    case 'magic resist':
      return <MRIcon size={12} className="mr-0.5" />;
    case 'giáp':
    case 'armor':
      return <ArmorIcon size={12} className="mr-0.5" />;
    case 'năng lượng':
    case 'mana':
      return <ManaIcon size={12} className="mr-0.5" />;
    case 'máu':
    case 'health':
      return <HPIcon size={12} className="mr-0.5" />;
    default:
      return null;
  }
}

/**
 * Parses real scaling brackets (`155/235/405`, `120%/180%/270%`) and localized
 * stat terms (`SMCK`/`AD`, `SMPT`/`AP`, `Máu`/`Health`, `Giáp`/`Armor`,
 * `Kháng Phép`/`Magic Resist`, `Tốc Đánh`/`Attack Speed`, `Năng Lượng`/`Mana`)
 * into rich inline nodes while preserving natural Vietnamese & English wrapping.
 */
export function renderRichAbilityText(text: string): React.ReactNode {
  if (!text) return text;

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let keyCounter = 0;

  RICH_ABILITY_TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = RICH_ABILITY_TOKEN_RE.exec(text)) !== null) {
    const token = match[0];
    const start = match.index;
    const end = start + token.length;

    const prevChar = start > 0 ? text[start - 1] : '';
    const nextChar = end < text.length ? text[end] : '';

    // Unicode-safe word boundary check so Vietnamese/English words are never mangled
    if (
      (prevChar && LETTER_OR_DIGIT_RE.test(prevChar)) ||
      (nextChar && LETTER_OR_DIGIT_RE.test(nextChar))
    ) {
      continue;
    }

    const isScalingBracket = token.includes('/');
    if (isScalingBracket) {
      if (prevChar === '/' || nextChar === '/') {
        continue;
      }
      if (start > lastIndex) {
        nodes.push(text.slice(lastIndex, start));
      }
      const hasPercent = token.includes('%');
      nodes.push(
        <span
          key={`scale-${keyCounter++}`}
          className={
            hasPercent
              ? 'font-mono tabular-nums font-semibold text-[#0284C7] dark:text-[#5CC8FF]'
              : 'font-mono tabular-nums font-semibold text-[var(--accent-primary)]'
          }
        >
          {token}
        </span>
      );
      lastIndex = end;
      continue;
    }

    const icon = renderStatIconForTerm(token);
    if (!icon) {
      continue;
    }

    if (start > lastIndex) {
      nodes.push(text.slice(lastIndex, start));
    }

    nodes.push(
      <span key={`stat-${keyCounter++}`} className="font-medium text-[var(--text-primary)]">
        {icon}
        {token}
      </span>
    );
    lastIndex = end;
  }

  if (lastIndex === 0) return text;
  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return <>{nodes}</>;
}
