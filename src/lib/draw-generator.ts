
"use client";

import type { TeamDataWithGroup, Match } from '@/hooks/use-championships-manager';
import { calculateStandings } from './championship-utils';

// Calendário fixo e exato de confrontos baseado na imagem fornecida.
const predefinedSchedule: { team1: string; team2: string; round: number }[] = [
  // Rodada 1
  { team1: "A1", team2: "A8", round: 1 }, { team1: "A2", team2: "A7", round: 1 }, { team1: "A3", team2: "A6", round: 1 }, { team1: "A4", team2: "A5", round: 1 },
  { team1: "B1", team2: "B8", round: 1 }, { team1: "B2", team2: "B7", round: 1 }, { team1: "B3", team2: "B6", round: 1 }, { team1: "B4", team2: "B5", round: 1 },
  { team1: "C1", team2: "C8", round: 1 }, { team1: "C2", team2: "C7", round: 1 }, { team1: "C3", team2: "C6", round: 1 }, { team1: "C4", team2: "C5", round: 1 },
  { team1: "D1", team2: "D8", round: 1 }, { team1: "D2", team2: "D7", round: 1 }, { team1: "D3", team2: "D6", round: 1 }, { team1: "D4", team2: "D5", round: 1 },

  // Rodada 2
  { team1: "A8", team2: "B8", round: 2 }, { team1: "A7", team2: "B7", round: 2 }, { team1: "A6", team2: "B6", round: 2 }, { team1: "A5", team2: "B5", round: 2 },
  { team1: "B4", team2: "A4", round: 2 }, { team1: "B3", team2: "A3", round: 2 }, { team1: "B2", team2: "A2", round: 2 }, { team1: "B1", team2: "A1", round: 2 },
  { team1: "C8", team2: "D8", round: 2 }, { team1: "C7", team2: "D7", round: 2 }, { team1: "C6", team2: "D6", round: 2 }, { team1: "C5", team2: "D5", round: 2 },
  { team1: "D4", team2: "C4", round: 2 }, { team1: "D3", team2: "C3", round: 2 }, { team1: "D2", team2: "C2", round: 2 }, { team1: "D1", team2: "C1", round: 2 },

  // Rodada 3
  { team1: "A1", team2: "B1", round: 3 }, { team1: "A2", team2: "B2", round: 3 }, { team1: "A3", team2: "B3", round: 3 }, { team1: "A4", team2: "B4", round: 3 },
  { team1: "B5", team2: "A5", round: 3 }, { team1: "B6", team2: "A6", round: 3 }, { team1: "B7", team2: "A7", round: 3 }, { team1: "B8", team2: "A8", round: 3 },
  { team1: "C1", team2: "D1", round: 3 }, { team1: "C2", team2: "D2", round: 3 }, { team1: "C3", team2: "D3", round: 3 }, { team1: "C4", team2: "D4", round: 3 },
  { team1: "D5", team2: "C5", round: 3 }, { team1: "D6", team2: "C6", round: 3 }, { team1: "D7", team2: "C7", round: 3 }, { team1: "D8", team2: "C8", round: 3 },

  // Rodada 4
  { team1: "C8", team2: "A1", round: 4 }, { team1: "C7", team2: "A2", round: 4 }, { team1: "C6", team2: "A3", round: 4 }, { team1: "C5", team2: "A4", round: 4 },
  { team1: "A5", team2: "C4", round: 4 }, { team1: "A6", team2: "C3", round: 4 }, { team1: "A7", team2: "C2", round: 4 }, { team1: "A8", team2: "C1", round: 4 },
  { team1: "D8", team2: "B1", round: 4 }, { team1: "D7", team2: "B2", round: 4 }, { team1: "D6", team2: "B3", round: 4 }, { team1: "D5", team2: "B4", round: 4 },
  { team1: "B5", team2: "D4", round: 4 }, { team1: "B6", team2: "D3", round: 4 }, { team1: "B7", team2: "D2", round: 4 }, { team1: "B8", team2: "D1", round: 4 },

  // Rodada 5
  { team1: "A1", team2: "C1", round: 5 }, { team1: "A2", team2: "C2", round: 5 }, { team1: "A3", team2: "C3", round: 5 }, { team1: "A4", team2: "C4", round: 5 },
  { team1: "C5", team2: "A5", round: 5 }, { team1: "C6", team2: "A6", round: 5 }, { team1: "C7", team2: "A7", round: 5 }, { team1: "C8", team2: "A8", round: 5 },
  { team1: "B1", team2: "D1", round: 5 }, { team1: "B2", team2: "D2", round: 5 }, { team1: "B3", team2: "D3", round: 5 }, { team1: "B4", team2: "D4", round: 5 },
  { team1: "D5", team2: "B5", round: 5 }, { team1: "D6", team2: "B6", round: 5 }, { team1: "D7", team2: "B7", round: 5 }, { team1: "D8", team2: "B8", round: 5 },

  // Rodada 6
  { team1: "D8", team2: "A1", round: 6 }, { team1: "D7", team2: "A2", round: 6 }, { team1: "D6", team2: "A3", round: 6 }, { team1: "D5", team2: "A4", round: 6 },
  { team1: "A5", team2: "D4", round: 6 }, { team1: "A6", team2: "D3", round: 6 }, { team1: "A7", team2: "D2", round: 6 }, { team1: "A8", team2: "D1", round: 6 },
  { team1: "C8", team2: "B1", round: 6 }, { team1: "C7", team2: "B2", round: 6 }, { team1: "C6", team2: "B3", round: 6 }, { team1: "C5", team2: "B4", round: 6 },
  { team1: "B5", team2: "C4", round: 6 }, { team1: "B6", team2: "C3", round: 6 }, { team1: "B7", team2: "C2", round: 6 }, { team1: "B8", team2: "C1", round: 6 },

  // Rodada 7
  { team1: "A1", team2: "D1", round: 7 }, { team1: "A2", team2: "D2", round: 7 }, { team1: "A3", team2: "D3", round: 7 }, { team1: "A4", team2: "D4", round: 7 },
  { team1: "D5", team2: "A5", round: 7 }, { team1: "D6", team2: "A6", round: 7 }, { team1: "D7", team2: "A7", round: 7 }, { team1: "D8", team2: "A8", round: 7 },
  { team1: "B1", team2: "C1", round: 7 }, { team1: "B2", team2: "C2", round: 7 }, { team1: "B3", team2: "C3", round: 7 }, { team1: "B4", team2: "C4", round: 7 },
  { team1: "C5", team2: "B5", round: 7 }, { team1: "C6", team2: "B6", round: 7 }, { team1: "C7", team2: "B7", round: 7 }, { team1: "C8", team2: "B8", round: 7 },
];


export const generateUefaLeagueSchedule = (teams: TeamDataWithGroup[]): Match[] => {
    const teamMap = new Map<string, TeamDataWithGroup>();
    teams.forEach(team => {
        if (team.abbreviation) {
            teamMap.set(team.abbreviation, team);
        }
    });

    if (teamMap.size !== 32) {
        console.error(`Expected 32 teams with abbreviations, but found ${teamMap.size}. Aborting schedule generation.`);
        return [];
    }

    const matches: Match[] = [];
    let gameNumber = 1;
    const now = new Date();

    predefinedSchedule.forEach(scheduleItem => {
        const team1 = teamMap.get(scheduleItem.team1);
        const team2 = teamMap.get(scheduleItem.team2);

        if (!team1 || !team2) {
            console.warn(`Teams not found for match: ${scheduleItem.team1} vs ${scheduleItem.team2} in round ${scheduleItem.round}`);
            return;
        }

        matches.push({
            id: crypto.randomUUID(),
            round: scheduleItem.round,
            matchInRound: (matches.filter(m => m.round === scheduleItem.round).length) + 1,
            teamAId: team1.id!,
            teamBId: team2.id!,
            status: "scheduled",
            details: { goals: [], assists: [], cards: [] },
            gameNumber: gameNumber++,
            date: new Date(now.getTime() + (scheduleItem.round - 1) * 7 * 24 * 60 * 60 * 1000).toISOString(),
        });
    });

    return matches;
};

// Helper function to calculate standings just for playoff qualification
const calculateStandingsForPlayoffs = (teams: TeamDataWithGroup[], matches: Match[]) => {
    const standingsMap = new Map<string, any>();
    teams.forEach(team => {
        standingsMap.set(team.id!, { teamId: team.id, points: 0, wins: 0, goalDifference: 0, goalsFor: 0 });
    });

    matches.forEach(match => {
        if(match.round > 8) return; 
        const standingA = standingsMap.get(match.teamAId);
        const standingB = standingsMap.get(match.teamBId);
        if (!standingA || !standingB || match.scoreA === undefined || match.scoreB === undefined) return;
        
        standingA.goalsFor += match.scoreA;
        standingA.goalDifference += match.scoreA - match.scoreB;
        standingB.goalsFor += match.scoreB;
        standingB.goalDifference += match.scoreB - match.scoreA;
        
        if (match.scoreA > match.scoreB) { standingA.points += 3; standingA.wins++; }
        else if (match.scoreB > match.scoreA) { standingB.points += 3; standingB.wins++; }
        else { standingA.points++; standingB.points++; }
    });

    return Array.from(standingsMap.values()).sort((a, b) => {
        if (a.points !== b.points) return b.points - a.points;
        if (a.wins !== b.wins) return b.wins - a.wins;
        if (a.goalDifference !== b.goalDifference) return b.goalDifference - a.goalDifference;
        if (a.goalsFor !== b.goalsFor) return b.goalsFor - a.goalsFor;
        return 0; // No secondary tiebreaker for simplicity here
    });
}
