
"use client";

import React, { useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { History } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Match, TeamDataWithGroup, Championship } from '@/hooks/use-championships-manager';
import Image from 'next/image';
import { Shield } from 'lucide-react';

interface PastMatchesProps {
    team: TeamDataWithGroup;
    championships: Championship[];
}

interface ProcessedMatch {
    id: string;
    opponent: TeamDataWithGroup;
    score: string;
    isWin: boolean;
    isDraw: boolean;
    championshipName: string;
    isHome: boolean;
}

export default function PastMatches({ team, championships }: PastMatchesProps) {
    const pastMatches = useMemo((): ProcessedMatch[] => {
        const allMatches = championships.flatMap(c => 
            c.matches.map(m => ({...m, championshipName: c.settings.name, teams: c.teams}))
        );

        return allMatches
            .filter(m => m.status === 'finished' && (m.teamAId === team.id || m.teamBId === team.id))
            .sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime())
            .slice(0, 5)
            .map(m => {
                const isHome = m.teamAId === team.id;
                const opponentId = isHome ? m.teamBId : m.teamAId;
                const opponent = m.teams.find(t => t.id === opponentId);
                const scoreA = m.scoreA ?? 0;
                const scoreB = m.scoreB ?? 0;
                
                const score = isHome ? `${scoreA} - ${scoreB}` : `${scoreB} - ${scoreA}`;
                const isWin = (isHome && scoreA > scoreB) || (!isHome && scoreB > scoreA);
                const isDraw = scoreA === scoreB;

                return {
                    id: m.id,
                    opponent: opponent!,
                    score,
                    isWin,
                    isDraw,
                    championshipName: m.championshipName,
                    isHome
                };
            });
    }, [championships, team.id]);

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><History/> Últimos Jogos</CardTitle>
                <CardDescription>Os 5 resultados mais recentes da equipe.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                    {pastMatches.length > 0 ? (
                        pastMatches.map(match => (
                            <Card key={match.id} className="p-3 text-center bg-muted/50">
                                <div className="flex flex-col items-center gap-2">
                                    {match.opponent.logoUrl ? (
                                        <Image src={match.opponent.logoUrl} alt={match.opponent.name} width={40} height={40} className="object-contain h-10"/>
                                    ) : (
                                        <Shield className="h-10 w-10 text-muted-foreground"/>
                                    )}
                                    <p className="font-semibold text-sm truncate">{match.opponent.name} <span className="text-muted-foreground text-xs">({match.isHome ? 'C' : 'F'})</span></p>
                                    <p className={cn(
                                        "font-bold text-lg",
                                        match.isWin && "text-green-500",
                                        match.isDraw && "text-gray-500",
                                        !match.isWin && !match.isDraw && "text-red-500"
                                    )}>{match.score}</p>
                                    <p className="text-xs text-muted-foreground truncate">{match.championshipName}</p>
                                </div>
                            </Card>
                        ))
                    ) : (
                         <div className="col-span-full text-center text-muted-foreground py-8">
                            Nenhuma partida finalizada encontrada.
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
