

"use client";

import * as React from 'react';
import type { Player } from '@/hooks/use-championships-manager';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogClose,
} from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { BarChart2, DollarSign } from 'lucide-react';
import TeamStatsTab from '../campeonatos/gerenciar/team-stats-tab';


interface PlayerStatsModalProps {
    player: Player;
    children: React.ReactNode;
}

export default function PlayerStatsModal({ player, children }: PlayerStatsModalProps) {
    const [open, setOpen] = React.useState(false);
    
    if (!player) return null;

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Estatísticas: {player.NOME}</DialogTitle>
                    <DialogDescription>
                        Desempenho do jogador em todos os campeonatos.
                    </DialogDescription>
                </DialogHeader>
                 <div>
                    {/* Placeholder for player stats content */}
                    <p>Estatísticas detalhadas de {player.NOME} irão aqui.</p>
                 </div>
                 <DialogFooter>
                    <Button variant="outline" asChild><DialogClose>Fechar</DialogClose></Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
