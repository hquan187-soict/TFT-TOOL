'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Layers, Sparkles } from 'lucide-react';
import {
  FavoriteTraitStat,
  FavoriteUnitStat,
} from '@/lib/player/playstyle-analyzer';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { usePreferences } from '@/context/PreferencesContext';
import { resolveTrait, resolveUnit } from '@/lib/adapters/entity-resolver';
import { cn, getCostBorderColor } from '@/lib/utils';

export interface PlayerFavoritesCardProps {
  topUnits: FavoriteUnitStat[];
  topTraits: FavoriteTraitStat[];
  onSelectChampionFilter?: (characterIdOrName: string) => void;
}

const UnitPortrait: React.FC<{
  unit: FavoriteUnitStat;
  displayName: string;
}> = ({ unit, displayName }) => {
  const [imgErr, setImgErr] = useState(false);
  const borderColor = getCostBorderColor(unit.cost);
  const isCost7 = unit.cost === 7;

  return (
    <div
      className={cn(
        'w-10 h-10 rounded-md overflow-hidden bg-[var(--bg-slot)] shrink-0',
        isCost7 && 'champion-cost-7'
      )}
      style={{ border: `2px solid ${borderColor}` }}
    >
      {!imgErr && unit.iconUrl ? (
        <Image
          src={unit.iconUrl}
          alt={displayName}
          width={40}
          height={40}
          className="w-full h-full object-cover"
          unoptimized
          onError={() => setImgErr(true)}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-[var(--text-primary)]">
          {displayName.slice(0, 3)}
        </div>
      )}
    </div>
  );
};

const TraitBadgeIcon: React.FC<{
  trait: FavoriteTraitStat;
  displayName: string;
}> = ({ trait, displayName }) => {
  const [imgErr, setImgErr] = useState(false);

  return (
    <div className="w-9 h-9 rounded-md bg-[var(--bg-slot)] border border-[var(--border-strong)] flex items-center justify-center shrink-0 overflow-hidden">
      {!imgErr && trait.iconUrl ? (
        <Image
          src={trait.iconUrl}
          alt={displayName}
          width={22}
          height={22}
          className="w-5 h-5 object-contain"
          unoptimized
          onError={() => setImgErr(true)}
        />
      ) : (
        <span className="text-[10px] font-bold text-[var(--text-secondary)]">
          {displayName.slice(0, 2).toUpperCase()}
        </span>
      )}
    </div>
  );
};

export const PlayerFavoritesCard: React.FC<PlayerFavoritesCardProps> = ({
  topUnits,
  topTraits,
  onSelectChampionFilter,
}) => {
  const { language } = usePreferences();
  const isEn = language === 'en';

  const units = (topUnits || []).slice(0, 5);
  const traits = (topTraits || []).slice(0, 4);

  return (
    <section
      aria-label={
        isEn ? 'Signature Champions & Traits' : 'Tướng Tủ & Tộc Hệ Chủ Đạo'
      }
      className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-4 grid grid-cols-1 lg:grid-cols-2 gap-4"
    >
      {/* Left Column: Top 5 Signature Champions */}
      <div className="space-y-2.5 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
            <span>
              {isEn ? 'Signature Champions' : 'Tướng Tủ (Top 5)'}
            </span>
          </div>
          {onSelectChampionFilter && units.length > 0 && (
            <span className="text-[10px] text-[var(--text-muted)]">
              {isEn ? 'Click to filter matches' : 'Nhấn để lọc trận'}
            </span>
          )}
        </div>

        {units.length === 0 ? (
          <div className="p-4 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-xs text-[var(--text-muted)] text-center">
            {isEn
              ? 'No signature champion data yet.'
              : 'Chưa có dữ liệu tướng tủ.'}
          </div>
        ) : (
          <div className="space-y-1.5">
            {units.map((unit) => {
              const resolvedUnit = resolveUnit(
                unit.characterId || unit.nameEn || unit.nameVi,
                { lang: language }
              );
              const displayName =
                resolvedUnit?.name ||
                (isEn ? unit.nameEn || unit.nameVi : unit.nameVi);
              const entityId = unit.characterId || unit.nameVi;
              const avgColor =
                unit.avgPlacement <= 3.8
                  ? 'text-[var(--accent-primary)]'
                  : unit.avgPlacement <= 4.5
                  ? 'text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)]';

              const rowContent = (
                <>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <EntityTrigger
                      type="unit"
                      id={entityId}
                      focusable={!onSelectChampionFilter}
                      ariaLabel={displayName}
                    >
                      <UnitPortrait unit={unit} displayName={displayName} />
                    </EntityTrigger>

                    <div className="min-w-0 text-left">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                          {displayName}
                        </span>
                        <span className="text-[10px] font-mono tabular-nums text-[var(--text-muted)] shrink-0">
                          {unit.cost}g
                        </span>
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                        {unit.games} {isEn ? 'games' : 'trận'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 font-mono tabular-nums text-right shrink-0">
                    <div className="min-w-[44px]">
                      <div className="text-[9px] font-sans uppercase text-[var(--text-muted)]">
                        {isEn ? 'Avg' : 'Hạng'}
                      </div>
                      <div className={cn('text-xs font-extrabold', avgColor)}>
                        #{unit.avgPlacement.toFixed(2)}
                      </div>
                    </div>

                    <div className="min-w-[40px]">
                      <div className="text-[9px] font-sans uppercase text-[var(--text-muted)]">
                        Top 4
                      </div>
                      <div className="text-xs font-bold text-[var(--text-primary)]">
                        {unit.top4Rate.toFixed(0)}%
                      </div>
                    </div>

                    <div className="min-w-[36px]">
                      <div className="text-[9px] font-sans uppercase text-[var(--text-muted)]">
                        Win
                      </div>
                      <div
                        className="text-xs font-bold"
                        style={{ color: 'var(--tier-b)' }}
                      >
                        {unit.winRate.toFixed(0)}%
                      </div>
                    </div>
                  </div>
                </>
              );

              if (onSelectChampionFilter) {
                return (
                  <div
                    key={unit.characterId || unit.nameVi}
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelectChampionFilter(entityId)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectChampionFilter(entityId);
                      }
                    }}
                    className="w-full px-2.5 py-2 rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--bg-slot)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                    aria-label={
                      isEn
                        ? `Filter matches by ${displayName}`
                        : `Lọc trận đấu có ${displayName}`
                    }
                  >
                    {rowContent}
                  </div>
                );
              }

              return (
                <div
                  key={unit.characterId || unit.nameVi}
                  className="px-2.5 py-2 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-between gap-2"
                >
                  {rowContent}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Column: Top 4 Signature Traits */}
      <div className="space-y-2.5 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            <Layers className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
            <span>
              {isEn ? 'Signature Traits' : 'Tộc / Hệ Chủ Đạo (Top 4)'}
            </span>
          </div>
          <span className="text-[10px] font-mono text-[var(--text-muted)]">
            {isEn ? 'Avg Units' : 'Mốc TB'}
          </span>
        </div>

        {traits.length === 0 ? (
          <div className="p-4 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-xs text-[var(--text-muted)] text-center">
            {isEn
              ? 'No signature trait data yet.'
              : 'Chưa có dữ liệu tộc/hệ chủ đạo.'}
          </div>
        ) : (
          <div className="space-y-1.5">
            {traits.map((trait) => {
              const resolved = resolveTrait(trait.traitId, { lang: language });
              const displayName = resolved?.name || trait.nameVi;
              const entityId = trait.traitId || trait.nameVi;
              const avgColor =
                trait.avgPlacement <= 3.8
                  ? 'text-[var(--accent-primary)]'
                  : trait.avgPlacement <= 4.5
                  ? 'text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)]';

              return (
                <div
                  key={trait.traitId || trait.nameVi}
                  className="px-2.5 py-2 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <EntityTrigger
                      type="trait"
                      id={entityId}
                      activeCount={Math.max(1, Math.round(trait.avgNumUnits))}
                      ariaLabel={displayName}
                    >
                      <TraitBadgeIcon
                        trait={trait}
                        displayName={displayName}
                      />
                    </EntityTrigger>

                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                        {displayName}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                        {trait.games} {isEn ? 'games' : 'trận'} ·{' '}
                        {isEn ? 'avg' : 'TB'} {trait.avgNumUnits.toFixed(1)}{' '}
                        {isEn ? 'units' : 'tướng'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 font-mono tabular-nums text-right shrink-0">
                    <div className="min-w-[44px]">
                      <div className="text-[9px] font-sans uppercase text-[var(--text-muted)]">
                        {isEn ? 'Avg' : 'Hạng'}
                      </div>
                      <div className={cn('text-xs font-extrabold', avgColor)}>
                        #{trait.avgPlacement.toFixed(2)}
                      </div>
                    </div>

                    <div className="min-w-[40px]">
                      <div className="text-[9px] font-sans uppercase text-[var(--text-muted)]">
                        Top 4
                      </div>
                      <div className="text-xs font-bold text-[var(--text-primary)]">
                        {trait.top4Rate.toFixed(0)}%
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default PlayerFavoritesCard;
