'use client';

import { Set19ItemPicker } from './Set19ItemPicker';
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  BoardObjectType,
  BuilderSpecialState,
  MetaComp,
  StaticEntity,
} from '@/types/tft';
import { InteractiveHexBoard } from './InteractiveHexBoard';
import { RosterPicker } from './RosterPicker';
import { ItemPicker } from './ItemPicker';
import { TraitSidebar } from './TraitSidebar';
import { SpecialBoardToolbar } from './SpecialBoardToolbar';
import { TraitSelectorPanel } from './TraitSelectorPanel';
import { ItemIcon } from '@/components/ui/ItemIcon';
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
import { isProducerUnit, isTwoSlotUnit } from '@/lib/adapters/set-mechanic';
import {
  equipBoardItem,
  countsTowardTeamSlots,
  findFreeBoardHex,
  normalizeBoardEquipment,
  reconcileBoardObjects,
  requiredBoardObjects,
} from '@/lib/builder/board-objects';
import { SET19_SPECIALS } from '@/lib/data/set19-specials';
import { resolveItem } from '@/lib/items';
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
  countBoardSlots,
  getMaxBoardSlots,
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

function createBoardUnit(
  champ: StaticEntity,
  row: number,
  col: number
): ExtendedBuilderUnit {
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
): {
  title?: string;
  units: ExtendedBuilderUnit[];
  extras?: BuilderSpecialState;
} | null {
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

  const hydrateUnit = (
    u: (typeof decoded.rawUnits)[number]
  ): ExtendedBuilderUnit => {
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
      bias: u.bias,
      icon_url: entity?.icon_url || '',
      traits: entity?.traits || [],
      slotsRequired: flags.slotsRequired,
      isLocked: flags.isLocked,
    };
  };

  const hydratedUnits = decoded.rawUnits.map(hydrateUnit);
  if (decoded.hereIAmUnit) {
    const legacy = hydrateUnit(decoded.hereIAmUnit);
    const occupied = new Set(
      hydratedUnits.map((unit) => `${unit.row}-${unit.col}`)
    );
    const target = [
      { row: 3, col: 6 },
      ...Array.from({ length: 28 }, (_, index) => ({
        row: Math.floor(index / 7),
        col: index % 7,
      })),
    ].find((hex) => !occupied.has(`${hex.row}-${hex.col}`));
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
    tooltipCtx.syncStaticData(
      [...allChampions, ...allTraits, ...allItems],
      undefined,
      metaComps
    );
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
          units: normalizeBoardEquipment(hydrated.units, activeSetId, hydrated.extras?.traitConfig),
          extras: {
            ...hydrated.extras,
            traitConfig: hydrated.extras?.traitConfig && {
              ...hydrated.extras?.traitConfig,
              heartsteelBias: undefined,
            },
          },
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
            (isEn
              ? matchedComp.guide_notes?.custom_name_en
              : matchedComp.custom_name) ||
            matchedComp.custom_name ||
            (isEn ? 'Meta Comp' : 'Đội Hình Meta'),
          units: buildUnitsFromMetaComp(matchedComp, allChampions),
          extras: {},
        };
      }
    }

    return { title: defaultCompTitle, units: [], extras: {} };
  }, [
    urlBoardOrCode,
    urlCompSignature,
    allChampions,
    champMap,
    metaComps,
    isEn,
    activeSetId,
  ]);

  const initialState = useMemo(
    () => resolveInitialState(),
    [resolveInitialState]
  );

  const [title, setTitle] = useState<string>(() => initialState.title);
  const [storedUnits, setUnits] = useState<ExtendedBuilderUnit[]>(
    () => initialState.units
  );
  const [boardObjects, setBoardObjects] = useState<
    NonNullable<BuilderSpecialState['boardObjects']>
  >(() => initialState.extras.boardObjects || []);
  const [spotlightHex, setSpotlightHex] = useState<
    BuilderSpecialState['spotlightHex']
  >(() => initialState.extras.spotlightHex ?? null);
  const [hereIAmEnabled, setHereIAmEnabled] = useState(
    () => initialState.extras.hereIAmEnabled || false
  );
  const [traitConfig, setTraitConfig] = useState<
    NonNullable<BuilderSpecialState['traitConfig']>
  >(() => initialState.extras.traitConfig || {});
  const [placementTool, setPlacementTool] = useState<
    'spotlight' | BoardObjectType | null
  >(null);
  const [selectedHex, setSelectedHex] = useState<{
    row: number;
    col: number;
  } | null>(null);
  const [activeTab, setActiveTab] = useState<'roster' | 'items'>('roster');

  // Import panel & toast states
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [importCodeInput, setImportCodeInput] = useState('');
  const [toast, setToast] = useState<ToastBanner | null>(null);
  const [copiedLinkFlag, setCopiedLinkFlag] = useState(false);
  const [copiedExportFlag, setCopiedExportFlag] = useState(false);

  const units = useMemo(
    () => normalizeBoardEquipment(storedUnits, activeSetId, traitConfig),
    [storedUnits, activeSetId, traitConfig]
  );
  useEffect(() => {
    if (storedUnits !== units) {
      setUnits((current) => normalizeBoardEquipment(current, activeSetId, traitConfig));
    }
  }, [storedUnits, units, activeSetId, traitConfig]);

  const boardUnits = units;
  const extras = useMemo<BuilderSpecialState>(
    () => ({
      ...(boardObjects.length ? { boardObjects } : {}),
      ...(spotlightHex ? { spotlightHex } : {}),
      ...(hereIAmEnabled ? { hereIAmEnabled } : {}),
      ...(Object.keys(traitConfig).length ? { traitConfig } : {}),
    }),
    [boardObjects, spotlightHex, hereIAmEnabled, traitConfig]
  );

  const undoSnapshotRef = useRef<{
    title: string;
    units: ExtendedBuilderUnit[];
    extras: BuilderSpecialState;
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((next: ToastBanner, durationMs = 3500) => {
    if (toastTimerRef.current !== null) {
      clearTimeout(toastTimerRef.current);
    }
    setToast(next);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, durationMs);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Re-hydrate only when external navigation params change
  const lastExternalKeyRef = useRef<string>(
    `${urlBoardOrCode}::${urlCompSignature}`
  );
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
    if (
      units.length === 0 &&
      boardObjects.length === 0 &&
      !spotlightHex &&
      !hereIAmEnabled &&
      Object.keys(traitConfig).length === 0
    ) {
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
  }, [
    title,
    units,
    extras,
    boardObjects,
    spotlightHex,
    hereIAmEnabled,
    traitConfig,
    urlCompSignature,
  ]);

  // Currently selected unit for item equipping & inline edit bar
  const selectedUnit = useMemo(() => {
    if (!selectedHex) return null;
    return (
      boardUnits.find(
        (u) => u.row === selectedHex.row && u.col === selectedHex.col
      ) ?? null
    );
  }, [selectedHex, boardUnits]);

  const itemEntityMap = useMemo(() => {
    const map = new Map<string, StaticEntity>();
    for (const it of allItems) {
      if (!it || it.entity_type !== 'item' || !it.id) continue;
      map.set(it.id.toLowerCase(), it);
      if (it.name) map.set(it.name.toLowerCase(), it);
    }
    return map;
  }, [allItems]);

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
      ? boardUnits.map((unit) =>
          isProducerUnit(unit.champion_id, activeSetId)
            ? { ...unit, traits: [...(unit.traits || []), traitConfig.sonaBand!] }
            : unit
        )
      : boardUnits;
    return calculateSet19BoardTraits(
      countedUnits,
      traitIconMap,
      allItems,
      activeSetId
    );
  }, [boardUnits, traitConfig.sonaBand, traitIconMap, allItems, activeSetId]);

  const sidebarTraits = useMemo(() => {
    if (language === 'vi') return { activeTraits, inactiveTraits };
    const names = new Map(
      allTraits.map((trait) => [
        trait.id.toLowerCase(),
        trait.name_en || trait.name,
      ])
    );
    const translate = (trait: (typeof activeTraits)[number]) => ({
      ...trait,
      traitName:
        names.get(trait.traitId?.toLowerCase() || '') || trait.traitName,
    });
    return {
      activeTraits: activeTraits.map(translate),
      inactiveTraits: inactiveTraits.map(translate),
    };
  }, [activeTraits, inactiveTraits, allTraits, language]);

  const requiredObjects = useMemo(
    () => requiredBoardObjects(units, activeTraits, allItems),
    [units, activeTraits, allItems]
  );
  const missingObjects = Math.max(
    0,
    requiredObjects.length -
      boardObjects.filter((object) => !object.type.startsWith('dummy_')).length
  );

  useEffect(() => {
    setBoardObjects((current) => {
      const next = reconcileBoardObjects(current, units, requiredObjects);
      return next.length === current.length &&
        next.every(
          (object, index) =>
            object.type === current[index].type &&
            object.row === current[index].row &&
            object.col === current[index].col
        )
        ? current
        : next;
    });
  }, [units, requiredObjects]);

  // Top Command Bar Slot Telemetry
  const objectSlots = useMemo(
    () => boardObjects.filter((object) => countsTowardTeamSlots(object.type)).length,
    [boardObjects]
  );
  const totalSlotsUsed = useMemo(
    () => countBoardSlots(boardUnits) + objectSlots,
    [boardUnits, objectSlots]
  );
  const maxSlots = useMemo(() => getMaxBoardSlots(boardUnits), [boardUnits]);
  const twoSlotUnitNames = useMemo(
    () =>
      boardUnits
        .filter((u) => isTwoSlotUnit(u))
        .map((u) => u.name),
    [boardUnits]
  );

  // ── Board Handlers ──────────────────────────────────────────────────────────

  const handleSelectHex = useCallback(
    (row: number, col: number) => {
      setSelectedHex({ row, col });
      const unitOnHex = boardUnits.find(
        (u) => u.row === row && u.col === col
      );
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

  const handleEquipItem = useCallback((itemId: string) => {
    if (selectedHex) setUnits((previous) => equipBoardItem(previous, selectedHex, itemId, activeSetId, traitConfig));
  }, [selectedHex, activeSetId, traitConfig]);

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

  const handleSetStarLevel = useCallback(
    (row: number, col: number, starLevel: 1 | 2 | 3 | 4) => {
      setUnits((prev) =>
        prev.map((u) =>
          u.row === row && u.col === col ? { ...u, star_level: starLevel } : u
        )
      );
    },
    []
  );

  const handleRemoveUnit = useCallback(
    (row: number, col: number) => {
      setUnits((prev) =>
        prev.filter((u) => !(u.row === row && u.col === col))
      );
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
      if (
        boardObjects.some(
          (object) => object.row === toRow && object.col === toCol
        )
      )
        return;

      setUnits((prev) => {
        const fromUnit = prev.find(
          (u) => u.row === fromRow && u.col === fromCol
        );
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
    setUnits((previous) => equipBoardItem(previous, { row, col }, itemId, activeSetId, traitConfig));
    setSelectedHex({ row, col });
  }, [activeSetId, traitConfig]);

  const handleRemoveBias = useCallback((row: number, col: number) => {
    setUnits((previous) => previous.map((unit) => unit.row === row && unit.col === col ?
      { ...unit, bias: undefined } : unit));
  }, []);

  const handlePlaceSpecial = useCallback(
    (row: number, col: number) => {
      if (!placementTool || row < 0 || row > 3 || col < 0 || col > 6) return;
      if (placementTool === 'spotlight') {
        setSpotlightHex((prev) =>
          prev?.row === row && prev?.col === col ? null : { row, col }
        );
      } else {
        const type = placementTool;
        if (
          units.some((unit) => unit.row === row && unit.col === col) ||
          boardObjects.some((object) => object.row === row && object.col === col)
        )
          return;
        setBoardObjects((prev) =>
          type === 'beach_instrument'
            ? prev.map((object, index) =>
                index === prev.findIndex((candidate) => candidate.type === type)
                  ? { ...object, row, col }
                  : object
              )
            : prev.length >= 28
              ? prev
              : [...prev, { type, row, col }]
        );
      }
      setPlacementTool(null);
    },
    [placementTool, units, boardObjects]
  );

  const handleDropObject = useCallback(
    (
      row: number,
      col: number,
      type: BoardObjectType,
      from?: { row: number; col: number }
    ) => {
      if (
        units.some((unit) => unit.row === row && unit.col === col) ||
        boardObjects.some((object) => object.row === row && object.col === col)
      )
        return;
      setBoardObjects((current) => {
        if (from)
          return current.map((object) =>
            object.row === from.row &&
            object.col === from.col &&
            object.type === type
              ? { ...object, row, col }
              : object
          );
        if (type === 'beach_instrument')
          return current.map((object, index) =>
            index === current.findIndex((candidate) => candidate.type === type)
              ? { ...object, row, col }
              : object
          );
        if (
          !['dummy_standard', 'dummy_tower', 'dummy_sacrificial'].includes(
            type
          ) ||
          current.length >= 28
        )
          return current;
        return [...current, { type, row, col }];
      });
    },
    [units, boardObjects]
  );

  // ── Top Bar Actions ─────────────────────────────────────────────────────────

  const handleImportPlannerCode = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const raw = importCodeInput.trim();
    if (!raw) {
      showToast({
        type: 'error',
        message:
          language === 'vi'
            ? 'Vui lòng dán mã Team Planner (ví dụ: 02...TFTSet19).'
            : 'Paste a Team Planner code (for example, 02...TFTSet19).',
      });
      return;
    }

    const decoded = decodeTeamPlannerCode(raw);
    if (!decoded.version || decoded.champions.length === 0) {
      showToast({
        type: 'error',
        message:
          language === 'vi'
            ? 'Mã Team Planner không hợp lệ hoặc không nhận diện được tướng nào (hỗ trợ 02...TFTSet19 / TFTSet18).'
            : 'Invalid Team Planner code or no recognized champions (supports 02...TFTSet19 / TFTSet18).',
      });
      return;
    }

    const placedUnits = autoPlaceDecodedChampions(
      decoded.champions,
      allChampions
    );
    if (placedUnits.length === 0) {
      showToast({
        type: 'error',
        message:
          language === 'vi'
            ? 'Không thể ghép tướng từ mã vào danh sách tướng hiện tại.'
            : 'No champions from this code match the current roster.',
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
      message:
        language === 'vi'
          ? `Đã nhập ${placedUnits.length} tướng từ mã ${
              decoded.setId || 'Team Planner'
            } và tự động xếp vị trí tiền/hậu phương!`
          : `Imported ${placedUnits.length} champions from ${
              decoded.setId || 'Team Planner'
            } and placed them on the board.`,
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
        message: isEn
          ? 'Clipboard permission denied. Copy manually from URL.'
          : 'Trình duyệt chặn quyền sao chép tự động.',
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
      showToast({
        type: 'error',
        message:
          language === 'vi'
            ? 'Bàn cờ vượt giới hạn chia sẻ 16 KB.'
            : 'Board exceeds the 16 KB sharing limit.',
      });
      return;
    }
    const fullUrl = `${window.location.origin}/builder?board=${encoded}`;
    const copied = await writeClipboardWithFallback(fullUrl);
    if (!copied) {
      showToast({
        type: 'error',
        message: isEn
          ? 'Clipboard permission denied.'
          : 'Không thể sao chép vào clipboard.',
      });
      return;
    }

    setCopiedLinkFlag(true);
    setTimeout(() => setCopiedLinkFlag(false), 2500);
    showToast({
      type: 'success',
      message:
        language === 'vi'
          ? 'Đã sao chép link bàn cờ vào clipboard!'
          : 'Board link copied to clipboard!',
    });
  };

  const handleClearBoard = () => {
    if (
      boardUnits.length === 0 &&
      boardObjects.length === 0 &&
      !spotlightHex &&
      !hereIAmEnabled &&
      Object.keys(traitConfig).length === 0
    )
      return;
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
        message:
          language === 'vi'
            ? `Đã xóa ${boardUnits.length} tướng khỏi bàn cờ.`
            : `Cleared ${boardUnits.length} units from the board.`,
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

  const isBoardEmpty =
    boardUnits.length === 0 &&
    boardObjects.length === 0 &&
    !spotlightHex &&
    !hereIAmEnabled &&
    Object.keys(traitConfig).length === 0;

  return (
    <div className="w-full flex flex-col gap-4">
      {/* 1. COMPACT TOP TACTICAL COMMAND BAR (NO EYEBROW KICKER ABOVE H1) */}
      <section
        aria-label={isEn ? 'Team builder actions' : 'Thanh tác vụ đội hình'}
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-hairline"
      >
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
          <h1 className="font-headline text-lg sm:text-xl font-bold tracking-tight text-on-surface shrink-0">
            {t('builder_heading')}
          </h1>

          <span
            className="hidden sm:block h-5 w-px bg-hairline shrink-0"
            aria-hidden="true"
          />

          {/* Inline Editable Comp Title */}
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-label={isEn ? 'Team comp title' : 'Tên đội hình'}
            placeholder={
              language === 'vi'
                ? 'Đặt tên đội hình...'
                : 'Name your team comp...'
            }
            className="w-full sm:w-56 md:w-64 h-9 px-3 bg-surface-lowest border border-hairline-strong rounded-sm font-headline text-base font-semibold text-on-surface placeholder:text-on-surface-subtle focus:outline-none focus:border-primary"
          />

          {/* Sharp Team Slot Counter */}
          <div className="h-9 px-3 bg-surface-container border border-hairline-strong rounded-sm inline-flex items-center gap-2 font-mono text-xs tabular-nums shrink-0">
            <span className="text-on-surface-muted uppercase text-[11px]">
              {isEn ? 'SLOTS:' : 'VỊ TRÍ:'}
            </span>
            <span
              className={
                totalSlotsUsed > maxSlots
                  ? 'font-bold text-delta-bad'
                  : 'font-bold text-secondary'
              }
            >
              {String(totalSlotsUsed).padStart(2, '0')} /{' '}
              {String(maxSlots).padStart(2, '0')}
            </span>
            {twoSlotUnitNames.length > 0 && (
              <span className="text-[10px] text-cost-7 hidden xl:inline">
                (2x {twoSlotUnitNames.join(', ')})
              </span>
            )}
          </div>
        </div>

        {/* Crisp Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Nhập Mã In-Game (Secondary) */}
          <button
            type="button"
            onClick={() => setShowImportPanel((prev) => !prev)}
            aria-expanded={showImportPanel}
            className={`h-9 px-3 inline-flex items-center gap-1.5 rounded-sm border font-label text-xs font-semibold transition-colors duration-100 ${
              showImportPanel
                ? 'bg-primary-container text-primary-text border-primary'
                : 'bg-surface-low hover:bg-surface-container text-on-surface border-hairline-strong'
            }`}
            title={t('builder_import')}
          >
            <Download className="w-3.5 h-3.5 text-primary-text" />
            <span>{t('builder_import')}</span>
          </button>

          {/* Xuất Mã In-Game (Primary Chamfered CTA) */}
          <button
            type="button"
            onClick={handleExportPlannerCode}
            disabled={units.length === 0}
            className="chamfer-sm h-9 px-4 inline-flex items-center gap-1.5 bg-primary text-on-primary font-label text-xs font-semibold hover:opacity-90 transition-opacity duration-100 disabled:opacity-40 disabled:cursor-not-allowed"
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

          {/* Sao Chép Link Base64 (Secondary) */}
          <button
            type="button"
            onClick={handleCopyBase64Link}
            className={`h-9 px-3 inline-flex items-center gap-1.5 rounded-sm border font-label text-xs font-semibold transition-colors duration-100 ${
              copiedLinkFlag
                ? 'bg-surface-container border-delta-good text-delta-good'
                : 'bg-surface-low hover:bg-surface-container text-on-surface border-hairline-strong hover:border-primary'
            }`}
            title={t('builder_copy_link')}
          >
            {copiedLinkFlag ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>{t('builder_copied_link')}</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5 text-secondary" />
                <span>{t('builder_copy_link')}</span>
              </>
            )}
          </button>

          {/* Xóa Bàn Cờ (Destructive Secondary) */}
          <button
            type="button"
            onClick={handleClearBoard}
            disabled={isBoardEmpty}
            className="h-9 px-3 inline-flex items-center gap-1.5 rounded-sm bg-surface-low border border-hairline font-label text-xs font-semibold text-on-surface-muted hover:text-delta-bad hover:border-delta-bad transition-colors duration-100 disabled:opacity-40 disabled:cursor-not-allowed"
            title={t('builder_clear')}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t('builder_clear')}</span>
          </button>
        </div>
      </section>

      {/* Toggleable Import Team Planner Code Panel */}
      {showImportPanel && (
        <form
          onSubmit={handleImportPlannerCode}
          className="p-2.5 bg-surface-low border border-hairline-strong rounded-sm flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-primary-text shrink-0">
            <Copy className="w-3.5 h-3.5" />
            <span>{t('builder_paste_code')}</span>
          </div>
          <input
            type="text"
            value={importCodeInput}
            onChange={(e) => setImportCodeInput(e.target.value)}
            placeholder="024b14b2...TFTSet19 / 023ff403...TFTSet18"
            className="flex-1 h-8 px-3 bg-surface-lowest border border-hairline-strong rounded-sm font-mono text-xs text-on-surface placeholder:text-on-surface-subtle focus:outline-none focus:border-primary"
            autoFocus
          />
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="submit"
              className="chamfer-sm h-8 px-3.5 bg-primary text-on-primary font-label text-xs font-semibold hover:opacity-90 transition-opacity duration-100"
            >
              {t('builder_import_team')}
            </button>
            <button
              type="button"
              onClick={() => setShowImportPanel(false)}
              className="h-8 w-8 rounded-sm bg-surface-lowest border border-hairline-strong text-on-surface-muted hover:text-on-surface flex items-center justify-center"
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
          className={`flex items-center justify-between gap-3 px-3 py-2 rounded-sm border text-xs ${
            toast.type === 'error'
              ? 'bg-error-container border-error text-on-error-container'
              : 'bg-primary-container border-primary text-on-surface'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {toast.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 shrink-0 text-delta-bad" />
            ) : (
              <Check className="w-4 h-4 text-primary-text shrink-0" />
            )}
            <span className="truncate font-medium">{toast.message}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {toast.type === 'undo' && (
              <button
                type="button"
                onClick={handleUndoClear}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-surface-low border border-hairline-strong text-[11px] font-semibold text-primary-text hover:border-primary"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{t('builder_undo')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-on-surface-muted hover:text-on-surface"
              aria-label={t('builder_close_notice')}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 2. MAIN FORMATION WORKSPACE (LEFT SYNERGY RAIL + CENTER 28-HEX BOARD) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pb-4 border-b border-hairline items-start">
        {/* Left Synergy Rail (3 Cols) */}
        <aside
          aria-label={isEn ? 'Trait synergies' : 'Hệ thống Tộc / Hệ'}
          className="lg:col-span-3 flex flex-col gap-3 lg:pr-4 lg:border-r lg:border-hairline min-w-0 order-2 lg:order-1"
        >
          <TraitSidebar
            activeTraits={sidebarTraits.activeTraits}
            inactiveTraits={sidebarTraits.inactiveTraits}
            units={boardUnits}
            objectSlots={objectSlots}
          />

          <TraitSelectorPanel
            units={boardUnits}
            activeTraits={activeTraits}
            traitConfig={traitConfig}
            onChange={setTraitConfig}
          />
        </aside>

        {/* Center Tactical 28-Hex Board Arena (9 Cols) */}
        <section
          aria-label={isEn ? '28-hex tactical board' : 'Bàn cờ chiến thuật 28 ô'}
          className="lg:col-span-9 flex flex-col gap-2.5 min-w-0 order-1 lg:order-2"
        >
          <SpecialBoardToolbar
            activeTool={placementTool}
            onSelectTool={(tool) =>
              setPlacementTool((current) => (current === tool ? null : tool))
            }
            hereIAmEnabled={hereIAmEnabled}
            onToggleHereIAm={() => {
              setHereIAmEnabled((current) => !current);
            }}
            boardObjects={boardObjects}
            spotlightHex={spotlightHex}
            onClearSpotlight={() => setSpotlightHex(null)}
          />

          {missingObjects > 0 && (
            <p
              role="status"
              className="px-2.5 py-1 bg-primary-container border border-primary rounded-sm font-mono text-[11px] text-primary-text"
            >
              {language === 'vi'
                ? `Cần thêm ${missingObjects} ô trống để hiện đủ đơn vị triệu hồi.`
                : `Free ${missingObjects} hexes to show all summons.`}
            </p>
          )}

          <InteractiveHexBoard
            units={units}
            boardObjects={boardObjects}
            spotlightHex={spotlightHex}
            hereIAmEnabled={hereIAmEnabled}
            placementTool={placementTool}
            onPlaceSpecial={handlePlaceSpecial}
            onDropObject={handleDropObject}
            onRemoveObject={(row, col) =>
              setBoardObjects((current) =>
                current.filter(
                  (object) =>
                    object.row !== row ||
                    object.col !== col ||
                    !object.type.startsWith('dummy_')
                )
              )
            }
            selectedHex={selectedHex}
            allItems={allItems}
            onSelectHex={handleSelectHex}
            onRemoveUnit={handleRemoveUnit}
            onCycleStarLevel={handleCycleStarLevel}
            onRemoveItem={handleRemoveItem}
            onRemoveBias={handleRemoveBias}
            onMoveUnit={handleMoveUnit}
            onDropChampion={handleDropChampion}
            onDropItem={handleDropItem}
          />

          {/* Inline Selected Unit Bar OR Compact Set/Share Strip */}
          {selectedUnit && selectedHex ? (
            <div className="bg-surface-container border border-hairline-strong px-3 py-1.5 rounded-sm flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-[11px] font-semibold text-primary-text uppercase">
                  {isEn ? 'SELECTED:' : 'ĐANG CHỌN:'}
                </span>
                <span className="font-headline text-sm font-bold text-on-surface">
                  {selectedUnit.name}
                  {isTwoSlotUnit(selectedUnit) ? (isEn ? ' (2 Slots)' : ' (2 Ô)') : ''}
                </span>

                {/* Direct Star Selector 1★ - 4★ */}
                <div
                  className="inline-flex border border-hairline-strong bg-surface-lowest rounded-sm overflow-hidden"
                  role="group"
                  aria-label={isEn ? 'Star level' : 'Cấp sao'}
                >
                  {([1, 2, 3, 4] as const).map((star) => {
                    const active = selectedUnit.star_level === star;
                    return (
                      <button
                        key={star}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          handleSetStarLevel(
                            selectedHex.row,
                            selectedHex.col,
                            star
                          )
                        }
                        className={`px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums transition-colors duration-100 ${
                          active
                            ? 'bg-primary text-on-primary'
                            : 'text-on-surface-muted hover:text-on-surface'
                        }`}
                      >
                        {star}★
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Equipped Items + Remove Unit */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[11px] text-on-surface-muted tabular-nums">
                  {isEn ? 'Items' : 'Trang bị'} ({selectedUnit.items?.length || 0}/3):
                </span>
                {(selectedUnit.items || []).map((itemId, idx) => {
                  const dbItem = itemEntityMap.get(itemId.toLowerCase());
                  const specialItem = SET19_SPECIALS.find(
                    (s) => s.group === 'equipable' && s.id === itemId
                  );
                  const resolved = resolveItem(itemId);
                  const label = specialItem
                    ? isEn
                      ? specialItem.nameEn
                      : specialItem.nameVi
                    : isEn
                      ? dbItem?.name_en || dbItem?.name || resolved.name
                      : dbItem?.name || resolved.name;

                  return (
                    <button
                      key={`${itemId}-${idx}`}
                      type="button"
                      onClick={() =>
                        handleRemoveItem(selectedHex.row, selectedHex.col, idx)
                      }
                      title={isEn ? 'Click to unequip' : 'Nhấp để gỡ'}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-surface-high border border-hairline-strong hover:border-delta-bad rounded-sm font-mono text-[11px] text-on-surface"
                    >
                      <ItemIcon
                        item={dbItem?.icon_url || itemId}
                        name={label}
                        size={14}
                        showTooltip={false}
                      />
                      <span className="max-w-[96px] truncate">{label}</span>
                      <span className="text-on-surface-subtle hover:text-delta-bad">
                        ×
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() =>
                    handleRemoveUnit(selectedHex.row, selectedHex.col)
                  }
                  className="h-6 px-2 rounded-sm bg-surface-low border border-hairline text-delta-bad font-label text-[11px] font-semibold hover:border-delta-bad transition-colors duration-100"
                >
                  {isEn ? 'Remove unit' : 'Xóa khỏi ô'}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 bg-surface-low border border-hairline rounded-sm text-[11px] text-on-surface-muted">
              <span className="truncate">{t('builder_share_desc')}</span>
              <span className="font-mono text-[10px] text-on-surface-subtle tabular-nums shrink-0">
                {t('builder_set_summary', {
                  set: activeSetId.replace(/\D/g, '') || '19',
                  champions: allChampions.length,
                  traits: allTraits.length,
                })}
              </span>
            </div>
          )}
        </section>
      </div>

      {/* 3. CLEAN DOCKED BOTTOM ARMORY (2-COLUMN SPLIT ON DESKTOP, TABBED ON MOBILE) */}
      <section aria-label={isEn ? 'Champions and items armory' : 'Kho tướng và trang bị'}>
        {/* Mobile Tab Switcher (< lg) */}
        <div className="flex lg:hidden items-center gap-4 border-b border-hairline mb-3">
          <button
            type="button"
            onClick={() => setActiveTab('roster')}
            className={`inline-flex items-center gap-1.5 pb-2 border-b-2 font-label text-xs font-semibold transition-colors duration-100 tabular-nums ${
              activeTab === 'roster'
                ? 'border-primary text-on-surface'
                : 'border-transparent text-on-surface-muted hover:text-on-surface'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-primary-text" />
            <span>{t('builder_roster', { count: allChampions.length })}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('items')}
            className={`inline-flex items-center gap-1.5 pb-2 border-b-2 font-label text-xs font-semibold transition-colors duration-100 ${
              activeTab === 'items'
                ? 'border-primary text-on-surface'
                : 'border-transparent text-on-surface-muted hover:text-on-surface'
            }`}
          >
            <Sword className="w-3.5 h-3.5 text-secondary" />
            <span>{t('builder_armory')}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Champion Roster (7 Cols on lg+) */}
          <div
            className={`lg:col-span-7 min-w-0 ${
              activeTab === 'roster' ? 'block' : 'hidden lg:block'
            }`}
          >
            <RosterPicker
              champions={allChampions}
              onSelectChampion={handleSelectChampion}
            />
          </div>

          {/* Right: Item Armory (5 Cols on lg+) */}
          <div
            className={`lg:col-span-5 min-w-0 lg:pl-5 lg:border-l lg:border-hairline ${
              activeTab === 'items' ? 'block' : 'hidden lg:block'
            }`}
          >
            {activeSetId === 'TFT19' ? (
              <Set19ItemPicker selectedUnit={selectedUnit} allItems={allItems} units={units}
                activeSetId={activeSetId} traitConfig={traitConfig} onEquipItem={handleEquipItem} />
            ) : (
              <ItemPicker selectedUnit={selectedUnit} allItems={allItems} activeSetId={activeSetId} onEquipItem={handleEquipItem} />
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
