"use client";

import type { Team } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Shield } from "lucide-react";

type TeamsListProps = {
  teams: Team[];
};

export default function TeamsList({ teams }: TeamsListProps) {
  if (teams.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-8">
        <p>Nenhuma equipe cadastrada.</p>
        <p className="text-sm">Clique em 'Cadastrar Equipe' para adicionar a primeira.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {teams.map((team) => (
        <Card key={team.id}>
          <CardContent className="flex flex-col items-center justify-center p-6">
            <Shield className="w-10 h-10 text-primary mb-2" />
            <p className="font-medium text-center">{team.name}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
