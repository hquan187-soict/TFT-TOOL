'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { SupportedLanguage } from '@/types/tft';
import { CompStageBoard, CompStageId } from '@/lib/comps/stage-boards';
import { cn } from '@/lib/utils';

export interface StageBoardSwitcherProps {
  stages: CompStageBoard[];
  activeStageId: CompStageId;
  onChangeStage: (stageId: CompStageId) => void;
  language: SupportedLanguage;
}

export const StageBoardSwitcher: React.FC<StageBoardSwitcherProps> = ({
  stages,
  activeStageId,
  onChangeStage,
  language,
}) => {
  const isEn = language === 'en';
  const activeIndex = Math.max(
    0,
    stages.findIndex((s) => s.id === activeStageId)
  );
  const activeStage = stages[activeIndex] ?? stages[stages.length - 1];

  const handlePrev = () => {
    if (stages.length <= 1) return;
    const prevIdx = (activeIndex - 1 + stages.length) % stages.length;
    onChangeStage(stages[prevIdx].id);
  };

  const handleNext = () => {
    if (stages.length <= 1) return;
    const nextIdx = (activeIndex + 1) % stages.length;
    onChangeStage(stages[nextIdx].id);
  };

  if (!activeStage) return null;

  return (
    <div className="flex flex-col gap-2">
      {/* Crisp Horizontal Underline Phase Tabs */}
      <div className="flex items-end justify-between gap-2 border-b border-hairline">
        <div
          role="tablist"
          aria-label={
            isEn ? 'Match stage boards' : 'Bàn cờ theo giai đoạn trận đấu'
          }
          className="flex items-center gap-4 overflow-x-auto scrollbar-none"
        >
          {stages.map((stage) => {
            const isActive = stage.id === activeStage.id;
            const stageLabel = isEn ? stage.labelEn : stage.labelVi;
            const lvRange = isEn ? stage.levelRangeEn : stage.levelRangeVi;
            return (
              <button
                key={stage.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onChangeStage(stage.id)}
                className={cn(
                  'pb-2 px-0.5 -mb-px border-b-2 inline-flex items-center gap-1.5 font-label text-xs font-semibold transition-colors duration-100 whitespace-nowrap cursor-pointer tabular-nums',
                  isActive
                    ? 'border-primary text-on-surface'
                    : 'border-transparent text-on-surface-muted hover:text-on-surface'
                )}
              >
                <span>{stageLabel}</span>
                <span
                  className={cn(
                    'font-mono text-[11px]',
                    isActive ? 'text-primary-text' : 'text-on-surface-subtle'
                  )}
                >
                  {lvRange}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 pb-1.5 shrink-0">
          <span className="hidden sm:inline-flex items-center font-mono text-[11px] text-on-surface-subtle tabular-nums">
            {activeStage.units.length} {isEn ? 'units' : 'tướng'}
          </span>

          {stages.length > 1 && (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrev}
                aria-label={isEn ? 'Previous stage' : 'Giai đoạn trước'}
                className="w-6 h-6 inline-flex items-center justify-center rounded-sm bg-surface-low border border-hairline text-on-surface-muted hover:text-on-surface hover:border-hairline-strong transition-colors duration-100 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label={isEn ? 'Next stage' : 'Giai đoạn tiếp theo'}
                className="w-6 h-6 inline-flex items-center justify-center rounded-sm bg-surface-low border border-hairline text-on-surface-muted hover:text-on-surface hover:border-hairline-strong transition-colors duration-100 cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Stage Tactical Tip */}
      <div className="px-2.5 py-1.5 rounded-sm bg-surface-low border border-hairline flex items-start gap-2 text-xs leading-snug">
        <span className="font-mono text-[11px] font-semibold text-primary-text shrink-0">
          {isEn ? activeStage.labelEn : activeStage.labelVi}:
        </span>
        <span className="text-on-surface-muted line-clamp-2">
          {isEn ? activeStage.tipEn : activeStage.tipVi}
        </span>
      </div>
    </div>
  );
};

export default StageBoardSwitcher;
