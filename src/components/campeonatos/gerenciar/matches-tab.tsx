

"use client";

import type { Championship, Match as MatchType, TeamDataWithGroup } from '@/hooks/use-championships-manager';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import Image from 'next/image';
import { Shield, Swords, Info, Landmark } from 'lucide-react';
import MatchDetailsModal from './match-details-modal';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useMemo, useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useChampionships } from '@/context/championships-context';
import { cn } from '@/lib/utils';

type Pairing = { teamA: TeamDataWithGroup | null; teamB: TeamDataWithGroup | null };

type MatchesTabProps = {
    championship: Championship;
    onUpdate: (updatedData: Partial<Championship>) => void;
    stage: 'group' | 'knockout' | 'all' | 'playoffs' | 'knockout-finals';
    isUserAdmin?: boolean;
    canEdit?: boolean;
};

const getRoundName = (roundNumber: number, type: string, stage: string): string => {
    // Round Robin or Group Stage of a mixed tournament
    if (type === 'pontos-corridos' || (stage === 'group' && type !== 'torneio-extra')) {
        return `Rodada ${roundNumber}`;
    }
    
    // UEFA-style tournament rounds
    if (type === 'torneio-extra') {
        switch (roundNumber) {
            case 1: case 2: case 3: case 4: case 5: case 6: case 7:
                return `Rodada ${roundNumber}`;
            case 8: return `Playoffs (Repescagem)`;
            case 9: return `Oitavas de Final`;
            case 10: return `Quartas de Final`;
            case 11: return `Semifinais`;
            case 12: return `Final`;
            default: return `Fase Desconhecida`;
        }
    }
    
    // For pure knockout or knockout stages of other tournaments
    // The roundNumber itself represents the number of teams in that stage.
    switch (roundNumber) {
        case 2: return "Final";
        case 4: return "Semifinais";
        case 8: return "Quartas de Final";
        case 16: return "Oitavas de Final";
        case 32: return "16 avos de Final";
        case 64: return "32 avos de Final";
        default: 
             return `Fase de ${roundNumber} equipes`;
    }
};


const MatchCard = ({ match, championship, onResultUpdate, onApplyWO, getTeamById, isUserAdmin, canEdit }: {
    match: MatchType & { teamA?: TeamDataWithGroup, teamB?: TeamDataWithGroup };
    championship: Championship;
    onResultUpdate: (updatedMatch: MatchType) => void;
    onApplyWO: (matchId: string, winnerId: string) => void;
    getTeamById: (id: string) => TeamDataWithGroup | undefined;
    isUserAdmin: boolean;
    canEdit: boolean;
}) => {
    const [aggregateScore, setAggregateScore] = useState<string | null>(null);

    const teamA = useMemo(() => match.teamA || getTeamById(match.teamAId), [match.teamA, match.teamAId, getTeamById]);
    const teamB = useMemo(() => match.teamB || getTeamById(match.teamBId), [match.teamB, match.teamBId, getTeamById]);

    const teamAName = teamA?.name || match.placeholderA || "A definir";
    const teamBName = teamB?.name || match.placeholderB || "A definir";
    const teamALogo = teamA?.logoUrl;
    const teamBLogo = teamB?.logoUrl;


    useEffect(() => {
        if (match.tieId && match.matchInTie === 2 && championship.matches) {
            const firstLeg = championship.matches.find(m => m.tieId === match.tieId && m.matchInTie === 1);
            if (firstLeg && firstLeg.status === 'finished' && match.status === 'finished') {
                const team1Id = firstLeg.teamAId;

                const aggScore1 = (firstLeg.scoreA ?? 0) + (match.scoreB ?? 0);
                const aggScore2 = (firstLeg.scoreB ?? 0) + (match.scoreA ?? 0);
                
                const finalAgg = teamA?.id === team1Id ? `${aggScore2} - ${aggScore1}` : `${aggScore1} - ${aggScore2}`;
                setAggregateScore(finalAgg);
            } else {
                 setAggregateScore(null);
            }
        } else {
             setAggregateScore(null);
        }
    }, [match.tieId, match.matchInTie, match.status, match.scoreA, match.scoreB, championship.matches, teamA]);


    const hasPenalties = typeof match.penaltyScoreA === 'number' && typeof match.penaltyScoreB === 'number';

    return (
        <Card className="hover:bg-muted/50 transition-colors">
            <CardContent className="flex items-center p-2 gap-1 relative">
                 <div className="text-xs text-muted-foreground w-12 text-center">Jg {match.gameNumber}</div>
                 <div className="flex-1 flex flex-col justify-center items-center gap-1">
                    <div className="flex w-full items-center justify-center gap-2">
                        <div className="flex-1 flex items-center gap-2 justify-end">
                            <p className="font-semibold text-base text-right">{teamAName}</p>
                            {teamA?.pot && <Badge variant="secondary" className="px-1.5 py-0.5 text-xs">P{teamA.pot}</Badge>}
                            {teamALogo ? <Image src={teamALogo} alt={teamAName} width={32} height={32} className="object-contain" /> : <Shield className="h-8 w-8 text-muted-foreground" />}
                        </div>
                        <span className={`px-3 py-1 text-2xl rounded-md font-bold ${match.status === 'finished' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                            {match.status === 'finished' ? `${match.scoreA ?? 0} - ${match.scoreB ?? 0}`: 'vs'}
                        </span>
                        <div className="flex-1 flex items-center gap-2">
                             {teamBLogo ? <Image src={teamBLogo} alt={teamBName} width={32} height={32} className="object-contain" /> : <Shield className="h-8 w-8 text-muted-foreground" />}
                             {teamB?.pot && <Badge variant="secondary" className="px-1.5 py-0.5 text-xs">P{teamB.pot}</Badge>}
                            <p className="font-semibold text-base text-left">{teamBName}</p>
                        </div>
                    </div>
                     {teamA?.stadiumName && (
                        <div className="text-xs text-muted-foreground flex items-center gap-1">
                            <Landmark className="h-3 w-3"/> {teamA.stadiumName}
                        </div>
                    )}
                </div>
                 <div className="w-24 text-right">
                    {match.status !== 'tbd' && canEdit ? (
                        <MatchDetailsModal 
                            match={match}
                            championship={championship}
                            onResultUpdate={onResultUpdate}
                            onApplyWO={onApplyWO}
                            isUserAdmin={isUserAdmin}
                        >
                            <Button variant="link" className="text-xs h-auto p-0" disabled={!canEdit}>
                                {match.status === 'finished' ? 'Ver/Editar' : 'Lançar Resultado'}
                            </Button>
                        </MatchDetailsModal>
                    ) : (
                        <span className="text-xs text-muted-foreground">
                            {match.status === 'tbd' ? 'Aguardando' : (match.status === 'finished' ? 'Finalizado' : 'Agendado')}
                        </span>
                    )}
                 </div>
                 {(aggregateScore || hasPenalties) && (
                    <div className="absolute bottom-1 right-2 text-[10px] text-muted-foreground">
                        {aggregateScore && `(Agg: ${aggregateScore})`}
                        {hasPenalties && ` (P: ${match.penaltyScoreA}x${match.penaltyScoreB})`}
                    </div>
                )}
            </CardContent>
        </Card>
    );
};

export default function MatchesTab({ championship, onUpdate, stage, isUserAdmin = false, canEdit = false }: MatchesTabProps) {
    const { teams, matches, settings } = championship;
    const { applyWO } = useChampionships();

    const getTeamById = (id: string) => teams.find(t => t.id === id);

    const handleResultUpdate = (updatedMatch: MatchType) => {
        const updatedMatches = championship.matches.map(m =>
            m.id === updatedMatch.id ? updatedMatch : m
        );
        onUpdate({ ...championship, matches: updatedMatches });
    };

    const handleApplyWO = (matchId: string, winnerId: string) => {
        applyWO(championship.id, matchId, winnerId);
    };

    const matchesToShow = useMemo(() => {
        if (settings.type === 'torneio-extra') {
            if (stage === 'group') return matches.filter(m => m.round >= 1 && m.round <= 7);
            if (stage === 'playoffs') return matches.filter(m => m.round === 8);
            if (stage === 'knockout-finals') return matches.filter(m => m.round >= 9);
        }
        if (stage === 'group') return matches.filter(m => !!m.group);
        if (stage === 'knockout') return matches.filter(m => !m.group);
        return matches;
    }, [matches, stage, settings.type]);

    const matchesByRound = useMemo(() => {
        const rounds = new Map<number, MatchType[]>();
        matchesToShow.forEach(match => {
            const roundNumber = match.round;
            if (!rounds.has(roundNumber)) {
                rounds.set(roundNumber, []);
            }
            rounds.get(roundNumber)!.push(match);
        });
        return Array.from(rounds.entries());
    }, [matchesToShow]);
    
    const sortedRounds = useMemo(() => {
        const isKnockoutDesc = stage === 'knockout' || settings.type === 'mata-mata';

        // For UEFA-style, playoffs and knockout are ascending
        if(settings.type === 'torneio-extra' && (stage === 'playoffs' || stage === 'knockout-finals')) {
            return matchesByRound.sort((a, b) => a[0] - b[0]);
        }
        
        // For classic knockout stages, sort descendingly by round number (16 -> 8 -> 4 -> 2)
        if (isKnockoutDesc) {
             return matchesByRound.sort((a,b) => b[0] - a[0]);
        }
        
        // Default sort for round-robin / group stages
        return matchesByRound.sort((a, b) => a[0] - b[0]);

    }, [matchesByRound, stage, championship.settings.type]);
    
    if (matchesToShow.length === 0) {
        return (
            <Alert>
                <Info className="h-4 w-4" />
                <AlertTitle>Nenhum Jogo Encontrado</AlertTitle>
                <AlertDescription>
                   {stage.startsWith('knockout') || stage === 'playoffs' || stage === 'knockout-finals' ? 'Os jogos desta fase aparecerão aqui quando forem gerados.' : 'Não há jogos agendados para esta fase.'}
                </AlertDescription>
            </Alert>
        );
    }
    
    const groupNames = useMemo(() => [...new Set(matchesToShow.map(m => m.group).filter(Boolean))].sort(), [matchesToShow]);
    const groupColors = ['bg-blue-500/10', 'bg-green-500/10', 'bg-red-500/10', 'bg-yellow-500/10', 'bg-purple-500/10', 'bg-orange-500/10', 'bg-pink-500/10', 'bg-indigo-500/10'];

    if (stage === 'group' && groupNames.length > 0) {
        return (
             <Card>
                <CardHeader>
                    <CardTitle>Jogos da Fase de Grupos</CardTitle>
                    <CardDescription>Veja os confrontos de cada grupo e registre os resultados.</CardDescription>
                </CardHeader>
                 <CardContent>
                    <Tabs defaultValue={groupNames[0]} className="w-full">
                        <TabsList className="grid w-full" style={{gridTemplateColumns: `repeat(${groupNames.length}, minmax(0, 1fr))`}}>
                            {groupNames.map((name, index) => 
                                <TabsTrigger 
                                    key={name} 
                                    value={name}
                                    className={cn("data-[state=active]:shadow-inner", groupColors[index % groupColors.length])}
                                >
                                    {name}
                                </TabsTrigger>
                            )}
                        </TabsList>
                        {groupNames.map(groupName => (
                            <TabsContent key={groupName} value={groupName} className="mt-0">
                                 <Accordion type="single" collapsible className="w-full pt-4" defaultValue={`item-round-1`}>
                                     {sortedRounds.map(([roundNumber, roundMatches]) => {
                                        const matchesInGroupAndRound = roundMatches.filter(m => m.group === groupName);
                                        if (matchesInGroupAndRound.length === 0) return null;
                                        
                                        return (
                                            <AccordionItem key={`${groupName}-${roundNumber}`} value={`item-round-${roundNumber}`}>
                                                <AccordionTrigger className="text-lg font-semibold capitalize">
                                                    {getRoundName(roundNumber, championship.settings.type, stage)}
                                                </AccordionTrigger>
                                                <AccordionContent>
                                                    <div className="space-y-4">
                                                        {matchesInGroupAndRound.sort((a,b) => (a.matchInRound ?? 0) - (b.matchInRound ?? 0)).map(match => (
                                                            <MatchCard
                                                                key={match.id}
                                                                match={match}
                                                                onResultUpdate={handleResultUpdate}
                                                                onApplyWO={handleApplyWO}
                                                                championship={championship}
                                                                getTeamById={getTeamById}
                                                                isUserAdmin={isUserAdmin}
                                                                canEdit={canEdit}
                                                            />
                                                        ))}
                                                    </div>
                                                </AccordionContent>
                                            </AccordionItem>
                                        )
                                    })}
                                </Accordion>
                            </TabsContent>
                        ))}
                    </Tabs>
                </CardContent>
            </Card>
        )
    }

    return (
         <Card>
            <CardHeader>
                <CardTitle>Confrontos</CardTitle>
                <CardDescription>Veja os confrontos da fase e registre os resultados.</CardDescription>
            </CardHeader>
            <CardContent>
                <Accordion type="single" collapsible className="w-full" defaultValue={`item-${sortedRounds[0]?.[0]}`}>
                    {sortedRounds.map(([roundNumber, roundMatches]) => {
                        return (
                            <AccordionItem key={roundNumber} value={`item-${roundNumber}`}>
                                <AccordionTrigger className="text-lg font-semibold capitalize">
                                    {getRoundName(roundNumber, championship.settings.type, stage)}
                                </AccordionTrigger>
                                <AccordionContent>
                                    <div className="space-y-4">
                                        {roundMatches.sort((a,b) => (a.matchInRound ?? 0) - (b.matchInRound ?? 0)).map(match => (
                                            <MatchCard
                                                key={match.id}
                                                match={match}
                                                onResultUpdate={handleResultUpdate}
                                                onApplyWO={handleApplyWO}
                                                championship={championship}
                                                getTeamById={getTeamById}
                                                isUserAdmin={isUserAdmin}
                                                canEdit={canEdit}
                                            />
                                        ))}
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                        )
                    })}
                </Accordion>
            </CardContent>
        </Card>
    );
}
