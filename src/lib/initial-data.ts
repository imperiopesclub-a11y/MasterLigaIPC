

export interface Team {
  id: string;
  name: string;
}

export interface Match {
  id: string;
  date: string;
  teamAId: string;
  teamBId: string;
  scoreA?: number;
  scoreB?: number;
  status: "scheduled" | "finished";
}

export interface Standing {
  teamId: string;
  teamName: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}


export const initialTeams: Team[] = [
  { id: "1", name: "Corinthians" },
  { id: "2", name: "Palmeiras" },
  { id: "3", name: "São Paulo" },
  { id: "4", name: "Santos" },
  { id: "5", name: "Flamengo" },
  { id: "6", name: "Vasco da Gama" },
];

export const initialMatches: Match[] = [
  {
    id: "1",
    date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    teamAId: "1",
    teamBId: "2",
    scoreA: 2,
    scoreB: 2,
    status: "finished",
  },
  {
    id: "2",
    date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    teamAId: "3",
    teamBId: "4",
    scoreA: 1,
    scoreB: 0,
    status: "finished",
  },
  {
    id: "3",
    date: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
    teamAId: "1",
    teamBId: "3",
    status: "scheduled",
  },
  {
    id: "4",
    date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    teamAId: "5",
    teamBId: "6",
    status: "scheduled",
  },
   {
    id: "5",
    date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    teamAId: "5",
    teamBId: "1",
    scoreA: 3,
    scoreB: 1,
    status: "finished",
  },
];
