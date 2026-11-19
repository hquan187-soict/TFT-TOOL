'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { MetaComp, StaticEntity } from '@/types/tft';
import { InteractiveHexBoard } from './InteractiveHexBoard';
import { RosterPicker } from './RosterPicker';
import { ItemPicker } from './ItemPicker';
import { TraitSidebar } from './TraitSidebar';
import {
  Share2,
  Trash2,
  Check,
  Layers,
  Sword,
  Copy,
  Download,
  Upload,
  X,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';
import {
  encodeTeamPlannerCode,
  decodeTeamPlannerCode,
} from '@/lib/adapters/team-planner-code';
import {
  ExtendedBuilderUnit,
  encodeSet19BoardState,
  decodeSet19BoardState,
  calculateSet19BoardTraits,
  buildChampionLookupMap,
  extractChampionMetaFlags,
  autoPlaceDecodedChampions,
  buildUnitsFromMetaComp,
} from './builder-utils';

interface BuilderClientProps {
  initialCode?: string;
  initialCompSignature?: string;
  allChampions: StaticEntity[];
  allTraits: StaticEntity[];
  allItems?: StaticEntity[];
  metaComps?: MetaComp[];
  activeSetId?: string;
}

interface ToastBanner {
  type: 'success' | 'error' | 'undo';
  message: string;
}

function hydrateUnitsFromUrlToken(
  token: string,
  allChampions: StaticEntity[],
  champMap: Map<string, StaticEntity>
): { title?: string; units: ExtendedBuilderUnit[] } | null {
  const clean = token.trim();
  if (!clean) return null;

  // Support pasting an In-Game Team Planner code (`02...TFTSet19` / `TFTSet18`) directly in URL
  if (/^0[12][0-9a-fA-F]{10,}.*TFTSet\d+/i.test(clean)) {
    const decodedPlanner = decodeTeamPlannerCode(clean);
    if (decodedPlanner.champions.length > 0) {
      return {
        units: autoPlaceDecodedChampions(decodedPlanner.champions, allChampions),
      };
    }
  }

  const decoded = decodeSet19BoardState(clean);
  if (!decoded) return null;

  const units: ExtendedBuilderUnit[] = decoded.rawUnits.map((u) => {
    const entity =
      champMap.get(u.champion_id) ??
      champMap.get(u.champion_id.toLowerCase());
    const flags = extractChampionMetaFlags(entity);

    return {
      champion_id: entity?.id || u.champion_id,
      name:
        entity?.name ||
        u.champion_id.replace(/^DA_\d+_/, '').replace(/^TFT\d+_/, ''),
      row: u.row,
      col: u.col,
      cost: entity?.cost || 1,
      star_level: u.star_level,
      items: u.items,
      icon_url: entity?.icon_url || '',
      traits: entity?.traits || [],
      slotsRequired: flags.slotsRequired,
      isLocked: flags.isLocked,
    };
  });

  return {
    title: decoded.title,
    units,
  };
}

export const BuilderClient: React.FC<BuilderClientProps> = ({
  initialCode = '',
  initialCompSignature = '',
  allChampions,
  allTraits,
  allItems = [],
  metaComps = [],
  activeSetId = process.env.NEXT_PUBLIC_ACTIVE_SET_ID || 'TFT19',
}) => {
  const searchParams = useSearchParams();
  const { language } = usePreferences();

  const champMap = useMemo(
    () => buildChampionLookupMap(allChampions),
    [allChampions]
  );

  // Resolve incoming URL deep-link params (`?board=`, `?code=`, `?comp=`)
  const urlBoardOrCode =
    searchParams.get('board') || searchParams.get('code') || initialCode || '';
  const urlCompSignature =
    searchParams.get('comp') || initialCompSignature || '';

  const resolveInitialState = useCallback((): {
    title: string;
    units: ExtendedBuilderUnit[];
  } => {
    if (urlBoardOrCode) {
      const hydrated = hydrateUnitsFromUrlToken(
        urlBoardOrCode,
        allChampions,
        champMap
      );
      if (hydrated) {
        return {
          title: hydrated.title || 'Đội Hình Mới',
          units: hydrated.units,
        };
      }
    }

    if (urlCompSignature && metaComps.length > 0) {
      const targetLower = urlCompSignature.trim().toLowerCase();
      const matchedComp = metaComps.find(
        (c) => c.comp_signature.toLowerCase() === targetLower
      );
      if (matchedComp) {
        return {
          title: matchedComp.custom_name || 'Đội Hình Meta',
          units: buildUnitsFromMetaComp(matchedComp, allChampions),
        };
      }
    }

    return { title: 'Đội Hình Mới', units: [] };
  }, [urlBoardOrCode, urlCompSignature, allChampions, champMap, metaComps]);

  const initialState = useMemo(() => resolveInitialState(), [resolveInitialState]);

  const [title, setTitle] = useState<string>(() => initialState.title);
  const [units, setUnits] = useState<ExtendedBuilderUnit[]>(() => initialState.units);
  const [selectedHex, setSelectedHex] = useState<{ row: number; col: number } | null>(
    null
  );
  const [activeTab, setActiveTab] = useState<'roster' | 'items'>('roster');

  // Import panel & toast states
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [importCodeInput, setImportCodeInput] = useState('');
  const [toast, setToast] = useState<ToastBanner | null>(null);
  const [copiedLinkFlag, setCopiedLinkFlag] = useState(false);
  const [copiedExportFlag, setCopiedExportFlag] = useState(false);
  const undoSnapshotRef = useRef<{
    title: string;
    units: ExtendedBuilderUnit[];
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (next: ToastBanner, durationMs = 3500) => {
      if (toastTimerRef.current !== null) {
        clearTimeout(toastTimerRef.current);
      }
      setToast(next);
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, durationMs);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Re-hydrate only when external navigation params (`initialCode`, `initialCompSignature`, `searchParams`) change
  const lastExternalKeyRef = useRef<string>(`${urlBoardOrCode}::${urlCompSignature}`);
  const selfSyncedBoardRef = useRef<string>('');

  useEffect(() => {
    const incomingKey = `${urlBoardOrCode}::${urlCompSignature}`;
    if (incomingKey === lastExternalKeyRef.current) return;
    if (urlBoardOrCode && urlBoardOrCode === selfSyncedBoardRef.current) {
      lastExternalKeyRef.current = incomingKey;
      return;
    }

    lastExternalKeyRef.current = incomingKey;
    const next = resolveInitialState();
    setTitle(next.title);
    setUnits(next.units);
    setSelectedHex(null);
  }, [urlBoardOrCode, urlCompSignature, resolveInitialState]);

  // Auto-sync URL parameter `?board=...` without page reloads
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (units.length === 0) {
      selfSyncedBoardRef.current = '';
      if (!urlCompSignature) {
        window.history.replaceState(null, '', '/builder');
      }
      return;
    }
    const encoded = encodeSet19BoardState(title, units);
    if (encoded) {
      selfSyncedBoardRef.current = encoded;
      window.history.replaceState(null, '', `/builder?board=${encoded}`);
    }
  }, [title, units, urlCompSignature]);

  // Currently selected unit for item equipping
  const selectedUnit = useMemo(() => {
    if (!selectedHex) return null;
    return (
      units.find((u) => u.row === selectedHex.row && u.col === selectedHex.col) ??
      null
    );
  }, [selectedHex, units]);

  const traitIconMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const tr of allTraits) {
      if (!tr.icon_url) continue;
      if (tr.id) map.set(tr.id.toLowerCase(), tr.icon_url);
      if (tr.name) map.set(tr.name.toLowerCase(), tr.icon_url);
      const nameEn = tr.name_en || tr.mechanics?.name_en;
      if (nameEn) map.set(nameEn.toLowerCase(), tr.icon_url);
    }
    return map;
  }, [allTraits]);

  // Real-time Set 19 Smart Trait Calculation (Emblems +1, K/DA Stars, 47 Traits)
  const { activeTraits, inactiveTraits } = useMemo(() => {
    return calculateSet19BoardTraits(units, traitIconMap, allItems, activeSetId);
  }, [units, traitIconMap, allItems, activeSetId]);

  // ── Board Handlers ──────────────────────────────────────────────────────────

  const handleSelectHex = useCallback(
    (row: number, col: number) => {
      setSelectedHex({ row, col });
      const unitOnHex = units.find((u) => u.row === row && u.col === col);
      if (unitOnHex) {
        setActiveTab('items');
      }
    },
    [units]
  );

  const handleSelectChampion = useCallback(
    (champ: StaticEntity) => {
      setUnits((prev) => {
        let targetRow = selectedHex?.row;
        let targetCol = selectedHex?.col;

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
          return prev;
        }

        const filtered = prev.filter(
          (u) => !(u.row === targetRow && u.col === targetCol)
        );
        const flags = extractChampionMetaFlags(champ);

        const newUnit: ExtendedBuilderUnit = {
          champion_id: champ.id,
          name: champ.name,
          row: targetRow,
          col: targetCol,
          cost: champ.cost,
          star_level: 2,
          items: [],
          icon_url: champ.icon_url,
          traits: champ.traits || [],
          slotsRequired: flags.slotsRequired,
          isLocked: flags.isLocked,
        };

        setSelectedHex({ row: targetRow, col: targetCol });
        return [...filtered, newUnit];
      });
    },
    [selectedHex]
  );

  const handleEquipItem = useCallback(
    (itemId: string) => {
      if (!selectedHex) return;

      setUnits((prev) =>
        prev.map((u) => {
          if (u.row === selectedHex.row && u.col === selectedHex.col) {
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
    },
    [selectedHex]
  );

  // Cycle star level: 1★ -> 2★ -> 3★ -> 4★ -> 1★
  const handleCycleStarLevel = useCallback((row: number, col: number) => {
    setUnits((prev) =>
      prev.map((u) => {
        if (u.row === row && u.col === col) {
          const nextStar: 1 | 2 | 3 | 4 =
            u.star_level === 1
              ? 2
              : u.star_level === 2
              ? 3
              : u.star_level === 3
              ? 4
              : 1;
          return { ...u, star_level: nextStar };
        }
        return u;
      })
    );
  }, []);

  const handleRemoveUnit = useCallback(
    (row: number, col: number) => {
      setUnits((prev) => prev.filter((u) => !(u.row === row && u.col === col)));
      if (selectedHex?.row === row && selectedHex?.col === col) {
        setSelectedHex(null);
      }
    },
    [selectedHex]
  );

  const handleRemoveItem = useCallback(
    (row: number, col: number, itemIndex: number) => {
      setUnits((prev) =>
        prev.map((u) => {
          if (u.row === row && u.col === col) {
            const updatedItems = [...(u.items || [])];
            updatedItems.splice(itemIndex, 1);
            return { ...u, items: updatedItems };
          }
          return u;
        })
      );
    },
    []
  );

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

        const movedFrom: ExtendedBuilderUnit = {
          ...fromUnit,
          row: toRow,
          col: toCol,
        };

        if (toUnit) {
          const swappedTo: ExtendedBuilderUnit = {
            ...toUnit,
            row: fromRow,
            col: fromCol,
          };
          return [...rest, movedFrom, swappedTo];
        }

        return [...rest, movedFrom];
      });

      setSelectedHex({ row: toRow, col: toCol });
    },
    []
  );

  const handleDropChampion = useCallback(
    (row: number, col: number, championId: string) => {
      const champ =
        champMap.get(championId) ?? champMap.get(championId.toLowerCase());
      if (!champ) return;

      const flags = extractChampionMetaFlags(champ);

      setUnits((prev) => {
        const filtered = prev.filter((u) => !(u.row === row && u.col === col));
        const newUnit: ExtendedBuilderUnit = {
          champion_id: champ.id,
          name: champ.name,
          row,
          col,
          cost: champ.cost,
          star_level: 2,
          items: [],
          icon_url: champ.icon_url,
          traits: champ.traits || [],
          slotsRequired: flags.slotsRequired,
          isLocked: flags.isLocked,
        };
        return [...filtered, newUnit];
      });

      setSelectedHex({ row, col });
    },
    [champMap]
  );

  const handleDropItem = useCallback((row: number, col: number, itemId: string) => {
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
  }, []);

  // ── Top Bar Actions ─────────────────────────────────────────────────────────

  const handleImportPlannerCode = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const raw = importCodeInput.trim();
    if (!raw) {
      showToast({
        type: 'error',
        message: 'Vui lòng dán mã Team Planner (ví dụ: 02...TFTSet19).',
      });
      return;
    }

    const decoded = decodeTeamPlannerCode(raw);
    if (!decoded.version || decoded.champions.length === 0) {
      showToast({
        type: 'error',
        message:
          'Mã Team Planner không hợp lệ hoặc không nhận diện được tướng nào (hỗ trợ 02...TFTSet19 / TFTSet18).',
      });
      return;
    }

    const placedUnits = autoPlaceDecodedChampions(decoded.champions, allChampions);
    if (placedUnits.length === 0) {
      showToast({
        type: 'error',
        message: 'Không thể ghép tướng từ mã vào danh sách tướng hiện tại.',
      });
      return;
    }

    setUnits(placedUnits);
    setSelectedHex(null);
    setShowImportPanel(false);
    setImportCodeInput('');
    if (title === 'Đội Hình Mới') {
      setTitle(`Đội Hình Nhập (${decoded.setId || activeSetId})`);
    }
    showToast({
      type: 'success',
      message: `Đã nhập ${placedUnits.length} tướng từ mã ${decoded.setId || 'Team Planner'} và tự động xếp vị trí tiền/hậu phương!`,
    });
  };

  const handleExportPlannerCode = () => {
    if (typeof window === 'undefined' || units.length === 0) return;
    const plannerCode = encodeTeamPlannerCode(units, activeSetId);

    navigator.clipboard.writeText(plannerCode).then(() => {
      setCopiedExportFlag(true);
      setTimeout(() => setCopiedExportFlag(false), 2500);
      showToast({
        type: 'success',
        message: `Đã xuất & sao chép mã In-Game: ${plannerCode} — Dán trực tiếp vào Team Planner trong client TFT.`,
      });
    });
  };

  const handleCopyBase64Link = () => {
    if (typeof window === 'undefined') return;
    const encoded = encodeSet19BoardState(title, units);
    const fullUrl = encoded
      ? `${window.location.origin}/builder?board=${encoded}`
      : `${window.location.origin}/builder`;

    navigator.clipboard.writeText(fullUrl).then(() => {
      setCopiedLinkFlag(true);
      setTimeout(() => setCopiedLinkFlag(false), 2500);
      showToast({
        type: 'success',
        message: 'Đã sao chép link bàn cờ (/builder?board=...) vào clipboard!',
      });
    });
  };

  const handleClearBoard = () => {
    if (units.length === 0) return;
    undoSnapshotRef.current = { title, units };
    setUnits([]);
    setSelectedHex(null);
    showToast(
      {
        type: 'undo',
        message: `Đã xóa ${units.length} tướng khỏi bàn cờ.`,
      },
      5000
    );
  };

  const handleUndoClear = () => {
    const snap = undoSnapshotRef.current;
    if (!snap) return;
    setTitle(snap.title);
    setUnits(snap.units);
    undoSnapshotRef.current = null;
    setToast(null);
  };

  return (
    <div className="w-full space-y-4">
      {/* Top Action Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-3 sm:p-4 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg shadow-sm">
        {/* Editable Title */}
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              language === 'vi'
                ? 'Đặt tên đội hình...'
                : 'Name your team comp...'
            }
            className="w-full px-3 py-1.5 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded text-sm font-bold text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {/* Nhập Mã In-Game (Import) */}
          <button
            type="button"
            onClick={() => setShowImportPanel((prev) => !prev)}
            aria-expanded={showImportPanel}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-bold transition-colors ${
              showImportPanel
                ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/45'
                : 'bg-[var(--bg-slot)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
            }`}
            title="Nhập mã Team Planner từ trong game (02...TFTSet19 / TFTSet18)"
          >
            <Download className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>Nhập Mã In-Game</span>
          </button>

          {/* Xuất Mã In-Game (Export) */}
          <button
            type="button"
            onClick={handleExportPlannerCode}
            disabled={units.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--tier-b-bg)] hover:opacity-90 border border-[var(--border-strong)] text-xs font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ color: 'var(--tier-b)' }}
            title="Xuất và sao chép mã Team Planner để dán vào client TFT"
          >
            {copiedExportFlag ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Đã Xuất Mã!</span>
              </>
            ) : (
              <>
                <Upload className="w-3.5 h-3.5" />
                <span>Xuất Mã In-Game</span>
              </>
            )}
          </button>

          {/* Sao Chép Link Base64 */}
          <button
            type="button"
            onClick={handleCopyBase64Link}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--accent-primary)] hover:opacity-90 text-[var(--bg-page)] text-xs font-bold transition-all shadow-sm"
            title="Sao chép đường dẫn /builder?board=... chia sẻ toàn bộ bàn cờ"
          >
            {copiedLinkFlag ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Đã Chép Link!</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                <span>Sao Chép Link Base64</span>
              </>
            )}
          </button>

          {/* Xóa Bàn Cờ */}
          <button
            type="button"
            onClick={handleClearBoard}
            disabled={units.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--bg-slot)] hover:bg-[var(--tier-s-bg)] border border-[var(--border-subtle)] hover:border-[var(--tier-s)]/40 text-[var(--text-secondary)] hover:text-[var(--tier-s)] text-xs font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            title="Xóa toàn bộ tướng khỏi bàn cờ"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Xóa Bàn Cờ</span>
          </button>
        </div>
      </div>

      {/* Toggleable Import Team Planner Code Panel */}
      {showImportPanel && (
        <form
          onSubmit={handleImportPlannerCode}
          className="p-3 bg-[var(--bg-surface)] border border-[var(--accent-primary)]/40 rounded-lg flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shadow-sm"
        >
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary)] shrink-0">
            <Copy className="w-3.5 h-3.5" />
            <span>Dán Mã Team Planner:</span>
          </div>
          <input
            type="text"
            value={importCodeInput}
            onChange={(e) => setImportCodeInput(e.target.value)}
            placeholder="024b14b2...TFTSet19 hoặc 023ff403...TFTSet18"
            className="flex-1 h-8 px-3 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded font-mono text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
            autoFocus
          />
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="submit"
              className="h-8 px-3.5 rounded bg-[var(--accent-primary)] text-[var(--bg-page)] text-xs font-bold hover:opacity-90 transition-opacity"
            >
              Nhập Đội Hình
            </button>
            <button
              type="button"
              onClick={() => setShowImportPanel(false)}
              className="h-8 w-8 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center justify-center"
              aria-label="Đóng khung nhập mã"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      )}

      {/* Status Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 px-3.5 py-2 rounded-md border text-xs shadow-sm ${
            toast.type === 'error'
              ? 'bg-[var(--tier-s-bg)] border-[var(--tier-s)]/40 text-[var(--tier-s)]'
              : 'bg-[var(--accent-subtle)] border-[var(--accent-primary)]/40 text-[var(--text-primary)]'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {toast.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <Check className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
            )}
            <span className="truncate font-medium">{toast.message}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {toast.type === 'undo' && (
              <button
                type="button"
                onClick={handleUndoClear}
                className="flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[11px] font-bold text-[var(--accent-primary)] hover:opacity-90"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Hoàn tác</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              aria-label="Đóng thông báo"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Workspace Grid (Hex Board + Trait Sidebar) */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Center / Left: Interactive 28-Hex Board */}
        <div className="lg:col-span-3 space-y-4">
          <InteractiveHexBoard
            units={units}
            selectedHex={selectedHex}
            allItems={allItems}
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
                <span>Kho Trang Bị &amp; Ấn</span>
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
                allItems={allItems}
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
                Toàn bộ bàn cờ, vị trí ô, cấp sao (1★–4★) và trang bị được mã hóa trực tiếp vào URL{' '}
                <code className="font-mono text-[10px] text-[var(--accent-primary)]">
                  ?board=...
                </code>
                . Bạn cũng có thể nhập hoặc xuất trực tiếp mã Team Planner trong game!
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
