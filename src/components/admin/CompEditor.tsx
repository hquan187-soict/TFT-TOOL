'use client';

import { StarText } from '@/components/ui/UnitStars';

import { getSet19UnitArt } from '@/lib/data/set19-unit-art';
import React, { useState, useCallback, useEffect, useMemo } from 'react';
import Image from 'next/image';
import { saveComp } from '@/app/admin/actions';
import { usePreferences } from '@/context/PreferencesContext';
import type {
  MetaComp,
  StaticEntity,
  TierRating,
  HexPosition,
  CompGuideNotes,
  PlaystyleTag,
} from '@/types/tft';
import { formatCount, getCostBorderColor } from '@/lib/utils';
import {
  getChampionUnlockInfo,
  getUnlockCondition,
  isTwoSlotUnit,
  isUnlockableChampion,
} from '@/lib/adapters/set-mechanic';
import { EntityTrigger } from '@/components/ui/EntityTrigger';
import { TierCrest } from '@/components/ui/TierCrest';
import { BoardEditor } from './BoardEditor';
import {
  Edit3,
  Save,
  X,
  Pin,
  PinOff,
  Loader2,
  ChevronDown,
  ChevronUp,
  Trophy,
  TrendingUp,
  LockKeyhole,
  Lock,
} from 'lucide-react';

// ─── Types ───────────────────────────────────────────────────────────────────

interface CompEditorProps {
  comp: MetaComp;
  champions: StaticEntity[];
  items: StaticEntity[];
  isEditing: boolean;
  onToggleEdit: () => void;
  onSaveSuccess: (signature: string) => void;
  onSaveError: (message: string) => void;
}

type TierOption = TierRating | 'Auto';

const TIER_OPTIONS: TierOption[] = ['Auto', 'SPECIAL', 'S', 'A', 'B', 'C', 'D', 'Spicy'];

const PLAYSTYLE_OPTIONS: PlaystyleTag[] = [
  'Fast 8',
  'Slow Roll Lvl 5',
  'Slow Roll Lvl 6',
  'Slow Roll Lvl 7',
  'Reroll Lvl 6',
  'Hyper Roll',
  'Lên 9 Exodia',
  'Fast 9 / Lên 11',
  'Standard 4 Tiền',
];

const TIER_COLORS: Record<string, string> = {
  Auto: 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border border-[var(--border-subtle)]',
  SPECIAL: 'bg-[var(--green-tint)] text-[var(--green-text)] border border-[var(--trait-prism)]',
  S: 'bg-[var(--tier-s-bg)] text-[var(--delta-bad)] border border-[var(--tier-s)]',
  A: 'bg-[var(--tier-a-bg)] text-[var(--orange-text)] border border-[var(--tier-a)]',
  B: 'bg-[var(--tier-b-bg)] text-[var(--text-primary)] border border-[var(--tier-b)]',
  C: 'bg-[var(--tier-c-bg)] text-[var(--green-text)] border border-[var(--tier-c)]',
  D: 'bg-[var(--tier-d-bg)] text-[var(--text-primary)] border border-[var(--tier-d)]',
  Spicy: 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--text-muted)]',
};

type UnlockChainEntry = NonNullable<CompGuideNotes['unlock_chains']>[number];

function formatUnlockChains(chains?: CompGuideNotes['unlock_chains']): string {
  if (!Array.isArray(chains) || chains.length === 0) return '';
  return chains
    .map((entry) => {
      if (typeof entry === 'string') return entry;
      return `${entry.champion_name}: ${entry.condition_vi}`;
    })
    .join('\n');
}

function parseUnlockChainsInput(raw: string): UnlockChainEntry[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const colonIdx = line.indexOf(':');
      if (colonIdx > 0 && colonIdx < 40) {
        const championName = line.slice(0, colonIdx).trim();
        const conditionVi = line.slice(colonIdx + 1).trim();
        if (championName && conditionVi) {
          const info = getChampionUnlockInfo(championName);
          return {
            champion_name: championName,
            condition_vi: conditionVi,
            ...(info?.conditionEn ? { condition_en: info.conditionEn } : {}),
            ...(info?.category ? { category: info.category } : {}),
          };
        }
      }
      return line;
    });
}

// ─── Component ───────────────────────────────────────────────────────────────

export const CompEditor: React.FC<CompEditorProps> = ({
  comp,
  champions,
  items,
  isEditing,
  onToggleEdit,
  onSaveSuccess,
  onSaveError,
}) => {
  const { language } = usePreferences();
  const isEn = language === 'en';
  const editorId = React.useId();

  // ── Editable fields ────────────────────────────────────────────────────────

  const [customName, setCustomName] = useState(comp.custom_name ?? '');
  const [tierOverride, setTierOverride] = useState<TierOption>(
    comp.tier_override ?? 'Auto'
  );
  const [isPinned, setIsPinned] = useState(comp.is_pinned ?? false);
  const [boardPositioning, setBoardPositioning] = useState<HexPosition[]>(
    Array.isArray(comp.board_positioning) ? comp.board_positioning : []
  );

  // Guide notes
  const existingNotes = comp.guide_notes ?? ({} as Partial<CompGuideNotes>);
  const [peakWatch, setPeakWatch] = useState<boolean>(
    Boolean(existingNotes.peak_watch)
  );
  const [playstyle, setPlaystyle] = useState<PlaystyleTag>(
    existingNotes.playstyle ?? 'Fast 8'
  );
  const [earlyGame, setEarlyGame] = useState<string>(
    existingNotes.early_game ?? ''
  );
  const [rollTiming, setRollTiming] = useState<string>(
    existingNotes.roll_timing ?? ''
  );
  const [vietnameseTips, setVietnameseTips] = useState<string>(
    (existingNotes.vietnamese_tips ?? []).join('\n')
  );
  const [itemPriority, setItemPriority] = useState<string>(
    (existingNotes.item_priority ?? []).join(', ')
  );
  const [recommendedAugments, setRecommendedAugments] = useState<string>(
    (existingNotes.recommended_augments ?? []).join(', ')
  );
  const [unlockChainsText, setUnlockChainsText] = useState<string>(
    formatUnlockChains(existingNotes.unlock_chains)
  );

  // Save state
  const [saving, setSaving] = useState(false);
  const [showBoardEditor, setShowBoardEditor] = useState(false);

  const championById = useMemo(() => {
    const map = new Map<string, StaticEntity>();
    for (const c of champions) {
      map.set(c.id.toLowerCase(), c);
      if (c.name) map.set(c.name.trim().toLowerCase(), c);
    }
    return map;
  }, [champions]);

  // Detected Set 19 Unlockable / 7g units across core_units and boardPositioning
  const detectedUnlockUnits = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{
      id: string;
      name: string;
      cost: number;
      iconUrl: string;
      conditionVi: string;
    }> = [];

    const checkUnit = (id: string, fallbackName?: string, fallbackCost?: number, fallbackIcon?: string) => {
      const champ = championById.get(id.toLowerCase()) ?? (fallbackName ? championById.get(fallbackName.toLowerCase()) : undefined);
      const unlockInfo = getChampionUnlockInfo(id) ?? (fallbackName ? getChampionUnlockInfo(fallbackName) : null);
      const isLocked = Boolean(
        isUnlockableChampion(champ?.mechanics) || unlockInfo
      );
      if (!isLocked) return;

      const canonicalId = champ?.id ?? unlockInfo?.championId ?? id;
      if (seen.has(canonicalId.toLowerCase())) return;
      seen.add(canonicalId.toLowerCase());

      const conditionVi =
        getUnlockCondition(champ?.mechanics, 'vi') ||
        unlockInfo?.conditionVi ||
        'Hoàn thành nhiệm vụ đặc biệt trong trận để mở khóa.';

      list.push({
        id: canonicalId,
        name: champ?.name ?? unlockInfo?.name ?? fallbackName ?? canonicalId,
        cost: champ?.cost ?? unlockInfo?.cost ?? fallbackCost ?? 1,
        iconUrl: champ?.icon_url ?? unlockInfo?.iconUrl ?? fallbackIcon ?? '',
        conditionVi,
      });
    };

    for (const u of comp.core_units ?? []) {
      checkUnit(u.champion_id, u.name, u.cost, u.icon_url);
    }
    for (const pos of boardPositioning) {
      checkUnit(pos.champion_id, undefined, pos.cost, pos.icon_url);
    }

    return list;
  }, [comp.core_units, boardPositioning, championById]);

  // Synchronize local state when comp prop updates (e.g. after background refresh)
  useEffect(() => {
    setCustomName(comp.custom_name ?? '');
    setTierOverride(comp.tier_override ?? 'Auto');
    setIsPinned(comp.is_pinned ?? false);
    setBoardPositioning(
      Array.isArray(comp.board_positioning) ? comp.board_positioning : []
    );
    const notes = comp.guide_notes ?? ({} as Partial<CompGuideNotes>);
    setPlaystyle(notes.playstyle ?? 'Fast 8');
    setEarlyGame(notes.early_game ?? '');
    setRollTiming(notes.roll_timing ?? '');
    setVietnameseTips((notes.vietnamese_tips ?? []).join('\n'));
    setItemPriority((notes.item_priority ?? []).join(', '));
    setRecommendedAugments((notes.recommended_augments ?? []).join(', '));
    setUnlockChainsText(formatUnlockChains(notes.unlock_chains));
    setPeakWatch(Boolean(notes.peak_watch));
  }, [comp]);

  // ── Auto-generated comp name ───────────────────────────────────────────────

  const autoName = (() => {
    const traitPart = comp.core_traits
      ?.slice(0, 2)
      .map((t) => t.name)
      .join(' + ');
    const carryName = comp.core_units?.find((u) => u.is_carry)?.name;
    return [traitPart, carryName].filter(Boolean).join(' · ') || comp.comp_signature;
  })();

  const displayName = comp.custom_name || autoName;

  // ── Save handler ───────────────────────────────────────────────────────────

  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      const guideNotes = {
        playstyle,
        early_game: earlyGame.trim() || null,
        roll_timing: rollTiming.trim() || null,
        vietnamese_tips: vietnameseTips
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        item_priority: itemPriority
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        recommended_augments: recommendedAugments
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        unlock_chains: parseUnlockChainsInput(unlockChainsText),
        is_spicy: tierOverride === 'Spicy' || tierOverride === 'SPECIAL',
        peak_watch: peakWatch,
      };

      const result = await saveComp({
        comp_signature: comp.comp_signature,
        custom_name: customName.trim(),
        tier_override: tierOverride,
        is_pinned: isPinned,
        board_positioning: boardPositioning,
        guide_notes: guideNotes,
      });

      if (result.success) {
        onSaveSuccess(comp.comp_signature);
      } else {
        onSaveError(result.error ?? 'Lỗi không xác định.');
      }
    } catch {
      onSaveError('Lỗi kết nối đến server.');
    } finally {
      setSaving(false);
    }
  }, [
    comp.comp_signature,
    customName,
    tierOverride,
    isPinned,
    boardPositioning,
    playstyle,
    earlyGame,
    rollTiming,
    vietnameseTips,
    itemPriority,
    recommendedAugments,
    unlockChainsText,
    peakWatch,
    onSaveSuccess,
    onSaveError,
  ]);

  // ── Tier badge ─────────────────────────────────────────────────────────────

  const displayTier = tierOverride === 'Auto' ? (comp.tier_override ?? 'B') : tierOverride;

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="station-paper overflow-hidden transition-colors">
      {/* ── Summary row (always visible) ──────────────────────────────── */}
      <div className="p-4 flex flex-wrap items-center justify-between gap-3 bg-[var(--route-tint)]">
        {/* Left: Tier + Name + Stats */}
        <div className="flex items-center gap-3 min-w-0 flex-[1_1_18rem]">
          <TierCrest tier={displayTier} size={26} />

          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold text-[var(--route-text)] break-words">
              <StarText text={displayName} language={language} />
            </h3>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap text-caption text-[var(--text-muted)] tabular-nums">
              <span className="bg-[var(--bg-slot)] px-1.5 py-0.5 rounded-xs border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                {comp.guide_notes?.playstyle ?? 'Standard'}
              </span>
              <span>Bản {comp.patch}</span>
              <span>•</span>
              <span>{formatCount(comp.games_count ?? 0, isEn ? 'en' : 'vi')} trận</span>
              {comp.is_pinned && (
                <span className="font-semibold" style={{ color: 'var(--orange-text)' }}>HOT META</span>
              )}
              {comp.guide_notes?.peak_watch && (
                <span className="bg-[var(--bg-slot)] px-1.5 py-0.5 rounded-xs border border-[var(--border-subtle)] text-[var(--route-text)] font-semibold">
                  {isEn ? 'Peak watch' : 'Theo dõi Peak'}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Center: Core unit icons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
          {comp.core_units?.slice(0, 8).map((unit, idx) => {
            const champ = championById.get(unit.champion_id.toLowerCase());
            const unitCost = champ?.cost ?? unit.cost ?? 1;
            const isCost7 = unitCost === 7;
            const borderColor = isCost7
              ? 'var(--cost-7)'
              : getCostBorderColor(unitCost);
            const isLocked = Boolean(
              unit.is_locked ||
                isUnlockableChampion(champ?.mechanics) ||
                getChampionUnlockInfo(unit.champion_id)
            );
            const twoSlots = isTwoSlotUnit({
              slotsRequired:
                unit.slots_required ??
                (champ?.mechanics as { slotsRequired?: number } | undefined)
                  ?.slotsRequired,
              champion_id: unit.champion_id,
              name: unit.name,
            });

            return (
              <EntityTrigger
                key={`${unit.champion_id}-${idx}`}
                type="unit"
                id={unit.champion_id}
                ariaLabel={`${unit.name} (${unitCost}g)`}
              >
                <div
                  className={`relative w-9 h-9 rounded-md overflow-hidden shrink-0 bg-[var(--bg-slot)] champion-cost-border ${
                    isCost7 ? 'champion-cost-7' : ''
                  }`}
                  style={{
                    border: `2px solid ${borderColor}`,
                  }}
                  title={`${unit.name} (${unitCost}g)${isLocked ? ' · [Mở Khóa]' : ''}`}
                >
                  <Image
                    src={getSet19UnitArt(unit.champion_id) ?? unit.icon_url}
                    alt={unit.name}
                    width={36}
                    height={36}
                    className="w-full h-full object-cover"
                    unoptimized
                  />
                  {isLocked && (
                    <span
                      className="absolute top-0 right-0 w-3.5 h-3.5 rounded-bl bg-[var(--bg-elevated)] border-l border-b border-[var(--border-strong)] flex items-center justify-center text-micro leading-none"
                      aria-label="Mở Khóa"
                    >
                      <LockKeyhole size={9} aria-hidden="true" />
                    </span>
                  )}
                  {twoSlots && (
                    <span className="absolute bottom-0 right-0 px-0.5 bg-[var(--bg-elevated)] text-micro font-bold leading-none text-on-surface tabular-nums">
                      2Ô
                    </span>
                  )}
                </div>
              </EntityTrigger>
            );
          })}
        </div>

        {/* Right: Stats + Edit button */}
        <div className="flex flex-wrap items-center gap-4 tabular-nums">
          <div className="flex items-center gap-3 text-center">
            <div>
              <div className="text-caption font-semibold text-[var(--text-muted)]">TB</div>
              <div className="text-xs font-bold flex items-center gap-0.5" style={{ color: 'var(--green-text)' }}>
                <Trophy className="w-3 h-3" style={{ color: 'var(--tier-b)' }} />
                #{Number(comp.avg_placement).toFixed(2)}
              </div>
            </div>
            <div>
              <div className="text-caption font-semibold text-[var(--text-muted)]">Top4</div>
              <div className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-0.5">
                <TrendingUp className="w-3 h-3" />
                {Number(comp.top4_rate).toFixed(1)}%
              </div>
            </div>
          </div>

          <button
            aria-expanded={isEditing}
            onClick={onToggleEdit}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold transition-colors border ${
              isEditing
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--text-muted)]'
                : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
            }`}
          >
            {isEditing ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Đóng</span>
              </>
            ) : (
              <>
                <Edit3 className="w-3.5 h-3.5" />
                <span>Sửa</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ── Expanded editor form ──────────────────────────────────────── */}
      {isEditing && (
        <div className="border-t border-[var(--border-subtle)] bg-surface-low p-3 space-y-4 sm:p-4">
          {/* ── Row 1: Name + Tier + Pin ──────────────────────────────── */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Custom Name */}
            <div className="md:col-span-5">
              <label htmlFor={`${editorId}-name`} className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                Tên Việt Hóa (custom_name)
              </label>
              <input
                id={`${editorId}-name`}
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={autoName}
                className="w-full px-3 py-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--text-muted)] transition-colors"
              />
              <p className="text-caption text-[var(--text-muted)] mt-1">
                Ví dụ: &quot;Bài Dị Hàn - Reroll 2 Vàng&quot;
              </p>
            </div>

            {/* Tier Override */}
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                Xếp Hạng (tier_override)
              </label>
              <div className="flex items-center gap-1.5 flex-wrap">
                {TIER_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setTierOverride(opt)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-colors ${
                      tierOverride === opt
                        ? TIER_COLORS[opt]
                        : 'bg-[var(--bg-slot)] text-[var(--text-muted)] border border-[var(--border-subtle)] hover:bg-[var(--bg-surface)]'
                    }`}
                  >
                    {opt === 'Spicy' ? 'Bài Dị' : opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Pin Toggle & Peak Watch */}
            <div className="md:col-span-3 flex flex-col justify-end gap-2">
              <button
                type="button"
                aria-pressed={isPinned}
                onClick={() => setIsPinned(!isPinned)}
                className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-bold transition-colors w-full justify-center border ${
                  isPinned
                    ? 'bg-[var(--tier-a-bg)] text-[var(--orange-text)] border-[var(--tier-a)]'
                    : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] border-[var(--border-subtle)]'
                }`}
              >
                {isPinned ? (
                  <>
                    <Pin className="w-4 h-4" />
                    <span>HOT META</span>
                  </>
                ) : (
                  <>
                    <PinOff className="w-4 h-4" />
                    <span>Chưa Ghim</span>
                  </>
                )}
              </button>
              <label className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-label font-medium text-[var(--text-primary)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={peakWatch}
                  onChange={(e) => setPeakWatch(e.target.checked)}
                  className="h-4 w-4 rounded-xs border-[var(--border-strong)] accent-[var(--tier-special)] cursor-pointer"
                />
                <span>
                  {isEn
                    ? 'Peak watch (needs live data)'
                    : 'Theo dõi Peak (cần dữ liệu thực chiến)'}
                </span>
              </label>
            </div>
          </div>

          {/* ── Row 2: Guide Notes ────────────────────────────────────── */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Playstyle */}
            <div className="md:col-span-3">
              <label htmlFor={`${editorId}-playstyle`} className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                Lối Chơi (playstyle)
              </label>
              <select
                id={`${editorId}-playstyle`}
                value={playstyle}
                onChange={(e) => setPlaystyle(e.target.value as PlaystyleTag)}
                className="w-full px-3 py-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm focus:outline-none focus:border-[var(--text-muted)] transition-colors"
              >
                {PLAYSTYLE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            {/* Item Priority */}
            <div className="md:col-span-4">
              <label htmlFor={`${editorId}-items`} className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                Ưu Tiên Đồ (phẩy phân cách)
              </label>
              <input
                id={`${editorId}-items`}
                type="text"
                value={itemPriority}
                onChange={(e) => setItemPriority(e.target.value)}
                placeholder="Vô Cực Kiếm, Cung Xanh, Giáp Warmog"
                className="w-full px-3 py-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--text-muted)] transition-colors"
              />
            </div>

            {/* Recommended Augments */}
            <div className="md:col-span-5">
              <label htmlFor={`${editorId}-augments`} className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                Ấn Khuyến Nghị (phẩy phân cách)
              </label>
              <input
                id={`${editorId}-augments`}
                type="text"
                value={recommendedAugments}
                onChange={(e) => setRecommendedAugments(e.target.value)}
                placeholder="Huy Hiệu Thần Rừng, Mầm Sống Sinh Sôi"
                className="w-full px-3 py-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--text-muted)] transition-colors"
              />
            </div>
          </div>

          {/* Early game & Roll timing */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor={`${editorId}-early`} className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                Đầu Trận / Giữ Máu (early_game)
              </label>
              <input
                id={`${editorId}-early`}
                type="text"
                value={earlyGame}
                onChange={(e) => setEarlyGame(e.target.value)}
                placeholder="Khởi đầu với khung 3 Thần Rừng và Tiên Linh giữ máu..."
                className="w-full px-3 py-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--text-muted)] transition-colors"
              />
            </div>

            <div>
              <label htmlFor={`${editorId}-roll`} className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                Thời Điểm Roll / Lên Cấp (roll_timing)
              </label>
              <input
                id={`${editorId}-roll`}
                type="text"
                value={rollTiming}
                onChange={(e) => setRollTiming(e.target.value)}
                placeholder="Lên cấp 8 ở vòng 4-2, roll cạn tiền để nâng 2 sao carry..."
                className="w-full px-3 py-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--text-muted)] transition-colors"
              />
            </div>
          </div>

          {/* Vietnamese Tips (multiline) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <label htmlFor={`${editorId}-tips`} className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                Mẹo Chơi Tiếng Việt (mỗi dòng = 1 mẹo)
              </label>
              <textarea
                id={`${editorId}-tips`}
                value={vietnameseTips}
                onChange={(e) => setVietnameseTips(e.target.value)}
                placeholder="Ưu tiên giữ máu đầu trận và ghép đồ sớm cho chủ lực&#10;Lên cấp 8 ở vòng 4-2, hoàn thiện dàn chắn và 2 sao chủ lực&#10;Điều chỉnh vị trí tránh khống chế và sát thủ đối phương"
                rows={4}
                className="w-full px-3 py-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--text-muted)] transition-colors resize-y"
              />
            </div>

            {/* Set 19 Unlock Chains & Unlockable Requirements */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label htmlFor={`${editorId}-unlocks`} className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                  <Lock className="w-3.5 h-3.5 text-[var(--text-primary)]" />
                  <span>Ghi Chú Mở Khóa Tướng (unlock_chains)</span>
                </label>
                {detectedUnlockUnits.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const autoLines = detectedUnlockUnits
                        .map((u) => `${u.name}: ${u.conditionVi}`)
                        .join('\n');
                      setUnlockChainsText(autoLines);
                    }}
                    className="text-caption font-semibold text-[var(--text-primary)] hover:underline shrink-0"
                  >
                    Tự điền ({detectedUnlockUnits.length} tướng 🔒)
                  </button>
                )}
              </div>
              <textarea
                id={`${editorId}-unlocks`}
                value={unlockChainsText}
                onChange={(e) => setUnlockChainsText(e.target.value)}
                placeholder="Tên Tướng: Điều kiện mở khóa (mỗi dòng 1 bước)&#10;Ví dụ: Baron Nashor: Đạt Cấp 10 và kích hoạt 7 Hư Không"
                rows={4}
                className="w-full px-3 py-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--text-muted)] transition-colors resize-y"
              />
            </div>
          </div>

          {/* Detected Set 19 Unlockable Units Preview */}
          {detectedUnlockUnits.length > 0 && (
            <div className="border-t border-hairline pt-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-caption font-bold text-[var(--text-primary)]">
                  Tướng Mở Khóa / 7 Vàng Phát Hiện Trong Đội Hình ({detectedUnlockUnits.length})
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {detectedUnlockUnits.map((u) => {
                  const isCost7 = u.cost === 7;
                  const borderColor = isCost7
                    ? 'var(--cost-7)'
                    : getCostBorderColor(u.cost);
                  return (
                    <div
                      key={u.id}
                      className="flex items-start gap-2.5 py-2 border-t border-hairline"
                    >
                      <EntityTrigger type="unit" id={u.id} ariaLabel={u.name}>
                        <div
                          className={`w-8 h-8 rounded-xs overflow-hidden shrink-0 bg-[var(--bg-slot)] champion-cost-border ${
                            isCost7 ? 'champion-cost-7' : ''
                          }`}
                          style={{ border: `2px solid ${borderColor}` }}
                        >
                          {u.iconUrl && (
                            <Image
                              src={u.iconUrl}
                              alt={u.name}
                              width={32}
                              height={32}
                              className="w-full h-full object-cover"
                              unoptimized
                            />
                          )}
                        </div>
                      </EntityTrigger>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-bold text-[var(--text-primary)]">
                            {u.name}
                          </span>
                          <span className="text-caption font-bold text-[var(--text-muted)] tabular-nums">
                            {u.cost}g
                          </span>
                          <span className="text-caption font-semibold px-1.5 py-0.2 rounded-xs bg-[var(--tier-b-bg)] text-[var(--text-primary)]">
                            Mở Khóa
                          </span>
                        </div>
                        <p className="text-caption text-[var(--text-secondary)] leading-snug mt-0.5">
                          <StarText text={u.conditionVi} language={language} />
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── Row 3: Board Positioning Editor ──────────────────────── */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label className="text-xs font-semibold text-[var(--text-secondary)]">
                Bảng Vị Trí 28 Ô
              </label>
              <button
                type="button"
                aria-expanded={showBoardEditor}
                onClick={() => setShowBoardEditor(!showBoardEditor)}
                className="flex items-center gap-1.5 text-xs text-[var(--text-primary)] hover:underline font-semibold transition-colors"
              >
                {showBoardEditor ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    <span>Thu gọn</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    <span>Mở rộng bảng vị trí</span>
                  </>
                )}
              </button>
            </div>

            {showBoardEditor && (
              <BoardEditor
                positions={boardPositioning}
                champions={champions}
                items={items}
                onChange={setBoardPositioning}
              />
            )}
          </div>

          {/* ── Action Buttons ────────────────────────────────────────── */}
          <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <button
              onClick={onToggleEdit}
              className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-[var(--bg-slot)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-semibold transition-colors"
            >
              <X className="w-4 h-4" />
              <span>Hủy</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-1.5 px-5 py-2 rounded-md station-button station-secondary text-sm font-bold disabled:cursor-not-allowed transition-colors"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>{saving ? 'Đang lưu...' : 'Lưu Thay Đổi'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
