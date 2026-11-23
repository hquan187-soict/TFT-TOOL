'use client';

import type { BoardObjectType, BuilderSpecialState } from '@/types/tft';
import { usePreferences } from '@/context/PreferencesContext';
import { SET19_SPECIALS } from '@/lib/data/set19-specials';
import Image from 'next/image';
import { Crosshair, Music2, CircleDot, Landmark, HeartCrack, Plus, X } from 'lucide-react';

export type SpecialPlacementTool = 'spotlight' | BoardObjectType | null;

export const BOARD_OBJECT_OPTIONS = [
  { type: 'beach_instrument', catalogId: 'beach-instrument', icon: Music2, shortVi: 'Nhạc Cụ', shortEn: 'Instrument' },
  { type: 'dummy_standard', catalogId: 'dummify', icon: CircleDot, shortVi: 'Hình Nhân', shortEn: 'Dummy' },
  { type: 'dummy_tower', catalogId: 'tower-dummy', icon: Landmark, shortVi: 'The Tower', shortEn: 'The Tower' },
  { type: 'dummy_sacrificial', catalogId: 'sacrificial-dummy', icon: HeartCrack, shortVi: 'Hiến Tế', shortEn: 'Sacrificial' },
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
  const { language } = usePreferences();
  const isEn = language === 'en';
  const beachCount = boardObjects.filter((object) => object.type === 'beach_instrument').length;
  const spotlight = SET19_SPECIALS.find((special) => special.id === 'spotlight-hex');
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5" aria-label={isEn ? 'Special board tools' : 'Công cụ ô đặc biệt'}>
      <span className="shrink-0 pr-1 text-[10px] font-semibold text-[var(--text-muted)]">{isEn ? 'Board' : 'Sân'}</span>
      <button type="button" aria-pressed={activeTool === 'spotlight'} onClick={() => onSelectTool(activeTool === 'spotlight' ? null : 'spotlight')} title={isEn ? spotlight?.descriptionEn : spotlight?.descriptionVi} className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${activeTool === 'spotlight' ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)] text-[var(--accent-primary)]' : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}`}>
        <Crosshair className="h-3 w-3" />{isEn ? 'Spotlight' : 'Tâm Điểm'}
      </button>
      {spotlightHex && <button type="button" onClick={onClearSpotlight} title={isEn ? 'Remove Spotlight' : 'Xóa Ô Tâm Điểm'} aria-label={isEn ? 'Remove Spotlight' : 'Xóa Ô Tâm Điểm'} className="rounded-md p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"><X className="h-3 w-3" /></button>}
      <span className="h-4 w-px shrink-0 bg-[var(--divider-hairline)]" aria-hidden="true" />
      {BOARD_OBJECT_OPTIONS.map((option) => {
        const special = SET19_SPECIALS.find((item) => item.id === option.catalogId);
        const disabled = option.type === 'beach_instrument' && beachCount === 0;
        const image = option.type === 'dummy_tower' ? '/builder/hinh-nhan-hoa.png' : option.type.startsWith('dummy_') ? '/builder/hinh-nhan.png' : '';
        return <button key={option.type} type="button" draggable={!disabled} onDragStart={(event) => event.dataTransfer.setData('text/plain', JSON.stringify({ type: 'toolbar-object', objectType: option.type }))} disabled={disabled} aria-pressed={activeTool === option.type} onClick={() => onSelectTool(activeTool === option.type ? null : option.type)} title={isEn ? special?.descriptionEn : special?.descriptionVi} className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] disabled:cursor-not-allowed disabled:opacity-40 ${activeTool === option.type ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)] text-[var(--accent-primary)]' : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}`}>
          {image ? <Image src={image} alt="" width={18} height={18} unoptimized className="h-4 w-4 object-contain" /> : <option.icon className="h-4 w-4" />}{isEn ? option.shortEn : option.shortVi}{option.type === 'beach_instrument' && <span className="tabular-nums opacity-70">{beachCount}/2</span>}
        </button>;
      })}
      <span className="h-4 w-px shrink-0 bg-[var(--divider-hairline)]" aria-hidden="true" />
      <button type="button" aria-pressed={hereIAmEnabled} onClick={onToggleHereIAm} title={isEn ? 'Here I Am: gold aura on hex (4,7)' : 'Là Ta Đây: hào quang vàng tại ô (4,7)'} className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${hereIAmEnabled ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)] text-[var(--accent-primary)]' : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}`}><Plus className="h-3 w-3" />{isEn ? 'Here I Am' : 'Là Ta Đây'}</button>
    </div>
  );
}
