

"use client";

import React, { useMemo } from 'react';
import type { TeamDataWithGroup, Championship } from '@/hooks/use-championships-manager';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Image from 'next/image';
import { Shield, Home, Plane } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';


interface TeamScheduleTabProps {
    championship: Championship;
}

export default function TeamScheduleTab({ championship }: TeamScheduleTabProps) {
    const { teams, matches } = championship;

    const teamSchedule = useMemo(() => {
        if (teams.length === 0 || matches.length === 0) return new Map();

        const scheduleMap = new Map<string, { opponent: TeamDataWithGroup, location: 'home' | 'away' }[]>();
        const teamMap = new Map(teams.map(t => [t.id, t]));

        teams.forEach(team => {
            const teamMatches = matches
                .filter(m => m.round <= 7 && (m.teamAId === team.id || m.teamBId === team.id))
                .sort((a,b) => a.round - b.round);

            const schedule: { opponent: TeamDataWithGroup, location: 'home' | 'away' }[] = [];

            teamMatches.forEach(match => {
                const isHome = match.teamAId === team.id;
                const opponentId = isHome ? match.teamBId : match.teamAId;
                const opponent = teamMap.get(opponentId);
                
                if (opponent) {
                    schedule.push({ opponent, location: isHome ? 'home' : 'away' });
                }
            });
            scheduleMap.set(team.id!, schedule);
        });
        return scheduleMap;

    }, [teams, matches]);

    const pots = useMemo(() => {
        const potsMap: Record<number, TeamDataWithGroup[]> = { 1: [], 2: [], 3: [], 4: [] };
        teams.forEach(team => {
            if (team.pot && potsMap[team.pot]) {
                potsMap[team.pot].push(team);
            }
        });
        
        Object.values(potsMap).forEach(potTeams => {
            potTeams.sort((a,b) => (a.abbreviation || '').localeCompare(b.abbreviation || ''));
        });

        return Object.entries(potsMap).map(([potNumber, teamsInPot]) => ({
            potNumber: parseInt(potNumber, 10),
            teams: teamsInPot,
        })).sort((a, b) => a.potNumber - b.potNumber);
    }, [teams]);
    
    if (teams.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Calendário das Equipes</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-center text-muted-foreground py-8">
                        Nenhuma equipe encontrada para este campeonato.
                    </p>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Calendário por Equipe</CardTitle>
                <CardDescription>Clique em um pote para expandir e ver os confrontos de cada equipe.</CardDescription>
            </CardHeader>
            <CardContent>
                 <Accordion type="multiple" className="w-full space-y-2">
                    {pots.map(({ potNumber, teams: teamsInPot }) => (
                        <AccordionItem value={`pot-${potNumber}`} key={potNumber} className="border rounded-md">
                            <AccordionTrigger className="px-4 py-2 text-lg font-semibold hover:no-underline">
                                Pote {potNumber}
                            </AccordionTrigger>
                            <AccordionContent>
                                <div className="overflow-x-auto p-1">
                                    <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-[200px] sticky left-0 bg-background z-10">Equipe</TableHead>
                                            {[...Array(7)].map((_, i) => (
                                                <TableHead key={i} className="text-center">{`Rodada ${i + 1}`}</TableHead>
                                            ))}
                                        </TableRow>
                                </TableHeader>
                                <TableBody>
                                        {teamsInPot.map(team => {
                                            const schedule = teamSchedule.get(team.id!) || [];
                                            return (
                                                <TableRow key={team.id}>
                                                    <TableCell className="font-semibold sticky left-0 bg-background z-10">
                                                        <div className="flex items-center gap-2">
                                                            <Badge variant="secondary" className="font-mono text-xs">{team.abbreviation}</Badge>
                                                            {team.logoUrl ? (
                                                                <Image src={team.logoUrl} alt={team.name} width={24} height={24} className="object-contain" />
                                                            ) : (
                                                                <Shield className="h-6 w-6 text-muted-foreground" />
                                                            )}
                                                            <span>{team.name}</span>
                                                        </div>
                                                    </TableCell>
                                                    {[...Array(7)].map((_, i) => (
                                                        <TableCell key={i} className="text-center min-w-[150px]">
                                                            {schedule[i] ? (
                                                                <div className="flex flex-col items-center gap-1">
                                                                    <div className="flex items-center gap-1.5">
                                                                         <Badge variant="secondary" className="px-1 py-0 text-[10px] font-mono">
                                                                            P{schedule[i].opponent.pot}
                                                                        </Badge>
                                                                        <span className="text-xs font-medium">{schedule[i].opponent.name}</span>
                                                                    </div>
                                                                    <Badge variant={schedule[i].location === 'home' ? 'default' : 'secondary'} className="text-[10px] px-1.5 py-0">
                                                                        {schedule[i].location === 'home' ? 
                                                                            <Home className="mr-1 h-3 w-3"/> : 
                                                                            <Plane className="mr-1 h-3 w-3"/>
                                                                        }
                                                                        {schedule[i].location === 'home' ? 'Casa' : 'Fora'}
                                                                    </Badge>
                                                                </div>
                                                            ) : '-'}
                                                        </TableCell>
                                                    ))}
                                                </TableRow>
                                            )
                                        })}
                                </TableBody>
                                    </Table>
                                </div>
                            </AccordionContent>
                        </AccordionItem>
                    ))}
                 </Accordion>
            </CardContent>
        </Card>
    );
}
