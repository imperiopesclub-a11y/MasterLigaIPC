
"use client";

import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { User, Star, Trophy, Medal, Gem, Captions } from 'lucide-react';
import type { Player, TeamDataWithGroup } from '@/hooks/use-championships-manager';
import { PlayerAvatar } from '../player/player-avatar';
import { useCurrency } from '@/hooks/use-currency';
import { calculateAge } from '@/lib/utils';
import { cn } from '@/lib/utils';

interface KeyPlayersProps {
    team: TeamDataWithGroup;
    players: Player[];
}

const StarRating = ({ rating }: { rating: number }) => {
    const totalStars = 5;
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;
    const emptyStars = totalStars - fullStars - (hasHalfStar ? 1 : 0);

    return (
        <div className="flex justify-start items-center">
            {[...Array(fullStars)].map((_, i) => (
                <Star key={`full-${i}`} className="h-4 w-4 text-yellow-400 fill-yellow-400" />
            ))}
            {[...Array(Math.max(0, emptyStars))].map((_, i) => (
                 <Star key={`empty-${i}`} className="h-4 w-4 text-gray-300 dark:text-gray-600" />
            ))}
        </div>
    );
};


const PlayerHighlightCard = ({ title, player, Icon }: { title: string; player: Player | null, Icon: React.ElementType }) => {
    const { formatCurrency, parsePlayerCurrency } = useCurrency();

    if (!player) {
        return (
            <div className={"p-3 rounded-lg flex items-center gap-3 bg-card border"}>
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center"><User className="h-6 w-6 text-muted-foreground"/></div>
                <div>
                    <p className="text-xs font-bold text-yellow-500 uppercase flex items-center gap-1.5"><Icon className="h-4 w-4" />{title}</p>
                    <p className="text-sm text-muted-foreground">Não definido</p>
                </div>
            </div>
        );
    }
    
    const potential = parseFloat(String(player['POTENCIAL']).replace(',', '.'));

    return (
         <div className={"p-3 rounded-lg flex items-center justify-between gap-3 bg-card border"}>
            <div className="flex items-center gap-3">
                 <PlayerAvatar player={player} className="w-12 h-12" />
                 <div>
                    <p className="text-xs font-bold text-yellow-500 uppercase flex items-center gap-1.5"><Icon className="h-4 w-4" />{title}</p>
                    <p className="font-semibold text-md leading-tight">{player.NOME}</p>
                 </div>
            </div>
            <div className="text-right">
                <p className="font-bold text-sm">{formatCurrency(parsePlayerCurrency(player['VALOR DE MERCADO']))}</p>
                <p className="text-xs text-muted-foreground">{formatCurrency(parsePlayerCurrency(player['SÁLARIO']))}</p>
                <StarRating rating={!isNaN(potential) ? potential : 0} />
            </div>
         </div>
    )
}

export default function KeyPlayers({ team, players }: KeyPlayersProps) {

    const keyPlayers = useMemo(() => {
        if (!team) return { captain: null, viceCaptain: null, keyPlayer: null, youngProspect: null };

        const getPlayer = (id: string | undefined) => id ? players.find(p => p.id === id) || null : null;

        return {
            captain: getPlayer(team.captainId),
            viceCaptain: getPlayer(team.viceCaptainId),
            keyPlayer: getPlayer(team.keyPlayerId),
            youngProspect: getPlayer(team.youngProspectId),
        }
    }, [team, players]);

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Trophy/> Jogadores Destaque</CardTitle>
                <CardDescription>Os pilares da sua equipe definidos por você.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
                <PlayerHighlightCard title="Capitão" player={keyPlayers.captain} Icon={Captions} />
                <PlayerHighlightCard title="Vice-Capitão" player={keyPlayers.viceCaptain} Icon={Medal} />
                <PlayerHighlightCard title="Jogador Chave" player={keyPlayers.keyPlayer} Icon={Star} />
                <PlayerHighlightCard title="Jovem Promessa" player={keyPlayers.youngProspect} Icon={Gem} />
            </CardContent>
        </Card>
    );
}
