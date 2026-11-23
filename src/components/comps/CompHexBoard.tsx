'use client';

import React, { useId, useMemo, useState } from 'react';
import Image from 'next/image';
import { BoardObjectType, BoardUnit, BuilderSpecialState, CompUnit, HexPosition, SupportedLanguage } from '@/types/tft';
import {
  EntityResolverIndex,
  ResolvedItem,
  resolveItem,
  resolveUnit,
} from '@/lib/adapters/entity-resolver';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { cn } from '@/lib/utils';
import { getAdjacentHexes } from '@/lib/builder/hex-adjacency';
import { SET19_SPECIALS } from '@/lib/data/set19-specials';
import { BOARD_OBJECT_OPTIONS } from '@/components/builder/SpecialBoardToolbar';
import { BoardObjectTile } from '@/components/builder/BoardObjectTile';
import { isRakanUnit, reconcileBoardObjects, requiredBoardObjects } from '@/lib/builder/board-objects';
import { isTwoSlotUnit } from '@/lib/adapters/set-mechanic';
import { ScrollText } from 'lucide-react';

const FRONTLINE_ROWS = [0, 1] as const;
const BACKLINE_ROWS = [2, 3] as const;
const BOARD_COLS = [0, 1, 2, 3, 4, 5, 6] as const;

// Pointy-top regular hexagon vertices inside 56×64 SVG coordinate box
const OUTER_HEX_POINTS = '28,1.8 53.5,16.4 53.5,47.6 28,62.2 2.5,47.6 2.5,16.4';
const INNER_BEVEL_POINTS = '28,5.4 50.2,18.2 50.2,45.8 28,58.6 5.8,45.8 5.8,18.2';
const PORTRAIT_CLIP_PATH =
  'polygon(50% 4.5%, 94% 27.2%, 94% 72.8%, 50% 95.5%, 6% 72.8%, 6% 27.2%)';

interface CostStrokePalette {
  top: string;
  mid: string;
  bottom: string;
  base: string;
}

function getCostStrokePalette(cost: number): CostStrokePalette {
  switch (cost) {
    case 2:
      return {
        top: '#4ade80',
        mid: '#22c55e',
        bottom: '#15803d',
        base: '#22c55e',
      };
    case 3:
      return {
        top: '#60a5fa',
        mid: '#3b82f6',
        bottom: '#1d4ed8',
        base: '#3b82f6',
      };
    case 4:
      return {
        top: '#c084fc',
        mid: '#a855f7',
        bottom: '#7e22ce',
        base: '#a855f7',
      };
    case 5:
      return {
        top: '#fde047',
        mid: '#eab308',
        bottom: '#a16207',
        base: '#eab308',
      };
    case 7:
      return {
        top: '#2dd4bf',
        mid: '#f5c518',
        bottom: '#c084fc',
        base: '#2dd4bf',
      };
    case 1:
    default:
      return {
        top: '#94a3b8',
        mid: '#64748b',
        bottom: '#475569',
        base: '#64748b',
      };
  }
}

interface CoreUnitMeta {
  starLevel?: 1 | 2 | 3 | 4;
  isCarry: boolean;
  isMainTank: boolean;
  bisItems: string[];
  slotsRequired?: number;
}

interface HexCellProps {
  row: number;
  col: number;
  zone: 'frontline' | 'backline';
  unit?: HexPosition | BoardUnit;
  coreMeta?: CoreUnitMeta;
  index: EntityResolverIndex;
  lang: SupportedLanguage;
  resolveByIconUrl?: (url: string) => ResolvedItem | null;
  objectType?: BoardObjectType;
  cloneUnit?: BoardUnit | null;
  isAura?: boolean;
  isSpotlight?: boolean;
  isHereIAm?: boolean;
}

function SpecialCellOverlay({ objectType, cloneUnit, isAura, isSpotlight, isHereIAm, isEn }: Pick<HexCellProps, 'objectType' | 'cloneUnit' | 'isAura' | 'isSpotlight' | 'isHereIAm'> & { isEn: boolean }) {
  const objectOption = BOARD_OBJECT_OPTIONS.find((option) => option.type === objectType);
  const special = objectOption && SET19_SPECIALS.find((item) => item.id === objectOption.catalogId);
  return <>
    {(isAura || isSpotlight || isHereIAm) && <svg viewBox="0 0 56 64" className="pointer-events-none absolute inset-0 z-10 h-full w-full" aria-hidden="true">
      {isAura && <polygon points={INNER_BEVEL_POINTS} fill="rgba(245, 197, 24, 0.27)" stroke="var(--accent-primary)" strokeWidth="2" />}
      {isSpotlight && <polygon points={OUTER_HEX_POINTS} fill="none" stroke="var(--accent-primary)" strokeWidth="2" />}
      {isHereIAm && <polygon points={INNER_BEVEL_POINTS} fill="rgba(245, 197, 24, 0.23)" stroke="var(--accent-primary)" strokeWidth="2" />}
    </svg>}
    {isSpotlight && <span className="pointer-events-none absolute bottom-1 left-0.5 z-20 rounded-sm bg-[var(--bg-surface)] px-0.5 text-[7px] font-bold text-[var(--accent-primary)]">{isEn ? 'Spotlight' : 'Tâm Điểm'}</span>}
    {isHereIAm && <span className="pointer-events-none absolute -bottom-3 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-sm bg-[var(--bg-surface)] px-1 text-[8px] font-bold text-[var(--accent-primary)]">+15% {isEn ? 'DMG/AS' : 'ST/AS'}</span>}
    {objectOption && <span title={`${isEn ? special?.nameEn : special?.nameVi}: ${isEn ? special?.descriptionEn : special?.descriptionVi}`} className="pointer-events-none absolute inset-0 z-20"><BoardObjectTile type={objectType!} isEn={isEn} clone={cloneUnit} /></span>}
    {objectType && !objectOption && <span className="pointer-events-none absolute inset-0 z-20"><BoardObjectTile type={objectType} isEn={isEn} clone={cloneUnit} /></span>}
  </>;
}

const HexCell: React.FC<HexCellProps> = ({
  zone,
  unit,
  coreMeta,
  index,
  lang,
  resolveByIconUrl,
  objectType,
  cloneUnit,
  isAura,
  isSpotlight,
  isHereIAm,
}) => {
  const uid = useId().replace(/:/g, '');
  const [imgErr, setImgErr] = useState(false);

  const resolvedUnit = useMemo(() => {
    if (!unit) return null;
    return resolveUnit(unit.champion_id, { index, lang });
  }, [unit, index, lang]);

  const cost = resolvedUnit?.cost ?? unit?.cost ?? 1;
  const isCost7 = cost === 7;
  const strokePalette = getCostStrokePalette(cost);
  const starLevel = coreMeta?.starLevel ?? (unit && 'star_level' in unit ? unit.star_level : undefined);
  const isTwoSlot = unit ? isTwoSlotUnit(unit) || coreMeta?.slotsRequired === 2 : false;

  const displayName =
    resolvedUnit?.name ||
    (unit
      ? unit.champion_id
          .replace(/^DA_\d+_/, '')
          .replace(/^DA_/, '')
          .replace(/^TFT\d+_/, '')
          .replace(/\d+$/, '')
      : '');
  const iconUrl = resolvedUnit?.iconUrl || unit?.icon_url || '';
  const canonicalUnitId = resolvedUnit?.id || unit?.champion_id || '';

  const equippedItems = useMemo(() => {
    const rawItems =
      unit?.items && unit.items.length > 0
        ? unit.items
        : coreMeta?.bisItems ?? [];
    if (rawItems.length === 0) return [];
    return rawItems.slice(0, 3).map((raw) => {
      const special = SET19_SPECIALS.find((item) => item.group === 'equipable' && item.id === raw);
      const resolved =
        resolveItem(raw, { index, lang }) ?? resolveByIconUrl?.(raw) ?? null;
      return {
        raw,
        id: special?.apiNameMatch ?? resolved?.id ?? raw,
        name: special ? (lang === 'en' ? special.nameEn : special.nameVi) : resolved?.name ?? raw,
        special,
      };
    });
  }, [unit?.items, coreMeta?.bisItems, index, lang, resolveByIconUrl]);

  // Show ★★★★ / ★★★ always; show compact silver ★★ for marked 2★ carries, main tanks, or itemized units
  const visibleStarBadge: { text: string; className: string } | null = (() => {
    if (!unit || !starLevel) return null;
    if (starLevel === 4) {
      return {
        text: '★★★★',
        className:
          'text-cyan-300 border-cyan-400/70 bg-[#0d1117]/95 shadow-[0_1px_4px_rgba(34,211,238,0.35)]',
      };
    }
    if (starLevel === 3) {
      return {
        text: '★★★',
        className:
          'text-[#fde047] border-[#eab308]/75 bg-[#12100a]/95 shadow-[0_1px_4px_rgba(234,179,8,0.35)]',
      };
    }
    if (
      starLevel === 2 &&
      (coreMeta?.isCarry || coreMeta?.isMainTank || equippedItems.length > 0)
    ) {
      return {
        text: '★★',
        className:
          'text-slate-200 border-slate-400/55 bg-[#111319]/92',
      };
    }
    return null;
  })();

  const frameGradId = `hex-stroke-${uid}`;
  const emptyShadeId = `hex-empty-${uid}`;

  // ── Empty Tactical Hex Tile ────────────────────────────────────────────────
  if (!unit) {
    const zoneAccent =
      zone === 'frontline' ? 'var(--tier-c)' : 'var(--accent-primary)';
    return (
      <div
        className="relative select-none shrink-0 w-[48px] h-[55px]"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 56 64"
          className="w-full h-full block"
          overflow="visible"
        >
          <defs>
            <linearGradient id={emptyShadeId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="var(--bg-elevated)" stopOpacity="0.45" />
              <stop offset="100%" stopColor="var(--bg-slot)" stopOpacity="1" />
            </linearGradient>
          </defs>
          {/* Base recessed slot hex */}
          <polygon
            points={OUTER_HEX_POINTS}
            fill="var(--bg-slot)"
            stroke="var(--border-subtle)"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Subtle inner bevel shade for depth in both Dark & Light themes */}
          <polygon
            points={INNER_BEVEL_POINTS}
            fill={`url(#${emptyShadeId})`}
            stroke="var(--border-subtle)"
            strokeOpacity="0.55"
            strokeWidth="0.75"
            strokeLinejoin="round"
          />
          {/* Subtle tactical center pip */}
          <circle
            cx="28"
            cy="32"
            r="1.35"
            fill={zoneAccent}
            fillOpacity="0.22"
          />
        </svg>
        <SpecialCellOverlay objectType={objectType} isAura={isAura} isSpotlight={isSpotlight} isHereIAm={isHereIAm} isEn={lang === 'en'} />
      </div>
    );
  }

  // ── Occupied Champion Hex Tile ─────────────────────────────────────────────
  return (
    <div
      className="relative select-none shrink-0 w-[48px] h-[55px] group"
      style={{
        filter: isCost7
          ? 'drop-shadow(0 0 6px var(--cost-7-glow))'
          : undefined,
      }}
    >
      {/* Unit Trigger (sibling to star badge & equipped item triggers for 0ms instant hover swap) */}
      <EntityTrigger
        type="unit"
        id={canonicalUnitId}
        ariaLabel={displayName}
        className="block w-full h-full"
      >
        <div className="relative w-full h-full transition-transform duration-150 group-hover:scale-[1.06]">
          {/* Clipped Champion Portrait */}
          <div
            className="absolute inset-0 overflow-hidden flex items-center justify-center bg-[var(--bg-page)]"
            style={{ clipPath: PORTRAIT_CLIP_PATH }}
          >
            {!imgErr && iconUrl ? (
              <Image
                src={iconUrl}
                alt={displayName}
                width={48}
                height={55}
                className="w-full h-full object-cover scale-110"
                unoptimized
                onError={() => setImgErr(true)}
              />
            ) : (
              <div
                className="w-full h-full flex items-center justify-center bg-[var(--bg-slot)] text-[10px] font-black"
                style={{ color: strokePalette.base }}
              >
                {displayName.slice(0, 3)}
              </div>
            )}
            {/* Subtle bottom vignette so anchored BiS mini-items pop crisply */}
            <div
              className="absolute inset-x-0 bottom-0 h-5 pointer-events-none"
              style={{
                background:
                  'linear-gradient(to top, rgba(10, 12, 16, 0.72), transparent)',
              }}
            />
          </div>

          {/* Crisp SVG Cost-Colored Hexagon Frame Overlay (perfectly even diagonals, zero jagged CSS clip edges) */}
          <svg
            viewBox="0 0 56 64"
            className="absolute inset-0 w-full h-full pointer-events-none"
            overflow="visible"
            aria-hidden="true"
          >
            <defs>
              {isCost7 ? (
                <linearGradient
                  id={frameGradId}
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="#2dd4bf" />
                  <stop offset="30%" stopColor="#38bdf8" />
                  <stop offset="55%" stopColor="#f5c518" />
                  <stop offset="80%" stopColor="#c084fc" />
                  <stop offset="100%" stopColor="#2dd4bf" />
                </linearGradient>
              ) : (
                <linearGradient
                  id={frameGradId}
                  x1="15%"
                  y1="0%"
                  x2="85%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor={strokePalette.top} />
                  <stop offset="50%" stopColor={strokePalette.mid} />
                  <stop offset="100%" stopColor={strokePalette.bottom} />
                </linearGradient>
              )}
            </defs>

            {/* Dark outer contour for crisp separation against Light & Dark canvases */}
            <polygon
              points={OUTER_HEX_POINTS}
              fill="none"
              stroke="rgba(10, 12, 16, 0.65)"
              strokeWidth="4.2"
              strokeLinejoin="round"
            />
            {/* Cost-colored metallic hex stroke */}
            <polygon
              points={OUTER_HEX_POINTS}
              fill="none"
              stroke={`url(#${frameGradId})`}
              strokeWidth={isCost7 ? '3.1' : '2.7'}
              strokeLinejoin="round"
            />
            {/* Subtle top specular edge highlight */}
            <polyline
              points="5.5,18 28,4.6 50.5,18"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity={isCost7 ? '0.55' : '0.28'}
              strokeWidth="0.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </EntityTrigger>

      {/* Mini Star Badge at Top Edge (sibling OUTSIDE clip-path -> NEVER clipped) */}
      {visibleStarBadge && (
        <span
          className={cn(
            'absolute -top-[6px] left-1/2 -translate-x-1/2 z-20 pointer-events-none px-1 py-px rounded-[3px] border text-[7px] font-black leading-none tracking-[-0.5px] whitespace-nowrap',
            visibleStarBadge.className
          )}
          aria-hidden="true"
        >
          {visibleStarBadge.text}
        </span>
      )}

      {/* Subtle 2-Slot Footprint Micro-Indicator (e.g. Baron Nashor 7g) */}
      {isTwoSlot && (
        <span
          className="absolute top-[11px] -right-[4px] z-20 pointer-events-none px-1 py-px rounded-[3px] text-[7px] font-black leading-none border"
          style={{
            color: 'var(--cost-7)',
            backgroundColor: '#0e1319',
            borderColor: 'var(--cost-7)',
          }}
          aria-hidden="true"
        >
          2Ô
        </span>
      )}

      {/* Compact 1–3 BiS Item Mini-Icons Anchored Along Bottom Edge (sibling triggers) */}
      {equippedItems.length > 0 && (
        <div className="absolute -bottom-[5px] left-1/2 -translate-x-1/2 flex items-center justify-center gap-[2px] z-20">
          {equippedItems.map((it, idx) => (
            it.special && !it.special.apiNameMatch ? <span key={`${it.id}-${idx}`} title={`${it.name}: ${lang === 'en' ? it.special.descriptionEn : it.special.descriptionVi}`} className="inline-flex h-[15px] w-[15px] items-center justify-center rounded-[3px] border border-[var(--accent-primary)] bg-[var(--bg-slot)] text-[var(--accent-primary)]"><ScrollText className="h-[11px] w-[11px]" aria-hidden="true" /></span> :
            <EntityTrigger key={`${it.id}-${idx}`} type="item" id={it.id} ariaLabel={it.name}>
              <span className="inline-flex items-center justify-center rounded-[3px] shadow-[0_1px_3px_rgba(0,0,0,0.65)] ring-1 ring-[#0b0d12]/80"><ItemIcon item={it.id} name={it.name} size={15} showTooltip={false} /></span>
            </EntityTrigger>
          ))}
        </div>
      )}
      <SpecialCellOverlay objectType={objectType} cloneUnit={cloneUnit} isAura={isAura} isSpotlight={isSpotlight} isHereIAm={isHereIAm} isEn={lang === 'en'} />
    </div>
  );
};

export interface CompHexBoardProps {
  boardPositioning: HexPosition[];
  coreUnits: CompUnit[];
  resolverIndex: EntityResolverIndex;
  language: SupportedLanguage;
  resolveByIconUrl?: (url: string) => ResolvedItem | null;
  headerTitle?: string;
  headerSubtitle?: string;
  boardObjects?: BuilderSpecialState['boardObjects'];
  spotlightHex?: BuilderSpecialState['spotlightHex'];
  hereIAmEnabled?: boolean;
  hereIAmUnit?: BoardUnit | null;
}

export const CompHexBoard: React.FC<CompHexBoardProps> = ({
  boardPositioning,
  coreUnits,
  resolverIndex,
  language,
  resolveByIconUrl,
  headerTitle,
  headerSubtitle,
  boardObjects = [],
  spotlightHex,
  hereIAmEnabled = false,
  hereIAmUnit,
}) => {
  const isEn = language === 'en';
  const boardChampions = useMemo(() => boardPositioning.map((position) => {
    const core = coreUnits.find((unit) => unit.champion_id === position.champion_id);
    const resolved = resolveUnit(position.champion_id, { index: resolverIndex });
    return { champion_id: position.champion_id, name: core?.name || resolved?.nameEn || '', row: position.row, col: position.col, items: position.items?.length ? position.items : core?.bis_items ?? [], traits: resolved?.traitsEn ?? [] };
  }), [boardPositioning, coreUnits, resolverIndex]);
  const derivedObjects = useMemo(() => {
    const counts = new Map<string, number>();
    for (const unit of boardChampions) for (const trait of new Set(unit.traits)) counts.set(trait, (counts.get(trait) ?? 0) + 1);
    return reconcileBoardObjects(boardObjects, boardChampions, requiredBoardObjects(boardChampions, [...counts].map(([traitName, count]) => ({ traitName, count }))));
  }, [boardObjects, boardChampions]);
  const rakan = boardChampions.find(isRakanUnit);
  const rakanCore = rakan && coreUnits.find((unit) => unit.champion_id === rakan.champion_id);
  const cloneUnit: BoardUnit | null = rakan ? { champion_id: rakan.champion_id, name: rakan.name, row: 0, col: 0, cost: rakanCore?.cost || 7, star_level: rakanCore?.star_level || 2, items: rakan.items, icon_url: rakanCore?.icon_url || resolveUnit(rakan.champion_id, { index: resolverIndex })?.iconUrl || '' } : null;
  const objectMap = useMemo(() => new Map(derivedObjects.map((object) => [`${object.row}-${object.col}`, object])), [derivedObjects]);
  const auraHexes = useMemo(() => new Set(derivedObjects.filter((object) => object.type === 'beach_instrument').flatMap((object) => getAdjacentHexes(object.row, object.col).map((hex) => `${hex.row}-${hex.col}`))), [derivedObjects]);

  const { posMap, coreMetaByUnitId } = useMemo(() => {
    const pMap = new Map<string, HexPosition>();
    for (const pos of boardPositioning) {
      pMap.set(`${pos.row}-${pos.col}`, pos);
    }

    const metaMap = new Map<string, CoreUnitMeta>();
    for (const u of coreUnits) {
      const meta: CoreUnitMeta = {
        starLevel: u.star_level,
        isCarry: Boolean(u.is_carry),
        isMainTank: Boolean(u.is_main_tank),
        bisItems: u.bis_items ?? [],
        slotsRequired: u.slots_required,
      };
      const resolved = resolveUnit(u.champion_id, { index: resolverIndex });
      if (resolved) {
        metaMap.set(resolved.id, meta);
        metaMap.set(resolved.id.toLowerCase(), meta);
      }
      metaMap.set(u.champion_id, meta);
      metaMap.set(u.champion_id.toLowerCase(), meta);
    }

    return { posMap: pMap, coreMetaByUnitId: metaMap };
  }, [boardPositioning, coreUnits, resolverIndex]);

  const renderRow = (row: number, zone: 'frontline' | 'backline') => {
    const isOddRow = row % 2 === 1;
    return (
      <div
        key={row}
        className={cn(
          'flex items-center gap-[4px]',
          row === 1 || row === 3 ? '-mt-[6px]' : ''
        )}
        style={{
          paddingLeft: isOddRow ? '26px' : '0px',
          paddingRight: isOddRow ? '0px' : '26px',
        }}
      >
        {BOARD_COLS.map((col) => {
          const unit = posMap.get(`${row}-${col}`);
          const resolved = unit
            ? resolveUnit(unit.champion_id, { index: resolverIndex })
            : null;
          const coreMeta = unit
            ? coreMetaByUnitId.get(resolved?.id ?? '') ??
              coreMetaByUnitId.get(unit.champion_id.toLowerCase())
            : undefined;
          const object = objectMap.get(`${row}-${col}`);

          return (
            <HexCell
              key={`${row}-${col}`}
              row={row}
              col={col}
              zone={zone}
              unit={unit}
              coreMeta={coreMeta}
              index={resolverIndex}
              lang={language}
              resolveByIconUrl={resolveByIconUrl}
              objectType={object?.type}
              cloneUnit={object?.type === 'rakan_clone' ? cloneUnit : null}
              isAura={auraHexes.has(`${row}-${col}`)}
              isSpotlight={spotlightHex?.row === row && spotlightHex?.col === col}
              isHereIAm={hereIAmEnabled && row === 3 && col === 6}
            />
          );
        })}
      </div>
    );
  };

  return (
    <div className="bg-[var(--bg-surface)] p-3 sm:p-4 rounded-lg border border-[var(--border-subtle)]">
      {/* Header Strip */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] font-bold text-[var(--text-primary)] uppercase tracking-wider truncate">
            {headerTitle ??
              (isEn
                ? '28-Hex Positioning Board'
                : 'Trận Địa 28 Ô (Cuối Trận)')}
          </span>
          <span className="text-[9px] font-mono font-bold tabular-nums px-1.5 py-0.5 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-muted)] shrink-0">
            4×7
          </span>
        </div>
        <span className="text-[10px] text-[var(--text-muted)] font-medium shrink-0 hidden sm:inline">
          {headerSubtitle ??
            (isEn ? 'Challenger Positioning' : 'Đội Hình Chuẩn Thách Đấu')}
        </span>
      </div>

      {/* Scrollable Tactical Frame (responsive on mobile, zero horizontal clipping) */}
      <div className="w-full overflow-x-auto select-none">
        <div className="min-w-[462px] mx-auto bg-[var(--bg-elevated)]/65 rounded-lg border border-[var(--border-subtle)] px-3 py-3">
          {/* Vertical Zone Layout: Left Zone Margin Rail + 4×7 Honeycomb Grid */}
          <div className="flex items-stretch justify-center gap-2.5">
            {/* Left Vertical Zone Margin (Rows 1–2 Frontline / Tiền Tuyến · Rows 3–4 Backline / Hậu Phương) */}
            <div className="w-[60px] sm:w-[66px] shrink-0 flex flex-col justify-between py-1">
              {/* Frontline Bracket (Rows 1–2) */}
              <div className="flex-1 flex items-center justify-end gap-1.5 pr-0.5">
                <div className="flex flex-col items-end text-right leading-tight">
                  <span
                    className="text-[9px] font-extrabold uppercase tracking-wider leading-[1.15]"
                    style={{ color: 'var(--tier-c)' }}
                  >
                    {isEn ? 'Frontline' : 'Tiền Tuyến'}
                  </span>
                  <span className="text-[8px] font-mono tabular-nums text-[var(--text-muted)] mt-0.5">
                    {isEn ? 'R1–2' : 'H1–2'}
                  </span>
                </div>
                <div
                  className="w-[3px] self-stretch my-0.5 rounded-full relative"
                  style={{
                    backgroundColor: 'var(--tier-c)',
                    opacity: 0.85,
                  }}
                  aria-hidden="true"
                />
              </div>

              {/* Midfield Divider Tick */}
              <div className="h-[10px] flex items-center justify-end pr-0.5">
                <div className="w-4 border-t border-dashed border-[var(--border-strong)]" />
              </div>

              {/* Backline Bracket (Rows 3–4) */}
              <div className="flex-1 flex items-center justify-end gap-1.5 pr-0.5">
                <div className="flex flex-col items-end text-right leading-tight">
                  <span className="text-[9px] font-extrabold uppercase tracking-wider leading-[1.15] text-[var(--accent-primary)]">
                    {isEn ? 'Backline' : 'Hậu Phương'}
                  </span>
                  <span className="text-[8px] font-mono tabular-nums text-[var(--text-muted)] mt-0.5">
                    {isEn ? 'R3–4' : 'H3–4'}
                  </span>
                </div>
                <div
                  className="w-[3px] self-stretch my-0.5 rounded-full"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    opacity: 0.85,
                  }}
                  aria-hidden="true"
                />
              </div>
            </div>

            {/* 4×7 Staggered Honeycomb Matrix (grouped into Frontline R1–2 & Backline R3–4) */}
            <div className="flex flex-col py-1.5">
              {/* Frontline Zone (Rows 0–1) */}
              <div className="flex flex-col">
                {FRONTLINE_ROWS.map((row) => renderRow(row, 'frontline'))}
              </div>

              {/* Subtle Midfield Horizon Line between Row 2 and Row 3 */}
              <div
                className="my-[3px] mx-2 border-t border-dashed border-[var(--border-subtle)]"
                aria-hidden="true"
              />

              {/* Backline Zone (Rows 2–3) */}
              <div className="flex flex-col">
                {BACKLINE_ROWS.map((row) => renderRow(row, 'backline'))}
              </div>
            </div>
          </div>

          {/* Cost Border Legend */}
          <div className="w-full flex items-center justify-center flex-wrap gap-3 sm:gap-4 text-[10px] text-[var(--text-muted)] font-medium mt-3 pt-2 border-t border-[var(--border-subtle)] tabular-nums">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-[2px] bg-[#64748b]" /> 1g
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-[2px] bg-[#22c55e]" /> 2g
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-[2px] bg-[#3b82f6]" /> 3g
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-[2px] bg-[#a855f7]" /> 4g
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-[2px] bg-[#eab308]" /> 5g
            </span>
            <span
              className="flex items-center gap-1 font-semibold"
              style={{ color: 'var(--cost-7)' }}
            >
              <span
                className="w-2.5 h-2.5 rounded-[3px] border cost-7-prismatic"
                style={{ backgroundColor: 'var(--cost-7-bg)' }}
              />
              7g
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompHexBoard;
