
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Play, Shield, Ticket, CheckCircle } from "lucide-react";
import type { Championship, TeamDataWithGroup } from "@/hooks/use-championships-manager";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { calculateStandings } from "@/lib/championship-utils";

type Pairing = { teamA: TeamDataWithGroup | null; teamB: TeamDataWithGroup | null };

type DrawKnockoutFormProps = {
  championship: Championship;
  onDraw: (pairings: Pairing[]) => void;
  children: React.ReactNode;
};

export default function DrawKnockoutForm({
  championship,
  onDraw,
  children,
}: DrawKnockoutFormProps) {
  const [open, setOpen] = useState(false);
  const [qualifiedTeams, setQualifiedTeams] = useState<TeamDataWithGroup[]>([]);
  const [teamsToDraw, setTeamsToDraw] = useState<TeamDataWithGroup[]>([]);
  const [pairings, setPairings] = useState<Pairing[]>([]);
  
  const [isDrawing, setIsDrawing] = useState(false);
  const [isDrawStarted, setIsDrawStarted] = useState(false);
  const [shufflingTeam, setShufflingTeam] = useState<TeamDataWithGroup | null>(null);
  const [lastDrawnTeam, setLastDrawnTeam] = useState<TeamDataWithGroup | null>(null);

  const isDrawComplete = teamsToDraw.length === 0 && isDrawStarted;

  const resetState = () => {
    setQualifiedTeams([]);
    setTeamsToDraw([]);
    setPairings([]);
    setIsDrawing(false);
    setIsDrawStarted(false);
    setShufflingTeam(null);
    setLastDrawnTeam(null);
  };

  useEffect(() => {
    if (!open) {
      setTimeout(resetState, 300);
      return;
    } 

    const { teams, matches, settings, pointAdjustments } = championship;
    let finalQualifiedTeams: TeamDataWithGroup[] = [];

    if (settings.type === 'torneio-extra') {
      // For this specific type, the qualified teams are passed directly
      finalQualifiedTeams = championship.teams;
    } else if (settings.type === 'grupos-mata-mata' || settings.type === 'chaves-cruzadas') {
      const groupNames = [...new Set(teams.map(t => t.group).filter(Boolean))].sort();
      groupNames.forEach(groupName => {
        if (groupName) {
            const groupStandings = calculateStandings(teams, matches, settings.groupStageTiebreakers, pointAdjustments, groupName);
            const qualified = groupStandings.slice(0, settings.qualifiedPerGroup).map(s => teams.find(t => t.id === s.teamId)!);
            finalQualifiedTeams.push(...qualified);
        }
      });
    }
    
    setQualifiedTeams(finalQualifiedTeams);
    setTeamsToDraw([...finalQualifiedTeams].sort(() => 0.5 - Math.random()));
    setPairings([]);

  }, [championship, open]);

  useEffect(() => {
    if (!isDrawStarted || !open) return;
    
    let localTeamsToDraw = [...qualifiedTeams].sort(() => 0.5 - Math.random());
    let tempDrawnPair: (TeamDataWithGroup | null)[] = [null, null];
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
  }, [isDrawStarted, open, qualifiedTeams]);

  const handleStartDraw = () => {
    if (teamsToDraw.length > 0 && !isDrawStarted) {
      setIsDrawStarted(true);
    }
  };
  
  const handleCancel = () => {
      setOpen(false);
  }
  
  const handleGenerateMatches = () => {
      const finalPairings = pairings.filter(p => p.teamA && p.teamB) as { teamA: TeamDataWithGroup, teamB: TeamDataWithGroup }[];
      if (finalPairings.length === qualifiedTeams.length / 2) {
          onDraw(finalPairings);
      }
      setOpen(false);
  }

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
    <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>{children}</DialogTrigger>
        <DialogContent className="sm:max-w-6xl max-h-[90vh] flex flex-col">
            <DialogHeader>
                <DialogTitle>Sorteio dos Confrontos da Fase Final</DialogTitle>
                <DialogDescription>
                As equipes classificadas estão no pote. Inicie o sorteio para definir os confrontos do mata-mata.
                </DialogDescription>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto space-y-4 pr-2">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Card className="md:col-span-1">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><Ticket/> Equipes Classificadas</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ScrollArea className="h-48 border rounded-md p-2">
                                <ul className="space-y-2">
                                {teamsToDraw.map(team => (
                                    <li key={team.id} className="text-sm font-medium p-2 bg-muted rounded-md flex items-center gap-2">
                                        {team.logoUrl ? <Image src={team.logoUrl} alt={team.name} width={20} height={20} className="rounded-full" /> : <Shield className="w-5 h-5"/>}
                                        {team.name}
                                        <span className="text-xs text-muted-foreground">({team.group})</span>
                                    </li>
                                ))}
                                {teamsToDraw.length === 0 && qualifiedTeams.length > 0 && <p className="text-center text-muted-foreground pt-16">Pote Vazio!</p>}
                                {qualifiedTeams.length === 0 && <p className="text-center text-muted-foreground pt-16">Nenhuma equipe classificada.</p>}
                                </ul>
                            </ScrollArea>
                        </CardContent>
                    </Card>

                    <div className="md:col-span-2 flex flex-col items-center justify-center space-y-4 p-4 border rounded-lg bg-muted/50 min-h-[250px]">
                        <div className="text-center">
                            <p className="text-sm text-muted-foreground mb-4">{isDrawing ? 'Sorteando...' : 'Último time sorteado:'}</p>
                            <TeamDisplay team={isDrawing ? shufflingTeam : lastDrawnTeam} />
                            {lastDrawnTeam && <p className="text-sm text-muted-foreground mt-2">({lastDrawnTeam.group})</p>}
                        </div>
                        <Button onClick={handleStartDraw} className="w-full max-w-xs" disabled={isDrawing || isDrawStarted || qualifiedTeams.length === 0} size="lg">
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
                                       <div className="flex flex-col items-end">
                                            <span className="font-semibold">{pairing.teamA?.name ?? 'Aguardando...'}</span>
                                            {pairing.teamA && <span className="text-xs text-muted-foreground">{pairing.teamA.group}</span>}
                                       </div>
                                       {pairing.teamA?.logoUrl ? <Image src={pairing.teamA.logoUrl} alt={pairing.teamA.name} width={32} height={32} className="rounded-full" /> : <Shield className="w-8 h-8 text-muted-foreground" />}
                                   </div>
                                   <span className="font-bold text-muted-foreground">vs</span>
                                    <div className="flex-1 text-left flex items-center justify-start gap-2">
                                       {pairing.teamB?.logoUrl ? <Image src={pairing.teamB?.logoUrl ?? ''} alt={pairing.teamB?.name ?? ''} width={32} height={32} className="rounded-full" /> : <Shield className="w-8 h-8 text-muted-foreground" />}
                                       <div className="flex flex-col items-start">
                                            <span className="font-semibold">{pairing.teamB?.name ?? 'Aguardando...'}</span>
                                            {pairing.teamB && <span className="text-xs text-muted-foreground">{pairing.teamB.group}</span>}
                                       </div>
                                   </div>
                               </div>
                           </Card>
                        ))}
                    </CardContent>
                </Card>
            </div>
            
            <DialogFooter>
                <Button variant="outline" onClick={handleCancel}>
                Cancelar
                </Button>
                <Button onClick={handleGenerateMatches} disabled={!isDrawComplete || isDrawing}>
                 {isDrawComplete ? "Gerar Jogos da Fase Final" : "Aguardando Sorteio"}
                 {isDrawComplete && <CheckCircle className="ml-2"/>}
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
  );
}
