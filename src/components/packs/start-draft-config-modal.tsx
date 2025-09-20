
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { useChampionships } from '@/context/championships-context';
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
import { Users, Dices } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';

interface StartDraftConfigModalProps {
  children: React.ReactNode;
  onGenerate: (numPacks: number, baseName: string) => void;
  freeAgentsCount: number;
  disabled?: boolean;
}

export default function StartDraftConfigModal({ children, onGenerate, freeAgentsCount, disabled = false }: StartDraftConfigModalProps) {
  const [open, setOpen] = useState(false);
  const [numberOfPacks, setNumberOfPacks] = useState(0);
  const [basePackName, setBasePackName] = useState("Elenco Draftado");
  
  const { participants } = useChampionships();
  
  const activeParticipants = useMemo(() => participants.filter(p => p.status === 'Ativo'), [participants]);

  useEffect(() => {
    if(open) {
        setNumberOfPacks(activeParticipants.length);
        setBasePackName("Elenco Draftado");
    }
  }, [open, activeParticipants]);

  const handleGenerate = () => {
    onGenerate(numberOfPacks, basePackName);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild disabled={disabled}>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Iniciar Novo Draft</DialogTitle>
          <DialogDescription>
            Configure os parâmetros para gerar novos elencos para o draft.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-4">
            <Alert>
                <Users className="h-4 w-4" />
                <AlertTitle>Agentes Livres Disponíveis: {freeAgentsCount}</AlertTitle>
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
        <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={handleGenerate} disabled={numberOfPacks <= 0}><Dices className="mr-2 h-4 w-4"/> Gerar Packs</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

    
