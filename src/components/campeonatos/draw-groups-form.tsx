

"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Play, Shield, Ticket, CheckCircle } from "lucide-react";
import type { GruposMataMataChampionshipSettings } from "./grupos-mata-mata-modal";
import type { ChavesCruzadasChampionshipSettings } from "./chaves-cruzadas-modal";
import type { TeamData } from "./pontos-corridos-modal";
import type { TeamDataWithGroup } from "@/hooks/use-championships-manager";
import Image from "next/image";
import { cn } from "@/lib/utils";


type DrawGroupsFormProps = {
  teams: TeamData[];
  settings: GruposMataMataChampionshipSettings | (Omit<ChavesCruzadasChampionshipSettings, 'totalGroups'> & { totalGroups: 2 });
  onBack: () => void;
  onCancel: () => void;
  onFinish: (teamsWithGroups: TeamDataWithGroup[]) => void;
};

export default function DrawGroupsForm({
  teams,
  settings,
  onBack,
  onCancel,
  onFinish,
}: DrawGroupsFormProps) {
  const [teamsToDraw, setTeamsToDraw] = useState([...teams].sort(() => 0.5 - Math.random()));
  const [drawnGroups, setDrawnGroups] = useState<Record<string, TeamDataWithGroup[]>>(() => {
    const initialGroups: Record<string, TeamDataWithGroup[]> = {};
    for (let i = 0; i < settings.totalGroups; i++) {
        const groupName = `Grupo ${String.fromCharCode(65 + i)}`;
        initialGroups[groupName] = [];
    }
    return initialGroups;
  });
  const [isDrawing, setIsDrawing] = useState(false);
  const [isDrawStarted, setIsDrawStarted] = useState(false);
  const [shufflingTeam, setShufflingTeam] = useState<TeamData | null>(null);
  const [lastDrawnTeam, setLastDrawnTeam] = useState<TeamData | null>(null);

  const isDrawComplete = teamsToDraw.length === 0 && isDrawStarted;
  
  const getFinalTeamsWithGroups = (): TeamDataWithGroup[] => {
    return Object.values(drawnGroups).flat();
  };

  useEffect(() => {
    if (!isDrawStarted) return;
    
    let localTeamsToDraw = [...teams].sort(() => 0.5 - Math.random());
    
    const drawInterval = setInterval(() => {
        if (localTeamsToDraw.length === 0) {
            clearInterval(drawInterval);
            setIsDrawing(false);
            return;
        }

        setIsDrawing(true);
        const shufflingInterval = setInterval(() => {
            const randomTeam = localTeamsToDraw[Math.floor(Math.random() * localTeamsToDraw.length)];
            setShufflingTeam(randomTeam);
        }, 100);

        setTimeout(() => {
            clearInterval(shufflingInterval);
            
            const [drawnTeam, ...remainingTeams] = localTeamsToDraw;
            localTeamsToDraw = remainingTeams;
            
            setLastDrawnTeam(drawnTeam);
            setShufflingTeam(null);
            
            const teamsDrawnCount = teams.length - remainingTeams.length - 1;
            const groupIndex = teamsDrawnCount % settings.totalGroups;
            const groupName = `Grupo ${String.fromCharCode(65 + groupIndex)}`;
    
            setDrawnGroups(prev => {
                const currentGroup = prev[groupName] || [];
                return {
                    ...prev,
                    [groupName]: [...currentGroup, { ...drawnTeam, group: groupName }]
                };
            });
            
            setTeamsToDraw(remainingTeams);
            setIsDrawing(false);

        }, 2000); // Shuffling animation duration
    }, 4000); // 4 seconds between each draw

    return () => clearInterval(drawInterval);
  }, [isDrawStarted, teams, settings.totalGroups]);

  const handleStartDraw = () => {
    if (teamsToDraw.length > 0 && !isDrawStarted) {
      setIsDrawStarted(true);
    }
  };
  
  const TeamDisplay = ({ team }: { team: TeamData | null }) => {
    if (!team) return <div className="text-4xl font-bold text-primary animate-pulse">?</div>;
    return (
      <div className="flex flex-col items-center gap-2 animate-in fade-in-50 zoom-in-50">
          {team.logoUrl ? (
            <Image src={team.logoUrl} alt={team.name} width={100} height={100} className="object-contain" />
          ) : (
            <Shield className="w-24 h-24 text-muted-foreground" />
          )}
          <p className="font-bold text-xl">{team.name}</p>
      </div>
    );
  }

  return (
    <DialogContent className="sm:max-w-6xl max-h-[90vh] flex flex-col">
      <DialogHeader>
        <DialogTitle>Sorteio dos Grupos</DialogTitle>
        <DialogDescription>
          Clique em "Iniciar Sorteio" para sortear as equipes nos grupos automaticamente.
        </DialogDescription>
      </DialogHeader>

      <div className="flex-1 overflow-y-auto space-y-4 pr-2">
         <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="md:col-span-1">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Ticket/> Pote de Sorteio</CardTitle>
                </CardHeader>
                <CardContent>
                    <ScrollArea className="h-48 border rounded-md p-2">
                        <ul className="space-y-2">
                          {teamsToDraw.map(team => (
                             <li key={team.id} className="text-sm font-medium p-2 bg-muted rounded-md flex items-center gap-2">
                               {team.logoUrl ? <Image src={team.logoUrl} alt={team.name} width={20} height={20} className="object-contain"/> : <Shield className="w-5 h-5"/>}
                               {team.name}
                            </li>
                          ))}
                           {teamsToDraw.length === 0 && <p className="text-center text-muted-foreground pt-16">Pote Vazio!</p>}
                        </ul>
                    </ScrollArea>
                </CardContent>
            </Card>

             <div className="md:col-span-2 flex flex-col items-center justify-center space-y-4 p-4 border rounded-lg bg-muted/50 min-h-[250px]">
                 <div className="text-center">
                    <p className="text-sm text-muted-foreground mb-4">{isDrawing ? 'Sorteando...' : 'Último time sorteado:'}</p>
                    <TeamDisplay team={isDrawing ? shufflingTeam : lastDrawnTeam} />
                </div>
                 <Button onClick={handleStartDraw} className="w-full max-w-xs" disabled={isDrawing || isDrawStarted} size="lg">
                    <Play className="mr-2 h-5 w-5" />
                    Iniciar Sorteio
                </Button>
            </div>
         </div>


        <div className={cn("grid gap-4", 
            settings.totalGroups === 1 && "md:grid-cols-1",
            settings.totalGroups === 2 && "md:grid-cols-2",
            settings.totalGroups === 3 && "md:grid-cols-3",
            settings.totalGroups >= 4 && "md:grid-cols-2 lg:grid-cols-4"
        )}>
            {Object.entries(drawnGroups).map(([groupName, groupTeams]) => (
                <Card key={groupName}>
                    <CardHeader>
                        <CardTitle className="text-lg">{groupName}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ul className="space-y-3 min-h-[100px]">
                            {groupTeams.map(team => (
                                <li key={team.id} className="flex items-center gap-3 text-sm animate-in fade-in-50">
                                    {team.logoUrl ? (
                                        <Image src={team.logoUrl} alt={team.name} width={24} height={24} className="object-contain border" />
                                    ) : (
                                        <Shield className="w-6 h-6 text-muted-foreground"/>
                                    )}
                                    <span className="font-medium">{team.name}</span>
                                </li>
                            ))}
                             {groupTeams.length === 0 && <p className="text-center text-xs text-muted-foreground pt-8">Aguardando sorteio...</p>}
                        </ul>
                    </CardContent>
                </Card>
            ))}
        </div>
      </div>
      
      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button variant="outline" onClick={onBack} disabled={isDrawStarted}>
          Voltar
        </Button>
        <Button onClick={() => onFinish(getFinalTeamsWithGroups())} disabled={!isDrawComplete || isDrawing}>
          {isDrawComplete ? "Gerar Campeonato" : "Aguardando Sorteio"}
           {isDrawComplete && <CheckCircle className="ml-2"/>}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
