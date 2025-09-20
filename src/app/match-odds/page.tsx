
"use client";

import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { Home, ChevronRight, Scale, Users, History, Percent } from 'lucide-react';
import HeaderProfileMenu from '@/components/layout/header-profile-menu';
import { useChampionships, type Championship, type Match, type TeamDataWithGroup, type Participant } from '@/context/championships-context';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import Image from 'next/image';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

interface HeadToHeadStats {
    played: number;
    winsA: number;
    winsB: number;
    draws: number;
}

interface OverallStats {
    played: number;
    wins: number;
    draws: number;
    losses: number;
}

const calculateHeadToHead = (managerAId: string, managerBId: string, championships: Championship[]): HeadToHeadStats => {
    const stats: HeadToHeadStats = { played: 0, winsA: 0, winsB: 0, draws: 0 };
    if (!managerAId || !managerBId) return stats;

    championships.forEach(champ => {
        const teamAofManager = champ.teams.find(t => t.manager === managerAId);
        const teamBofManager = champ.teams.find(t => t.manager === managerBId);

        if (!teamAofManager || !teamBofManager) return;
        
        champ.matches.forEach(match => {
            const isMatchBetweenTeams = (match.teamAId === teamAofManager.id && match.teamBId === teamBofManager.id) || (match.teamAId === teamBofManager.id && match.teamBId === teamAofManager.id);
            if (isMatchBetweenTeams && match.status === 'finished') {
                stats.played++;
                const scoreA = match.teamAId === teamAofManager.id ? match.scoreA! : match.scoreB!;
                const scoreB = match.teamAId === teamAofManager.id ? match.scoreB! : match.scoreA!;
                if (scoreA > scoreB) stats.winsA++;
                else if (scoreB > scoreA) stats.winsB++;
                else stats.draws++;
            }
        });
    });
    return stats;
};

const getOverallStats = (managerId: string, coachRanking: any[]): OverallStats => {
    const coach = coachRanking.find(c => c.name === managerId);
    if (!coach) return { played: 0, wins: 0, draws: 0, losses: 0 };
    return {
        played: coach.played,
        wins: coach.wins,
        draws: coach.draws,
        losses: coach.losses,
    };
};

const calculateProbabilities = (
    h2h: HeadToHeadStats,
    overallA: OverallStats,
    overallB: OverallStats
): { probA: number; probB: number; probDraw: number } => {
    const h2hWeight = 0.6;
    const overallWeight = 0.4;

    const h2hTotal = h2h.played;
    const overallTotal = overallA.played + overallB.played;

    // Head-to-head probabilities
    const h2hProbA = h2hTotal > 0 ? h2h.winsA / h2hTotal : 1 / 3;
    const h2hProbB = h2hTotal > 0 ? h2h.winsB / h2hTotal : 1 / 3;
    const h2hProbDraw = h2hTotal > 0 ? h2h.draws / h2hTotal : 1 / 3;

    // Overall form probabilities
    const overallProbA = overallA.played > 0 ? overallA.wins / overallA.played : 1 / 3;
    const overallProbB = overallB.played > 0 ? overallB.wins / overallB.played : 1 / 3;
    const overallProbDraw = overallTotal > 0 ? (overallA.draws + overallB.draws) / overallTotal : 1 / 3;
    
    // Weighted average
    let probA = h2hProbA * h2hWeight + overallProbA * overallWeight;
    let probB = h2hProbB * h2hWeight + overallProbB * overallWeight;
    let probDraw = h2hProbDraw * h2hWeight + overallProbDraw * overallWeight;

    // Normalize to 100%
    const totalProb = probA + probB + probDraw;
    if (totalProb > 0) {
      probA = (probA / totalProb) * 100;
      probB = (probB / totalProb) * 100;
      probDraw = (probDraw / totalProb) * 100;
    }

    return { probA, probB, probDraw };
};

export default function MatchOddsPage() {
    const { championships, participants, coachRanking, isInitialized } = useChampionships();
    const [managerAId, setManagerAId] = useState<string | null>(null);
    const [managerBId, setManagerBId] = useState<string | null>(null);
    
    const managerA = useMemo(() => participants.find(p => p.manager === managerAId), [managerAId, participants]);
    const managerB = useMemo(() => participants.find(p => p.manager === managerBId), [managerBId, participants]);

    const probabilities = useMemo(() => {
        if (!managerAId || !managerBId) return null;

        const h2hStats = calculateHeadToHead(managerAId, managerBId, championships);
        const overallAStats = getOverallStats(managerAId, coachRanking);
        const overallBStats = getOverallStats(managerBId, coachRanking);

        return {
            probs: calculateProbabilities(h2hStats, overallAStats, overallBStats),
            h2h: h2hStats,
            overallA: overallAStats,
            overallB: overallBStats
        };
    }, [managerAId, managerBId, championships, coachRanking]);
    
    return (
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
            <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
                 <div className="flex items-center gap-2">
                    <Link href="/" className="text-muted-foreground hover:text-foreground">
                        <Home className="h-5 w-5" />
                    </Link>
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    <span className="font-semibold text-foreground">Match Odds</span>
                </div>
                <div className="ml-auto flex items-center gap-2">
                    <HeaderProfileMenu />
                </div>
            </header>
            <main className="flex-1 p-4 sm:p-6 md:p-8">
                <Card>
                    <CardHeader>
                        <CardTitle>Calculadora de Probabilidades</CardTitle>
                        <CardDescription>
                            Selecione dois managers para calcular as probabilidades de um confronto direto com base no histórico.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Select onValueChange={setManagerAId} value={managerAId || undefined}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Selecione o Manager 1" />
                                </SelectTrigger>
                                <SelectContent>
                                     {participants.map(p => <SelectItem key={p.id} value={p.manager} disabled={p.manager === managerBId}>{p.manager}</SelectItem>)}
                                </SelectContent>
                            </Select>
                             <Select onValueChange={setManagerBId} value={managerBId || undefined}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Selecione o Manager 2" />
                                </SelectTrigger>
                                <SelectContent>
                                    {participants.map(p => <SelectItem key={p.id} value={p.manager} disabled={p.manager === managerAId}>{p.manager}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                        
                        {!probabilities && (
                            <Alert>
                                <Scale className="h-4 w-4" />
                                <AlertTitle>Aguardando Seleção</AlertTitle>
                                <AlertDescription>Selecione dois managers para iniciar o cálculo das probabilidades.</AlertDescription>
                            </Alert>
                        )}
                        
                        {probabilities && managerA && managerB && (
                            <div className="space-y-6 pt-4">
                                <Card className="p-6 bg-muted/50">
                                    <div className="flex justify-between items-center mb-4">
                                        <div className="flex flex-col items-center text-center w-1/3">
                                            <Avatar className="h-16 w-16 mb-2"><AvatarImage src={`https://api.dicebear.com/8.x/bottts/svg?seed=${managerA.psnId}`} /><AvatarFallback>{managerA.manager.charAt(0)}</AvatarFallback></Avatar>
                                            <p className="font-bold text-lg">{managerA.manager}</p>
                                        </div>
                                        <div className="text-2xl font-bold text-muted-foreground">vs</div>
                                         <div className="flex flex-col items-center text-center w-1/3">
                                            <Avatar className="h-16 w-16 mb-2"><AvatarImage src={`https://api.dicebear.com/8.x/bottts/svg?seed=${managerB.psnId}`} /><AvatarFallback>{managerB.manager.charAt(0)}</AvatarFallback></Avatar>
                                            <p className="font-bold text-lg">{managerB.manager}</p>
                                        </div>
                                    </div>
                                    <div className="space-y-3">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-medium w-24 text-right truncate">{managerA.manager}</span>
                                            <Progress value={probabilities.probs.probA} className="flex-1" />
                                            <span className="text-sm font-bold w-12 text-left">{probabilities.probs.probA.toFixed(1)}%</span>
                                        </div>
                                         <div className="flex items-center gap-2">
                                            <span className="text-sm font-medium w-24 text-right">Empate</span>
                                            <Progress value={probabilities.probs.probDraw} className="flex-1" />
                                            <span className="text-sm font-bold w-12 text-left">{probabilities.probs.probDraw.toFixed(1)}%</span>
                                        </div>
                                         <div className="flex items-center gap-2">
                                            <span className="text-sm font-medium w-24 text-right truncate">{managerB.manager}</span>
                                            <Progress value={probabilities.probs.probB} className="flex-1" />
                                            <span className="text-sm font-bold w-12 text-left">{probabilities.probs.probB.toFixed(1)}%</span>
                                        </div>
                                    </div>
                                </Card>

                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-base flex items-center gap-2"><History/> Resumo das Estatísticas Utilizadas</CardTitle>
                                    </CardHeader>
                                    <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                                        <div className="space-y-1">
                                            <p className="font-semibold">Confronto Direto (H2H)</p>
                                            <p>{managerA.manager} Vitórias: {probabilities.h2h.winsA}</p>
                                            <p>{managerB.manager} Vitórias: {probabilities.h2h.winsB}</p>
                                            <p>Empates: {probabilities.h2h.draws}</p>
                                            <p>Total de Jogos: {probabilities.h2h.played}</p>
                                        </div>
                                        <div className="space-y-1">
                                            <p className="font-semibold">Desempenho Geral</p>
                                            <p>{managerA.manager}: {probabilities.overallA.wins}V / {probabilities.overallA.draws}E / {probabilities.overallA.losses}D em {probabilities.overallA.played} jogos</p>
                                            <p>{managerB.manager}: {probabilities.overallB.wins}V / {probabilities.overallB.draws}E / {probabilities.overallB.losses}D em {probabilities.overallB.played} jogos</p>
                                        </div>
                                        <p className="text-muted-foreground col-span-full text-[11px] pt-2 border-t">A probabilidade é uma média ponderada: 60% do peso para o confronto direto e 40% para o desempenho geral de cada manager.</p>
                                    </CardContent>
                                </Card>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}
