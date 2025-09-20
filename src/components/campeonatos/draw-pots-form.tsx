
"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Play, Shield, Ticket, CheckCircle } from "lucide-react";
import type { TeamDataWithGroup } from "@/hooks/use-championships-manager";
import Image from "next/image";
import { cn } from "@/lib/utils";

type DrawPotsFormProps = {
  teams: TeamDataWithGroup[];
  onBack: () => void;
  onCancel: () => void;
  onFinish: (teamsWithPots: TeamDataWithGroup[]) => void;
};

export default function DrawPotsForm({
  teams,
  onBack,
  onCancel,
  onFinish,
}: DrawPotsFormProps) {
  const [teamsToDraw, setTeamsToDraw] = useState([...teams].sort(() => 0.5 - Math.random()));
  const [drawnPots, setDrawnPots] = useState<Record<string, TeamDataWithGroup[]>>({
    "Pote 1": [], "Pote 2": [], "Pote 3": [], "Pote 4": [],
  });
  
  const [isDrawing, setIsDrawing] = useState(false);
  const [isDrawStarted, setIsDrawStarted] = useState(false);
  const [shufflingTeam, setShufflingTeam] = useState<TeamDataWithGroup | null>(null);
  const [lastDrawnTeam, setLastDrawnTeam] = useState<TeamDataWithGroup | null>(null);

  const isDrawComplete = teamsToDraw.length === 0 && isDrawStarted;

  const potPrefixes: { [key: string]: string } = {
    "Pote 1": "A", "Pote 2": "B", "Pote 3": "C", "Pote 4": "D",
  };

  const getFinalTeamsWithPots = (): TeamDataWithGroup[] => {
    const finalTeams: TeamDataWithGroup[] = [];
    Object.entries(drawnPots).forEach(([potName, teamsInPot], potIndex) => {
        teamsInPot.forEach((team, teamIndex) => {
            const potNumber = potIndex + 1;
            const nomenclature = `${potPrefixes[potName]}${teamIndex + 1}`;
            finalTeams.push({ ...team, pot: potNumber, abbreviation: nomenclature });
        });
    });
    return finalTeams;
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
            const potIndex = teamsDrawnCount % 4;
            const potName = `Pote ${potIndex + 1}`;
    
            setDrawnPots(prev => {
                const currentPot = prev[potName] || [];
                return {
                    ...prev,
                    [potName]: [...currentPot, { ...drawnTeam, pot: potIndex + 1 }]
                };
            });
            
            setTeamsToDraw(remainingTeams);
            setIsDrawing(false);

        }, 1000); 
    }, 2000); 

    return () => clearInterval(drawInterval);
  }, [isDrawStarted, teams]);

  const handleStartDraw = () => {
    if (teamsToDraw.length > 0 && !isDrawStarted) {
      setIsDrawStarted(true);
    }
  };

  const potColors = ["bg-pot-1", "bg-pot-2", "bg-pot-3", "bg-pot-4"];
  
  const TeamDisplay = ({ team }: { team: TeamDataWithGroup | null }) => {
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
    <>
      <DialogHeader>
        <DialogTitle>Sorteio dos Potes</DialogTitle>
        <DialogDescription>
          Inicie o sorteio para distribuir as 32 equipes nos 4 potes.
        </DialogDescription>
      </DialogHeader>

      <div className="flex-1 overflow-y-auto space-y-4 pr-2">
         <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="md:col-span-1">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Ticket/> Equipes a Sortear</CardTitle>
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
                    <p className="text-sm text-muted-foreground mb-4">{isDrawing ? 'Sorteando...' : 'Última equipe sorteada:'}</p>
                    <TeamDisplay team={isDrawing ? shufflingTeam : lastDrawnTeam} />
                </div>
                 <Button onClick={handleStartDraw} className="w-full max-w-xs" disabled={isDrawing || isDrawStarted} size="lg">
                    <Play className="mr-2 h-5 w-5" />
                    Iniciar Sorteio
                </Button>
            </div>
         </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {Object.entries(drawnPots).map(([potName, groupTeams], potIndex) => (
                <Card key={potName} className={cn("flex flex-col text-white", potColors[potIndex])}>
                    <CardHeader>
                        <CardTitle className="text-xl text-center">{potName}</CardTitle>
                    </CardHeader>
                    <CardContent className="flex-1 space-y-2">
                        {groupTeams.map((team, teamIndex) => (
                            <div key={team.id} className="flex items-center gap-2 p-1.5 rounded-md bg-black/20">
                                <div className="font-mono font-bold text-sm w-6 text-center">{potPrefixes[potName]}{teamIndex + 1}</div>
                                {team.logoUrl ? (
                                    <Image src={team.logoUrl} alt={team.name} width={24} height={24} className="object-contain" />
                                ) : (
                                    <Shield className="w-6 h-6 text-white/50"/>
                                )}
                                <p className="font-semibold text-sm truncate">{team.name}</p>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            ))}
        </div>
      </div>
      
      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>Cancelar</Button>
        <Button variant="outline" onClick={onBack} disabled={isDrawStarted}>Voltar</Button>
        <Button onClick={() => onFinish(getFinalTeamsWithPots())} disabled={!isDrawComplete || isDrawing}>
          {isDrawComplete ? "Gerar Campeonato" : "Aguardando Sorteio"}
           {isDrawComplete && <CheckCircle className="ml-2"/>}
        </Button>
      </DialogFooter>
    </>
  );
}
