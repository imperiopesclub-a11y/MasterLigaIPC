
"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type { TeamDataWithGroup, Championship } from '@/hooks/use-championships-manager';
import TeamStatsTab from './team-stats-tab';
import { BarChart2, DollarSign } from 'lucide-react';
import Image from 'next/image';


interface TeamDetailsModalProps {
    team: TeamDataWithGroup;
    championship: Championship;
    children: React.ReactNode;
}

export default function TeamDetailsModal({ team, championship, children }: TeamDetailsModalProps) {
    const [open, setOpen] = useState(false);
    
    if (!team) return null;

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col">
                <DialogHeader className="flex-row items-center gap-4 space-y-0">
                    {team.logoUrl && <Image src={team.logoUrl} alt={team.name} width={64} height={64} className="object-contain" />}
                    <div>
                        <DialogTitle className="text-2xl">{team.name}</DialogTitle>
                        <DialogDescription>
                            Detalhes da equipe no campeonato "{championship.settings.name}"
                        </DialogDescription>
                    </div>
                </DialogHeader>
                 <Tabs defaultValue="stats" className="flex-1 min-h-0 flex flex-col">
                    <TabsList className="grid w-full grid-cols-1">
                        <TabsTrigger value="stats"><BarChart2 className="mr-2"/>Estatísticas</TabsTrigger>
                    </TabsList>
                    <TabsContent value="stats" className="flex-1 overflow-y-auto mt-4 pr-2">
                        <TeamStatsTab team={team} championship={championship} />
                    </TabsContent>
                </Tabs>
                <DialogFooter className="pt-4">
                    <Button variant="outline" onClick={() => setOpen(false)}>Fechar</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
