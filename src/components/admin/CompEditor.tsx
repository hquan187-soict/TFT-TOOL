'use client';

import React, { useState, useCallback, useEffect } from 'react';
import Image from 'next/image';
import { saveComp } from '@/app/admin/actions';
import type {
  MetaComp,
  StaticEntity,
  TierRating,
  HexPosition,
  CompGuideNotes,
  PlaystyleTag,
} from '@/types/tft';
import { getCostBorderColor } from '@/lib/utils';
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
  Sparkles,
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

const TIER_OPTIONS: TierOption[] = ['Auto', 'S', 'A', 'B', 'C'];

const PLAYSTYLE_OPTIONS: PlaystyleTag[] = [
  'Fast 8',
  'Slow Roll Lvl 5',
  'Slow Roll Lvl 6',
  'Slow Roll Lvl 7',
  'Hyper Roll',
  'Lên 9 Exodia',
  'Standard 4 Tiền',
];

const TIER_COLORS: Record<string, string> = {
  Auto: 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border border-[var(--border-subtle)]',
  S: 'bg-[var(--tier-s-bg)] text-[var(--tier-s)] border border-[var(--tier-s)]/35',
  A: 'bg-[var(--tier-a-bg)] text-[var(--tier-a)] border border-[var(--tier-a)]/35',
  B: 'bg-[var(--tier-b-bg)] text-[var(--tier-b)] border border-[var(--tier-b)]/35',
  C: 'bg-[var(--tier-c-bg)] text-[var(--tier-c)] border border-[var(--tier-c)]/35',
};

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

  // Save state
  const [saving, setSaving] = useState(false);
  const [showBoardEditor, setShowBoardEditor] = useState(false);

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
      const guideNotes: Partial<CompGuideNotes> = {
        playstyle,
        early_game: earlyGame.trim() || undefined,
        roll_timing: rollTiming.trim() || undefined,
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
      };

      const result = await saveComp({
        comp_signature: comp.comp_signature,
        custom_name: customName.trim() || undefined,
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
    onSaveSuccess,
    onSaveError,
  ]);

  // ── Tier badge ─────────────────────────────────────────────────────────────

  const displayTier = tierOverride === 'Auto' ? (comp.tier_override ?? 'B') : tierOverride;

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg overflow-hidden transition-colors shadow-sm">
      {/* ── Summary row (always visible) ──────────────────────────────── */}
      <div className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Left: Tier + Name + Stats */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div
            className={`px-2.5 py-1 rounded-md text-xs font-extrabold shrink-0 ${
              TIER_COLORS[displayTier] ?? TIER_COLORS.B
            }`}
          >
            {displayTier === 'S' && <Sparkles className="w-3 h-3 inline mr-1" />}
            TIER {displayTier}
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold text-[var(--text-primary)] truncate">
              {displayName}
            </h3>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap text-[11px] text-[var(--text-muted)] tabular-nums">
              <span className="bg-[var(--bg-slot)] px-1.5 py-0.5 rounded border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                {comp.guide_notes?.playstyle ?? 'Standard'}
              </span>
              <span>Bản {comp.patch}</span>
              <span>•</span>
              <span>{comp.games_count?.toLocaleString() ?? 0} trận</span>
              {comp.is_pinned && (
                <span className="font-semibold" style={{ color: 'var(--tier-a)' }}>HOT META</span>
              )}
            </div>
          </div>
        </div>

        {/* Center: Core unit icons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
          {comp.core_units?.slice(0, 8).map((unit, idx) => (
            <div
              key={`${unit.champion_id}-${idx}`}
              className="w-9 h-9 rounded-md overflow-hidden shrink-0 bg-[var(--bg-slot)]"
              style={{
                border: `2px solid ${getCostBorderColor(unit.cost)}`,
              }}
              title={`${unit.name} (${unit.cost}g)`}
            >
              <Image
                src={unit.icon_url}
                alt={unit.name}
                width={36}
                height={36}
                className="w-full h-full object-cover"
                unoptimized
              />
            </div>
          ))}
        </div>

        {/* Right: Stats + Edit button */}
        <div className="flex items-center gap-4 shrink-0 tabular-nums">
          <div className="flex items-center gap-3 text-center">
            <div>
              <div className="text-[10px] uppercase font-semibold text-[var(--text-muted)]">TB</div>
              <div className="text-xs font-bold flex items-center gap-0.5" style={{ color: 'var(--tier-c)' }}>
                <Trophy className="w-3 h-3" style={{ color: 'var(--tier-b)' }} />
                #{Number(comp.avg_placement).toFixed(2)}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase font-semibold text-[var(--text-muted)]">Top4</div>
              <div className="text-xs font-bold text-[var(--accent-primary)] flex items-center gap-0.5">
                <TrendingUp className="w-3 h-3" />
                {Number(comp.top4_rate).toFixed(1)}%
              </div>
            </div>
          </div>

          <button
            onClick={onToggleEdit}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold transition-colors border ${
              isEditing
                ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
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
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 space-y-5 animate-fadeIn">
          {/* ── Row 1: Name + Tier + Pin ──────────────────────────────── */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Custom Name */}
            <div className="md:col-span-5">
              <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase mb-1.5">
                Tên Việt Hóa (custom_name)
              </label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={autoName}
                className="w-full px-3 py-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
              />
              <p className="text-[11px] text-[var(--text-muted)] mt-1">
                Ví dụ: &quot;Bài Dị Hàn - Reroll 2 Vàng&quot;
              </p>
            </div>

            {/* Tier Override */}
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase mb-1.5">
                Xếp Hạng (tier_override)
              </label>
              <div className="flex items-center gap-1.5">
                {TIER_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    onClick={() => setTierOverride(opt)}
                    className={`px-3 py-2 rounded-md text-xs font-bold transition-colors ${
                      tierOverride === opt
                        ? TIER_COLORS[opt]
                        : 'bg-[var(--bg-slot)] text-[var(--text-muted)] border border-[var(--border-subtle)] hover:bg-[var(--bg-surface)]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Pin Toggle */}
            <div className="md:col-span-3 flex items-end">
              <button
                onClick={() => setIsPinned(!isPinned)}
                className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-bold transition-colors w-full justify-center border ${
                  isPinned
                    ? 'bg-[var(--tier-a-bg)] text-[var(--tier-a)] border-[var(--tier-a)]/40'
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
            </div>
          </div>

          {/* ── Row 2: Guide Notes ────────────────────────────────────── */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Playstyle */}
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase mb-1.5">
                Lối Chơi (playstyle)
              </label>
              <select
                value={playstyle}
                onChange={(e) => setPlaystyle(e.target.value as PlaystyleTag)}
                className="w-full px-3 py-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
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
              <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase mb-1.5">
                Ưu Tiên Đồ (phẩy phân cách)
              </label>
              <input
                type="text"
                value={itemPriority}
                onChange={(e) => setItemPriority(e.target.value)}
                placeholder="Vô Cực Kiếm, Cung Xanh, Giáp Warmog"
                className="w-full px-3 py-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
              />
            </div>

            {/* Recommended Augments */}
            <div className="md:col-span-5">
              <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase mb-1.5">
                Ấn Khuyến Nghị (phẩy phân cách)
              </label>
              <input
                type="text"
                value={recommendedAugments}
                onChange={(e) => setRecommendedAugments(e.target.value)}
                placeholder="Huy Hiệu Thần Rừng, Mầm Sống Sinh Sôi"
                className="w-full px-3 py-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
              />
            </div>
          </div>

          {/* Early game & Roll timing */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase mb-1.5">
                Đầu Trận / Giữ Máu (early_game)
              </label>
              <input
                type="text"
                value={earlyGame}
                onChange={(e) => setEarlyGame(e.target.value)}
                placeholder="Khởi đầu với khung 3 Thần Rừng và Tiên Linh giữ máu..."
                className="w-full px-3 py-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase mb-1.5">
                Thời Điểm Roll / Lên Cấp (roll_timing)
              </label>
              <input
                type="text"
                value={rollTiming}
                onChange={(e) => setRollTiming(e.target.value)}
                placeholder="Lên cấp 8 ở vòng 4-2, roll cạn tiền để nâng 2 sao carry..."
                className="w-full px-3 py-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
              />
            </div>
          </div>

          {/* Vietnamese Tips (multiline) */}
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase mb-1.5">
              Mẹo Chơi Tiếng Việt (mỗi dòng = 1 mẹo)
            </label>
            <textarea
              value={vietnameseTips}
              onChange={(e) => setVietnameseTips(e.target.value)}
              placeholder="Xếp Ezreal ở góc an toàn để tránh bị sốc sát thương&#10;Lên cấp 8 ở vòng 4-2, hoàn thiện dàn chắn Hecarim/Taric&#10;Ưu tiên kích mốc 6 Thần Rừng để tối đa hóa chỉ số"
              rows={4}
              className="w-full px-3 py-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors resize-y"
            />
          </div>

          {/* ── Row 3: Board Positioning Editor ──────────────────────── */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase">
                Bảng Vị Trí 28 Ô (board_positioning)
              </label>
              <button
                onClick={() => setShowBoardEditor(!showBoardEditor)}
                className="flex items-center gap-1.5 text-xs text-[var(--accent-primary)] hover:underline font-semibold transition-colors"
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
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--border-subtle)]">
            <button
              onClick={onToggleEdit}
              className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-[var(--bg-slot)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-semibold transition-colors"
            >
              <X className="w-4 h-4" />
              <span>Hủy</span>
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-1.5 px-5 py-2 rounded-md bg-[var(--accent-primary)] text-white dark:text-neutral-950 text-sm font-bold hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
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
