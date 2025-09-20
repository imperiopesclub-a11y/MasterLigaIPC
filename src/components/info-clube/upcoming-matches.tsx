
"use client";

import React, { useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar } from 'lucide-react';
import { formatDistanceToNowStrict } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { Match, TeamDataWithGroup, Championship } from '@/hooks/use-championships-manager';
import Image from 'next/image';
import { Shield } from 'lucide-react';

interface UpcomingMatchesProps {
    team: TeamDataWithGroup;
    championships: Championship[];
}

interface ProcessedMatch {
    id: string;
    opponent: TeamDataWithGroup;
    timeUntil: string;
    championshipName: string;
    isHome: boolean;
}

export default function UpcomingMatches({ team, championships }: UpcomingMatchesProps) {
    const upcomingMatches = useMemo((): ProcessedMatch[] => {
         const allMatches = championships.flatMap(c => 
            c.matches.map(m => ({...m, championshipName: c.settings.name, teams: c.teams}))
        );

        return allMatches
            .filter(m => m.status === 'scheduled' && (m.teamAId === team.id || m.teamBId === team.id))
            .sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime())
            .slice(0, 5)
            .map(m => {
                const isHome = m.teamAId === team.id;
                const opponentId = isHome ? m.teamBId : m.teamAId;
                const opponent = m.teams.find(t => t.id === opponentId);
                const timeUntil = formatDistanceToNowStrict(new Date(m.date), { addSuffix: true, locale: ptBR });
                
                return {
                    id: m.id,
                    opponent: opponent!,
                    timeUntil,
                    championshipName: m.championshipName,
                    isHome
                };
            });
    }, [championships, team.id]);

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Calendar/> Próximos Jogos</CardTitle>
                <CardDescription>As 5 próximas partidas agendadas para a equipe.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                     {upcomingMatches.length > 0 ? (
                        upcomingMatches.map(match => (
                            <Card key={match.id} className="p-3 text-center bg-muted/50">
                                <div className="flex flex-col items-center gap-2">
                                    {match.opponent.logoUrl ? (
                                        <Image src={match.opponent.logoUrl} alt={match.opponent.name} width={40} height={40} className="object-contain h-10"/>
                                    ) : (
                                        <Shield className="h-10 w-10 text-muted-foreground"/>
                                    )}
                                    <p className="font-semibold text-sm truncate">{match.opponent.name} <span className="text-muted-foreground text-xs">({match.isHome ? 'C' : 'F'})</span></p>
                                    <p className="font-bold text-lg">{match.timeUntil}</p>
                                    <p className="text-xs text-muted-foreground truncate">{match.championshipName}</p>
                                </div>
                            </Card>
                        ))
                    ) : (
                         <div className="col-span-full text-center text-muted-foreground py-8">
                            Nenhuma partida agendada encontrada.
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
