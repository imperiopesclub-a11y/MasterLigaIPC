

"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { useChampionships, type PlayerPack, type Participant } from '@/hooks/use-championships-manager';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Users, ArrowRight, Dices, Save, Eye, Shuffle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Card } from '../ui/card';
import ViewPackModal from './view-pack-modal';

interface DraftElencosModalProps {
  children: React.ReactNode;
}

export default function DraftElencosModal({ children }: DraftElencosModalProps) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [numberOfPacks, setNumberOfPacks] = useState(0);
  const [basePackName, setBasePackName] = useState("Elenco Draftado");
  const [generatedPacks, setGeneratedPacks] = useState<PlayerPack[]>([]);
  const [packAssignments, setPackAssignments] = useState<Record<string, string>>({});
  
  const { participants, freeAgents, generateDraftPacks, assignDraftPacks } = useChampionships();
  const { toast } = useToast();

  const activeParticipants = useMemo(() => participants.filter(p => p.status === 'Ativo'), [participants]);

  useEffect(() => {
    if(open) {
        setNumberOfPacks(activeParticipants.length);
    }
  }, [open, activeParticipants]);

  const handleGeneratePacks = async () => {
    try {
        const newPacks = await generateDraftPacks(numberOfPacks, basePackName);
        setGeneratedPacks(newPacks);
        setStep(2);
    } catch (error: any) {
        toast({
            title: "Erro ao Gerar Packs",
            description: error.message,
            variant: "destructive"
        });
    }
  };

  const handleAssignPacks = async () => {
      const assignments = await assignDraftPacks(generatedPacks, activeParticipants);
      setPackAssignments(assignments);
      setStep(3);
  };
  
  const handleConfirmAssignments = async () => {
     try {
        await assignDraftPacks(generatedPacks, activeParticipants, packAssignments, true); // Commit final
        toast({
            title: "Draft Concluído!",
            description: `${numberOfPacks} elencos foram gerados e atribuídos aos participantes com sucesso.`,
        });
        setOpen(false);
        resetState();
    } catch (error: any) {
         toast({
            title: "Erro ao Salvar",
            description: error.message,
            variant: "destructive"
        });
    }
  };

  const resetState = () => {
      setStep(1);
      setNumberOfPacks(0);
      setBasePackName("Elenco Draftado");
      setGeneratedPacks([]);
      setPackAssignments({});
  }
  
  const getParticipant = (id: string) => activeParticipants.find(p => p.id === id);
  const getPack = (id: string) => generatedPacks.find(p => p.id === id);

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      if (!isOpen) resetState();
      setOpen(isOpen);
    }}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Draft de Elencos</DialogTitle>
          <DialogDescription>
            {step === 1 && 'Configure e gere packs de elenco balanceados a partir dos Agentes Livres.'}
            {step === 2 && 'Packs gerados. Revise-os e clique em sortear para atribuir aos participantes.'}
            {step === 3 && 'Sorteio realizado! Confirme para salvar o novo draft.'}
          </DialogDescription>
        </DialogHeader>

        {step === 1 && (
            <div className="flex-1 py-4 space-y-4 overflow-y-auto">
                 <Alert>
                    <Users className="h-4 w-4" />
                    <AlertTitle>Agentes Livres Disponíveis: {freeAgents.length}</AlertTitle>
                    <AlertDescription>
                        A geração de packs usará os jogadores da sua lista de Agentes Livres.
                    </AlertDescription>
                </Alert>
                <div>
                    <Label htmlFor="num-packs">Número de Packs a Gerar</Label>
                    <Input 
                        id="num-packs" 
                        type="number" 
                        value={numberOfPacks} 
                        onChange={(e) => setNumberOfPacks(Number(e.target.value))} 
                        min="1"
                    />
                     <p className="text-sm text-muted-foreground mt-1">Sugerido: {activeParticipants.length} (participantes ativos).</p>
                </div>
                 <div>
                    <Label htmlFor="base-name">Nome Base para os Packs</Label>
                    <Input 
                        id="base-name" 
                        type="text" 
                        value={basePackName}
                        onChange={(e) => setBasePackName(e.target.value)}
                    />
                     <p className="text-sm text-muted-foreground mt-1">Ex: "{basePackName} 1", "{basePackName} 2"...</p>
                </div>
            </div>
        )}
        
        {step === 2 && (
            <div className="flex-1 py-4 space-y-4 overflow-y-auto">
                <Alert>
                    <AlertTitle>Packs Gerados com Sucesso!</AlertTitle>
                    <AlertDescription>Abaixo estão os elencos criados. Clique no ícone de olho para ver os detalhes. Quando estiver pronto, clique em "Sortear".</AlertDescription>
                </Alert>
                <div className="space-y-2">
                    {generatedPacks.map(pack => (
                        <Card key={pack.id} className="p-3">
                            <div className="flex items-center justify-between">
                                <div className="font-semibold">{pack.name} ({pack.players.length} jogadores)</div>
                                <ViewPackModal pack={pack}>
                                    <Button variant="ghost" size="icon"><Eye className="h-4 w-4"/></Button>
                                </ViewPackModal>
                            </div>
                        </Card>
                    ))}
                </div>
            </div>
        )}

        {step === 3 && (
            <div className="flex-1 py-4 space-y-4 overflow-y-auto">
                <Alert>
                    <AlertTitle>Sorteio Concluído!</AlertTitle>
                    <AlertDescription>Confirme abaixo para salvar as atribuições. Esta ação substituirá qualquer draft anterior.</AlertDescription>
                </Alert>
                <div className="space-y-2">
                    {Object.entries(packAssignments).map(([pId, packId]) => {
                         const participant = getParticipant(pId);
                         const pack = getPack(packId);
                         if (!participant || !pack) return null;
                         return (
                            <Card key={pId} className="p-3">
                                <div className="flex items-center gap-4 justify-between">
                                    <div className="flex items-center gap-3">
                                        <Avatar className="w-8 h-8"><AvatarImage src={`https://api.dicebear.com/8.x/bottts/svg?seed=${participant.psnId}`} /><AvatarFallback>{participant.manager.charAt(0)}</AvatarFallback></Avatar>
                                        <span className="font-semibold">{participant.manager}</span>
                                    </div>
                                    <ArrowRight className="h-5 w-5 text-muted-foreground" />
                                    <div className="flex items-center gap-3">
                                        <span className="font-semibold">{pack.name}</span>
                                    </div>
                                </div>
                            </Card>
                         )
                    })}
                </div>
            </div>
        )}

        <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            {step === 1 && <Button onClick={handleGeneratePacks}><Dices className="mr-2 h-4 w-4"/> Gerar Packs</Button>}
            {step === 2 && <Button variant="outline" onClick={() => setStep(1)}>Voltar</Button>}
            {step === 2 && <Button onClick={handleAssignPacks}><Shuffle className="mr-2 h-4 w-4"/>Sortear e Atribuir Elencos</Button>}
            {step === 3 && <Button variant="outline" onClick={() => setStep(2)}>Refazer Sorteio</Button>}
            {step === 3 && <Button onClick={handleConfirmAssignments}><Save className="mr-2 h-4 w-4"/>Confirmar e Salvar Draft</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
