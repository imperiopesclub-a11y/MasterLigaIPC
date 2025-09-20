

"use client";

import type { Championship, Match as MatchType, TeamDataWithGroup } from '@/hooks/use-championships-manager';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import Image from 'next/image';
import { Shield, Swords, Info, Shuffle, Users, Landmark } from 'lucide-react';
import MatchDetailsModal from './match-details-modal';
import DrawKnockoutForm from './draw-knockout-form';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useMemo, useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useChampionships } from '@/context/championships-context';
import { cn } from '@/lib/utils';
import { calculateStandings } from '@/lib/championship-utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

type Pairing = { teamA: TeamDataWithGroup | null; teamB: TeamDataWithGroup | null };

type MatchesTabProps = {
    championship: Championship;
    onUpdate: (updatedData: Partial<Championship>) => void;
    onDraw?: (pairings: Pairing[]) => void;
    onGenerate?: (pairings: Pairing[]) => void;
    stage: 'group' | 'knockout' | 'all';
    isUserAdmin?: boolean;
    canEdit?: boolean;
};

const getRoundName = (roundNumber: number): string => {
    switch (roundNumber) {
        case 2: return "Final";
        case 4: return "Semifinais";
        case 8: return "Quartas de Final";
        case 16: return "Oitavas de Final";
        case 32: return "16 avos de Final";
        default: return `Fase de ${roundNumber} equipes`;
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
    const teamA = match.teamA || getTeamById(match.teamAId);
    const teamB = match.teamB || getTeamById(match.teamBId);
    const [aggregateScore, setAggregateScore] = useState<string | null>(null);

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
    }, [match, championship.matches, teamA, getTeamById]);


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
                            onSave={onResultUpdate}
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

const RoundRobinMatches = ({ title, description, matches, hasTwoLegs, championship, onResultUpdate, onApplyWO, getTeamById, isUserAdmin, canEdit }: {
    title: string;
    description: string;
    matches: MatchType[];
    hasTwoLegs: boolean;
    championship: Championship;
    onResultUpdate: (updatedMatch: MatchType) => void;
    onApplyWO: (matchId: string, winnerId: string) => void;
    getTeamById: (id: string) => any;
    isUserAdmin: boolean;
    canEdit: boolean;
}) => {
    const firstLegMatches = hasTwoLegs ? matches.filter(m => m.matchInTie === 1) : matches;
    const secondLegMatches = hasTwoLegs ? matches.filter(m => m.matchInTie === 2) : [];
    
    const getRounds = (roundMatches: MatchType[]) => {
       return [...new Set(roundMatches.map(m => m.round))].sort((a, b) => a - b);
    };

    const renderRound = (roundMatches: MatchType[], leg: 'ida' | 'volta') => {
        const rounds = getRounds(roundMatches);
        if (rounds.length === 0) return <p className="text-center text-muted-foreground p-4">Nenhum jogo para este turno.</p>;

        return (
            <Accordion type="single" collapsible className="w-full" defaultValue={`item-${leg}-${rounds[0]}`}>
                {rounds.map(roundNum => (
                    <AccordionItem key={`round-${leg}-${roundNum}`} value={`item-${leg}-${roundNum}`}>
                        <AccordionTrigger className="text-lg font-semibold">Rodada {roundNum}</AccordionTrigger>
                        <AccordionContent>
                            <div className="space-y-4">
                                {roundMatches.filter(m => m.round === roundNum).sort((a,b) => (a.matchInRound ?? 0) - (b.matchInRound ?? 0)).map(match => (
                                    <MatchCard
                                        key={match.id}
                                        match={match}
                                        onResultUpdate={onResultUpdate}
                                        onApplyWO={onApplyWO}
                                        championship={championship}
                                        getTeamById={getTeamById}
                                        isUserAdmin={isUserAdmin}
                                        canEdit={canEdit}
                                    />
                                ))}
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                ))}
            </Accordion>
        );
    };

    return (
         <Card>
            <CardHeader>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent>
                {hasTwoLegs ? (
                    <Tabs defaultValue="ida">
                        <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="ida">Jogos de Ida (1º Turno)</TabsTrigger>
                            <TabsTrigger value="volta">Jogos de Volta (2º Turno)</TabsTrigger>
                        </TabsList>
                        <TabsContent value="ida">
                            <Card className="mt-4">
                                <CardContent className="p-4 space-y-4">{renderRound(firstLegMatches, 'ida')}</CardContent>
                            </Card>
                        </TabsContent>
                        <TabsContent value="volta">
                            <Card className="mt-4">
                                <CardContent className="p-4 space-y-4">{renderRound(secondLegMatches, 'volta')}</CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>
                ) : (
                     <Card className="mt-4">
                        <CardContent className="p-4 space-y-4">{renderRound(matches, 'ida')}</CardContent>
                    </Card>
                )}
            </CardContent>
        </Card>
    );
};

export default function MatchesTab({ championship, onUpdate, onDraw, onGenerate, stage, isUserAdmin = false, canEdit = false }: MatchesTabProps) {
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

    const allRounds = useMemo(() => {
        if (!matches || matches.length === 0) return [];
        let matchesToConsider = matches;
        if (settings.type === 'uefa' && stage === 'group') {
             matchesToConsider = matches.filter(m => m.round >= 1 && m.round <= 7);
        }
        const rounds = [...new Set(matchesToConsider.map(m => m.round))].sort((a,b) => a-b);
        return rounds;
    }, [matches, settings.type, stage]);

    if (settings.type === 'uefa' && stage === 'group') {
        const leagueStageMatches = matches.filter(m => m.round >= 1 && m.round <= 7);
        if (leagueStageMatches.length === 0) {
            return (
                <div className="text-center text-muted-foreground p-8">
                    Nenhum jogo encontrado. Os jogos da Fase de Liga aparecerão aqui após o sorteio dos potes.
                </div>
            );
        }
        
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Jogos da Fase de Liga</CardTitle>
                    <CardDescription>Acompanhe os confrontos da fase de liga suíça.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Accordion type="single" collapsible className="w-full" defaultValue={`item-round-1`}>
                        {allRounds.map(roundNum => (
                            <AccordionItem key={roundNum} value={`item-round-${roundNum}`}>
                                <AccordionTrigger>Rodada {roundNum}</AccordionTrigger>
                                <AccordionContent className="space-y-2">
                                     {matches.filter(m => m.round === roundNum).map(match => (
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
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                </CardContent>
            </Card>
        );
    }

    if (stage === 'all') {
        if (settings.type === 'pontos-corridos') {
             const hasTwoLegs = settings.type === 'pontos-corridos' && settings.rounds === 'ida-e-volta';
            return (
                <RoundRobinMatches 
                    title="Todos os Jogos"
                    description="Veja todos os confrontos do campeonato e registre os resultados."
                    matches={matches}
                    hasTwoLegs={hasTwoLegs}
                    championship={championship}
                    onResultUpdate={handleResultUpdate}
                    onApplyWO={handleApplyWO}
                    getTeamById={getTeamById}
                    isUserAdmin={isUserAdmin}
                    canEdit={canEdit}
                />
            );
        } else { // Simple Knockout (Mata-Mata)
            const knockoutRounds = [...new Set(matches.map(m => m.round))].sort((a, b) => b - a);
            return (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Swords /> Chaveamentos</CardTitle>
                        <CardDescription>Confrontos eliminatórios do torneio.</CardDescription>
                    </CardHeader>
                    <CardContent>
                         <Accordion type="single" collapsible className="w-full" defaultValue={`item-${knockoutRounds[0]}`}>
                            {knockoutRounds.map(round => {
                                const matchesForThisRound = matches.filter(m => m.round === round);
                                const roundName = getRoundName(round);
                                
                                return (
                                <AccordionItem key={round} value={`item-${round}`}>
                                    <AccordionTrigger className="text-lg font-semibold">
                                        {roundName}
                                    </AccordionTrigger>
                                    <AccordionContent>
                                        <div className="space-y-4">
                                        {matchesForThisRound.sort((a, b) => (a.matchInRound ?? 0) - (b.matchInRound ?? 0)).map(match => (
                                             <MatchCard key={match.id} match={match} championship={championship} onResultUpdate={handleResultUpdate} onApplyWO={handleApplyWO} getTeamById={getTeamById} isUserAdmin={isUserAdmin} canEdit={canEdit}/>
                                        ))}
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                            )})}
                        </Accordion>
                    </CardContent>
                </Card>
            )
        }
    }
    
    if (stage === 'group') {
        const groupMatches = matches.filter(m => m.group);
        const groupNames = [...new Set(groupMatches.map(m => m.group!))].sort();
        const hasTwoLegs = (settings as any).groupStageGames === 'ida-e-volta';
        const groupColors = ['bg-blue-500/10', 'bg-green-500/10', 'bg-red-500/10', 'bg-yellow-500/10', 'bg-purple-500/10', 'bg-orange-500/10', 'bg-pink-500/10', 'bg-indigo-500/10'];

        const getRoundsForGroup = (groupName: string, leg: 1 | 2) => {
            let groupMatchesForLeg;
            if (hasTwoLegs) {
                groupMatchesForLeg = groupMatches.filter(m => m.group === groupName && m.matchInTie === leg);
            } else {
                groupMatchesForLeg = groupMatches.filter(m => m.group === groupName);
            }
            return [...new Set(groupMatchesForLeg.map(m => m.round))].sort((a, b) => a - b);
        };

        const renderMatchesForRound = (groupName: string, roundNum: number, leg: 1 | 2) => {
            let matchesForRound;
             if (hasTwoLegs) {
                matchesForRound = groupMatches.filter(m => m.group === groupName && m.round === roundNum && m.matchInTie === leg);
            } else {
                matchesForRound = groupMatches.filter(m => m.group === groupName && m.round === roundNum);
            }
            return matchesForRound.sort((a, b) => (a.matchInRound ?? 0) - (b.matchInRound ?? 0)).map(match => (
                <MatchCard key={match.id} match={match} championship={championship} onResultUpdate={handleResultUpdate} onApplyWO={handleApplyWO} getTeamById={getTeamById} isUserAdmin={isUserAdmin} canEdit={canEdit} />
            ));
        };

        const renderTurnoContent = (groupName: string, leg: 1 | 2, title: string) => {
            const rounds = getRoundsForGroup(groupName, leg);
            if (rounds.length === 0) return <p className="text-center text-muted-foreground p-4">Nenhum jogo para este turno.</p>;

            return (
                <Card className="mt-4">
                    <CardContent className="p-4 space-y-4">
                         <Accordion type="single" collapsible className="w-full" defaultValue={`item-group-${leg}-${groupName}-${rounds[0]}`}>
                            {rounds.map(roundNum => (
                                <AccordionItem key={`round-group-${leg}-${groupName}-${roundNum}`} value={`item-group-${leg}-${groupName}-${roundNum}`}>
                                    <AccordionTrigger>Rodada {roundNum}</AccordionTrigger>
                                    <AccordionContent>
                                        <div className="space-y-4">
                                            {renderMatchesForRound(groupName, roundNum, leg)}
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                    </CardContent>
                </Card>
            );
        };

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
                            <TabsContent key={groupName} value={groupName}>
                                {hasTwoLegs ? (
                                    <Tabs defaultValue={`${groupName}-leg1`} className="mt-4">
                                        <TabsList className="grid w-full grid-cols-2">
                                            <TabsTrigger value={`${groupName}-leg1`}>Jogos de Ida</TabsTrigger>
                                            <TabsTrigger value={`${groupName}-leg2`}>Jogos de Volta</TabsTrigger>
                                        </TabsList>
                                        <TabsContent value={`${groupName}-leg1`} className="mt-0">
                                            {renderTurnoContent(groupName, 1, 'Jogos de Ida')}
                                        </TabsContent>
                                        <TabsContent value={`${groupName}-leg2`} className="mt-0">
                                            {renderTurnoContent(groupName, 2, 'Jogos de Volta')}
                                        </TabsContent>
                                    </Tabs>
                                ) : (
                                    renderTurnoContent(groupName, 1, 'Jogos do Grupo')
                                )}
                            </TabsContent>
                        ))}
                    </Tabs>
                </CardContent>
            </Card>
        );
    }

    if (stage === 'knockout') {
        const knockoutMatches = matches.filter(m => !m.group);
        const groupStageMatches = championship.matches.filter(m => m.group);
        const allGroupMatchesFinished = groupStageMatches.length > 0 && groupStageMatches.every(m => m.status === 'finished');
        
        const bracketType = (settings.type === 'grupos-mata-mata' || settings.type === 'chaves-cruzadas') ? settings.knockoutStageBrackets : undefined;
        
        const showRandomDrawButton = onDraw && bracketType === 'aleatorio' && allGroupMatchesFinished && !championship.knockoutGenerated;
        
        const previewPairings = useMemo(() => {
            if (bracketType !== 'melhor-pior-2' || !allGroupMatchesFinished || championship.knockoutGenerated) {
                return [];
            }
            
            const numQualifiers = settings.totalGroups * settings.qualifiedPerGroup;
            const generalStandings = calculateStandings(teams, matches, settings.groupStageTiebreakers, championship.pointAdjustments);
            const qualifiedFromGeneral = generalStandings.slice(0, numQualifiers);
            
            const pairings: { rankA: number, teamA: TeamDataWithGroup, rankB: number, teamB: TeamDataWithGroup }[] = [];
            
            for (let i = 0; i < qualifiedFromGeneral.length / 2; i++) {
                const teamAStandings = qualifiedFromGeneral[i];
                const teamBStandings = qualifiedFromGeneral[qualifiedFromGeneral.length - 1 - i];
                
                pairings.push({ 
                    rankA: i + 1,
                    teamA: teams.find(t => t.id === teamAStandings.teamId)!,
                    rankB: qualifiedFromGeneral.length - i,
                    teamB: teams.find(t => t.id === teamBStandings.teamId)!
                });
            }
            return pairings;
        }, [allGroupMatchesFinished, bracketType, championship, teams, matches, settings]);


        const showPreview = previewPairings.length > 0;
        
        const handleGenerateFromPreview = () => {
            if (!previewPairings || !onGenerate) return;
            onGenerate(previewPairings as Pairing[]);
        }

        if (showRandomDrawButton) {
            return (
                 <div className="text-center p-8 space-y-4">
                    <Alert>
                        <Info className="h-4 w-4" />
                        <AlertTitle>Fase de Grupos Concluída!</AlertTitle>
                        <AlertDescription>
                            Todos os jogos da fase de grupos terminaram. Clique no botão abaixo para sortear os confrontos da fase final.
                        </AlertDescription>
                    </Alert>
                    <DrawKnockoutForm championship={championship} onDraw={onDraw}>
                        <Button size="lg">
                            <Shuffle className="mr-2" />
                            Sortear Confrontos da Fase Final
                        </Button>
                    </DrawKnockoutForm>
                </div>
            );
        }

        if(showPreview) {
            return (
                <Card>
                    <CardHeader>
                        <CardTitle>Prévia do Mata-Mata (Melhor vs. Pior)</CardTitle>
                        <CardDescription>Estes são os confrontos baseados na classificação geral dos classificados. Confirme para gerar os jogos.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {previewPairings.map((p, i) => (
                             <Card key={i} className="p-4 bg-muted/50">
                               <div className="flex items-center justify-center space-x-4">
                                   <div className="flex-1 text-right flex items-center justify-end gap-2">
                                       <div className="flex flex-col items-end">
                                            <span className="font-semibold">{p.teamA.name}</span>
                                            <span className="text-xs text-muted-foreground">{p.rankA}º classificado</span>
                                       </div>
                                       {p.teamA.logoUrl ? <Image src={p.teamA.logoUrl} alt={p.teamA.name} width={32} height={32} className="object-contain" /> : <Shield className="w-8 h-8 text-muted-foreground" />}
                                   </div>
                                   <span className="font-bold text-muted-foreground">vs</span>
                                    <div className="flex-1 text-left flex items-center justify-start gap-2">
                                       {p.teamB.logoUrl ? <Image src={p.teamB.logoUrl} alt={p.teamB.name} width={32} height={32} className="object-contain" /> : <Shield className="w-8 h-8 text-muted-foreground" />}
                                       <div className="flex flex-col items-start">
                                            <span className="font-semibold">{p.teamB.name}</span>
                                            <span className="text-xs text-muted-foreground">{p.rankB}º classificado</span>
                                       </div>
                                   </div>
                               </div>
                           </Card>
                        ))}
                        <div className="flex justify-center pt-4">
                            <Button onClick={handleGenerateFromPreview}>Confirmar e Gerar Jogos da Fase Final</Button>
                        </div>
                    </CardContent>
                </Card>
            )
        }

        if (knockoutMatches.length === 0) {
            return (
                <Alert>
                    <Info className="h-4 w-4" />
                    <AlertTitle>Aguardando Fase de Grupos</AlertTitle>
                    <AlertDescription>
                        Os confrontos da fase final serão gerados automaticamente assim que todos os jogos da fase de grupos forem concluídos.
                    </AlertDescription>
                </Alert>
            );
        }

        const knockoutRounds = [...new Set(knockoutMatches.map(m => m.round))].sort((a, b) => b - a);
        
        return (
             <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Swords /> Fase Final</CardTitle>
                    <CardDescription>Confrontos eliminatórios. Os jogos podem ser gerados após a conclusão da fase anterior.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Accordion type="single" collapsible className="w-full" defaultValue={`item-${knockoutRounds[0]}`}>
                        {knockoutRounds.map(round => {
                            const matchesForThisRound = knockoutMatches.filter(m => m.round === round);
                            const roundName = getRoundName(round);
                            
                            return (
                            <AccordionItem key={round} value={`item-${round}`}>
                                <AccordionTrigger className="text-lg font-semibold">
                                    {roundName}
                                </AccordionTrigger>
                                <AccordionContent>
                                    <div className="space-y-4">
                                    {matchesForThisRound.sort((a,b) => (a.matchInRound ?? 0) - (b.matchInRound ?? 0)).map(match => (
                                        <MatchCard key={match.id} match={match} championship={championship} onResultUpdate={handleResultUpdate} onApplyWO={handleApplyWO} getTeamById={getTeamById} isUserAdmin={isUserAdmin} canEdit={canEdit}/>
                                    ))}
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                        )})}
                    </Accordion>
                </CardContent>
            </Card>
        );
    }
    
    return null;
}
