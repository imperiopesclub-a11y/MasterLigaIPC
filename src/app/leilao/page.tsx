

"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { Home, ChevronRight, Gavel, PlayCircle, XCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useChampionships, type Player } from '@/context/championships-context';
import StartAuctionModal from '@/components/leilao/start-auction-modal';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useLeagueSettings } from '@/hooks/use-league-settings';
import { useCurrentUser } from '@/hooks/use-current-user';
import CountdownTimer from '@/components/ui/countdown-timer';
import AuctionStatus from '@/components/leilao/auction-status';
import AuctionPlayerCard from '@/components/leilao/auction-player-card';
import AuctionActions from '@/components/leilao/auction-actions';
import AuctionHistory from '@/components/leilao/auction-history';
import HeaderProfileMenu from '@/components/layout/header-profile-menu';


export default function LeilaoPage() {
    const { auctions, placeBid, passTurn, cancelAuction, participants, getPlayerById } = useChampionships();
    const { settings: leagueSettings, isInitialized: leagueSettingsInitialized, updateSettings: updateLeagueSettings } = useLeagueSettings();
    const { toast } = useToast();
    const { isInitialized: userIsInitialized, adminUser } = useCurrentUser();
    
    const [isMounted, setIsMounted] = useState(false);
    const [timeLeft, setTimeLeft] = useState<number | null>(null);

    const isInitialized = leagueSettingsInitialized && userIsInitialized;
    const isUserAdmin = adminUser?.role === 'ADM';

    const activeOrPendingAuction = useMemo(() => (auctions || []).find(a => a.status === 'active' || a.status === 'pending'), [auctions]);

    // Use a ref to hold the latest version of the passTurn function to avoid stale closures
    const passTurnRef = useRef(passTurn);
    useEffect(() => {
        passTurnRef.current = passTurn;
    }, [passTurn]);

    const handlePassTurnCallback = useCallback(() => {
        if (activeOrPendingAuction && activeOrPendingAuction.status === 'active') {
            const currentTurnTeamId = activeOrPendingAuction.turnOrder[activeOrPendingAuction.currentTurnIndex];
            if (currentTurnTeamId) {
                // Wrap state update to ensure it's not called directly during render
                setTimeout(() => passTurnRef.current(activeOrPendingAuction.id, currentTurnTeamId), 0);
            }
        }
    }, [activeOrPendingAuction]);

    useEffect(() => {
        if (!activeOrPendingAuction || activeOrPendingAuction.status !== 'active') {
            setTimeLeft(null);
            return;
        }

        const auctionTurnDuration = leagueSettings.auctionTurnDuration || 60;
        setTimeLeft(auctionTurnDuration);

        const timer = setInterval(() => {
            setTimeLeft(prevTime => {
                if (prevTime !== null && prevTime <= 1) {
                    clearInterval(timer);
                    handlePassTurnCallback();
                    return 0;
                }
                return prevTime !== null ? prevTime - 1 : 0;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [
        activeOrPendingAuction?.id, 
        activeOrPendingAuction?.status, 
        activeOrPendingAuction?.currentTurnIndex, 
        leagueSettings.auctionTurnDuration,
        handlePassTurnCallback
    ]);


    useEffect(() => {
        setIsMounted(true);
    }, []);
    
    const handleCancelAuction = useCallback(() => {
        if (!activeOrPendingAuction) return;
        cancelAuction(activeOrPendingAuction.id);
        toast({
            title: "Leilão Desativado",
            description: "O leilão foi cancelado e as configurações zeradas.",
            variant: "destructive"
        });
    }, [activeOrPendingAuction, cancelAuction, toast]);
    
    const handleAuctionClose = useCallback(() => {
        updateLeagueSettings({ isAuctionOpen: false, auctionEnd: null });
    }, [updateLeagueSettings]);
    

    const currentPlayerData = useMemo((): Player | null => {
        if (!activeOrPendingAuction) return null;
        const currentPlayerId = activeOrPendingAuction.playerIds[activeOrPendingAuction.currentPlayerIndex];
        return getPlayerById(currentPlayerId);
    }, [activeOrPendingAuction, getPlayerById]);

    const upcomingPlayers = useMemo(() => {
        if (!activeOrPendingAuction) return [];
        const nextPlayerIndex = activeOrPendingAuction.currentPlayerIndex + 1;
        return activeOrPendingAuction.playerIds
            .slice(nextPlayerIndex, nextPlayerIndex + 5)
            .map(id => getPlayerById(id))
            .filter((p): p is Player => !!p);
    }, [activeOrPendingAuction, getPlayerById]);
    

    return (
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
            <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
                <div className="flex items-center gap-2">
                    <Link href="/" className="text-muted-foreground hover:text-foreground">
                        <Home className="h-5 w-5" />
                    </Link>
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    <span className="font-semibold text-foreground">Leilão</span>
                </div>
                <div className="ml-auto flex items-center gap-2">
                    <HeaderProfileMenu />
                </div>
            </header>
            <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-6">
                {isInitialized && leagueSettings.isAuctionOpen && leagueSettings.auctionEnd && (
                     <CountdownTimer 
                        targetDate={leagueSettings.auctionEnd}
                        onEnd={handleAuctionClose}
                        prefix="O leilão se encerra em:"
                     />
                )}
                 <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Main Auction Area */}
                    <div className="lg:col-span-2 space-y-6">
                        <Card>
                            <CardHeader className="flex flex-row justify-between items-start">
                                <div>
                                    <CardTitle className="flex items-center gap-2">
                                        <Gavel className="text-primary" />
                                        Mesa do Leilão
                                    </CardTitle>
                                    <CardDescription>
                                        Status atual do leilão em andamento.
                                    </CardDescription>
                                </div>
                                {isUserAdmin && (
                                    <div className="flex gap-2">
                                        {isMounted && activeOrPendingAuction && (
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="destructive">
                                                        <XCircle className="mr-2 h-4 w-4"/> Desativar Leilão
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Desativar Leilão?</AlertDialogTitle>
                                                    </AlertDialogHeader>
                                                    <AlertDialogDescription>
                                                        Tem certeza que deseja desativar o leilão atual? Os jogadores não arrematados voltarão para a lista de agentes livres e as configurações de data serão limpas.
                                                    </AlertDialogDescription>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                        <AlertDialogAction onClick={handleCancelAuction}>Sim, desativar</AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        )}
                                        <StartAuctionModal>
                                            <Button disabled={isMounted && !!activeOrPendingAuction}>
                                                <PlayCircle className="mr-2 h-4 w-4"/> Configurar Novo Leilão
                                            </Button>
                                        </StartAuctionModal>
                                    </div>
                                )}
                            </CardHeader>
                            <CardContent className="text-center p-6">
                               <AuctionStatus isMounted={isMounted} auction={activeOrPendingAuction} />
                            </CardContent>
                        </Card>

                         {!isMounted || !activeOrPendingAuction ? (
                            <>
                                <Skeleton className="h-52 w-full" />
                                <Skeleton className="h-24 w-full" />
                            </>
                        ) : (
                            <>
                                <AuctionPlayerCard 
                                    auction={activeOrPendingAuction}
                                    player={currentPlayerData}
                                    participants={participants}
                                    timeLeft={timeLeft}
                                />
                                <AuctionActions 
                                    auction={activeOrPendingAuction}
                                    onPlaceBid={placeBid}
                                    onPassTurn={passTurn}
                                    participants={participants}
                                    player={currentPlayerData}
                                />
                            </>
                         )}
                    </div>

                    {/* History / Turn Order */}
                    <AuctionHistory 
                        isMounted={isMounted}
                        auction={activeOrPendingAuction}
                        upcomingPlayers={upcomingPlayers}
                        participants={participants}
                    />
                </div>
            </main>
        </div>
    );
}
