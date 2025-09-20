
"use client";

import React, { useMemo } from 'react';
import { useChampionships } from '@/context/championships-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowRight, Calendar as CalendarIcon, Shield } from 'lucide-react';
import Image from 'next/image';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function UpcomingMatches() {
    const { championships } = useChampionships();

    const upcomingMatches = useMemo(() => {
        return championships
            .filter(c => c)
            .flatMap(c => c.matches.map(m => ({ ...m, championshipName: c.settings.name, teams: c.teams })))
            .filter(m => m.status === 'scheduled')
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
            .slice(0, 10);
    }, [championships]);

    const getTeam = (id: string, teams: any[]) => teams.find(t => t.id === id);

    return (
        <Card className="xl:col-span-1 flex flex-col h-full">
            <CardHeader>
                <CardTitle>Próximos Jogos</CardTitle>
                <CardDescription>
                    As próximas partidas agendadas na liga.
                </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 flex-1">
                {upcomingMatches.length > 0 ? (
                    upcomingMatches.map(match => {
                        const teamA = getTeam(match.teamAId, match.teams);
                        const teamB = getTeam(match.teamBId, match.teams);

                        return (
                            <div key={match.id} className="flex items-center">
                                <div className="flex items-center gap-4">
                                    {teamA?.logoUrl ? <Image src={teamA.logoUrl} alt={teamA.name} width={24} height={24} className="h-6 w-6"/> : <Shield className="h-6 w-6"/>}
                                    <span className="font-semibold">{teamA?.name || 'A definir'}</span>
                                    <span className="text-muted-foreground">vs</span>
                                    <span className="font-semibold">{teamB?.name || 'A definir'}</span>
                                    {teamB?.logoUrl ? <Image src={teamB.logoUrl} alt={teamB.name} width={24} height={24} className="h-6 w-6"/> : <Shield className="h-6 w-6"/>}
                                </div>
                                <div className="ml-auto text-right text-xs">
                                    <p className="font-medium">{match.championshipName}</p>
                                    <p className="text-muted-foreground">{format(new Date(match.date), "dd/MM 'às' HH:mm", { locale: ptBR })}</p>
                                </div>
                            </div>
                        )
                    })
                ) : (
                    <p className="text-sm text-center text-muted-foreground py-8">
                        Nenhuma partida agendada no momento.
                    </p>
                )}
            </CardContent>
        </Card>
    );
}
