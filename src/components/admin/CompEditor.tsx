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
  Auto: 'bg-slate-700 text-slate-300',
  S: 'bg-gradient-to-r from-rose-600 to-pink-600 text-white',
  A: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white',
  B: 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white',
  C: 'bg-gradient-to-r from-slate-600 to-slate-500 text-white',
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
    <div className="bg-[#131B2E] border border-[#1E293B] rounded-xl overflow-hidden transition-all shadow-lg shadow-black/20">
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
            <h3 className="text-sm font-bold text-slate-100 truncate">
              {displayName}
            </h3>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap text-[11px] text-slate-500">
              <span className="bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700/60 text-slate-400">
                {comp.guide_notes?.playstyle ?? 'Standard'}
              </span>
              <span>Bản {comp.patch}</span>
              <span>•</span>
              <span>{comp.games_count?.toLocaleString() ?? 0} trận</span>
              {comp.is_pinned && (
                <span className="text-amber-400 font-semibold">📌 HOT</span>
              )}
            </div>
          </div>
        </div>

        {/* Center: Core unit icons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
          {comp.core_units?.slice(0, 8).map((unit, idx) => (
            <div
              key={`${unit.champion_id}-${idx}`}
              className="w-9 h-9 rounded-md overflow-hidden shrink-0 bg-slate-900"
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
        <div className="flex items-center gap-4 shrink-0">
          <div className="flex items-center gap-3 text-center">
            <div>
              <div className="text-[10px] uppercase font-semibold text-slate-500">TB</div>
              <div className="text-xs font-bold text-emerald-400 flex items-center gap-0.5">
                <Trophy className="w-3 h-3 text-amber-400" />
                #{Number(comp.avg_placement).toFixed(2)}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase font-semibold text-slate-500">Top4</div>
              <div className="text-xs font-bold text-sky-400 flex items-center gap-0.5">
                <TrendingUp className="w-3 h-3" />
                {Number(comp.top4_rate).toFixed(1)}%
              </div>
            </div>
          </div>

          <button
            onClick={onToggleEdit}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
              isEditing
                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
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
        <div className="border-t border-[#1E293B] bg-[#0E1524] p-5 space-y-5 animate-fadeIn">
          {/* ── Row 1: Name + Tier + Pin ──────────────────────────────── */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Custom Name */}
            <div className="md:col-span-5">
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">
                Tên Việt Hóa (custom_name)
              </label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={autoName}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 text-sm placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500 transition-colors"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Ví dụ: &quot;Bài Dị Hàn - Reroll 2 Vàng&quot;
              </p>
            </div>

            {/* Tier Override */}
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">
                Xếp Hạng (tier_override)
              </label>
              <div className="flex items-center gap-1.5">
                {TIER_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    onClick={() => setTierOverride(opt)}
                    className={`px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                      tierOverride === opt
                        ? TIER_COLORS[opt]
                        : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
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
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all w-full justify-center ${
                  isPinned
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40 shadow-md shadow-amber-500/10'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700 border border-slate-700'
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
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">
                Lối Chơi (playstyle)
              </label>
              <select
                value={playstyle}
                onChange={(e) => setPlaystyle(e.target.value as PlaystyleTag)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500 transition-colors"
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
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">
                Ưu Tiên Đồ (phẩy phân cách)
              </label>
              <input
                type="text"
                value={itemPriority}
                onChange={(e) => setItemPriority(e.target.value)}
                placeholder="Vô Cực Kiếm, Cung Xanh, Giáp Warmog"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 text-sm placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500 transition-colors"
              />
            </div>

            {/* Recommended Augments */}
            <div className="md:col-span-5">
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">
                Ấn Khuyến Nghị (phẩy phân cách)
              </label>
              <input
                type="text"
                value={recommendedAugments}
                onChange={(e) => setRecommendedAugments(e.target.value)}
                placeholder="Huy Hiệu Thần Rừng, Mầm Sống Sinh Sôi"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 text-sm placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500 transition-colors"
              />
            </div>
          </div>

          {/* Early game & Roll timing */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">
                Đầu Trận / Giữ Máu (early_game)
              </label>
              <input
                type="text"
                value={earlyGame}
                onChange={(e) => setEarlyGame(e.target.value)}
                placeholder="Khởi đầu với khung 3 Thần Rừng và Tiên Linh giữ máu..."
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 text-sm placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">
                Thời Điểm Roll / Lên Cấp (roll_timing)
              </label>
              <input
                type="text"
                value={rollTiming}
                onChange={(e) => setRollTiming(e.target.value)}
                placeholder="Lên cấp 8 ở vòng 4-2, roll cạn tiền để nâng 2 sao carry..."
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 text-sm placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500 transition-colors"
              />
            </div>
          </div>

          {/* Vietnamese Tips (multiline) */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">
              Mẹo Chơi Tiếng Việt (mỗi dòng = 1 mẹo)
            </label>
            <textarea
              value={vietnameseTips}
              onChange={(e) => setVietnameseTips(e.target.value)}
              placeholder="Xếp Ezreal ở góc an toàn để tránh bị sốc sát thương&#10;Lên cấp 8 ở vòng 4-2, hoàn thiện dàn chắn Hecarim/Taric&#10;Ưu tiên kích mốc 6 Thần Rừng để tối đa hóa chỉ số"
              rows={4}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 text-sm placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500 transition-colors resize-y"
            />
          </div>

          {/* ── Row 3: Board Positioning Editor ──────────────────────── */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-xs font-semibold text-slate-400 uppercase">
                Bảng Vị Trí 28 Ô (board_positioning)
              </label>
              <button
                onClick={() => setShowBoardEditor(!showBoardEditor)}
                className="flex items-center gap-1.5 text-xs text-sky-400 hover:text-sky-300 font-semibold transition-colors"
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
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
            <button
              onClick={onToggleEdit}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 text-sm font-semibold transition-colors"
            >
              <X className="w-4 h-4" />
              <span>Hủy</span>
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-sm font-bold shadow-md shadow-emerald-500/20 hover:shadow-emerald-500/40 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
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
