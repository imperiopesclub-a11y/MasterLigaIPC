

"use client";

import React, { useState, useEffect, useRef } from 'react';
import type { PlayerPack, Participant } from '@/hooks/use-championships-manager';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ArrowRight, CheckCircle, Ticket, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Separator } from '../ui/separator';

interface DraftAnimationProps {
    participants: Participant[];
    packs: PlayerPack[];
    onComplete: (assignments: Record<string, string>) => void;
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export default function DraftAnimation({ participants, packs, onComplete }: DraftAnimationProps) {
    const [remainingParticipants, setRemainingParticipants] = useState([...participants]);
    const [remainingPacks, setRemainingPacks] = useState([...packs]);
    const [assignments, setAssignments] = useState<Record<string, string>>({});
    
    const [drawingParticipant, setDrawingParticipant] = useState<Participant | null>(null);
    const [drawingPack, setDrawingPack] = useState<PlayerPack | null>(null);
    const [isComplete, setIsComplete] = useState(false);

    useEffect(() => {
        const runDraft = async () => {
            let currentAssignments: Record<string, string> = {};
            let participantsToDraw = [...participants].sort(() => 0.5 - Math.random());
            let packsToDraw = [...packs].sort(() => 0.5 - Math.random());

            while (participantsToDraw.length > 0) {
                // "Spin" the names for visual effect
                const spinDuration = 2000;
                const spinInterval = 100;
                
                const spinParticipantInterval = setInterval(() => {
                    setDrawingParticipant(participantsToDraw[Math.floor(Math.random() * participantsToDraw.length)]);
                }, spinInterval);

                const spinPackInterval = setInterval(() => {
                     setDrawingPack(packsToDraw[Math.floor(Math.random() * packsToDraw.length)]);
                }, spinInterval)

                await sleep(spinDuration);
                clearInterval(spinParticipantInterval);
                clearInterval(spinPackInterval);

                // Final draw
                const drawnParticipant = participantsToDraw.shift()!;
                const drawnPack = packsToDraw.shift()!;

                setDrawingParticipant(drawnParticipant);
                setDrawingPack(drawnPack);
                
                await sleep(500); // Pause on the final drawn items

                currentAssignments[drawnParticipant.id] = drawnPack.id;

                setAssignments({ ...currentAssignments });
                setRemainingParticipants([...participantsToDraw]);
                setRemainingPacks([...packsToDraw]);

                await sleep(1500); // Wait before starting next draw
            }

            setIsComplete(true);
            onComplete(currentAssignments);
        };

        runDraft();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const assignedPairs = Object.entries(assignments);

    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-4">
                 <h2 className="text-2xl font-bold text-center">
                    {isComplete ? "Sorteio Concluído!" : "Sorteando Elencos..."}
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center p-4 border rounded-lg bg-muted/50 min-h-[150px]">
                    <div className="text-center">
                        <p className="font-semibold mb-2">Participante Sorteado</p>
                        {drawingParticipant ? (
                             <Card className="p-3 bg-background animate-in fade-in">
                                 <div className="flex items-center gap-3">
                                    <Avatar className="w-8 h-8"><AvatarImage src={`https://api.dicebear.com/8.x/bottts/svg?seed=${drawingParticipant.psnId}`} /><AvatarFallback>{drawingParticipant.manager.charAt(0)}</AvatarFallback></Avatar>
                                    <p className="font-medium">{drawingParticipant.manager}</p>
                                </div>
                            </Card>
                        ) : <p className="text-muted-foreground animate-pulse">...</p>}
                    </div>
                     <div className="text-center">
                        <p className="font-semibold mb-2">Elenco Sorteado</p>
                         {drawingPack ? (
                            <Card className="p-3 bg-background animate-in fade-in">
                                 <div className="flex items-center gap-3">
                                    <p className="font-medium">{drawingPack.name}</p>
                                </div>
                            </Card>
                         ) : <p className="text-muted-foreground animate-pulse">...</p>}
                    </div>
                </div>

                <Separator />
                
                <h3 className="font-semibold">Confrontos Definidos</h3>
                <div className="space-y-2">
                    {assignedPairs.length > 0 ? (
                        assignedPairs.map(([pId, packId]) => {
                             const p = participants.find(par => par.id === pId);
                             const pack = packs.find(pa => pa.id === packId);
                             if (!p || !pack) return null;
                            return (
                                 <Card key={pId} className="p-2 animate-in fade-in">
                                     <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Avatar className="w-6 h-6"><AvatarImage src={`https://api.dicebear.com/8.x/bottts/svg?seed=${p.psnId}`} /><AvatarFallback>{p.manager.charAt(0)}</AvatarFallback></Avatar>
                                            <span className="font-medium text-sm">{p.manager}</span>
                                        </div>
                                         <ArrowRight className="h-4 w-4 text-muted-foreground" />
                                        <span className="font-medium text-sm text-primary">{pack.name}</span>
                                    </div>
                                 </Card>
                            )
                        })
                    ) : (
                        <p className="text-sm text-muted-foreground text-center py-4">Aguardando o sorteio...</p>
                    )}
                </div>
            </div>

            <div className="space-y-4">
                 <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-base flex items-center gap-2"><Users /> Pote de Participantes</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Badge>{remainingParticipants.length} restantes</Badge>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-base flex items-center gap-2"><Ticket /> Pote de Elencos</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Badge>{remainingPacks.length} restantes</Badge>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
