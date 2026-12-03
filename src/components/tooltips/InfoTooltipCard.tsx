'use client';

import React from 'react';
import { CustomTooltipInfoPayload } from '@/contexts/EntityTooltipContext';

export interface InfoTooltipCardProps {
  infoData: CustomTooltipInfoPayload;
}

export const InfoTooltipCard: React.FC<InfoTooltipCardProps> = ({ infoData }) => {
  return (
    <div className="w-[310px] p-3 space-y-2.5 text-[var(--text-primary)]">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="text-body-sm font-semibold text-[var(--text-primary)] leading-snug">
            {infoData.title}
          </h4>
          {infoData.subtitle && (
            <p className="text-caption text-[var(--text-muted)] leading-snug">
              {infoData.subtitle}
            </p>
          )}
        </div>

        {infoData.badge && (
          <span className="shrink-0 px-1.5 py-0.5 rounded-md border border-[var(--border-strong)] text-caption tabular-nums font-semibold text-[var(--text-secondary)]">
            {infoData.badge}
          </span>
        )}
      </div>

      {infoData.rows.length > 0 && (
        <div className="rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
          {infoData.rows.map((row) => (
            <div
              key={`${infoData.id}-${row.label}`}
              className="px-2.5 py-1.5 flex items-baseline justify-between gap-3 text-caption"
            >
              <span className="shrink-0 text-[var(--text-secondary)]">{row.label}</span>
              <span className="min-w-0 text-right tabular-nums font-semibold text-[var(--text-primary)]">
                {row.value}
              </span>
            </div>
          ))}
        </div>
      )}

      {infoData.note && (
        <p className="text-caption leading-relaxed text-[var(--text-secondary)]">
          {infoData.note}
        </p>
      )}
    </div>
  );
};

export default InfoTooltipCard;
