
"use client";

import React, { useState, useRef } from 'react';
import Papa from 'papaparse';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { FileText, Upload, Trash2, GitMerge } from 'lucide-react';
import { useChampionships } from '@/context/championships-context';
import type { Player, Participant } from '@/hooks/use-championships-manager';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Label } from '../ui/label';
import { dbManager } from '@/lib/idb-manager';

export default function ImportFreeAgentsTab() {
  const [isParsing, setIsParsing] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { freeAgents, participants, setParticipants, addFreeAgents, clearFreeAgents } = useChampionships();
  
  const freeAgentsCount = freeAgents?.length || 0;

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      setSelectedFile(event.target.files[0]);
    } else {
      setSelectedFile(null);
    }
  };

  const handleClear = async () => {
    await clearFreeAgents();
    toast({
        title: "Jogadores Livres Removidos!",
        description: "A lista de agentes livres foi limpa com sucesso.",
        variant: "destructive"
    });
  };

  const processFile = (file: File, onComplete: (data: Player[]) => Promise<void>) => {
    setIsParsing(true);
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true, 
      transformHeader: header => header.trim(),
      complete: async (results) => {
        const data = results.data as any[];
        
        const requiredColumns = ['NOME', 'POS', 'OVERALL'];
        const fileColumns = (results.meta.fields || []).map(f => f.toUpperCase().trim());
        
        if(!requiredColumns.every(col => fileColumns.includes(col))) {
            toast({
                title: 'Arquivo CSV Inválido',
                description: `O arquivo CSV deve conter pelo menos as colunas: ${requiredColumns.join(', ')}.`,
                variant: 'destructive',
            });
            setIsParsing(false);
            return;
        }
        
        const validPlayers = data.filter(player => player.NOME && String(player.NOME).trim() !== '');

        const playersToStore: Player[] = validPlayers.map(player => ({
            ...player,
            id: player.id || crypto.randomUUID(), // Use existing ID or create new one
            NOME: String(player.NOME).trim(),
        }));
        
        await onComplete(playersToStore);

        setSelectedFile(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
        setIsParsing(false);
      },
      error: (error) => {
        toast({
          title: 'Erro ao ler o arquivo',
          description: error.message,
          variant: 'destructive',
        });
        setIsParsing(false);
      },
    });
  };

  const handleReplaceImport = () => {
    if (!selectedFile) return;

    processFile(selectedFile, async (playersFromCsv) => {
      // 1. Create a Set of player NAMES that are already in teams.
      const playerNamesInTeams = new Set<string>();
      participants.forEach(participant => {
        participant.teamsInfo.forEach(teamInfo => {
          (teamInfo.team.players || []).forEach(player => {
            playerNamesInTeams.add(player.NOME.toLowerCase());
          });
        });
      });

      // 2. Filter players from CSV, keeping only those NOT in any team.
      const newFreeAgents = playersFromCsv.filter(player => !playerNamesInTeams.has(player.NOME.toLowerCase()));

      // 3. Replace the free agents list with this new, filtered list.
      await clearFreeAgents(); 
      await addFreeAgents(newFreeAgents); 

      toast({
        title: 'Jogadores Livres Substituídos!',
        description: `Foram importados ${newFreeAgents.length} jogadores. ${playersFromCsv.length - newFreeAgents.length} jogadores que já estavam em equipes foram ignorados.`,
      });
    });
  };

  const handleMergeImport = () => {
    if (!selectedFile) return;

    processFile(selectedFile, async (playersFromFile) => {
        let updatedParticipants = JSON.parse(JSON.stringify(participants)) as Participant[];
        let currentFreeAgents = await dbManager.getFreeAgents();

        let updatedInTeam = 0;
        let updatedInFA = 0;
        let newFreeAgentsCount = 0;

        for (const playerFromFile of playersFromFile) {
            const playerNameLower = playerFromFile.NOME.toLowerCase();
            let found = false;

            // Check and update players within teams
            for (const p of updatedParticipants) {
                for (const ti of p.teamsInfo) {
                    const playerIndex = ti.team.players?.findIndex(pl => pl.NOME.toLowerCase() === playerNameLower);
                    if (playerIndex !== undefined && playerIndex > -1) {
                        const originalPlayer = ti.team.players![playerIndex];
                        ti.team.players![playerIndex] = { ...originalPlayer, ...playerFromFile };
                        updatedInTeam++;
                        found = true;
                        break; 
                    }
                }
                if(found) break;
            }

            if (found) continue; // Already updated in a team, move to next player from file

            // Check and update players in free agents list
            const faIndex = currentFreeAgents.findIndex(fa => fa.NOME.toLowerCase() === playerNameLower);
            if (faIndex > -1) {
                const originalPlayer = currentFreeAgents[faIndex];
                currentFreeAgents[faIndex] = { ...originalPlayer, ...playerFromFile };
                updatedInFA++;
            } else {
                // Player is completely new
                currentFreeAgents.push(playerFromFile);
                newFreeAgentsCount++;
            }
        }
      
        setParticipants(updatedParticipants);
        await dbManager.saveParticipants(updatedParticipants);
        
        await clearFreeAgents();
        await addFreeAgents(currentFreeAgents);

        toast({
            title: 'Lista de Jogadores Mesclada!',
            description: `${newFreeAgentsCount} novos adicionados, ${updatedInFA} agentes livres atualizados, ${updatedInTeam} jogadores em times atualizados.`,
        });
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Importar Jogadores Livres</CardTitle>
        <CardDescription>
          Faça o upload de um arquivo CSV para gerenciar a lista de jogadores sem clube (Agentes Livres) disponíveis no mercado.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <Label htmlFor="csv-upload" className="mb-2 flex items-center gap-2"><FileText className="h-4 w-4" />Arquivo CSV</Label>
            <div className="flex items-center gap-4">
                <Button asChild variant="outline">
                    <Label htmlFor="csv-upload-input" className="cursor-pointer">
                        Escolher arquivo
                    </Label>
                </Button>
                <Input 
                    id="csv-upload-input"
                    type="file" 
                    accept=".csv" 
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    disabled={isParsing}
                    className="hidden"
                />
                 <span className="text-sm text-muted-foreground">
                    {selectedFile ? selectedFile.name : 'Nenhum arquivo escolhido'}
                </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
              <Button onClick={handleReplaceImport} disabled={isParsing || !selectedFile}>
                  {isParsing ? 'Processando...' : 'Importar e Substituir'}
                  {!isParsing && <Upload className="ml-2 h-4 w-4" />}
              </Button>
              <Button onClick={handleMergeImport} variant="secondary" disabled={isParsing || !selectedFile}>
                  {isParsing ? 'Processando...' : 'Mesclar com Lista Existente'}
                  {!isParsing && <GitMerge className="ml-2 h-4 w-4" />}
              </Button>
               <AlertDialog>
                  <AlertDialogTrigger asChild>
                      <Button variant="destructive" disabled={freeAgentsCount === 0 || isParsing}>
                          <Trash2 className="mr-2 h-4 w-4" />
                          Limpar Lista ({freeAgentsCount})
                      </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                      <AlertDialogHeader>
                      <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                      <AlertDialogDescription>
                          Esta ação não pode ser desfeita. Isso excluirá permanentemente todos os {freeAgentsCount} jogadores da lista de Agentes Livres.
                      </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={handleClear}>Sim, excluir</AlertDialogAction>
                      </AlertDialogFooter>
                  </AlertDialogContent>
              </AlertDialog>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
