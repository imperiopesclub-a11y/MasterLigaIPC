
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
import type { TeamData } from "./pontos-corridos-modal";
import Image from "next/image";
import { cn } from "@/lib/utils";

type Pairing = { teamA: TeamData | null; teamB: TeamData | null };

type DrawBracketsFormProps = {
  teams: TeamData[];
  onBack: () => void;
  onCancel: () => void;
  onFinish: (pairings: { teamA: TeamData; teamB: TeamData }[]) => void;
};

export default function DrawBracketsForm({
  teams,
  onBack,
  onCancel,
  onFinish,
}: DrawBracketsFormProps) {
  const [teamsToDraw, setTeamsToDraw] = useState([...teams].sort(() => 0.5 - Math.random()));
  const [pairings, setPairings] = useState<Pairing[]>([]);
  
  const [isDrawing, setIsDrawing] = useState(false);
  const [isDrawStarted, setIsDrawStarted] = useState(false);
  const [shufflingTeam, setShufflingTeam] = useState<TeamData | null>(null);
  const [lastDrawnTeam, setLastDrawnTeam] = useState<TeamData | null>(null);

  const isDrawComplete = teamsToDraw.length === 0 && isDrawStarted;

  useEffect(() => {
    if (!isDrawStarted) return;
    
    let localTeamsToDraw = [...teams].sort(() => 0.5 - Math.random());
    let tempDrawnPair: (TeamData | null)[] = [null, null];
    let tempPairings: Pairing[] = [];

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
        
        const drawnTeam = localTeamsToDraw.shift()!;
        setLastDrawnTeam(drawnTeam);
        setShufflingTeam(null);
        
        if (tempDrawnPair[0] === null) {
          tempDrawnPair[0] = drawnTeam;
        } else {
          tempDrawnPair[1] = drawnTeam;
          tempPairings.push({ teamA: tempDrawnPair[0], teamB: tempDrawnPair[1] });
          tempDrawnPair = [null, null];
        }

        const displayPairings = [...tempPairings];
        if (tempDrawnPair[0] !== null) {
          displayPairings.push({ teamA: tempDrawnPair[0], teamB: null });
        }
        
        setPairings(displayPairings);
        setTeamsToDraw([...localTeamsToDraw]);
        
        setIsDrawing(false);

      }, 2000); // Shuffling animation duration
    }, 4000); // 4 seconds between each draw

    return () => clearInterval(drawInterval);
  }, [isDrawStarted, teams]);


  const handleStartDraw = () => {
    if (teamsToDraw.length > 0 && !isDrawStarted) {
      setIsDrawStarted(true);
    }
  };
  
  const handleFinish = () => {
      const finalPairings = pairings.filter(p => p.teamA && p.teamB) as { teamA: TeamData, teamB: TeamData }[];
      if(finalPairings.length === teams.length / 2) {
          onFinish(finalPairings);
      }
  }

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
    <>
      <DialogHeader>
        <DialogTitle>Sorteio dos Confrontos Iniciais</DialogTitle>
        <DialogDescription>
          Inicie o sorteio para definir os confrontos da primeira fase do mata-mata.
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

        <Card>
            <CardHeader>
                <CardTitle>Confrontos Definidos</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pairings.map((pairing, index) => (
                    <Card key={index} className="p-4">
                        <div className="flex items-center justify-center space-x-4">
                            <div className="flex-1 text-right flex items-center justify-end gap-2">
                                <span className="font-semibold">{pairing.teamA?.name ?? 'Aguardando...'}</span>
                                {pairing.teamA?.logoUrl ? <Image src={pairing.teamA.logoUrl} alt={pairing.teamA.name} width={32} height={32} className="object-contain" /> : <Shield className="w-8 h-8 text-muted-foreground" />}
                            </div>
                            <span className="font-bold text-muted-foreground">vs</span>
                            <div className="flex-1 text-left flex items-center justify-start gap-2">
                                {pairing.teamB?.logoUrl ? <Image src={pairing.teamB?.logoUrl ?? ''} alt={pairing.teamB?.name ?? ''} width={32} height={32} className="object-contain" /> : <Shield className="w-8 h-8 text-muted-foreground" />}
                                <span className="font-semibold">{pairing.teamB?.name ?? 'Aguardando...'}</span>
                            </div>
                        </div>
                    </Card>
                ))}
                 {pairings.length === 0 && <p className="text-sm text-muted-foreground text-center col-span-2 py-4">Os confrontos aparecerão aqui após o sorteio.</p>}
            </CardContent>
        </Card>
      </div>
      
      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button variant="outline" onClick={onBack} disabled={isDrawStarted}>
          Voltar
        </Button>
        <Button onClick={handleFinish} disabled={!isDrawComplete || isDrawing}>
          {isDrawComplete ? "Gerar Campeonato" : "Aguardando Sorteio"}
          {isDrawComplete && <CheckCircle className="ml-2"/>}
        </Button>
      </DialogFooter>
    </>
  );
}
