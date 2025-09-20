
"use client";

import React, { useState, useMemo } from 'react';
import { useChampionships } from '@/context/championships-context';
import type { Championship, Match, TeamDataWithGroup } from '@/hooks/use-championships-manager';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Home,
  ChevronRight,
  Calculator,
  Flame,
  Shield,
  TrendingUp,
  TrendingDown,
  Sigma,
  Goal,
  ShieldCheck,
  ShieldX,
  Scale,
  Calendar,
} from "lucide-react";
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

interface TeamStats {
    teamId: string;
    teamName: string;
    goalsFor: number;
    goalsAgainst: number;
    wins: number;
    draws: number;
    losses: number;
    unbeatenStreak: number;
    losingStreak: number;
}

export default function InfoLigaPage() {
    const { championships, isInitialized } = useChampionships();
    const [selectedChampionship, setSelectedChampionship] = useState('geral');

    const filteredChampionships = useMemo(() => {
        if (selectedChampionship === 'geral') {
            return championships;
        }
        return championships.filter(c => c.id === selectedChampionship);
    }, [championships, selectedChampionship]);

    const stats = useMemo(() => {
        if (!isInitialized) return null;

        const allMatches = filteredChampionships.flatMap(c => c.matches.filter(m => m.status === 'finished'));
        const allTeams = filteredChampionships.flatMap(c => c.teams);
        
        if (allTeams.length === 0) {
            return {
                totalGames: 0, totalWins: 0, totalDraws: 0, totalLosses: 0, totalGoals: 0, avgGoals: '0.00',
                bestAttack: { name: 'N/A', value: 0 }, worstAttack: { name: 'N/A', value: 0 },
                bestDefense: { name: 'N/A', value: 0 }, worstDefense: { name: 'N/A', value: 0 },
                longestUnbeaten: { name: 'N/A', value: 0 }, longestLosing: { name: 'N/A', value: 0 },
            };
        }

        const teamStats: Record<string, TeamStats> = {};

        allTeams.forEach(team => {
          if (team.id) {
            teamStats[team.id] = {
              teamId: team.id,
              teamName: team.name,
              goalsFor: 0,
              goalsAgainst: 0,
              wins: 0,
              draws: 0,
              losses: 0,
              unbeatenStreak: 0,
              losingStreak: 0,
            };
          }
        });
        
        const teamMatches: Record<string, Match[]> = {};
        allTeams.forEach(t => t.id && (teamMatches[t.id] = []));

        allMatches.forEach(match => {
            if (teamMatches[match.teamAId]) teamMatches[match.teamAId].push(match);
            if (teamMatches[match.teamBId]) teamMatches[match.teamBId].push(match);

            const statA = teamStats[match.teamAId];
            const statB = teamStats[match.teamBId];

            if (statA) {
                statA.goalsFor += match.scoreA ?? 0;
                statA.goalsAgainst += match.scoreB ?? 0;
                 if ((match.scoreA ?? 0) > (match.scoreB ?? 0)) statA.wins++;
                 else if ((match.scoreA ?? 0) < (match.scoreB ?? 0)) statA.losses++;
                 else statA.draws++;
            }
            if (statB) {
                statB.goalsFor += match.scoreB ?? 0;
                statB.goalsAgainst += match.scoreA ?? 0;
                if ((match.scoreB ?? 0) > (match.scoreA ?? 0)) statB.wins++;
                else if ((match.scoreB ?? 0) < (match.scoreA ?? 0)) statB.losses++;
                else statB.draws++;
            }
        });
        
        Object.keys(teamMatches).forEach(teamId => {
            const matches = teamMatches[teamId].sort((a,b) => a.gameNumber - b.gameNumber);
            let currentUnbeaten = 0;
            let maxUnbeaten = 0;
            let currentLosing = 0;
            let maxLosing = 0;

            matches.forEach(m => {
                const isTeamA = m.teamAId === teamId;
                const scoreFor = isTeamA ? m.scoreA! : m.scoreB!;
                const scoreAgainst = isTeamA ? m.scoreB! : m.scoreA!;
                
                if(scoreFor >= scoreAgainst){
                    currentUnbeaten++;
                    currentLosing = 0;
                } else {
                    currentUnbeaten = 0;
                    currentLosing++;
                }
                if(currentUnbeaten > maxUnbeaten) maxUnbeaten = currentUnbeaten;
                if(currentLosing > maxLosing) maxLosing = currentLosing;
            });
            if(teamStats[teamId]){
                teamStats[teamId].unbeatenStreak = maxUnbeaten;
                teamStats[teamId].losingStreak = maxLosing;
            }
        });

        const totalGoals = Object.values(teamStats).reduce((acc, team) => acc + team.goalsFor, 0);
        const totalWins = Object.values(teamStats).reduce((acc, team) => acc + team.wins, 0);
        const totalDraws = Object.values(teamStats).reduce((acc, team) => acc + team.draws, 0) / 2; // Each draw is counted twice
        const totalLosses = Object.values(teamStats).reduce((acc, team) => acc + team.losses, 0);
        
        const bestAttack = Object.values(teamStats).reduce((best, team) => (team.goalsFor > best.goalsFor ? team : best), Object.values(teamStats)[0]);
        const worstAttack = Object.values(teamStats).reduce((worst, team) => (team.goalsFor < worst.goalsFor ? team : worst), Object.values(teamStats)[0]);
        const bestDefense = Object.values(teamStats).reduce((best, team) => (team.goalsAgainst < best.goalsAgainst ? team : best), Object.values(teamStats)[0]);
        const worstDefense = Object.values(teamStats).reduce((worst, team) => (team.goalsAgainst > worst.goalsAgainst ? team : worst), Object.values(teamStats)[0]);
        const longestUnbeaten = Object.values(teamStats).reduce((best, team) => (team.unbeatenStreak > best.unbeatenStreak ? team : best), Object.values(teamStats)[0]);
        const longestLosing = Object.values(teamStats).reduce((best, team) => (team.losingStreak > best.losingStreak ? team : best), Object.values(teamStats)[0]);


        return {
            totalGames: allMatches.length,
            totalWins,
            totalDraws,
            totalLosses,
            totalGoals,
            avgGoals: allMatches.length > 0 ? (totalGoals / allMatches.length).toFixed(2) : '0.00',
            bestAttack: { name: bestAttack.teamName, value: bestAttack.goalsFor },
            worstAttack: { name: worstAttack.teamName, value: worstAttack.goalsFor },
            bestDefense: { name: bestDefense.teamName, value: bestDefense.goalsAgainst },
            worstDefense: { name: worstDefense.teamName, value: worstDefense.goalsAgainst },
            longestUnbeaten: { name: longestUnbeaten.teamName, value: longestUnbeaten.unbeatenStreak },
            longestLosing: { name: longestLosing.teamName, value: longestLosing.losingStreak },
        };

    }, [filteredChampionships, isInitialized]);
    
    const statCards = [
        { title: "Total de Jogos", value: stats?.totalGames, icon: Calendar, unit: "partidas" },
        { title: "Total de Vitórias", value: stats?.totalWins, icon: TrendingUp, unit: "vitórias" },
        { title: "Total de Empates", value: stats?.totalDraws, icon: Sigma, unit: "empates" },
        { title: "Total de Derrotas", value: stats?.totalLosses, icon: TrendingDown, unit: "derrotas" },
        { title: "Total de Gols", value: stats?.totalGoals, icon: Goal, unit: "gols" },
        { title: "Média de Gols", value: stats?.avgGoals, icon: Scale, unit: "por jogo" },
        { title: "Melhor Ataque", value: stats?.bestAttack.value, team: stats?.bestAttack.name, icon: Flame, unit: "gols" },
        { title: "Pior Ataque", value: stats?.worstAttack.value, team: stats?.worstAttack.name, icon: Flame, unit: "gols", color: "text-red-500" },
        { title: "Melhor Defesa", value: stats?.bestDefense.value, team: stats?.bestDefense.name, icon: ShieldCheck, unit: "gols sofridos" },
        { title: "Pior Defesa", value: stats?.worstDefense.value, team: stats?.worstDefense.name, icon: ShieldX, unit: "gols sofridos", color: "text-red-500" },
        { title: "Maior Seq. Invicta", value: stats?.longestUnbeaten.value, team: stats?.longestUnbeaten.name, icon: TrendingUp, unit: "jogos" },
        { title: "Maior Seq. de Derrotas", value: stats?.longestLosing.value, team: stats?.longestLosing.name, icon: TrendingDown, unit: "jogos", color: "text-red-500" },
    ];
    
    if (!isInitialized) {
        return (
            <div className="flex-1 p-4 sm:p-6 md:p-8 space-y-4">
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-10 w-full mb-6" />
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {Array.from({length: 12}).map((_, i) => <Skeleton key={i} className="h-40 w-full" />)}
                </div>
            </div>
        )
    }

    return (
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
            <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
                 <div className="flex items-center gap-2">
                    <Link href="/" className="text-muted-foreground hover:text-foreground">
                        <Home className="h-5 w-5" />
                    </Link>
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    <span className="font-semibold text-foreground">Info Liga</span>
                </div>
                <div className="ml-auto">
                     <Select onValueChange={setSelectedChampionship} defaultValue="geral">
                        <SelectTrigger className="w-[280px]">
                            <SelectValue placeholder="Filtrar por competição..." />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="geral">Geral (Todas as Competições)</SelectItem>
                            {championships.map(c => (
                                <SelectItem key={c.id} value={c.id}>{c.settings.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </header>
            <main className="flex-1 p-4 sm:p-6 md:p-8">
                 <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {statCards.map((card, index) => (
                        <Card key={index}>
                           <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
                                <card.icon className={cn('h-5 w-5 text-muted-foreground', card.color || '')} />
                            </CardHeader>
                            <CardContent>
                                <div className="text-4xl font-bold">{card.value ?? 'N/A'}</div>
                                <p className="text-xs text-muted-foreground">
                                    {card.team ? `${card.team} • ${card.unit}` : card.unit}
                                </p>
                            </CardContent>
                        </Card>
                    ))}
                 </div>
            </main>
        </div>
    );
}
