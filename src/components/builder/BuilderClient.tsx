'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { BoardObjectType, BuilderSpecialState, MetaComp, StaticEntity } from '@/types/tft';
import { InteractiveHexBoard } from './InteractiveHexBoard';
import { RosterPicker } from './RosterPicker';
import { ItemPicker } from './ItemPicker';
import { TraitSidebar } from './TraitSidebar';
import { SpecialBoardToolbar } from './SpecialBoardToolbar';
import { TraitSelectorPanel } from './TraitSelectorPanel';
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
import { useOptionalEntityTooltip } from '@/contexts/EntityTooltipContext';
import { isProducerUnit } from '@/lib/adapters/set-mechanic';
import { canEquipBoardItem, countsTowardTeamSlots, findFreeBoardHex, keepOneGuFengScroll, reconcileBoardObjects, requiredBoardObjects } from '@/lib/builder/board-objects';
import {
  isWithinByteLimit,
  MAX_BUILDER_PAYLOAD_BYTES,
} from '@/lib/security/validators';
import {
  encodeTeamPlannerCode,
  decodeTeamPlannerCode,
  isOfficialSetTeamPlannerSupported,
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

function createBoardUnit(champ: StaticEntity, row: number, col: number): ExtendedBuilderUnit {
  const flags = extractChampionMetaFlags(champ);
  return {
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
}

function hydrateUnitsFromUrlToken(
  token: string,
  allChampions: StaticEntity[],
  champMap: Map<string, StaticEntity>
): { title?: string; units: ExtendedBuilderUnit[]; extras?: BuilderSpecialState } | null {
  const clean = token.trim();
  if (!clean || !isWithinByteLimit(clean, MAX_BUILDER_PAYLOAD_BYTES)) return null;

  // Bounded linear check for Team Planner codes (`02...TFTSet19` / `TFTSet18`) before Base64 decode
  if (clean.length <= 64 && /^0[12][0-9a-fA-F]{20,30}TFTSet\d{1,3}$/i.test(clean)) {
    const decodedPlanner = decodeTeamPlannerCode(clean);
    if (decodedPlanner.champions.length > 0) {
      return {
        units: autoPlaceDecodedChampions(decodedPlanner.champions, allChampions),
      };
    }
  }

  const decoded = decodeSet19BoardState(clean);
  if (!decoded) return null;

  const hydrateUnit = (u: typeof decoded.rawUnits[number]): ExtendedBuilderUnit => {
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
      items: keepOneGuFengScroll(u.items),
      icon_url: entity?.icon_url || '',
      traits: entity?.traits || [],
      slotsRequired: flags.slotsRequired,
      isLocked: flags.isLocked,
    };
  };

  const hydratedUnits = decoded.rawUnits.map(hydrateUnit);
  if (decoded.hereIAmUnit) {
    const legacy = hydrateUnit(decoded.hereIAmUnit);
    const occupied = new Set(hydratedUnits.map((unit) => `${unit.row}-${unit.col}`));
    const target = [{ row: 3, col: 6 }, ...Array.from({ length: 28 }, (_, index) => ({ row: Math.floor(index / 7), col: index % 7 }))]
      .find((hex) => !occupied.has(`${hex.row}-${hex.col}`));
    if (target) hydratedUnits.push({ ...legacy, ...target });
  }
  return {
    title: decoded.title,
    units: hydratedUnits,
    extras: {
      boardObjects: decoded.boardObjects,
      spotlightHex: decoded.spotlightHex,
      hereIAmEnabled: decoded.hereIAmEnabled,
      traitConfig: decoded.traitConfig,
    },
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
  const { language, t } = usePreferences();
  const isEn = language === 'en';
  const tooltipCtx = useOptionalEntityTooltip();

  useEffect(() => {
    if (!tooltipCtx?.syncStaticData) return;
    tooltipCtx.syncStaticData([...allChampions, ...allTraits, ...allItems], undefined, metaComps);
  }, [tooltipCtx, allChampions, allTraits, allItems, metaComps]);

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
    extras: BuilderSpecialState;
  } => {
    const defaultCompTitle = isEn ? 'New Team Comp' : 'Đội Hình Mới';
    if (urlBoardOrCode) {
      const hydrated = hydrateUnitsFromUrlToken(
        urlBoardOrCode,
        allChampions,
        champMap
      );
      if (hydrated) {
        return {
          title: hydrated.title || defaultCompTitle,
          units: hydrated.units,
          extras: hydrated.extras || {},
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
          title:
            (isEn ? matchedComp.guide_notes?.custom_name_en : matchedComp.custom_name) ||
            matchedComp.custom_name ||
            (isEn ? 'Meta Comp' : 'Đội Hình Meta'),
          units: buildUnitsFromMetaComp(matchedComp, allChampions),
          extras: {},
        };
      }
    }

    return { title: defaultCompTitle, units: [], extras: {} };
  }, [urlBoardOrCode, urlCompSignature, allChampions, champMap, metaComps, isEn]);

  const initialState = useMemo(() => resolveInitialState(), [resolveInitialState]);

  const [title, setTitle] = useState<string>(() => initialState.title);
  const [units, setUnits] = useState<ExtendedBuilderUnit[]>(() => initialState.units);
  const [boardObjects, setBoardObjects] = useState<NonNullable<BuilderSpecialState['boardObjects']>>(() => initialState.extras.boardObjects || []);
  const [spotlightHex, setSpotlightHex] = useState<BuilderSpecialState['spotlightHex']>(() => initialState.extras.spotlightHex ?? null);
  const [hereIAmEnabled, setHereIAmEnabled] = useState(() => initialState.extras.hereIAmEnabled || false);
  const [traitConfig, setTraitConfig] = useState<NonNullable<BuilderSpecialState['traitConfig']>>(() => initialState.extras.traitConfig || {});
  const [placementTool, setPlacementTool] = useState<'spotlight' | BoardObjectType | null>(null);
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
  const boardUnits = units;
  const extras = useMemo<BuilderSpecialState>(() => ({
    ...(boardObjects.length ? { boardObjects } : {}),
    ...(spotlightHex ? { spotlightHex } : {}),
    ...(hereIAmEnabled ? { hereIAmEnabled } : {}),
    ...(Object.keys(traitConfig).length ? { traitConfig } : {}),
  }), [boardObjects, spotlightHex, hereIAmEnabled, traitConfig]);
  const undoSnapshotRef = useRef<{
    title: string;
    units: ExtendedBuilderUnit[];
    extras: BuilderSpecialState;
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
    setBoardObjects(next.extras.boardObjects || []);
    setSpotlightHex(next.extras.spotlightHex ?? null);
    setHereIAmEnabled(next.extras.hereIAmEnabled || false);
    setTraitConfig(next.extras.traitConfig || {});
    setSelectedHex(null);
  }, [urlBoardOrCode, urlCompSignature, resolveInitialState]);

  // Auto-sync URL parameter `?board=...` without page reloads
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (units.length === 0 && boardObjects.length === 0 && !spotlightHex && !hereIAmEnabled && Object.keys(traitConfig).length === 0) {
      selfSyncedBoardRef.current = '';
      if (!urlCompSignature) {
        window.history.replaceState(null, '', '/builder');
      }
      return;
    }
    const encoded = encodeSet19BoardState(title, units, extras);
    if (encoded) {
      selfSyncedBoardRef.current = encoded;
      window.history.replaceState(null, '', `/builder?board=${encoded}`);
    }
  }, [title, units, extras, boardObjects, spotlightHex, hereIAmEnabled, traitConfig, urlCompSignature]);

  // Currently selected unit for item equipping
  const selectedUnit = useMemo(() => {
    if (!selectedHex) return null;
    return (
      boardUnits.find((u) => u.row === selectedHex.row && u.col === selectedHex.col) ??
      null
    );
  }, [selectedHex, boardUnits]);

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
    const countedUnits = traitConfig.sonaBand
      ? boardUnits.map((unit) => isProducerUnit(unit.champion_id, activeSetId)
          ? { ...unit, traits: [...(unit.traits || []), traitConfig.sonaBand!] }
          : unit)
      : boardUnits;
    return calculateSet19BoardTraits(countedUnits, traitIconMap, allItems, activeSetId);
  }, [boardUnits, traitConfig.sonaBand, traitIconMap, allItems, activeSetId]);
  const sidebarTraits = useMemo(() => {
    if (language === 'vi') return { activeTraits, inactiveTraits };
    const names = new Map(allTraits.map((trait) => [trait.id.toLowerCase(), trait.name_en || trait.name]));
    const translate = (trait: typeof activeTraits[number]) => ({
      ...trait,
      traitName: names.get(trait.traitId?.toLowerCase() || '') || trait.traitName,
    });
    return { activeTraits: activeTraits.map(translate), inactiveTraits: inactiveTraits.map(translate) };
  }, [activeTraits, inactiveTraits, allTraits, language]);

  const requiredObjects = useMemo(() => requiredBoardObjects(units, activeTraits, allItems), [units, activeTraits, allItems]);
  const missingObjects = Math.max(0, requiredObjects.length - boardObjects.filter((object) => !object.type.startsWith('dummy_')).length);
  useEffect(() => {
    setBoardObjects((current) => {
      const next = reconcileBoardObjects(current, units, requiredObjects);
      return next.length === current.length && next.every((object, index) => object.type === current[index].type && object.row === current[index].row && object.col === current[index].col) ? current : next;
    });
  }, [units, requiredObjects]);

  // ── Board Handlers ──────────────────────────────────────────────────────────

  const handleSelectHex = useCallback(
    (row: number, col: number) => {
      setSelectedHex({ row, col });
      const unitOnHex = boardUnits.find((u) => u.row === row && u.col === col);
      if (unitOnHex) {
        setActiveTab('items');
      }
    },
    [boardUnits]
  );

  const handleSelectChampion = useCallback(
    (champ: StaticEntity) => {
      const target = findFreeBoardHex(units, boardObjects, selectedHex);
      if (!target) return;
      setSelectedHex(target);
      setUnits((prev) => {
        const nextTarget = findFreeBoardHex(prev, boardObjects, target);
        if (!nextTarget) return prev;
        return [...prev, createBoardUnit(champ, nextTarget.row, nextTarget.col)];
      });
    },
    [units, selectedHex, boardObjects]
  );

  const handleEquipItem = useCallback(
    (itemId: string) => {
      if (!selectedHex) return;
      setUnits((prev) =>
        prev.map((u) => {
          if (u.row === selectedHex.row && u.col === selectedHex.col) {
            const currentItems = u.items || [];
            if (currentItems.length >= 3 || !canEquipBoardItem(itemId, u)) return u;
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
      if (boardObjects.some((object) => object.row === toRow && object.col === toCol)) return;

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
    [boardObjects]
  );

  const handleDropChampion = useCallback(
    (row: number, col: number, championId: string) => {
      const champ =
        champMap.get(championId) ?? champMap.get(championId.toLowerCase());
      if (!champ) return;

      const target = findFreeBoardHex(units, boardObjects, { row, col });
      if (!target) return;
      setSelectedHex(target);
      setUnits((prev) => {
        const nextTarget = findFreeBoardHex(prev, boardObjects, target);
        if (!nextTarget) return prev;
        return [...prev, createBoardUnit(champ, nextTarget.row, nextTarget.col)];
      });
    },
    [units, champMap, boardObjects]
  );

  const handleDropItem = useCallback((row: number, col: number, itemId: string) => {
    setUnits((prev) =>
      prev.map((u) => {
        if (u.row === row && u.col === col) {
          const currentItems = u.items || [];
          if (currentItems.length >= 3 || !canEquipBoardItem(itemId, u)) return u;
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

  const handlePlaceSpecial = useCallback((row: number, col: number) => {
    if (!placementTool || row < 0 || row > 3 || col < 0 || col > 6) return;
    if (placementTool === 'spotlight') {
      setSpotlightHex((prev) => prev?.row === row && prev?.col === col ? null : { row, col });
    } else {
      const type = placementTool;
      if (units.some((unit) => unit.row === row && unit.col === col) || boardObjects.some((object) => object.row === row && object.col === col)) return;
      setBoardObjects((prev) => type === 'beach_instrument'
        ? prev.map((object, index) => index === prev.findIndex((candidate) => candidate.type === type) ? { ...object, row, col } : object)
        : prev.length >= 28 ? prev : [...prev, { type, row, col }]);
    }
    setPlacementTool(null);
  }, [placementTool, units, boardObjects]);

  const handleDropObject = useCallback((row: number, col: number, type: BoardObjectType, from?: { row: number; col: number }) => {
    if (units.some((unit) => unit.row === row && unit.col === col) || boardObjects.some((object) => object.row === row && object.col === col)) return;
    setBoardObjects((current) => {
      if (from) return current.map((object) => object.row === from.row && object.col === from.col && object.type === type ? { ...object, row, col } : object);
      if (type === 'beach_instrument') return current.map((object, index) => index === current.findIndex((candidate) => candidate.type === type) ? { ...object, row, col } : object);
      if (!['dummy_standard', 'dummy_tower', 'dummy_sacrificial'].includes(type) || current.length >= 28) return current;
      return [...current, { type, row, col }];
    });
  }, [units, boardObjects]);

  // ── Top Bar Actions ─────────────────────────────────────────────────────────

  const handleImportPlannerCode = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const raw = importCodeInput.trim();
    if (!raw) {
      showToast({
        type: 'error',
        message: language === 'vi' ? 'Vui lòng dán mã Team Planner (ví dụ: 02...TFTSet19).' : 'Paste a Team Planner code (for example, 02...TFTSet19).',
      });
      return;
    }

    const decoded = decodeTeamPlannerCode(raw);
    if (!decoded.version || decoded.champions.length === 0) {
      showToast({
        type: 'error',
        message: language === 'vi'
          ? 'Mã Team Planner không hợp lệ hoặc không nhận diện được tướng nào (hỗ trợ 02...TFTSet19 / TFTSet18).'
          : 'Invalid Team Planner code or no recognized champions (supports 02...TFTSet19 / TFTSet18).',
      });
      return;
    }

    const placedUnits = autoPlaceDecodedChampions(decoded.champions, allChampions);
    if (placedUnits.length === 0) {
      showToast({
        type: 'error',
        message: language === 'vi' ? 'Không thể ghép tướng từ mã vào danh sách tướng hiện tại.' : 'No champions from this code match the current roster.',
      });
      return;
    }

    setUnits(placedUnits);
    setBoardObjects([]);
    setSpotlightHex(null);
    setHereIAmEnabled(false);
    setTraitConfig({});
    setSelectedHex(null);
    setShowImportPanel(false);
    setImportCodeInput('');
    if (title === 'Đội Hình Mới' || title === 'New Team Comp') {
      setTitle(
        isEn
          ? `Imported Comp (${decoded.setId || activeSetId})`
          : `Đội Hình Nhập (${decoded.setId || activeSetId})`
      );
    }
    showToast({
      type: 'success',
      message: language === 'vi'
        ? `Đã nhập ${placedUnits.length} tướng từ mã ${decoded.setId || 'Team Planner'} và tự động xếp vị trí tiền/hậu phương!`
        : `Imported ${placedUnits.length} champions from ${decoded.setId || 'Team Planner'} and placed them on the board.`,
    });
  };

  const writeClipboardWithFallback = async (text: string): Promise<boolean> => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fallback below
      }
    }
    if (typeof document !== 'undefined') {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
      } catch {
        return false;
      }
    }
    return false;
  };

  const handleExportPlannerCode = async () => {
    if (typeof window === 'undefined' || units.length === 0) return;
    const plannerCode = encodeTeamPlannerCode(units, activeSetId);
    const copied = await writeClipboardWithFallback(plannerCode);
    if (!copied) {
      showToast({
        type: 'error',
        message: isEn ? 'Clipboard permission denied. Copy manually from URL.' : 'Trình duyệt chặn quyền sao chép tự động.',
      });
      return;
    }

    setCopiedExportFlag(true);
    setTimeout(() => setCopiedExportFlag(false), 2500);
    const officialSupported = isOfficialSetTeamPlannerSupported(activeSetId);
    showToast({
      type: 'success',
      message: officialSupported
        ? isEn
          ? `Copied in-game code: ${plannerCode} — Paste it into TFT Team Planner.`
          : `Đã xuất & sao chép mã In-Game: ${plannerCode} — Dán trực tiếp vào Team Planner trong client TFT.`
        : isEn
        ? `Copied PBE internal code: ${plannerCode} (Set 19 PBE round-trip; live game client IDs pending Riot release).`
        : `Đã chép mã PBE nội bộ: ${plannerCode} (dùng chia sẻ/nhập lại trên web; mã dán trực tiếp vào game chờ Riot mở Live).`,
    });
  };

  const handleCopyBase64Link = async () => {
    if (typeof window === 'undefined') return;
    const encoded = encodeSet19BoardState(title, units, extras);
    if (!encoded) {
      showToast({ type: 'error', message: language === 'vi' ? 'Bàn cờ vượt giới hạn chia sẻ 16 KB.' : 'Board exceeds the 16 KB sharing limit.' });
      return;
    }
    const fullUrl = `${window.location.origin}/builder?board=${encoded}`;
    const copied = await writeClipboardWithFallback(fullUrl);
    if (!copied) {
      showToast({
        type: 'error',
        message: isEn ? 'Clipboard permission denied.' : 'Không thể sao chép vào clipboard.',
      });
      return;
    }

    setCopiedLinkFlag(true);
    setTimeout(() => setCopiedLinkFlag(false), 2500);
    showToast({
      type: 'success',
      message: language === 'vi' ? 'Đã sao chép link bàn cờ vào clipboard!' : 'Board link copied to clipboard!',
    });
  };

  const handleClearBoard = () => {
    if (boardUnits.length === 0 && boardObjects.length === 0 && !spotlightHex && !hereIAmEnabled && Object.keys(traitConfig).length === 0) return;
    undoSnapshotRef.current = { title, units, extras };
    setUnits([]);
    setBoardObjects([]);
    setSpotlightHex(null);
    setHereIAmEnabled(false);
    setTraitConfig({});
    setSelectedHex(null);
    showToast(
      {
        type: 'undo',
        message: language === 'vi' ? `Đã xóa ${boardUnits.length} tướng khỏi bàn cờ.` : `Cleared ${boardUnits.length} units from the board.`,
      },
      5000
    );
  };

  const handleUndoClear = () => {
    const snap = undoSnapshotRef.current;
    if (!snap) return;
    setTitle(snap.title);
    setUnits(snap.units);
    setBoardObjects(snap.extras.boardObjects || []);
    setSpotlightHex(snap.extras.spotlightHex ?? null);
    setHereIAmEnabled(snap.extras.hereIAmEnabled || false);
    setTraitConfig(snap.extras.traitConfig || {});
    undoSnapshotRef.current = null;
    setToast(null);
  };

  return (
    <div className="w-full space-y-4">
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight truncate">{t('builder_heading')}</h1>
          <p className="text-xs text-[var(--text-secondary)] truncate">{t('builder_subtitle')}</p>
        </div>
        <span className="px-2.5 py-1 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums shrink-0">{t('builder_set_summary', { set: activeSetId.replace(/\D/g, '') || '19', champions: allChampions.length, traits: allTraits.length })}</span>
      </div>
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
            title={t('builder_import')}
          >
            <Download className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>{t('builder_import')}</span>
          </button>

          {/* Xuất Mã In-Game (Export) */}
          <button
            type="button"
            onClick={handleExportPlannerCode}
            disabled={units.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--tier-b-bg)] hover:opacity-90 border border-[var(--border-strong)] text-xs font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ color: 'var(--tier-b)' }}
            title={t('builder_export')}
          >
            {copiedExportFlag ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>{t('builder_exported')}</span>
              </>
            ) : (
              <>
                <Upload className="w-3.5 h-3.5" />
                <span>{t('builder_export')}</span>
              </>
            )}
          </button>

          {/* Sao Chép Link Base64 */}
          <button
            type="button"
            onClick={handleCopyBase64Link}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--accent-primary)] hover:opacity-90 text-[var(--bg-page)] text-xs font-bold transition-all shadow-sm"
            title={t('builder_copy_link')}
          >
            {copiedLinkFlag ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>{t('builder_copied_link')}</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                <span>{t('builder_copy_link')}</span>
              </>
            )}
          </button>

          {/* Xóa Bàn Cờ */}
          <button
            type="button"
            onClick={handleClearBoard}
            disabled={boardUnits.length === 0 && boardObjects.length === 0 && !spotlightHex && !hereIAmEnabled && Object.keys(traitConfig).length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--bg-slot)] hover:bg-[var(--tier-s-bg)] border border-[var(--border-subtle)] hover:border-[var(--tier-s)]/40 text-[var(--text-secondary)] hover:text-[var(--tier-s)] text-xs font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            title={t('builder_clear')}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t('builder_clear')}</span>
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
            <span>{t('builder_paste_code')}</span>
          </div>
          <input
            type="text"
            value={importCodeInput}
            onChange={(e) => setImportCodeInput(e.target.value)}
            placeholder="024b14b2...TFTSet19 / 023ff403...TFTSet18"
            className="flex-1 h-8 px-3 bg-[var(--bg-slot)] border border-[var(--border-subtle)] rounded font-mono text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
            autoFocus
          />
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="submit"
              className="h-8 px-3.5 rounded bg-[var(--accent-primary)] text-[var(--bg-page)] text-xs font-bold hover:opacity-90 transition-opacity"
            >
              {t('builder_import_team')}
            </button>
            <button
              type="button"
              onClick={() => setShowImportPanel(false)}
              className="h-8 w-8 rounded bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center justify-center"
              aria-label={t('builder_close_import')}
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
                <span>{t('builder_undo')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              aria-label={t('builder_close_notice')}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Board and pickers share the primary workspace. */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        <div className="min-w-0 space-y-4">
          <SpecialBoardToolbar
            activeTool={placementTool}
            onSelectTool={(tool) => setPlacementTool((current) => current === tool ? null : tool)}
            hereIAmEnabled={hereIAmEnabled}
            onToggleHereIAm={() => {
              setHereIAmEnabled((current) => !current);
            }}
            boardObjects={boardObjects}
            spotlightHex={spotlightHex}
            onClearSpotlight={() => setSpotlightHex(null)}
          />
          {missingObjects > 0 && <p role="status" className="text-[11px] text-[var(--accent-primary)]">{language === 'vi' ? `Cần thêm ${missingObjects} ô trống để hiện đủ đơn vị triệu hồi.` : `Free ${missingObjects} hexes to show all summons.`}</p>}
          <InteractiveHexBoard
            units={units}
            boardObjects={boardObjects}
            spotlightHex={spotlightHex}
            hereIAmEnabled={hereIAmEnabled}
            placementTool={placementTool}
            onPlaceSpecial={handlePlaceSpecial}
            onDropObject={handleDropObject}
            onRemoveObject={(row, col) => setBoardObjects((current) => current.filter((object) => object.row !== row || object.col !== col || !object.type.startsWith('dummy_')))}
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

        </div>

        <div className="min-w-0 space-y-2">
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
                <span>{t('builder_roster', { count: allChampions.length })}</span>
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
                <span>{t('builder_armory')}</span>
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

        <div className="xl:col-span-2 grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
            <TraitSidebar
              activeTraits={sidebarTraits.activeTraits}
              inactiveTraits={sidebarTraits.inactiveTraits}
              units={boardUnits}
              objectSlots={boardObjects.filter((object) => countsTowardTeamSlots(object.type)).length}
            />
          <div className="space-y-4">
            <TraitSelectorPanel
              units={boardUnits}
              activeTraits={activeTraits}
              traitConfig={traitConfig}
              onChange={setTraitConfig}
            />

            {/* Zero-DB Sharing Guidance Note */}
            <div className="p-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg text-[11px] text-[var(--text-secondary)] space-y-1">
              <div className="font-bold text-[var(--text-primary)] flex items-center gap-1">
                <Share2 className="w-3 h-3 text-[var(--accent-primary)]" />
                <span>{t('builder_share_title')}</span>
              </div>
              <p className="leading-relaxed">
                {t('builder_share_desc')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
