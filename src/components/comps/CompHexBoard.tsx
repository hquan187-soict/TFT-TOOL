'use client';

import React, { useId, useMemo, useState } from 'react';
import Image from 'next/image';
import {
  BoardObjectType,
  BoardUnit,
  BuilderSpecialState,
  CompUnit,
  HexPosition,
  SupportedLanguage,
} from '@/types/tft';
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
import {
  isRakanUnit,
  reconcileBoardObjects,
  requiredBoardObjects,
} from '@/lib/builder/board-objects';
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
        top: '#34D399',
        mid: '#1FA876',
        bottom: '#147A54',
        base: '#1FA876',
      };
    case 3:
      return {
        top: '#609AE6',
        mid: '#3B77C9',
        bottom: '#255394',
        base: '#3B77C9',
      };
    case 4:
      return {
        top: '#C779E8',
        mid: '#B055D6',
        bottom: '#8234A6',
        base: '#B055D6',
      };
    case 5:
      return {
        top: '#F0C36D',
        mid: '#D9A441',
        bottom: '#A67822',
        base: '#D9A441',
      };
    case 7:
      return {
        top: '#4FD1C5',
        mid: '#D9A441',
        bottom: '#4FD1C5',
        base: '#4FD1C5',
      };
    case 1:
    default:
      return {
        top: '#95908B',
        mid: '#7B7672',
        bottom: '#5C5753',
        base: '#7B7672',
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

function SpecialCellOverlay({
  objectType,
  cloneUnit,
  isAura,
  isSpotlight,
  isHereIAm,
  isEn,
}: Pick<
  HexCellProps,
  'objectType' | 'cloneUnit' | 'isAura' | 'isSpotlight' | 'isHereIAm'
> & { isEn: boolean }) {
  const objectOption = BOARD_OBJECT_OPTIONS.find(
    (option) => option.type === objectType
  );
  const special =
    objectOption &&
    SET19_SPECIALS.find((item) => item.id === objectOption.catalogId);
  return (
    <>
      {(isAura || isSpotlight || isHereIAm) && (
        <svg
          viewBox="0 0 56 64"
          className="pointer-events-none absolute inset-0 z-10 h-full w-full"
          aria-hidden="true"
        >
          {isAura && (
            <polygon
              points={INNER_BEVEL_POINTS}
              fill="rgba(217, 164, 65, 0.22)"
              stroke="var(--accent-gold)"
              strokeWidth="1.8"
            />
          )}
          {isSpotlight && (
            <polygon
              points={OUTER_HEX_POINTS}
              fill="none"
              stroke="var(--accent-solid)"
              strokeWidth="2"
            />
          )}
          {isHereIAm && (
            <polygon
              points={INNER_BEVEL_POINTS}
              fill="rgba(201, 50, 36, 0.2)"
              stroke="var(--accent-solid)"
              strokeWidth="1.8"
            />
          )}
        </svg>
      )}
      {isSpotlight && (
        <span className="pointer-events-none absolute bottom-1 left-0.5 z-20 rounded-sm bg-surface-lowest border border-hairline px-1 font-mono text-[9px] font-bold text-primary-text">
          {isEn ? 'Spot' : 'Tâm'}
        </span>
      )}
      {isHereIAm && (
        <span className="pointer-events-none absolute -bottom-3 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-sm bg-surface-lowest border border-hairline px-1 font-mono text-[9px] font-bold text-primary-text">
          +15%
        </span>
      )}
      {objectOption && (
        <span
          title={`${isEn ? special?.nameEn : special?.nameVi}: ${
            isEn ? special?.descriptionEn : special?.descriptionVi
          }`}
          className="pointer-events-none absolute inset-0 z-20"
        >
          <BoardObjectTile type={objectType!} isEn={isEn} clone={cloneUnit} />
        </span>
      )}
      {objectType && !objectOption && (
        <span className="pointer-events-none absolute inset-0 z-20">
          <BoardObjectTile type={objectType} isEn={isEn} clone={cloneUnit} />
        </span>
      )}
    </>
  );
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
  const starLevel =
    coreMeta?.starLevel ??
    (unit && 'star_level' in unit ? unit.star_level : undefined);
  const isTwoSlot = unit
    ? isTwoSlotUnit(unit) || coreMeta?.slotsRequired === 2
    : false;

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
      const special = SET19_SPECIALS.find(
        (item) => item.group === 'equipable' && item.id === raw
      );
      const resolved =
        resolveItem(raw, { index, lang }) ?? resolveByIconUrl?.(raw) ?? null;
      return {
        raw,
        iconUrl: resolved?.iconUrl,
        id: special?.apiNameMatch ?? resolved?.id ?? raw,
        name: special
          ? lang === 'en'
            ? special.nameEn
            : special.nameVi
          : resolved?.name ?? raw,
        special,
      };
    });
  }, [unit?.items, coreMeta?.bisItems, index, lang, resolveByIconUrl]);

  const visibleStarBadge: { text: string; className: string } | null = (() => {
    if (!unit || !starLevel) return null;
    if (starLevel === 4) {
      return {
        text: '★★★★',
        className: 'text-[var(--cost-7)] border-[var(--cost-7)] bg-surface-lowest',
      };
    }
    if (starLevel === 3) {
      return {
        text: '★★★',
        className: 'text-secondary border-secondary bg-surface-lowest',
      };
    }
    if (
      starLevel === 2 &&
      (coreMeta?.isCarry || coreMeta?.isMainTank || equippedItems.length > 0)
    ) {
      return {
        text: '★★',
        className: 'text-on-surface border-hairline-strong bg-surface-lowest',
      };
    }
    return null;
  })();

  const frameGradId = `hex-stroke-${uid}`;

  // ── Empty Sumi-Ink Hex Tile ────────────────────────────────────────────────
  if (!unit) {
    const zoneAccent =
      zone === 'frontline' ? 'var(--tier-c)' : 'var(--accent-solid)';
    return (
      <div
        className="relative select-none shrink-0 w-[var(--hex-width)] aspect-[48/55]"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 56 64"
          className="w-full h-full block"
          overflow="visible"
        >
          <polygon
            points={OUTER_HEX_POINTS}
            fill="var(--bg-container)"
            stroke="var(--border-subtle)"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <polygon
            points={INNER_BEVEL_POINTS}
            fill="var(--bg-slot)"
            fillOpacity="0.45"
            stroke="var(--border-subtle)"
            strokeOpacity="0.5"
            strokeWidth="0.75"
            strokeLinejoin="round"
          />
          <circle
            cx="28"
            cy="32"
            r="1.3"
            fill={zoneAccent}
            fillOpacity="0.28"
          />
        </svg>
        <SpecialCellOverlay
          objectType={objectType}
          isAura={isAura}
          isSpotlight={isSpotlight}
          isHereIAm={isHereIAm}
          isEn={lang === 'en'}
        />
      </div>
    );
  }

  // ── Occupied Champion Hex Tile (Crisp Cost Frame, Zero Neon Glow) ──────────
  return (
    <div className="relative select-none shrink-0 w-[var(--hex-width)] aspect-[48/55] group">
      <EntityTrigger
        type="unit"
        id={canonicalUnitId}
        ariaLabel={displayName}
        className="block w-full h-full"
      >
        <div className="relative w-full h-full transition-transform duration-100 group-hover:scale-[1.05]">
          <div
            className="absolute inset-0 overflow-hidden flex items-center justify-center bg-surface-lowest"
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
                className="w-full h-full flex items-center justify-center bg-surface-lowest font-mono text-[10px] font-bold"
                style={{ color: strokePalette.base }}
              >
                {displayName.slice(0, 3).toUpperCase()}
              </div>
            )}
          </div>

          <svg
            viewBox="0 0 56 64"
            className="absolute inset-0 w-full h-full pointer-events-none"
            overflow="visible"
            aria-hidden="true"
          >
            <defs>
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
            </defs>

            <polygon
              points={OUTER_HEX_POINTS}
              fill="none"
              stroke="var(--bg-slot)"
              strokeWidth="3.8"
              strokeLinejoin="round"
            />
            <polygon
              points={OUTER_HEX_POINTS}
              fill="none"
              stroke={`url(#${frameGradId})`}
              strokeWidth={isCost7 ? '2.8' : '2.4'}
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </EntityTrigger>

      {/* Star Badge Above Hex */}
      {visibleStarBadge && (
        <span
          className={cn(
            'absolute -top-[6px] left-1/2 -translate-x-1/2 z-20 pointer-events-none px-1 py-px rounded-sm border font-mono text-[8px] font-bold leading-none tracking-tighter whitespace-nowrap',
            visibleStarBadge.className
          )}
          aria-hidden="true"
        >
          {visibleStarBadge.text}
        </span>
      )}

      {/* 2-Slot Unit Footprint Stamp */}
      {isTwoSlot && (
        <span
          className="absolute top-[10px] -right-[4px] z-20 pointer-events-none px-1 py-px rounded-sm bg-surface-lowest border border-[var(--cost-7)] font-mono text-[8px] font-bold leading-none text-[var(--cost-7)]"
          aria-hidden="true"
        >
          2Ô
        </span>
      )}

      {/* Anchored BiS Mini-Items */}
      {equippedItems.length > 0 && (
        <div className="absolute -bottom-[5px] left-1/2 -translate-x-1/2 flex items-center justify-center gap-[2px] z-20">
          {equippedItems.map((it, idx) =>
            it.special && !it.special.apiNameMatch ? (
              <span
                key={`${it.id}-${idx}`}
                title={`${it.name}: ${
                  lang === 'en'
                    ? it.special.descriptionEn
                    : it.special.descriptionVi
                }`}
                className="inline-flex h-[15px] w-[15px] items-center justify-center rounded-sm border border-primary bg-surface-lowest text-primary-text"
              >
                <ScrollText className="h-[11px] w-[11px]" aria-hidden="true" />
              </span>
            ) : (
              <EntityTrigger
                key={`${it.id}-${idx}`}
                type="item"
                id={it.id}
                ariaLabel={it.name}
              >
                <span className="inline-flex items-center justify-center rounded-sm bg-surface-lowest">
                  <ItemIcon
                    item={it.id}
                    iconUrl={it.iconUrl}
                    name={it.name}
                    size={15}
                    showTooltip={false}
                  />
                </span>
              </EntityTrigger>
            )
          )}
        </div>
      )}
      <SpecialCellOverlay
        objectType={objectType}
        cloneUnit={cloneUnit}
        isAura={isAura}
        isSpotlight={isSpotlight}
        isHereIAm={isHereIAm}
        isEn={lang === 'en'}
      />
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
}) => {
  const isEn = language === 'en';
  const boardChampions = useMemo(
    () =>
      boardPositioning.map((position) => {
        const core = coreUnits.find(
          (unit) => unit.champion_id === position.champion_id
        );
        const resolved = resolveUnit(position.champion_id, {
          index: resolverIndex,
        });
        return {
          champion_id: position.champion_id,
          name: core?.name || resolved?.nameEn || '',
          row: position.row,
          col: position.col,
          items: position.items?.length
            ? position.items
            : core?.bis_items ?? [],
          traits: resolved?.traitsEn ?? [],
        };
      }),
    [boardPositioning, coreUnits, resolverIndex]
  );

  const derivedObjects = useMemo(() => {
    const counts = new Map<string, number>();
    for (const unit of boardChampions)
      for (const trait of new Set(unit.traits))
        counts.set(trait, (counts.get(trait) ?? 0) + 1);
    return reconcileBoardObjects(
      boardObjects,
      boardChampions,
      requiredBoardObjects(
        boardChampions,
        [...counts].map(([traitName, count]) => ({ traitName, count }))
      )
    );
  }, [boardObjects, boardChampions]);

  const rakan = boardChampions.find(isRakanUnit);
  const rakanCore =
    rakan && coreUnits.find((unit) => unit.champion_id === rakan.champion_id);
  const cloneUnit: BoardUnit | null = rakan
    ? {
        champion_id: rakan.champion_id,
        name: rakan.name,
        row: 0,
        col: 0,
        cost: rakanCore?.cost || 7,
        star_level: rakanCore?.star_level || 2,
        items: rakan.items,
        icon_url:
          rakanCore?.icon_url ||
          resolveUnit(rakan.champion_id, { index: resolverIndex })?.iconUrl ||
          '',
      }
    : null;

  const objectMap = useMemo(
    () =>
      new Map(
        derivedObjects.map((object) => [`${object.row}-${object.col}`, object])
      ),
    [derivedObjects]
  );

  const auraHexes = useMemo(
    () =>
      new Set(
        derivedObjects
          .filter((object) => object.type === 'beach_instrument')
          .flatMap((object) =>
            getAdjacentHexes(object.row, object.col).map(
              (hex) => `${hex.row}-${hex.col}`
            )
          )
      ),
    [derivedObjects]
  );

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
          'flex items-center gap-[var(--hex-gap)]',
          isOddRow ? 'pl-[var(--hex-offset)] -mt-[6px]' : 'pr-[var(--hex-offset)]'
        )}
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
              isSpotlight={
                spotlightHex?.row === row && spotlightHex?.col === col
              }
              isHereIAm={hereIAmEnabled && row === 3 && col === 6}
            />
          );
        })}
      </div>
    );
  };

  return (
    <div className="reticle-frame bg-surface-low border border-hairline rounded-sm p-3 sm:p-3.5">
      {/* Header Strip */}
      <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-hairline">
        <div className="flex items-center gap-1.5 min-w-0 font-mono text-[11px] font-semibold">
          <span className="text-primary-text shrink-0">HEX //</span>
          <span className="text-on-surface truncate">
            {headerTitle ??
              (isEn ? '28-Hex Positioning Board' : 'Sơ đồ đội hình 4×7')}
          </span>
        </div>
        <span className="font-mono text-[11px] text-on-surface-subtle shrink-0 hidden sm:inline">
          {headerSubtitle ??
            (isEn ? 'Challenger Positioning' : 'Đội hình chuẩn Thách Đấu')}
        </span>
      </div>

      {/* Scrollable 28-Hex Honeycomb Grid (Single-Layer Surface) */}
      <div className="w-full overflow-x-auto select-none scrollbar-none">
        <div className="mx-auto py-1 [--hex-width:min(7.5vw,48px)] [--hex-gap:2px] sm:[--hex-width:48px] sm:[--hex-gap:4px] [--hex-offset:calc((var(--hex-width)+var(--hex-gap))/2)]">
          <div className="flex items-stretch justify-center gap-1 sm:gap-2.5">
            {/* Left Zone Rail (Frontline / Backline) */}
            <div className="w-9 sm:w-[62px] shrink-0 flex flex-col justify-between py-1">
              <div className="flex-1 flex items-center justify-end gap-1.5 pr-0.5">
                <div className="flex flex-col items-end text-right leading-tight">
                  <span className="font-mono text-[10px] font-bold text-tier-c">
                    {isEn ? 'Front' : 'Tiền tuyến'}
                  </span>
                  <span className="font-mono text-[10px] tabular-nums text-on-surface-subtle">
                    {isEn ? 'R1–2' : 'H1–2'}
                  </span>
                </div>
                <div
                  className="w-[2px] self-stretch my-0.5 bg-tier-c rounded-none"
                  aria-hidden="true"
                />
              </div>

              <div className="h-[10px] flex items-center justify-end pr-0.5">
                <div className="w-4 border-t border-hairline-strong" />
              </div>

              <div className="flex-1 flex items-center justify-end gap-1.5 pr-0.5">
                <div className="flex flex-col items-end text-right leading-tight">
                  <span className="font-mono text-[10px] font-bold text-primary-text">
                    {isEn ? 'Back' : 'Hậu phương'}
                  </span>
                  <span className="font-mono text-[10px] tabular-nums text-on-surface-subtle">
                    {isEn ? 'R3–4' : 'H3–4'}
                  </span>
                </div>
                <div
                  className="w-[2px] self-stretch my-0.5 bg-primary rounded-none"
                  aria-hidden="true"
                />
              </div>
            </div>

            {/* 4×7 Staggered Honeycomb Matrix */}
            <div className="flex flex-col py-1">
              <div className="flex flex-col">
                {FRONTLINE_ROWS.map((row) => renderRow(row, 'frontline'))}
              </div>

              <div
                className="my-[3px] mx-2 border-t border-dashed border-hairline"
                aria-hidden="true"
              />

              <div className="flex flex-col">
                {BACKLINE_ROWS.map((row) => renderRow(row, 'backline'))}
              </div>
            </div>
          </div>

          {/* Stitch Cost Border Legend */}
          <div className="w-full flex items-center justify-center flex-wrap gap-3 sm:gap-4 font-mono text-[11px] text-on-surface-subtle mt-3 pt-2.5 border-t border-hairline tabular-nums">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-none bg-cost-1" /> 1g
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-none bg-cost-2" /> 2g
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-none bg-cost-3" /> 3g
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-none bg-cost-4" /> 4g
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-none bg-cost-5" /> 5g
            </span>
            <span className="inline-flex items-center gap-1 font-bold text-[var(--cost-7)]">
              <span className="w-2 h-2 rounded-none bg-[var(--cost-7)]" /> 7g
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompHexBoard;
