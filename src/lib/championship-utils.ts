
"use client";

import type { TeamData } from "@/components/campeonatos/pontos-corridos-modal";
import type { Match, TeamDataWithGroup } from "@/hooks/use-championships-manager";

export interface Standing {
  teamId: string;
  teamName: string;
  managerName: string;
  logoUrl?: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  pointsAdjusted: number;
  form: ('W' | 'D' | 'L')[];
  group?: string; // Optional group identifier
}

export function calculateStandings(
  teams: TeamDataWithGroup[],
  matches: Match[],
  tiebreakers: string[],
  pointAdjustments: Record<string, number> = {},
  groupName?: string
): Standing[] {
  const standingsMap: Map<string, Standing> = new Map();

  const teamsToProcess = groupName ? teams.filter(t => t.group === groupName) : teams;
  const teamIdsInScope = new Set(teamsToProcess.map(t => t.id));
  
  let matchesToProcess: Match[];

  if (groupName) {
      matchesToProcess = matches.filter(m => {
          const teamAInGroup = teamIdsInScope.has(m.teamAId);
          const teamBInGroup = teamIdsInScope.has(m.teamBId);
          // Standard group match (e.g., Groups+Knockout)
          if (m.group === groupName && teamAInGroup && teamBInGroup) return true;
          // Crossed Keys match (teams are in different groups but the match counts for their respective group tables)
          if (m.group === 'Grupos A vs B' && (teamAInGroup || teamBInGroup)) return true;
          return false;
      });
  } else {
      matchesToProcess = matches;
  }


  teamsToProcess.forEach((team) => {
    if (team.id) {
        const adjustment = pointAdjustments[team.id] || 0;
        standingsMap.set(team.id, {
            teamId: team.id,
            teamName: team.name,
            managerName: team.manager,
            logoUrl: team.logoUrl,
            played: 0,
            wins: 0,
            draws: 0,
            losses: 0,
            goalsFor: 0,
            goalsAgainst: 0,
            goalDifference: 0,
            points: adjustment, // Start with adjustment points
            pointsAdjusted: adjustment,
            form: [],
            group: team.group
        });
    }
  });

  const teamMatchesMap: Record<string, Match[]> = {};
  teamsToProcess.forEach(t => t.id && (teamMatchesMap[t.id] = []));

  matchesToProcess.forEach(match => {
      if (match.status !== "finished") return;
      if (standingsMap.has(match.teamAId)) teamMatchesMap[match.teamAId].push(match);
      if (standingsMap.has(match.teamBId)) teamMatchesMap[match.teamBId].push(match);
  });
  
  for (const teamId in teamMatchesMap) {
      const teamMatches = teamMatchesMap[teamId].sort((a,b) => b.gameNumber - a.gameNumber);
      const standing = standingsMap.get(teamId);
      if(!standing) continue;

      teamMatches.forEach(match => {
          const isTeamA = match.teamAId === teamId;
          const scoreFor = isTeamA ? match.scoreA! : match.scoreB!;
          const scoreAgainst = isTeamA ? match.scoreB! : match.scoreA!;
          
          standing.played++;
          standing.goalsFor += scoreFor;
          standing.goalsAgainst += scoreAgainst;

          if(scoreFor > scoreAgainst) {
              standing.wins++;
              standing.points += 3;
              if (standing.form.length < 5) standing.form.push('W');
          } else if (scoreFor < scoreAgainst) {
              standing.losses++;
              if (standing.form.length < 5) standing.form.push('L');
          } else {
              standing.draws++;
              standing.points += 1;
              if (standing.form.length < 5) standing.form.push('D');
          }
      });
      standing.goalDifference = standing.goalsFor - standing.goalsAgainst;
      standingsMap.set(teamId, standing);
  }


  // TODO: Implement tiebreaker logic based on the `tiebreakers` array
  return Array.from(standingsMap.values()).sort((a, b) => {
    if (a.points !== b.points) return b.points - a.points;
    if (a.wins !== b.wins) return b.wins - a.wins;
    if (a.goalDifference !== b.goalDifference)
      return b.goalDifference - a.goalDifference;
    if (a.goalsFor !== b.goalsFor) return b.goalsFor - a.goalsFor;
    // Add a safe fallback for team names that might be undefined
    return (a.teamName || '').localeCompare(b.teamName || '');
  });
}
