
"use client";

import React, { useState, useMemo } from 'react';
import { useChampionships } from '@/context/championships-context';
import type { Championship } from '@/hooks/use-championships-manager';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription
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
  Info,
  List,
  CheckCircle,
} from "lucide-react";
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import MatchesTab from '@/components/campeonatos/gerenciar/matches-tab';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import HeaderProfileMenu from '@/components/layout/header-profile-menu';

export default function JogosPage() {
    const { championships, isInitialized, updateChampionship } = useChampionships();
    const [selectedChampionshipId, setSelectedChampionshipId] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState('andamento');

    const filteredChampionships = useMemo(() => {
        const targetStatus = activeTab === 'andamento' ? false : true;
        return championships.filter(c => c.finished === targetStatus);
    }, [championships, activeTab]);

    const selectedChampionship = useMemo(() => {
        if (!selectedChampionshipId) return null;
        return filteredChampionships.find(c => c.id === selectedChampionshipId) || null;
    }, [filteredChampionships, selectedChampionshipId]);

    const handleUpdate = (updatedData: Partial<Championship>) => {
        if (selectedChampionship) {
            const updatedChamp = { ...selectedChampionship, ...updatedData };
            updateChampionship(updatedChamp);
        }
    };

    const handleTabChange = (value: string) => {
        setActiveTab(value);
        setSelectedChampionshipId(null); // Reset selection when changing tabs
    }
    
    const { hasGroupMatches, hasKnockoutMatches, hasAnyMatches } = useMemo(() => {
        if (!selectedChampionship) return { hasGroupMatches: false, hasKnockoutMatches: false, hasAnyMatches: false };
        const hasGroupMatches = selectedChampionship.matches.some(m => m.group);
        const hasKnockoutMatches = selectedChampionship.matches.some(m => !m.group);
        const hasAnyMatches = selectedChampionship.matches && selectedChampionship.matches.length > 0;
        return { hasGroupMatches, hasKnockoutMatches, hasAnyMatches };
    }, [selectedChampionship]);

    if (!isInitialized) {
        return (
            <div className="flex-1 p-4 sm:p-6 md:p-8 space-y-4">
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-10 w-full mb-6" />
                <Skeleton className="h-96 w-full" />
            </div>
        )
    }
    
    const isGroupBased = selectedChampionship && (selectedChampionship.settings.type === 'grupos-mata-mata' || selectedChampionship.settings.type === 'chaves-cruzadas');

    return (
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
            <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
                 <div className="flex items-center gap-2">
                    <Link href="/" className="text-muted-foreground hover:text-foreground">
                        <Home className="h-5 w-5" />
                    </Link>
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    <span className="font-semibold text-foreground">Jogos</span>
                </div>
                <div className="ml-auto flex items-center gap-2">
                    <HeaderProfileMenu />
                </div>
            </header>
            <main className="flex-1 p-4 sm:p-6 md:p-8">
                 <Card>
                    <CardHeader>
                        <CardTitle>Jogos por Competição</CardTitle>
                        <CardDescription>Selecione um campeonato para visualizar os jogos e registrar os resultados.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Tabs defaultValue="andamento" onValueChange={handleTabChange} className="w-full">
                            <TabsList className="grid w-full grid-cols-2 mb-6">
                                <TabsTrigger value="andamento"><List className="mr-2 h-4 w-4" /> Em Andamento</TabsTrigger>
                                <TabsTrigger value="finalizados"><CheckCircle className="mr-2 h-4 w-4" /> Finalizados</TabsTrigger>
                            </TabsList>
                             <div className="pt-4">
                                 <Select onValueChange={setSelectedChampionshipId} value={selectedChampionshipId || ""}>
                                    <SelectTrigger className="w-full md:w-[320px]">
                                        <SelectValue placeholder="Selecione um campeonato..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {filteredChampionships.length > 0 ? (
                                            filteredChampionships.map(c => (
                                                <SelectItem key={c.id} value={c.id}>{c.settings.name}</SelectItem>
                                            ))
                                        ) : (
                                            <div className="p-4 text-center text-sm text-muted-foreground">Nenhum campeonato encontrado.</div>
                                        )}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="mt-6">
                            {!selectedChampionship ? (
                                <div className="text-center py-10 text-muted-foreground bg-muted/50 rounded-md">
                                    <p>Por favor, selecione um campeonato para ver os jogos.</p>
                                </div>
                            ) : !hasAnyMatches ? (
                                <Alert>
                                    <Info className="h-4 w-4" />
                                    <AlertTitle>Nenhum Jogo Encontrado</AlertTitle>
                                    <AlertDescription>
                                        Este campeonato ainda não possui jogos gerados.
                                    </AlertDescription>
                                </Alert>
                            ) : (
                                <div className="mt-6 space-y-6">
                                    {isGroupBased ? (
                                        <>
                                            {hasGroupMatches && <MatchesTab championship={selectedChampionship} onUpdate={handleUpdate} stage="group" />}
                                            {hasKnockoutMatches && <MatchesTab championship={selectedChampionship} onUpdate={handleUpdate} stage="knockout" />}
                                        </>
                                    ) : (
                                        <MatchesTab championship={selectedChampionship} onUpdate={handleUpdate} stage="all" />
                                    )}
                                </div>
                            )}
                            </div>
                        </Tabs>
                    </CardContent>
                 </Card>
            </main>
        </div>
    );
}
