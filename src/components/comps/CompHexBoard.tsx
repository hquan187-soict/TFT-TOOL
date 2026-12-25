'use client';

import React, { useMemo, useState } from 'react';
import { UnitStars } from '@/components/ui/UnitStars';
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
import { cn, getCostBorderColor } from '@/lib/utils';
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

interface CoreUnitMeta {
  starLevel?: 1 | 2 | 3 | 4;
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
        <span className="pointer-events-none absolute bottom-1 left-0.5 z-20 rounded-xs bg-surface-lowest border border-hairline px-1 tabular-nums text-micro font-bold text-primary-text">
          {isEn ? 'Spot' : 'Tâm'}
        </span>
      )}
      {isHereIAm && (
        <span className="pointer-events-none absolute -bottom-3 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-xs bg-surface-lowest border border-hairline px-1 tabular-nums text-micro font-bold text-primary-text">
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
  const [imgErr, setImgErr] = useState(false);

  const resolvedUnit = useMemo(() => {
    if (!unit) return null;
    return resolveUnit(unit.champion_id, { index, lang });
  }, [unit, index, lang]);

  const cost = resolvedUnit?.cost ?? unit?.cost ?? 1;
  const isCost7 = cost === 7;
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
        id: resolved?.id ?? special?.apiNameMatch ?? raw,
        iconUrl: resolved?.iconUrl,
        name: special
          ? lang === 'en'
            ? special.nameEn
            : special.nameVi
          : resolved?.name ?? raw,
        special,
      };
    });
  }, [unit?.items, coreMeta?.bisItems, index, lang, resolveByIconUrl]);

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
            stroke="var(--edge)"
            strokeWidth="2.5"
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
                className="w-full h-full flex items-center justify-center bg-surface-lowest tabular-nums text-caption font-bold"
                style={{ color: 'var(--text-primary)' }}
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
              stroke={getCostBorderColor(cost)}
              strokeWidth={isCost7 ? '2.8' : '2.4'}
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </EntityTrigger>

      {/* Star Badge Above Hex */}
      {starLevel && (
        <UnitStars
          level={starLevel}
          label={lang === 'en' ? `${starLevel}-star unit` : `Tướng ${starLevel} sao`}
          className="hex-stars"
        />
      )}

      {isTwoSlot && (
        <span
          className="absolute top-[10px] -right-[4px] z-20 pointer-events-none px-1 py-px rounded-xs bg-surface-lowest border border-[var(--cost-7)] tabular-nums text-micro font-bold leading-none text-on-surface"
          aria-hidden="true"
        >
          2Ô
        </span>
      )}

      {/* Anchored BiS Mini-Items */}
      {equippedItems.length > 0 && (
        <div className="hex-items absolute -bottom-[2px] left-1/2 -translate-x-1/2 flex items-center justify-center gap-[2px] z-20">
          {equippedItems.map((it, idx) =>
            it.special && !it.iconUrl && !it.special.apiNameMatch ? (
              <EntityTrigger
                key={`${it.id}-${idx}`}
                type="item"
                id={it.id}
                ariaLabel={it.name}
                className="h-[15px] w-[15px] items-center justify-center border border-primary bg-surface-lowest text-primary-text"
              >
                <ScrollText className="h-[11px] w-[11px]" aria-hidden="true" />
              </EntityTrigger>
            ) : (
              <EntityTrigger
                key={`${it.id}-${idx}`}
                type="item"
                id={it.id}
                ariaLabel={it.name}
              >
                <span className="inline-flex items-center justify-center rounded-xs bg-surface-lowest">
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
    <div className="comp-board">
      {/* Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-x-2 mb-2">
        <div className="flex items-center gap-1.5 min-w-0 tabular-nums text-caption font-semibold">
          <span className="text-on-surface">
            {headerTitle ??
              (isEn ? '28-Hex Positioning Board' : 'Sơ đồ đội hình 4×7')}
          </span>
        </div>
        <span className="tabular-nums text-caption text-on-surface-subtle">
          {headerSubtitle ??
            (isEn ? 'Challenger Positioning' : 'Đội hình chuẩn Thách Đấu')}
        </span>
      </div>

      <div className="board-grid select-none">
        <div className="mx-auto">
          <div className="flex items-stretch justify-center gap-1">
            {/* Left Zone Rail (Frontline / Backline) */}
            <div className="w-[60px] shrink-0 flex flex-col justify-between py-1">
              <div className="flex-1 flex items-center justify-end gap-1.5 pr-0.5">
                <div className="flex flex-col items-end text-right leading-tight">
                  <span className="text-caption font-semibold text-on-surface-muted">
                    {isEn ? 'Front' : 'Tiền tuyến'}
                  </span>
                  <span className="tabular-nums text-caption text-on-surface-subtle">
                    {isEn ? 'R1–2' : 'H1–2'}
                  </span>
                </div>
                <div
                  className="w-[2px] self-stretch my-0.5 bg-hairline-strong rounded-none"
                  aria-hidden="true"
                />
              </div>

              <div className="h-[10px] flex items-center justify-end pr-0.5">
                <div className="w-4 border-t border-hairline-strong" />
              </div>

              <div className="flex-1 flex items-center justify-end gap-1.5 pr-0.5">
                <div className="flex flex-col items-end text-right leading-tight">
                  <span className="text-caption font-semibold text-on-surface-muted">
                    {isEn ? 'Back' : 'Hậu phương'}
                  </span>
                  <span className="tabular-nums text-caption text-on-surface-subtle">
                    {isEn ? 'R3–4' : 'H3–4'}
                  </span>
                </div>
                <div
                  className="w-[2px] self-stretch my-0.5 bg-hairline-strong rounded-none"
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

          {/* Champion cost legend */}
          <div className="w-full flex items-center justify-center flex-wrap gap-2 tabular-nums text-caption text-on-surface-subtle mt-3 pt-2.5 border-t border-hairline">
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
            <span className="inline-flex items-center gap-1 font-bold text-on-surface">
              <span className="w-2 h-2 rounded-none bg-[var(--cost-7)]" /> 7g
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompHexBoard;
