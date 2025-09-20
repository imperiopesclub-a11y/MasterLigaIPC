

"use client";

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { Home, ChevronRight, Dices, Users, Eye, Package, CheckCircle, Save, Shuffle, AlertTriangle, Trash2, Settings } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import ViewPackModal from '@/components/packs/view-pack-modal';
import StartDraftConfigModal from '@/components/packs/start-draft-config-modal';
import { Alert, AlertDescription, AlertTitle as AlertTitleUI } from '@/components/ui/alert';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import DraftAnimation from '@/components/packs/draft-animation';
import { useCurrentUser } from '@/hooks/use-current-user';
import { useLeagueSettings } from '@/hooks/use-league-settings';
import ConfirmDraftDialog from '@/components/packs/confirm-draft-dialog';
import { useChampionships } from '@/context/championships-context';
import type { PlayerPack, Participant } from '@/hooks/use-championships-manager';
import { Skeleton } from '@/components/ui/skeleton';
import HeaderProfileMenu from '@/components/layout/header-profile-menu';


const DraftRules = () => (
    <Card>
        <CardHeader>
            <CardTitle>Regras de Geração do Draft</CardTitle>
            <CardDescription>Cada pack gerado segue uma distribuição rigorosa para garantir o equilíbrio.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
                <h4 className="font-semibold mb-2">Composição por Posição (20 Jogadores)</h4>
                <ul className="text-sm list-disc pl-5 space-y-1">
                    <li><span className="font-semibold">Goleiros (GK):</span> 2</li>
                    <li><span className="font-semibold">Zagueiros (CB):</span> 4</li>
                    <li><span className="font-semibold">Laterais Direitos (RB):</span> 2</li>
                    <li><span className="font-semibold">Laterais Esquerdos (LB):</span> 2</li>
                    <li><span className="font-semibold">Volantes (DMF):</span> 1</li>
                    <li><span className="font-semibold">Meias (CMF):</span> 1</li>
                    <li><span className="font-semibold">Ala Direita (RMF):</span> 1</li>
                    <li><span className="font-semibold">Ala Esquerda (LMF):</span> 1</li>
                    <li><span className="font-semibold">Meia Atacante (AMF):</span> 1</li>
                    <li><span className="font-semibold">Ponta Direita (RWF):</span> 1</li>
                    <li><span className="font-semibold">Ponta Esquerda (LWF):</span> 1</li>
                    <li><span className="font-semibold">Segundo Atacante (SS):</span> 1</li>
                    <li><span className="font-semibold">Centroavantes (CF):</span> 2</li>
                </ul>
            </div>
             <div>
                <h4 className="font-semibold mb-2">Distribuição por "Bola" (Overall)</h4>
                 <ul className="text-sm list-disc pl-5 space-y-1">
                    <li><span className="font-semibold text-gray-300">2 Bolas Brancas</span> (Overall &lt;= 69)</li>
                    <li><span className="font-semibold text-amber-700">5 Bolas Bronze</span> (Overall 70-74)</li>
                    <li><span className="font-semibold text-gray-400">6 Bolas Prata</span> (Overall 75-79)</li>
                    <li><span className="font-semibold text-yellow-500">6 Bolas Ouro</span> (Overall 80-84)</li>
                    <li><span className="font-semibold text-gray-300">1 Bola Preta</span> (Overall 85+)</li>
                </ul>
            </div>
        </CardContent>
    </Card>
);

export default function DraftPage() {
    const { 
        participants, 
        draftResult, 
        isInitialized: champsInitialized, 
        freeAgents, 
        clearDraftAndReturnPlayers,
        generateDraftPacks,
        setAssignmentsForDraft,
        generatedPacksForDraft,
        assignmentsForDraft,
        confirmAndCommitDraft,
    } = useChampionships();
    
    const { settings: leagueSettings, isInitialized: leagueSettingsInitialized } = useLeagueSettings();
    const { toast } = useToast();
    const { adminUser } = useCurrentUser();
    const isUserAdmin = adminUser?.role === 'ADM';

    const [isDrawing, setIsDrawing] = useState(false);
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    const isInitialized = champsInitialized && leagueSettingsInitialized;
    
    const isDraftDisabledBySettings = leagueSettings.squadSource !== 'draft';
    const canInitiateDraft = isUserAdmin;

    const activeParticipants = useMemo(() => participants.filter(p => p.status === 'Ativo'), [participants]);
    
    const isGenerationComplete = generatedPacksForDraft.length > 0;
    const isAssignmentComplete = Object.keys(assignmentsForDraft).length > 0;
    
    const lastDraftResult = useMemo(() => {
        if (!draftResult || Object.keys(draftResult.assignments).length === 0) return null;
        
        return Object.entries(draftResult.assignments).map(([pId, packId]) => {
             const participant = participants.find(p => p.id === pId);
             const pack = draftResult.packs.find(p => p.id === packId);
             if (!participant || !pack) return null;
             return { participant, pack };
        }).filter(Boolean);

    }, [draftResult, participants]);
    
    const handleClearDraft = async () => {
        await clearDraftAndReturnPlayers();
        toast({
            title: "Draft Limpo!",
            description: "Os elencos foram zerados e os jogadores devolvidos aos Agentes Livres.",
        });
    };

    const handleGeneratePacks = async (numPacks: number, baseName: string) => {
        try {
            await generateDraftPacks(numPacks, baseName);
            setIsDrawing(false); 
            toast({
                title: "Packs Gerados!",
                description: `${numPacks} elencos foram criados com sucesso. Revise-os e clique em "Sortear Elencos".`
            });
        } catch (error: any) {
            toast({
                title: "Erro ao Gerar Packs",
                description: error.message,
                variant: "destructive"
            });
        }
    };
    
    const handleStartDrawing = useCallback(() => {
        if (!isGenerationComplete) return;
        setIsDrawing(true);
    }, [isGenerationComplete]);

    const handleDrawingComplete = useCallback((assignments: Record<string, string>) => {
        setAssignmentsForDraft(assignments);
        setIsDrawing(false);
    }, [setAssignmentsForDraft]);

    const handleConfirmDraft = async () => {
        await confirmAndCommitDraft();
    };
    
    const getParticipant = useCallback((id: string) => activeParticipants.find(p => p.id === id), [activeParticipants]);
    const getPack = useCallback((id: string) => (isGenerationComplete ? generatedPacksForDraft : draftResult?.packs || []).find(p => p.id === id), [isGenerationComplete, generatedPacksForDraft, draftResult]);
    
     if (!isInitialized || !isMounted) {
        return (
            <div className="flex-1 p-4 sm:p-6 md:p-8 space-y-6">
                <Skeleton className="h-48 w-full" />
                <Skeleton className="h-96 w-full" />
            </div>
        );
    }

    const freeAgentsCount = freeAgents?.length || 0;

    return (
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
            <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
                <div className="flex items-center gap-2">
                    <Link href="/" className="text-muted-foreground hover:text-foreground">
                        <Home className="h-5 w-5" />
                    </Link>
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    <span className="font-semibold text-foreground">Draft de Elencos</span>
                </div>
                 <div className="ml-auto flex items-center gap-2">
                    <HeaderProfileMenu />
                </div>
            </header>
            <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-6">
                <DraftRules />
                
                <Card>
                    <CardHeader>
                        <div className="flex justify-between items-start">
                            <div>
                                <CardTitle>Painel do Draft</CardTitle>
                                <CardDescription>Gere e atribua elencos balanceados para os participantes.</CardDescription>
                            </div>
                             {isUserAdmin && (
                                <div className="flex gap-2">
                                    {lastDraftResult && (
                                        <ConfirmDraftDialog 
                                            onConfirm={handleClearDraft}
                                            disabled={!canInitiateDraft}
                                            title="Limpar Draft e Devolver Jogadores?"
                                            description="Esta ação irá remover os elencos sorteados de todos os participantes e devolver todos os jogadores para a lista de Agentes Livres. Esta ação não pode ser desfeita."
                                            actionText="Sim, limpar e devolver"
                                        >
                                            <Button variant="destructive" disabled={!canInitiateDraft}>
                                                <Trash2 className="mr-2 h-4 w-4"/> Limpar Draft
                                            </Button>
                                        </ConfirmDraftDialog>
                                    )}
                                    <StartDraftConfigModal onGenerate={handleGeneratePacks} freeAgentsCount={freeAgentsCount} disabled={!canInitiateDraft || isGenerationComplete}>
                                        <Button variant="outline" disabled={!canInitiateDraft || isGenerationComplete}>
                                            <Dices className="mr-2 h-4 w-4"/> Iniciar Novo Draft
                                        </Button>
                                    </StartDraftConfigModal>
                                    <Button onClick={handleStartDrawing} disabled={!isGenerationComplete || isAssignmentComplete || isDrawing || !canInitiateDraft}>
                                        <Shuffle className="mr-2 h-4 w-4"/> Sortear Elencos
                                    </Button>
                                    <ConfirmDraftDialog
                                        onConfirm={handleConfirmDraft}
                                        disabled={!isAssignmentComplete || !canInitiateDraft}
                                    >
                                        <Button disabled={!isAssignmentComplete || !canInitiateDraft}>
                                            <Save className="mr-2 h-4 w-4"/> Confirmar e Salvar Draft
                                        </Button>
                                    </ConfirmDraftDialog>
                                </div>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent>
                         {isDraftDisabledBySettings && !isUserAdmin ? (
                             <Alert variant="destructive">
                                <Settings className="h-4 w-4"/>
                                <AlertTitleUI>Draft Desabilitado</AlertTitleUI>
                                <AlertDescription>
                                    A fonte de elencos da liga está configurada para "Packs de Elenco Importados". Para usar o draft, o administrador precisa alterar a opção em <Link href="/configuracoes" className="font-semibold underline">Configurações -&gt; Geral da Liga</Link>.</AlertDescription>
                             </Alert>
                         ) : isDrawing ? (
                            <DraftAnimation
                                participants={activeParticipants}
                                packs={generatedPacksForDraft}
                                onComplete={handleDrawingComplete}
                            />
                        ) : isAssignmentComplete ? (
                               <div className="space-y-4">
                                <div>
                                    <h3 className="font-semibold mb-2">Resultado do Sorteio</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {Object.entries(assignmentsForDraft).map(([pId, packId]) => {
                                            const participant = getParticipant(pId);
                                            const pack = getPack(packId);
                                            if (!participant || !pack) return null;
                                            return (
                                                 <Card key={participant.id} className="p-3">
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-3">
                                                            <Avatar className="h-8 w-8"><AvatarImage src={`https://api.dicebear.com/8.x/bottts/svg?seed=${participant.psnId}`} /><AvatarFallback>{participant.manager.charAt(0)}</AvatarFallback></Avatar>
                                                            <p className="font-medium text-sm">{participant.manager}</p>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <p className="font-medium text-sm text-primary">{pack.name}</p>
                                                            <ViewPackModal pack={pack}>
                                                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                                                    <Eye className="h-4 w-4"/>
                                                                </Button>
                                                            </ViewPackModal>
                                                        </div>
                                                    </div>
                                                </Card>
                                            )
                                        })}
                                    </div>
                                </div>
                            </div>
                        ) : isGenerationComplete ? (
                            <div className="space-y-4">
                                <h3 className="font-semibold mb-2">Elencos Gerados</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 mt-2">
                                     {generatedPacksForDraft.map(pack => (
                                        <Card key={pack.id} className="p-2">
                                             <div className="flex items-center justify-between">
                                                <span className="font-semibold text-sm">{pack.name}</span>
                                                 <ViewPackModal pack={pack}>
                                                    <Button variant="ghost" size="icon" className="h-7 w-7">
                                                        <Eye className="h-4 w-4"/>
                                                    </Button>
                                                </ViewPackModal>
                                             </div>
                                        </Card>
                                     ))}
                                </div>
                             </div>
                        ) : lastDraftResult ? (
                             <div className="space-y-4">
                                <div>
                                    <h3 className="font-semibold mb-2">Resultado do Último Draft</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {lastDraftResult.map(({ participant, pack }) => (
                                             <Card key={participant.id} className="p-3">
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-3">
                                                        <Avatar className="h-8 w-8"><AvatarImage src={`https://api.dicebear.com/8.x/bottts/svg?seed=${participant.psnId}`} /><AvatarFallback>{participant.manager.charAt(0)}</AvatarFallback></Avatar>
                                                        <p className="font-medium text-sm">{participant.manager}</p>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <p className="font-medium text-sm text-primary">{pack.name}</p>
                                                        <ViewPackModal pack={pack}>
                                                            <Button variant="ghost" size="icon" className="h-8 w-8">
                                                                <Eye className="h-4 w-4"/>
                                                            </Button>
                                                        </ViewPackModal>
                                                    </div>
                                                </div>
                                            </Card>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ) : (
                             <Alert variant="default" className="bg-blue-500/10 border-blue-600">
                                <Dices className="h-4 w-4 text-blue-600" />
                                <AlertTitleUI>Nenhum Draft em Andamento</AlertTitleUI>
                                <AlertDescription>Clique em "Iniciar Novo Draft" para começar.</AlertDescription>
                            </Alert>
                        )}
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}
