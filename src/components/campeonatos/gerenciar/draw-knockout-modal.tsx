
"use client";

import * as React from "react";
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

type Pairing = { teamA: TeamDataWithGroup | null; teamB: TeamDataWithGroup | null };

type DrawKnockoutModalProps = {
  pot1: TeamDataWithGroup[];
  pot2: TeamDataWithGroup[];
  onDraw: () => void;
  children: React.ReactNode;
  disabled: boolean;
};

export default function DrawKnockoutModal({
  pot1,
  pot2,
  onDraw,
  children,
  disabled
}: DrawKnockoutModalProps) {
  const [open, setOpen] = useState(false);
  const [pairings, setPairings] = useState<Pairing[]>([]);
  
  const [isDrawing, setIsDrawing] = useState(false);
  const [isDrawStarted, setIsDrawStarted] = useState(false);
  
  const [currentPot1Team, setCurrentPot1Team] = useState<TeamDataWithGroup | null>(null);
  const [shufflingPot2Team, setShufflingPot2Team] = useState<TeamDataWithGroup | null>(null);
  
  const isDrawComplete = pairings.length === pot1.length && isDrawStarted;


  const handleStartDraw = async () => {
    if (isDrawStarted || pot1.length === 0 || pot2.length === 0) return;
    setIsDrawStarted(true);
    setIsDrawing(true);
    
    let localPot1 = [...pot1].sort(() => 0.5 - Math.random());
    let localPot2 = [...pot2].sort(() => 0.5 - Math.random());
    let drawnPairings: Pairing[] = [];

    for(const teamA of localPot1) {
        setCurrentPot1Team(teamA);
        await new Promise(res => setTimeout(res, 500));
        
        const spinInterval = setInterval(() => {
            const randomTeam = localPot2[Math.floor(Math.random() * localPot2.length)];
            setShufflingPot2Team(randomTeam);
        }, 100);

        await new Promise(res => setTimeout(res, 1500));
        clearInterval(spinInterval);
        
        const drawnTeamB = localPot2.shift()!;
        setShufflingPot2Team(drawnTeamB);
        
        await new Promise(res => setTimeout(res, 500));

        drawnPairings.push({ teamA, teamB: drawnTeamB });
        setPairings([...drawnPairings]);

        await new Promise(res => setTimeout(res, 1500));
    }
    
    setIsDrawing(false);
  };
  
  const handleCancel = () => {
      setOpen(false);
  }
  
  const handleGenerateMatches = () => {
      if(isDrawComplete) {
          onDraw();
      }
      setOpen(false);
  }

  const TeamDisplay = ({ team, potNumber }: { team: TeamDataWithGroup | null, potNumber: number }) => {
    if (!team) return <div className="text-4xl font-bold text-primary animate-pulse">?</div>;
    return (
      <div className="flex flex-col items-center gap-2 animate-in fade-in-50 zoom-in-50">
          {team.logoUrl ? (
            <Image src={team.logoUrl} alt={team.name} width={80} height={80} className="object-contain" />
          ) : (
            <Shield className="w-20 h-20 text-muted-foreground" />
          )}
          <p className="font-bold text-lg">{team.name}</p>
          <p className="text-xs text-muted-foreground">Pote {potNumber}</p>
      </div>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>{React.cloneElement(children as React.ReactElement, { disabled })}</DialogTrigger>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col">
            <DialogHeader>
                <DialogTitle>Sorteio dos Confrontos das Oitavas de Final</DialogTitle>
                <DialogDescription>
                  Equipes do Pote 1 enfrentarão equipes do Pote 2.
                </DialogDescription>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto space-y-4 pr-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                   <div className="flex flex-col items-center justify-center space-y-4 p-4 border rounded-lg bg-muted/50 min-h-[250px]">
                      <TeamDisplay team={currentPot1Team} potNumber={1} />
                   </div>
                   <div className="flex flex-col items-center justify-center space-y-4 p-4 border rounded-lg bg-muted/50 min-h-[250px]">
                      <TeamDisplay team={shufflingPot2Team} potNumber={2} />
                   </div>
                </div>
                 <div className="flex justify-center">
                    <Button onClick={handleStartDraw} className="w-full max-w-xs" disabled={isDrawing || isDrawStarted} size="lg">
                        <Play className="mr-2 h-5 w-5" />
                        Iniciar Sorteio
                    </Button>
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
                                       <span className="font-semibold">{pairing.teamA?.name}</span>
                                       {pairing.teamA?.logoUrl ? <Image src={pairing.teamA.logoUrl} alt={pairing.teamA.name} width={32} height={32} className="object-contain" /> : <Shield className="w-8 h-8 text-muted-foreground" />}
                                   </div>
                                   <span className="font-bold text-muted-foreground">vs</span>
                                    <div className="flex-1 text-left flex items-center justify-start gap-2">
                                       {pairing.teamB?.logoUrl ? <Image src={pairing.teamB?.logoUrl ?? ''} alt={pairing.teamB?.name ?? ''} width={32} height={32} className="object-contain" /> : <Shield className="w-8 h-8 text-muted-foreground" />}
                                       <span className="font-semibold">{pairing.teamB?.name}</span>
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
                 {isDrawComplete ? "Gerar Jogos" : "Aguardando Sorteio"}
                 {isDrawComplete && <CheckCircle className="ml-2"/>}
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
  );
}
