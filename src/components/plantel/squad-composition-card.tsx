

"use client";

import { useMemo } from 'react';
import type { Player } from '@/hooks/use-championships-manager';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, UserCheck, Hourglass } from 'lucide-react';
import { calculateAge } from '@/lib/utils';

interface SquadCompositionCardProps {
    players: Player[];
}

export default function SquadCompositionCard({ players }: SquadCompositionCardProps) {
    const stats = useMemo(() => {
        let basePlayers = 0;
        let sub23Players = 0;
        let loanedPlayers = 0;

        players.forEach(p => {
            if (p['INFO']?.toUpperCase() === 'BASE') {
                basePlayers++;
            }
            if (p['STATUS']?.toUpperCase() === 'EMPRESTADO') {
                loanedPlayers++;
            }
            const age = calculateAge(p['NASCIMENTO']);
            if (age !== null && age <= 23) {
                sub23Players++;
            }
        });

        return { basePlayers, sub23Players, loanedPlayers };
    }, [players]);

    return (
        <Card className="h-full">
            <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Composição do Elenco</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-4 pt-2">
                     <div className="flex items-center gap-4">
                        <UserCheck className="h-6 w-6 text-blue-500" />
                        <div>
                            <p className="font-semibold">{stats.basePlayers} Jogadores da Base</p>
                            <p className="text-xs text-muted-foreground">Atletas formados no clube.</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <Users className="h-6 w-6 text-green-500" />
                        <div>
                            <p className="font-semibold">{stats.sub23Players} Jogadores Sub-23</p>
                             <p className="text-xs text-muted-foreground">Jovens promessas do elenco.</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <Hourglass className="h-6 w-6 text-orange-500" />
                        <div>
                            <p className="font-semibold">{stats.loanedPlayers} Jogadores Emprestados</p>
                            <p className="text-xs text-muted-foreground">Atletas temporários no clube.</p>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
