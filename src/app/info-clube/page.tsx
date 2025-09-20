
"use client";

import React, { useMemo, useState, useCallback, useEffect } from 'react';
import { useChampionships } from '@/context/championships-context';
import type { Championship, Player, TeamDataWithGroup, CoachRanking, Match } from '@/hooks/use-championships-manager';
import { Home, ChevronRight, Users, Trophy, User, Shirt, Package, Flag } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import FinancialCard from '@/components/plantel/financial-card';
import SquadStatsCard from '@/components/plantel/squad-stats-card';
import TrophyCabinet from '@/components/plantel/trophy-cabinet';
import SquadCompositionCard from '@/components/plantel/squad-composition-card';
import SquadBallStatsCard from '@/components/plantel/squad-ball-stats-card';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useFinancialsManager } from '@/hooks/use-financials-manager';
import { useCurrency } from '@/hooks/use-currency';
import { useCurrentUser } from '@/hooks/use-current-user';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { dbManager, type FlagData } from '@/lib/idb-manager';
import PastMatches from '@/components/info-clube/past-matches';
import UpcomingMatches from '@/components/info-clube/upcoming-matches';
import StadiumCard from '@/components/plantel/stadium-card';
import KeyPlayers from '@/components/info-clube/key-players';
import HeaderProfileMenu from '@/components/layout/header-profile-menu';


export default function InfoClubePage() {
    const { 
        getParticipantFinancialSummary,
        coachRanking,
        playerPacks,
        championships,
        participants,
    } = useChampionships();
    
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
    
    const activeParticipant = useMemo(() => {
      if (!isInitialized || !activeTeam) return null;
      return participants.find(p => p.manager === activeTeam.manager);
    }, [isInitialized, activeTeam, participants]);

    const flagUrl = useMemo(() => {
        if (!activeTeam?.country || flags.length === 0) return null;
        const flag = flags.find(f => f.name === activeTeam.country);
        return flag ? `https://sortitoutsi.b-cdn.net/uploads/flags/${flag.id}.png` : null;
    }, [activeTeam, flags]);

    const packName = useMemo(() => {
        if (!activeTeam?.packId) return "Elenco Personalizado";
        const pack = playerPacks.find(p => p.id === activeTeam.packId);
        return pack ? pack.name : "Elenco Personalizado";
    }, [activeTeam, playerPacks]);
    
    const overallFinancials = useMemo(() => {
        const defaultFinancials = { totalRevenue: 0, totalExpenses: 0, balance: 0, competitionBalance: 0, squadValue: 0, squadSalary: 0 };
        if (!activeTeam || !activeParticipant) {
            return defaultFinancials;
        }
        
        const { totalRevenue, totalExpenses, competitionBalance, finalBalance } = getParticipantFinancialSummary(activeParticipant, financialSettings);
        
        const activePlayers = (activeTeam.players || []).filter(p => p['END CLUB'] !== 'FIM DE CARREIRA');

        const squadValue = activePlayers.reduce((acc, player) => {
            const marketValue = parsePlayerCurrency(player['VALOR DE MERCADO']);
            const finalValue = player['INFO'] === 'BASE' ? marketValue / 2 : marketValue;
            return acc + finalValue;
        }, 0);
        
        const squadSalary = activePlayers.reduce((acc, player) => {
            const salary = parsePlayerCurrency(player['SÁLARIO']);
            return acc + salary;
        }, 0);
        
        return {
            totalRevenue, 
            totalExpenses, 
            balance: finalBalance + competitionBalance,
            competitionBalance,
            squadValue,
            squadSalary,
        };
    
    }, [activeTeam, activeParticipant, financialSettings, getParticipantFinancialSummary, parsePlayerCurrency]);
    
     const trophies = useMemo((): { id: string; name: string; trophyId?: string; }[] => {
        if (!isInitialized || !activeTeam) return [];
        const managerName = activeTeam.manager;
        const coach = coachRanking.find(c => c.name === managerName);
        return coach ? coach.titles : [];
    }, [isInitialized, activeTeam, coachRanking]);
    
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
                    <span className="font-semibold text-foreground">Info Clube</span>
                </div>
                 <div className="ml-auto flex items-center gap-2">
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
                         <Card>
                            <CardContent className="p-4 flex items-center gap-4 justify-between">
                                <div className="flex items-center gap-4">
                                    <Avatar className="h-20 w-20">
                                    <AvatarImage src={activeTeam.logoUrl} alt={activeTeam.name} />
                                    <AvatarFallback>{activeTeam.abbreviation || activeTeam.name.slice(0, 2)}</AvatarFallback>
                                    </Avatar>
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-3">
                                            <h1 className="text-3xl font-bold">{activeTeam.name}</h1>
                                            {flagUrl && <Image src={flagUrl} alt={activeTeam.country || ''} width={30} height={20} className="border" />}
                                        </div>
                                        <p className="text-md text-muted-foreground flex items-center gap-2">
                                            <User className="h-4 w-4" />
                                            {activeTeam.manager}
                                        </p>
                                        <p className="text-sm text-muted-foreground flex items-center gap-2">
                                            <Package className="h-4 w-4" /> 
                                            {packName}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    {activeTeam.uniformHomeUrl && <Image src={activeTeam.uniformHomeUrl} alt="Uniforme Home" width={100} height={100} className="object-contain" unoptimized />}
                                    {activeTeam.uniformAwayUrl && <Image src={activeTeam.uniformAwayUrl} alt="Uniforme Away" width={100} height={100} className="object-contain" unoptimized />}
                                    {activeTeam.uniformThirdUrl && <Image src={activeTeam.uniformThirdUrl} alt="Uniforme Third" width={100} height={100} className="object-contain" unoptimized />}
                                </div>
                            </CardContent>
                         </Card>

                        <SquadStatsCard 
                            team={activeTeam} 
                            players={activeTeam.players || []} 
                            coachRanking={coachRanking} 
                        />
                        
                        <FinancialCard 
                            balance={overallFinancials.balance}
                            competitionBalance={overallFinancials.competitionBalance}
                            squadValue={overallFinancials.squadValue}
                            totalRevenue={overallFinancials.totalRevenue}
                            totalExpenses={overallFinancials.totalExpenses}
                            squadSalary={overallFinancials.squadSalary}
                        />

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                             <SquadCompositionCard players={activeTeam.players || []} />
                             <SquadBallStatsCard players={activeTeam.players || []} />
                        </div>
                        
                        <div className="space-y-6">
                            <StadiumCard team={activeTeam} />
                            <KeyPlayers team={activeTeam} players={activeTeam.players || []} />
                            <TrophyCabinet trophies={trophies} />
                            <PastMatches team={activeTeam} championships={championships} />
                            <UpcomingMatches team={activeTeam} championships={championships} />
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
