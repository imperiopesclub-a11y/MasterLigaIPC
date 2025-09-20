
"use client";

import React from 'react';
import { useLeagueSettings } from '@/hooks/use-league-settings';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Store, Lock, Gavel } from 'lucide-react';
import CountdownTimer from '../ui/countdown-timer';

export default function MarketStatus() {
    const { settings, isInitialized, updateSettings } = useLeagueSettings();

    const handleMarketEnd = () => updateSettings({ isMarketOpen: false });
    const handleAuctionEnd = () => updateSettings({ isAuctionOpen: false });

    const marketOpen = settings.isMarketOpen;
    const auctionOpen = settings.isAuctionOpen;
    const marketEndDate = settings.marketEnd;
    const auctionEndDate = settings.auctionEnd;

    return (
        <>
            <Card className="col-span-1">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Mercado</CardTitle>
                    <Store className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    {marketOpen ? (
                        marketEndDate ? (
                            <CountdownTimer 
                                targetDate={marketEndDate}
                                onEnd={handleMarketEnd}
                                prefix="Fecha em:"
                            />
                        ) : (
                            <div className="text-2xl font-bold text-green-500">Aberto</div>
                        )
                    ) : (
                        <div className="text-2xl font-bold text-red-500 flex items-center gap-2"><Lock className="h-6 w-6"/> Fechado</div>
                    )}
                    <p className="text-xs text-muted-foreground">Status do mercado de transferências</p>
                </CardContent>
            </Card>
             <Card className="col-span-1">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Leilão</CardTitle>
                    <Gavel className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                     {auctionOpen ? (
                        auctionEndDate ? (
                            <CountdownTimer 
                                targetDate={auctionEndDate}
                                onEnd={handleAuctionEnd}
                                prefix="Fecha em:"
                            />
                        ) : (
                            <div className="text-2xl font-bold text-green-500">Aberto</div>
                        )
                    ) : (
                        <div className="text-2xl font-bold text-red-500 flex items-center gap-2"><Lock className="h-6 w-6"/> Fechado</div>
                    )}
                    <p className="text-xs text-muted-foreground">Status da janela de leilões</p>
                </CardContent>
            </Card>
        </>
    );
}
