
"use client";

import type { Standing } from "@/lib/initial-data";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Trophy } from "lucide-react";

type StandingsTableProps = {
  standings: Standing[];
};

export default function StandingsTable({ standings }: StandingsTableProps) {
  if (standings.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-8">
        <p>Nenhuma equipe cadastrada para exibir a classificação.</p>
        <p className="text-sm">Vá para a aba 'Equipes' para começar.</p>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[50px] text-center">Pos</TableHead>
          <TableHead>Equipe</TableHead>
          <TableHead className="text-center">P</TableHead>
          <TableHead className="text-center">J</TableHead>
          <TableHead className="text-center">V</TableHead>
          <TableHead className="text-center">E</TableHead>
          <TableHead className="text-center">D</TableHead>
          <TableHead className="text-center">GP</TableHead>
          <TableHead className="text-center">GC</TableHead>
          <TableHead className="text-center">SG</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {standings.map((s, index) => (
          <TableRow key={s.teamId}>
            <TableCell className="font-medium text-center">
              <div className="flex items-center justify-center">
                {index < 3 && <Trophy className={`w-4 h-4 mr-2 ${
                  index === 0 ? 'text-yellow-500' :
                  index === 1 ? 'text-gray-400' :
                  'text-yellow-700'
                }`} />}
                {index + 1}
              </div>
            </TableCell>
            <TableCell className="font-medium">{s.teamName}</TableCell>
            <TableCell className="font-bold text-center">{s.points}</TableCell>
            <TableCell className="text-center">{s.played}</TableCell>
            <TableCell className="text-center">{s.wins}</TableCell>
            <TableCell className="text-center">{s.draws}</TableCell>
            <TableCell className="text-center">{s.losses}</TableCell>
            <TableCell className="text-center">{s.goalsFor}</TableCell>
            <TableCell className="text-center">{s.goalsAgainst}</TableCell>
            <TableCell className="text-center">{s.goalDifference}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
