/**
 * TFT Tool — Riot API Player Lookup, Playstyle & Challenger Leaderboard Types
 */

import { RegionCode } from '@/types/tft';
import type { PlaystyleAnalysis } from '@/lib/player/playstyle-analyzer';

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

export interface RiotChallengerLeagueItemDto {
  puuid?: string;
  summonerId?: string;
  leaguePoints: number;
  rank: string;
  wins: number;
  losses: number;
  veteran: boolean;
  inactive: boolean;
  freshBlood: boolean;
  hotStreak: boolean;
}

export interface RiotChallengerLeagueListDto {
  tier: string;
  leagueId: string;
  queue: string;
  name: string;
  entries: RiotChallengerLeagueItemDto[];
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

export interface PlayerUnitItemMatch {
  id: string;
  nameVi: string;
  nameEn?: string;
  iconUrl: string;
  isSet18Emblem?: boolean;
  isRadiant?: boolean;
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
  items?: PlayerUnitItemMatch[];
}

export interface PlayerTraitMatch {
  traitId: string;
  nameVi: string;
  nameEn?: string;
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
  tftSetCoreName?: string;
  gameVersion?: string;
  parsedPatch?: string; // Clean set-matched TFT patch (e.g. '18.7'), omitted if Unreal '?.?.?.?' or mismatched LoL version
  hasCombatTelemetry?: boolean; // True when Riot Match-v1 populated non-zero damage/KO for any lobby participant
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
  schemaVersion?: number;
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
  playstyle: PlaystyleAnalysis;
  matches: PlayerMatchDetail[];
  cachedAt: number; // epoch ms
  expiresAt: number; // epoch ms (cachedAt + 5 mins)
  cacheSource?: 'supabase' | 'memory' | 'live';
}

export interface PlayerLookupResult {
  success: boolean;
  data?: PlayerProfileData;
  error?: string;
  status?: number;
  code?: string;
  retryAfterSeconds?: number;
  isCooldown?: boolean;
  remainingCooldownSeconds?: number;
}

export interface ChallengerLeaderboardEntry {
  rank: number;               // 1..25
  puuid: string;
  gameName: string;
  tagLine: string;
  riotId: string;             // `${gameName}#${tagLine}`
  tier: string;               // 'CHALLENGER'
  leaguePoints: number;
  wins: number;
  losses: number;
  totalGames: number;
  winRate: number;            // Top 4 rate %: wins / (wins + losses) * 100
  hotStreak: boolean;
  veteran: boolean;
  freshBlood: boolean;
}

export interface RankCutoffTierInfo {
  cutoffLp: number;
  totalPlayers: number;
  minThreshold: number;
  isEstimated?: boolean;
}

export interface RegionalRankCutoffs {
  challenger: RankCutoffTierInfo;
  grandmaster: RankCutoffTierInfo;
  updatedAt: number;
}

export interface ChallengerLeaderboardData {
  region: RegionCode;
  tier: string;               // 'CHALLENGER' | 'GRANDMASTER'
  displayTier?: 'CHALLENGER' | 'GRANDMASTER';
  leagueName: string;
  totalChallengers: number;
  cutoffs?: RegionalRankCutoffs;
  entries: ChallengerLeaderboardEntry[];
  cachedAt: number;
  expiresAt: number;
  cacheSource?: 'supabase' | 'memory' | 'live';
}

export interface ChallengerLeaderboardResult {
  success: boolean;
  data?: ChallengerLeaderboardData;
  error?: string;
  status?: number;
  code?: string;
  retryAfterSeconds?: number;
}
