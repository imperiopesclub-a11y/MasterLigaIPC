
"use client";

import React, { useMemo } from 'react';
import { useChampionships } from '@/context/championships-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Trophy, Goal, Scale, Swords } from 'lucide-react';

export default function LeagueStats() {
    const { championships } = useChampionships();

    const stats = useMemo(() => {
        const validChampionships = championships.filter(c => c); // Filter out null/undefined entries
        const activeChampionships = validChampionships.filter(c => !c.finished).length;
        const finishedMatches = validChampionships.flatMap(c => c.matches).filter(m => m.status === 'finished');
        const totalGoals = finishedMatches.reduce((acc, m) => acc + (m.scoreA || 0) + (m.scoreB || 0), 0);
        const avgGoals = finishedMatches.length > 0 ? (totalGoals / finishedMatches.length).toFixed(2) : '0.00';

        return {
            activeChampionships,
            totalMatches: finishedMatches.length,
            totalGoals,
            avgGoals,
        };
    }, [championships]);

    return (
        <>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Campeonatos Ativos</CardTitle>
                    <Trophy className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{stats.activeChampionships}</div>
                    <p className="text-xs text-muted-foreground">Competições em andamento</p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Partidas Realizadas</CardTitle>
                    <Swords className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{stats.totalMatches}</div>
                    <p className="text-xs text-muted-foreground">Jogos finalizados na liga</p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total de Gols</CardTitle>
                    <Goal className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{stats.totalGoals}</div>
                    <p className="text-xs text-muted-foreground">Gols marcados em todas as partidas</p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Média de Gols</CardTitle>
                    <Scale className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{stats.avgGoals}</div>
                    <p className="text-xs text-muted-foreground">Média de gols por partida</p>
                </CardContent>
            </Card>
        </>
    );
}
