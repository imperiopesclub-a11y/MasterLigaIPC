
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { useChampionships } from '@/context/championships-context';
import type { Player } from '@/hooks/use-championships-manager';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from '../ui/checkbox';
import { Label } from '../ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { ScrollArea } from '../ui/scroll-area';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../ui/select';
import { Input } from '../ui/input';
import { Percent, Search, Save, DollarSign } from 'lucide-react';
import { useCurrency } from '@/hooks/use-currency';
import { dbManager } from '@/lib/idb-manager';
import { PlayerAvatar } from '../player/player-avatar';

interface StartAuctionModalProps {
  children: React.ReactNode;
}

const ITEMS_PER_PAGE = 20;

export default function StartAuctionModal({ children }: StartAuctionModalProps) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);
  const { startAuction, participants } = useChampionships();
  const { toast } = useToast();
  const { formatCurrency, parsePlayerCurrency } = useCurrency();
  
  const [allFreeAgents, setAllFreeAgents] = useState<Player[]>([]);
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<Set<string>>(new Set());
  const [initialBidValues, setInitialBidValues] = useState<Record<string, number>>({});
  const [turnOrder, setTurnOrder] = useState<string[]>([]);
  const [sortMethod, setSortMethod] = useState<'random' | 'budget_asc' | 'budget_desc'>('random');
  const [bidIncrementPercentage, setBidIncrementPercentage] = useState(10);
  
  // States for filtering and pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [overallFilter, setOverallFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  
  useEffect(() => {
    if (open && step === 1) {
      dbManager.getFreeAgents().then(setAllFreeAgents);
    }
  }, [open, step]);

  const filteredPlayers = useMemo(() => {
    return allFreeAgents
      .filter(player => {
        const nameMatch = player.NOME.toLowerCase().includes(searchQuery.toLowerCase());
        const overall = parseInt(player.OVERALL, 10);
        let overallMatch = true;
        if (overallFilter !== 'all') {
          const [min, max] = overallFilter.split('-').map(Number);
          overallMatch = overall >= min && overall <= (max || 99);
        }
        return nameMatch && overallMatch;
      })
      .sort((a,b) => parseInt(b.OVERALL, 10) - parseInt(a.OVERALL, 10));
  }, [allFreeAgents, searchQuery, overallFilter]);
  
  const totalPages = Math.ceil(filteredPlayers.length / ITEMS_PER_PAGE);
  
  const paginatedPlayers = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return filteredPlayers.slice(startIndex, endIndex);
  }, [filteredPlayers, currentPage]);

  const handlePlayerToggle = (playerId: string, player: Player) => {
    setSelectedPlayerIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(playerId)) {
        newSet.delete(playerId);
        setInitialBidValues(currentValues => {
            const newValues = {...currentValues};
            delete newValues[playerId];
            return newValues;
        });
      } else {
        newSet.add(playerId);
        setInitialBidValues(currentValues => ({
            ...currentValues,
            [playerId]: parsePlayerCurrency(player['VALOR DE MERCADO'])
        }));
      }
      return newSet;
    });
  };

  const handleNextStep = () => {
    if (selectedPlayerIds.size === 0) {
      toast({ title: 'Nenhum jogador selecionado', description: 'Você deve selecionar pelo menos um jogador para o leilão.', variant: 'destructive' });
      return;
    }
    
    const activeParticipants = participants.filter(p => p.status === 'Ativo');
    const allTeamIds = activeParticipants.flatMap(p => p.teamsInfo.map(ti => ti.team.id!));

    let sortedTeamIds: string[];
    switch (sortMethod) {
      case 'budget_asc':
        sortedTeamIds = [...allTeamIds].sort((a,b) => (participants.find(p=>p.teamsInfo.some(ti=>ti.team.id === a))?.teamsInfo[0].team.budget || 0) - (participants.find(p=>p.teamsInfo.some(ti=>ti.team.id === b))?.teamsInfo[0].team.budget || 0));
        break;
      case 'budget_desc':
        sortedTeamIds = [...allTeamIds].sort((a,b) => (participants.find(p=>p.teamsInfo.some(ti=>ti.team.id === b))?.teamsInfo[0].team.budget || 0) - (participants.find(p=>p.teamsInfo.some(ti=>ti.team.id === a))?.teamsInfo[0].team.budget || 0));
        break;
      case 'random':
      default:
        sortedTeamIds = [...allTeamIds].sort(() => Math.random() - 0.5);
        break;
    }
    setTurnOrder(sortedTeamIds);
    setStep(2);
  };

  const handleSaveAuctionConfig = () => {
    startAuction(Array.from(selectedPlayerIds), turnOrder, bidIncrementPercentage, initialBidValues);
    toast({
      title: 'Configuração Salva!',
      description: `O leilão com ${selectedPlayerIds.size} jogadores foi agendado. Ative-o na página de Configurações da Liga.`,
    });
    setOpen(false);
    resetState();
  };

  const resetState = () => {
    setStep(1);
    setSelectedPlayerIds(new Set());
    setTurnOrder([]);
    setBidIncrementPercentage(10);
    setSearchQuery('');
    setOverallFilter('all');
    setCurrentPage(1);
    setInitialBidValues({});
  };
  
  const getTeamName = (teamId: string) => {
      return participants.find(p => p.teamsInfo.some(ti => ti.team.id === teamId))?.teamsInfo[0].team.name || "Equipe Desconhecida";
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      if (!isOpen) resetState();
      setOpen(isOpen);
    }}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col">
        {step === 1 && (
          <>
            <DialogHeader>
              <DialogTitle>Configurar Leilão - Passo 1/2</DialogTitle>
              <DialogDescription>Selecione os jogadores da lista de Agentes Livres e defina seus lances iniciais.</DialogDescription>
            </DialogHeader>
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input 
                        placeholder="Buscar por nome..."
                        value={searchQuery}
                        onChange={(e) => {
                            setSearchQuery(e.target.value);
                            setCurrentPage(1);
                        }}
                        className="pl-8"
                    />
                </div>
                <Select
                    onValueChange={(value) => {
                        setOverallFilter(value);
                        setCurrentPage(1);
                    }}
                    defaultValue="all"
                >
                    <SelectTrigger>
                        <SelectValue placeholder="Filtrar por Overall" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Todos os Overalls</SelectItem>
                        <SelectItem value="90-99">90-99</SelectItem>
                        <SelectItem value="80-89">80-89</SelectItem>
                        <SelectItem value="70-79">70-79</SelectItem>
                        <SelectItem value="0-69">Abaixo de 70</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <div className="flex-1 overflow-y-auto pr-4">
                <ScrollArea className="h-[400px] border rounded-md p-4">
                    <div className="space-y-4">
                    {paginatedPlayers.map(player => (
                        <div key={player.id} className="flex items-center space-x-3">
                            <Checkbox
                                id={player.id}
                                checked={selectedPlayerIds.has(player.id)}
                                onCheckedChange={() => handlePlayerToggle(player.id, player)}
                            />
                            <Label htmlFor={player.id} className="flex-1 flex items-center justify-between gap-3 font-normal cursor-pointer">
                                <div className="flex items-center gap-3">
                                    <PlayerAvatar player={player} className="h-8 w-8" />
                                    <div>
                                        <p>{player.NOME} (OVR: {player.OVERALL})</p>
                                        <p className="text-xs text-muted-foreground">{player.POS}</p>
                                    </div>
                                </div>
                                {selectedPlayerIds.has(player.id) && (
                                     <div className="relative w-40">
                                        <DollarSign className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input 
                                            type="number" 
                                            className="pl-8"
                                            value={initialBidValues[player.id] || ''}
                                            onChange={e => setInitialBidValues(v => ({...v, [player.id]: Number(e.target.value)}))}
                                            onClick={(e) => e.preventDefault()} // Prevent label click from toggling checkbox
                                        />
                                    </div>
                                )}
                            </Label>
                        </div>
                    ))}
                    {filteredPlayers.length === 0 && <p className="text-center text-muted-foreground pt-16">Nenhum jogador encontrado com os filtros atuais.</p>}
                    </div>
                </ScrollArea>
            </div>
             {totalPages > 1 && (
                <div className="flex justify-center items-center gap-2 mt-4">
                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))} disabled={currentPage === 1}>
                        Anterior
                    </Button>
                    <span className="text-sm text-muted-foreground">
                        Página {currentPage} de {totalPages}
                    </span>
                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))} disabled={currentPage === totalPages}>
                        Próxima
                    </Button>
                </div>
             )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button onClick={handleNextStep}>Próximo ({selectedPlayerIds.size} selecionados)</Button>
            </DialogFooter>
          </>
        )}
        {step === 2 && (
            <>
                <DialogHeader>
                    <DialogTitle>Configurar Leilão - Passo 2/2</DialogTitle>
                    <DialogDescription>Confirme a ordem dos lances e defina as regras do leilão.</DialogDescription>
                </DialogHeader>
                 <div className="flex-1 overflow-y-auto pr-4 space-y-4">
                     <div className="grid grid-cols-2 gap-4">
                        <div>
                            <Label>Ordem dos Lances</Label>
                            <Select onValueChange={(val: 'random' | 'budget_asc' | 'budget_desc') => setSortMethod(val)} defaultValue={sortMethod}>
                                <SelectTrigger><SelectValue/></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="random">Aleatório</SelectItem>
                                    <SelectItem value="budget_asc">Orçamento (Menor para Maior)</SelectItem>
                                    <SelectItem value="budget_desc">Orçamento (Maior para Menor)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                           <Label>Incremento Mínimo do Lance</Label>
                           <div className="relative">
                               <Input
                                   type="number"
                                   value={bidIncrementPercentage}
                                   onChange={(e) => setBidIncrementPercentage(Number(e.target.value))}
                                   className="pr-8"
                               />
                               <Percent className="absolute right-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                           </div>
                        </div>
                     </div>
                     <ScrollArea className="h-[350px] border rounded-md p-4">
                         <ol className="space-y-2 list-decimal list-inside">
                            {turnOrder.map((teamId, index) => (
                                <li key={teamId} className="p-2 bg-muted rounded-md">{index + 1}. {getTeamName(teamId)}</li>
                            ))}
                         </ol>
                    </ScrollArea>
                </div>
                 <DialogFooter>
                    <Button variant="outline" onClick={() => setStep(1)}>Voltar</Button>
                    <Button onClick={handleSaveAuctionConfig}><Save className="mr-2 h-4 w-4"/>Salvar Configuração do Leilão</Button>
                </DialogFooter>
            </>
        )}
      </DialogContent>
    </Dialog>
  );
}
