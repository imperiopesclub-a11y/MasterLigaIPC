

      

"use client";

import React, { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { Home, ChevronRight, Eye, PencilRuler, Users, User, Package, AlertTriangle, Dices } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useChampionships } from '@/context/championships-context';
import type { TeamDataWithGroup } from '@/hooks/use-championships-manager';
import { Button } from '@/components/ui/button';
import ViewPackModal from '@/components/packs/view-pack-modal';
import DraftElencosModal from '@/components/packs/draft-elencos-modal';
import { Alert, AlertDescription, AlertTitle as AlertTitleUI } from '@/components/ui/alert';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import AddPackModal from '@/components/packs/add-pack-modal';
import { Skeleton } from '@/components/ui/skeleton';
import { useCurrentUser } from '@/hooks/use-current-user';
import { useLeagueSettings } from '@/hooks/use-league-settings';
import HeaderProfileMenu from '@/components/layout/header-profile-menu';

export default function ElencosPage() {
    const { playerPacks, isInitialized: packsInitialized, participants, draftResult, isInitialized: participantsInitialized, addPlayerPack, deletePlayerPack } = useChampionships();
    const { activeTeam: currentUserTeam, isInitialized: userInitialized } = useCurrentUser();
    const { settings: leagueSettings, isInitialized: settingsInitialized } = useLeagueSettings();

    const isInitialized = packsInitialized && participantsInitialized && userInitialized && settingsInitialized;
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        setIsClient(true);
    }, []);

    const isDraftMode = leagueSettings.squadSource === 'draft';

    const lastDraftResult = useMemo(() => {
        if (!draftResult || Object.keys(draftResult.assignments).length === 0) return null;
        
        return Object.entries(draftResult.assignments).map(([pId, packId]) => {
             const participant = participants.find(p => p.id === pId);
             const pack = draftResult.packs.find(p => p.id === packId);
             if (!participant || !pack) return null;
             return { participant, pack };
        }).filter(Boolean);

    }, [draftResult, participants]);

    const manuallyImportedPacks = useMemo(() => {
        const extractNumber = (name: string) => {
            const match = name.match(/\d+$/);
            return match ? parseInt(match[0], 10) : Infinity;
        };

        return playerPacks
            .filter(p => !p.isDraft)
            .sort((a, b) => {
                const numA = extractNumber(a.name);
                const numB = extractNumber(b.name);
                return numA - numB;
            });
    }, [playerPacks]);
    
    const handleDeletePack = (packId: string, packName: string) => {
        deletePlayerPack(packId);
    }


    const renderDraftContent = () => {
        if (!isInitialized) {
            return <Skeleton className="h-48 w-full" />;
        }
        if (!lastDraftResult || lastDraftResult.length === 0) {
            return (
                <Alert>
                    <Dices className="h-4 w-4" />
                    <AlertTitleUI>Nenhum Draft Salvo</AlertTitleUI>
                    <AlertDescription>
                        Ainda não foi realizado e salvo um draft de elencos. Vá para a página de <Link href="/draft" className="font-semibold underline">Draft de Elencos</Link> para iniciar.
                    </AlertDescription>
                </Alert>
            );
        }
        return (
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {lastDraftResult.map(({ participant, pack }) => (
                    <Card key={participant.id} className="p-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <Avatar className="h-10 w-10 border">
                                    <AvatarImage src={`https://api.dicebear.com/8.x/bottts/svg?seed=${participant.psnId}`} alt={participant.manager} />
                                    <AvatarFallback>{participant.manager.slice(0, 2)}</AvatarFallback>
                                </Avatar>
                                <div>
                                    <h3 className="font-semibold">{participant.manager}</h3>
                                    <p className="text-sm text-muted-foreground flex items-center gap-1">
                                        <Package className="h-3 w-3" /> {pack.name}
                                    </p>
                                </div>
                            </div>
                            <ViewPackModal pack={pack}>
                                <Button variant="outline" size="sm">
                                    <Eye className="mr-2 h-4 w-4" /> Ver
                                </Button>
                            </ViewPackModal>
                        </div>
                    </Card>
                ))}
            </div>
        )
    };

    const renderImportedPacksContent = () => {
         if (!isInitialized) {
            return <Skeleton className="h-48 w-full" />;
        }
        if (manuallyImportedPacks.length === 0) {
            return (
                 <Alert>
                    <Package className="h-4 w-4" />
                    <AlertTitleUI>Nenhum Pack Importado</AlertTitleUI>
                    <AlertDescription>
                        Nenhum pack de elenco foi importado manualmente. Você pode importar um arquivo CSV em <Link href="/configuracoes" className="font-semibold underline">Configurações -&gt; Geral da Liga -&gt; Elencos</Link>.
                    </AlertDescription>
                </Alert>
            );
        }
        return (
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {manuallyImportedPacks.map(pack => (
                    <Card key={pack.id} className="p-4">
                         <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <Package className="h-8 w-8 text-primary" />
                                <div>
                                    <h3 className="font-semibold">{pack.name}</h3>
                                    <p className="text-sm text-muted-foreground flex items-center gap-1"><Users className="h-4 w-4" /> {pack.players.length} jogadores</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <ViewPackModal pack={pack}>
                                    <Button variant="outline" size="icon">
                                        <Eye className="h-4 w-4" />
                                    </Button>
                                </ViewPackModal>
                            </div>
                        </div>
                    </Card>
                ))}
            </div>
        )
    };

    return (
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
            <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
                <div className="flex items-center gap-2">
                    <Link href="/" className="text-muted-foreground hover:text-foreground">
                        <Home className="h-5 w-5" />
                    </Link>
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    <span className="font-semibold text-foreground">Elencos Base</span>
                </div>
                <div className="ml-auto flex items-center gap-2">
                    <HeaderProfileMenu />
                </div>
            </header>
            <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle>
                            {isDraftMode ? `Elencos do Draft` : `Packs de Elenco Importados`}
                        </CardTitle>
                        <CardDescription>
                            {isDraftMode 
                                ? `Estes são os elencos que foram sorteados no último draft salvo.`
                                : `Estes são os elencos importados manualmente via CSV.`
                            }
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                       {isClient && (isDraftMode ? renderDraftContent() : renderImportedPacksContent())}
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}
