/**
 * TFT Tool — Riot API Player Lookup & Ranked Telemetry Types
 */

import { RegionCode } from '@/types/tft';

export interface RiotAccountDto {
  puuid: string;
  gameName: string;
  tagLine: string;
}

export interface RiotSummonerDto {
  id?: string;
  puuid: string;
  profileIconId: number;
  revisionDate?: number;
  summonerLevel: number;
}

export interface RiotLeagueEntryDto {
  puuid?: string;
  leagueId?: string;
  summonerId?: string;
  queueType: string;
  tier?: string;
  rank?: string;
  leaguePoints?: number;
  wins?: number;
  losses?: number;
  hotStreak?: boolean;
  veteran?: boolean;
  freshBlood?: boolean;
  inactive?: boolean;
}

export interface PlayerRankedInfo {
  queueType: string;
  tier: string;           // e.g. 'CHALLENGER', 'GRANDMASTER', 'MASTER', 'DIAMOND'
  tierVi: string;         // e.g. 'Thách Đấu', 'Đại Cao Thủ', 'Cao Thủ', 'Kim Cương'
  rank: string;           // 'I' | 'II' | 'III' | 'IV' (empty for Master+)
  leaguePoints: number;
  wins: number;
  losses: number;
  totalGames: number;
  winRateSeason: number;  // Top 4 rate in Riot TFT League-v1: wins / (wins + losses) * 100
  hotStreak?: boolean;
  veteran?: boolean;
  freshBlood?: boolean;
  inactive?: boolean;
}

export interface PlayerUnitMatch {
  characterId: string;
  nameVi: string;
  nameEn?: string;
  cost: number;
  iconUrl: string;
  tier: number; // Star level: 1, 2, 3, 4
  itemNames: string[];
  itemUrls: string[];
}

export interface PlayerTraitMatch {
  traitId: string;
  nameVi: string;
  numUnits: number;
  style: number; // 0 = inactive, 1 = bronze, 2 = silver, 3 = gold, 4+ = chromatic/prismatic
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
  gameType?: string;
  tftSetNumber?: number;
  gameVersion?: string;
  placement: number;
  level: number;
  goldLeft: number;
  lastRound: number;
  stageFormatted: string; // e.g. '6-6', '5-2', '4-3'
  totalDamageToPlayers: number;
  playersEliminated: number;
  timeEliminated: number;
  isAbnormalEcon?: boolean; // True when AFK / open-fort passive hoarding (e.g. Lvl <= 6 with >= 100g)
  augments?: string[];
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
  ranked: PlayerRankedInfo | null;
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
