
"use client";

import React, { useMemo, useCallback, useState } from 'react';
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
  Award,
  Handshake,
  Star,
  TrendingUp,
  Shield,
  Crown,
  Goal,
  ChevronDown,
  ShieldAlert
} from "lucide-react";
import { Button } from '../ui/button';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { PlayerAvatar } from '../player/player-avatar';
import { Badge } from '@/components/ui/badge';


interface PlayerStatsInfo {
    name: string;
    teamName: string;
    teamLogo?: string;
    player: Player | null;
}

interface MvpInfo {
    playerId: string;
    name: string;
    teamName: string;
    player: Player | null;
    goals: number;
    assists: number;
    motm: number;
    score: number;
}

interface ProcessedStat {
    playerId: string;
    playerName: string;
    player: Player | null;
    teamName: string;
    teamLogo?: string;
    value: any;
}


const StatsDisplay = ({ championships, getPlayerInfo, topMvpByRating: rawTopMvp, overallMvp, topScorers: rawTopScorers, topAssists: rawTopAssists, topMotm: rawTopMotm, cardRankings: rawCardRankings }: {
    championships: Championship[];
    getPlayerInfo: (playerId: string) => PlayerStatsInfo;
    topMvpByRating: any[];
    overallMvp: MvpInfo | null;
    topScorers: [string, number][];
    topAssists: [string, number][];
    topMotm: [string, number][];
    cardRankings: [string, { yellow: number; red: number }][];
}) => {
    
    const [expandedCard, setExpandedCard] = useState<string | null>(null);

    const toggleCard = (cardTitle: string) => {
        setExpandedCard(prev => prev === cardTitle ? null : cardTitle);
    };
    
    const processStats = useCallback((rawData: any[], valueKey?: string): ProcessedStat[] => {
        return rawData.map(item => {
            const playerId = Array.isArray(item) ? item[0] : item.playerId;
            const { name, teamName, teamLogo, player } = getPlayerInfo(playerId);
            let value;
            if(Array.isArray(item)) {
                value = item[1];
            } else if (valueKey) {
                value = item[valueKey];
            } else {
                value = item;
            }

            return {
                playerId,
                playerName: name,
                player,
                teamName,
                teamLogo,
                value
            };
        });
    }, [getPlayerInfo]);

    const topScorers = useMemo(() => processStats(rawTopScorers), [rawTopScorers, processStats]);
    const topAssists = useMemo(() => processStats(rawTopAssists), [rawTopAssists, processStats]);
    const topMotm = useMemo(() => processStats(rawTopMotm), [rawTopMotm, processStats]);
    const topMvpByRating = useMemo(() => processStats(rawTopMvp, 'avgRating'), [rawTopMvp, processStats]);
    const cardRankings = useMemo(() => processStats(rawCardRankings), [rawCardRankings, processStats]);

     const statCards = [
        { title: "Artilharia", icon: Award, data: topScorers, unit: "Gols" },
        { title: "Assistências", icon: Handshake, data: topAssists, unit: "Assist." },
        { title: "Craque da Partida (MOTM)", icon: Star, data: topMotm, unit: "Prêmios" },
        { title: "Melhor Nota Média", icon: TrendingUp, data: topMvpByRating, unit: "Nota" },
        { title: "Disciplina", icon: ShieldAlert, data: cardRankings, unit: "Cartões", isCardRank: true }
    ];

    if(championships.length === 0) {
        return (
            <div className="text-center py-10 text-muted-foreground bg-muted/50 rounded-md mt-6">
                <p>Nenhum campeonato encontrado para esta categoria.</p>
            </div>
        )
    }


    return (
        <div className="space-y-6 mt-6">
             <Card className="bg-card shadow-lg">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Crown className="text-primary icon-glow"/> MVP (Most Valuable Player)</CardTitle>
                    <CardDescription>O jogador mais valioso, baseado em uma combinação de todas as estatísticas.</CardDescription>
                </CardHeader>
                <CardContent>
                    {overallMvp ? (
                            <Card className="p-4 bg-muted/50">
                            <div className="flex items-center gap-4">
                                <PlayerAvatar player={overallMvp.player} className="w-20 h-20" />
                                <div>
                                    <h3 className="text-2xl font-bold">{overallMvp.name}</h3>
                                    <p className="text-md text-muted-foreground">{overallMvp.teamName}</p>
                                    <div className="flex items-center gap-4 mt-2 text-sm">
                                        <Badge variant="secondary" className="flex items-center gap-1.5"><Goal className="h-3 w-3"/> {overallMvp.goals} Gols</Badge>
                                        <Badge variant="secondary" className="flex items-center gap-1.5"><Handshake className="h-3 w-3"/> {overallMvp.assists} Assist.</Badge>
                                        <Badge variant="secondary" className="flex items-center gap-1.5"><Star className="h-3 w-3"/> {overallMvp.motm} MOTM</Badge>
                                    </div>
                                </div>
                            </div>
                        </Card>
                    ) : (
                            <div className="text-center py-10 text-muted-foreground bg-muted/50 rounded-md">
                            <p>Nenhum MVP definido ainda.</p>
                            <p className="text-xs">Conclua mais partidas para gerar o ranking.</p>
                        </div>
                    )}
                </CardContent>
            </Card>

            <div className="grid gap-6 md:grid-cols-2">
                 {statCards.map(card => {
                    const isExpanded = expandedCard === card.title;
                    const itemsToShow = isExpanded ? card.data : card.data.slice(0, 5);
                    
                    return (
                        <Card key={card.title}>
                            <CardHeader className="flex flex-row items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <card.icon className="h-6 w-6 text-primary icon-glow"/>
                                    <CardTitle className="text-lg">{card.title}</CardTitle>
                                </div>
                                {card.data.length > 5 && (
                                     <Button variant="ghost" size="icon" onClick={() => toggleCard(card.title)}>
                                        <ChevronDown className={cn("h-5 w-5 transition-transform", isExpanded && "rotate-180")} />
                                    </Button>
                                )}
                            </CardHeader>
                            <CardContent>
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Jogador</TableHead>
                                            <TableHead>Equipe</TableHead>
                                            <TableHead className="text-right">{card.isCardRank ? "" : card.unit}</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {itemsToShow.length > 0 ? itemsToShow.map(item => (
                                            <TableRow key={item.playerId}>
                                                <TableCell className="font-medium">
                                                    <div className="flex items-center gap-2">
                                                        <PlayerAvatar player={item.player} className="h-8 w-8" />
                                                        {item.playerName}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        {item.teamLogo ? <Image src={item.teamLogo} alt={item.teamName} width={24} height={24} className="rounded-full object-cover" /> : <Shield className="h-6 w-6 text-muted-foreground" />}
                                                        <span className="text-sm">{item.teamName}</span>
                                                    </div>
                                                </TableCell>
                                                 <TableCell className="text-right font-bold">
                                                    {card.title === 'Melhor Nota Média' ? item.value.toFixed(2) :
                                                     card.isCardRank ? (
                                                        <div className="flex items-center justify-end gap-2">
                                                            <span className="flex items-center gap-1">
                                                                <div className="w-3 h-4 bg-yellow-400 rounded-sm"></div>{item.value.yellow}
                                                            </span>
                                                            <span className="flex items-center gap-1">
                                                                <div className="w-3 h-4 bg-red-600 rounded-sm"></div>{item.value.red}
                                                            </span>
                                                        </div>
                                                     ) : item.value
                                                    }
                                                </TableCell>
                                            </TableRow>
                                        )) : (
                                            <TableRow><TableCell colSpan={3} className="text-center h-24">Nenhum dado disponível.</TableCell></TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                    )
                })}
            </div>
        </div>
    )
}

// Note: This default export is now the StatsDisplay component,
// as the main page logic is handled in src/app/estatisticas/page.tsx.
export default StatsDisplay;
