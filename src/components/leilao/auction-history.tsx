
"use client";

import React from 'react';
import type { Auction, Player, Participant } from '@/hooks/use-championships-manager';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { PlayCircle, Gavel, X, Check, Hammer, CheckCircle, XCircle } from 'lucide-react';
import { PlayerAvatar } from '../player/player-avatar';

interface AuctionHistoryProps {
    isMounted: boolean;
    auction: Auction | null | undefined;
    upcomingPlayers: Player[];
    participants: Participant[];
}

const AuctionHistory: React.FC<AuctionHistoryProps> = ({ isMounted, auction, upcomingPlayers, participants }) => {

    const renderAuctionHistoryEvents = () => {
        if (!auction || auction.history.length === 0) {
             return <p className="text-muted-foreground text-center py-4">Os eventos do leilão aparecerão aqui.</p>;
        }
        return auction.history.slice().reverse().map((event, index) => {
            let icon;
            switch(event.type) {
                case 'start': icon = <PlayCircle className="h-4 w-4 text-blue-500" />; break;
                case 'bid': icon = <Gavel className="h-4 w-4 text-green-500" />; break;
                case 'pass': icon = <X className="h-4 w-4 text-gray-500" />; break;
                case 'win': icon = <Check className="h-4 w-4 text-yellow-500" />; break;
                case 'end': icon = <CheckCircle className="h-4 w-4 text-red-500"/>; break;
                case 'cancel': icon = <XCircle className="h-4 w-4 text-destructive"/>; break;
                default: icon = <Hammer className="h-4 w-4" />;
            }
            return (
                 <div key={event.timestamp + index} className="flex items-start gap-2">
                    {icon}
                    <p className="text-xs flex-1">{event.message}</p>
                    <time className="text-xs text-muted-foreground">{new Date(event.timestamp).toLocaleTimeString()}</time>
                </div>
            )
        });
    }

    return (
        <div className="lg:col-span-1">
            <Card>
                 <CardHeader>
                    <CardTitle>Ordem e Histórico</CardTitle>
                    <CardDescription>Fila de lances e eventos do leilão.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                     <div>
                        <h4 className="font-semibold mb-2">Próximos no Leilão</h4>
                         <div className="space-y-2 text-sm">
                            {!isMounted ? <Skeleton className="h-24 w-full" /> : upcomingPlayers.length > 0 ? (
                                upcomingPlayers.map(player => (
                                    <div key={player.id} className="flex items-center gap-2 p-1 bg-muted/50 rounded-md">
                                         <PlayerAvatar player={player} className="h-8 w-8" />
                                        <div>
                                            <p className="font-medium text-xs">{player.NOME}</p>
                                            <p className="text-xs text-muted-foreground">OVR: {player.OVERALL}</p>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <p className="text-muted-foreground text-center text-xs py-4">Fim da lista de jogadores.</p>
                            )}
                        </div>
                    </div>
                    <Separator />
                    <div>
                        <h4 className="font-semibold mb-2">Ordem dos Lances</h4>
                        <div className="space-y-2 text-sm">
                            {!isMounted || !auction ? <Skeleton className="h-24 w-full" /> : auction.turnOrder.map((teamId, index) => {
                                const team = participants.flatMap(p => p.teamsInfo).find(ti => ti.team.id === teamId)?.team;
                                return (
                                    <p key={teamId} className={cn("p-1 rounded-md", index === auction.currentTurnIndex && auction.status === 'active' && "bg-primary/20 font-bold")}>
                                        {index + 1}. {team?.name || 'Desconhecido'}
                                    </p>
                                )
                            })}
                        </div>
                    </div>
                    <Separator/>
                     <div>
                        <h4 className="font-semibold mb-2">Histórico Recente</h4>
                         <div className="space-y-2 text-sm">
                            {!isMounted ? <Skeleton className="h-32 w-full" /> : renderAuctionHistoryEvents()}
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

export default React.memo(AuctionHistory);

    