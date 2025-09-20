
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import type { Auction, Player, Participant } from '@/hooks/use-championships-manager';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DollarSign, TrendingUp } from 'lucide-react';
import { useCurrency } from '@/hooks/use-currency';
import { useToast } from '@/hooks/use-toast';
import { useCurrentUser } from '@/hooks/use-current-user';

interface AuctionActionsProps {
    auction: Auction;
    player: Player | null;
    participants: Participant[];
    onPlaceBid: (auctionId: string, teamId: string, amount: number) => void;
    onPassTurn: (auctionId: string, teamId: string) => void;
}

const AuctionActions: React.FC<AuctionActionsProps> = ({ auction, player, participants, onPlaceBid, onPassTurn }) => {
    const { formatCurrency, parsePlayerCurrency } = useCurrency();
    const { toast } = useToast();
    const { activeTeam, activeParticipant } = useCurrentUser();

    const [bidAmount, setBidAmount] = useState('');

    const currentTurnTeamId = auction.status === 'active' ? auction.turnOrder[auction.currentTurnIndex] : null;
    const isMyTurn = !!currentTurnTeamId && !!activeTeam && activeTeam.id === currentTurnTeamId;
    
    const minimumNextBid = useMemo(() => {
        if (!auction || !player) return 0;
        const customInitialBid = auction.initialBids?.[player.id];
        const playerMarketValue = parsePlayerCurrency(player['VALOR DE MERCADO']);
        const baseValue = customInitialBid || playerMarketValue || 0;
        if (!auction.highestBid) return baseValue;
        const increment = auction.highestBid.amount * (auction.bidIncrementPercentage / 100);
        const calculatedBid = Math.ceil((auction.highestBid.amount + increment) / 1000) * 1000;
        return Math.max(calculatedBid, auction.highestBid.amount + 1000); 
    }, [auction, player, parsePlayerCurrency]);

    useEffect(() => {
        if (isMyTurn && minimumNextBid > 0) {
            setBidAmount(String(minimumNextBid));
        } else {
            setBidAmount('');
        }
    }, [isMyTurn, minimumNextBid]);

    const handlePlaceBid = () => {
        if (!isMyTurn || !activeTeam) return;
        const amount = parseInt(bidAmount, 10);
        if (isNaN(amount)) {
            toast({ title: "Valor Inválido", description: "Por favor, insira um valor numérico para o lance.", variant: "destructive" });
            return;
        }
        if (amount > (activeTeam.budget || 0)) {
            toast({ title: "Saldo Insuficiente", description: "Você não tem orçamento para este lance.", variant: "destructive"});
            return;
        }
        onPlaceBid(auction.id, activeTeam.id!, amount);
        setBidAmount('');
    };

    const handlePassTurn = useCallback(() => {
        if (!isMyTurn || !activeTeam) return;
        onPassTurn(auction.id, activeTeam.id!);
    }, [auction.id, isMyTurn, activeTeam, onPassTurn]);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Painel de Ações</CardTitle>
                <CardDescription>
                    {isMyTurn ? "É seu turno para dar um lance!" : "Aguardando outros jogadores..."}
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex items-center gap-4">
                    <div className="relative flex-grow">
                        <DollarSign className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input 
                            type="number" 
                            placeholder="Seu lance" 
                            className="pl-8" 
                            disabled={!isMyTurn}
                            value={bidAmount}
                            onChange={(e) => setBidAmount(e.target.value)}
                            min={minimumNextBid}
                        />
                    </div>
                    <Button disabled={!isMyTurn} onClick={handlePlaceBid}>Dar Lance</Button>
                    <Button variant="outline" disabled={!isMyTurn} onClick={handlePassTurn}>Passar a Vez</Button>
                </div>
                {isMyTurn && (
                    <p className="text-sm text-muted-foreground flex items-center gap-2">
                        <TrendingUp className="h-4 w-4" />
                        Lance mínimo sugerido: {formatCurrency(minimumNextBid)}
                    </p>
                )}
            </CardContent>
        </Card>
    );
}

export default React.memo(AuctionActions);

    