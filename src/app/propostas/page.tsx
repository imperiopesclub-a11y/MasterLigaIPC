

"use client";

import React, { useMemo } from 'react';
import Link from 'next/link';
import { Home, ChevronRight, Send, CheckCircle, XCircle, Hourglass, ArrowRight, ArrowLeft, DollarSign, ArrowLeftRight, Trash2, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useChampionships, type Offer, type Player, type TeamDataWithGroup } from '@/context/championships-context';
import { useCurrency } from '@/hooks/use-currency';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useCurrentUser } from '@/hooks/use-current-user';
import { PlayerAvatar } from '@/components/player/player-avatar';
import HeaderProfileMenu from '@/components/layout/header-profile-menu';


const renderPlayerList = (playerIds: string[], getPlayerById: (id: string) => Player | null) => {
    if (playerIds.length === 0) return <p className="text-sm text-muted-foreground text-center">Nenhum jogador</p>;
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


export default function PropostasPage() {
    const { 
        offers, 
        respondToOffer, 
        isInitialized: champsInitialized,
        participants, 
        getPlayerById,
        getTeamById,
        clearCompletedOffers,
    } = useChampionships();
    
    const { toast } = useToast();
    const { formatCurrency } = useCurrency();
    const { activeParticipant, isInitialized: userInitialized, adminUser } = useCurrentUser();
    
    const isInitialized = champsInitialized && userInitialized;
    const isUserAdmin = adminUser?.role === 'ADM';

    const receivedOffers = useMemo(() => {
        if (!activeParticipant) return [];
        const currentUserTeamIds = new Set(activeParticipant.teamsInfo.map(ti => ti.team.id));
        return offers.filter(o => currentUserTeamIds.has(o.toTeamId));
    }, [offers, activeParticipant]);

    const sentOffers = useMemo(() => {
         if (!activeParticipant) return [];
        const currentUserTeamIds = new Set(activeParticipant.teamsInfo.map(ti => ti.team.id));
        return offers.filter(o => currentUserTeamIds.has(o.fromTeamId));
    }, [offers, activeParticipant]);
    
    const hasCompletedOffers = useMemo(() => {
        if (!activeParticipant) return false;
        return offers.some(offer => {
            if (offer.status === 'pending') return false;
            const fromTeam = getTeamById(offer.fromTeamId);
            const toTeam = getTeamById(offer.toTeamId);
            return fromTeam?.manager === activeParticipant.manager || toTeam?.manager === activeParticipant.manager;
        });
    }, [offers, activeParticipant, getTeamById]);
    
    const handleAcceptOffer = (offer: Offer) => {
        respondToOffer(offer.id, 'accepted');
        toast({
            title: "Proposta Aceita!",
            description: "A transferência do jogador foi concluída."
        });
    };

    const handleRejectOffer = (offer: Offer) => {
         respondToOffer(offer.id, 'rejected');
         toast({
            title: "Proposta Recusada",
            variant: "destructive"
        });
    };

    const handleClearHistory = () => {
        if (!activeParticipant) return;
        const currentUserTeamIds = new Set(activeParticipant.teamsInfo.map(ti => ti.team.id));
        clearCompletedOffers(Array.from(currentUserTeamIds));
        toast({
            title: "Histórico Limpo!",
            description: `Seu histórico de propostas concluídas foi limpo.`,
        });
    }
    
    const renderOfferCard = (offer: Offer, type: 'received' | 'sent') => {
        if (offer.type === 'trade') {
            const fromTeam = getTeamById(offer.fromTeamId);
            const toTeam = getTeamById(offer.toTeamId);
            if (!fromTeam || !toTeam) return null;

            return (
                 <Card key={offer.id}>
                     <CardContent className="p-4 flex flex-col md:flex-row items-center justify-between gap-4">
                        <div className="flex-1 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                             {/* From Team */}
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
                              {/* To Team */}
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
                        {renderActions(offer, type)}
                     </CardContent>
                </Card>
            )
        }
        
        const player = getPlayerById(offer.playerId!);
        const fromTeam = getTeamById(offer.fromTeamId);
        const toTeam = getTeamById(offer.toTeamId);

        if (!player || !fromTeam || !toTeam) {
            return (
                <Card key={offer.id}><CardContent className="p-4"><Skeleton className="h-16 w-full" /></CardContent></Card>
            )
        }

        return (
             <Card key={offer.id}>
                <CardContent className="p-4 flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3 flex-1">
                        <PlayerAvatar player={player} className="w-12 h-12" />
                        <div>
                            <p className="font-bold">{player.NOME}</p>
                            <p className="text-sm text-muted-foreground">OVR: {player.OVERALL}</p>
                        </div>
                    </div>
                    
                    <div className="flex items-center gap-2 text-sm justify-center">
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

                    <div className="flex flex-col text-center">
                        <p className="font-semibold text-lg">{formatCurrency(offer.amount!)}</p>
                        <Badge variant={offer.type === 'loan' ? 'secondary' : 'outline'}>{offer.type === 'loan' ? 'Empréstimo' : 'Compra'}</Badge>
                    </div>

                    {renderActions(offer, type)}
                </CardContent>
            </Card>
        )
    };
    
    const renderActions = (offer: Offer, type: 'received' | 'sent') => {
        if (type === 'received' && offer.status === 'pending') {
            return (
                <div className="flex gap-2">
                    <Button size="sm" variant="destructive" onClick={() => handleRejectOffer(offer)}>Recusar</Button>
                    <Button size="sm" onClick={() => handleAcceptOffer(offer)}>Aceitar</Button>
                </div>
            );
        }
        return (
             <Badge variant={
                offer.status === 'accepted' ? 'default' :
                offer.status === 'rejected' ? 'destructive' : 'secondary'
             } className={offer.status === 'accepted' ? 'bg-green-600' : ''}>
                 {
                    offer.status === 'pending' ? <Hourglass className="mr-2 h-3 w-3"/> :
                    offer.status === 'accepted' ? <CheckCircle className="mr-2 h-3 w-3"/> :
                    <XCircle className="mr-2 h-3 w-3"/>
                 }
                {offer.status === 'pending' ? 'Pendente' : offer.status === 'accepted' ? 'Aceita' : 'Recusada'}
             </Badge>
        );
    }
    
    if(!isInitialized) {
        return (
             <div className="flex-1 p-4 sm:p-6 md:p-8 space-y-4">
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-96 w-full" />
            </div>
        )
    }

    if (!activeParticipant) {
        return (
             <div className="flex min-h-screen w-full flex-col bg-muted/40">
                <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
                    <div className="flex items-center gap-2">
                        <Link href="/" className="text-muted-foreground hover:text-foreground">
                            <Home className="h-5 w-5" />
                        </Link>
                        <ChevronRight className="h-5 w-5 text-muted-foreground" />
                        <span className="font-semibold text-foreground">Propostas</span>
                    </div>
                </header>
                <main className="flex-1 p-4 sm:p-6 md:p-8">
                     <Alert>
                        <Users className="h-4 w-4" />
                        <AlertTitle>Administrador Não Vinculado</AlertTitle>
                        <AlertDescription>
                            Sua conta de administrador ({adminUser?.username}) não está vinculada a um participante da liga. Para gerenciar propostas, por favor, vá para a página de <Link href="/participantes" className="font-bold underline">Participantes</Link> e cadastre-se.
                        </AlertDescription>
                    </Alert>
                </main>
            </div>
        )
    }

    return (
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
            <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
                <div className="flex items-center gap-2">
                    <Link href="/" className="text-muted-foreground hover:text-foreground">
                        <Home className="h-5 w-5" />
                    </Link>
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    <span className="font-semibold text-foreground">Propostas</span>
                </div>
                 <div className="ml-auto flex items-center gap-2">
                    <HeaderProfileMenu />
                </div>
            </header>
            <main className="flex-1 p-4 sm:p-6 md:p-8">
                 <Card>
                    <CardHeader>
                        <div className="flex justify-between items-start">
                             <div>
                                <CardTitle>Central de Propostas</CardTitle>
                                <CardDescription>Gerencie todas as suas negociações de transferência aqui.</CardDescription>
                            </div>
                            {isUserAdmin && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="destructive" disabled={!hasCompletedOffers}>
                                        <Trash2 className="mr-2 h-4 w-4" /> Limpar Histórico
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                    <AlertDialogTitle>Limpar Histórico?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Esta ação removerá todas as suas propostas (de todos os tipos) que já foram aceitas ou recusadas. As propostas pendentes não serão afetadas.
                                    </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction onClick={handleClearHistory}>Sim, limpar</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Tabs defaultValue="received">
                            <TabsList className="grid w-full grid-cols-2">
                                <TabsTrigger value="received"><ArrowLeft className="mr-2 h-4 w-4"/>Propostas Recebidas</TabsTrigger>
                                <TabsTrigger value="sent"><ArrowRight className="mr-2 h-4 w-4"/>Propostas Enviadas</TabsTrigger>
                            </TabsList>
                            <TabsContent value="received" className="pt-6">
                                <div className="space-y-4">
                                {receivedOffers.length > 0 ? (
                                    receivedOffers.map(offer => renderOfferCard(offer, 'received'))
                                ) : (
                                    <p className="text-center text-muted-foreground py-10">Nenhuma proposta recebida no momento.</p>
                                )}
                                </div>
                            </TabsContent>
                            <TabsContent value="sent" className="pt-6">
                               <div className="space-y-4">
                                {sentOffers.length > 0 ? (
                                    sentOffers.map(offer => renderOfferCard(offer, 'sent'))
                                ) : (
                                    <p className="text-center text-muted-foreground py-10">Você ainda não enviou nenhuma proposta.</p>
                                )}
                                </div>
                            </TabsContent>
                        </Tabs>
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}

    
