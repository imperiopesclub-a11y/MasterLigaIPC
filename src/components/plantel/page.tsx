
"use client";

import React, { useMemo, useState, useCallback, useEffect } from 'react';
import { useChampionships } from '@/context/championships-context';
import type { Championship, Player, TeamDataWithGroup, CoachRanking } from '@/hooks/use-championships-manager';
import { Home, ChevronRight, Users, Trophy, User, Shirt, Package, Flag } from 'lucide-react';
import Link from 'next/link';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Image from 'next/image';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import FinancialCard from '@/components/plantel/financial-card';
import SquadStatsCard from '@/components/plantel/squad-stats-card';
import TrophyCabinet from '@/components/plantel/trophy-cabinet';
import PlayerListTable from '@/components/plantel/player-list-table';
import TacticalBoard from '@/components/plantel/tactical-board';
import { useToast } from '@/hooks/use-toast';
import SquadCompositionCard from '@/components/plantel/squad-composition-card';
import SquadBallStatsCard from '@/components/plantel/squad-ball-stats-card';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useFinancialsManager } from '@/hooks/use-financials-manager';
import { useCurrency } from '@/hooks/use-currency';
import { useCurrentUser } from '@/hooks/use-current-user';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { dbManager, type FlagData, type ShieldData } from '@/lib/idb-manager';
import UniformsModal from '@/components/plantel/uniforms-modal';


export default function PlantelPage() {
    const { 
        participants, 
        championships,
        updateTeam,
        updatePlayer,
        getParticipantFinancialSummary,
        coachRanking,
        playerPacks,
        getPlayerById,
    } = useChampionships();
    
    const { toast } = useToast();
    const { activeTeam, isInitialized: userIsInitialized, adminUser } = useCurrentUser();

    const { settings: financialSettings, isInitialized: financialsInitialized } = useFinancialsManager();
    const { parsePlayerCurrency } = useCurrency();
    const [flags, setFlags] = useState<FlagData[]>([]);
    
    const isInitialized = userIsInitialized && financialsInitialized;
    
     useEffect(() => {
        if(isInitialized){
            dbManager.getFlags().then(setFlags);
        }
    }, [isInitialized]);
    

    const flagUrl = useMemo(() => {
        if (!activeTeam?.country || flags.length === 0) return null;
        const flag = flags.find(f => f.name === activeTeam.country);
        return flag ? `https://sortitoutsi.b-cdn.net/uploads/flags/${flag.id}.png` : null;
    }, [activeTeam, flags]);

    const packName = useMemo(() => {
        if (!activeTeam?.packId) return "N/A";
        return playerPacks.find(p => p.id === activeTeam.packId)?.name || "N/A";
    }, [activeTeam, playerPacks]);
    
    const overallFinancials = useMemo(() => {
        const defaultFinancials = { totalRevenue: 0, totalExpenses: 0, balance: 0, competitionBalance: 0, squadValue: 0, squadSalary: 0 };
        if (!activeTeam || !activeTeam.manager) {
            return defaultFinancials;
        }

        const activeParticipant = participants.find(p => p.manager === activeTeam.manager);
        if(!activeParticipant) return defaultFinancials;
        
        const { totalRevenue, totalExpenses, competitionBalance, finalBalance } = getParticipantFinancialSummary(activeParticipant, financialSettings);
        
        const squadValue = (activeTeam.players || []).reduce((acc, player) => acc + parsePlayerCurrency(player['VALOR DE MERCADO']), 0);
        const squadSalary = (activeTeam.players || []).reduce((acc, player) => acc + parsePlayerCurrency(player['SÁLARIO']), 0);
        
        return {
            totalRevenue, 
            totalExpenses, 
            balance: finalBalance + competitionBalance,
            competitionBalance,
            squadValue,
            squadSalary,
        };
    
    }, [activeTeam, financialSettings, participants, getParticipantFinancialSummary, parsePlayerCurrency]);
    
     const trophies = useMemo((): { id: string; name: string }[] => {
        if (!isInitialized || !activeTeam) return [];
        const managerName = activeTeam.manager;
        const coach = coachRanking.find(c => c.name === managerName);
        return coach ? coach.titles : [];
    }, [isInitialized, activeTeam, coachRanking]);
    
    const handleSaveTactic = (updatedTeam: TeamDataWithGroup) => {
        updateTeam(updatedTeam.id!, updatedTeam);
        
        toast({
            title: "Tática Salva!",
            description: `A formação tática da equipe ${updatedTeam.name} foi atualizada.`,
        });
    }

    const handleUpdatePlayer = (player: Player) => {
        updatePlayer(player);
        toast({
            title: "Jogador Atualizado!",
            description: `Os dados de ${player.NOME} foram salvos com sucesso.`
        });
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
            </header>
            <main className="flex-1 p-4 sm:p-6 md:p:8">
                {!activeTeam ? (
                    <Alert>
                        <Users className="h-4 w-4" />
                        <AlertTitle>Nenhuma Equipe Ativa</AlertTitle>
                        <AlertDescription>
                          {adminUser ? (
                              <>Sua conta de administrador ({adminUser.username}) não está vinculada a um participante da liga. Para visualizar um plantel, <Link href="/configuracoes" className="font-bold underline">personifique um manager</Link> ou <Link href="/participantes" className="font-bold underline">cadastre-se como um</Link>.</>
                          ) : (
                              'Não foi possível encontrar uma equipe ativa para seu usuário.'
                          )}
                        </AlertDescription>
                    </Alert>
                ) : (
                    <div className="space-y-6">
                         <div className="lg:col-span-2">
                            <PlayerListTable 
                                players={activeTeam.players || []}
                                teamId={activeTeam.id!}
                                onEditPlayer={handleUpdatePlayer}
                            />
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
