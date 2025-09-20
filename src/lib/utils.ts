
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Team, Match, Standing } from "@/lib/initial-data";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function calculateAge(birthdate: string | undefined): number | null {
    if (!birthdate) return null;
    const parts = birthdate.split('/');
    if (parts.length !== 3) return null;
    const [day, month, year] = parts.map(Number);
    if (isNaN(day) || isNaN(month) || isNaN(year)) return null;
    
    const birthDate = new Date(year, month - 1, day);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    return age;
}

export function calculateStandings(
  teams: Team[],
  matches: Match[]
): Standing[] {
  const standingsMap: Map<string, Standing> = new Map();

  teams.forEach((team) => {
    standingsMap.set(team.id, {
      teamId: team.id,
      teamName: team.name,
      played: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
      points: 0,
    });
  });

  matches.forEach((match) => {
    if (
      match.status !== "finished" ||
      match.scoreA === undefined ||
      match.scoreB === undefined
    )
      return;

    const standingA = standingsMap.get(match.teamAId);
    const standingB = standingsMap.get(match.teamBId);

    if (!standingA || !standingB) return;

    // Update stats for Team A
    standingA.played++;
    standingA.goalsFor += match.scoreA;
    standingA.goalsAgainst += match.scoreB;
    standingA.goalDifference = standingA.goalsFor - standingA.goalsAgainst;

    // Update stats for Team B
    standingB.played++;
    standingB.goalsFor += match.scoreB;
    standingB.goalsAgainst += match.scoreA;
    standingB.goalDifference = standingB.goalsFor - standingB.goalsAgainst;

    if (match.scoreA > match.scoreB) {
      standingA.wins++;
      standingA.points += 3;
      standingB.losses++;
    } else if (match.scoreA < match.scoreB) {
      standingB.wins++;
      standingB.points += 3;
      standingA.losses++;
    } else {
      standingA.draws++;
      standingA.points += 1;
      standingB.draws++;
      standingB.points += 1;
    }

    standingsMap.set(match.teamAId, standingA);
    standingsMap.set(match.teamBId, standingB);
  });

  return Array.from(standingsMap.values()).sort((a, b) => {
    if (a.points !== b.points) return b.points - a.points;
    if (a.goalDifference !== b.goalDifference)
      return b.goalDifference - a.goalDifference;
    if (a.goalsFor !== b.goalsFor) return b.goalsFor - a.goalsFor;
    return a.teamName.localeCompare(b.teamName);
  });
}
