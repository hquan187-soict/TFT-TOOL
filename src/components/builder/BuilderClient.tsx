'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { StaticEntity } from '@/types/tft';
import {
  BuilderHexUnit,
  encodeBoardState,
  decodeBoardState,
} from '@/lib/builder-codec';
import { calculateBoardTraits } from '@/lib/traits';
import { InteractiveHexBoard } from './InteractiveHexBoard';
import { RosterPicker } from './RosterPicker';
import { ItemPicker } from './ItemPicker';
import { TraitSidebar } from './TraitSidebar';
import {
  Share2,
  Trash2,
  Check,
  Sparkles,
  Layers,
  Sword,
  Shield,
  Edit2,
  Copy,
} from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';
import { encodeTeamPlannerCode } from '@/lib/adapters/team-planner-code';

interface BuilderClientProps {
  initialCode?: string;
  allChampions: StaticEntity[];
  allTraits: StaticEntity[];
  activeSetId?: string;
}

export const BuilderClient: React.FC<BuilderClientProps> = ({
  initialCode = '',
  allChampions,
  allTraits,
  activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19',
}) => {
  // Champion entity map for quick rehydration
  const champMap = useMemo(() => {
    const map = new Map<string, StaticEntity>();
    for (const c of allChampions) {
      map.set(c.id, c);
      map.set(c.id.toLowerCase(), c);
      if (c.name) map.set(c.name.toLowerCase(), c);
    }
    return map;
  }, [allChampions]);

  // Initial state restoration from URL ?code=...
  const [title, setTitle] = useState('Đội Hình Mới');
  const [units, setUnits] = useState<BuilderHexUnit[]>(() => {
    if (!initialCode) return [];
    const decoded = decodeBoardState(initialCode);
    if (!decoded) return [];

    return decoded.rawUnits.map((u) => {
      const entity =
        champMap.get(u.champion_id) ||
        champMap.get(u.champion_id.toLowerCase());

      return {
        champion_id: u.champion_id,
        name: entity?.name || u.champion_id.replace(/^DA_\d+_/, '').replace(/^TFT\d+_/, ''),
        row: u.row,
        col: u.col,
        cost: entity?.cost || 1,
        star_level: u.star_level,
        items: u.items,
        icon_url: entity?.icon_url || '',
        traits: entity?.traits || [],
      };
    });
  });

  const [selectedHex, setSelectedHex] = useState<{ row: number; col: number } | null>(
    null
  );
  const [activeTab, setActiveTab] = useState<'roster' | 'items'>('roster');
  const [copiedToast, setCopiedToast] = useState(false);
  const [copiedPlannerToast, setCopiedPlannerToast] = useState(false);

  // Synchronize decoded title
  useEffect(() => {
    if (initialCode) {
      const decoded = decodeBoardState(initialCode);
      if (decoded?.title) {
        setTitle(decoded.title);
      }
    }
  }, [initialCode]);

  // Currently selected unit for item equipping
  const selectedUnit = useMemo(() => {
    if (!selectedHex) return null;
    return units.find((u) => u.row === selectedHex.row && u.col === selectedHex.col) ?? null;
  }, [selectedHex, units]);

  // Auto-sync URL parameter ?code=... with zero page reloads
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const code = encodeBoardState(title, units);
    const url = code ? `/builder?code=${code}` : '/builder';
    window.history.replaceState(null, '', url);
  }, [title, units]);

  const traitIconMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const tr of allTraits) {
      if (tr.name && tr.icon_url) map.set(tr.name.toLowerCase(), tr.icon_url);
      const nameEn = tr.name_en || tr.mechanics?.name_en;
      if (nameEn && tr.icon_url) map.set(nameEn.toLowerCase(), tr.icon_url);
    }
    return map;
  }, [allTraits]);

  // Real-time Trait Calculation
  const { activeTraits, inactiveTraits } = useMemo(() => {
    return calculateBoardTraits(units, traitIconMap, activeSetId);
  }, [units, traitIconMap, activeSetId]);

  // ── Handlers ───────────────────────────────────────────────────────────────

  // Select Hex
  const handleSelectHex = useCallback((row: number, col: number) => {
    setSelectedHex({ row, col });
    // If selecting an occupied hex, switch to item tab for quick equipping
    const unitOnHex = units.find((u) => u.row === row && u.col === col);
    if (unitOnHex) {
      setActiveTab('items');
    }
  }, [units]);

  // Place Champion onto Hex
  const handleSelectChampion = useCallback(
    (champ: StaticEntity) => {
      setUnits((prev) => {
        let targetRow = selectedHex?.row;
        let targetCol = selectedHex?.col;

        // If no hex selected, find first empty cell
        if (targetRow === undefined || targetCol === undefined) {
          const occupied = new Set(prev.map((u) => `${u.row}-${u.col}`));
          foundEmpty: for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 7; c++) {
              if (!occupied.has(`${r}-${c}`)) {
                targetRow = r;
                targetCol = c;
                break foundEmpty;
              }
            }
          }
        }

        if (targetRow === undefined || targetCol === undefined) {
          return prev; // Board is completely full (28/28)
        }

        // Remove any unit currently on this target cell
        const filtered = prev.filter(
          (u) => !(u.row === targetRow && u.col === targetCol)
        );

        const newUnit: BuilderHexUnit = {
          champion_id: champ.id,
          name: champ.name,
          row: targetRow,
          col: targetCol,
          cost: champ.cost,
          star_level: 2, // default 2-star
          items: [],
          icon_url: champ.icon_url,
          traits: champ.traits || [],
        };

        setSelectedHex({ row: targetRow, col: targetCol });
        return [...filtered, newUnit];
      });
    },
    [selectedHex]
  );

  // Equip Item onto selected champion
  const handleEquipItem = useCallback(
    (itemId: string) => {
      if (!selectedHex) return;

      setUnits((prev) => {
        return prev.map((u) => {
          if (u.row === selectedHex.row && u.col === selectedHex.col) {
            const currentItems = u.items || [];
            if (currentItems.length >= 3) return u; // max 3 items
            return {
              ...u,
              items: [...currentItems, itemId],
            };
          }
          return u;
        });
      });
    },
    [selectedHex]
  );

  // Cycle star level (1 -> 2 -> 3 -> 1)
  const handleCycleStarLevel = useCallback((row: number, col: number) => {
    setUnits((prev) =>
      prev.map((u) => {
        if (u.row === row && u.col === col) {
          const nextStar = u.star_level === 3 ? 1 : u.star_level === 2 ? 3 : 2;
          return { ...u, star_level: nextStar as 1 | 2 | 3 };
        }
        return u;
      })
    );
  }, []);

  // Remove unit
  const handleRemoveUnit = useCallback((row: number, col: number) => {
    setUnits((prev) => prev.filter((u) => !(u.row === row && u.col === col)));
    if (selectedHex?.row === row && selectedHex?.col === col) {
      setSelectedHex(null);
    }
  }, [selectedHex]);

  // Remove item
  const handleRemoveItem = useCallback(
    (row: number, col: number, itemIndex: number) => {
      setUnits((prev) =>
        prev.map((u) => {
          if (u.row === row && u.col === col) {
            const updatedItems = [...u.items];
            updatedItems.splice(itemIndex, 1);
            return { ...u, items: updatedItems };
          }
          return u;
        })
      );
    },
    []
  );

  // Move or swap units on board
  const handleMoveUnit = useCallback(
    (fromRow: number, fromCol: number, toRow: number, toCol: number) => {
      if (fromRow === toRow && fromCol === toCol) return;

      setUnits((prev) => {
        const fromUnit = prev.find((u) => u.row === fromRow && u.col === fromCol);
        const toUnit = prev.find((u) => u.row === toRow && u.col === toCol);

        if (!fromUnit) return prev;

        const rest = prev.filter(
          (u) =>
            !(u.row === fromRow && u.col === fromCol) &&
            !(u.row === toRow && u.col === toCol)
        );

        const movedFrom: BuilderHexUnit = { ...fromUnit, row: toRow, col: toCol };

        if (toUnit) {
          const swappedTo: BuilderHexUnit = { ...toUnit, row: fromRow, col: fromCol };
          return [...rest, movedFrom, swappedTo];
        }

        return [...rest, movedFrom];
      });

      setSelectedHex({ row: toRow, col: toCol });
    },
    []
  );

  // Drop champion from roster
  const handleDropChampion = useCallback(
    (row: number, col: number, championId: string) => {
      const champ =
        champMap.get(championId) || champMap.get(championId.toLowerCase());
      if (!champ) return;

      setUnits((prev) => {
        const filtered = prev.filter((u) => !(u.row === row && u.col === col));
        const newUnit: BuilderHexUnit = {
          champion_id: champ.id,
          name: champ.name,
          row,
          col,
          cost: champ.cost,
          star_level: 2,
          items: [],
          icon_url: champ.icon_url,
          traits: champ.traits || [],
        };
        return [...filtered, newUnit];
      });

      setSelectedHex({ row, col });
    },
    [champMap]
  );

  // Drop item
  const handleDropItem = useCallback(
    (row: number, col: number, itemId: string) => {
      setUnits((prev) =>
        prev.map((u) => {
          if (u.row === row && u.col === col) {
            const currentItems = u.items || [];
            if (currentItems.length >= 3) return u;
            return {
              ...u,
              items: [...currentItems, itemId],
            };
          }
          return u;
        })
      );
      setSelectedHex({ row, col });
    },
    []
  );

  // Clear Board
  const handleClearBoard = () => {
    if (units.length === 0) return;
    if (window.confirm('Bạn có chắc chắn muốn xóa toàn bộ tướng trên bàn cờ?')) {
      setUnits([]);
      setSelectedHex(null);
    }
  };

  // Copy Share Link
  const handleCopyLink = () => {
    if (typeof window === 'undefined') return;
    const code = encodeBoardState(title, units);
    const fullUrl = `${window.location.origin}/builder?code=${code}`;

    navigator.clipboard.writeText(fullUrl).then(() => {
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 2500);
    });
  };

  // Copy In-Game Team Planner Code
  const handleCopyPlannerCode = () => {
    if (typeof window === 'undefined' || units.length === 0) return;
    const plannerCode = encodeTeamPlannerCode(units, activeSetId);

    navigator.clipboard.writeText(plannerCode).then(() => {
      setCopiedPlannerToast(true);
      setTimeout(() => setCopiedPlannerToast(false), 3000);
    });
  };

  const { t, language } = usePreferences();

  return (
    <div className="w-full space-y-6">
      {/* Top Action Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 sm:p-4 bg-surface border border-border-subtle rounded-lg shadow-md transition-colors">
          {/* Editable Title */}
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={language === 'vi' ? 'Đặt tên đội hình...' : 'Name your team comp...'}
            className="w-full px-3 py-1.5 bg-canvas border border-border-subtle rounded text-sm font-bold text-[var(--text-primary)] focus:outline-none focus:border-sky-500/50"
          />
        </div>

        {/* Action Buttons: Copy Share Link, Copy Team Planner Code & Clear */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {/* Copy Share Link */}
          <button
            type="button"
            onClick={handleCopyLink}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-sky-700 hover:bg-sky-800 text-white dark:bg-sky-600 dark:hover:bg-sky-500 text-xs font-bold transition-all shadow-sm"
          >
            {copiedToast ? (
              <>
                <Check className="w-3.5 h-3.5 text-white" />
                <span>{language === 'vi' ? 'Đã Sao Chép Link!' : 'Copied Link!'}</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                <span>{t('copy_share_link')}</span>
              </>
            )}
          </button>

          {/* Copy In-Game Team Planner Code */}
          <button
            type="button"
            onClick={handleCopyPlannerCode}
            disabled={units.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-500/30 text-xs font-bold transition-all shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
            title={language === 'vi' ? 'Sao chép mã để dán vào Team Planner trong game' : 'Copy code to paste in TFT in-game Team Planner'}
          >
            {copiedPlannerToast ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-800 dark:text-emerald-400" />
                <span>{language === 'vi' ? 'Đã Chép Mã Đội!' : 'Copied Code!'}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-amber-800 dark:text-amber-400" />
                <span>{language === 'vi' ? 'Mã Đội (In-Game)' : 'Team Planner Code'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleClearBoard}
            disabled={units.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-canvas hover:bg-rose-500/15 hover:text-rose-700 dark:hover:text-rose-300 border border-border-subtle hover:border-rose-500/30 text-text-muted text-xs font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            title={language === 'vi' ? 'Xóa toàn bộ tướng' : 'Clear all units'}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {language === 'vi' ? 'Xóa Bàn Cờ' : 'Clear Board'}
            </span>
          </button>
        </div>
      </div>

      {/* In-Game Planner Toast Notice */}
      {copiedPlannerToast && (
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs animate-in fade-in duration-200 shadow-md">
          <Check className="w-4 h-4 text-emerald-800 dark:text-emerald-400 shrink-0" />
          <span>
            {language === 'vi'
              ? 'Đã chép mã đội! Dán trực tiếp vào Team Planner trong game TFT để lưu đội hình.'
              : 'Team Planner code copied! Paste directly into the in-game TFT Team Planner to import.'}
          </span>
        </div>
      )}

      {/* Main Workspace Grid (Hex Board + Trait Sidebar) */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Center / Left: Interactive 28-Hex Board */}
        <div className="lg:col-span-3 space-y-4">
          <InteractiveHexBoard
            units={units}
            selectedHex={selectedHex}
            onSelectHex={handleSelectHex}
            onRemoveUnit={handleRemoveUnit}
            onCycleStarLevel={handleCycleStarLevel}
            onRemoveItem={handleRemoveItem}
            onMoveUnit={handleMoveUnit}
            onDropChampion={handleDropChampion}
            onDropItem={handleDropItem}
          />

          {/* Drawer / Picker Tabs */}
          <div className="space-y-2">
            <div className="flex items-center gap-1 border-b border-[var(--border-subtle)] pb-1">
              <button
                type="button"
                onClick={() => setActiveTab('roster')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-t-md text-xs font-bold transition-colors tabular-nums ${
                  activeTab === 'roster'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-t border-l border-r border-[var(--border-strong)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>Danh Sách Tướng ({allChampions.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('items')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-t-md text-xs font-bold transition-colors ${
                  activeTab === 'items'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-t border-l border-r border-[var(--border-strong)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Sword className="w-3.5 h-3.5" style={{ color: 'var(--tier-b)' }} />
                <span>Trang Bị Ghép</span>
              </button>
            </div>

            {/* Active Drawer View */}
            {activeTab === 'roster' ? (
              <RosterPicker
                champions={allChampions}
                onSelectChampion={handleSelectChampion}
              />
            ) : (
              <ItemPicker
                selectedUnit={selectedUnit}
                onEquipItem={handleEquipItem}
              />
            )}
          </div>
        </div>

        {/* Right: Trait Synergies & Team Telemetry */}
        <div className="lg:col-span-1">
          <div className="sticky top-[72px] space-y-4">
            <TraitSidebar
              activeTraits={activeTraits}
              inactiveTraits={inactiveTraits}
              units={units}
            />

            {/* Zero-DB Sharing Guidance Note */}
            <div className="p-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg text-[11px] text-[var(--text-secondary)] space-y-1">
              <div className="font-bold text-[var(--text-primary)] flex items-center gap-1">
                <Share2 className="w-3 h-3 text-[var(--accent-primary)]" />
                <span>Chia sẻ tức thì (Zero-DB)</span>
              </div>
              <p className="leading-relaxed">
                Toàn bộ bàn cờ, vị trí ô, cấp sao và trang bị được mã hóa trực tiếp vào URL. Bạn chỉ cần gửi link cho bạn bè để họ mở và chỉnh sửa ngay lập tức!
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
