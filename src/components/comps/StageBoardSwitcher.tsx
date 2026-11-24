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
    <div className="space-y-2">
      {/* Compact Segmented Stage Switcher w/ Prev/Next Chevrons */}
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 rounded-[8px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] p-0.5 w-full sm:w-auto">
          {stages.length > 1 && (
            <button
              type="button"
              onClick={handlePrev}
              aria-label={isEn ? 'Previous stage' : 'Giai đoạn trước'}
              className="h-7 w-7 inline-flex items-center justify-center rounded-[6px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}

          <div
            role="tablist"
            aria-label={isEn ? 'Match stage boards' : 'Bàn cờ theo giai đoạn trận đấu'}
            className="flex items-center gap-0.5 flex-1 sm:flex-initial"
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
                    'flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 h-7 px-2.5 rounded-[6px] text-[11px] font-semibold transition-all whitespace-nowrap cursor-pointer tabular-nums',
                    isActive
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] border border-[var(--accent-border)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                  )}
                >
                  <span>{stageLabel}</span>
                  <span
                    className={cn(
                      'text-[10px] font-mono',
                      isActive
                        ? 'text-[var(--accent-primary)]/85'
                        : 'text-[var(--text-muted)]'
                    )}
                  >
                    ({lvRange})
                  </span>
                </button>
              );
            })}
          </div>

          {stages.length > 1 && (
            <button
              type="button"
              onClick={handleNext}
              aria-label={isEn ? 'Next stage' : 'Giai đoạn tiếp theo'}
              className="h-7 w-7 inline-flex items-center justify-center rounded-[6px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors shrink-0 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <span className="hidden xl:inline-flex items-center text-[11px] font-mono text-[var(--text-muted)] tabular-nums shrink-0">
          {activeStage.units.length} {isEn ? 'units' : 'tướng'}
        </span>
      </div>

      {/* Stage Tactical Tip (wrapped up to 2 lines so advice is never cut off mid-word) */}
      <div className="px-2.5 py-1.5 rounded-[6px] bg-[var(--bg-slot)] flex items-start gap-2 text-[11px] leading-snug">
        <span className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--accent-primary)] shrink-0 mt-[1px]">
          {isEn ? activeStage.labelEn : activeStage.labelVi}:
        </span>
        <span className="text-[var(--text-secondary)] line-clamp-2">
          {isEn ? activeStage.tipEn : activeStage.tipVi}
        </span>
      </div>
    </div>
  );
};

export default StageBoardSwitcher;
