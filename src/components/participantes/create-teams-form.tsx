
"use client";

import React, { useMemo, useState, useEffect } from "react";
import type { Player, TeamDataWithGroup, ChampionshipSettings, PlayerPack, Championship } from "@/hooks/use-championships-manager";
import type { Participant } from "@/hooks/use-championships-manager";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { VenetianMask, Shield, Image as ImageIcon, CheckCircle, AlertTriangle, Package } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useChampionships } from "@/context/championships-context";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { dbManager, type ShieldData } from "@/lib/idb-manager";
import NextImage from 'next/image';

interface CreateTeamsFormProps {
  settings: Pick<ChampionshipSettings, 'totalTeams'>;
  participants: Participant[];
  onBack: () => void;
  onCancel: () => void;
  onFinish: (data: { teams: TeamDataWithGroup[], players: Record<string, Player[]> }) => void;
}

type TeamSetup = {
  manager: string;
  psnId: string;
  country: string;
  isNewManager: boolean;
  teamName: string;
  teamAbbreviation: string;
  teamLogoUrl: string;
  packId: string | null;
};

export default function CreateTeamsForm({
  settings,
  participants,
  onBack,
  onCancel,
  onFinish,
}: CreateTeamsFormProps) {
  const [selectedManagers, setSelectedManagers] = useState<Map<string, TeamSetup>>(new Map());
  const { toast } = useToast();
  const { playerPacks, isInitialized: isChampsInitialized } = useChampionships();
  const [shields, setShields] = useState<ShieldData[]>([]);

  useEffect(() => {
    dbManager.getShields().then(setShields);
  }, []);
  
  const totalTeamsNeeded = typeof settings.totalTeams === 'string' 
    ? parseInt(settings.totalTeams, 10) 
    : settings.totalTeams;
  
  const isReady = useMemo(() => {
    if (selectedManagers.size !== totalTeamsNeeded) return false;
    for (const setup of selectedManagers.values()) {
        if (!setup.teamName || !setup.packId) return false;
    }
    return true;
  }, [selectedManagers, totalTeamsNeeded]);
  
  const availableParticipants = useMemo(() => {
    return participants.filter(p => p.status === 'Ativo');
  }, [participants]);

    const availablePacks = useMemo(() => {
        const usedPackIds = new Set<string>();
        selectedManagers.forEach(setup => {
            if (setup.packId) {
                usedPackIds.add(setup.packId);
            }
        });
        
        const extractNumber = (name: string) => {
            const match = name.match(/\d+$/);
            return match ? parseInt(match[0], 10) : Infinity;
        };

        return playerPacks
            .filter(p => !p.isDraft && (!usedPackIds.has(p.id) || Array.from(selectedManagers.values()).some(s => s.packId === p.id)))
            .sort((a, b) => extractNumber(a.name) - extractNumber(b.name));
    }, [playerPacks, selectedManagers]);


  const handleManagerToggle = (participant: Participant, checked: boolean) => {
    setSelectedManagers(prev => {
      const newMap = new Map(prev);
      if (checked) {
        if (newMap.size < totalTeamsNeeded) {
          const firstTeamInfo = participant.teamsInfo?.[0];
          const isNew = !firstTeamInfo;
          
          newMap.set(participant.manager, {
            manager: participant.manager,
            psnId: participant.psnId,
            country: participant.country,
            isNewManager: isNew,
            teamName: isNew ? '' : firstTeamInfo.team.name,
            teamAbbreviation: isNew ? '' : (firstTeamInfo.team as any)?.abbreviation || '',
            teamLogoUrl: isNew ? '' : firstTeamInfo.team.logoUrl || '',
            packId: isNew ? null : firstTeamInfo.team.packId || null,
          });
        }
      } else {
        newMap.delete(participant.manager);
      }
      return newMap;
    });
  };
  
  const handleTeamInfoChange = (managerName: string, field: keyof Omit<TeamSetup, 'packId'>, value: string) => {
      setSelectedManagers(prev => {
          const newMap = new Map(prev);
          const currentSetup = newMap.get(managerName);
          if (currentSetup) {
              const updatedSetup = { ...currentSetup, [field]: value };
              
              if (field === 'teamName') {
                  const shield = shields.find(s => s.name.toLowerCase() === value.toLowerCase());
                  if (shield) {
                    updatedSetup.teamLogoUrl = `https://sortitoutsi.b-cdn.net/uploads/team/${shield.id}.png`;
                    updatedSetup.teamAbbreviation = shield.abbreviation || updatedSetup.teamAbbreviation;
                  }
              }
              newMap.set(managerName, updatedSetup);
          }
          return newMap;
      });
  };
  
  const handlePackChange = (managerName: string, packId: string) => {
    setSelectedManagers(prev => {
        const newMap = new Map(prev);
        const currentSetup = newMap.get(managerName);
        if(currentSetup) {
            newMap.set(managerName, { ...currentSetup, packId });
        }
        return newMap;
    });
  };

  const handleFinish = () => {
    if (playerPacks.length === 0 && isChampsInitialized) {
        toast({ title: "Nenhum Elenco (Pack) Encontrado", description: "Vá para a página de 'Elencos' e importe um arquivo CSV antes de criar um campeonato.", variant: "destructive"});
        return;
    }
    if (!isReady) {
        toast({ title: "Informações Incompletas", description: "Verifique se todos os managers selecionados possuem equipes configuradas com um elenco (pack) selecionado.", variant: "destructive" });
        return;
    }

    const teams: TeamDataWithGroup[] = [];
    const players: Record<string, Player[]> = {};
    let initialBudget = 500000;
    try {
        const storedRules = localStorage.getItem('ligadash_market_rules');
        if(storedRules) initialBudget = JSON.parse(storedRules).initialBudget || 500000;
    } catch (e) { console.error(e) }

    selectedManagers.forEach(setup => {
        const teamId = crypto.randomUUID();
        const pack = playerPacks.find(p => p.id === setup.packId);

        teams.push({
            id: teamId,
            name: setup.teamName,
            abbreviation: setup.teamAbbreviation,
            logoUrl: setup.teamLogoUrl,
            manager: setup.manager,
            psnId: setup.psnId,
            country: setup.country,
            budget: initialBudget,
            packId: setup.packId!,
            status: 'Ativo',
        });
        
        if (pack) {
            players[teamId] = pack.players.map(p => ({...p, id: crypto.randomUUID()}));
        }
    });

    onFinish({ teams, players });
  };
  
  const InputWithIcon = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { icon: React.ElementType }>(
    ({ icon: Icon, ...props }, ref) => {
      return (
        <div className="relative">
          <Icon className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input ref={ref} className="pl-8" {...props} />
        </div>
      );
    }
  );
  InputWithIcon.displayName = "InputWithIcon";


  return (
    <>
      <DialogHeader>
        <DialogTitle>Selecionar Managers e Montar Equipes</DialogTitle>
        <DialogDescription>
          Selecione os managers participantes e defina um nome e um elenco para cada equipe.
          <span className="font-bold"> ({selectedManagers.size} de {totalTeamsNeeded} managers selecionados)</span>
        </DialogDescription>
      </DialogHeader>

      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6 overflow-hidden py-4">
        <div className="flex flex-col gap-4 overflow-y-auto">
            <h3 className="font-semibold">1. Selecione os Managers</h3>
             <ScrollArea className="flex-1 border rounded-md p-4 h-96">
                <div className="space-y-4">
                  {availableParticipants.map(participant => (
                    <div key={participant.manager} className="flex items-center space-x-3">
                      <Checkbox
                        id={participant.manager}
                        checked={selectedManagers.has(participant.manager)}
                        onCheckedChange={(checked) => handleManagerToggle(participant, !!checked)}
                        disabled={!selectedManagers.has(participant.manager) && selectedManagers.size >= totalTeamsNeeded}
                      />
                      <Label htmlFor={participant.manager} className="flex items-center gap-3 font-normal cursor-pointer">
                        <Avatar className="w-8 h-8">
                          <AvatarImage src={`https://api.dicebear.com/8.x/bottts/svg?seed=${participant.psnId}`} alt={participant.manager} />
                          <AvatarFallback>{participant.manager.slice(0, 2)}</AvatarFallback>
                        </Avatar>
                        {participant.manager}
                      </Label>
                    </div>
                  ))}
                </div>
            </ScrollArea>
        </div>

        <div className="flex flex-col gap-4 overflow-y-auto">
             <h3 className="font-semibold">2. Equipes Selecionadas</h3>
             <ScrollArea className="flex-1 border rounded-md p-4 h-96">
                <div className="space-y-4">
                    {Array.from(selectedManagers.entries()).map(([managerName, setup]) => {
                      const pack = playerPacks.find(p => p.id === setup.packId);
                      return (
                        <Card key={managerName}>
                            <CardContent className="p-4 space-y-3">
                               <div className="flex items-start justify-between">
                                  <h4 className="font-medium">{managerName}</h4>
                                   {setup.teamLogoUrl && (
                                     <NextImage src={setup.teamLogoUrl} alt="Prévia" width={40} height={40} className="object-contain"/>
                                   )}
                               </div>
                                <InputWithIcon 
                                    placeholder="Nome da Equipe" 
                                    value={setup.teamName} 
                                    onChange={(e) => handleTeamInfoChange(managerName, 'teamName', e.target.value)} 
                                    icon={Shield} 
                                />
                                 <InputWithIcon 
                                    placeholder="Abreviação (3 letras)" 
                                    value={setup.teamAbbreviation} 
                                    onChange={(e) => handleTeamInfoChange(managerName, 'teamAbbreviation', e.target.value)} 
                                    icon={VenetianMask}
                                    maxLength={3}
                                />
                                <div className="relative">
                                    <Package className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Select 
                                        onValueChange={(packId) => handlePackChange(managerName, packId)} 
                                        value={setup.packId || undefined}
                                    >
                                        <SelectTrigger className="pl-8">
                                            <SelectValue placeholder="Selecione um elenco..."/>
                                        </SelectTrigger>
                                        <SelectContent>
                                            {availablePacks.map(pack => (
                                                <SelectItem key={pack.id} value={pack.id}>
                                                    {pack.name} ({pack.players.length} jogadores)
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                {pack && (
                                     <div className="flex items-center gap-2 p-2 bg-green-500/10 text-green-700 text-sm rounded-md">
                                        <CheckCircle className="w-4 h-4"/>
                                        <p>Elenco de {pack.players.length} jogadores carregado.</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                      )
                    })}
                    {selectedManagers.size === 0 && <p className="text-center text-muted-foreground pt-16">Selecione um manager para começar.</p>}
                </div>
             </ScrollArea>
        </div>
      </div>
     

      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button variant="outline" onClick={onBack}>
          Voltar
        </Button>
        <Button onClick={handleFinish} disabled={!isReady}>
          Próximo
        </Button>
      </DialogFooter>
    </>
  );
}
