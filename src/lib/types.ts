// src/lib/types.ts

export interface Pot {
    pot: number;
    teams: string[];
}

export interface GenerateTournamentDrawInput {
    teamsByPot: Pot[];
}

export interface Match {
    homeTeam: string;
    awayTeam: string;
    game: number;
}

export interface Round {
    round: number;
    matches: Match[];
}

export interface TournamentDraw {
    rounds: Round[];
}

export interface TeamSchedule {
  team: string;
  matches: { opponent: string; location: 'home' | 'away' }[];
}
