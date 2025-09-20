
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import type { Participant } from '@/hooks/use-championships-manager';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { User, Gamepad2, Edit, Trash2, Package } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import EditParticipantModal from './edit-participant-modal';
import Image from 'next/image';
import { dbManager, type FlagData } from '@/lib/idb-manager';
import { Badge } from '../ui/badge';
import { cn } from '@/lib/utils';
import { useChampionships } from '@/context/championships-context';
import { useCurrentUser } from '@/hooks/use-current-user';

interface ParticipantCardProps {
    participant: Participant;
    onDelete: (id: string, name: string) => void;
    onSave: (updatedData: Participant) => void;
    isUserAdmin: boolean;
}

export default function ParticipantCard({ participant, onDelete, onSave, isUserAdmin }: ParticipantCardProps) {
    const { playerPacks } = useChampionships();
    const { currentUserAsParticipant } = useCurrentUser();
    const team = participant.teamsInfo[0]?.team;
    const [flags, setFlags] = useState<FlagData[]>([]);

    const canEdit = isUserAdmin || currentUserAsParticipant?.id === participant.id;
    const canDelete = isUserAdmin;

    useEffect(() => {
        dbManager.getFlags().then(setFlags);
    }, []);

    const flagUrl = useMemo(() => {
        if (!participant.country || flags.length === 0) return null;
        const flag = flags.find(f => f.name === participant.country);
        return flag ? `https://sortitoutsi.b-cdn.net/uploads/flags/${flag.id}.png` : null;
    }, [participant.country, flags]);
    
    const packName = useMemo(() => {
        if(!team?.packId) return null;
        return playerPacks.find(p => p.id === team.packId)?.name;
    }, [team, playerPacks]);

    if (!team) return null;

    return (
        <Card>
            <CardContent className="p-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                     <div className="flex items-center justify-center w-8 h-8">
                        {team.logoUrl ? (
                            <Image src={team.logoUrl} alt={team.name} width={28} height={28} className="object-contain" />
                         ) : (
                            <div className="w-7 h-7 bg-muted rounded-md"/>
                        )}
                    </div>
                    <div className="flex-1">
                        <div className="flex items-center gap-1.5">
                             <h3 className="font-semibold text-xs leading-tight">{team.name}</h3>
                             {flagUrl && <Image src={flagUrl} alt={participant.country} width={16} height={12} className="border"/>}
                        </div>
                        <p className="text-[11px] text-muted-foreground flex items-center gap-1"><User className="h-3 w-3"/> {participant.manager}</p>
                        <p className="text-[11px] text-muted-foreground flex items-center gap-1"><Gamepad2 className="h-3 w-3"/> {participant.psnId}</p>
                        {packName && <p className="text-[11px] text-muted-foreground flex items-center gap-1"><Package className="h-3 w-3"/> {packName}</p>}
                    </div>
                </div>
                <div className="flex items-center gap-1">
                     <Badge variant={participant.role === 'ADM' ? 'default' : 'secondary'} className={cn('text-[10px] h-5 px-1.5', participant.role === 'ADM' && 'bg-purple-600')}>{participant.role}</Badge>
                    
                    {canEdit && (
                        <EditParticipantModal participant={participant} onSave={onSave}>
                            <Button variant="ghost" size="icon" className="h-6 w-6"><Edit className="h-3.5 w-3.5"/></Button>
                        </EditParticipantModal>
                    )}

                    {canDelete && (
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive hover:text-destructive/90"><Trash2 className="h-3.5 w-3.5"/></Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Excluir {participant.manager}?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Esta ação não pode ser desfeita. Isso excluirá permanentemente o manager e sua equipe.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => onDelete(participant.id, participant.manager)}>Sim, excluir</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
