'use client';

import React from 'react';
import { Coins } from 'lucide-react';
import { CustomTooltipInfoPayload } from '@/contexts/EntityTooltipContext';

export interface InfoTooltipCardProps {
  infoData: CustomTooltipInfoPayload;
}

export const InfoTooltipCard: React.FC<InfoTooltipCardProps> = ({ infoData }) => {
  return (
    <div className="w-[310px] p-3 space-y-2.5 text-[var(--text-primary)] border-t-2 border-t-[var(--accent-primary)]">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2 min-w-0">
          <div className="w-7 h-7 rounded-[2px] bg-[var(--bg-slot)] border border-[var(--border-strong)] flex items-center justify-center shrink-0">
            <Coins
              className="w-3.5 h-3.5 text-[var(--accent-primary)]"
              strokeWidth={1.9}
              aria-hidden="true"
            />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-bold tracking-tight text-[var(--text-primary)] leading-snug">
              {infoData.title}
            </h4>
            {infoData.subtitle && (
              <p className="text-[10px] text-[var(--text-muted)] leading-snug">
                {infoData.subtitle}
              </p>
            )}
          </div>
        </div>

        {infoData.badge && (
          <span className="shrink-0 px-1.5 py-0.5 rounded-[6px] bg-[var(--accent-subtle)] border border-[var(--accent-primary)]/35 text-[10px] font-mono font-bold tabular-nums text-[var(--accent-primary)]">
            {infoData.badge}
          </span>
        )}
      </div>

      {/* Key-Value Telemetry Rows */}
      {infoData.rows.length > 0 && (
        <div className="rounded-[2px] bg-[var(--bg-slot)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
          {infoData.rows.map((row) => (
            <div
              key={`${infoData.id}-${row.label}`}
              className="px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px]"
            >
              <span className="text-[var(--text-secondary)]">{row.label}</span>
              <span className="font-mono font-bold tabular-nums text-[var(--text-primary)] shrink-0">
                {row.value}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Tactical Note */}
      {infoData.note && (
        <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
          {infoData.note}
        </p>
      )}
    </div>
  );
};

export default InfoTooltipCard;
