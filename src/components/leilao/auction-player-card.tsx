
"use client";

import React, { useMemo } from 'react';
import type { Auction, Player, Participant } from '@/hooks/use-championships-manager';
import { useCurrency } from '@/hooks/use-currency';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PlayerAvatar } from '@/components/player/player-avatar';
import { Badge } from '@/components/ui/badge';
import { Wallet, Timer } from 'lucide-react';

interface AuctionPlayerCardProps {
    auction: Auction;
    player: Player | null;
    participants: Participant[];
    timeLeft: number | null;
}

const AuctionPlayerCard: React.FC<AuctionPlayerCardProps> = ({ auction, player, participants, timeLeft }) => {
    const { formatCurrency } = useCurrency();

    const currentTurnTeamId = auction.status === 'active' ? auction.turnOrder[auction.currentTurnIndex] : null;
    const currentTurnTeam = currentTurnTeamId ? participants.flatMap(p => p.teamsInfo).find(ti => ti.team.id === currentTurnTeamId)?.team : null;
    
    const highestBidderTeam = auction.highestBid?.teamId ? participants.flatMap(p => p.teamsInfo).find(ti => ti.team.id === auction.highestBid?.teamId)?.team : null;

    const currentTurnTeamBalance = useMemo(() => {
        if (!currentTurnTeam) return 0;
        return currentTurnTeam.budget || 0;
    }, [currentTurnTeam]);
    
    return (
        <Card>
            <CardHeader>
                <CardTitle>Jogador em Disputa</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col md:flex-row items-center justify-around gap-6 p-6">
                <div className="flex flex-col items-center">
                    <PlayerAvatar player={player} className="h-24 w-24" />
                    <h3 className="text-xl font-bold mt-2">{player?.NOME || 'Nenhum'}</h3>
                    <p className="text-sm text-muted-foreground">{player ? `OVR: ${player.OVERALL} | POS: ${player.POS}` : 'Aguardando início'}</p>
                </div>
                <div className="text-center space-y-2">
                    <p className="text-sm text-muted-foreground">Lance Atual</p>
                    <p className="text-4xl font-bold">{formatCurrency(auction.highestBid?.amount || 0)}</p>
                    <Badge variant={auction.highestBid ? 'default' : 'outline'}>
                        {auction.highestBid ? `Por ${highestBidderTeam?.name || '?'}` : 'Nenhum lance'}
                    </Badge>
                </div>
                <div className="text-center space-y-2">
                    <p className="text-sm text-muted-foreground">É a vez de:</p>
                    <p className="text-lg font-semibold">{auction.status === 'active' ? (currentTurnTeam?.name || 'Aguardando...') : 'Aguardando Início'}</p>
                    {currentTurnTeam && (
                        <p className="text-xs text-muted-foreground flex items-center justify-center gap-1"><Wallet className="h-3 w-3" /> {formatCurrency(currentTurnTeamBalance)}</p>
                    )}
                    <div className="flex items-center justify-center gap-1 text-muted-foreground">
                        <Timer className="h-4 w-4"/>
                        <span className="font-mono text-lg">{auction.status === 'active' && timeLeft !== null ? `${timeLeft}s` : '--'}</span>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

export default React.memo(AuctionPlayerCard);
