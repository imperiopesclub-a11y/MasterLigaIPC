
"use client";

import React from 'react';
import { useChampionships } from '@/context/championships-context';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription
} from "@/components/ui/card";
import {
  Home,
  ChevronRight,
  Landmark,
  Trophy,
  Shield,
  Bell,
} from "lucide-react";
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import Image from 'next/image';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useMemo } from 'react';
import HeaderProfileMenu from '@/components/layout/header-profile-menu';

const getFormatName = (type: string) => {
    switch(type) {
        case 'pontos-corridos': return 'Pontos Corridos';
        case 'mata-mata': return 'Mata-Mata';
        case 'grupos-mata-mata': return 'Grupos + Mata-Mata';
        case 'chaves-cruzadas': return 'Chaves Cruzadas';
        case 'torneio-extra': return 'Torneio Extra';
        default: return 'Desconhecido';
    }
};

interface TitleInfo {
    championshipId: string;
    championshipName: string;
    teamName: string;
    teamLogo?: string;
    trophyId?: string;
}

interface ManagerTitleRanking {
    manager: string;
    titleCount: number;
    titles: TitleInfo[];
}


export default function TitulosPage() {
    const { championships, isInitialized, participants, coachRanking } = useChampionships();

    const titleRankings = useMemo(() => {
        if (!isInitialized) return {};

        const rankings: Record<string, ManagerTitleRanking[]> = {
            'pontos-corridos': [],
            'mata-mata': [],
            'grupos-mata-mata': [],
            'chaves-cruzadas': [],
            'torneio-extra': [],
        };
        
        const managerMap: Record<string, { [key: string]: ManagerTitleRanking }> = {
            'pontos-corridos': {},
            'mata-mata': {},
            'grupos-mata-mata': {},
            'chaves-cruzadas': {},
            'torneio-extra': {},
        };

        // Initialize managers from coachRanking to ensure all are listed
        coachRanking.forEach(coach => {
            Object.keys(rankings).forEach(type => {
                managerMap[type][coach.name] = {
                    manager: coach.name,
                    titleCount: 0,
                    titles: [],
                };
            });
        });
        
        // Populate titles
        coachRanking.forEach(coach => {
            coach.titles.forEach(title => {
                 const champ = championships.find(c => c.id === title.id);
                 if (champ) {
                     const champType = champ.settings.type;
                     const championTeam = champ.teams.find(t => t.id === champ.championId);
                     
                     if (managerMap[champType] && managerMap[champType][coach.name] && championTeam) {
                        managerMap[champType][coach.name].titleCount++;
                        managerMap[champType][coach.name].titles.push({
                            championshipId: champ.id,
                            championshipName: champ.settings.name,
                            teamName: championTeam.name,
                            teamLogo: championTeam.logoUrl,
                            trophyId: title.trophyId
                        });
                     }
                 }
            });
        });
        
        // Convert map to array and sort
        for (const type in managerMap) {
            rankings[type as keyof typeof rankings] = Object.values(managerMap[type])
                .filter(m => m.titleCount > 0) // Only show managers with titles in that category
                .sort((a, b) => b.titleCount - a.titleCount);
        }

        return rankings;

    }, [isInitialized, coachRanking, championships]);
    
    const getManagerPsnId = (managerName: string) => {
        return participants.find(p => p.manager === managerName)?.psnId || managerName;
    }

    if (!isInitialized) {
        return (
            <div className="flex-1 p-4 sm:p-6 md:p-8 space-y-4">
                <Skeleton className="h-8 w-64" />
                <div className="grid gap-6 md:grid-cols-2">
                    {Array.from({length: 4}).map((_, i) => <Skeleton key={i} className="h-64 w-full" />)}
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
                    <span className="font-semibold text-foreground">Ranking de Títulos</span>
                </div>
                 <div className="ml-auto flex items-center gap-2">
                    <HeaderProfileMenu />
                </div>
            </header>
            <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-6">
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {Object.entries(titleRankings).map(([type, ranking]) => (
                        <Card key={type}>
                            <CardHeader>
                                <CardTitle>{getFormatName(type)}</CardTitle>
                                <CardDescription>Managers com mais títulos neste formato.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {ranking.length > 0 ? (
                                    <ul className="space-y-4">
                                        {ranking.map((entry, index) => (
                                            <li key={entry.manager} className="flex items-start gap-4">
                                                <span className="font-bold text-lg w-6 text-center pt-2">{index + 1}</span>
                                                <Avatar className="h-10 w-10 border">
                                                    <AvatarImage src={`https://api.dicebear.com/8.x/bottts/svg?seed=${getManagerPsnId(entry.manager)}`} alt={entry.manager} />
                                                    <AvatarFallback>{entry.manager.slice(0, 2)}</AvatarFallback>
                                                </Avatar>
                                                <div className="flex-1 space-y-2">
                                                    <p className="font-semibold">{entry.manager}</p>
                                                    <div className="space-y-1">
                                                        {entry.titles.map(title => (
                                                             <div key={title.championshipId} className="flex items-start gap-3">
                                                                {title.teamLogo ? (
                                                                    <Image src={title.teamLogo} alt={title.teamName} width={20} height={20} className="rounded-full" />
                                                                ) : <Shield className="h-5 w-5 mt-1" />}
                                                                <div className="flex-1">
                                                                    <p className="font-medium text-foreground text-sm leading-tight">{title.teamName}</p>
                                                                    <div className="flex items-center gap-2">
                                                                        {title.trophyId ? (
                                                                            <Image src={`https://sortitoutsi.b-cdn.net/uploads/trophy/${title.trophyId}.png`} alt={title.championshipName} width={16} height={16} className="object-contain" />
                                                                        ) : (
                                                                            <Trophy className="h-3 w-3 text-yellow-500" />
                                                                        )}
                                                                        <p className="text-xs text-muted-foreground">{title.championshipName}</p>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2 text-lg font-bold">
                                                    <Trophy className="h-5 w-5 text-yellow-500" />
                                                    {entry.titleCount}
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-center text-muted-foreground py-8">Nenhum título registrado neste formato.</p>
                                )}
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </main>
        </div>
    );
}
