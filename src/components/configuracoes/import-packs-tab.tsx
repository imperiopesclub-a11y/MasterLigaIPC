
"use client";

import React, { useState, useEffect } from 'react';
import { useChampionships } from '@/context/championships-context';
import type { PlayerPack } from '@/hooks/use-championships-manager';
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
import { useToast } from '@/hooks/use-toast';
import { Separator } from '@/components/ui/separator';
import AddPackModal from '@/components/packs/add-pack-modal';
import ViewPackModal from '@/components/packs/view-pack-modal';
import { Package, Trash2, Users, Eye } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export default function ImportPacksTab() {
    const { playerPacks, addPlayerPack, deletePlayerPack, isInitialized } = useChampionships();
    const { toast } = useToast();
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        setIsClient(true);
    }, []);
    
    const manuallyImportedPacks = playerPacks.filter(p => !p.isDraft);

    const handleAddPack = (name: string, players: any[]) => {
        const newPack: PlayerPack = {
            id: crypto.randomUUID(),
            name,
            players,
            isDraft: false,
        };
        addPlayerPack(newPack);
        toast({
            title: "Pack Adicionado!",
            description: `O pack de elenco "${name}" foi importado com sucesso.`,
        });
    };

    const handleDeletePack = (pack: PlayerPack) => {
        deletePlayerPack(pack.id);
        toast({
            title: "Pack Excluído!",
            description: `O pack "${pack.name}" foi removido.`,
            variant: 'destructive',
        });
    }

    return (
        <Card>
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle>Packs de Elenco Importados ({isClient ? manuallyImportedPacks.length : 0})</CardTitle>
                        <CardDescription>Gerencie os elencos base importados via CSV.</CardDescription>
                    </div>
                    <div className="flex gap-2">
                        <AddPackModal onSave={handleAddPack}>
                            <Button variant="outline">Importar CSV</Button>
                        </AddPackModal>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                {!isInitialized ? (
                    <p className="text-center text-muted-foreground py-8">Carregando packs...</p>
                ) : manuallyImportedPacks.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">Nenhum pack de elenco importado ainda.</p>
                ) : (
                    <div className="space-y-4">
                        {manuallyImportedPacks.map((pack, index) => (
                            <React.Fragment key={pack.id}>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <Package className="h-6 w-6 text-primary" />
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
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="destructive" size="icon">
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        Esta ação não pode ser desfeita. Isso excluirá permanentemente o pack de elenco "{pack.name}". Equipes em campeonatos que usam este pack não serão afetadas.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleDeletePack(pack)}>Excluir</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </div>
                                </div>
                                {index < manuallyImportedPacks.length - 1 && <Separator />}
                            </React.Fragment>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
