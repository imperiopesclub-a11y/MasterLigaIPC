
"use client";

import type { Match, Team } from "@/lib/initial-data";
import { Card, CardContent } from "@/components/ui/card";
import RecordResultDialog from "./record-result-dialog";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type MatchesListProps = {
  matches: Match[];
  teams: Team[];
  mode: "upcoming" | "finished";
  onRecordResult?: (matchId: string, scoreA: number, scoreB: number) => void;
};

export default function MatchesList({
  matches,
  teams,
  mode,
  onRecordResult,
}: MatchesListProps) {
  const getTeamName = (teamId: string) => {
    return teams.find((t) => t.id === teamId)?.name || "Equipe Desconhecida";
  };

  if (matches.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-8">
        <p>Nenhuma partida encontrada.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {matches.map((match) => {
        const teamA = getTeamName(match.teamAId);
        const teamB = getTeamName(match.teamBId);
        return (
          <Card key={match.id} className="w-full">
            <CardContent className="flex items-center justify-between p-4">
              <div className="flex-1 text-sm">
                <p className="font-medium text-center">
                  {teamA}{" "}
                  {mode === "finished" && (
                    <span className="text-lg font-bold text-primary mx-2">
                      {match.scoreA}
                    </span>
                  )}
                  <span className="text-muted-foreground mx-1">vs</span>
                  {mode === "finished" && (
                    <span className="text-lg font-bold text-primary mx-2">
                      {match.scoreB}
                    </span>
                  )}
                  {" "}{teamB}
                </p>
                <p className="text-xs text-muted-foreground text-center mt-1">
                  {format(new Date(match.date), "PPP 'às' HH:mm", {
                    locale: ptBR,
                  })}
                </p>
              </div>
              {mode === "upcoming" && onRecordResult && (
                <RecordResultDialog match={match} teams={teams} onRecordResult={onRecordResult} />
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
