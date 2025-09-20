
"use client";

import React from 'react';
import { useChampionships } from '@/context/championships-context';
import Link from 'next/link';
import { Newspaper, Goal, Star, Trophy, Shield } from 'lucide-react';
import { Skeleton } from '../ui/skeleton';
import Image from 'next/image';
import { Carousel, CarouselContent, CarouselItem } from '@/components/ui/carousel';
import Autoplay from "embla-carousel-autoplay";
import { Card, CardContent } from '../ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Separator } from '../ui/separator';
import { PlayerAvatar } from '../player/player-avatar';


export default function NewsTicker() {
    const { news, isInitialized, getPlayerById, championships } = useChampionships();

    const finishedChampionshipIds = new Set(championships.filter(c => c && c.finished).map(c => c.id));

    if (!isInitialized) {
        return <Skeleton className="h-48 w-full rounded-lg" />;
    }

    const relevantNews = news.filter(item => {
        // Only show championship end news and ensure the championship still exists and is finished.
        return item.relatedEvent?.type === 'championship_end' &&
               item.relatedEvent.championshipId &&
               finishedChampionshipIds.has(item.relatedEvent.championshipId);
    });

    if (relevantNews.length === 0 && isInitialized) {
        return (
            <div className="bg-card border rounded-lg p-4 flex items-center justify-center text-sm text-muted-foreground min-h-[96px]">
                <Newspaper className="h-5 w-5 mr-2" />
                <span>Nenhuma notícia de final de campeonato para exibir.</span>
            </div>
        );
    }
    
    const renderMatchHighlights = (matchDetails: any) => {
        if (!matchDetails || (!matchDetails.details?.goals?.length && !matchDetails.details?.motm?.playerId)) return null;

        return (
             <div className="grid grid-cols-2 gap-4 text-xs mt-2">
                <div>
                    {matchDetails.details?.goals && matchDetails.details.goals.length > 0 && (
                        <>
                            <h4 className="font-semibold flex items-center gap-1 mb-1"><Goal className="h-3 w-3"/> Gols</h4>
                            <ul className="space-y-1">{matchDetails.details.goals.map((g: any, i: number) => {
                                const player = getPlayerById(g.playerId);
                                return <li key={i} className="truncate">{player?.NOME || 'Desconhecido'}</li>
                            })}</ul>
                        </>
                    )}
                </div>
                 <div>
                    {matchDetails.details?.motm?.playerId && (
                        <>
                            <h4 className="font-semibold flex items-center gap-1 mb-1"><Star className="h-3 w-3"/> Craque do Jogo</h4>
                            <p className="truncate">{getPlayerById(matchDetails.details.motm.playerId)?.NOME || 'Desconhecido'}</p>
                        </>
                    )}
                </div>
            </div>
        );
    }


    return (
        <Carousel
            plugins={[Autoplay({ delay: 8000, stopOnInteraction: true })]}
            className="w-full"
            opts={{ loop: true }}
        >
            <CarouselContent>
                {relevantNews.map((item, index) => {
                    const { finalMatchDetails } = item.relatedEvent || {};
                    
                    return (
                        <CarouselItem key={`${item.id}-${index}`}>
                            <Link href="/caixa-de-entrada" className="block w-full">
                                <Card className="hover:bg-muted/50 transition-colors">
                                    <CardContent className="flex flex-col items-center justify-center text-center p-4 min-h-[180px]">
                                         <div className="w-full flex-shrink-0 flex flex-col items-center justify-center">
                                            <Image 
                                                src={item.source.logo} 
                                                alt={item.source.name} 
                                                width={140} 
                                                height={60}
                                                className="object-contain h-12 w-auto"
                                                unoptimized
                                            />
                                            <p className="font-bold text-lg leading-tight mt-2 text-center">{item.headline}</p>
                                             <p className="text-sm text-muted-foreground mt-2 max-w-xl">{item.article}</p>
                                        </div>
                                        
                                        {finalMatchDetails && (
                                            <div className="w-full mt-3 pt-3 border-t border-dashed">
                                                <div className="grid grid-cols-3 gap-2 items-center text-sm">
                                                    <div className="flex flex-col items-center gap-1 text-center">
                                                         <Avatar className="h-10 w-10"><AvatarImage src={finalMatchDetails.championLogo} /><AvatarFallback><Trophy/></AvatarFallback></Avatar>
                                                        <span className="font-semibold text-xs max-w-[120px] truncate">{finalMatchDetails.championName}</span>
                                                    </div>
                                                    <div className="font-bold text-xl">
                                                        {finalMatchDetails.scoreA} x {finalMatchDetails.scoreB}
                                                    </div>
                                                    <div className="flex flex-col items-center gap-1 text-center">
                                                        <Avatar className="h-10 w-10"><AvatarImage src={finalMatchDetails.opponentLogo} /><AvatarFallback><Shield/></AvatarFallback></Avatar>
                                                        <span className="font-semibold text-xs max-w-[120px] truncate">{finalMatchDetails.opponentName}</span>
                                                    </div>
                                                </div>
                                                 {finalMatchDetails.championKeyPlayer && finalMatchDetails.opponentKeyPlayer && (
                                                    <div className="mt-2 pt-2 border-t border-dashed">
                                                        <h4 className="font-semibold text-xs text-center mb-1">Destaques</h4>
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <div className="flex items-center gap-2">
                                                                <PlayerAvatar player={finalMatchDetails.championKeyPlayer.player} className="h-8 w-8"/>
                                                                <div>
                                                                    <p className="text-xs font-semibold leading-tight">{finalMatchDetails.championKeyPlayer.name}</p>
                                                                    <p className="text-[10px] text-muted-foreground">OVR {finalMatchDetails.championKeyPlayer.overall}</p>
                                                                </div>
                                                            </div>
                                                            <div className="flex items-center gap-2">
                                                                <PlayerAvatar player={finalMatchDetails.opponentKeyPlayer.player} className="h-8 w-8"/>
                                                                <div>
                                                                    <p className="text-xs font-semibold leading-tight">{finalMatchDetails.opponentKeyPlayer.name}</p>
                                                                    <p className="text-[10px] text-muted-foreground">OVR {finalMatchDetails.opponentKeyPlayer.overall}</p>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                 )}
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            </Link>
                        </CarouselItem>
                    );
                })}
            </CarouselContent>
        </Carousel>
    );
}
