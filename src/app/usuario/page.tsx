
"use client";

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Home, ChevronRight, User, Users as UsersIcon, UserX, UserPlus, Trash2, Gamepad2, Flag, Shield, Edit, DollarSign } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useChampionships } from '@/context/championships-context';
import type { Participant } from '@/hooks/use-championships-manager';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import AddParticipantModal from '@/components/participantes/add-participant-modal';
import type { NewParticipantData } from '@/hooks/use-championships-manager';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import EditParticipantModal from '@/components/participantes/edit-participant-modal';
import HeaderProfileMenu from '@/components/layout/header-profile-menu';
import SetInitialBudgetModal from '@/components/participantes/set-initial-budget-modal';
import ParticipantCard from '@/components/participantes/participant-card';
import AddLooseParticipantModal from '@/components/participantes/add-loose-participant-modal';
import { useCurrentUser } from '@/hooks/use-current-user';



export default function UsuarioPage() {
    const { participants, addParticipant, deleteParticipant, updateParticipant, isInitialized, setInitialBudgetsForAll, clearAllParticipants, playerPacks } = useChampionships();
    const { toast } = useToast();
    const { adminUser } = useCurrentUser();
    const isUserAdmin = adminUser?.role === 'ADM';
    
    const activeParticipants = React.useMemo(() => {
        const getPackNumber = (participant: Participant) => {
            const teamInfo = participant.teamsInfo[0];
            if (!teamInfo || !teamInfo.team.packId) return Infinity;
            
            const pack = playerPacks.find(p => p.id === teamInfo.team.packId);
            if (!pack) return Infinity;

            const match = pack.name.match(/\d+$/);
            return match ? parseInt(match[0], 10) : Infinity;
        };

        return participants
            .filter(p => p.status === 'Ativo')
            .sort((a, b) => {
                const packNumA = getPackNumber(a);
                const packNumB = getPackNumber(b);

                if (packNumA !== Infinity && packNumB !== Infinity) {
                    if (packNumA !== packNumB) {
                        return packNumA - packNumB;
                    }
                }
                return a.manager.localeCompare(b.manager); // Fallback sort
            });
    }, [participants, playerPacks]);

    const inactiveParticipants = React.useMemo(() => participants.filter(p => p.status === 'Inativo'), [participants]);

    const handleAddParticipant = (data: NewParticipantData) => {
        addParticipant(data);
        toast({
            title: "Manager Cadastrado!",
            description: `O manager ${data.user.username} foi adicionado com sucesso.`
        });
    };
    
    const handleDeleteParticipant = (id: string, name: string) => {
        deleteParticipant(id);
        toast({
            title: "Manager Excluído!",
            description: `O manager ${name} foi removido com sucesso.`,
            variant: 'destructive',
        });
    }

    const handleUpdateParticipant = (updatedData: Participant) => {
        updateParticipant(updatedData.id, updatedData);
        toast({
            title: "Manager Atualizado!",
            description: `Os dados de ${updatedData.manager} foram salvos.`,
        });
    };

    const handleSetInitialBudgets = (budget: number) => {
        setInitialBudgetsForAll(budget);
        toast({
            title: "Orçamentos Definidos!",
            description: `O orçamento inicial de todos os managers ativos foi definido.`
        });
    };

    const handleClearAll = () => {
        clearAllParticipants();
    }
    
    if (!isInitialized) {
        return (
            <div className="flex-1 p-4 sm:p-6 md:p-8 space-y-4">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-64 w-full" />
            </div>
        );
    }
    
    return (
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
            <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
                <div className="flex items-center gap-2">
                    <Link href="/" className="text-muted-foreground hover:text-foreground"><Home className="h-5 w-5" /></Link>
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    <span className="font-semibold text-foreground">Managers</span>
                </div>
                 <div className="ml-auto flex items-center gap-2">
                    <HeaderProfileMenu />
                </div>
            </header>
            <main className="flex-1 p-4 sm:p-6 md:p-8">
                <Tabs defaultValue="ativos">
                    <TabsList className="grid w-full grid-cols-2 mb-6">
                        <TabsTrigger value="ativos"><UsersIcon className="mr-2 h-4 w-4"/>Ativos ({activeParticipants.length})</TabsTrigger>
                        <TabsTrigger value="inativos"><UserX className="mr-2 h-4 w-4"/>Inativos ({inactiveParticipants.length})</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="ativos">
                        <Card>
                            <CardHeader>
                                <div className="flex justify-between items-start">
                                    <div>
                                        <CardTitle className="text-2xl">Cadastro de Managers</CardTitle>
                                        <CardDescription>
                                        Gerencie as informações dos managers e detalhes de suas equipes.
                                        </CardDescription>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {isUserAdmin && (
                                            <>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="destructive" disabled={participants.length === 0}><Trash2 className="mr-2 h-4 w-4"/> Limpar Todos</Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle>Limpar todos os participantes?</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                Esta ação é irreversível e excluirá permanentemente TODOS os participantes e suas equipes. Campeonatos existentes podem ser afetados.
                                                            </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                            <AlertDialogAction onClick={handleClearAll}>Sim, limpar tudo</AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                                <SetInitialBudgetModal onSave={handleSetInitialBudgets}>
                                                    <Button variant="outline"><DollarSign className="mr-2 h-4 w-4"/>Definir Orçamento</Button>
                                                </SetInitialBudgetModal>
                                                <AddLooseParticipantModal onSave={handleAddParticipant}>
                                                    <Button variant="secondary"><UserPlus className="mr-2 h-4 w-4"/>Cadastrar Manager (Teste)</Button>
                                                </AddLooseParticipantModal>
                                            </>
                                        )}
                                        <AddParticipantModal onSave={handleAddParticipant}>
                                            <Button><UserPlus className="mr-2 h-4 w-4"/> Cadastrar Manager</Button>
                                        </AddParticipantModal>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent>
                                {activeParticipants.length > 0 ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                        {activeParticipants.map(p => (
                                            <ParticipantCard key={p.id} participant={p} onDelete={handleDeleteParticipant} onSave={handleUpdateParticipant} isUserAdmin={isUserAdmin}/>
                                        ))}
                                    </div>
                                ) : (
                                     <div className="text-center text-muted-foreground py-16">
                                        <p>Nenhum manager ativo cadastrado.</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                    
                    <TabsContent value="inativos">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-2xl">Managers Inativos</CardTitle>
                                <CardDescription>
                                   Lista de todos os managers que não estão mais ativos na liga.
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {inactiveParticipants.length > 0 ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                        {inactiveParticipants.map(p => (
                                            <ParticipantCard key={p.id} participant={p} onDelete={handleDeleteParticipant} onSave={handleUpdateParticipant} isUserAdmin={isUserAdmin} />
                                        ))}
                                    </div>
                                ) : (
                                     <div className="text-center text-muted-foreground py-16">
                                        <p>Nenhum manager inativo.</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </main>
        </div>
    );
}
