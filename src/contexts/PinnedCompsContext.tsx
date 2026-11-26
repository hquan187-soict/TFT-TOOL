'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ChampionCost,
  CompTraitInfo,
  MetaComp,
  PlaystyleTag,
  TierRating,
} from '@/types/tft';
import { resolveTrait, resolveUnit } from '@/lib/adapters/entity-resolver';
import { ACTIVE_SET_ID } from '@/lib/config/set';
import { encodeTeamPlannerCode } from '@/lib/adapters/team-planner-code';

export const PINNED_COMPS_STORAGE_KEY = 'tft_pinned_comps_v1';
export const VN2_FRIENDS_STORAGE_KEY = 'tft_vn2_friends_v1';
export const PLAYER_SUMMARY_CACHE_KEY = 'tft_player_summary_cache_v1';

export const MAX_PINNED_COMPS = 3;
export const MAX_VN2_FRIENDS = 20;

export interface PinnedCoreUnitSnapshot {
  champion_id: string;
  name: string;
  name_en?: string;
  cost: ChampionCost;
  icon_url: string;
  is_carry?: boolean;
  is_main_tank?: boolean;
  bis_items: string[];
}

export interface PinnedCompSnapshot {
  signature: string;
  comp_name: string;
  comp_name_en?: string;
  custom_name?: string;
  tier: TierRating;
  playstyle: PlaystyleTag | string;
  roll_timing?: string;
  core_units: PinnedCoreUnitSnapshot[];
  core_traits: CompTraitInfo[];
  team_planner_code?: string;
  pinnedAt: number;
}

export type FriendRegion = 'vn2' | 'kr' | 'na1' | 'euw1';

export interface FriendCachedSummary {
  tier?: string;
  tierVi?: string;
  rank?: string;
  leaguePoints?: number;
  avgPlacement?: number;
  top4Rate?: number;
  updatedAt: number;
}

export interface Vn2FriendEntry {
  id: string;
  gameName: string;
  tagLine: string;
  region: FriendRegion;
  addedAt: number;
  cachedSummary?: FriendCachedSummary;
}

export interface PlayerSummaryCachePayload extends FriendCachedSummary {
  gameName: string;
  tagLine: string;
  region: FriendRegion;
}

export interface AddFriendResult {
  ok: boolean;
  error?: 'empty' | 'duplicate' | 'limit_reached';
}

export interface TogglePinCompResult {
  pinned: boolean;
  limitReached?: boolean;
}

export interface PinnedCompsContextValue {
  pinnedComps: PinnedCompSnapshot[];
  pinComp: (comp: MetaComp) => boolean;
  unpinComp: (signature: string) => void;
  togglePinComp: (comp: MetaComp) => TogglePinCompResult;
  isPinned: (signature: string) => boolean;
  clearPinnedComps: () => void;
  maxPinnedComps: number;
  friends: Vn2FriendEntry[];
  addFriend: (rawRiotId: string, region?: FriendRegion) => AddFriendResult;
  removeFriend: (id: string) => void;
  updateFriendSummary: (
    gameName: string,
    tagLine: string,
    region: string,
    summary: FriendCachedSummary
  ) => void;
  maxFriends: number;
  isMounted: boolean;
}

const PinnedCompsContext = createContext<PinnedCompsContextValue | null>(null);

function normalizeFriendRegion(region?: string): FriendRegion {
  const lower = (region || '').toLowerCase();
  if (lower === 'kr' || lower === 'na1' || lower === 'euw1' || lower === 'vn2') {
    return lower;
  }
  return 'vn2';
}

export function buildPlayerSummaryCacheKey(
  region: string,
  gameName: string,
  tagLine: string
): string {
  return `${normalizeFriendRegion(region)}:${gameName.trim().toLowerCase()}#${tagLine.trim().toLowerCase()}`;
}

export function readPlayerSummaryCache(): Record<string, PlayerSummaryCachePayload> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(PLAYER_SUMMARY_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return parsed as Record<string, PlayerSummaryCachePayload>;
  } catch {
    return {};
  }
}

export function savePlayerSummaryToCache(
  summary: PlayerSummaryCachePayload
): Record<string, PlayerSummaryCachePayload> {
  if (typeof window === 'undefined') return {};
  const existing = readPlayerSummaryCache();
  const key = buildPlayerSummaryCacheKey(
    summary.region,
    summary.gameName,
    summary.tagLine
  );
  const next: Record<string, PlayerSummaryCachePayload> = {
    ...existing,
    [key]: {
      ...summary,
      region: normalizeFriendRegion(summary.region),
      updatedAt: summary.updatedAt || Date.now(),
    },
  };
  try {
    localStorage.setItem(PLAYER_SUMMARY_CACHE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

function resolveCompTier(comp: MetaComp): TierRating {
  if (comp.tier_override) return comp.tier_override;
  const isSpicy =
    Boolean(comp.guide_notes?.is_spicy) ||
    (comp.games_count < 500 && comp.avg_placement < 3.6);
  if (isSpicy) return 'Spicy';
  if (comp.avg_placement <= 4.15) return 'S';
  if (comp.avg_placement <= 4.35) return 'A';
  if (comp.avg_placement <= 4.55) return 'B';
  if (comp.avg_placement <= 4.75) return 'C';
  return 'D';
}

function resolveCompDisplayName(comp: MetaComp): string {
  if (comp.custom_name && comp.custom_name.trim()) {
    return comp.custom_name.trim();
  }
  const traitNames = (comp.core_traits || [])
    .slice(0, 2)
    .map((tr) => tr.name)
    .filter(Boolean);
  const carry =
    comp.core_units.find((u) => u.is_carry) || comp.core_units[0];
  if (traitNames.length > 0 && carry?.name) {
    return `${traitNames.join(' ')} ${carry.name}`;
  }
  if (carry?.name) return carry.name;
  return comp.comp_signature;
}

function resolveCompDisplayNameEn(comp: MetaComp): string | undefined {
  const traitNames = (comp.core_traits || [])
    .slice(0, 2)
    .map((tr) => resolveTrait(tr.trait_id)?.nameEn || '')
    .filter(Boolean);
  const carry =
    comp.core_units.find((u) => u.is_carry) || comp.core_units[0];
  const carryEn = carry ? resolveUnit(carry.champion_id)?.nameEn : undefined;
  if (!carryEn) return undefined;
  return traitNames.length > 0 ? `${traitNames.join(' ')} ${carryEn}` : carryEn;
}

function buildPinnedSnapshot(comp: MetaComp): PinnedCompSnapshot {
  const coreUnits: PinnedCoreUnitSnapshot[] = (comp.core_units || [])
    .slice(0, 10)
    .map((unit) => {
      const resolved = resolveUnit(unit.champion_id);
      return {
        champion_id: unit.champion_id,
        name: unit.name,
        name_en: resolved?.nameEn || undefined,
        cost: unit.cost,
        icon_url: unit.icon_url,
        is_carry: unit.is_carry,
        is_main_tank: unit.is_main_tank,
        bis_items: (unit.bis_items || []).slice(0, 3),
      };
    });

  const plannerCode = encodeTeamPlannerCode(
    comp.core_units || [],
    comp.set_id || ACTIVE_SET_ID
  );

  return {
    signature: comp.comp_signature,
    comp_name: resolveCompDisplayName(comp),
    comp_name_en: resolveCompDisplayNameEn(comp),
    custom_name: comp.custom_name,
    tier: resolveCompTier(comp),
    playstyle: comp.guide_notes?.playstyle || 'Fast 8',
    roll_timing: comp.guide_notes?.roll_timing,
    core_units: coreUnits,
    core_traits: (comp.core_traits || []).slice(0, 5),
    team_planner_code: plannerCode,
    pinnedAt: Date.now(),
  };
}

function writePinnedStorage(comps: PinnedCompSnapshot[]): void {
  try {
    localStorage.setItem(PINNED_COMPS_STORAGE_KEY, JSON.stringify(comps));
  } catch {
    // ignore storage quota errors
  }
}

function writeFriendsStorage(friends: Vn2FriendEntry[]): void {
  try {
    localStorage.setItem(VN2_FRIENDS_STORAGE_KEY, JSON.stringify(friends));
  } catch {
    // ignore storage quota errors
  }
}

function parseSavedPinnedComps(raw: string | null): PinnedCompSnapshot[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is PinnedCompSnapshot =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as PinnedCompSnapshot).signature === 'string' &&
          Array.isArray((item as PinnedCompSnapshot).core_units)
      )
      .slice(0, MAX_PINNED_COMPS);
  } catch {
    return [];
  }
}

function parseSavedFriends(
  raw: string | null,
  summaryCache: Record<string, PlayerSummaryCachePayload>
): Vn2FriendEntry[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is Vn2FriendEntry =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as Vn2FriendEntry).id === 'string' &&
          typeof (item as Vn2FriendEntry).gameName === 'string' &&
          typeof (item as Vn2FriendEntry).tagLine === 'string'
      )
      .slice(0, MAX_VN2_FRIENDS)
      .map((entry) => {
        const region = normalizeFriendRegion(entry.region);
        const key = buildPlayerSummaryCacheKey(
          region,
          entry.gameName,
          entry.tagLine
        );
        const cached = summaryCache[key];
        const useCached =
          cached &&
          (!entry.cachedSummary || cached.updatedAt > entry.cachedSummary.updatedAt);

        return {
          ...entry,
          id: key,
          region,
          cachedSummary: useCached
            ? {
                tier: cached.tier,
                tierVi: cached.tierVi,
                rank: cached.rank,
                leaguePoints: cached.leaguePoints,
                avgPlacement: cached.avgPlacement,
                top4Rate: cached.top4Rate,
                updatedAt: cached.updatedAt,
              }
            : entry.cachedSummary,
        };
      });
  } catch {
    return [];
  }
}

export const PinnedCompsProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [pinnedComps, setPinnedComps] = useState<PinnedCompSnapshot[]>([]);
  const [friends, setFriends] = useState<Vn2FriendEntry[]>([]);
  const [isMounted, setIsMounted] = useState<boolean>(false);

  const pinnedRef = useRef<PinnedCompSnapshot[]>([]);
  const friendsRef = useRef<Vn2FriendEntry[]>([]);

  useEffect(() => {
    const summaryCache = readPlayerSummaryCache();
    const initialPinned = parseSavedPinnedComps(
      localStorage.getItem(PINNED_COMPS_STORAGE_KEY)
    );
    const initialFriends = parseSavedFriends(
      localStorage.getItem(VN2_FRIENDS_STORAGE_KEY),
      summaryCache
    );

    pinnedRef.current = initialPinned;
    friendsRef.current = initialFriends;
    setPinnedComps(initialPinned);
    setFriends(initialFriends);
    setIsMounted(true);

    const handleStorage = (event: StorageEvent) => {
      if (event.key === PINNED_COMPS_STORAGE_KEY) {
        const nextPinned = parseSavedPinnedComps(event.newValue);
        pinnedRef.current = nextPinned;
        setPinnedComps(nextPinned);
      } else if (
        event.key === VN2_FRIENDS_STORAGE_KEY ||
        event.key === PLAYER_SUMMARY_CACHE_KEY
      ) {
        const nextFriends = parseSavedFriends(
          localStorage.getItem(VN2_FRIENDS_STORAGE_KEY),
          readPlayerSummaryCache()
        );
        friendsRef.current = nextFriends;
        setFriends(nextFriends);
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const pinComp = useCallback((comp: MetaComp): boolean => {
    const current = pinnedRef.current;
    if (current.some((item) => item.signature === comp.comp_signature)) {
      return true;
    }
    if (current.length >= MAX_PINNED_COMPS) {
      return false;
    }
    const snapshot = buildPinnedSnapshot(comp);
    const next = [...current, snapshot];
    pinnedRef.current = next;
    setPinnedComps(next);
    writePinnedStorage(next);
    return true;
  }, []);

  const unpinComp = useCallback((signature: string): void => {
    const next = pinnedRef.current.filter((item) => item.signature !== signature);
    pinnedRef.current = next;
    setPinnedComps(next);
    writePinnedStorage(next);
  }, []);

  const togglePinComp = useCallback(
    (comp: MetaComp): TogglePinCompResult => {
      const exists = pinnedRef.current.some(
        (item) => item.signature === comp.comp_signature
      );
      if (exists) {
        unpinComp(comp.comp_signature);
        return { pinned: false };
      }
      if (pinnedRef.current.length >= MAX_PINNED_COMPS) {
        return { pinned: false, limitReached: true };
      }
      pinComp(comp);
      return { pinned: true };
    },
    [pinComp, unpinComp]
  );

  const isPinned = useCallback(
    (signature: string): boolean => {
      return pinnedComps.some((item) => item.signature === signature);
    },
    [pinnedComps]
  );

  const clearPinnedComps = useCallback((): void => {
    pinnedRef.current = [];
    setPinnedComps([]);
    writePinnedStorage([]);
  }, []);

  const addFriend = useCallback(
    (rawRiotId: string, region?: FriendRegion): AddFriendResult => {
      const trimmed = rawRiotId.trim();
      if (!trimmed) {
        return { ok: false, error: 'empty' };
      }

      const hashIndex = trimmed.indexOf('#');
      let gameName = trimmed;
      const resolvedRegion: FriendRegion = region
        ? normalizeFriendRegion(region)
        : 'vn2';
      let tagLine = resolvedRegion.toUpperCase();

      if (hashIndex !== -1) {
        gameName = trimmed.slice(0, hashIndex).trim();
        const rawTag = trimmed.slice(hashIndex + 1).trim();
        tagLine = rawTag || resolvedRegion.toUpperCase();
      }

      if (!gameName) {
        return { ok: false, error: 'empty' };
      }

      const id = buildPlayerSummaryCacheKey(resolvedRegion, gameName, tagLine);
      const current = friendsRef.current;

      if (current.some((entry) => entry.id === id)) {
        return { ok: false, error: 'duplicate' };
      }

      if (current.length >= MAX_VN2_FRIENDS) {
        return { ok: false, error: 'limit_reached' };
      }

      const summaryCache = readPlayerSummaryCache();
      const cached = summaryCache[id];

      const newEntry: Vn2FriendEntry = {
        id,
        gameName,
        tagLine,
        region: resolvedRegion,
        addedAt: Date.now(),
        cachedSummary: cached
          ? {
              tier: cached.tier,
              tierVi: cached.tierVi,
              rank: cached.rank,
              leaguePoints: cached.leaguePoints,
              avgPlacement: cached.avgPlacement,
              top4Rate: cached.top4Rate,
              updatedAt: cached.updatedAt,
            }
          : undefined,
      };

      const next = [...current, newEntry];
      friendsRef.current = next;
      setFriends(next);
      writeFriendsStorage(next);
      return { ok: true };
    },
    []
  );

  const removeFriend = useCallback((id: string): void => {
    const next = friendsRef.current.filter((entry) => entry.id !== id);
    friendsRef.current = next;
    setFriends(next);
    writeFriendsStorage(next);
  }, []);

  const updateFriendSummary = useCallback(
    (
      gameName: string,
      tagLine: string,
      region: string,
      summary: FriendCachedSummary
    ): void => {
      const normalizedRegion = normalizeFriendRegion(region);
      const targetId = buildPlayerSummaryCacheKey(
        normalizedRegion,
        gameName,
        tagLine
      );

      savePlayerSummaryToCache({
        ...summary,
        gameName: gameName.trim(),
        tagLine: tagLine.trim() || 'VN2',
        region: normalizedRegion,
        updatedAt: summary.updatedAt || Date.now(),
      });

      const current = friendsRef.current;
      let changed = false;
      const next = current.map((entry) => {
        if (entry.id !== targetId) return entry;
        changed = true;
        return {
          ...entry,
          cachedSummary: {
            ...summary,
            updatedAt: summary.updatedAt || Date.now(),
          },
        };
      });

      if (changed) {
        friendsRef.current = next;
        setFriends(next);
        writeFriendsStorage(next);
      }
    },
    []
  );

  const contextValue = useMemo<PinnedCompsContextValue>(
    () => ({
      pinnedComps,
      pinComp,
      unpinComp,
      togglePinComp,
      isPinned,
      clearPinnedComps,
      maxPinnedComps: MAX_PINNED_COMPS,
      friends,
      addFriend,
      removeFriend,
      updateFriendSummary,
      maxFriends: MAX_VN2_FRIENDS,
      isMounted,
    }),
    [
      pinnedComps,
      pinComp,
      unpinComp,
      togglePinComp,
      isPinned,
      clearPinnedComps,
      friends,
      addFriend,
      removeFriend,
      updateFriendSummary,
      isMounted,
    ]
  );

  return (
    <PinnedCompsContext.Provider value={contextValue}>
      {children}
    </PinnedCompsContext.Provider>
  );
};

export function usePinnedComps(): PinnedCompsContextValue {
  const context = useContext(PinnedCompsContext);
  if (!context) {
    throw new Error('usePinnedComps must be used within a PinnedCompsProvider');
  }
  return context;
}
