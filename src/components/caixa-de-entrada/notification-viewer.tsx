

"use client";

import React from 'react';
import { type Notification, type NewsItem, type Offer, type Match } from '@/hooks/use-championships-manager';
import { useChampionships } from '@/context/championships-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Separator } from '../ui/separator';
import { useCurrency } from '@/hooks/use-currency';
import { ArrowLeftRight, ArrowRight, DollarSign, Handshake, Goal, Star, ShieldAlert, Trophy, Shield } from 'lucide-react';
import { PlayerAvatar } from '../player/player-avatar';
import Image from 'next/image';

interface NotificationViewerProps {
    notification: Notification | null;
    newsItem: NewsItem | null;
}

const renderPlayerList = (playerIds: string[], getPlayerById: (id: string) => any) => {
    if (!playerIds || playerIds.length === 0) return <p className="text-sm text-muted-foreground text-center">Nenhum jogador</p>;
    return playerIds.map(pId => {
        const p = getPlayerById(pId);
        if (!p) return null;
        return (
            <div key={p.id} className="flex items-center gap-2 text-xs">
                <PlayerAvatar player={p} className="h-5 w-5" />
                <span className="font-medium">{p.NOME}</span>
                <span className="text-muted-foreground">(OVR {p.OVERALL})</span>
            </div>
        )
    });
}

const OfferDetails = ({ offer }: { offer: Offer | null }) => {
    const { getPlayerById, getTeamById } = useChampionships();
    const { formatCurrency } = useCurrency();
    
    if (!offer) return <p>Proposta não encontrada.</p>;

    if (offer.type === 'trade') {
        const fromTeam = getTeamById(offer.fromTeamId);
        const toTeam = getTeamById(offer.toTeamId);
        if (!fromTeam || !toTeam) return null;

        return (
            <Card>
                 <CardHeader>
                    <CardTitle>Detalhes da Proposta de Troca</CardTitle>
                    <CardDescription>Status: {offer.status}</CardDescription>
                </CardHeader>
                 <CardContent className="p-4 flex flex-col items-center justify-between gap-4">
                    <div className="flex-1 grid grid-cols-[1fr_auto_1fr] items-center gap-2 w-full">
                         <div className="flex flex-col items-center gap-2 p-2 rounded-lg bg-muted/50">
                             <div className="flex items-center gap-2 font-semibold text-sm">
                                 <Avatar className="w-6 h-6"><AvatarImage src={fromTeam.logoUrl}/></Avatar>
                                 <span>{fromTeam.name} envia</span>
                             </div>
                             <Separator/>
                             {renderPlayerList(offer.playersOffered || [], getPlayerById)}
                             {offer.cashOffered && offer.cashOffered > 0 && (
                                <div className="flex items-center gap-1 text-sm font-semibold text-green-600">
                                     <DollarSign className="h-4 w-4"/> {formatCurrency(offer.cashOffered)}
                                </div>
                             )}
                         </div>
                          <ArrowLeftRight className="h-6 w-6 text-muted-foreground mx-auto" />
                         <div className="flex flex-col items-center gap-2 p-2 rounded-lg bg-muted/50">
                             <div className="flex items-center gap-2 font-semibold text-sm">
                                 <Avatar className="w-6 h-6"><AvatarImage src={toTeam.logoUrl}/></Avatar>
                                 <span>{toTeam.name} envia</span>
                             </div>
                             <Separator/>
                             {renderPlayerList(offer.playersRequested || [], getPlayerById)}
                             {offer.cashRequested && offer.cashRequested > 0 && (
                                 <div className="flex items-center gap-1 text-sm font-semibold text-green-600">
                                     <DollarSign className="h-4 w-4"/> {formatCurrency(offer.cashRequested)}
                                </div>
                             )}
                         </div>
                    </div>
                 </CardContent>
            </Card>
        )
    }

    const player = getPlayerById(offer.playerId!);
    const fromTeam = getTeamById(offer.fromTeamId);
    const toTeam = getTeamById(offer.toTeamId);
    
    if (!player || !fromTeam || !toTeam) return <p>Detalhes da proposta indisponíveis.</p>;

    return (
        <Card>
             <CardHeader>
                <CardTitle>Detalhes da Proposta</CardTitle>
                <CardDescription>
                    {offer.type === 'loan' ? 'Proposta de Empréstimo' : 'Proposta de Compra'} • Status: {offer.status}
                </CardDescription>
             </CardHeader>
             <CardContent className="space-y-4">
                <div className="flex items-center gap-4 p-4 rounded-md bg-muted">
                    <PlayerAvatar player={player} className="h-16 w-16" />
                    <div>
                        <h3 className="font-bold text-lg">{player.NOME}</h3>
                        <p className="text-sm text-muted-foreground">OVR: {player.OVERALL} | POS: {player.POS}</p>
                    </div>
                </div>
                 <div className="flex items-center justify-center gap-4 text-sm">
                    <div className="flex items-center gap-2">
                        <Avatar className="w-6 h-6"><AvatarImage src={fromTeam.logoUrl} /></Avatar>
                        <span>{fromTeam.name}</span>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    <div className="flex items-center gap-2">
                         <Avatar className="w-6 h-6"><AvatarImage src={toTeam.logoUrl} /></Avatar>
                        <span>{toTeam.name}</span>
                    </div>
                </div>
                <div className="text-center font-bold text-2xl">
                    {formatCurrency(offer.amount || 0)}
                </div>
             </CardContent>
        </Card>
    )
}

const MatchDetails = ({ match }: { match: Match | null }) => {
    const { getTeamById, getPlayerById } = useChampionships();

    if (!match || !match.details) return <p>Detalhes da partida não encontrados.</p>;
    
    const teamA = getTeamById(match.teamAId);
    const teamB = getTeamById(match.teamBId);
    if (!teamA || !teamB) return <p>Equipes não encontradas.</p>;
    
    const { goals, assists, cards, motm } = match.details;

    return (
         <Card>
             <CardHeader className="text-center">
                <CardTitle className="text-2xl flex items-center justify-center gap-4">
                    <span className="flex items-center gap-2">
                        <Avatar><AvatarImage src={teamA.logoUrl}/></Avatar>
                        {teamA.name}
                    </span>
                     <span className="font-mono">{match.scoreA} x {match.scoreB}</span>
                    <span className="flex items-center gap-2">
                         <Avatar><AvatarImage src={teamB.logoUrl}/></Avatar>
                        {teamB.name}
                    </span>
                </CardTitle>
             </CardHeader>
             <CardContent className="space-y-4">
                {motm?.playerId && (
                    <div className="p-3 rounded-md bg-yellow-500/10 text-center">
                        <p className="font-bold text-yellow-700 flex items-center justify-center gap-2"><Star/> Craque da Partida (MVP)</p>
                        <p>{getPlayerById(motm.playerId)?.NOME}</p>
                    </div>
                )}
                 <div className="grid grid-cols-2 gap-4">
                     <div>
                        <h4 className="font-semibold mb-2 flex items-center gap-2"><Goal/> Gols</h4>
                        <ul className="text-sm space-y-1">
                            {goals.map(g => (
                                <li key={g.id} className="flex items-center gap-2">
                                     <div className="w-5 h-5 rounded-full" style={{backgroundColor: g.teamId === teamA.id ? 'hsl(var(--primary))' : 'hsl(var(--secondary))'}}/>
                                    {getPlayerById(g.playerId)?.NOME}
                                </li>
                            ))}
                        </ul>
                     </div>
                      <div>
                        <h4 className="font-semibold mb-2 flex items-center gap-2"><Handshake/> Assistências</h4>
                        <ul className="text-sm space-y-1">
                            {assists.map(a => (
                                <li key={a.id} className="flex items-center gap-2">
                                    <div className="w-5 h-5 rounded-full" style={{backgroundColor: a.teamId === teamA.id ? 'hsl(var(--primary))' : 'hsl(var(--secondary))'}}/>
                                    {getPlayerById(a.playerId)?.NOME}
                                </li>
                            ))}
                        </ul>
                     </div>
                 </div>
                  <div>
                    <h4 className="font-semibold mb-2 flex items-center gap-2"><ShieldAlert/> Cartões</h4>
                    <ul className="text-sm space-y-1">
                        {cards.map(c => (
                            <li key={c.id} className="flex items-center gap-2">
                                <div className={`w-3 h-4 rounded-sm ${c.color === 'yellow' ? 'bg-yellow-400' : 'bg-red-600'}`}></div>
                                {getPlayerById(c.playerId)?.NOME} ({c.minute}')
                            </li>
                        ))}
                    </ul>
                 </div>
             </CardContent>
         </Card>
    );
};


export default function NotificationViewer({ notification, newsItem }: NotificationViewerProps) {
    const { offers, championships, getPlayerById } = useChampionships();

    const renderContent = () => {
        if (!notification) {
            return (
                 <div className="flex items-center justify-center h-full text-muted-foreground">
                    <p>Selecione uma notificação para visualizar.</p>
                </div>
            );
        }

        switch(notification.type) {
            case 'news':
                if (newsItem) {
                    const { finalMatchDetails } = newsItem.relatedEvent || {};
                    return (
                        <div className="flex gap-6">
                            <div className="w-1/3 flex flex-col items-center justify-center">
                                <Image 
                                    src={newsItem.source.logo} 
                                    alt={newsItem.source.name} 
                                    width={200} 
                                    height={100}
                                    className="object-contain h-24 w-auto"
                                    unoptimized
                                />
                                 <CardTitle className="text-xl text-center mt-4">{newsItem.headline}</CardTitle>
                                 <CardDescription className="text-center mt-2">
                                   {format(new Date(newsItem.timestamp), "PPP 'às' HH:mm", { locale: ptBR })}
                                </CardDescription>
                            </div>
                            <Separator orientation="vertical" className="h-auto"/>
                            <div className="w-2/3">
                                <p className="prose dark:prose-invert max-w-none">{newsItem.article}</p>
                                {finalMatchDetails && (
                                     <Card className="mt-4">
                                        <CardHeader>
                                            <CardTitle className="text-lg">Jogo do Título</CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <div className="flex items-center justify-between text-base mb-4">
                                                <div className="flex flex-col items-center gap-1 text-center">
                                                     <Avatar className="h-12 w-12"><AvatarImage src={finalMatchDetails.championLogo} /><AvatarFallback><Trophy/></AvatarFallback></Avatar>
                                                    <span className="font-semibold text-xs max-w-[100px] truncate">{finalMatchDetails.championName}</span>
                                                </div>
                                                <div className="font-bold text-2xl">
                                                    {finalMatchDetails.scoreA} x {finalMatchDetails.scoreB}
                                                </div>
                                                <div className="flex flex-col items-center gap-1 text-center">
                                                    <Avatar className="h-12 w-12"><AvatarImage src={finalMatchDetails.opponentLogo} /><AvatarFallback><Shield/></AvatarFallback></Avatar>
                                                    <span className="font-semibold text-xs max-w-[100px] truncate">{finalMatchDetails.opponentName}</span>
                                                </div>
                                            </div>
                                            <Separator />
                                            <div className="grid grid-cols-2 gap-4 text-sm mt-4">
                                                <div>
                                                    {finalMatchDetails.details.goals?.length > 0 && <>
                                                        <h4 className="font-semibold flex items-center gap-1 mb-1"><Goal className="h-4 w-4"/> Gols</h4>
                                                        <ul className="space-y-1">{finalMatchDetails.details.goals.map((g: any, i: number) => <li key={i}>{getPlayerById(g.playerId)?.NOME}</li>)}</ul>
                                                    </>}
                                                </div>
                                                <div>
                                                    {finalMatchDetails.details.motm?.playerId && <>
                                                        <h4 className="font-semibold flex items-center gap-1 mb-1"><Star className="h-4 w-4"/> MVP</h4>
                                                        <p>{getPlayerById(finalMatchDetails.details.motm.playerId)?.NOME}</p>
                                                    </>}
                                                </div>
                                            </div>
                                             {finalMatchDetails.championKeyPlayer && finalMatchDetails.opponentKeyPlayer && (
                                                <div className="mt-4 pt-4 border-t">
                                                    <h4 className="font-semibold mb-2">Destaques das Equipes</h4>
                                                    <div className="grid grid-cols-2 gap-4">
                                                         <div className="flex items-center gap-2">
                                                            <PlayerAvatar player={finalMatchDetails.championKeyPlayer.player} className="h-10 w-10"/>
                                                            <div>
                                                                <p className="text-xs font-semibold">{finalMatchDetails.championKeyPlayer.name}</p>
                                                                <p className="text-xs text-muted-foreground">OVR {finalMatchDetails.championKeyPlayer.overall}</p>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <PlayerAvatar player={finalMatchDetails.opponentKeyPlayer.player} className="h-10 w-10"/>
                                                            <div>
                                                                <p className="text-xs font-semibold">{finalMatchDetails.opponentKeyPlayer.name}</p>
                                                                <p className="text-xs text-muted-foreground">OVR {finalMatchDetails.opponentKeyPlayer.overall}</p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                             )}
                                        </CardContent>
                                     </Card>
                                )}
                            </div>
                        </div>
                    );
                }
                break;
            case 'offer':
                const offer = offers.find(o => o.id === notification.link);
                return <OfferDetails offer={offer || null} />;
            
            case 'match':
                const allMatches = championships.flatMap(c => c.matches);
                const match = allMatches.find(m => m.id === notification.link);
                return <MatchDetails match={match || null} />;

            default:
                return (
                     <div>
                        <h2 className="text-2xl font-bold">{notification.message}</h2>
                        <p className="text-sm text-muted-foreground mt-1">
                            {format(new Date(notification.timestamp), "PPP 'às' HH:mm", { locale: ptBR })}
                        </p>
                        <div className="mt-4">
                             <p>Conteúdo detalhado da notificação. Link: {notification.link || 'Nenhum'}</p>
                        </div>
                    </div>
                );
        }
    }

    return (
        <div className="p-6">
            {renderContent()}
        </div>
    );
}
