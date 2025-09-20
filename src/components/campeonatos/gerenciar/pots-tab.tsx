

"use client";

import React, { useMemo } from 'react';
import type { Championship, TeamDataWithGroup } from '@/hooks/use-championships-manager';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { calculateStandings } from '@/lib/championship-utils';
import { getKnockoutWinnerAndLoser } from '@/hooks/use-championships-manager';
import { Award, Shield } from 'lucide-react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';

interface PotsTabProps {
    championship: Championship;
    onUpdate: (updatedData: Partial<Championship>) => void;
}

const TeamListCard = ({ title, teams, description }: { title: string, teams: TeamDataWithGroup[], description: string }) => (
    <Card>
        <CardHeader>
            <CardTitle className="text-lg">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
            {teams.length > 0 ? teams.map(team => (
                <div key={team.id} className="flex items-center gap-2 p-1.5 bg-muted/50 rounded-md">
                    {team.logoUrl ? <Image src={team.logoUrl} alt={team.name} width={24} height={24} className="object-contain" /> : <Shield className="h-6 w-6"/>}
                    <span className="text-sm font-medium truncate">{team.name}</span>
                </div>
            )) : <p className="text-sm text-muted-foreground text-center py-4">Nenhuma equipe classificada ainda.</p>}
        </CardContent>
    </Card>
);


export default function PotsTab({ championship, onUpdate }: PotsTabProps) {
    const { teams, matches, settings, pointAdjustments } = championship;

    const { directQualifiers, playoffQualifiers } = useMemo(() => {
        const leagueMatches = matches.filter(m => m.round >= 1 && m.round <= 7);
        const leagueFinished = leagueMatches.length >= 112 && leagueMatches.every(m => m.status === 'finished');

        const pot1Teams = leagueFinished 
            ? calculateStandings(teams, leagueMatches, (settings as any).fase1Tiebreakers || [], pointAdjustments)
                .slice(0, 8).map(s => teams.find(t => t.id === s.teamId)!)
            : [];
            
        const playoffMatches = matches.filter(m => m.round === 8);
        const playoffsFinished = playoffMatches.length > 0 && playoffMatches.every(m => m.status === 'finished');
        const tieIds = [...new Set(playoffMatches.map(m => m.tieId).filter(Boolean))];

        const pot2Teams = playoffsFinished
            ? tieIds.map(tieId => {
                const { winner } = getKnockoutWinnerAndLoser(tieId!, playoffMatches, true);
                return winner ? teams.find(t => t.id === winner) : null;
            }).filter((t): t is TeamDataWithGroup => !!t)
            : [];

        return { directQualifiers: pot1Teams, playoffQualifiers: pot2Teams };

    }, [teams, matches, settings, pointAdjustments]);
    
     const initialPots = useMemo(() => {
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
    
     const potColors = ["bg-blue-600", "bg-green-600", "bg-yellow-600", "bg-red-600"];

    return (
        <div className="space-y-6">
             <Card>
                <CardHeader>
                    <CardTitle>Potes do Sorteio Inicial</CardTitle>
                    <CardDescription>Distribuição original das 32 equipes nos potes.</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                     {initialPots.map(({ potNumber, teams: teamsInPot }, index) => (
                        <Card key={potNumber} className={cn("flex flex-col text-white", potColors[index])}>
                            <CardHeader>
                                <CardTitle className="text-xl text-center">Pote {potNumber}</CardTitle>
                            </CardHeader>
                            <CardContent className="flex-1 space-y-2">
                                {teamsInPot.map(team => (
                                     <div key={team.id} className="flex items-center gap-2 p-1.5 rounded-md bg-black/20">
                                        <div className="font-mono font-bold text-sm w-6 text-center">{team.abbreviation}</div>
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
                </CardContent>
            </Card>

            <Separator />
            
            <Card>
                <CardHeader>
                    <CardTitle>Equipes Classificadas para a Fase Final</CardTitle>
                    <CardDescription>Veja como as equipes se classificaram para as oitavas de final.</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <TeamListCard 
                        title="Pote 1: Classificados Direto"
                        description="As 8 melhores equipes da Fase de Liga."
                        teams={directQualifiers} 
                    />
                    <TeamListCard 
                        title="Pote 2: Vencedores dos Playoffs"
                        description="As 8 equipes vencedoras da repescagem."
                        teams={playoffQualifiers} 
                    />
                </CardContent>
            </Card>
        </div>
    );
}
