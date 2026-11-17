/**
 * TFT Tool — Riot API Player Lookup Types
 */

import { RegionCode } from '@/types/tft';

export interface RiotAccountDto {
  puuid: string;
  gameName: string;
  tagLine: string;
}

export interface RiotSummonerDto {
  puuid: string;
  profileIconId: number;
  revisionDate?: number;
  summonerLevel: number;
}

export interface PlayerUnitMatch {
  characterId: string;
  nameVi: string;
  cost: number;
  iconUrl: string;
  tier: number; // Star level: 1, 2, 3
  itemNames: string[];
  itemUrls: string[];
}

export interface PlayerTraitMatch {
  traitId: string;
  nameVi: string;
  numUnits: number;
  style: number; // 0 = inactive, 1 = bronze, 2 = silver, 3 = gold, 4 = chromatic/prismatic
  tierCurrent: number;
  tierTotal: number;
  iconUrl?: string;
}

export interface PlayerMatchDetail {
  matchId: string;
  gameDatetime: number;
  gameDuration: number;
  queueId: number;
  queueNameVi: string;
  placement: number;
  level: number;
  goldLeft: number;
  timeEliminated: number;
  units: PlayerUnitMatch[];
  traits: PlayerTraitMatch[];
}

export interface PlayerProfileData {
  puuid: string;
  gameName: string;
  tagLine: string;
  region: RegionCode;
  profileIconId: number;
  profileIconUrl: string;
  summonerLevel: number;
  stats: {
    totalMatches: number;
    avgPlacement: number;
    top4Count: number;
    top4Rate: number;
    winCount: number;
    winRate: number;
    recentPlacements: number[];
  };
  matches: PlayerMatchDetail[];
  cachedAt: number; // epoch ms
  expiresAt: number; // epoch ms (cachedAt + 5 mins)
}

export interface PlayerLookupResult {
  success: boolean;
  data?: PlayerProfileData;
  error?: string;
  isCooldown?: boolean;
  remainingCooldownSeconds?: number;
}
