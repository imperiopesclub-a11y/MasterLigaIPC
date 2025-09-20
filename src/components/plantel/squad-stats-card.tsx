
"use client";

import { useMemo } from 'react';
import type { Player, TeamDataWithGroup, CoachRanking } from '@/hooks/use-championships-manager';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Users, BarChart2, ShieldCheck, ListPlus, User, Target, CalendarDays } from 'lucide-react';
import { calculateAge } from '@/lib/utils';

interface SquadStatsCardProps {
    team: TeamDataWithGroup;
    players: Player[];
    coachRanking: CoachRanking[];
}

export default function SquadStatsCard({ team, players, coachRanking }: SquadStatsCardProps) {
    const { teamStrength, positionInfo, averageAge, averageOverall, activePlayerCount } = useMemo(() => {
        const activePlayers = players.filter(p => p['END CLUB'] !== 'FIM DE CARREIRA');
        const strength = activePlayers.reduce((acc, p) => acc + (parseInt(p.OVERALL, 10) || 0), 0);
        
        const coachRankIndex = coachRanking.findIndex(c => c.name === team.manager);

        const totalAge = activePlayers.reduce((acc, p) => {
            const age = calculateAge(p.NASCIMENTO);
            return acc + (age || 0);
        }, 0);
        const avgAge = activePlayers.length > 0 ? (totalAge / activePlayers.length).toFixed(1) : "N/A";

        const avgOverall = activePlayers.length > 0 ? (strength / activePlayers.length).toFixed(1) : "N/A";

        return {
            teamStrength: strength,
            averageAge: avgAge,
            averageOverall: avgOverall,
            activePlayerCount: activePlayers.length,
            positionInfo: {
                rank: coachRankIndex !== -1 ? coachRankIndex + 1 : "N/A",
                points: coachRankIndex !== -1 ? coachRanking[coachRankIndex].points : "N/A",
            }
        };
    }, [team, players, coachRanking]);

    return (
        <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-lg font-medium">Resumo da Equipe</CardTitle>
                <CardDescription>Métricas gerais do time e manager.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-2">
                 <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-center">
                    <div className="flex-1 p-2 rounded-lg bg-muted">
                        <p className="text-xs text-muted-foreground">Pos. Geral</p>
                        <p className="text-lg font-bold">{positionInfo.rank}</p>
                    </div>
                    <div className="flex-1 p-2 rounded-lg bg-muted">
                        <p className="text-xs text-muted-foreground">Pts. Geral</p>
                        <p className="text-lg font-bold">{positionInfo.points}</p>
                    </div>
                     <div className="flex-1 p-2 rounded-lg bg-muted">
                        <p className="text-xs text-muted-foreground">Jogadores</p>
                        <p className="text-lg font-bold flex items-center justify-center gap-1">
                            <ListPlus className="h-4 w-4 text-blue-500"/> {activePlayerCount}
                        </p>
                    </div>
                     <div className="flex-1 p-2 rounded-lg bg-muted">
                        <p className="text-xs text-muted-foreground">Força do Elenco</p>
                        <p className="text-lg font-bold flex items-center justify-center gap-1">
                            <ShieldCheck className="h-4 w-4 text-green-500"/> {teamStrength}
                        </p>
                    </div>
                    <div className="flex-1 p-2 rounded-lg bg-muted">
                        <p className="text-xs text-muted-foreground">Média de Idade</p>
                        <p className="text-lg font-bold flex items-center justify-center gap-1">
                            <CalendarDays className="h-4 w-4 text-orange-500"/> {averageAge}
                        </p>
                    </div>
                     <div className="flex-1 p-2 rounded-lg bg-muted">
                        <p className="text-xs text-muted-foreground">Média de Overall</p>
                        <p className="text-lg font-bold flex items-center justify-center gap-1">
                            <Target className="h-4 w-4 text-red-500"/> {averageOverall}
                        </p>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
