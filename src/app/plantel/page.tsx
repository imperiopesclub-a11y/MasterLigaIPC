

"use client";

import React, { useMemo, useState, useCallback, useEffect } from 'react';
import { useChampionships } from '@/context/championships-context';
import type { Championship, Player, TeamDataWithGroup, CoachRanking } from '@/hooks/use-championships-manager';
import { Home, ChevronRight, Users, Trophy, User, Shirt, Package, Flag, FileDown, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Image from 'next/image';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import PlayerListTable from '@/components/plantel/player-list-table';
import TacticalBoard from '@/components/plantel/tactical-board';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useCurrentUser } from '@/hooks/use-current-user';
import HeaderProfileMenu from '@/components/layout/header-profile-menu';
import { Button } from '@/components/ui/button';
import Papa from 'papaparse';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";


export default function PlantelPage() {
    const { 
        updatePlayer,
        releaseAllPlayersFromTeam,
        getTeamById,
    } = useChampionships();
    
    const { toast } = useToast();
    const { activeTeam, isInitialized: userIsInitialized, adminUser } = useCurrentUser();
    const isUserAdmin = adminUser?.role === 'ADM';
    const isInitialized = userIsInitialized;
    
    const handleUpdatePlayer = (player: Player) => {
        updatePlayer(player);
        toast({
            title: "Jogador Atualizado!",
            description: `Os dados de ${player.NOME} foram salvos com sucesso.`
        });
    };

    const activePlayers = useMemo(() => {
        if (!activeTeam?.players) return [];
        return activeTeam.players.filter(p => p['END CLUB'] !== 'FIM DE CARREIRA');
    }, [activeTeam]);

    const retiredPlayers = useMemo(() => {
        if (!activeTeam?.players) return [];
        return activeTeam.players.filter(p => p['END CLUB'] === 'FIM DE CARREIRA');
    }, [activeTeam]);

    const handleReleaseAll = () => {
        if (!activeTeam?.id) return;
        releaseAllPlayersFromTeam(activeTeam.id);
    }

    const handleExportCSV = () => {
        if (!activeTeam || !activeTeam.players || activeTeam.players.length === 0) {
            toast({ title: "Nenhum jogador para exportar.", variant: "destructive" });
            return;
        }
        
        const teamName = activeTeam.name || 'elenco';
        const filename = `${teamName.replace(/\s+/g, '_').toLowerCase()}.csv`;
        
        const csv = Papa.unparse(activeTeam.players);
        
        const bom = "\uFEFF";
        const blob = new Blob([bom + csv], { type: 'text/csv;charset=utf-8;' });

        const link = document.createElement('a');
        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', filename);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };
    

    if (!isInitialized) {
        return (
            <div className="flex-1 p-4 sm:p-6 md:p:8 space-y-4">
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
                    <span className="font-semibold text-foreground">Plantel</span>
                </div>
                 <div className="ml-auto flex items-center gap-2">
                     {isUserAdmin && activeTeam && (
                        <div className="flex items-center gap-2">
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="destructive" disabled={!activeTeam.players || activeTeam.players.length === 0}>
                                        <Trash2 className="mr-2 h-4 w-4"/> Dispensar Todo Elenco
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Dispensar todo o elenco?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            Esta ação é irreversível. Todos os jogadores da equipe serão movidos para a lista de Agentes Livres e o time receberá 10% do valor de mercado total como compensação.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                        <AlertDialogAction onClick={handleReleaseAll}>Sim, dispensar todos</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                            <Button onClick={handleExportCSV} variant="outline" disabled={!activeTeam.players || activeTeam.players.length === 0}>
                                <FileDown className="mr-2 h-4 w-4"/>
                                Exportar Elenco Completo
                            </Button>
                        </div>
                    )}
                    <HeaderProfileMenu />
                </div>
            </header>
            <main className="flex-1 p-4 sm:p-6 md:p:8">
                {!activeTeam ? (
                     <Alert>
                        <Users className="h-4 w-4" />
                        <AlertTitle>Nenhuma Equipe Ativa</AlertTitle>
                        <AlertDescription>
                          {adminUser ? (
                              <>Sua conta de administrador ({adminUser.username}) não está vinculada a um participante da liga. Para visualizar um plantel, <Link href="/configuracoes" className="font-bold underline">personifique um manager</Link> ou <Link href="/usuario" className="font-bold underline">cadastre-se como um</Link>.</>
                          ) : (
                              'Não foi possível encontrar uma equipe ativa para seu usuário.'
                          )}
                        </AlertDescription>
                    </Alert>
                ) : (
                    <div className="space-y-6">
                         <div className="lg:col-span-2">
                            <PlayerListTable 
                                players={activePlayers}
                                teamId={activeTeam.id!}
                                onEditPlayer={handleUpdatePlayer}
                                isUserAdmin={isUserAdmin}
                            />
                        </div>

                         <div className="lg:col-span-2">
                            <PlayerListTable 
                                players={retiredPlayers}
                                teamId={activeTeam.id!}
                                onEditPlayer={handleUpdatePlayer}
                                cardTitle="Jogadores Aposentados"
                                cardDescription="Jogadores que encerraram a carreira nesta equipe."
                                isUserAdmin={isUserAdmin}
                            />
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
