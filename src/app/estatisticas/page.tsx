

"use client";

import React, { useMemo, useCallback, useState } from 'react';
import { useChampionships } from '@/context/championships-context';
import type { Player, TeamDataWithGroup, Championship } from '@/hooks/use-championships-manager';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Home,
  ChevronRight,
  Award,
  Handshake,
  Star,
  TrendingUp,
  Shield,
  Crown,
  Goal,
  List,
  CheckCircle,
  BookOpen
} from "lucide-react";
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import Image from 'next/image';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import StatsDisplay from '@/components/estatisticas/page';
import HeaderProfileMenu from '@/components/layout/header-profile-menu';


export interface PlayerStatsInfo {
    name: string;
    teamName: string;
    teamLogo?: string;
    player: Player | null;
}

export interface MvpInfo {
    playerId: string;
    name: string;
    teamName: string;
    player: Player | null;
    goals: number;
    assists: number;
    motm: number;
    score: number;
}


export default function EstatisticasPage() {
    const { championships, isInitialized } = useChampionships();
    const [activeTab, setActiveTab] = useState('geral');

    const allPlayersWithTeams = useMemo(() => {
        if (!isInitialized) return [];
        const playerMap = new Map<string, { player: Player, team: TeamDataWithGroup }>();
        championships.forEach(champ => {
          Object.entries(champ.players).forEach(([teamId, players]) => {
            const team = champ.teams.find(t => t.id === teamId);
            if (team) {
              players.forEach(player => {
                playerMap.set(player.id, { player, team });
              });
            }
          });
        });
        return Array.from(playerMap.values());
    }, [championships, isInitialized]);

    const getPlayerInfo = useCallback((playerId: string): PlayerStatsInfo => {
        const playerInfo = allPlayersWithTeams.find(p => p.player.id === playerId);
        if (playerInfo) {
            return {
                name: playerInfo.player.NOME || "Desconhecido",
                teamName: playerInfo.team.name || "Desconhecido",
                teamLogo: playerInfo.team.logoUrl,
                player: playerInfo.player,
            };
        }
        return { name: "Desconhecido", teamName: "Desconhecido", teamLogo: undefined, player: null };
    }, [allPlayersWithTeams]);
    
    const calculateStatsForChampionships = useCallback((champs: Championship[]) => {
        const finishedMatches = champs.flatMap(c => c.matches.filter(m => m.status === 'finished'));
        const goalMap = new Map<string, number>();
        const assistMap = new Map<string, number>();
        const motmMap = new Map<string, number>();
        const cardMap = new Map<string, { yellow: number; red: number }>();
        const topMvpByRating = new Map<string, { totalRating: number; count: number }>();


        finishedMatches.forEach(match => {
            match.details?.goals.forEach(goal => {
                goalMap.set(goal.playerId, (goalMap.get(goal.playerId) || 0) + 1);
            });
            match.details?.assists.forEach(assist => {
                assistMap.set(assist.playerId, (assistMap.get(assist.playerId) || 0) + 1);
            });
            if (match.details?.motm?.playerId) {
                motmMap.set(match.details.motm.playerId, (motmMap.get(match.details.motm.playerId) || 0) + 1);
            }
            match.details?.cards.forEach(card => {
                const current = cardMap.get(card.playerId) || { yellow: 0, red: 0 };
                if (card.color === 'yellow') current.yellow++;
                if (card.color === 'red') current.red++;
                cardMap.set(card.playerId, current);
            });

             if (match.details?.playerRatings) {
                for (const teamId in match.details.playerRatings) {
                    const teamRatings = match.details.playerRatings[teamId];
                    if (teamRatings) {
                        for (const playerId in teamRatings) {
                            const rating = teamRatings[playerId];
                            if (typeof rating === 'number' && !isNaN(rating) && rating > 0) {
                                const current = topMvpByRating.get(playerId) || { totalRating: 0, count: 0 };
                                current.totalRating += rating;
                                current.count++;
                                topMvpByRating.set(playerId, current);
                            }
                        }
                    }
                }
            }
        });

        const playerScores = new Map<string, MvpInfo>();
        const allPlayerIds = new Set([...goalMap.keys(), ...assistMap.keys(), ...motmMap.keys()]);
        
        allPlayerIds.forEach(playerId => {
            const goals = goalMap.get(playerId) || 0;
            const assists = assistMap.get(playerId) || 0;
            const motm = motmMap.get(playerId) || 0;
            const { name, teamName, player } = getPlayerInfo(playerId);
            const avgRatingData = topMvpByRating.get(playerId);
            const avgRating = avgRatingData && avgRatingData.count > 0 ? avgRatingData.totalRating / avgRatingData.count : 0;

            const score = (goals * 2) + assists + (motm * 3) + (avgRating / 2);

            playerScores.set(playerId, {
                playerId, name, teamName, player, goals, assists, motm, score,
            });
        });
        
        const sortedMvp = Array.from(playerScores.values()).sort((a,b) => b.score - a.score);

        return {
            topScorers: Array.from(goalMap.entries()).sort((a, b) => b[1] - a[1]),
            topAssists: Array.from(assistMap.entries()).sort((a, b) => b[1] - a[1]),
            topMotm: Array.from(motmMap.entries()).sort((a, b) => b[1] - a[1]),
            cardRankings: Array.from(cardMap.entries()).sort((a, b) => {
                if (b[1].red !== a[1].red) return b[1].red - a[1].red;
                return b[1].yellow - a[1].yellow;
            }),
            overallMvp: sortedMvp.length > 0 ? sortedMvp[0] : null,
            topMvpByRating: Array.from(topMvpByRating.entries())
                .map(([playerId, data]) => ({ playerId, avgRating: data.count > 0 ? data.totalRating / data.count : 0 }))
                .sort((a, b) => b.avgRating - a.avgRating)
        };
    }, [getPlayerInfo]);

    const stats = useMemo(() => {
        const andamentoChamps = championships.filter(c => !c.finished);
        const finalizadosChamps = championships.filter(c => c.finished);
        return {
            geral: calculateStatsForChampionships(championships),
            andamento: calculateStatsForChampionships(andamentoChamps),
            finalizados: calculateStatsForChampionships(finalizadosChamps),
            andamentoChamps,
            finalizadosChamps
        }
    }, [championships, calculateStatsForChampionships]);


    if (!isInitialized) {
        return (
            <div className="flex-1 p-4 sm:p-6 md:p-8 space-y-6">
                <Skeleton className="h-8 w-64" />
                 <Skeleton className="h-48 w-full" />
                <div className="grid gap-6 md:grid-cols-2">
                    <Skeleton className="h-64 w-full" />
                    <Skeleton className="h-64 w-full" />
                    <Skeleton className="h-64 w-full" />
                    <Skeleton className="h-64 w-full" />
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
                    <span className="font-semibold text-foreground">Estatísticas</span>
                </div>
                 <div className="ml-auto flex items-center gap-2">
                    <HeaderProfileMenu />
                </div>
            </header>
            <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-6">
                 <Tabs defaultValue="geral" onValueChange={setActiveTab}>
                    <TabsList className="grid w-full grid-cols-3 mb-6">
                        <TabsTrigger value="geral"><BookOpen className="mr-2 h-4 w-4"/> Geral</TabsTrigger>
                        <TabsTrigger value="andamento"><List className="mr-2 h-4 w-4"/> Em Andamento</TabsTrigger>
                        <TabsTrigger value="finalizados"><CheckCircle className="mr-2 h-4 w-4"/> Finalizados</TabsTrigger>
                    </TabsList>
                    <TabsContent value="geral">
                        <StatsDisplay 
                            championships={championships} 
                            getPlayerInfo={getPlayerInfo} 
                            {...stats.geral}
                        />
                    </TabsContent>
                    <TabsContent value="andamento">
                         <StatsDisplay 
                            championships={stats.andamentoChamps} 
                            getPlayerInfo={getPlayerInfo} 
                            {...stats.andamento}
                        />
                    </TabsContent>
                    <TabsContent value="finalizados">
                         <StatsDisplay 
                            championships={stats.finalizadosChamps} 
                            getPlayerInfo={getPlayerInfo} 
                            {...stats.finalizados}
                        />
                    </TabsContent>
                </Tabs>
            </main>
        </div>
    );
}
