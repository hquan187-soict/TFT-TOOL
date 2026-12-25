'use client';

import type { BoardObjectType, BuilderSpecialState } from '@/types/tft';
import { usePreferences } from '@/context/PreferencesContext';
import { SET19_SPECIALS } from '@/lib/data/set19-specials';
import Image from 'next/image';
import {
  Crosshair,
  Music2,
  CircleDot,
  Landmark,
  HeartCrack,
  Sun,
  X,
} from 'lucide-react';

export type SpecialPlacementTool = 'spotlight' | BoardObjectType | null;

export const BOARD_OBJECT_OPTIONS = [
  {
    type: 'beach_instrument',
    catalogId: 'beach-instrument',
    icon: Music2,
    shortVi: 'Nhạc Cụ',
    shortEn: 'Instrument',
  },
  {
    type: 'dummy_standard',
    catalogId: 'dummify',
    icon: CircleDot,
    shortVi: 'Hình Nhân',
    shortEn: 'Dummy',
  },
  {
    type: 'dummy_tower',
    catalogId: 'tower-dummy',
    icon: Landmark,
    shortVi: 'The Tower',
    shortEn: 'The Tower',
  },
  {
    type: 'dummy_sacrificial',
    catalogId: 'sacrificial-dummy',
    icon: HeartCrack,
    shortVi: 'Hiến Tế',
    shortEn: 'Sacrificial',
  },
] as const;

interface SpecialBoardToolbarProps {
  activeTool: SpecialPlacementTool;
  onSelectTool: (tool: SpecialPlacementTool) => void;
  boardObjects: NonNullable<BuilderSpecialState['boardObjects']>;
  spotlightHex: BuilderSpecialState['spotlightHex'];
  onClearSpotlight: () => void;
  hereIAmEnabled: boolean;
  onToggleHereIAm: () => void;
}

export function SpecialBoardToolbar({
  activeTool,
  onSelectTool,
  boardObjects,
  spotlightHex,
  onClearSpotlight,
  hereIAmEnabled,
  onToggleHereIAm,
}: SpecialBoardToolbarProps) {
  const { language, t } = usePreferences();
  const isEn = language === 'en';
  const beachCount = boardObjects.filter(
    (object) => object.type === 'beach_instrument'
  ).length;
  const spotlight = SET19_SPECIALS.find(
    (special) => special.id === 'spotlight-hex'
  );

  return (
    <div
      className="studio-tools flex flex-wrap items-center gap-2"
      aria-label={isEn ? 'Special board tools' : 'Công cụ ô đặc biệt'}
    >
      {/* Left: Deployable Board Objects */}
      <div className="flex flex-wrap items-center gap-1">
        <span className="text-caption font-semibold text-on-surface-muted mr-0.5">
          {isEn ? 'Objects' : 'Vật thể'}
        </span>
        {BOARD_OBJECT_OPTIONS.map((option) => {
          const special = SET19_SPECIALS.find(
            (item) => item.id === option.catalogId
          );
          const disabled =
            option.type === 'beach_instrument' && beachCount === 0;
          const isActive = activeTool === option.type;
          const image =
            option.type === 'dummy_tower'
              ? '/builder/hinh-nhan-hoa.png'
              : option.type.startsWith('dummy_')
                ? '/builder/hinh-nhan.png'
                : '';

          return (
            <button
              key={option.type}
              type="button"
              draggable={!disabled}
              onDragStart={(event) =>
                event.dataTransfer.setData(
                  'text/plain',
                  JSON.stringify({
                    type: 'toolbar-object',
                    objectType: option.type,
                  })
                )
              }
              disabled={disabled}
              aria-pressed={isActive}
              onClick={() =>
                onSelectTool(isActive ? null : option.type)
              }
              title={isEn ? special?.descriptionEn : special?.descriptionVi}
              className="station-button station-secondary inline-flex items-center justify-center gap-1 rounded-md px-2 text-caption font-bold"
            >
              {image ? (
                <Image
                  src={image}
                  alt=""
                  width={16}
                  height={16}
                  unoptimized
                  draggable={false}
                  className="h-3.5 w-3.5 object-contain"
                />
              ) : (
                <option.icon className="h-3.5 w-3.5 text-on-surface" />
              )}
              <span>{isEn ? option.shortEn : option.shortVi}</span>
              {option.type === 'beach_instrument' && (
                <span className="tabular-nums text-caption text-on-surface-subtle">
                  {beachCount}/2
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-1">
        <span className="text-caption font-bold">{t('builder_special_hexes')}</span>
        <button
          type="button"
          aria-pressed={hereIAmEnabled}
          onClick={onToggleHereIAm}
          title={
            isEn
              ? 'Here I Am: gold aura on hex (4,7)'
              : 'Là Ta Đây: hào quang vàng tại ô (4,7)'
          }
          className="station-button station-secondary inline-flex items-center justify-center gap-1 rounded-md px-2 text-caption font-bold"
        >
          <Crosshair className="h-3 w-3" />
          <span>{isEn ? 'Here I Am (4,7)' : 'Là Ta Đây (4,7)'}</span>
        </button>

        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            aria-pressed={activeTool === 'spotlight' || Boolean(spotlightHex)}
            onClick={() =>
              onSelectTool(activeTool === 'spotlight' ? null : 'spotlight')
            }
            title={isEn ? spotlight?.descriptionEn : spotlight?.descriptionVi}
            className="station-button station-secondary inline-flex items-center justify-center gap-1 rounded-md px-2 text-caption font-bold"
          >
            <Sun className="h-3.5 w-3.5" />
            <span>
              {isEn
                ? spotlightHex
                  ? 'Spotlight: On'
                  : 'Spotlight Hex'
                : spotlightHex
                  ? 'Ô Tâm Điểm: Bật'
                  : 'Ô Tâm Điểm'}
            </span>
          </button>

          {spotlightHex && (
            <button
              type="button"
              onClick={onClearSpotlight}
              title={isEn ? 'Remove Spotlight' : 'Xóa ô Tâm Điểm'}
              aria-label={isEn ? 'Remove Spotlight' : 'Xóa ô Tâm Điểm'}
              className="h-10 w-10 md:h-7 md:w-7 inline-flex items-center justify-center rounded-sm bg-surface-container border border-hairline-strong text-on-surface-muted hover:text-delta-bad hover:border-delta-bad transition-colors duration-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
