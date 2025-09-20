

"use client";

import React from 'react';
import Link from 'next/link';
import { Button, buttonVariants } from '@/components/ui/button';
import HeaderProfileMenu from '@/components/layout/header-profile-menu';
import { useChampionships } from '@/context/championships-context';
import { Skeleton } from '@/components/ui/skeleton';
import NewsTicker from '@/components/inicio/news-ticker';
import UpcomingMatches from '@/components/inicio/upcoming-matches';
import MarketStatus from '@/components/inicio/market-status';
import { Home } from 'lucide-react';
import LeagueStats from '@/components/inicio/league-stats';


export default function InicioPage() {
    const { isInitialized } = useChampionships();

    return (
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
            <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
                <div className="flex items-center gap-2">
                    <Home className="h-5 w-5" />
                    <span className="font-semibold text-foreground">Início</span>
                </div>
                 <div className="ml-auto flex items-center gap-2">
                    <HeaderProfileMenu />
                </div>
            </header>

            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
               <div className="mx-auto w-full max-w-screen-2xl space-y-6">
                    <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-4">
                       {isInitialized ? (
                            <LeagueStats />
                        ) : (
                             <>
                               <Skeleton className="h-24 w-full" />
                               <Skeleton className="h-24 w-full" />
                               <Skeleton className="h-24 w-full" />
                               <Skeleton className="h-24 w-full" />
                            </>
                        )}
                    </div>
                     <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-2">
                       {isInitialized ? (
                            <MarketStatus />
                        ) : (
                             <>
                               <Skeleton className="h-24 w-full" />
                               <Skeleton className="h-24 w-full" />
                            </>
                        )}
                    </div>
                    
                     {isInitialized ? (
                         <NewsTicker />
                    ) : (
                        <Skeleton className="h-20 w-full" />
                    )}

                    <div className="grid grid-cols-1 gap-6 md:gap-8">
                         <div className="min-h-[400px]">
                            {isInitialized ? <UpcomingMatches /> : <Skeleton className="h-full w-full" />}
                        </div>
                    </div>
               </div>
            </main>
        </div>
    );
}
