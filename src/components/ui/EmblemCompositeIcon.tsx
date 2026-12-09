'use client';

import React, { useEffect, useId, useState } from 'react';
import Image from 'next/image';
import {
  getSet19EmblemVisual,
  isAuthenticSet19EmblemPng,
  Set19EmblemVisual,
} from '@/lib/adapters/item-resolver';
import { officialArt } from '@/lib/assets/official-art';
import { SET19_TRAITS, Set19TraitDef } from '@/lib/adapters/set19-ground-truth';
import { cn } from '@/lib/utils';

const SPATULA_PIP_URL =
  'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_spatula.png';
const FRYING_PAN_PIP_URL =
  'https://raw.communitydragon.org/latest/game/assets/maps/tft/icons/items/hexcore/tft_item_fryingpan.png';

export interface EmblemPalette {
  /** Bright jewel core highlight (center of enamel medallion) */
  core: string;
  /** Mid jewel tone */
  mid: string;
  /** Deep enamel edge */
  deep: string;
  /** Subtle inner filigree / crest highlight */
  highlight: string;
}

export interface ResolvedEmblemCrest {
  id: string;
  nameVi: string;
  nameEn: string;
  traitId: string;
  traitIconUrl: string;
  iconUrl: string;
  baseComponentId: 'Spatula' | 'FryingPan' | 'Uncraftable';
  accentType: 'band' | 'class' | 'unique';
  isCraftable: boolean;
  monogram: string;
  palette: EmblemPalette;
}

const TRAIT_PALETTES: Record<string, EmblemPalette> = {
  // 8 Spatula Band Emblems
  tft19_pentakill: {
    core: '#DC2626',
    mid: '#881337',
    deep: '#2A0710',
    highlight: '#FCA5A5',
  },
  tft19_rock: {
    core: '#EA580C',
    mid: '#9A3412',
    deep: '#2B0E04',
    highlight: '#FDBA74',
  },
  tft19_kda: {
    core: '#D946EF',
    mid: '#86198F',
    deep: '#2B0733',
    highlight: '#F5D0FE',
  },
  tft19_classical: {
    core: '#2563EB',
    mid: '#1E3A8A',
    deep: '#0C1738',
    highlight: '#BFDBFE',
  },
  tft19_heartsteel: {
    core: '#10B981',
    mid: '#065F46',
    deep: '#042219',
    highlight: '#A7F3D0',
  },
  tft19_beachpop: {
    core: '#06B6D4',
    mid: '#155E75',
    deep: '#07222D',
    highlight: '#A5F3FC',
  },
  tft19_gufeng: {
    core: '#CA8A04',
    mid: '#713F12',
    deep: '#251504',
    highlight: '#FEF08A',
  },
  tft19_hyperpop: {
    core: '#EC4899',
    mid: '#9D174D',
    deep: '#31071B',
    highlight: '#FBCFE8',
  },

  // 8 Frying Pan Emblems (7 Classes + Ionic Spark)
  tft19_slayer: {
    core: '#E11D48',
    mid: '#881337',
    deep: '#290611',
    highlight: '#FECDD3',
  },
  tft19_swiftstriker: {
    core: '#0284C7',
    mid: '#075985',
    deep: '#051E30',
    highlight: '#BAE6FD',
  },
  tft19_arcanist: {
    core: '#7C3AED',
    mid: '#4C1D95',
    deep: '#1B0A3B',
    highlight: '#DDD6FE',
  },
  tft19_prodigy: {
    core: '#14B8A6',
    mid: '#115E59',
    deep: '#052422',
    highlight: '#99F6E4',
  },
  tft19_bodyguard: {
    core: '#3B82F6',
    mid: '#1E40AF',
    deep: '#0E1C46',
    highlight: '#DBEAFE',
  },
  tft19_ionicspark: {
    core: '#6366F1',
    mid: '#3730A3',
    deep: '#141242',
    highlight: '#C7D2FE',
  },
  tft19_juggernaut: {
    core: '#D97706',
    mid: '#78350F',
    deep: '#281104',
    highlight: '#FDE68A',
  },
  tft19_renegade: {
    core: '#9333EA',
    mid: '#581C87',
    deep: '#1F0933',
    highlight: '#E9D5FF',
  },

  // Uncraftable Set 19 Band & Class Trait Emblems
  tft19_truedamage: {
    core: '#8B5CF6',
    mid: '#4C1D95',
    deep: '#190B33',
    highlight: '#C4B5FD',
  },
  tft19_illbeats: {
    core: '#0D9488',
    mid: '#115E59',
    deep: '#052221',
    highlight: '#5EEAD4',
  },
  tft19_jazz: {
    core: '#D97706',
    mid: '#78350F',
    deep: '#241104',
    highlight: '#FCD34D',
  },
  tft19_rnb: {
    core: '#BE123C',
    mid: '#881337',
    deep: '#2A0712',
    highlight: '#FDA4AF',
  },
  tft19_edm: {
    core: '#2563EB',
    mid: '#1D4ED8',
    deep: '#0C173B',
    highlight: '#93C5FD',
  },
  tft19_collab: {
    core: '#0EA5E9',
    mid: '#0369A1',
    deep: '#072136',
    highlight: '#7DD3FC',
  },
  tft19_manager: {
    core: '#65A30D',
    mid: '#3F6212',
    deep: '#172406',
    highlight: '#D9F99D',
  },
  tft19_choreographer: {
    core: '#C026D3',
    mid: '#701A75',
    deep: '#29092C',
    highlight: '#F0ABFC',
  },
  tft19_encore: {
    core: '#F43F5E',
    mid: '#9F1239',
    deep: '#300614',
    highlight: '#FECDD3',
  },
  tft19_frontman: {
    core: '#B45309',
    mid: '#78350F',
    deep: '#261105',
    highlight: '#FDE68A',
  },
  tft19_hitmaker: {
    core: '#EAB308',
    mid: '#854D0E',
    deep: '#2B1804',
    highlight: '#FEF08A',
  },
  tft19_trickshot: {
    core: '#0891B2',
    mid: '#164E63',
    deep: '#071F2A',
    highlight: '#67E8F9',
  },
};

const DEFAULT_BAND_PALETTE: EmblemPalette = {
  core: '#D97706',
  mid: '#78350F',
  deep: '#241105',
  highlight: '#FDE68A',
};

const DEFAULT_CLASS_PALETTE: EmblemPalette = {
  core: '#4F46E5',
  mid: '#312E81',
  deep: '#131136',
  highlight: '#C7D2FE',
};

function foldToken(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function buildMonogram(nameEn: string): string {
  const words = nameEn
    .replace(/emblem/i, '')
    .trim()
    .split(/[\s/&-]+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0].charAt(0)}${words[1].charAt(0)}`.toUpperCase();
  }
  return (words[0] || nameEn).slice(0, 2).toUpperCase();
}

const UNCRAFTABLE_TRAIT_LOOKUP: Map<string, Set19TraitDef> = (() => {
  const map = new Map<string, Set19TraitDef>();
  for (const tr of SET19_TRAITS) {
    const idTail = tr.id.replace(/^tft\d+_/i, '');
    const keys = [
      foldToken(tr.id),
      foldToken(idTail),
      foldToken(tr.name),
      foldToken(tr.nameEn),
    ];
    for (const k of keys) {
      if (k && !map.has(k)) {
        map.set(k, tr);
      }
    }
  }
  return map;
})();

function looksLikeEmblemInput(value?: string | null): boolean {
  if (!value || typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  const folded = foldToken(trimmed);
  return (
    lower.includes('emblem') ||
    lower.startsWith('ấn ') ||
    lower.startsWith('an ') ||
    folded.startsWith('an') && folded.length > 4 && UNCRAFTABLE_TRAIT_LOOKUP.has(folded.slice(2)) ||
    folded.endsWith('emblem') ||
    folded.endsWith('emblemitem')
  );
}

function extractEmblemTraitCandidate(value: string): string {
  let s = value.trim();
  if (s.includes('/')) {
    s = (s.split('/').pop() || s).split(/[?#]/)[0];
  }
  s = s.replace(/\.(png|dds|tex)$/i, '');
  s = s.replace(/^tft\d+_item_/i, '');
  s = s.replace(/^tft_item_/i, '');
  s = s.replace(/^tft\d+_emblem_/i, '');
  s = s.replace(/^emblem_/i, '');
  s = s.replace(/^ấn\s+/i, '');
  s = s.replace(/^an\s+/i, '');
  s = s.replace(/emblemitem$/i, '');
  s = s.replace(/emblem$/i, '');
  return foldToken(s);
}

/**
 * Resolves ANY Set 19 Emblem — all 16 craftable Spatula/Frying Pan emblems PLUS
 * any uncraftable Set 19 trait emblem — into complete SVG crest + trait icon metadata.
 */
export function resolveEmblemCrestVisual(
  emblemIdOrName?: string | null,
  fallbackName?: string | null
): ResolvedEmblemCrest | null {
  const craftable: Set19EmblemVisual | null = getSet19EmblemVisual(
    emblemIdOrName,
    fallbackName
  );

  if (craftable) {
    const palette =
      TRAIT_PALETTES[craftable.traitId.toLowerCase()] ??
      (craftable.accentType === 'band'
        ? DEFAULT_BAND_PALETTE
        : DEFAULT_CLASS_PALETTE);
    return {
      id: craftable.id,
      nameVi: craftable.nameVi,
      nameEn: craftable.nameEn,
      traitId: craftable.traitId,
      traitIconUrl: craftable.traitIconUrl,
      iconUrl: craftable.iconUrl,
      baseComponentId: craftable.baseComponentId,
      accentType: craftable.accentType,
      isCraftable: true,
      monogram: craftable.monogram,
      palette,
    };
  }

  // Fallback: uncraftable Set 19 trait emblems (e.g. `TFT19_Item_TrueDamageEmblemItem`, `Ấn Jazz`, `EDM Emblem`)
  const candidates = [emblemIdOrName, fallbackName].filter(
    (c): c is string => typeof c === 'string' && c.trim().length > 0
  );
  if (!candidates.some((c) => looksLikeEmblemInput(c))) {
    return null;
  }

  for (const cand of candidates) {
    const traitKey = extractEmblemTraitCandidate(cand);
    if (!traitKey) continue;
    const trait = UNCRAFTABLE_TRAIT_LOOKUP.get(traitKey);
    if (trait) {
      const palette =
        TRAIT_PALETTES[trait.id.toLowerCase()] ??
        (trait.type === 'band' ? DEFAULT_BAND_PALETTE : DEFAULT_CLASS_PALETTE);
      const canonicalEmblemId = `TFT19_Item_${trait.id.replace(/^TFT19_/i, '')}EmblemItem`;
      const officialItemUrl =
        officialArt('item', canonicalEmblemId) ??
        officialArt('item', `DA_${trait.id.replace(/^TFT19_/i, '')}19_Emblem`);
      const officialTraitUrl = officialArt('trait', trait.id);
      return {
        id: canonicalEmblemId,
        nameVi: `Ấn ${trait.name}`,
        nameEn: `${trait.nameEn} Emblem`,
        traitId: trait.id,
        traitIconUrl: officialTraitUrl ?? trait.iconUrl,
        iconUrl:
          officialItemUrl ??
          // no Data Dragon asset for this (e.g. Hyperpop emblem)
          (({ tft19_choreographer: '/emblem/choreographer.png', tft19_hyperpop: '/emblem/hyperpop.png', tft19_jazz: '/emblem/jazz.png', tft19_juggernaut: '/emblem/juggernaut.png', tft19_manager: '/emblem/manager.png', tft19_truedamage: '/emblem/true-damage.png' } as Record<string, string>)[trait.id.toLowerCase()] ??
          officialTraitUrl ??
          trait.iconUrl),
        baseComponentId: 'Uncraftable',
        accentType: trait.type,
        isCraftable: false,
        monogram: buildMonogram(trait.nameEn),
        palette,
      };
    }
  }

  return null;
}

export interface EmblemCompositeIconProps {
  emblemIdOrName: string;
  fallbackName?: string;
  iconUrl?: string;
  size?: number;
  className?: string;
  roundedClassName?: string;
  showCraftPip?: boolean;
}

export const EmblemCompositeIcon: React.FC<EmblemCompositeIconProps> = ({
  emblemIdOrName,
  fallbackName,
  iconUrl,
  size = 28,
  className,
  roundedClassName,
  showCraftPip = true,
}) => {
  const uid = useId().replace(/:/g, '');
  const crest: ResolvedEmblemCrest | null = resolveEmblemCrestVisual(
    emblemIdOrName,
    fallbackName
  );
  const authenticStandalone = isAuthenticSet19EmblemPng(iconUrl)
    ? iconUrl
    : crest && isAuthenticSet19EmblemPng(crest.iconUrl)
    ? crest.iconUrl
    : null;

  const [standaloneError, setStandaloneError] = useState(false);
  const [traitError, setTraitError] = useState(false);
  const [pipError, setPipError] = useState(false);

  useEffect(() => {
    setStandaloneError(false);
    setTraitError(false);
  }, [emblemIdOrName, fallbackName, iconUrl]);

  const radiusClass =
    roundedClassName ?? (size <= 20 ? 'rounded-[3px]' : 'rounded-md');

  // 1. If Riot/CDragon publishes an authentic standalone Set 19 emblem PNG, render it directly.
  if (authenticStandalone && !standaloneError) {
    return (
      <div
        className={cn(
          'relative inline-flex items-center justify-center shrink-0 select-none overflow-hidden bg-[var(--bg-slot)] border border-[var(--border-strong)]',
          radiusClass,
          className
        )}
        style={{ width: size, height: size }}
      >
        <Image
          src={authenticStandalone}
          alt={crest?.nameVi || fallbackName || emblemIdOrName}
          width={size}
          height={size}
          className="w-full h-full object-cover"
          unoptimized
          onError={() => setStandaloneError(true)}
        />
      </div>
    );
  }

  // 2. Bespoke SVG Metallic Heraldic Crest composing the authentic Trait Icon inside
  //    a trait-keyed deep jewel enamel medallion with Gold (Spatula) / Bronze (Frying Pan)
  //    / Platinum (Uncraftable) beveled metal frame — high contrast in both Dark & Light modes.
  const traitSrc = crest?.traitIconUrl || '';
  const monogram =
    crest?.monogram ||
    buildMonogram(fallbackName || emblemIdOrName);
  const palette = crest?.palette ?? DEFAULT_BAND_PALETTE;
  const baseComp = crest?.baseComponentId ?? 'Spatula';
  const isSpatula = baseComp === 'Spatula';
  const isFryingPan = baseComp === 'FryingPan';

  // Metallic bezel stops by craft origin
  const bezelStops = isSpatula
    ? { top: '#FEF3C7', mid: '#EAB308', low: '#B45309', dark: '#5C2B06' }
    : isFryingPan
    ? { top: '#FFEDD5', mid: '#EA580C', low: '#9A3412', dark: '#451A03' }
    : { top: '#F1F5F9', mid: '#94A3B8', low: '#475569', dark: '#1E293B' };

  const traitSize = Math.max(9, Math.round(size * 0.54));
  const pipSize = Math.max(10, Math.min(15, Math.round(size * 0.36)));
  const shouldShowPip =
    showCraftPip && size >= 22 && Boolean(crest?.isCraftable);
  const pipUrl = isFryingPan ? FRYING_PAN_PIP_URL : SPATULA_PIP_URL;

  const rimGradId = `emb-rim-${uid}`;
  const jewelGradId = `emb-jewel-${uid}`;
  const sheenGradId = `emb-sheen-${uid}`;

  return (
    <div
      className={cn(
        'relative inline-flex items-center justify-center shrink-0 select-none',
        radiusClass,
        className
      )}
      style={{ width: size, height: size }}
      title={crest?.nameVi || fallbackName}
      data-emblem-crest={crest?.traitId || 'generic'}
    >
      {/* Bespoke Metallic Heraldic Crest Frame SVG */}
      <svg
        viewBox="0 0 40 40"
        width={size}
        height={size}
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={rimGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={bezelStops.top} />
            <stop offset="38%" stopColor={bezelStops.mid} />
            <stop offset="78%" stopColor={bezelStops.low} />
            <stop offset="100%" stopColor={bezelStops.dark} />
          </linearGradient>
          <radialGradient id={jewelGradId} cx="42%" cy="34%" r="68%">
            <stop offset="0%" stopColor={palette.core} />
            <stop offset="56%" stopColor={palette.mid} />
            <stop offset="100%" stopColor={palette.deep} />
          </radialGradient>
          <linearGradient id={sheenGradId} x1="0%" y1="0%" x2="85%" y2="85%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
            <stop offset="42%" stopColor="#FFFFFF" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
          </linearGradient>
        </defs>

        {/* Outer obsidian tile backdrop so square containers never bleed */}
        <rect
          x="0.5"
          y="0.5"
          width="39"
          height="39"
          rx="5.5"
          fill="#101218"
          stroke={bezelStops.dark}
          strokeWidth="1"
        />

        {/* Beveled Metallic Crest Shield (Pointed bottom crest for Bands, Octagonal plate for Classes) */}
        {isSpatula ? (
          <>
            <path
              d="M20 2.2 L35.2 7.6 L35.2 23.2 C35.2 30.8 28.4 35.6 20 38.2 C11.6 35.6 4.8 30.8 4.8 23.2 L4.8 7.6 Z"
              fill={`url(#${rimGradId})`}
            />
            <path
              d="M20 4.6 L32.8 9.2 L32.8 22.8 C32.8 29.1 27.1 33.2 20 35.4 C12.9 33.2 7.2 29.1 7.2 22.8 L7.2 9.2 Z"
              fill={`url(#${jewelGradId})`}
            />
            <path
              d="M20 4.6 L32.8 9.2 L32.8 22.8 C32.8 29.1 27.1 33.2 20 35.4 C12.9 33.2 7.2 29.1 7.2 22.8 L7.2 9.2 Z"
              fill={`url(#${sheenGradId})`}
              stroke={palette.highlight}
              strokeOpacity="0.45"
              strokeWidth="0.9"
            />
            {/* Top Crown Gem Notch */}
            <polygon
              points="20,1.6 22.3,4.2 20,6.2 17.7,4.2"
              fill={bezelStops.top}
              stroke={bezelStops.dark}
              strokeWidth="0.5"
            />
          </>
        ) : (
          <>
            <polygon
              points="11,2.6 29,2.6 37.4,11 37.4,29 29,37.4 11,37.4 2.6,29 2.6,11"
              fill={`url(#${rimGradId})`}
            />
            <polygon
              points="12.2,5.1 27.8,5.1 34.9,12.2 34.9,27.8 27.8,34.9 12.2,34.9 5.1,27.8 5.1,12.2"
              fill={`url(#${jewelGradId})`}
            />
            <polygon
              points="12.2,5.1 27.8,5.1 34.9,12.2 34.9,27.8 27.8,34.9 12.2,34.9 5.1,27.8 5.1,12.2"
              fill={`url(#${sheenGradId})`}
              stroke={palette.highlight}
              strokeOpacity="0.45"
              strokeWidth="0.9"
            />
            {/* Side Wing Rivets (Frying Pan / Uncraftable Crest Detail) */}
            <circle cx="4.1" cy="20" r="1.15" fill={bezelStops.top} />
            <circle cx="35.9" cy="20" r="1.15" fill={bezelStops.top} />
          </>
        )}
      </svg>

      {/* Authentic Trait Icon Embossed inside Jewel Medallion (bright ivory on deep jewel = crisp in Dark & Light) */}
      <span className="relative z-10 inline-flex items-center justify-center pointer-events-none">
        {traitSrc && !traitError ? (
          <Image
            src={traitSrc}
            alt={crest?.nameVi || fallbackName || emblemIdOrName}
            width={traitSize}
            height={traitSize}
            className="object-contain"
            style={{
              width: traitSize,
              height: traitSize,
              filter:
                'brightness(1.22) contrast(1.1) drop-shadow(0 1px 1.6px rgba(0, 0, 0, 0.92))',
            }}
            unoptimized
            onError={() => setTraitError(true)}
          />
        ) : (
          <span
            className="font-bold uppercase tracking-tight leading-none text-white"
            style={{
              fontSize: Math.max(7, Math.round(size * 0.3)),
              textShadow: '0 1px 2px rgba(0, 0, 0, 0.9)',
            }}
          >
            {monogram}
          </span>
        )}
      </span>

      {/* Flush Corner Spatula / Frying Pan Origin Badge (never clipped by overflow-hidden parents) */}
      {shouldShowPip && (
        <span
          className="absolute bottom-0 right-0 z-20 rounded-[3px] overflow-hidden bg-[#111318] flex items-center justify-center shadow-sm pointer-events-none"
          style={{
            width: pipSize,
            height: pipSize,
            border: `1px solid ${bezelStops.mid}`,
          }}
          aria-hidden="true"
        >
          {!pipError ? (
            <Image
              src={pipUrl}
              alt=""
              width={pipSize}
              height={pipSize}
              className="w-full h-full object-cover"
              unoptimized
              onError={() => setPipError(true)}
            />
          ) : (
            <span
              className="text-micro font-bold leading-none"
              style={{ color: bezelStops.top }}
            >
              {isFryingPan ? 'P' : 'S'}
            </span>
          )}
        </span>
      )}
    </div>
  );
};

export default EmblemCompositeIcon;
