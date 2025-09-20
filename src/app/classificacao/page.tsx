
"use client";

import React, { useMemo, useState, useEffect } from 'react';
import { useChampionships } from '@/context/championships-context';
import type { Championship, TeamDataWithGroup } from '@/hooks/use-championships-manager';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectGroup,
  SelectLabel,
} from "@/components/ui/select";
import {
  Home,
  ChevronRight,
  Shield,
  BookOpen,
  Trophy,
  User,
  CheckCircle,
  XCircle,
  MinusCircle,
} from "lucide-react";
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import Image from 'next/image';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Standing } from '@/lib/championship-utils';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import StandingsTab from '@/components/campeonatos/gerenciar/standings-tab';
import { dbManager, type CompetitionData } from '@/lib/idb-manager';
import HeaderProfileMenu from '@/components/layout/header-profile-menu';


const FormIcon = ({ result }: { result: 'W' | 'D' | 'L' }) => {
    const className = cn("h-4 w-4", {
        "text-green-500": result === 'W',
        "text-gray-400": result === 'D',
        "text-red-500": result === 'L',
    });
    const tooltipText = result === 'W' ? 'Vitória' : result === 'D' ? 'Empate' : 'Derrota';
    
    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger>
                    {result === 'W' && <CheckCircle className={className} />}
                    {result === 'D' && <MinusCircle className={className} />}
                    {result === 'L' && <XCircle className={className} />}
                </TooltipTrigger>
                <TooltipContent><p>{tooltipText}</p></TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
};


const GeneralStandingsTable = ({ standings }: { standings: Standing[] }) => {
    if (standings.length === 0) {
        return (
            <div className="text-center text-muted-foreground py-8">
                <p>Nenhuma equipe ou partida finalizada para exibir a classificação.</p>
            </div>
        );
    }
    
    return (
        <Card>
            <CardContent className="p-0">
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
                             <TableHead className="text-center">Últimos 5</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {standings.map((s, index) => (
                            <TableRow key={s.teamId}>
                                <TableCell className="font-medium text-center">{index + 1}</TableCell>
                                <TableCell className="font-medium">
                                    <div className="flex items-center gap-3">
                                        <div className="flex items-center gap-3">
                                            <Avatar className="h-8 w-8">
                                                <AvatarImage src={`https://api.dicebear.com/8.x/bottts/svg?seed=${s.psnId || s.managerName}`} alt={s.managerName} />
                                                <AvatarFallback>{s.managerName.charAt(0)}</AvatarFallback>
                                            </Avatar>
                                            <span>{s.teamName}</span>
                                        </div>
                                    </div>
                                </TableCell>
                                <TableCell className="font-extrabold text-lg text-center">{s.points}</TableCell>
                                <TableCell className="text-center">{s.played}</TableCell>
                                <TableCell className="text-center">{s.wins}</TableCell>
                                <TableCell className="text-center">{s.draws}</TableCell>
                                <TableCell className="text-center">{s.losses}</TableCell>
                                <TableCell className="text-center">{s.goalsFor}</TableCell>
                                <TableCell className="text-center">{s.goalsAgainst}</TableCell>
                                <TableCell className="text-center">{s.goalDifference}</TableCell>
                                 <TableCell className="text-center">
                                    <div className="flex items-center justify-center gap-1">
                                        {s.form.map((result, i) => <FormIcon key={i} result={result} />)}
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}


export default function ClassificacaoPage() {
    const { championships, participants, isInitialized, updateChampionship } = useChampionships();
    const [selectedChampionshipId, setSelectedChampionshipId] = useState<string | null>(null);

    const generalStandings = useMemo(() => {
        if (!isInitialized || !participants.length) return [];
    
        const managerStats: Record<string, Standing & { psnId?: string }> = {};
    
        championships.forEach(champ => {
            const teamsMap = new Map(champ.teams.map(t => [t.id, t]));
            
            champ.matches.forEach(match => {
                if (match.status !== 'finished') return;
    
                const teamA = teamsMap.get(match.teamAId);
                const teamB = teamsMap.get(match.teamBId);
                
                if (!teamA || !teamB) return;
    
                const processManagerStats = (managerName: string, scoreFor: number, scoreAgainst: number) => {
                    const participant = participants.find(p => p.manager === managerName);
                    if (!participant) return;
    
                    if (!managerStats[managerName]) {
                        managerStats[managerName] = {
                            teamId: participant.id,
                            teamName: managerName,
                            managerName: managerName,
                            psnId: participant.psnId,
                            played: 0, wins: 0, draws: 0, losses: 0,
                            goalsFor: 0, goalsAgainst: 0, goalDifference: 0,
                            points: 0, pointsAdjusted: 0, form: [],
                        };
                    }
    
                    const stats = managerStats[managerName];
                    stats.played++;
                    stats.goalsFor += scoreFor;
                    stats.goalsAgainst += scoreAgainst;
    
                    if (scoreFor > scoreAgainst) {
                        stats.wins++;
                        stats.points += 3;
                    } else if (scoreFor < scoreAgainst) {
                        stats.losses++;
                    } else {
                        stats.draws++;
                        stats.points += 1;
                    }
                };
                
                processManagerStats(teamA.manager, match.scoreA!, match.scoreB!);
                processManagerStats(teamB.manager, match.scoreB!, match.scoreA!);
            });
        });
    
        const standingsArray = Object.values(managerStats);
        standingsArray.forEach(s => {
            s.goalDifference = s.goalsFor - s.goalsAgainst;
        });
        
        return standingsArray.sort((a, b) => {
            if (a.points !== b.points) return b.points - a.points;
            if (a.wins !== b.wins) return b.wins - a.wins;
            if (a.goalDifference !== b.goalDifference) return b.goalDifference - a.goalDifference;
            if (a.goalsFor !== b.goalsFor) return b.goalsFor - a.goalsFor;
            return a.teamName.localeCompare(b.teamName);
        });
    
    }, [championships, isInitialized, participants]);
    
    const selectedChampionship = useMemo(() => {
        if (!selectedChampionshipId) return null;
        return championships.find(c => c.id === selectedChampionshipId) || null;
    }, [championships, selectedChampionshipId]);


    if (!isInitialized) {
        return (
            <div className="flex-1 p-4 sm:p-6 md:p-8 space-y-4">
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-10 w-full mb-6" />
                <Skeleton className="h-96 w-full" />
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
                    <span className="font-semibold text-foreground">Classificação</span>
                </div>
                <div className="ml-auto flex items-center gap-2">
                    <HeaderProfileMenu />
                </div>
            </header>
            <main className="flex-1 p-4 sm:p-6 md:p-8">
                <Tabs defaultValue="geral">
                    <TabsList className="grid w-full grid-cols-2 mb-6">
                        <TabsTrigger value="geral"><BookOpen className="mr-2 h-4 w-4"/> Geral</TabsTrigger>
                        <TabsTrigger value="campeonato"><Trophy className="mr-2 h-4 w-4"/> Por Campeonato</TabsTrigger>
                    </TabsList>

                    <TabsContent value="geral">
                         <Card>
                            <CardHeader>
                                <CardTitle>Ranking Geral de Managers</CardTitle>
                                <CardDescription>O ranking geral de todos os managers com base em um sistema de pontos.</CardDescription>
                            </CardHeader>
                             <CardContent>
                                <GeneralStandingsTable standings={generalStandings} />
                             </CardContent>
                         </Card>
                    </TabsContent>

                    <TabsContent value="campeonato">
                         <Card>
                            <CardHeader>
                                <CardTitle>Classificação por Campeonato</CardTitle>
                                <CardDescription>Selecione um campeonato para ver sua tabela de classificação específica.</CardDescription>
                                <div className="pt-4">
                                     <Select onValueChange={setSelectedChampionshipId} value={selectedChampionshipId || ''}>
                                        <SelectTrigger className="w-full md:w-[320px]">
                                            <SelectValue placeholder="Selecione um campeonato..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectGroup>
                                                <SelectLabel>Em Andamento</SelectLabel>
                                                {championships.filter(c => !c.finished).map(c => (
                                                    <SelectItem key={c.id} value={c.id}>{c.settings.name}</SelectItem>
                                                ))}
                                            </SelectGroup>
                                             <SelectGroup>
                                                <SelectLabel>Finalizados</SelectLabel>
                                                {championships.filter(c => c.finished).map(c => (
                                                    <SelectItem key={c.id} value={c.id}>{c.settings.name}</SelectItem>
                                                ))}
                                            </SelectGroup>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </CardHeader>
                            <CardContent>
                                {selectedChampionship ? (
                                    <StandingsTab 
                                        championship={selectedChampionship}
                                        onUpdate={updateChampionship}
                                        viewMode="general"
                                        isUserAdmin={true} // Assuming admin for this page for now
                                        canEdit={!selectedChampionship.finished}
                                        logoUrl={selectedChampionship.settings.logoUrl}
                                    />
                                ) : (
                                    <div className="text-center py-10 text-muted-foreground bg-muted/50 rounded-md">
                                        <p>Por favor, selecione um campeonato para ver a classificação.</p>
                                    </div>
                                )}
                            </CardContent>
                         </Card>
                    </TabsContent>
                </Tabs>
            </main>
        </div>
    );
}
