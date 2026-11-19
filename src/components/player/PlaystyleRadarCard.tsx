'use client';

import React, { useMemo } from 'react';
import { Compass } from 'lucide-react';
import {
  PlaystyleAnalysis,
  PlaystyleAxisKey,
  PlaystyleAxisScore,
  PlaystyleGrade,
} from '@/lib/player/playstyle-analyzer';
import { usePreferences } from '@/context/PreferencesContext';

export interface PlaystyleRadarCardProps {
  playstyle: PlaystyleAnalysis;
}

const AXIS_ORDER: PlaystyleAxisKey[] = [
  'flexibility',
  'econTempo',
  'clutchCap',
  'consistency',
  'aggression',
];

const SHORT_VERTEX_LABELS: Record<
  PlaystyleAxisKey,
  { vi: string; en: string }
> = {
  flexibility: { vi: 'Linh Hoạt', en: 'Flexibility' },
  econTempo: { vi: 'Kinh Tế', en: 'Econ & Tempo' },
  clutchCap: { vi: 'Chốt Top 1', en: 'Clutch Cap' },
  consistency: { vi: 'Ổn Định', en: 'Consistency' },
  aggression: { vi: 'Đè Máu', en: 'Aggression' },
};

const AXIS_DESCRIPTIONS_EN: Record<PlaystyleAxisKey, string> = {
  flexibility: 'Unique carry & active trait variety across recent lobbies.',
  econTempo: 'Late-game leveling tempo, survival stage & high-cost cap.',
  clutchCap: 'First-place win conversion and top-2 podium finishes.',
  consistency: 'Top-4 floor reliability, variance control & avoiding 7th/8th.',
  aggression: 'Total player damage, eliminations & item/star lobby pressure.',
};

function getGradeTokens(grade: PlaystyleGrade): {
  colorVar: string;
  bgVar: string;
} {
  switch (grade) {
    case 'S':
      return { colorVar: 'var(--tier-s)', bgVar: 'var(--tier-s-bg)' };
    case 'A':
      return { colorVar: 'var(--tier-a)', bgVar: 'var(--tier-a-bg)' };
    case 'B':
      return { colorVar: 'var(--tier-b)', bgVar: 'var(--tier-b-bg)' };
    case 'C':
      return { colorVar: 'var(--tier-c)', bgVar: 'var(--tier-c-bg)' };
    case 'D':
    default:
      return { colorVar: 'var(--tier-d)', bgVar: 'var(--tier-d-bg)' };
  }
}

const CX = 210;
const CY = 160;
const RADIUS = 82;
const RINGS = [0.25, 0.5, 0.75, 1];

function getVertexCoords(index: number, ratio: number): { x: number; y: number } {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / 5;
  return {
    x: CX + Math.cos(angle) * RADIUS * ratio,
    y: CY + Math.sin(angle) * RADIUS * ratio,
  };
}

function buildPolygonPoints(ratios: number[]): string {
  return ratios
    .map((ratio, index) => {
      const pt = getVertexCoords(index, ratio);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');
}

export const PlaystyleRadarCard: React.FC<PlaystyleRadarCardProps> = ({
  playstyle,
}) => {
  const { language } = usePreferences();
  const isEn = language === 'en';

  const orderedAxes: PlaystyleAxisScore[] = useMemo(() => {
    const byKey = new Map<PlaystyleAxisKey, PlaystyleAxisScore>();
    for (const axis of playstyle.axes || []) {
      byKey.set(axis.key, axis);
    }
    return AXIS_ORDER.map((key) => {
      const found = byKey.get(key);
      if (found) return found;
      const fallbackScore = playstyle.scores?.[key];
      return {
        key,
        labelVi: SHORT_VERTEX_LABELS[key].vi,
        labelEn: SHORT_VERTEX_LABELS[key].en,
        score: fallbackScore?.score ?? 0,
        grade: fallbackScore?.grade ?? 'D',
        descriptionVi: '',
        descriptionEn: AXIS_DESCRIPTIONS_EN[key],
      };
    });
  }, [playstyle]);

  const hasData = playstyle.sampleSize > 0;
  const overallTokens = getGradeTokens(playstyle.overallGrade);

  const dataRatios = orderedAxes.map((axis) =>
    hasData ? Math.min(1, Math.max(0, axis.score / 100)) : 0
  );
  const dataPolygon = buildPolygonPoints(dataRatios);

  return (
    <section
      aria-label={isEn ? '5-Axis Playstyle Radar' : 'Biểu Đồ Lối Chơi 5 Trục'}
      className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-4 flex flex-col gap-3.5"
    >
      {/* Header: Title + Archetype + Overall Grade */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            <Compass className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
            <span>{isEn ? 'Playstyle Radar' : 'Phân Tích Lối Chơi'}</span>
            <span className="font-mono tabular-nums text-[var(--text-muted)]">
              · {playstyle.sampleSize} {isEn ? 'games' : 'trận'}
            </span>
          </div>
          <h2 className="text-base font-extrabold text-[var(--text-primary)] tracking-tight mt-1 truncate">
            {hasData
              ? isEn
                ? playstyle.archetypeEn
                : playstyle.archetypeVi
              : isEn
              ? 'No Match Data'
              : 'Chưa Có Dữ Liệu'}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="text-right">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {isEn ? 'Index' : 'Tổng Điểm'}
            </div>
            <div className="text-sm font-black font-mono tabular-nums text-[var(--text-primary)]">
              {hasData ? playstyle.overallScore : '--'}
              <span className="text-[10px] font-semibold text-[var(--text-muted)]">
                /100
              </span>
            </div>
          </div>

          <span
            className="w-8 h-8 rounded-md flex items-center justify-center text-sm font-black font-mono border shrink-0"
            style={{
              backgroundColor: overallTokens.bgVar,
              color: overallTokens.colorVar,
              borderColor: overallTokens.colorVar,
            }}
            title={
              isEn
                ? `Overall Grade ${playstyle.overallGrade}`
                : `Xếp hạng tổng ${playstyle.overallGrade}`
            }
          >
            {hasData ? playstyle.overallGrade : '-'}
          </span>
        </div>
      </div>

      {/* Zero-dependency 5-Axis SVG Pentagon Radar */}
      <div className="w-full rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-2">
        <svg
          viewBox="0 0 420 310"
          className="w-full h-auto max-h-[290px] select-none overflow-visible"
          role="img"
          aria-label={
            isEn
              ? '5-axis pentagon playstyle radar chart'
              : 'Biểu đồ ngũ giác 5 trục lối chơi'
          }
        >
          {/* Concentric Pentagon Rings (25 / 50 / 75 / 100%) */}
          {RINGS.map((ring) => (
            <polygon
              key={ring}
              points={buildPolygonPoints([ring, ring, ring, ring, ring])}
              fill={ring === 1 ? 'var(--bg-slot)' : 'none'}
              fillOpacity={ring === 1 ? 0.35 : 0}
              stroke={
                ring === 1 ? 'var(--border-strong)' : 'var(--border-subtle)'
              }
              strokeWidth={ring === 1 ? 1.25 : 1}
              strokeDasharray={ring === 0.5 ? '3 3' : undefined}
            />
          ))}

          {/* Radial Axis Spokes */}
          {AXIS_ORDER.map((key, index) => {
            const outer = getVertexCoords(index, 1);
            return (
              <line
                key={key}
                x1={CX}
                y1={CY}
                x2={outer.x}
                y2={outer.y}
                stroke="var(--border-subtle)"
                strokeWidth={1}
              />
            );
          })}

          {/* Subtle Ring Scale Markers on Top Axis */}
          <text
            x={CX + 4}
            y={CY - RADIUS * 0.5 + 3}
            fontSize={9}
            fill="var(--text-muted)"
            className="font-mono"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            50
          </text>

          {/* Filled Playstyle Polygon */}
          {hasData && (
            <>
              <polygon
                points={dataPolygon}
                fill="var(--accent-primary)"
                fillOpacity={0.22}
                stroke="var(--accent-primary)"
                strokeWidth={2}
                strokeLinejoin="round"
              />
              {dataRatios.map((ratio, index) => {
                const pt = getVertexCoords(index, ratio);
                return (
                  <circle
                    key={AXIS_ORDER[index]}
                    cx={pt.x}
                    cy={pt.y}
                    r={3.5}
                    fill="var(--accent-primary)"
                    stroke="var(--bg-surface)"
                    strokeWidth={1.5}
                  />
                );
              })}
            </>
          )}

          {/* Vertex Labels + Pastel Grade Badges + Tabular Score */}
          {orderedAxes.map((axis, index) => {
            const tokens = getGradeTokens(axis.grade);
            const label = isEn
              ? SHORT_VERTEX_LABELS[axis.key].en
              : SHORT_VERTEX_LABELS[axis.key].vi;

            let labelX = CX;
            let labelY = 26;
            let badgeX = CX - 26;
            let badgeY = 34;
            let anchor: 'start' | 'middle' | 'end' = 'middle';

            if (index === 0) {
              // Top
              labelX = CX;
              labelY = 24;
              badgeX = CX - 26;
              badgeY = 32;
              anchor = 'middle';
            } else if (index === 1) {
              // Top-Right
              labelX = 304;
              labelY = 122;
              badgeX = 304;
              badgeY = 130;
              anchor = 'start';
            } else if (index === 2) {
              // Bottom-Right
              labelX = 272;
              labelY = 246;
              badgeX = 272;
              badgeY = 254;
              anchor = 'start';
            } else if (index === 3) {
              // Bottom-Left
              labelX = 148;
              labelY = 246;
              badgeX = 148 - 52;
              badgeY = 254;
              anchor = 'end';
            } else {
              // Top-Left
              labelX = 116;
              labelY = 122;
              badgeX = 116 - 52;
              badgeY = 130;
              anchor = 'end';
            }

            return (
              <g key={axis.key}>
                <text
                  x={labelX}
                  y={labelY}
                  textAnchor={anchor}
                  fontSize={11}
                  fontWeight={700}
                  fill="var(--text-primary)"
                >
                  {label}
                </text>

                {/* Pastel Grade Pill */}
                <rect
                  x={badgeX}
                  y={badgeY}
                  width={20}
                  height={18}
                  rx={4}
                  fill={tokens.bgVar}
                  stroke={tokens.colorVar}
                  strokeWidth={1}
                />
                <text
                  x={badgeX + 10}
                  y={badgeY + 12.5}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={800}
                  fill={tokens.colorVar}
                  className="font-mono"
                >
                  {hasData ? axis.grade : '-'}
                </text>

                {/* Score Text */}
                <text
                  x={badgeX + 26}
                  y={badgeY + 12.5}
                  textAnchor="start"
                  fontSize={11}
                  fontWeight={700}
                  fill="var(--text-secondary)"
                  className="font-mono"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {hasData ? axis.score : '--'}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Empty State Banner or 5-Axis Breakdown Rows */}
      {!hasData ? (
        <div className="p-3 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-xs text-[var(--text-muted)] text-center">
          {isEn
            ? 'Play at least 1 PvP TFT match to generate your 5-axis playstyle breakdown.'
            : 'Cần ít nhất 1 trận PvP gần đây để phân tích biểu đồ lối chơi 5 trục.'}
        </div>
      ) : (
        <div className="space-y-2">
          {orderedAxes.map((axis) => {
            const tokens = getGradeTokens(axis.grade);
            const title = isEn ? SHORT_VERTEX_LABELS[axis.key].en : axis.labelVi;
            const desc = isEn
              ? axis.descriptionEn || AXIS_DESCRIPTIONS_EN[axis.key]
              : axis.descriptionVi;

            return (
              <div
                key={axis.key}
                className="px-2.5 py-2 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
                title={desc}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-5 h-5 rounded text-[11px] font-black font-mono flex items-center justify-center border shrink-0"
                      style={{
                        backgroundColor: tokens.bgVar,
                        color: tokens.colorVar,
                        borderColor: tokens.colorVar,
                      }}
                    >
                      {axis.grade}
                    </span>
                    <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {title}
                    </span>
                  </div>

                  <span className="text-xs font-bold font-mono tabular-nums text-[var(--text-primary)] shrink-0">
                    {axis.score}
                    <span className="text-[10px] font-normal text-[var(--text-muted)]">
                      /100
                    </span>
                  </span>
                </div>

                <div className="mt-1.5 w-full h-1.5 rounded-full bg-[var(--bg-slot)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.max(0, axis.score))}%`,
                      backgroundColor: 'var(--accent-primary)',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default PlaystyleRadarCard;
