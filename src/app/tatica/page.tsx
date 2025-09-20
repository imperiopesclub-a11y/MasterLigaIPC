
"use client";

import React from 'react';
import Link from 'next/link';
import { Home, ChevronRight, Users, ClipboardPen } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import TacticalBoard from '@/components/plantel/tactical-board';
import { useToast } from '@/hooks/use-toast';
import { useCurrentUser } from '@/hooks/use-current-user';
import HeaderProfileMenu from '@/components/layout/header-profile-menu';
import type { TeamDataWithGroup } from '@/hooks/use-championships-manager';
import { useChampionships } from '@/context/championships-context';

export default function TaticaPage() {
    const { updateTeam } = useChampionships();
    const { toast } = useToast();
    const { activeTeam, isInitialized: userIsInitialized, adminUser } = useCurrentUser();
    const isInitialized = userIsInitialized;

    const handleSaveTactic = (updatedTeam: TeamDataWithGroup) => {
        updateTeam(updatedTeam.id!, updatedTeam);
        toast({
            title: "Tática Salva!",
            description: `A formação tática da equipe ${updatedTeam.name} foi atualizada.`,
        });
    };

    if (!isInitialized) {
        return (
            <div className="flex-1 p-4 sm:p-6 md:p-8 space-y-4">
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-10 w-full mb-6" />
                <Skeleton className="h-96 w-full" />
            </div>
        );
    }

    return (
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
            <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
                <div className="flex items-center gap-2">
                    <Link href="/" className="text-muted-foreground hover:text-foreground">
                        <Home className="h-5 w-5" />
                    </Link>
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    <span className="font-semibold text-foreground">Tática</span>
                </div>
                 <div className="ml-auto flex items-center gap-2">
                    <HeaderProfileMenu />
                </div>
            </header>
            <main className="flex-1 p-4 sm:p-6 md:p-8">
                {!activeTeam ? (
                     <Alert>
                        <Users className="h-4 w-4" />
                        <AlertTitle>Nenhuma Equipe Ativa</AlertTitle>
                        <AlertDescription>
                          {adminUser ? (
                              <>Sua conta de administrador ({adminUser.username}) não está vinculada a um participante da liga. Para gerenciar táticas, <Link href="/configuracoes" className="font-bold underline">personifique um manager</Link> ou <Link href="/usuario" className="font-bold underline">cadastre-se como um</Link>.</>
                          ) : (
                              'Não foi possível encontrar uma equipe ativa para seu usuário.'
                          )}
                        </AlertDescription>
                    </Alert>
                ) : (
                    <TacticalBoard 
                        team={activeTeam}
                        players={activeTeam.players || []}
                        onSave={handleSaveTactic}
                    />
                )}
            </main>
        </div>
    );
}
