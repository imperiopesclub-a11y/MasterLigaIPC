

"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import type { PontosCorridosChampionshipSettings, TeamData } from "@/components/campeonatos/pontos-corridos-modal";
import type { MataMataChampionshipSettings } from "@/components/campeonatos/mata-mata-modal";
import type { GruposMataMataChampionshipSettings } from "@/components/campeonatos/grupos-mata-mata-modal";
import type { ChavesCruzadasChampionshipSettings } from "@/components/campeonatos/chaves-cruzadas-modal";
import { calculateStandings } from "@/lib/championship-utils";
import { useToast } from "./use-toast";
import type { FinancialRules, FinancialSettings } from "./use-financials-manager";
import { useFinancialsManager } from "./use-financials-manager";
import { useLeagueSettings } from "./use-league-settings";
import { parsePlayerCurrency as parseCurrencyUtil } from '@/lib/currency-utils';
import { dbManager, type UniformData, type TrophyData, type StadiumData, type CompetitionData, type NewsSourceData } from '@/lib/idb-manager';
import { useCurrency } from "./use-currency";
import { generateUefaLeagueSchedule } from "@/lib/draw-generator";
import type { TorneioExtraChampionshipSettings } from "@/components/campeonatos/torneio-extra-modal";


export interface Player {
  id: string;
  NOME: string;
  POS: string;
  OVERALL: string;
  'VALOR DE MERCADO': string | number;
  'SÁLARIO': string | number;
  PESDB_ID?: string;
  TM_ID?: string;
  transferStatus?: 'UNAVAILABLE' | 'TRANSFER_LISTED' | 'LOAN_LISTED';
  transferValue?: number;
  loanFee?: number;
  loanInfo?: {
      originalTeamId: string;
  }
  // include other properties from CSV as needed
  [key: string]: any;
}

export interface PlayerPack {
    id: string;
    name: string;
    players: Player[];
    isDraft?: boolean;
}


export interface TacticalPosition {
  playerId: string | null;
  x: number; // as percentage
  y: number; // as percentage
  positionKey: string;
}

export interface Formation {
  type: string;
  positions: TacticalPosition[];
}

export interface TeamDataWithGroup extends TeamData {
    group?: string;
    psnId?: string;
    country?: string;
    abbreviation?: string;
    formation?: Formation;
    budget?: number;
    players?: Player[]; // Now including players directly in team data
    packId?: string; // Link to the original stored pack
    status?: 'Ativo' | 'Inativo';
    payments?: Record<string, boolean>; // Tracks manual payments like 'tvCota', 'sponsorship'
    salariesPaid?: boolean;
    uniformHomeUrl?: string;
    uniformAwayUrl?: string;
    uniformThirdUrl?: string;
    stadiumName?: string;
    stadiumCapacity?: number;
    stadiumImageUrl?: string;
    captainId?: string;
    viceCaptainId?: string;
    keyPlayerId?: string;
    youngProspectId?: string;
    pot?: number;
}

export interface ChampionshipInfoForParticipant {
    id: string;
    name: string;
}

export interface Participant {
    id: string;
    manager: string;
    psnId: string;
    country: string;
    status: 'Ativo' | 'Inativo';
    role: 'ADM' | 'USER';
    teamsInfo: {
        team: TeamDataWithGroup;
        championships: ChampionshipInfoForParticipant[];
    }[];
    salariesPaid?: boolean; // Moved from team level
}

// This is a subset of NewParticipantFormData to avoid circular dependencies
export interface NewParticipantData {
    user: User; // User is now mandatory
    psnId: string;
    country: string;
    status: "Ativo" | "Inativo";
    teamId: string; // The numeric ID from the shield/stadium CSV
    teamName: string;
    teamAbbreviation: string;
    teamLogoUrl: string;
    packId?: string; // Now optional
    stadiumName?: string;
    stadiumCapacity?: number;
    stadiumImageUrl?: string;
    uniformHomeUrl: string;
    uniformAwayUrl: string;
    uniformThirdUrl?: string;
}

export interface NewUserCreationData {
  username: string;
  email: string;
  password?: string; // Optional as we may not always handle passwords
  isFirstUser?: boolean;
}

export interface User {
  id: string;
  username: string;
  email: string;
  role: 'ADM' | 'USER';
  status: 'pending' | 'active' | 'inactive';
}

export interface GoalEvent {
  id: string;
  playerId: string;
  teamId: string;
}
export interface AssistEvent {
  id: string;
  playerId: string;
  teamId: string;
}
export interface CardEvent {
  id: string;
  playerId: string;
  teamId: string;
  color: "yellow" | "red";
  minute: number;
}

export interface MotmEvent {
    playerId?: string;
    rating?: number;
}


export interface MatchDetails {
  goals: GoalEvent[];
  assists: AssistEvent[];
  cards: CardEvent[];
  motm?: MotmEvent; 
  playerRatings?: {
      [teamId: string]: Record<string, number>, // teamId -> {playerId -> rating}
  };
}

export interface MatchInTie {
    tieId: string; // Identifier for the two-legged tie
    matchInTie: 1 | 2; // 1 for first leg, 2 for second
}

export interface Match {
  id: string;
  round: number; // For round-robin: round number. For knockout: number of teams in the stage (e.g., 64, 32, 16, 8, 4, 2)
  matchInRound: number; // Index of the match within its round/stage
  teamAId: string;
  teamBId: string;
  scoreA?: number;
  scoreB?: number;
  penaltyScoreA?: number;
  penaltyScoreB?: number;
  status: "scheduled" | "finished" | "tbd";
  details: MatchDetails;
  placeholderA?: string; // e.g., "Vencedor Jogo 1"
  placeholderB?: string; // e.g., "Vencedor Jogo 2"
  tieId?: string; // Identifier for two-legged ties
  matchInTie?: 1 | 2; // 1 for first leg, 2 for second
  group?: string; // Group identifier for group stage matches
  gameNumber: number; // Sequential game number for the entire tournament
  date: string; // Match date
}

export type ChampionshipSettings = (PontosCorridosChampionshipSettings | MataMataChampionshipSettings | GruposMataMataChampionshipSettings | ChavesCruzadasChampionshipSettings | TorneioExtraChampionshipSettings) & {
    startDate?: string;
    endDate?: string;
    logoUrl?: string;
};

export interface Championship {
  id: string;
  settings: ChampionshipSettings;
  teams: TeamDataWithGroup[];
  players: Record<string, Player[]>; // team.id -> players[]
  matches: Match[];
  finished: boolean;
  pointAdjustments: Record<string, number>; // team.id -> adjusted points
  championId?: string;
  knockoutGenerated?: boolean;
  podium?: { [key: number]: string }; // 1: championId, 2: secondPlaceId, etc.
}

// Auction Types
export interface Bid {
  playerId: string;
  teamId: string;
  amount: number;
  timestamp: string;
}

export interface AuctionEvent {
  type: 'start' | 'bid' | 'pass' | 'win' | 'end' | 'cancel' | 'unsold';
  message: string;
  timestamp: string;
}

export interface Auction {
  id: string;
  status: 'pending' | 'active' | 'finished' | 'cancelled';
  playerIds: string[]; // IDs of players from freeAgents
  turnOrder: string[]; // Array of teamIds
  currentTurnIndex: number;
  currentPlayerIndex: number;
  bids: Bid[];
  history: AuctionEvent[];
  highestBid: Bid | null;
  passes: string[]; // Set of teamIds that passed on the current player
  bidIncrementPercentage: number;
  initialBids?: Record<string, number>;
}


type Pairing = { teamA: TeamDataWithGroup; teamB: TeamDataWithGroup };

export interface TitleInfo {
    id: string;
    name: string;
    trophyId?: string;
}

export interface CoachRanking {
    name: string;
    psnId: string;
    points: number;
    played: number; // Adicionado
    wins: number;
    draws: number;
    losses: number; // Adicionado
    championships: number;
    titles: TitleInfo[]; 
}

export interface TransferEvent {
  id: string;
  date: string;
  playerName: string;
  playerOverall: string;
  fromTeamName: string;
  fromTeamLogo?: string;
  toTeamName: string;
  toTeamLogo?: string;
  fee: number;
  type: 'transfer' | 'loan' | 'trade' | 'auction' | 'free_agent' | 'loan_return' | 'release';
}

export interface Offer {
    id: string;
    date: string;
    fromTeamId: string;
    toTeamId: string;
    status: 'pending' | 'accepted' | 'rejected';
    type: 'purchase' | 'loan' | 'trade';
    // For simple transfers/loans
    playerId?: string;
    amount?: number;
    // For trades
    playersOffered?: string[]; // array of player IDs
    playersRequested?: string[]; // array of player IDs
    cashOffered?: number;
    cashRequested?: number;
}

export interface NewsItem {
    id: string;
    timestamp: string;
    headline: string;
    article: string;
    source: {
        name: string;
        logo: string;
    };
    relatedEvent?: {
        type: 'championship_end' | 'transfer';
        championshipId?: string;
        transferId?: string;
        finalMatchDetails?: {
            scoreA: number;
            scoreB: number;
            opponentName: string;
            opponentLogo?: string;
            championName: string;
            championLogo?: string;
            details: MatchDetails;
            championKeyPlayer?: { name: string; overall: string; player: Player | null };
            opponentKeyPlayer?: { name: string; overall: string; player: Player | null };
        }
    }
}

export interface Notification {
  id: string;
  timestamp: string;
  message: string;
  type: 'offer' | 'auction' | 'match' | 'news';
  isRead: boolean;
  link?: string; // Optional link to the relevant page
}

export interface DraftResult {
    id: 'singleton';
    packs: PlayerPack[];
    assignments: Record<string, string>; // participantId -> packId
}

const isFinalRound = (round: number, type: ChampionshipSettings['type'], matches: Match[]) => {
    if (type === 'pontos-corridos') return false;
    // The final is the round with the smallest number of teams (2), which means the highest round number in knockout
    const maxRound = matches.reduce((max, m) => Math.max(max, m.round), 0);
    return round === maxRound;
}

export function getKnockoutWinnerAndLoser(tieId: string, allMatches: Match[], awayGoalsRule: boolean): { winner: string | null; loser: string | null } {
    const tieMatches = allMatches.filter(m => m.tieId === tieId);
    if (tieMatches.length === 0 || !tieMatches.every(m => m.status === 'finished')) {
        return { winner: null, loser: null };
    }
    
    // Single-leg tie
    if (tieMatches.length === 1) {
        const match = tieMatches[0];
        if ((match.scoreA ?? -1) > (match.scoreB ?? -1)) return { winner: match.teamAId, loser: match.teamBId };
        if ((match.scoreB ?? -1) > (match.scoreA ?? -1)) return { winner: match.teamBId, loser: match.teamAId };
        
        // Handle penalties if scores are equal
        const penaltyScoreA = match.penaltyScoreA ?? -1;
        const penaltyScoreB = match.penaltyScoreB ?? -1;
        if (penaltyScoreA > penaltyScoreB) return { winner: match.teamAId, loser: match.teamBId };
        if (penaltyScoreB > penaltyScoreA) return { winner: match.teamBId, loser: match.teamAId };

        return { winner: null, loser: null }; // Should not happen if penalties are mandatory for draws
    }
    
    // Two-legged tie
    const leg1 = tieMatches.find(m => m.matchInTie === 1);
    const leg2 = tieMatches.find(m => m.matchInTie === 2);
    if (!leg1 || !leg2) return { winner: null, loser: null }; // Should not happen
    
    const team1Id = leg1.teamAId;
    const team2Id = leg1.teamBId;

    const leg1Score1 = leg1.scoreA!;
    const leg1Score2 = leg1.scoreB!;
    // In leg 2, team1 is away, team2 is home. So teamA is team2 and teamB is team1.
    const leg2Score1 = leg2.teamAId === team1Id ? leg2.scoreA! : leg2.scoreB!;
    const leg2Score2 = leg2.teamAId === team2Id ? leg2.scoreA! : leg2.scoreB!;


    const aggScore1 = leg1Score1 + leg2Score1;
    const aggScore2 = leg1Score2 + leg2Score2;

    if (aggScore1 > aggScore2) return { winner: team1Id, loser: team2Id };
    if (aggScore2 > aggScore1) return { winner: team2Id, loser: team1Id };

    if (awayGoalsRule) {
        const awayGoals1 = leg2Score1; // Goals scored by team1 in leg 2 (away)
        const awayGoals2 = leg1Score2; // Goals scored by team2 in leg 1 (away)
        if (awayGoals1 > awayGoals2) return { winner: team1Id, loser: team2Id };
        if (awayGoals2 > awayGoals1) return { winner: team2Id, loser: team1Id };
    }
    
    // If still tied, check penalties on the second leg
    const penaltyMatch = leg2;
    if (penaltyMatch.penaltyScoreA !== undefined && penaltyMatch.penaltyScoreB !== undefined) {
      if (penaltyMatch.penaltyScoreA > penaltyMatch.penaltyScoreB) return { winner: penaltyMatch.teamAId, loser: penaltyMatch.teamBId };
      if (penaltyMatch.penaltyScoreB > penaltyMatch.penaltyScoreA) return { winner: penaltyMatch.teamBId, loser: penaltyMatch.teamAId };
    }
    
    return { winner: null, loser: null }; // Should only happen if penalties weren't played in a draw
}

const createKnockoutTie = (
    roundIdentifier: number, 
    matchInRound: number, 
    teamAId: string, 
    teamBId: string, 
    settings: MataMataChampionshipSettings | GruposMataMataChampionshipSettings | ChavesCruzadasChampionshipSettings | TorneioExtraChampionshipSettings, 
    gameNumberCounter: { current: number },
    placeholderA?: string, 
    placeholderB?: string
): Match[] => {
    
    let isTwoLegged = false;
    const maxRoundNumber = settings.type === 'torneio-extra' ? 12 : 2; // For knockout, the final is always round 2
    const isFinal = roundIdentifier === maxRoundNumber;

    if (settings.type === 'mata-mata') {
        isTwoLegged = (settings as any).knockoutGames === 'ida-e-volta';
    } else if (settings.type === 'grupos-mata-mata' || settings.type === 'chaves-cruzadas') {
         isTwoLegged = (settings as GruposMataMataChampionshipSettings).knockoutStageGames === 'ida-e-volta';
    } else if (settings.type === 'torneio-extra') {
        isTwoLegged = !isFinal;
    }

    const hasPlaceholders = teamAId.startsWith('winner-of-') || teamBId.startsWith('winner-of-') || teamAId.startsWith('loser-of-') || teamBId.startsWith('loser-of-');
    const status = hasPlaceholders ? 'tbd' : 'scheduled';
    const tieId = crypto.randomUUID();

    const newMatches: Match[] = [];
    const baseMatch = {
        round: roundIdentifier,
        matchInRound,
        status,
        tieId,
        details: { goals: [], assists: [], cards: [] },
        date: new Date().toISOString(),
    };

    if (isTwoLegged) {
        newMatches.push({
            ...baseMatch,
            id: crypto.randomUUID(), teamAId, teamBId, placeholderA, placeholderB, matchInTie: 1, gameNumber: gameNumberCounter.current,
        });
        gameNumberCounter.current++;
        newMatches.push({
            ...baseMatch,
            id: crypto.randomUUID(), 
            teamAId: teamBId, 
            teamBId: teamAId, 
            placeholderA: hasPlaceholders ? placeholderB : undefined,
            placeholderB: hasPlaceholders ? placeholderA : undefined,
            matchInTie: 2,
            gameNumber: gameNumberCounter.current,
        });
        gameNumberCounter.current++;
    } else {
        newMatches.push({
            ...baseMatch,
            id: crypto.randomUUID(), teamAId, teamBId, placeholderA, placeholderB, gameNumber: gameNumberCounter.current,
        });
        gameNumberCounter.current++;
    }
    return newMatches;
};


const generateKnockoutSchedule = (
  initialPairings: { teamA: {id: string, name: string}; teamB: {id: string, name: string} }[],
  settings:
    | MataMataChampionshipSettings
    | GruposMataMataChampionshipSettings
    | ChavesCruzadasChampionshipSettings
    | TorneioExtraChampionshipSettings,
  gameNumberCounter: { current: number },
  startingRoundNumber: number // e.g., 16 for oitavas, 9 for UEFA oitavas
): Match[] => {
    let allMatches: Match[] = [];
    let pairingsForNextRound = [...initialPairings];
    let currentRound = startingRoundNumber;

    while (pairingsForNextRound.length >= 1) {
        const nextRoundPlaceholders: { teamA: { id: string, name: string }, teamB: { id: string, name: string } }[] = [];
        
        for (let i = 0; i < pairingsForNextRound.length; i++) {
            const pairing = pairingsForNextRound[i];
            const matchInRound = i + 1;
            const tieMatches = createKnockoutTie(
                currentRound,
                matchInRound,
                pairing.teamA.id,
                pairing.teamB.id,
                settings,
                gameNumberCounter,
                pairing.teamA.name,
                pairing.teamB.name
            );
            allMatches.push(...tieMatches);

            if (pairingsForNextRound.length > 1) { // Not the final
                const tieId = tieMatches[0].tieId!;
                const winnerId = `winner-of-${tieId}`;
                const winnerName = `Vencedor Jogo ${tieId.slice(0, 4)}`;
                const lastPlaceholder = nextRoundPlaceholders[nextRoundPlaceholders.length - 1];
                
                if (lastPlaceholder && lastPlaceholder.teamB.id === '') {
                    lastPlaceholder.teamB = { id: winnerId, name: winnerName };
                } else {
                    nextRoundPlaceholders.push({ teamA: { id: winnerId, name: winnerName }, teamB: { id: '', name: '' } });
                }
            }
        }
        pairingsForNextRound = nextRoundPlaceholders;
        currentRound = settings.type === 'torneio-extra' ? currentRound + 1 : currentRound / 2;
    }

    return allMatches;
};


const advanceKnockoutStage = (championship: Championship): Championship => {
    let updatedChamp = { ...championship, matches: [...championship.matches] };
    let hasChanges;

    do {
        hasChanges = false;
        const finishedTies = new Set<string>();

        updatedChamp.matches.forEach(match => {
            if (match.status === 'finished' && match.tieId) {
                const tieMatches = updatedChamp.matches.filter(m => m.tieId === match.tieId);
                if (tieMatches.every(m => m.status === 'finished')) {
                    finishedTies.add(match.tieId);
                }
            }
        });

        finishedTies.forEach(tieId => {
            // Check if this tie has already been processed by looking for a winner in the next stage
            const winnerIdPlaceholder = `winner-of-${tieId}`;
            const alreadyAdvanced = updatedChamp.matches.some(m => (m.teamAId !== winnerIdPlaceholder && m.teamBId !== winnerIdPlaceholder) && (m.placeholderA === winnerIdPlaceholder || m.placeholderB === winnerIdPlaceholder));
            if(alreadyAdvanced) return;

            let awayGoalsRule = false;
            if (updatedChamp.settings.type === 'mata-mata') {
              awayGoalsRule = (updatedChamp.settings as MataMataChampionshipSettings).awayGoals;
            } else if (updatedChamp.settings.type === 'grupos-mata-mata' || updatedChamp.settings.type === 'chaves-cruzadas') {
              awayGoalsRule = (updatedChamp.settings as GruposMataMataChampionshipSettings).knockoutStageTiebreakers === 'sim';
            } else if (updatedChamp.settings.type === 'torneio-extra') {
              awayGoalsRule = true; // For now, assume true for UEFA playoffs/knockout
            }
            
            const { winner } = getKnockoutWinnerAndLoser(tieId, updatedChamp.matches, awayGoalsRule);
            
            if (winner) {
                updatedChamp.matches.forEach((nextMatch, index) => {
                    if (nextMatch.status === 'tbd') {
                        let matchUpdated = false;
                        if (nextMatch.teamAId === `winner-of-${tieId}`) {
                            updatedChamp.matches[index].teamAId = winner;
                            updatedChamp.matches[index].placeholderA = undefined;
                            matchUpdated = true;
                        }
                        if (nextMatch.teamBId === `winner-of-${tieId}`) {
                            updatedChamp.matches[index].teamBId = winner;
                            updatedChamp.matches[index].placeholderB = undefined;
                             matchUpdated = true;
                        }
                        
                        if(matchUpdated) hasChanges = true;

                        if(updatedChamp.matches[index].teamAId && !updatedChamp.matches[index].teamAId.startsWith('winner-of-') && updatedChamp.matches[index].teamBId && !updatedChamp.matches[index].teamBId.startsWith('winner-of-')) {
                            updatedChamp.matches[index].status = 'scheduled';
                        }
                    }
                });
            }
        });
    } while (hasChanges);

    return updatedChamp;
};


const generateRoundRobinSchedule = (teams: TeamData[]): Match[] => {
    const matches: Match[] = [];
    if (teams.length < 2) return matches;

    let schedule = teams.map((team, index) => ({ id: team.id!, index: index }));
    if (schedule.length % 2 !== 0) {
      schedule.push({ id: "BYE", index: -1 });
    }

    const numRounds = schedule.length - 1;
    const matchesPerRound = schedule.length / 2;
    let gameNumber = 1;

    for (let round = 0; round < numRounds; round++) {
      for (let matchIndex = 0; matchIndex < matchesPerRound; matchIndex++) {
        const teamA = schedule[matchIndex];
        const teamB = schedule[schedule.length - 1 - matchIndex];

        if (teamA.id !== "BYE" && teamB.id !== "BYE") {
          const isHomeGameForA = round % 2 === 0 || matchIndex !== 0;
          
          matches.push({
            id: crypto.randomUUID(),
            round: round + 1,
            matchInRound: matchIndex + 1,
            teamAId: isHomeGameForA ? teamA.id : teamB.id,
            teamBId: isHomeGameForA ? teamB.id : teamA.id,
            status: "scheduled",
            details: { goals: [], assists: [], cards: [] },
            gameNumber,
            date: new Date().toISOString(),
          });
          gameNumber++;
        }
      }

      // Rotate teams, keeping the first team fixed
      const lastTeam = schedule.pop()!;
      schedule.splice(1, 0, lastTeam);
    }
    return matches;
  };



const generateGroupsSchedule = (teamsWithGroups: TeamDataWithGroup[], settings: GruposMataMataChampionshipSettings | ChavesCruzadasChampionshipSettings): Match[] => {
    const groupMatches: Match[] = [];
    
    let teamsToUse = [...teamsWithGroups];
    const hasGroupsAssigned = teamsToUse.every(t => t.group);

    if (!hasGroupsAssigned && settings.type === 'grupos-mata-mata') {
        const teamsPerGroup = Math.ceil(teamsToUse.length / settings.totalGroups);
        let teamIndex = 0;
        for (let i = 0; i < settings.totalGroups; i++) {
            const groupName = `Grupo ${String.fromCharCode(65 + i)}`;
            for (let j = 0; j < teamsPerGroup; j++) {
                if (teamsToUse[teamIndex]) {
                    teamsToUse[teamIndex].group = groupName;
                    teamIndex++;
                }
            }
        }
    }

    const groupNames = [...new Set(teamsToUse.map(t => t.group).filter(Boolean))].sort();

    let gameCounterOffset = 0;
    for (const groupName of groupNames) {
        if (groupName) {
            const teamsInGroup = teamsToUse.filter(t => t.group === groupName);
            if (teamsInGroup.length < 2) continue;

            const singleTurnMatches = generateRoundRobinSchedule(teamsInGroup);
            let finalSchedule = [...singleTurnMatches];
            
            finalSchedule.forEach(m => m.gameNumber += gameCounterOffset);

            if (settings.groupStageGames === 'ida-e-volta') {
                const returnMatches = singleTurnMatches.map((match) => ({
                    ...match,
                    id: crypto.randomUUID(),
                    round: match.round + (teamsInGroup.length - (teamsInGroup.length % 2 === 0 ? 1 : 0)),
                    teamAId: match.teamBId,
                    teamBId: match.teamAId,
                    gameNumber: match.gameNumber + singleTurnMatches.length,
                    matchInTie: 2,
                }));
                singleTurnMatches.forEach(m => m.matchInTie = 1);
                finalSchedule.push(...returnMatches);
            }

            const matchesWithGroup = finalSchedule.map(match => ({ ...match, group: groupName }));
            groupMatches.push(...matchesWithGroup);
            gameCounterOffset += finalSchedule.length;
        }
    }
    return groupMatches;
};


const generateCrossedKeysSchedule = (teamsWithGroups: TeamDataWithGroup[], settings: ChavesCruzadasChampionshipSettings): Match[] => {
    const teamsA = teamsWithGroups.filter(t => t.group === 'Grupo A');
    const teamsB = teamsWithGroups.filter(t => t.group === 'Grupo B');
    
    if (teamsA.length === 0 || teamsB.length === 0) return [];

    let oneWayMatches: Match[] = [];
    let gameCounter = 1;
    let roundCounter = 1;
    const numRounds = Math.max(teamsA.length, teamsB.length);

    let localTeamsB = [...teamsB];

    for (let round = 0; round < numRounds; round++) {
        for (let i = 0; i < teamsA.length; i++) {
            const teamA = teamsA[i];
            const teamB = localTeamsB[(i + round) % localTeamsB.length];

            oneWayMatches.push({
                id: crypto.randomUUID(),
                round: roundCounter,
                matchInRound: i + 1,
                teamAId: teamA.id!,
                teamBId: teamB.id!,
                status: 'scheduled',
                details: { goals: [], assists: [], cards: [] },
                group: 'Grupos A vs B',
                gameNumber: gameCounter++,
                matchInTie: 1,
                date: new Date().toISOString(),
            });
        }
        roundCounter++;
    }
    
    let finalSchedule = oneWayMatches;

    if (settings.groupStageGames === 'ida-e-volta') {
        const returnMatches = oneWayMatches.map(match => ({
            ...match,
            id: crypto.randomUUID(),
            teamAId: match.teamBId,
            teamBId: match.teamAId,
            round: match.round + numRounds,
            gameNumber: match.gameNumber + oneWayMatches.length,
            matchInTie: 2,
        }));
        finalSchedule.push(...returnMatches);
    }
    
    return finalSchedule;
};


type AddChampionshipData = {
    settings: ChampionshipSettings;
    teams: TeamDataWithGroup[];
    players: Record<string, Player[]>;
    initialPairings?: { teamA: TeamData, teamB: TeamData }[];
    matches?: Match[];
};

export const getParticipantFinancialSummaryStandalone = (participant: Participant, fs: FinancialSettings, championships: Championship[], formatCurrency: (value: number) => string) => {
    let totalRevenue = 0;
    let totalExpenses = 0;
    let competitionBalance = 0;
    const finalBalance = participant?.teamsInfo?.[0]?.team?.budget || 0;

    championships.forEach(champ => {
        const teamInChamp = champ.teams.find(t => t.manager === participant.manager);
        if (teamInChamp) {
            const rules = fs[champ.settings.type as keyof FinancialSettings];
            if (rules) {
                const statement = calculateFinancialStatement(teamInChamp, champ, rules, formatCurrency);
                totalRevenue += statement.totalRevenue;
                totalExpenses += statement.totalExpenses;
                competitionBalance += statement.balance;
            }
        }
    });

    return { totalRevenue, totalExpenses, competitionBalance, finalBalance };
};

export const calculateFinancialStatement = (team: TeamDataWithGroup, championship: Championship, rules: FinancialRules, formatCurrency: (value: number) => string) => {
    const revenue: Record<string, { label: string; value: number; detail: string; isManual?: boolean; paid?: boolean; }> = {};
    const expenses: Record<string, { label: string; value: number; detail: string; isManual?: boolean; paid?: boolean; }> = {};
    
    // Initial Payments (Manual)
    revenue.tvCota = { label: 'Cota de TV', value: rules.tvCota, detail: 'Pagamento inicial', isManual: true, paid: !!team.payments?.tvCota };
    revenue.sponsorship = { label: 'Patrocínio', value: rules.sponsorship, detail: 'Pagamento inicial', isManual: true, paid: !!team.payments?.sponsorship };
    
    const teamMatches = championship.matches.filter(m => m.status === 'finished' && (m.teamAId === team.id || m.teamBId === team.id));
    
    teamMatches.forEach(match => {
        const isTeamA = match.teamAId === team.id;
        const goalsFor = isTeamA ? (match.scoreA ?? 0) : (match.scoreB ?? 0);
        const goalsAgainst = isTeamA ? (match.scoreB ?? 0) : (match.scoreA ?? 0);
        
        revenue.gamePrizes = { label: 'Prêmios por Jogo', value: (revenue.gamePrizes?.value || 0) + rules.gamePrize, detail: `${teamMatches.length} jogos` };
        revenue.goalPrizes = { label: 'Prêmios por Gol', value: (revenue.goalPrizes?.value || 0) + (goalsFor * rules.goalPrize), detail: `${(revenue.goalPrizes?.value || 0) / rules.goalPrize + goalsFor} gols` };
        
        if (goalsFor > goalsAgainst) {
            revenue.winPrizes = { label: 'Prêmios por Vitória', value: (revenue.winPrizes?.value || 0) + rules.winPrize, detail: `${((revenue.winPrizes?.value || 0) / rules.winPrize) + 1} vitórias` };
        } else if (goalsFor === goalsAgainst) {
             revenue.drawPrizes = { label: 'Prêmios por Empate', value: (revenue.drawPrizes?.value || 0) + rules.drawPrize, detail: `${((revenue.drawPrizes?.value || 0) / rules.drawPrize) + 1} empates` };
        }

        match.details?.cards.forEach(card => {
            if (card.teamId === team.id) {
                if (card.color === 'yellow') {
                    expenses.yellowCardFines = { label: 'Multas (Amarelo)', value: (expenses.yellowCardFines?.value || 0) + rules.yellowCardFine, detail: `${((expenses.yellowCardFines?.value || 0) / rules.yellowCardFine) + 1} cartões` };
                } else if (card.color === 'red') {
                    expenses.redCardFines = { label: 'Multas (Vermelho)', value: (expenses.redCardFines?.value || 0) + rules.redCardFine, detail: `${((expenses.yellowCardFines?.value || 0) / rules.yellowCardFine) + 1} cartões` };
                }
            }
        });
    });

    if (championship.finished && championship.podium) {
        const position = Object.entries(championship.podium).find(([, teamId]) => teamId === team.id)?.[0];
        if (position) {
            const positionKey = (['champion', 'secondPlace', 'thirdPlace', 'fourthPlace', 'fifthPlace', 'sixthPlace', 'seventhPlace', 'eighthPlace'] as const)[parseInt(position, 10) - 1];
            if (positionKey) {
                revenue.positionPrizes = { label: `Prêmio por Posição (${position}º)`, value: rules.positionPrizes[positionKey], detail: 'Classificação final' };
            }
        }
    }
    
    const salaryTotal = (team.players || []).reduce((acc, player) => acc + parseCurrencyUtil(player['SÁLARIO']), 0);
    expenses.salaries = { label: 'Salários', value: salaryTotal, detail: `${team.players?.length} jogadores`, isManual: true, paid: !!team.salariesPaid };

    const totalRevenue = Object.values(revenue).reduce((acc, item) => acc + (item.isManual && !item.paid ? 0 : item.value), 0);
    const totalExpenses = Object.values(expenses).reduce((acc, item) => acc + (item.isManual && !item.paid ? 0 : item.value), 0);
    
    return {
        revenue,
        expenses,
        totalRevenue,
        totalExpenses,
        balance: totalRevenue - totalExpenses
    };
};

const getBall = (overall: number): 'Branca' | 'Bronze' | 'Prata' | 'Ouro' | 'Preta' => {
    if (overall <= 69) return 'Branca';
    if (overall <= 74) return 'Bronze';
    if (overall <= 79) return 'Prata';
    if (overall <= 84) return 'Ouro';
    return 'Preta';
};

export interface ChampionshipsContextType {
    championships: Championship[];
    setChampionships: React.Dispatch<React.SetStateAction<Championship[]>>;
    addChampionship: (data: AddChampionshipData) => Promise<string>;
    getChampionship: (id: string) => Championship | undefined;
    updateChampionship: (updatedChampionship: Championship) => void;
    deleteChampionship: (id: string) => Promise<void>;
    applyPointAdjustment: (championshipId: string, teamId: string, points: number) => void;
    simulateAllResults: (championshipId: string) => Promise<void>;
    simulateLeagueStage: (championshipId: string) => Promise<void>;
    simulatePlayoffs: (championshipId: string) => Promise<void>;
    simulateKnockoutStage: (championshipId: string) => Promise<void>;
    generateKnockoutFromPairings: (championshipId: string, pairings: Pairing[]) => void;
    generateUefaKnockoutDraw: (championshipId: string, pot1: TeamDataWithGroup[], pot2: TeamDataWithGroup[]) => void;
    generateSinglePotKnockoutDraw: (championshipId: string, pairings: Pairing[]) => void;
    applyWO: (championshipId: string, matchId: string, winnerId: string) => void;
    finishChampionship: (championshipId: string) => void;
    endSeason: () => Promise<void>;
    playerPacks: PlayerPack[];
    addPlayerPack: (pack: PlayerPack) => Promise<void>;
    deletePlayerPack: (packId: string) => void;
    updatePlayer: (updatedPlayer: Player) => void;
    releasePlayer: (player: Player, teamId: string) => void;
    releaseAllPlayersFromTeam: (teamId: string) => void;
    endPlayerLoan: (player: Player, currentTeamId: string) => void;
    participants: Participant[];
    setParticipants: (updater: React.SetStateAction<Participant[]>) => void;
    addParticipant: (data: NewParticipantData) => void;
    updateParticipant: (participantId: string, updatedData: Partial<Participant>) => void;
    deleteParticipant: (participantId: string) => Promise<void>;
    clearAllParticipants: () => Promise<void>;
    setInitialBudgetsForAll: (budget: number) => void;
    updateTeam: (teamId: string, updatedTeamData: Partial<TeamDataWithGroup>) => void;
    updateTeamUniforms: (uniformsData: UniformData[]) => void;
    updateTeamStadiums: (stadiumData: StadiumData[]) => void;
    getParticipantFinancialSummary: (participant: any, fs: FinancialSettings) => { totalRevenue: number; totalExpenses: number; competitionBalance: number, finalBalance: number; };
    recordInitialPayments: (championshipId: string, teamId: string) => void;
    payAllInitialFees: () => void;
    deductAllSalaries: () => void;
    coachRanking: CoachRanking[];
    getTeamById: (teamId: string) => TeamDataWithGroup | null;
    getParticipantTeamById: (teamId: string) => TeamDataWithGroup | undefined;
    getPlayerById: (playerId: string) => Player | null;
    transferHistory: TransferEvent[];
    clearTransferHistory: () => Promise<void>;
    offers: Offer[];
    makeOffer: (offerData: Omit<Offer, 'id' | 'date' | 'status'>) => void;
    respondToOffer: (offerId: string, response: 'accepted' | 'rejected') => void;
    clearCompletedOffers: (teamIds: string[]) => void;
    isInitialized: boolean;
    auctions: Auction[];
    startAuction: (playerIds: string[], turnOrder: string[], bidIncrementPercentage: number, initialBids: Record<string, number>) => void;
    placeBid: (auctionId: string, teamId: string, amount: number) => void;
    passTurn: (auctionId: string, teamId: string) => void;
    cancelAuction: (auctionId: string) => Promise<boolean>;
    freeAgents: Player[];
    addFreeAgents: (players: Player[]) => Promise<void>;
    clearFreeAgents: () => Promise<void>;
    buyListedPlayer: (player: Player, sellingTeamId: string, buyingTeamId: string, transferFee: number) => void;
    signFreeAgent: (player: Player, buyingTeamId: string, transferFee: number) => void;
    loanPlayer: (player: Player, fromTeamId: string, toTeamId: string, loanFee: number) => void;
    draftResult: DraftResult | null;
    hallOfFame: {
        topScorer: { name: string; teamName: string; teamLogo?: string; count: number, player: Player | null };
        mvp: { name: string; teamName: string; teamLogo?: string; count: number, player: Player | null };
        topAssister: { name: string; teamName: string; teamLogo?: string; count: number, player: Player | null };
        fairPlay: { name: string; teamName: string; teamLogo?: string; score: number, player: null };
    };
    generatedPacksForDraft: PlayerPack[];
    assignmentsForDraft: Record<string, string>;
    generateDraftPacks: (numPacks: number, baseName: string) => Promise<PlayerPack[]>;
    assignDraftPacks: (packs: PlayerPack[], activeParticipants: Participant[], assignments: Record<string, string>, commit: boolean) => Promise<void>;
    setAssignmentsForDraft: React.Dispatch<React.SetStateAction<Record<string, string>>>;
    resetDraft: () => void;
    confirmAndCommitDraft: () => Promise<void>;
    clearDraftAndReturnPlayers: () => Promise<void>;
    news: NewsItem[];
    notifications: Notification[];
    setNotifications: React.Dispatch<React.SetStateAction<Notification[]>>;
    clearNotifications: () => Promise<void>;
}

// THIS HOOK IS DEPRECATED AND ITS LOGIC HAS BEEN MOVED TO use-championships-manager.ts
export const useChampionshipsManager = (): ChampionshipsContextType => {
  // ... (previous state declarations)
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [championships, setChampionships] = useState<Championship[]>([]);
  const [playerPacks, setPlayerPacks] = useState<PlayerPack[]>([]);
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [transferHistory, setTransferHistory] = useState<TransferEvent[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [draftResult, setDraftResult] = useState<DraftResult | null>(null);
  const [generatedPacksForDraft, setGeneratedPacksForDraft] = useState<PlayerPack[]>([]);
  const [assignmentsForDraft, setAssignmentsForDraft] = useState<Record<string, string>>({});
  const [allPlayersInAuction, setAllPlayersInAuction] = useState<Player[]>([]);
  const [freeAgents, setFreeAgents] = useState<Player[]>([]);
  const [trophies, setTrophies] = useState<TrophyData[]>([]);
  const [newsSources, setNewsSources] = useState<NewsSourceData[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);
  
  const { formatCurrency } = useCurrency();
  const { toast } = useToast();
  const { settings: leagueSettings, updateSettings: updateLeagueSettings } = useLeagueSettings();
  const { settings: financialSettings } = useFinancialsManager();
  
  const updateChampionship = useCallback((updatedChampionship: Championship) => {
        let finalChampionship = JSON.parse(JSON.stringify(updatedChampionship)) as Championship;
      
        if (finalChampionship.settings.type === 'torneio-extra') {
            const leagueMatches = finalChampionship.matches.filter(m => m.round >= 1 && m.round <= 7);
            const scheduledLeagueGames = finalChampionship.teams.length * 7 / 2;
            const leagueFinished = leagueMatches.length >= scheduledLeagueGames && leagueMatches.every(m => m.status === 'finished');
            const playoffsExist = finalChampionship.matches.some(m => m.round === 8);

            if (leagueFinished && !playoffsExist) {
                const standings = calculateStandings(finalChampionship.teams, leagueMatches, (finalChampionship.settings as any).fase1Tiebreakers, finalChampionship.pointAdjustments);
                const playoffTeams = standings.slice(8, 24).map(s => finalChampionship.teams.find(t => t.id === s.teamId)!);
                
                const pairings: Pairing[] = [];
                for (let i = 0; i < 8; i++) {
                    pairings.push({ teamA: playoffTeams[i], teamB: playoffTeams[15 - i] });
                }

                const gameNumberCounter = { current: finalChampionship.matches.length + 1 };
                const playoffMatches = pairings.flatMap((p, index) => 
                    createKnockoutTie(8, index + 1, p.teamA.id!, p.teamB.id!, finalChampionship.settings, gameNumberCounter, p.teamA.name, p.teamB.name)
                );

                if (playoffMatches.length > 0) {
                    finalChampionship.matches.push(...playoffMatches);
                }
            }
        }
        
        if (finalChampionship.settings.type !== 'pontos-corridos' && finalChampionship.matches.some(m => m.status === 'finished' && !m.group)) {
            finalChampionship = advanceKnockoutStage(finalChampionship);
        }

        const updatedChampionships = championships.map(c => c.id === finalChampionship.id ? finalChampionship : c);
        setChampionships(updatedChampionships);
        dbManager.saveChampionships(updatedChampionships);

    }, [championships]);

  // Data Load from IndexedDB
  useEffect(() => {
    const loadAllData = async () => {
      try {
        const [
          participantsData,
          championshipsData,
          playerPacksData,
          auctionsData,
          transferHistoryData,
          offersData,
          newsData,
          notificationsData,
          draftResultData,
          freeAgentsData,
          auctionPlayersData,
          trophiesData,
          newsSourcesData
        ] = await Promise.all([
          dbManager.getParticipants(),
          dbManager.getChampionships(),
          dbManager.getPlayerPacks(),
          dbManager.getAuctions(),
          dbManager.getTransferHistory(),
          dbManager.getOffers(),
          dbManager.getNews(),
          dbManager.getNotifications(),
          dbManager.getDraftResult(),
          dbManager.getFreeAgents(),
          dbManager.getAuctionPlayers(),
          dbManager.getTrophies(),
          dbManager.getNewsSources(),
        ]);

        setParticipants(participantsData || []);
        setChampionships(championshipsData || []);
        setPlayerPacks(playerPacksData || []);
        setAuctions(auctionsData || []);
        setTransferHistory(transferHistoryData || []);
        setOffers(offersData || []);
        setNews(newsData || []);
        setNotifications(notificationsData || []);
        setDraftResult(draftResultData || { id: 'singleton', packs: [], assignments: {} });
        setFreeAgents(freeAgentsData || []);
        setAllPlayersInAuction(auctionPlayersData || []);
        setTrophies(trophiesData || []);
        setNewsSources(newsSourcesData || []);

      } catch (error) {
        console.error("Failed to load data from IndexedDB", error);
      } finally {
        setIsInitialized(true);
      }
    };

    loadAllData();
  }, []);
  
  const setInitialBudgetsForAll = useCallback((budget: number) => {
    const updatedParticipants = participants.map(p => {
      if (p.status === 'Ativo' && p.teamsInfo[0]) {
        const updatedTeam = { ...p.teamsInfo[0].team, budget: budget };
        const updatedTeamsInfo = [{ ...p.teamsInfo[0], team: updatedTeam }];
        return { ...p, teamsInfo: updatedTeamsInfo };
      }
      return p;
    });
    setParticipants(updatedParticipants);
    dbManager.saveParticipants(updatedParticipants);
  }, [participants]);
  
    const addPlayerPack = useCallback(async (pack: PlayerPack) => {
        const updatedPacks = [...(playerPacks || []), pack];
        setPlayerPacks(updatedPacks);
        await dbManager.savePlayerPacks(updatedPacks);
        
        const playerIdsInPack = new Set(pack.players.map(p => p.id));
        const currentFreeAgents = await dbManager.getFreeAgents();
        const updatedFreeAgents = currentFreeAgents.filter(p => !playerIdsInPack.has(p.id));
        
        setFreeAgents(updatedFreeAgents);
        await dbManager.saveFreeAgents(updatedFreeAgents);

    }, [playerPacks, setFreeAgents]);
  
  const addParticipant = useCallback((data: NewParticipantData) => {
    const pack = playerPacks.find(p => p.id === data.packId);

    if (!pack && data.packId) {
        toast({
            title: "Elenco (Pack) não encontrado",
            description: "Não foi possível encontrar o elenco selecionado. O participante será criado com um elenco vazio.",
            variant: "destructive",
        });
    }
    
    const newTeam: TeamDataWithGroup = {
        id: data.teamId, // Use the provided teamId from CSV, not a new one.
        name: data.teamName,
        abbreviation: data.teamAbbreviation,
        logoUrl: data.teamLogoUrl,
        manager: data.user.username,
        psnId: data.psnId,
        country: data.country,
        status: data.status,
        budget: 50000000,
        players: (pack?.players || []).map(p => ({ ...p, id: crypto.randomUUID() })),
        packId: pack?.id,
        stadiumName: data.stadiumName,
        stadiumCapacity: data.stadiumCapacity,
        stadiumImageUrl: data.stadiumImageUrl,
        uniformHomeUrl: data.uniformHomeUrl,
        uniformAwayUrl: data.uniformAwayUrl,
        uniformThirdUrl: data.uniformThirdUrl,
    };
    
    const newParticipant: Participant = {
        id: data.user.id,
        manager: data.user.username,
        psnId: data.psnId,
        country: data.country,
        status: data.status,
        role: data.user.role,
        teamsInfo: [{
            team: newTeam,
            championships: [],
        }]
    };

    const updatedParticipants = [...participants, newParticipant];
    setParticipants(updatedParticipants);
    dbManager.saveParticipants(updatedParticipants);

}, [participants, playerPacks, toast]);
  
  const updateParticipant = useCallback((participantId: string, updatedData: Partial<Participant>) => {
    const updatedParticipants = participants.map(p => p.id === participantId ? { ...p, ...updatedData } : p);
    dbManager.saveParticipants(updatedParticipants);
    setParticipants(updatedParticipants);
  }, [participants]);

  const deleteParticipant = useCallback(async (participantId: string) => {
    const participantToDelete = participants.find(p => p.id === participantId);
    if (!participantToDelete) return;

    if (participantToDelete.teamsInfo.some(ti => ti.championships.length > 0)) {
        toast({
            title: "Ação Bloqueada",
            description: "Não é possível excluir um participante que está inscrito em um ou mais campeonatos.",
            variant: "destructive",
        });
        return;
    }

    const updatedParticipants = participants.filter(p => p.id !== participantId);
    setParticipants(updatedParticipants);
    await dbManager.saveParticipants(updatedParticipants);

  }, [participants, toast]);
  
  const clearAllParticipants = useCallback(async () => {
    const hasChampionships = participants.some(p => p.teamsInfo.some(ti => ti.championships.length > 0));
    if (hasChampionships) {
        toast({
            title: "Ação Bloqueada",
            description: "Não é possível limpar todos os participantes pois um ou mais estão inscritos em campeonatos. Finalize todos os campeonatos primeiro.",
            variant: "destructive"
        });
        return;
    }
    setParticipants([]);
    await dbManager.saveParticipants([]);
    toast({
        title: "Participantes Limpos!",
        description: "Todos os participantes foram removidos com sucesso.",
    });
  }, [participants, toast]);
  
  useEffect(() => {
    if (!isInitialized) return;
    const handleStorageUpdate = (event: any) => {
        if (event.type === 'message' && event.data && event.data.type === 'free-agents-updated') {
            dbManager.getFreeAgents().then(setFreeAgents);
        }
    };
    const channel = new BroadcastChannel('data-update-channel');
    channel.addEventListener('message', handleStorageUpdate);
    return () => channel.removeEventListener('message', handleStorageUpdate);
  }, [isInitialized]);


  useEffect(() => {
    if (!isInitialized || !leagueSettings.isAuctionOpen) return;

    const pendingAuction = auctions.find(a => a.status === 'pending');
    if (pendingAuction) {
        const updatedAuctions = auctions.map(a => 
            a.id === pendingAuction.id 
                ? { 
                    ...a, 
                    status: 'active',
                    history: [...a.history, {type: 'start', message: `Leilão iniciado! O primeiro jogador é ${allPlayersInAuction.find(p => p.id === a.playerIds[0])?.NOME}.`, timestamp: new Date().toISOString() }]
                  } 
                : a
        );
        setAuctions(updatedAuctions);
        dbManager.saveAuctions(updatedAuctions);
    }
  }, [isInitialized, leagueSettings.isAuctionOpen, auctions, allPlayersInAuction]);
  
  const getTeamById = useCallback((teamId: string): TeamDataWithGroup | null => {
    if (teamId === 'free-agent') {
        return { id: 'free-agent', name: 'Agentes Livres', manager: 'N/A' };
    }
    return participants.flatMap(p => p.teamsInfo.map(ti => ti.team)).find(t => t.id === teamId) || null;
  }, [participants]);

  const addNotification = useCallback((message: string, type: Notification['type'], link?: string) => {
    setNotifications(prev => {
        const newNotification: Notification = {
            id: crypto.randomUUID(),
            timestamp: new Date().toISOString(),
            message,
            type,
            isRead: false,
            link,
        };
        const updatedNotifications = [newNotification, ...prev].slice(0, 50); // Keep last 50
        dbManager.saveNotifications(updatedNotifications);
        return updatedNotifications;
    });
  }, []);

  const updateTeam = useCallback((teamId: string, updatedTeamData: Partial<TeamDataWithGroup>) => {
      const updatedParticipants = participants.map(p => ({
          ...p,
          teamsInfo: p.teamsInfo.map(ti => {
              if (ti.team.id === teamId) {
                  return { ...ti, team: { ...ti.team, ...updatedTeamData } };
              }
              return ti;
          })
      }));
      setParticipants(updatedParticipants);
      dbManager.saveParticipants(updatedParticipants);

      // Also update the team in any active championships
      const updatedChampionships = championships.map(champ => {
          const teamIndex = champ.teams.findIndex(t => t.id === teamId);
          if (teamIndex > -1) {
              const newTeams = [...champ.teams];
              newTeams[teamIndex] = { ...newTeams[teamIndex], ...updatedTeamData };
              return { ...champ, teams: newTeams };
          }
          return champ;
      });
      setChampionships(updatedChampionships);
      dbManager.saveChampionships(updatedChampionships);
  }, [participants, championships]);
  
    const updateTeamUniforms = useCallback((uniformsData: UniformData[]) => {
        const uniformMap = new Map(uniformsData.map(u => [u.id, u]));

        const updateTeamWithUniform = (team: TeamDataWithGroup): TeamDataWithGroup => {
            const uniformInfo = uniformMap.get(team.id!);
            if (uniformInfo) {
                return {
                    ...team,
                    uniformHomeUrl: uniformInfo.uniformHomeUrl || team.uniformHomeUrl,
                    uniformAwayUrl: uniformInfo.uniformAwayUrl || team.uniformAwayUrl,
                    uniformThirdUrl: uniformInfo.uniformThirdUrl || team.uniformThirdUrl,
                };
            }
            return team;
        };

        // Update participants list
        const updatedParticipants = participants.map(p => ({
            ...p,
            teamsInfo: p.teamsInfo.map(ti => ({
                ...ti,
                team: updateTeamWithUniform(ti.team),
            })),
        }));
        setParticipants(updatedParticipants);
        dbManager.saveParticipants(updatedParticipants);
        
        // Update teams within each championship
         const updatedChampionships = championships.map(champ => ({
            ...champ,
            teams: champ.teams.map(teamInChamp => updateTeamWithUniform(teamInChamp)),
        }));
        setChampionships(updatedChampionships);
        dbManager.saveChampionships(updatedChampionships);
    }, [participants, championships]);
    
    const updateTeamStadiums = useCallback((stadiumData: StadiumData[]) => {
        const stadiumMap = new Map(stadiumData.map(s => [s.id, s]));

        const applyStadiumData = (team: TeamDataWithGroup): TeamDataWithGroup => {
            if (!team.id) return team;
            const stadiumInfo = stadiumMap.get(team.id);
            if (stadiumInfo) {
                return {
                    ...team,
                    stadiumName: stadiumInfo.stadiumName,
                    stadiumCapacity: stadiumInfo.capacity,
                    stadiumImageUrl: stadiumInfo.imageUrl,
                };
            }
            return team;
        };

        const updatedParticipants = participants.map(p => ({
            ...p,
            teamsInfo: p.teamsInfo.map(ti => ({
                ...ti,
                team: applyStadiumData(ti.team),
            })),
        }));
        setParticipants(updatedParticipants);
        dbManager.saveParticipants(updatedParticipants);

        const updatedChampionships = championships.map(champ => ({
            ...champ,
            teams: champ.teams.map(t => applyStadiumData(t)),
        }));
        setChampionships(updatedChampionships);
        dbManager.saveChampionships(updatedChampionships);
    }, [participants, championships]);


    const recordInitialPayments = useCallback((championshipId: string, teamId: string) => {
        const champsCopy = JSON.parse(JSON.stringify(championships));
        const champ = champsCopy.find((c: Championship) => c.id === championshipId);
        if (!champ) return;

        const team = champ.teams.find((t: TeamDataWithGroup) => t.id === teamId);
        if (!team) return;
        
        const rules = financialSettings[champ.settings.type as keyof FinancialSettings];
        if (!rules) return;
        
        const paymentAmount = rules.tvCota + rules.sponsorship;
        team.budget = (team.budget || 0) + paymentAmount;
        team.payments = { ...(team.payments || {}), tvCota: true, sponsorship: true };
        
        setChampionships(champsCopy);
        dbManager.saveChampionships(champsCopy);
        
        toast({
            title: "Pagamentos Registrados!",
            description: `A Cota de TV e o Patrocínio foram creditados no orçamento de ${team.name}.`,
        });
    }, [championships, financialSettings, toast]);

    const payAllInitialFees = useCallback(() => {
        const updatedChamps = JSON.parse(JSON.stringify(championships));
        
        updatedChamps.forEach((champ: Championship) => {
            const rules = financialSettings[champ.settings.type as keyof FinancialSettings];
            if (!rules) return;

            champ.teams.forEach((team: TeamDataWithGroup) => {
                let paymentAmount = 0;
                const currentPayments = { ...(team.payments || {}) };

                if (!currentPayments.tvCota) {
                    paymentAmount += rules.tvCota;
                    currentPayments.tvCota = true;
                }
                if (!currentPayments.sponsorship) {
                    paymentAmount += rules.sponsorship;
                    currentPayments.sponsorship = true;
                }

                if (paymentAmount > 0) {
                    team.budget = (team.budget || 0) + paymentAmount;
                    team.payments = currentPayments;
                }
            });
        });
        setChampionships(updatedChamps);
        dbManager.saveChampionships(updatedChamps);
    }, [championships, financialSettings]);

    const deductAllSalaries = useCallback(() => {
        const updatedParticipants = participants.map(p => {
            if (p.status !== 'Ativo' || p.salariesPaid) return p;

            const teamInfo = p.teamsInfo[0];
            if (!teamInfo) return p;

            const salaryTotal = (teamInfo.team.players || []).reduce((acc: number, player: Player) => acc + parseCurrencyUtil(player['SÁLARIO']), 0);
            
            const updatedTeam = {
                ...teamInfo.team,
                budget: (teamInfo.team.budget || 0) - salaryTotal,
            };
            
            const updatedTeamsInfo = [{...teamInfo, team: updatedTeam}];

            return { ...p, teamsInfo: updatedTeamsInfo, salariesPaid: true }; 
        });
        setParticipants(updatedParticipants);
        dbManager.saveParticipants(updatedParticipants);
    }, [participants]);

    const participantPlayerMap = useMemo(() => {
        const map = new Map<string, Player>();
        if (!isInitialized) return map;
        for (const p of participants) {
            for (const ti of p.teamsInfo) {
                for (const player of (ti.team.players || [])) {
                    map.set(player.id, player);
                }
            }
        }
        return map;
    }, [participants, isInitialized]);

    const getPlayerById = useCallback((playerId: string): Player | null => {
        if (!isInitialized) return null;
        if (participantPlayerMap.has(playerId)) {
            return participantPlayerMap.get(playerId)!;
        }
        // Fallback for players not in a team (e.g., auction players)
        const player = allPlayersInAuction.find(p => p.id === playerId);
        return player || null;
    }, [participantPlayerMap, allPlayersInAuction, isInitialized]);
  
  const getParticipantTeamById = useCallback((teamId: string) => {
      return participants.flatMap(p => p.teamsInfo).find(ti => ti.team.id === teamId)?.team;
  }, [participants]);
  
  const clearTransferHistory = useCallback(async () => {
    setTransferHistory([]);
    await dbManager.clearTransferHistory();
  }, []);

    const clearNotifications = useCallback(async () => {
        setNotifications([]);
        await dbManager.clearNotifications();
    }, []);

  const winBid = useCallback((auctionId: string, winningBid: Bid) => {
    const playerToMove = allPlayersInAuction.find(p => p.id === winningBid.playerId);
    const winningTeam = getParticipantTeamById(winningBid.teamId);

    if (!playerToMove || !winningTeam) {
        console.error("Player or winning team not found for bid processing.");
        return;
    }

    const playerToAddToTeam = {
        ...playerToMove,
        id: crypto.randomUUID(),
        'VALOR DE MERCADO': winningBid.amount,
        'SÁLARIO': winningBid.amount * ((financialSettings['pontos-corridos']?.salaryPercentage || 5) / 100)
    };

    updateTeam(winningBid.teamId, {
        budget: (winningTeam.budget || 0) - winningBid.amount,
        players: [...(winningTeam.players || []), playerToAddToTeam]
    });

    const newTransfer: TransferEvent = {
        id: crypto.randomUUID(),
        date: new Date().toISOString(),
        playerName: playerToMove.NOME,
        playerOverall: playerToMove.OVERALL,
        fromTeamName: "Agentes Livres",
        toTeamName: winningTeam.name,
        toTeamLogo: winningTeam.logoUrl,
        fee: winningBid.amount,
        type: 'auction',
    };
    
    const updatedHistory = [newTransfer, ...transferHistory];
    setTransferHistory(updatedHistory);
    dbManager.saveTransferHistory(updatedHistory);

    addNotification(`Leilão: ${winningTeam.name} arrematou ${playerToMove?.NOME} por ${formatCurrency(winningBid.amount)}.`, 'auction', '/leilao');

    const updatedAuctions = auctions.map(auction => {
        if (auction.id !== auctionId) return auction;

        const newHistory = [...auction.history, { type: 'win' as const, message: `${winningTeam.name} arrematou ${playerToMove?.NOME} por ${formatCurrency(winningBid.amount)}.`, timestamp: new Date().toISOString() }];
        
        if (auction.currentPlayerIndex < auction.playerIds.length - 1) {
             const nextPlayer = allPlayersInAuction.find(p => p.id === auction.playerIds[auction.currentPlayerIndex + 1]);
             newHistory.push({ type: 'start', message: `Próximo jogador: ${nextPlayer?.NOME}.`, timestamp: new Date().toISOString() });
             return {
                 ...auction,
                 history: newHistory,
                 currentPlayerIndex: auction.currentPlayerIndex + 1,
                 bids: [],
                 highestBid: null,
                 passes: [],
             };
        } else {
            newHistory.push({ type: 'end', message: "Leilão finalizado.", timestamp: new Date().toISOString() });
            return {
                ...auction,
                status: 'finished' as const,
                history: newHistory
            };
        }
    });

    setAuctions(updatedAuctions);
    dbManager.saveAuctions(updatedAuctions);

}, [updateTeam, allPlayersInAuction, formatCurrency, getParticipantTeamById, transferHistory, financialSettings, auctions, addNotification]);
    
    const passTurn = useCallback((auctionId: string, teamId: string) => {
        setAuctions(prevAuctions => {
            const auctionIndex = prevAuctions.findIndex(a => a.id === auctionId);
            if (auctionIndex === -1) return prevAuctions;
    
            let updatedAuction = { ...prevAuctions[auctionIndex] };
            
            const teamName = participants.flatMap(p => p.teamsInfo).find(ti => ti.team.id === teamId)?.team.name || 'Uma equipe';
    
            if (!updatedAuction.passes.includes(teamId)) {
                updatedAuction.passes = [...updatedAuction.passes, teamId];
            }
    
            updatedAuction.history = [...updatedAuction.history, { type: 'pass' as const, message: `${teamName} passou a vez.`, timestamp: new Date().toISOString() }];
    
            const activeBidders = updatedAuction.turnOrder.filter((id: string) => !updatedAuction.passes.includes(id));
    
            if (activeBidders.length <= 1) {
                if (updatedAuction.highestBid) {
                    winBid(auctionId, updatedAuction.highestBid);
                    // Since winBid will update state, we can return the previous state to avoid double updates.
                    return prevAuctions;
                } else if (updatedAuction.currentPlayerIndex < updatedAuction.playerIds.length - 1) {
                    // Everyone passed, nobody bid, move to next player
                    updatedAuction.currentPlayerIndex++;
                    updatedAuction.passes = [];
                    updatedAuction.bids = [];
                    updatedAuction.highestBid = null;
                    const nextPlayer = allPlayersInAuction.find(p => p.id === updatedAuction.playerIds[updatedAuction.currentPlayerIndex]);
                    updatedAuction.history.push({ type: 'start', message: `Ninguém deu lance. Próximo jogador: ${nextPlayer?.NOME}.`, timestamp: new Date().toISOString() });
                } else {
                    // Everyone passed on the last player
                    updatedAuction.status = 'finished';
                    updatedAuction.history.push({ type: 'end', message: 'Nenhum lance no último jogador. Leilão finalizado.', timestamp: new Date().toISOString() });
                }
            } else {
                 let nextIndex = updatedAuction.currentTurnIndex;
                 let loopGuard = 0;
                 do {
                     nextIndex = (nextIndex + 1) % updatedAuction.turnOrder.length;
                     loopGuard++;
                 } while (updatedAuction.passes.includes(updatedAuction.turnOrder[nextIndex]) && loopGuard < updatedAuction.turnOrder.length * 2);
                 updatedAuction.currentTurnIndex = nextIndex;
            }
            
            const newAuctions = [...prevAuctions];
            newAuctions[auctionIndex] = updatedAuction;
            dbManager.saveAuctions(newAuctions);
            return newAuctions;
        });
    }, [participants, winBid, allPlayersInAuction]);

    const placeBid = useCallback((auctionId: string, teamId: string, amount: number) => {
        let auction = auctions.find((a: Auction) => a.id === auctionId);
        if(!auction) return;
        let updatedAuction = JSON.parse(JSON.stringify(auction));

        const participant = participants.find(p => p.teamsInfo.some(ti => ti.team.id === teamId));
        
        if (!participant) {
            toast({ title: "Erro", description: "Participante não encontrado.", variant: "destructive" });
            return;
        }

        const { finalBalance } = getParticipantFinancialSummaryStandalone(participant, financialSettings, championships, formatCurrency);

        if (finalBalance < amount) {
            toast({title: "Erro", description: "Orçamento insuficiente.", variant: "destructive"});
            return;
        }
        
        const playerInAuction = allPlayersInAuction.find(p => p.id === updatedAuction.playerIds[updatedAuction.currentPlayerIndex]);
        if (!playerInAuction) {
             toast({title: "Erro", description: "Jogador do leilão não encontrado.", variant: "destructive"});
             return;
        }
        
        const baseValue = updatedAuction.initialBids?.[playerInAuction.id] || parseCurrencyUtil(playerInAuction['VALOR DE MERCADO']) || 0;
        const currentHighestBid = updatedAuction.highestBid?.amount || 0;

        let minNextBid: number;
        if (currentHighestBid > 0) {
            const increment = currentHighestBid * (updatedAuction.bidIncrementPercentage / 100);
            const calculatedBid = Math.ceil((currentHighestBid + increment) / 1000) * 1000;
            minNextBid = Math.max(calculatedBid, currentHighestBid + 1000);
        } else {
            minNextBid = baseValue;
        }
        
        if (amount < minNextBid) {
            toast({title: "Erro", description: `O lance deve ser de pelo menos ${formatCurrency(minNextBid)}.`, variant: "destructive"});
            return;
        }

        const newBid: Bid = { playerId: playerInAuction.id, teamId, amount, timestamp: new Date().toISOString() };
        updatedAuction.highestBid = newBid;
        updatedAuction.bids.push(newBid);
        updatedAuction.passes = [];
        updatedAuction.history.push({ type: 'bid', message: `${participant.teamsInfo.find(ti => ti.team.id === teamId)?.team.name} deu um lance de ${formatCurrency(amount)}.`, timestamp: new Date().toISOString() });
        
        let nextIndex = updatedAuction.currentTurnIndex;
        let loopGuard = 0;
        do {
            nextIndex = (nextIndex + 1) % updatedAuction.turnOrder.length;
            loopGuard++;
        } while (updatedAuction.passes.includes(updatedAuction.turnOrder[nextIndex]) && loopGuard < updatedAuction.turnOrder.length * 2);
        
        updatedAuction.currentTurnIndex = nextIndex;

        const updatedAuctions = auctions.map(a => a.id === auctionId ? updatedAuction : a);
        setAuctions(updatedAuctions);
        dbManager.saveAuctions(updatedAuctions);
        
    }, [auctions, participants, toast, formatCurrency, allPlayersInAuction, financialSettings, championships]);


  const getParticipantFinancialSummary = useCallback((participant: any, fs: FinancialSettings) => {
    return getParticipantFinancialSummaryStandalone(participant, fs, championships, formatCurrency);
  }, [championships, formatCurrency]);

  const deletePlayerPack = useCallback((packId: string) => {
    const updatedPacks = (playerPacks || []).filter(p => p.id !== packId);
    setPlayerPacks(updatedPacks);
    dbManager.savePlayerPacks(updatedPacks);
  }, [playerPacks]);

  const updatePlayer = useCallback((updatedPlayer: Player) => {
    // This recalculates the 'BOLA' property based on the new OVERALL value.
    const newOverall = parseInt(updatedPlayer.OVERALL, 10);
    if (!isNaN(newOverall)) {
        updatedPlayer.BOLA = getBall(newOverall);
    }
      
    const updateList = (players: Player[] | undefined) =>
      players?.map(p => (p.id === updatedPlayer.id ? { ...p, ...updatedPlayer } : p));

    const updatedParticipants = participants.map(part => ({
        ...part,
        teamsInfo: part.teamsInfo.map(ti => ({
            ...ti,
            team: { ...ti.team, players: updateList(ti.team.players) },
        })),
    }));
    setParticipants(updatedParticipants);
    dbManager.saveParticipants(updatedParticipants);
    
    const updatedChampionships = championships.map(champ => ({
        ...champ,
        players: Object.fromEntries(
            Object.entries(champ.players).map(([teamId, playerList]) => [
                teamId,
                updateList(playerList) || [],
            ])
        ),
    }));
    setChampionships(updatedChampionships);
    dbManager.saveChampionships(updatedChampionships);
}, [participants, championships]);

  const addChampionship = useCallback(async (data: AddChampionshipData): Promise<string> => {
        let newOrUpdatedTeams = data.teams.map(team => ({
            ...team, 
            id: team.id || crypto.randomUUID(), 
            budget: team.budget || 0,
        }));
        
        const playersForNewChamp: Record<string, Player[]> = {};
        newOrUpdatedTeams.forEach(team => {
            if (data.players[team.id!]) {
                // Ensure each player has a unique ID, even if the source CSV has duplicates.
                playersForNewChamp[team.id!] = data.players[team.id!].map(p => ({...p, id: crypto.randomUUID()}));
            }
        });
        
        let matches: Match[] = [];
        if (data.settings.type === 'torneio-extra') {
            matches = generateUefaLeagueSchedule(newOrUpdatedTeams);
        } else if (data.settings.type === 'pontos-corridos') {
            const singleTurnMatches = generateRoundRobinSchedule(newOrUpdatedTeams);
            if (data.settings.rounds === 'ida-e-volta') {
                const numTeamsWithBye = newOrUpdatedTeams.length % 2 === 0 ? newOrUpdatedTeams.length : newOrUpdatedTeams.length + 1;
                const numRoundsSingleTurn = numTeamsWithBye - 1;

                const returnTurnMatches = singleTurnMatches.map(match => ({
                    ...match,
                    id: crypto.randomUUID(),
                    teamAId: match.teamBId,
                    teamBId: match.teamAId,
                    round: match.round + numRoundsSingleTurn,
                    gameNumber: match.gameNumber + singleTurnMatches.length,
                    matchInTie: 2,
                }));
                singleTurnMatches.forEach(m => m.matchInTie = 1);
                matches = [...singleTurnMatches, ...returnTurnMatches];
            } else {
                matches = singleTurnMatches;
            }
        } else if (data.settings.type === 'mata-mata' && data.initialPairings) {
            const gameNumberCounter = { current: 1 };
            const initialRoundSize = data.initialPairings.length * 2;
            matches = generateKnockoutSchedule(data.initialPairings, data.settings, gameNumberCounter, initialRoundSize);
        } else if (data.settings.type === 'grupos-mata-mata') {
             if (!newOrUpdatedTeams.every(t => t.group) && data.settings.totalGroups === 1) {
                newOrUpdatedTeams = newOrUpdatedTeams.map(t => ({ ...t, group: 'Grupo A' }));
            }
            matches = generateGroupsSchedule(newOrUpdatedTeams, data.settings);
        } else if (data.settings.type === 'chaves-cruzadas') {
            matches = generateCrossedKeysSchedule(newOrUpdatedTeams, data.settings);
        }
        

        const newChampionship: Championship = {
          id: crypto.randomUUID(),
          settings: data.settings,
          teams: newOrUpdatedTeams,
          players: playersForNewChamp,
          matches,
          finished: false,
          pointAdjustments: {},
          knockoutGenerated: false,
        };

        const updatedChampionships = [...championships, newChampionship];
        setChampionships(updatedChampionships);
        await dbManager.saveChampionships(updatedChampionships);
        return newChampionship.id;
  }, [championships]);
  
  const getChampionship = useCallback((id: string) => {
      return championships.find(c => c.id === id);
  }, [championships]);

  const generateKnockoutFromPairings = useCallback((championshipId: string, pairings: Pairing[]) => {
     const champ = championships.find(c => c.id === championshipId);
     if (!champ || (champ.settings.type !== 'grupos-mata-mata' && champ.settings.type !== 'chaves-cruzadas') || champ.knockoutGenerated) return;

    const gameNumberCounter = { current: champ.matches.filter(m => m.group).length + 1 };
    const initialRoundSize = pairings.length * 2;
    const allKnockoutMatches = generateKnockoutSchedule(pairings, champ.settings, gameNumberCounter, initialRoundSize);
    
    if (allKnockoutMatches.length > 0) {
        updateChampionship({
            ...champ,
            matches: [...champ.matches, ...allKnockoutMatches],
            knockoutGenerated: true,
        });
    }
  }, [championships, updateChampionship]);
  
    const generateSinglePotKnockoutDraw = useCallback((championshipId: string, pairings: Pairing[]) => {
        const champ = championships.find(c => c.id === championshipId);
        if (!champ || champ.settings.type !== 'torneio-extra') return;
        
        const gameNumberCounter = { current: (champ.matches.find(m => m.round === 8)?.gameNumber || 112) + 16 };
        const initialRoundSize = 16;
        
        const allKnockoutMatches = generateKnockoutSchedule(pairings, champ.settings, gameNumberCounter, 9);
        
        if (allKnockoutMatches.length > 0) {
            updateChampionship({
                ...champ,
                matches: [...champ.matches, ...allKnockoutMatches],
                knockoutGenerated: true, // Mark as generated
            });
        }
    }, [championships, updateChampionship]);
  
  const applyPointAdjustment = useCallback((championshipId: string, teamId: string, points: number) => {
      const champ = championships.find(c => c.id === championshipId);
      if (champ) {
          const newAdjustments = {
              ...champ.pointAdjustments,
              [teamId]: (champ.pointAdjustments[teamId] || 0) + points
          };
          updateChampionship({ ...champ, pointAdjustments: newAdjustments });
      }
  }, [championships, updateChampionship]);
  
  const simulateMatches = useCallback((champ: Championship, filter: (match: Match) => boolean) => {
      let updatedChamp = { ...champ, matches: [...champ.matches] };

      updatedChamp.matches.forEach((match, index) => {
          if (match.status !== 'scheduled' || !filter(match)) {
              return;
          }
  
          const teamAPlayers = updatedChamp.players[match.teamAId] || [];
          const teamBPlayers = updatedChamp.players[match.teamBId] || [];
    
          if (Math.random() < 0.02) { // W.O. Chance
              const winnerIsA = Math.random() > 0.5;
              updatedChamp.matches[index] = {
                  ...match,
                  scoreA: winnerIsA ? 1 : 0,
                  scoreB: winnerIsA ? 0 : 1,
                  status: 'finished',
                  details: { goals: [], assists: [], cards: [], motm: { playerId: undefined, rating: undefined } }
              };
              return;
          }
    
          let scoreA = Math.floor(Math.random() * 4);
          let scoreB = Math.floor(Math.random() * 4);
          const goals: GoalEvent[] = [];
          const assists: AssistEvent[] = [];
    
          for (let i = 0; i < scoreA; i++) {
              const scorer = teamAPlayers[Math.floor(Math.random() * teamAPlayers.length)];
              if (scorer) {
                  goals.push({ id: crypto.randomUUID(), playerId: scorer.id, teamId: match.teamAId });
                  const potentialAssisters = teamAPlayers.filter(p => p.id !== scorer.id);
                  if (potentialAssisters.length > 0 && Math.random() > 0.3) {
                      const assister = potentialAssisters[Math.floor(Math.random() * potentialAssisters.length)];
                      assists.push({ id: crypto.randomUUID(), playerId: assister.id, teamId: match.teamAId });
                  }
              }
          }
    
          for (let i = 0; i < scoreB; i++) {
              const scorer = teamBPlayers[Math.floor(Math.random() * teamBPlayers.length)];
              if (scorer) {
                  goals.push({ id: crypto.randomUUID(), playerId: scorer.id, teamId: match.teamBId });
                   const potentialAssisters = teamBPlayers.filter(p => p.id !== scorer.id);
                  if (potentialAssisters.length > 0 && Math.random() > 0.3) {
                      const assister = potentialAssisters[Math.floor(Math.random() * potentialAssisters.length)];
                      assists.push({ id: crypto.randomUUID(), playerId: assister.id, teamId: match.teamBId });
                  }
              }
          }
    
          const cards: CardEvent[] = [];
          const numCards = Math.floor(Math.random() * 4);
          const allPlayers = [...teamAPlayers, ...teamBPlayers];
          if (allPlayers.length > 0) {
               for (let i = 0; i < numCards; i++) {
                  const player = allPlayers[Math.floor(Math.random() * allPlayers.length)];
                  const playerTeamId = teamAPlayers.includes(player) ? match.teamAId : match.teamBId;
                  cards.push({
                      id: crypto.randomUUID(),
                      playerId: player.id,
                      teamId: playerTeamId,
                      color: Math.random() > 0.9 ? 'red' : 'yellow',
                      minute: Math.floor(Math.random() * 90) + 1,
                  });
              }
          }
    
          let motm: MotmEvent | undefined = undefined;
          if(allPlayers.length > 0) {
              const winnerId = scoreA > scoreB ? match.teamAId : (scoreB > scoreA ? match.teamBId : null);
              const winnerPlayers = winnerId ? (winnerId === match.teamAId ? teamAPlayers : teamBPlayers) : allPlayers;
              const mvpPlayer = winnerPlayers[Math.floor(Math.random() * winnerPlayers.length)];
              if (mvpPlayer) {
                  motm = {
                      playerId: mvpPlayer.id,
                      rating: parseFloat((Math.random() * (9.5 - 6.0) + 6.0).toFixed(1)),
                  };
              }
          }
          
          let penaltyScoreA: number | undefined;
          let penaltyScoreB: number | undefined;

          if (!match.group && champ.settings.type !== 'pontos-corridos' && scoreA === scoreB) {
              const isSingleLegTie = !champ.matches.find(m => m.tieId === match.tieId && m.matchInTie === 2);
              if (isSingleLegTie || match.matchInTie === 2) {
                  const firstLeg = match.matchInTie === 2 ? champ.matches.find(m => m.tieId === match.tieId && m.matchInTie === 1) : null;
                  const aggScoreA = (firstLeg?.scoreB ?? 0) + scoreA;
                  const aggScoreB = (firstLeg?.scoreA ?? 0) + scoreB;
                  if(aggScoreA === aggScoreB) {
                      penaltyScoreA = Math.floor(Math.random() * 5) + 1;
                      penaltyScoreB = Math.floor(Math.random() * 5);
                      if (penaltyScoreA === penaltyScoreB) penaltyScoreA++;
                  }
              }
          }

          updatedChamp.matches[index] = {
              ...match,
              scoreA, scoreB, penaltyScoreA, penaltyScoreB,
              status: 'finished',
              details: { goals, assists, cards, motm }
          };
      });
    
      updateChampionship(updatedChamp);
    }, [updateChampionship]);

  const simulateLeagueStage = useCallback(async (championshipId: string) => {
    const champ = getChampionship(championshipId);
    if (!champ) return;
    const filter = (match: Match) => match.round >= 1 && match.round <= 7;
    simulateMatches(champ, filter);
  }, [getChampionship, simulateMatches]);

    const simulatePlayoffs = useCallback(async (championshipId: string) => {
        const champ = getChampionship(championshipId);
        if (!champ) return;
        simulateMatches(champ, (match) => match.round === 8);
    }, [getChampionship, simulateMatches]);
    
    const simulateKnockoutStage = useCallback(async (championshipId: string) => {
        let champ = championships.find(c => c.id === championshipId);
        if (!champ) return;
    
        let continueSimulating = true;
        
        while (continueSimulating) {
            const scheduledKnockoutMatches = champ.matches.filter(m => !m.group && m.status === 'scheduled');
            
            if (scheduledKnockoutMatches.length === 0) {
                continueSimulating = false;
                break;
            }
            
            const currentRoundNumber = Math.min(...scheduledKnockoutMatches.map(m => m.round));
            const matchesToSimulate = scheduledKnockoutMatches.filter(m => m.round === currentRoundNumber);
    
            matchesToSimulate.forEach(match => {
                let scoreA = Math.floor(Math.random() * 4);
                let scoreB = Math.floor(Math.random() * 4);
                let penaltyScoreA, penaltyScoreB;
    
                if (scoreA === scoreB) {
                    const isTwoLegged = (match.tieId && champ!.matches.filter(m => m.tieId === match.tieId).length > 1);
                    if (isTwoLegged) {
                        const firstLeg = champ!.matches.find(m => m.tieId === match.tieId && m.matchInTie === 1)!;
                        const aggA = (firstLeg.scoreA ?? 0) + scoreB; // Note the score inversion for away team
                        const aggB = (firstLeg.scoreB ?? 0) + scoreA;
                        if(aggA === aggB) {
                           penaltyScoreA = Math.floor(Math.random() * 5) + 1;
                           penaltyScoreB = Math.floor(Math.random() * 5);
                           if (penaltyScoreA === penaltyScoreB) penaltyScoreA++;
                        }
                    } else { // Single leg tie
                        penaltyScoreA = Math.floor(Math.random() * 5) + 1;
                        penaltyScoreB = Math.floor(Math.random() * 5);
                        if (penaltyScoreA === penaltyScoreB) penaltyScoreA++;
                    }
                }
                
                const matchIndex = champ!.matches.findIndex(m => m.id === match.id);
                champ!.matches[matchIndex] = {
                    ...champ!.matches[matchIndex],
                    scoreA,
                    scoreB,
                    penaltyScoreA,
                    penaltyScoreB,
                    status: 'finished',
                    details: { goals: [], assists: [], cards: [] }
                };
            });
            
            champ = advanceKnockoutStage(champ);
        }
        
        updateChampionship(champ);
    
        toast({ title: `Simulação Concluída!`, description: `Todo o mata-mata foi simulado.`, variant: "default" });
    
    }, [championships, updateChampionship, toast]);
    
    const simulateAllResults = useCallback(async (championshipId: string) => {
        const champ = getChampionship(championshipId);
        if (!champ) return;

        const filter = (match: Match) => !!match.group || champ.settings.type === 'pontos-corridos';
    
        simulateMatches(champ, filter);
    }, [getChampionship, simulateMatches]);

  const deleteChampionship = useCallback(async (id: string) => {
      const updatedChampionships = championships.filter(c => c.id !== id);
      setChampionships(updatedChampionships);
      await dbManager.saveChampionships(updatedChampionships);
      
      const updatedNews = news.filter(n => n.relatedEvent?.championshipId !== id);
      setNews(updatedNews);
      await dbManager.saveNews(updatedNews);

      const updatedNotifications = notifications.filter(n => n.link !== id);
      setNotifications(updatedNotifications);
      await dbManager.saveNotifications(updatedNotifications);

  }, [championships, news, notifications]);
  
    const applyWO = useCallback((championshipId: string, matchId: string, winnerId: string) => {
        const champ = championships.find(c => c.id === championshipId);
        if(!champ) return;
        
        const updatedMatches = champ.matches.map(m => {
            if(m.id === matchId) {
                const isWinnerTeamA = m.teamAId === winnerId;
                return {
                    ...m,
                    status: 'finished' as const,
                    scoreA: isWinnerTeamA ? 1 : 0,
                    scoreB: isWinnerTeamA ? 0 : 1,
                    details: { goals: [], assists: [], cards: [], motm: undefined }
                }
            }
            return m;
        });

        updateChampionship({ ...champ, matches: updatedMatches });
    }, [championships, updateChampionship]);
    
    const finishChampionship = useCallback((championshipId: string) => {
        const champ = championships.find(c => c.id === championshipId);
        if (!champ || champ.finished) return;

        let finalPodium: { [key: number]: string } = {};
        let finalChampionId: string | undefined = undefined;
        let finalMatchDetailsForNews: NewsItem['relatedEvent']['finalMatchDetails'] = undefined;
        const maxRound = champ.matches.reduce((max, m) => Math.max(max, m.round), 0);

        const getHighestOverallPlayer = (teamId: string): { name: string; overall: string; player: Player | null } => {
            const team = champ.teams.find(t => t.id === teamId);
            if (!team || !team.players || team.players.length === 0) {
                return { name: 'N/A', overall: 'N/A', player: null };
            }
            const keyPlayer = team.players.reduce((maxPlayer, currentPlayer) => 
                (parseInt(currentPlayer.OVERALL, 10) > parseInt(maxPlayer.OVERALL, 10)) ? currentPlayer : maxPlayer
            );
            return { name: keyPlayer.NOME, overall: keyPlayer.OVERALL, player: keyPlayer };
        };

        if (champ.settings.type === 'pontos-corridos') {
            const finalStandings = calculateStandings(champ.teams, champ.matches, champ.settings.tiebreakers, champ.pointAdjustments);
            if (finalStandings.length > 0) {
                finalChampionId = finalStandings[0].teamId;
                finalStandings.slice(0, 8).forEach((standing, index) => {
                    finalPodium[index + 1] = standing.teamId;
                });
            }
        } else { // Knockout types
            const finalMatch = champ.matches.find(m => isFinalRound(m.round, champ.settings.type, champ.matches));
            if (finalMatch && finalMatch.status === 'finished') {
                const tieId = finalMatch.tieId!;
                let awayGoalsRule = false;
                if(champ.settings.type === 'mata-mata' && (champ.settings as MataMataChampionshipSettings).knockoutGames === 'ida-e-volta'){
                    awayGoalsRule = (champ.settings as MataMataChampionshipSettings).awayGoals;
                } else if ((champ.settings.type === 'grupos-mata-mata' || champ.settings.type === 'chaves-cruzadas') && (champ.settings as GruposMataMataChampionshipSettings).knockoutStageGames === 'ida-e-volta'){
                    awayGoalsRule = (champ.settings as GruposMataMataChampionshipSettings).knockoutStageTiebreakers === 'sim';
                }

                const { winner, loser } = getKnockoutWinnerAndLoser(tieId, champ.matches, awayGoalsRule);
                if (winner) {
                    finalChampionId = winner;
                    finalPodium[1] = winner;
                }
                if (loser) finalPodium[2] = loser;
                
                const championTeamDetails = getTeamById(winner!);
                const opponentTeamDetails = getTeamById(loser!);

                const finalMatchForNews = champ.matches.find(m => m.tieId === tieId && (m.teamAId === winner || m.teamBId === winner));
                
                if (finalMatchForNews && championTeamDetails && opponentTeamDetails) {
                    const isChampionTeamA = finalMatchForNews.teamAId === winner;
                    finalMatchDetailsForNews = {
                        scoreA: isChampionTeamA ? finalMatchForNews.scoreA! : finalMatchForNews.scoreB!,
                        scoreB: isChampionTeamA ? finalMatchForNews.scoreB! : finalMatchForNews.scoreA!,
                        opponentName: opponentTeamDetails.name,
                        opponentLogo: opponentTeamDetails.logoUrl,
                        championName: championTeamDetails.name,
                        championLogo: championTeamDetails.logoUrl,
                        details: finalMatchForNews.details,
                        championKeyPlayer: getHighestOverallPlayer(championTeamDetails.id!),
                        opponentKeyPlayer: getHighestOverallPlayer(opponentTeamDetails.id!),
                     };
                }
                
                const semiFinalTies = new Set(champ.matches.filter(m => m.round === maxRound / 2).map(m => m.tieId));
                semiFinalTies.forEach(tieId => {
                    if (!tieId) return;
                    const { loser: semiLoserId } = getKnockoutWinnerAndLoser(tieId, champ.matches, awayGoalsRule);
                    if(semiLoserId && semiLoserId !== finalPodium[1] && semiLoserId !== finalPodium[2]) {
                        if(!finalPodium[3]) finalPodium[3] = semiLoserId;
                    }
                });
            }
        }
        
        const updatedChamp = { ...champ, finished: true, championId: finalChampionId, podium: finalPodium };
        updateChampionship(updatedChamp);
        
        const championTeam = champ.teams.find(t => t.id === finalChampionId);
        if(championTeam){
            const champType = champ.settings.type;
            const sourceNameMap: Record<string, string | string[]> = {
                'pontos-corridos': 'SPORTV', 'mata-mata': 'SOFASCORE', 'grupos-mata-mata': 'MARCA',
                'chaves-cruzadas': 'LANCENET', 'torneio-extra': ['ESPN', 'TNT SPORTS'],
            };
            let sourceNames = sourceNameMap[champType] || 'LIGA NEWS';
            if (!Array.isArray(sourceNames)) sourceNames = [sourceNames];
            
            const foundSource = newsSources.find(ns => sourceNames.some(name => ns.name.toUpperCase() === name.toUpperCase()));
            
            const newNewsItem: NewsItem = {
                id: crypto.randomUUID(),
                timestamp: new Date().toISOString(),
                headline: `${championTeam.name} conquista o título de ${champ.settings.name}!`,
                article: `Em uma campanha memorável, a equipe de ${championTeam.manager}, ${championTeam.name}, sagrou-se campeã do torneio, levantando o troféu após uma final emocionante.`,
                source: {
                    name: foundSource?.name || 'Liga News',
                    logo: foundSource?.url || 'https://i.postimg.cc/8s8q5KfP/TM-LOGO.png',
                },
                relatedEvent: {
                    type: 'championship_end',
                    championshipId: champ.id,
                    finalMatchDetails: finalMatchDetailsForNews
                }
            };
            setNews(prev => {
                const updatedNews = [newNewsItem, ...prev].slice(0, 20);
                dbManager.saveNews(updatedNews);
                return updatedNews;
            });
            addNotification(`📰 ${newNewsItem.headline}`, 'news', champ.id);
        }
    }, [championships, updateChampionship, addNotification, newsSources, getTeamById]);
  
    const endSeason = useCallback(async () => {
        const finishedChamps = championships.filter(c => c.finished);
        if (championships.some(c => !c.finished)) {
            toast({
                title: "Ação Bloqueada",
                description: "Ainda existem campeonatos em andamento. Finalize todos antes de encerrar a temporada.",
                variant: "destructive"
            });
            return;
        }

        const updatedParticipants = participants.map(participant => {
            if (participant.status !== 'Ativo' || !participant.teamsInfo.length) {
                return { ...participant, salariesPaid: false };
            }

            let totalBalanceFromCompetitions = 0;
            finishedChamps.forEach(champ => {
                const teamInChamp = champ.teams.find(t => t.manager === participant.manager);
                if (teamInChamp) {
                    const rules = financialSettings[champ.settings.type as keyof FinancialSettings];
                    if (rules) {
                        const statement = calculateFinancialStatement(teamInChamp, champ, rules, formatCurrency);
                        totalBalanceFromCompetitions += statement.balance;
                    }
                }
            });

            const currentTeam = participant.teamsInfo[0].team;
            const updatedTeam = {
                ...currentTeam,
                budget: (currentTeam.budget || 0) + totalBalanceFromCompetitions,
                salariesPaid: false,
                payments: {},
            };

            return {
                ...participant,
                teamsInfo: [{ ...participant.teamsInfo[0], team: updatedTeam }],
                salariesPaid: false,
            };
        });

        setParticipants(updatedParticipants);
        await dbManager.saveParticipants(updatedParticipants);
        
        await dbManager.saveChampionships([]);
        setChampionships([]);
        
        toast({
            title: "Temporada Finalizada!",
            description: "As finanças foram atualizadas e os campeonatos arquivados. Pronto para começar a próxima temporada!",
        });
        
    }, [championships, financialSettings, participants, formatCurrency, toast]);
  
   const buyListedPlayer = useCallback((player: Player, sellingTeamId: string, buyingTeamId: string, transferFee: number) => {
        const resetPlayer = { ...player, id: crypto.randomUUID(), transferStatus: 'UNAVAILABLE', transferValue: undefined, loanFee: undefined, loanInfo: undefined };

        // Update Participants (Main Data Source)
        const updatedParticipants = participants.map(p => {
            let newP = {...p};
            
            // Find selling team and update
            const sellingTeamInfoIndex = newP.teamsInfo.findIndex(ti => ti.team.id === sellingTeamId);
            if(sellingTeamInfoIndex > -1) {
                let team = newP.teamsInfo[sellingTeamInfoIndex].team;
                const playerIndex = (team.players || []).findIndex((p: Player) => p.id === player.id);
                if (playerIndex > -1) {
                    team.players!.splice(playerIndex, 1);
                    team.budget = (team.budget || 0) + transferFee;
                }
            }
            
            // Find buying team and update
            const buyingTeamInfoIndex = newP.teamsInfo.findIndex(ti => ti.team.id === buyingTeamId);
            if(buyingTeamInfoIndex > -1) {
                let team = newP.teamsInfo[buyingTeamInfoIndex].team;
                if(!team.players) team.players = [];
                team.players.push(resetPlayer);
                team.budget = (team.budget || 0) - transferFee;
            }

            return newP;
        });
        setParticipants(updatedParticipants);
        dbManager.saveParticipants(updatedParticipants);


        // Add to history and news
        const sellingTeam = getTeamById(sellingTeamId);
        const buyingTeam = getTeamById(buyingTeamId);
        if (sellingTeam && buyingTeam) {
            const newTransfer: TransferEvent = {
                id: crypto.randomUUID(),
                date: new Date().toISOString(),
                playerName: player.NOME,
                playerOverall: player.OVERALL,
                fromTeamName: sellingTeam.name,
                fromTeamLogo: sellingTeam.logoUrl,
                toTeamName: buyingTeam.name,
                toTeamLogo: buyingTeam.logoUrl,
                fee: transferFee,
                type: player.isFreeAgent ? 'free_agent' : 'transfer',
            };
            const updatedHistory = [newTransfer, ...transferHistory];
            setTransferHistory(updatedHistory);
            dbManager.saveTransferHistory(updatedHistory);
            
            const source = newsSources.find(ns => ns.name.toUpperCase() === "TRANSFERMARKET");

            const newsItem: NewsItem = {
                id: newTransfer.id,
                timestamp: newTransfer.date,
                headline: `${player.NOME} é o novo reforço do ${buyingTeam.name}!`,
                article: `O jogador ${player.NOME} foi transferido do ${sellingTeam.name} para o ${buyingTeam.name} pela quantia de ${formatCurrency(transferFee)}.`,
                source: {
                    name: source?.name || 'TransferMarket',
                    logo: source?.url || 'https://i.postimg.cc/8s8q5KfP/TM-LOGO.png',
                },
                relatedEvent: { type: 'transfer', transferId: newTransfer.id }
            };
            setNews(prev => [newsItem, ...prev].slice(0, 20));
            dbManager.saveNews([newsItem, ...news]);
        }
    }, [participants, getTeamById, formatCurrency, transferHistory, news, newsSources]);
    
    const loanPlayer = useCallback((player: Player, fromTeamId: string, toTeamId: string, loanFee: number) => {
    let playerToMove: Player | undefined;

    const updatedParticipants = participants.map(p => {
         let newP = {...p};
         const fromTeamInfo = newP.teamsInfo.find(ti => ti.team.id === fromTeamId);
         if(fromTeamInfo && fromTeamInfo.team.players) {
             const playerIndex = fromTeamInfo.team.players.findIndex((p: Player) => p.id === player.id);
             if(playerIndex > -1) {
                playerToMove = fromTeamInfo.team.players[playerIndex];
                playerToMove!.STATUS = 'Emprestado'; // Set player status
                playerToMove!.loanInfo = { originalTeamId: fromTeamId };
                fromTeamInfo.team.players.splice(playerIndex, 1);
                fromTeamInfo.team.budget = (fromTeamInfo.team.budget || 0) + loanFee;
             }
         }

         const toTeamInfo = newP.teamsInfo.find(ti => ti.team.id === toTeamId);
         if(toTeamInfo && playerToMove) {
             if(!toTeamInfo.team.players) toTeamInfo.team.players = [];
             toTeamInfo.team.players.push(playerToMove);
             toTeamInfo.team.budget = (toTeamInfo.team.budget || 0) - loanFee;
         }
         return newP;
    });
    setParticipants(updatedParticipants);
    dbManager.saveParticipants(updatedParticipants);

    // Record transfer history
    const fromTeam = getTeamById(fromTeamId);
    const toTeam = getTeamById(toTeamId);
    if (player && fromTeam && toTeam) {
        const newTransfer: TransferEvent = {
            id: crypto.randomUUID(),
            date: new Date().toISOString(),
            playerName: player.NOME,
            playerOverall: player.OVERALL,
            fromTeamName: fromTeam.name,
            fromTeamLogo: fromTeam.logoUrl,
            toTeamName: toTeam.name,
            toTeamLogo: toTeam.logoUrl,
            fee: loanFee,
            type: 'loan',
        };
        const updatedHistory = [newTransfer, ...transferHistory];
        setTransferHistory(updatedHistory);
        dbManager.saveTransferHistory(updatedHistory);
    }
}, [participants, transferHistory, getTeamById]);


     const signFreeAgent = useCallback(async (player: Player, buyingTeamId: string, transferFee: number) => {
        let buyingTeam: TeamDataWithGroup | undefined;
        
        const playerFromDB = await dbManager.getFreeAgent(player.id);
        if(!playerFromDB) return;
        
        await dbManager.deleteFreeAgent(player.id);
        
        const salaryPercentage = (financialSettings?.['pontos-corridos']?.salaryPercentage || 5) / 100;
        
        const finalPlayer: Player = {
            ...player,
            id: crypto.randomUUID(),
            'VALOR DE MERCADO': String(transferFee),
            'SÁLARIO': String(transferFee * salaryPercentage),
             transferStatus: 'UNAVAILABLE', 
             transferValue: undefined,
        };

        const updatedParticipants = participants.map(p => {
            const teamInfo = p.teamsInfo.find(ti => ti.team.id === buyingTeamId);
            if(teamInfo) {
                buyingTeam = teamInfo.team;
                if(!teamInfo.team.players) teamInfo.team.players = [];
                teamInfo.team.players.push(finalPlayer);
                teamInfo.team.budget = (teamInfo.team.budget || 0) - transferFee;
            }
            return p;
        });
        setParticipants(updatedParticipants);
        dbManager.saveParticipants(updatedParticipants);
        
        if (playerFromDB && buyingTeam) {
            const newTransfer: TransferEvent = {
                id: crypto.randomUUID(),
                date: new Date().toISOString(),
                playerName: playerFromDB.NOME,
                playerOverall: playerFromDB.OVERALL,
                fromTeamName: 'Agentes Livres',
                toTeamName: buyingTeam.name,
                toTeamLogo: buyingTeam.logoUrl,
                fee: transferFee,
                type: 'free_agent',
            };
            const updatedHistory = [newTransfer, ...transferHistory];
            setTransferHistory(updatedHistory);
            dbManager.saveTransferHistory(updatedHistory);
        }
    }, [financialSettings, participants, transferHistory, formatCurrency]);

    const endPlayerLoan = useCallback((player: Player, currentTeamId: string) => {
    const originalTeamId = player.loanInfo?.originalTeamId;
    if (!originalTeamId) {
        toast({ title: "Erro", description: "Não foi possível encontrar o time de origem do jogador.", variant: "destructive" });
        return;
    }

    const updatedParticipants = [...participants];
    let playerToMove: Player | null = null;
    let currentTeam: TeamDataWithGroup | null = null;
    let originalTeam: TeamDataWithGroup | null = null;

    // Find and update current team
    for (const p of updatedParticipants) {
        const teamInfo = p.teamsInfo.find((ti: any) => ti.team.id === currentTeamId);
        if (teamInfo) {
            currentTeam = teamInfo.team;
            const playerIndex = (currentTeam.players || []).findIndex((p: Player) => p.id === player.id);
            if (playerIndex > -1) {
                playerToMove = (currentTeam.players as Player[]).splice(playerIndex, 1)[0];
                delete playerToMove!.loanInfo;
                delete playerToMove!.STATUS;
            }
            break;
        }
    }
    
    // Find and update original team
    for (const p of updatedParticipants) {
        const teamInfo = p.teamsInfo.find((ti: any) => ti.team.id === originalTeamId);
        if (teamInfo) {
            originalTeam = teamInfo.team;
            if (playerToMove) {
                if (!originalTeam.players) originalTeam.players = [];
                originalTeam.players.push(playerToMove);
            }
            break;
        }
    }
    
    if (playerToMove && currentTeam && originalTeam) {
        const newTransfer: TransferEvent = {
            id: crypto.randomUUID(),
            date: new Date().toISOString(),
            playerName: playerToMove.NOME,
            playerOverall: player.OVERALL,
            fromTeamName: currentTeam.name,
            fromTeamLogo: currentTeam.logoUrl,
            toTeamName: originalTeam.name,
            toTeamLogo: originalTeam.logoUrl,
            fee: 0,
            type: 'loan_return',
        };
        const updatedHistory = [newTransfer, ...transferHistory];
        setTransferHistory(updatedHistory);
        dbManager.saveTransferHistory(updatedHistory);
    } else {
        console.error("Failed to process loan return. Player, current team, or original team not found.");
        return;
    }

    setParticipants(updatedParticipants);
    dbManager.saveParticipants(updatedParticipants);

}, [participants, toast, transferHistory]);
    
    const releasePlayer = useCallback((player: Player, teamId: string) => {
        let compensation = 0;
        let releasedPlayer: Player | undefined;

        const updatedParticipants = participants.map(p => {
            const teamInfo = p.teamsInfo.find(ti => ti.team.id === teamId);
            if (teamInfo && teamInfo.team.players) {
                const playerIndex = teamInfo.team.players.findIndex((p: Player) => p.id === player.id);
                if (playerIndex > -1) {
                    [releasedPlayer] = teamInfo.team.players.splice(playerIndex, 1);
                    compensation = parseCurrencyUtil(String(releasedPlayer['VALOR DE MERCADO'])) * 0.10;
                    teamInfo.team.budget = (teamInfo.team.budget || 0) + compensation;
                    
                    const playerToMakeFree = { ...releasedPlayer };
                    delete playerToMakeFree.transferStatus;
                    delete playerToMakeFree.loanFee;
                    delete playerToMakeFree.loanInfo;
                    delete playerToMakeFree.STATUS;
                    dbManager.addFreeAgents([playerToMakeFree]);
                }
            }
            return p;
        });
        
        setParticipants(updatedParticipants);
        dbManager.saveParticipants(updatedParticipants);

        if (releasedPlayer) {
            toast({
                title: "Jogador Dispensado!",
                description: `${releasedPlayer.NOME} foi removido do seu elenco e você recebeu ${formatCurrency(compensation)}.`,
            });
            const newTransfer: TransferEvent = {
                id: crypto.randomUUID(),
                date: new Date().toISOString(),
                playerName: releasedPlayer.NOME,
                playerOverall: releasedPlayer.OVERALL,
                fromTeamName: getTeamById(teamId)?.name || 'Desconhecida',
                fromTeamLogo: getTeamById(teamId)?.logoUrl,
                toTeamName: 'Agentes Livres',
                fee: compensation,
                type: 'release',
            };
            const updatedHistory = [newTransfer, ...transferHistory];
            setTransferHistory(updatedHistory);
            dbManager.saveTransferHistory(updatedHistory);
        }
    }, [participants, transferHistory, toast, formatCurrency, getTeamById]);
    
    const releaseAllPlayersFromTeam = useCallback(async (teamId: string) => {
        let totalCompensation = 0;
        let teamName = '';
        const releasedPlayers: Player[] = [];
    
        const updatedParticipants = participants.map(p => {
            const teamInfo = p.teamsInfo.find(ti => ti.team.id === teamId);
            if (teamInfo && teamInfo.team.players) {
                teamName = teamInfo.team.name;
                const playersToRelease = teamInfo.team.players.filter(player => !(player.STATUS === 'Emprestado' && player.loanInfo?.originalTeamId));
                const playersOnLoan = teamInfo.team.players.filter(player => player.STATUS === 'Emprestado' && player.loanInfo?.originalTeamId);

                playersToRelease.forEach(player => {
                    totalCompensation += parseCurrencyUtil(String(player['VALOR DE MERCADO'])) * 0.10;
                    const playerToMakeFree = { ...player };
                    delete playerToMakeFree.transferStatus;
                    delete playerToMakeFree.loanFee;
                    delete playerToMakeFree.loanInfo;
                    delete playerToMakeFree.STATUS;
                    releasedPlayers.push(playerToMakeFree);
                });
                
                teamInfo.team.players = playersOnLoan; // Keep only loaned players
                teamInfo.team.budget = (teamInfo.team.budget || 0) + totalCompensation;
            }
            return p;
        });
    
        if (releasedPlayers.length > 0) {
            const currentFreeAgents = await dbManager.getFreeAgents();
            const combinedFreeAgents = [...currentFreeAgents, ...releasedPlayers];
            await dbManager.saveFreeAgents(combinedFreeAgents);
            
            setParticipants(updatedParticipants);
            await dbManager.saveParticipants(updatedParticipants);
    
            toast({
                title: "Elenco Dispensado!",
                description: `${releasedPlayers.length} jogadores da equipe ${teamName} foram dispensados e o time recebeu ${formatCurrency(totalCompensation)}.`,
            });
        } else {
             toast({
                title: "Nenhum jogador para dispensar",
                description: "O elenco não possui jogadores próprios para serem dispensados.",
                variant: "destructive"
            });
        }
    }, [participants, toast, formatCurrency]);


    const makeOffer = useCallback((offerData: Omit<Offer, 'id' | 'date' | 'status'>) => {
        const newOffer: Offer = {
            id: crypto.randomUUID(),
            date: new Date().toISOString(),
            status: 'pending',
            ...offerData,
        };
        const updatedOffers = [newOffer, ...offers];
        setOffers(updatedOffers);
        dbManager.saveOffers(updatedOffers);

        const toTeamName = getTeamById(offerData.toTeamId)?.name || 'uma equipe';
        addNotification(`Nova proposta enviada para ${toTeamName}.`, 'offer', '/propostas');
    }, [offers, addNotification, getTeamById]);
    
    const respondToOffer = useCallback((offerId: string, response: 'accepted' | 'rejected') => {
        const offer = offers.find(o => o.id === offerId);
        if (!offer) return;
        
        if (response === 'accepted') {
            const fromTeamName = getTeamById(offer.fromTeamId)?.name || 'Uma equipe';
            addNotification(`Proposta de ${fromTeamName} aceita!`, 'offer', '/propostas');

            if (offer.type === 'purchase') {
                const player = getPlayerById(offer.playerId!);
                if (player) {
                    if (offer.fromTeamId === 'free-agent') {
                        signFreeAgent(player, offer.toTeamId, offer.amount!);
                    } else {
                        buyListedPlayer(player, offer.fromTeamId, offer.toTeamId, offer.amount!);
                    }
                }
            } else if (offer.type === 'loan') {
                const player = getPlayerById(offer.playerId!);
                if(player) loanPlayer(player, offer.fromTeamId, offer.toTeamId, offer.amount!);
            } else if (offer.type === 'trade') {
                const fromTeam = getTeamById(offer.fromTeamId);
                const toTeam = getTeamById(offer.toTeamId);
                if (!fromTeam || !toTeam) return;

                // Handle cash
                if(offer.cashOffered || offer.cashRequested) {
                    const updatedParticipants = participants.map(p => {
                        let newP = {...p};
                        const fromTeamInfo = newP.teamsInfo.find(ti => ti.team.id === fromTeam.id);
                        const toTeamInfo = newP.teamsInfo.find(ti => ti.team.id === toTeam.id);
                        if(fromTeamInfo && toTeamInfo) {
                            fromTeamInfo.team.budget = (fromTeamInfo.team.budget || 0) - (offer.cashOffered || 0) + (offer.cashRequested || 0);
                            toTeamInfo.team.budget = (toTeamInfo.team.budget || 0) + (offer.cashOffered || 0) - (offer.cashRequested || 0);
                        }
                        return newP;
                    });
                    setParticipants(updatedParticipants);
                    dbManager.saveParticipants(updatedParticipants);
                }
                
                 // Move players from FROM to TO
                (offer.playersOffered || []).forEach(pId => {
                    const player = getPlayerById(pId);
                    if(player) buyListedPlayer(player, fromTeam.id!, toTeam.id!, 0);
                });

                // Move players from TO to FROM
                 (offer.playersRequested || []).forEach(pId => {
                    const player = getPlayerById(pId);
                    if(player) buyListedPlayer(player, toTeam.id!, fromTeam.id!, 0);
                });
                
                const getPlayerName = (id: string) => getPlayerById(id)?.NOME || '';

                const offeredNames = (offer.playersOffered || []).map(getPlayerName).join(', ');
                const requestedNames = (offer.playersRequested || []).map(getPlayerName).join(', ');
                
                let tradeSummary = [];
                if (offeredNames) tradeSummary.push(`${fromTeam.name} envia: ${offeredNames}`);
                if (requestedNames) tradeSummary.push(`${toTeam.name} envia: ${requestedNames}`);

                const newTransfer: TransferEvent = {
                    id: crypto.randomUUID(),
                    date: new Date().toISOString(),
                    playerName: tradeSummary.join(' | '),
                    playerOverall: '-',
                    fromTeamName: fromTeam.name,
                    fromTeamLogo: fromTeam.logoUrl,
                    toTeamName: toTeam.name,
                    toTeamLogo: toTeam.logoUrl,
                    fee: Math.abs((offer.cashOffered || 0) - (offer.cashRequested || 0)),
                    type: 'trade',
                };
                const updatedHistory = [newTransfer, ...transferHistory];
                setTransferHistory(updatedHistory);
                dbManager.saveTransferHistory(updatedHistory);
            }
        } else { // Rejected
            const fromTeamName = getTeamById(offer.fromTeamId)?.name || 'Uma equipe';
            addNotification(`Sua proposta para ${fromTeamName} foi recusada.`, 'offer', '/propostas');
        }
        
        const updatedOffers = offers.map(o => {
            if(o.id === offerId) {
                return { ...o, status: response };
            }
            // Auto-reject other offers for the same player if this one was accepted
            if (response === 'accepted' && o.playerId && o.playerId === offer.playerId && o.id !== offerId) {
                return { ...o, status: 'rejected' };
            }
            return o;
        });
        setOffers(updatedOffers);
        dbManager.saveOffers(updatedOffers);

    }, [offers, getPlayerById, loanPlayer, transferHistory, participants, getTeamById, addNotification, signFreeAgent, buyListedPlayer]);

    const hallOfFame = useMemo(() => {
        const defaultResult = { name: 'N/A', teamName: '', teamLogo: '', count: 0, score: Infinity, player: null };
        const finishedChampionships = championships.filter(c => c && c.finished);
        if (!isInitialized || finishedChampionships.length === 0) {
            return { topScorer: defaultResult, mvp: defaultResult, topAssister: defaultResult, fairPlay: defaultResult };
        }
        
        const playerHistoryMap = new Map<string, { player: Player; team: TeamDataWithGroup }>();
        finishedChampionships.forEach(champ => {
            for (const teamId in champ.players) {
                const team = champ.teams.find(t => t.id === teamId);
                if (team) {
                    champ.players[teamId].forEach(player => {
                        const historicalPlayerKey = `${player.PESDB_ID || player.id}`;
                        if (!playerHistoryMap.has(historicalPlayerKey)) {
                            playerHistoryMap.set(historicalPlayerKey, { player, team });
                        }
                    });
                }
            }
        });

        const finishedMatches = finishedChampionships.flatMap(c => c.matches.filter(m => m.status === 'finished'));
        if (finishedMatches.length === 0) {
            return { topScorer: defaultResult, mvp: defaultResult, topAssister: defaultResult, fairPlay: defaultResult };
        }

        const goalMap = new Map<string, number>();
        const assistMap = new Map<string, number>();
        const mvpMap = new Map<string, number>();

        finishedMatches.forEach(match => {
            const champ = championships.find(c => c.matches.some(m => m.id === match.id));
            if (!champ) return;

            const processEvent = (playerId: string, type: 'goal' | 'assist' | 'motm') => {
                 const playerInfo = Object.values(champ.players).flat().find(p => p.id === playerId);
                 if (!playerInfo) return;
                 const key = playerInfo.PESDB_ID || playerInfo.id;
                 if (type === 'goal') goalMap.set(key, (goalMap.get(key) || 0) + 1);
                 else if (type === 'assist') assistMap.set(key, (assistMap.get(key) || 0) + 1);
                 else if (type === 'motm') mvpMap.set(key, (mvpMap.get(key) || 0) + 1);
            };

            match.details?.goals.forEach(goal => processEvent(goal.playerId, 'goal'));
            match.details?.assists.forEach(assist => processEvent(assist.playerId, 'assist'));
            if (match.details?.motm?.playerId) {
                processEvent(match.details.motm.playerId, 'motm');
            }
        });
        
        const getPlayerInfoFromHistory = (playerKey: string) => {
            const historicalPlayer = playerHistoryMap.get(playerKey);
            if (!historicalPlayer) return { name: 'N/A', teamName: '', teamLogo: undefined, player: null };

            return { 
                name: historicalPlayer.player.NOME, 
                teamName: historicalPlayer.team.name, 
                teamLogo: historicalPlayer.team.logoUrl, 
                player: historicalPlayer.player 
            };
        };

        const getTopPlayer = (statMap: Map<string, number>) => {
            if (statMap.size === 0) return defaultResult;
            const [id, count] = [...statMap.entries()].reduce((prev, curr) => curr[1] > prev[1] ? curr : prev, ['', 0]);
            return { ...getPlayerInfoFromHistory(id), count };
        };
        
        return {
            topScorer: getTopPlayer(goalMap),
            topAssister: getTopPlayer(assistMap),
            mvp: getTopPlayer(mvpMap),
            fairPlay: defaultResult,
        };
    }, [isInitialized, championships]);



   const coachRanking = useMemo((): CoachRanking[] => {
    if (!isInitialized) return [];
    const coachStats: Record<string, CoachRanking> = {};

    participants.filter(p => p.status === 'Ativo').forEach(p => {
        coachStats[p.manager] = { 
            name: p.manager,
            psnId: p.psnId,
            points: 0,
            played: 0,
            wins: 0, 
            draws: 0, 
            losses: 0,
            championships: 0, 
            titles: [] 
        };
    });

    championships.filter(c => c).forEach(champ => {
        const champWeight = 1; // Placeholder for championship weight

        champ.matches.forEach(match => {
            if (match.status !== 'finished') return;

            const teamA = champ.teams.find(t => t.id === match.teamAId);
            const teamB = champ.teams.find(t => t.id === match.teamBId);

            if (!teamA || !teamB || !coachStats[teamA.manager] || !coachStats[teamB.manager]) return;

            coachStats[teamA.manager].played += 1;
            coachStats[teamB.manager].played += 1;
            
            if (match.scoreA! > match.scoreB!) {
                coachStats[teamA.manager].wins += 1;
                coachStats[teamB.manager].losses += 1;
                coachStats[teamA.manager].points += 3 * champWeight;
            } else if (match.scoreB! > match.scoreA!) {
                coachStats[teamB.manager].wins += 1;
                coachStats[teamA.manager].losses += 1;
                 coachStats[teamB.manager].points += 3 * champWeight;
            } else {
                 coachStats[teamA.manager].draws += 1;
                 coachStats[teamB.manager].draws += 1;
                 coachStats[teamA.manager].points += 1 * champWeight;
                 coachStats[teamB.manager].points += 1 * champWeight;
            }
        });
        
        if (champ.finished && champ.championId) {
            const championTeam = champ.teams.find(t => t.id === champ.championId);
            if (championTeam && coachStats[championTeam.manager]) {
                const champNameBase = champ.settings.name.split(' - ')[0];
                const trophy = trophies.find(t => t.name.toLowerCase() === champNameBase.toLowerCase());
                
                coachStats[championTeam.manager].championships += 1;
                coachStats[championTeam.manager].points += 10 * champWeight; // Bonus for title
                coachStats[championTeam.manager].titles.push({ 
                    id: champ.id, 
                    name: champ.settings.name,
                    trophyId: trophy?.id
                });
            }
        }
    });

    return Object.values(coachStats).sort((a, b) => b.points - a.points);
  }, [championships, participants, isInitialized, trophies]);
  
  const addFreeAgents = useCallback(async (players: Player[]) => {
    await dbManager.saveFreeAgents(players);
    setFreeAgents(players); // Directly update the state
    const channel = new BroadcastChannel('data-update-channel');
    channel.postMessage({ type: 'free-agents-updated' });
    channel.close();
  }, []);

  const clearFreeAgents = useCallback(async () => {
    await dbManager.clearFreeAgents();
    setFreeAgents([]);
  }, []);
  
  const generateDraftPacks = useCallback(async (numPacks: number, baseName: string): Promise<PlayerPack[]> => {
    const allPlayers = await dbManager.getFreeAgents();
    if (!allPlayers || allPlayers.length < 20 * numPacks) {
        throw new Error("Agentes livres insuficientes para gerar a quantidade de packs solicitada.");
    }
    const usedPlayerIds = new Set<string>();

    const getBall = (overall: number): 'Branca' | 'Bronze' | 'Prata' | 'Ouro' | 'Preta' => {
        if (overall <= 69) return 'Branca';
        if (overall <= 74) return 'Bronze';
        if (overall <= 79) return 'Prata';
        if (overall <= 84) return 'Ouro';
        return 'Preta';
    };

    const playersByPos = allPlayers.reduce((acc, p) => {
        const mainPos = p.POS.toUpperCase();
        if (!acc[mainPos]) acc[mainPos] = [];
        acc[mainPos].push(p);
        return acc;
    }, {} as Record<string, Player[]>);

    const positionRequirements = Object.entries({ 'GK': 2, 'CB': 4, 'RB': 2, 'LB': 2, 'DMF': 1, 'CMF': 1, 'RMF': 1, 'LMF': 1, 'AMF': 1, 'RWF': 1, 'LWF': 1, 'SS': 1, 'CF': 2 }).flatMap(([pos, count]) => Array(count).fill(pos));
    const ballRequirements = Object.entries({ 'Branca': 2, 'Bronze': 5, 'Prata': 6, 'Ouro': 6, 'Preta': 1 }).flatMap(([ball, count]) => Array(count).fill(ball));
    
    const newPacks: PlayerPack[] = [];

    for (let i = 0; i < numPacks; i++) {
        const packPlayers: Player[] = [];
        
        let availablePlayers = allPlayers.filter(p => !usedPlayerIds.has(p.id));
        let positionsToFill = [...positionRequirements];
        let ballsToFill = [...ballRequirements];
        
        if (availablePlayers.length < 20) {
            throw new Error(`Não há jogadores livres suficientes para gerar o pack ${i + 1}.`);
        }

        while(packPlayers.length < 20) {
            positionsToFill.sort(() => Math.random() - 0.5);
            ballsToFill.sort(() => Math.random() - 0.5);

            const targetPos = positionsToFill[0];
            const targetBall = ballsToFill[0];

            let potentialPlayers = availablePlayers.filter(p => p.POS.toUpperCase() === targetPos && getBall(parseInt(p.OVERALL, 10)) === targetBall);

            if (potentialPlayers.length === 0) {
                potentialPlayers = availablePlayers.filter(p => p.POS.toUpperCase() === targetPos);
                if (potentialPlayers.length === 0) {
                     potentialPlayers = availablePlayers.filter(p => getBall(parseInt(p.OVERALL, 10)) === targetBall);
                      if (potentialPlayers.length === 0) {
                        potentialPlayers = availablePlayers;
                      }
                }
            }
            
            if (potentialPlayers.length === 0) {
                 throw new Error(`Não foi possível encontrar um jogador para a vaga ${targetPos} com bola ${targetBall} no pack ${i+1}. O draft não pode continuar.`);
            }

            const chosenPlayer = potentialPlayers[Math.floor(Math.random() * potentialPlayers.length)];
            
            packPlayers.push(chosenPlayer);
            usedPlayerIds.add(chosenPlayer.id);
            
            availablePlayers = availablePlayers.filter(p => p.id !== chosenPlayer.id);
            positionsToFill.shift();
            ballsToFill.splice(ballsToFill.findIndex(b => b === getBall(parseInt(chosenPlayer.OVERALL, 10))), 1);
        }
        
        newPacks.push({
            id: crypto.randomUUID(),
            name: `${baseName} ${i + 1}`,
            players: packPlayers.map(p => ({...p, id: crypto.randomUUID()})),
            isDraft: true,
        });
    }

    await dbManager.deleteFreeAgents(Array.from(usedPlayerIds));
    const updatedFreeAgents = await dbManager.getFreeAgents();
    setFreeAgents(updatedFreeAgents);

    setGeneratedPacksForDraft(newPacks);
    return newPacks;
}, [setGeneratedPacksForDraft, setFreeAgents]);


    const startAuction = useCallback(async (playerIds: string[], turnOrder: string[], bidIncrementPercentage: number, initialBids: Record<string, number>) => {
    const allFreeAgents = await dbManager.getFreeAgents();
    const playersToAuction = allFreeAgents.filter(p => playerIds.includes(p.id));
    
    await dbManager.deleteFreeAgents(playerIds);
    await dbManager.addAuctionPlayers(playersToAuction);

    setAllPlayersInAuction(playersToAuction);

    const newAuction: Auction = {
        id: crypto.randomUUID(),
        status: 'pending', // Auction is configured but not yet active
        playerIds,
        turnOrder,
        currentTurnIndex: 0,
        currentPlayerIndex: 0,
        bids: [],
        history: [{ type: 'start', message: `Leilão configurado com ${playerIds.length} jogadores. Aguardando início.`, timestamp: new Date().toISOString() }],
        highestBid: null,
        passes: [],
        bidIncrementPercentage,
        initialBids,
    };
    const updatedAuctions = [...auctions, newAuction];
    setAuctions(updatedAuctions);
    await dbManager.saveAuctions(updatedAuctions);
    addNotification(`Um novo leilão com ${playerIds.length} jogadores foi agendado.`, 'auction', '/leilao');
  }, [auctions, addNotification]);

  const cancelAuction = useCallback(async (auctionId: string): Promise<boolean> => {
    const auctionToCancel = auctions.find(a => a.id === auctionId);
    if (!auctionToCancel) return false;

    // Identify players who have already been successfully auctioned off by checking the history for 'win' events
    const wonPlayerMessages = auctionToCancel.history
      .filter(event => event.type === 'win')
      .map(event => event.message);

    const wonPlayerNames = wonPlayerMessages.map(msg => {
        const match = msg.match(/arrematou (.*) por/);
        return match ? match[1] : null;
    }).filter(Boolean);

    const wonPlayerIds = new Set(
        allPlayersInAuction
            .filter(p => wonPlayerNames.includes(p.NOME))
            .map(p => p.id)
    );
    
    // Determine which players to return to free agency
    const playersToReturnToFA = allPlayersInAuction.filter(p => 
        auctionToCancel.playerIds.includes(p.id) && !wonPlayerIds.has(p.id)
    );

    if (playersToReturnToFA.length > 0) {
      await dbManager.addFreeAgents(playersToReturnToFA);
    }
    
    const auctionPlayerIdsToDelete = auctionToCancel.playerIds;
    await dbManager.deleteAuctionPlayers(auctionPlayerIdsToDelete);

    // Remove the auction itself
    const updatedAuctions = auctions.filter(a => a.id !== auctionId);
    setAuctions(updatedAuctions);
    await dbManager.saveAuctions(updatedAuctions);

    setAllPlayersInAuction(prev => prev.filter(p => !auctionPlayerIdsToDelete.includes(p.id)));
    setFreeAgents(prev => [...prev, ...playersToReturnToFA]);
    
    return true;

}, [auctions, allPlayersInAuction]);


    const assignDraftPacks = useCallback(async (packs: PlayerPack[], activeParticipants: Participant[], assignments: Record<string, string>, commit: boolean) => {
        setAssignmentsForDraft(assignments);
    }, [setAssignmentsForDraft]);

    const resetDraft = useCallback(() => {
        setGeneratedPacksForDraft([]);
        setAssignmentsForDraft({});
    }, [setGeneratedPacksForDraft, setAssignmentsForDraft]);
    
    const confirmAndCommitDraft = useCallback(async () => {
        // Add the new draft packs to the global playerPacks state
        const updatedPlayerPacks = [...playerPacks, ...generatedPacksForDraft];
        setPlayerPacks(updatedPlayerPacks);
        await dbManager.savePlayerPacks(updatedPlayerPacks);
    
        // Save the result of this specific draft
        const result: DraftResult = { id: 'singleton', packs: generatedPacksForDraft, assignments: assignmentsForDraft };
        await dbManager.saveDraftResult(result);
        setDraftResult(result);
        
        // Update participant teams with the new packs
        const updatedParticipants = participants.map(p => {
            const assignedPackId = assignmentsForDraft[p.id];
            if (assignedPackId) {
                const assignedPack = generatedPacksForDraft.find(pack => pack.id === assignedPackId);
                if (assignedPack) {
                    const newTeam = {
                        ...p.teamsInfo[0].team,
                        players: assignedPack.players.map(player => ({ ...player, id: crypto.randomUUID() })),
                        packId: assignedPackId
                    };
                    return { ...p, teamsInfo: [{ ...p.teamsInfo[0], team: newTeam }] };
                }
            }
            return p;
        });
        setParticipants(updatedParticipants);
        await dbManager.saveParticipants(updatedParticipants);
        
        resetDraft();
        toast({ title: 'Draft Confirmado!', description: 'Os novos elencos foram salvos para os participantes.' });
    }, [generatedPacksForDraft, assignmentsForDraft, participants, resetDraft, toast, playerPacks, setPlayerPacks]);
    
    const clearDraftAndReturnPlayers = useCallback(async () => {
        const result = await dbManager.getDraftResult();
        if (!result) return;
        const allDraftedPlayers = result.packs.flatMap(p => {
            // Remove the temporary unique ID before returning to free agents
            return p.players.map(({id, ...rest}) => rest as Player);
        });
        
        const currentFreeAgents = await dbManager.getFreeAgents();
        const combinedFreeAgents = [...currentFreeAgents, ...allDraftedPlayers];
        await dbManager.saveFreeAgents(combinedFreeAgents);
        
        const updatedParticipants = participants.map(p => {
            if(result.assignments[p.id]) {
                const teamInfo = p.teamsInfo[0];
                if (teamInfo) {
                    const newTeam = { ...teamInfo.team, players: [] as Player[] };
                    return { ...p, teamsInfo: [{ ...teamInfo, team: newTeam }]};
                }
            }
            return p;
        });
        setParticipants(updatedParticipants);
        await dbManager.saveParticipants(updatedParticipants);
        
        setDraftResult(null);
        await dbManager.saveDraftResult({id: 'singleton', packs:[], assignments: {}});
        
        const channel = new BroadcastChannel('data-update-channel');
        channel.postMessage({ type: 'free-agents-updated' });
        channel.close();
    }, [participants]);

     const generateUefaKnockoutDraw = useCallback((championshipId: string, pot1: TeamDataWithGroup[], pot2: TeamDataWithGroup[]) => {
        const champ = championships.find(c => c.id === championshipId);
        if (!champ || champ.settings.type !== 'torneio-extra') return;
        
        const shuffledPot2 = [...pot2].sort(() => 0.5 - Math.random());
        const oitavasPairings: Pairing[] = pot1.map((teamA, index) => ({
            teamA,
            teamB: shuffledPot2[index],
        }));

        const gameNumberCounter = { current: 129 };
        
        const initialPairings = oitavasPairings.map(p => ({
            teamA: { id: p.teamA.id!, name: p.teamA.name },
            teamB: { id: p.teamB.id!, name: p.teamB.name }
        }));
        
        const allKnockoutMatches = generateKnockoutSchedule(initialPairings, champ.settings, gameNumberCounter, 9);
        
        if (allKnockoutMatches.length > 0) {
            updateChampionship({
                ...champ,
                matches: [...champ.matches, ...allKnockoutMatches],
                knockoutGenerated: true,
            });
        }
    }, [championships, updateChampionship]);

    const clearCompletedOffers = useCallback((currentUserTeamIds: string[]) => {
      const activeOffers = offers.filter(offer => {
        if (offer.status !== 'pending') {
          return !currentUserTeamIds.some(id => id === offer.fromTeamId || id === offer.toTeamId);
        }
        return true;
      });
      setOffers(activeOffers);
      dbManager.saveOffers(activeOffers);
    }, [offers]);
    
  return {
    championships,
    setChampionships,
    addChampionship,
    getChampionship,
    updateChampionship,
    deleteChampionship,
    applyPointAdjustment,
    simulateAllResults,
    simulateLeagueStage,
    simulatePlayoffs,
    simulateKnockoutStage,
    generateKnockoutFromPairings,
    generateUefaKnockoutDraw,
    generateSinglePotKnockoutDraw,
    applyWO,
    finishChampionship,
    endSeason,
    playerPacks,
    addPlayerPack,
    deletePlayerPack,
    updatePlayer,
    releasePlayer,
    releaseAllPlayersFromTeam,
    endPlayerLoan,
    participants,
    setParticipants,
    addParticipant,
    updateParticipant,
    deleteParticipant,
    clearAllParticipants,
    setInitialBudgetsForAll,
    updateTeam,
    updateTeamUniforms,
    updateTeamStadiums,
    getParticipantFinancialSummary,
    recordInitialPayments,
    payAllInitialFees,
    deductAllSalaries,
    coachRanking,
    getParticipantTeamById,
    getTeamById,
    getPlayerById,
    transferHistory,
    clearTransferHistory,
    offers,
    makeOffer,
    respondToOffer,
    clearCompletedOffers,
    isInitialized,
    auctions,
    startAuction,
    placeBid,
    passTurn,
    cancelAuction,
    freeAgents,
    addFreeAgents,
    clearFreeAgents,
    buyListedPlayer,
    signFreeAgent,
    loanPlayer,
    draftResult,
    hallOfFame,
    generatedPacksForDraft,
    assignmentsForDraft,
    generateDraftPacks,
    assignDraftPacks,
    setAssignmentsForDraft,
    resetDraft,
    confirmAndCommitDraft,
    clearDraftAndReturnPlayers,
    news,
    notifications,
    setNotifications,
    clearNotifications,
  };
};







 


    



