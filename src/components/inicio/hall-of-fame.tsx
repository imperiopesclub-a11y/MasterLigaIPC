
"use client";

import React from 'react';
import { useChampionships } from '@/context/championships-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Trophy, Shield, Star, Award, Handshake } from 'lucide-react';
import { PlayerAvatar } from '../player/player-avatar';
import { Separator } from '../ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import Image from 'next/image';


export default function HallOfFame() {
    const { hallOfFame } = useChampionships();

    const stats = [
        {
            label: "Artilheiro",
            player: hallOfFame.topScorer,
            value: `${hallOfFame.topScorer.count} Gols`,
            icon: Award,
        },
        {
            label: "Craque da Temporada",
            player: hallOfFame.mvp,
            value: `${hallOfFame.mvp.count} Prêmios MVP`,
            icon: Star,
        },
        {
            label: "Garçom do Ano",
            player: hallOfFame.topAssister,
            value: `${hallOfFame.topAssister.count} Assist.`,
            icon: Handshake,
        }
    ];

    return (
        <Card className="xl:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div>
                    <CardTitle className="text-lg font-medium">Hall da Fama da Temporada</CardTitle>
                    <CardDescription>Os maiores destaques individuais e coletivos.</CardDescription>
                </div>
                <Trophy className="h-6 w-6 text-yellow-500" />
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                    {stats.map(stat => (
                        <div key={stat.label} className="p-3 rounded-lg bg-muted/50">
                            <div className="flex items-center gap-2 mb-2">
                                <stat.icon className="h-5 w-5 text-primary" />
                                <p className="text-sm font-semibold text-muted-foreground">{stat.label}</p>
                            </div>
                            {stat.player && stat.player.name !== 'N/A' ? (
                                <div className="flex items-center gap-3">
                                     <PlayerAvatar player={stat.player.player} className="w-12 h-12" />
                                    <div className="flex-1">
                                        <p className="font-bold truncate">{stat.player.name}</p>
                                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                           {stat.player.teamLogo ? (
                                                <Image src={stat.player.teamLogo} alt={stat.player.teamName} width={16} height={16} className="h-4 w-4"/>
                                            ) : (
                                                <Shield className="h-3 w-3"/>
                                            )}
                                            <span className="truncate">{stat.player.teamName}</span>
                                        </div>
                                        <p className="text-xs font-semibold text-primary">{stat.value}</p>
                                    </div>
                                </div>
                            ) : (
                                <p className="text-sm text-muted-foreground pt-1">A definir</p>
                            )}
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}
