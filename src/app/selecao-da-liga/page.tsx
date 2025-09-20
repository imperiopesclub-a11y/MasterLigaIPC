
"use client";

import React, { useMemo } from 'react';
import { useChampionships } from '@/context/championships-context';
import type { Player, TeamDataWithGroup } from '@/hooks/use-championships-manager';
import { Home, ChevronRight, Star, Shield, Crown, Info } from 'lucide-react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { PlayerAvatar } from '@/components/player/player-avatar';


interface PlayerStats extends Player {
    teamName: string;
    teamLogo?: string;
    score: number;
    goals: number;
    assists: number;
    motm: number;
    avgRating: number;
}

const positionClasses: Record<string, string> = {
    GK: 'top-[80%] left-1/2',
    
    LB: 'top-[65%] left-[15%]',
    LCB: 'top-[70%] left-[35%]',
    RCB: 'top-[70%] left-[65%]',
    RB: 'top-[65%] left-[85%]',

    CMF1: 'top-[45%] left-[30%]',
    CMF2: 'top-[45%] left-[50%]',
    CMF3: 'top-[45%] left-[70%]',
    
    LWF: 'top-[15%] left-[15%]',
    CF: 'top-[10%] left-1/2',
    RWF: 'top-[15%] left-[85%]',
};

const getRatingColor = (rating: number) => {
    if (rating >= 9) return 'bg-green-600';
    if (rating >= 8) return 'bg-orange-500';
    if (rating >= 7) return 'bg-yellow-500';
    return 'bg-gray-500';
};

const FieldPlayer = ({ player, positionKey }: { player: PlayerStats | null; positionKey: string; }) => {
    
    const posClass = positionKey ? (positionClasses[positionKey] || 'top-1/2 left-1/2') : 'top-1/2 left-1/2';

    if (!player) {
        return (
            <div className={cn("absolute flex flex-col items-center gap-1 text-center w-24 -translate-x-1/2", posClass)}>
                 <Avatar className="w-12 h-12 border-2 border-dashed">
                    <AvatarFallback>?</AvatarFallback>
                </Avatar>
                <div className="text-xs font-semibold bg-black/50 text-white px-1.5 py-0.5 rounded-sm">{positionKey}</div>
            </div>
        )
    }
    
    const rating = player.avgRating || 0;

    return (
        <div className={cn("absolute flex flex-col items-center gap-1 text-center w-32 -translate-x-1/2", posClass)}>
            <div className="flex items-center justify-center gap-2">
                <PlayerAvatar player={player} className="w-14 h-14 shadow-lg" />
                 {player.teamLogo && (
                    <Image src={player.teamLogo} alt={player.teamName} width={32} height={32} className="object-contain" />
                )}
            </div>
            <div className="mt-1 text-xs font-semibold bg-black/60 text-white px-2 py-1 rounded-sm w-full text-center shadow-md">
                 <p className="truncate font-bold">{player.NOME}</p>
                 <p className="text-white/80 text-[10px]">{player.POS} • {player.OVERALL}</p>
            </div>
            {rating > 0 && (
                <div className={cn("text-white text-xs font-bold px-2 py-0.5 rounded-sm", getRatingColor(rating))}>
                    {rating.toFixed(1)}
                </div>
            )}
        </div>
    );
};


export default function SelecaoDaLigaPage() {
    const { championships, isInitialized, coachRanking } = useChampionships();

    const finishedChampionships = useMemo(() => championships.filter(c => c.finished), [championships]);

    const getPositionGroup = (pos: string): 'GK' | 'DEF' | 'MID' | 'ATT' => {
        const upperPos = pos?.toUpperCase() || '';
        if (['GK'].includes(upperPos)) return 'GK';
        if (['CB', 'RB', 'LB', 'RWB', 'LWB'].includes(upperPos)) return 'DEF';
        if (['DMF', 'CMF', 'RMF', 'LMF', 'AMF'].includes(upperPos)) return 'MID';
        if (['RWF', 'LWF', 'SS', 'CF', 'CA'].includes(upperPos)) return 'ATT';
        return 'MID';
    };

    const teamOfEleven = useMemo(() => {
        const defaultResult = { bestXI: [], reserves: [], manager: null };
        if (!isInitialized || finishedChampionships.length === 0 || coachRanking.length === 0) {
            return defaultResult;
        }

        const allPlayersMap = new Map<string, { player: Player; team: TeamDataWithGroup }>();
        championships.forEach(champ => {
            Object.entries(champ.players).forEach(([teamId, playerList]) => {
                const team = champ.teams.find(t => t.id === teamId);
                if (team) {
                    playerList.forEach(player => {
                        if (!allPlayersMap.has(player.id)) {
                             allPlayersMap.set(player.id, { player, team });
                        }
                    });
                }
            });
        });
        
        const statsMap = new Map<string, { goals: number; assists: number; motm: number; ratings: number[] }>();
        const finishedMatches = finishedChampionships.flatMap(c => c.matches.filter(m => m.status === 'finished'));

        finishedMatches.forEach(match => {
            const processEvent = (playerId: string, type: 'goal' | 'assist' | 'motm', rating?: number) => {
                if (!statsMap.has(playerId)) {
                    statsMap.set(playerId, { goals: 0, assists: 0, motm: 0, ratings: [] });
                }
                const playerStats = statsMap.get(playerId)!;
                if (type === 'goal') playerStats.goals++;
                else if (type === 'assist') playerStats.assists++;
                else if (type === 'motm') {
                    playerStats.motm++;
                    if (rating !== undefined) playerStats.ratings.push(rating);
                }
            };

            match.details?.goals?.forEach(g => processEvent(g.playerId, 'goal'));
            match.details?.assists?.forEach(a => processEvent(a.playerId, 'assist'));
            if (match.details?.motm?.playerId) {
                processEvent(match.details.motm.playerId, 'motm', match.details.motm.rating);
            }
        });

        const scoredPlayers: PlayerStats[] = [];
        statsMap.forEach((stats, playerId) => {
            const playerInfo = allPlayersMap.get(playerId);
            if (playerInfo) {
                const avgRating = stats.ratings.length > 0 ? stats.ratings.reduce((a, b) => a + b, 0) / stats.ratings.length : 0;
                const score = (stats.goals * 2) + (stats.assists * 1.5) + (stats.motm * 3) + (avgRating * 0.5);
                scoredPlayers.push({
                    ...playerInfo.player,
                    teamName: playerInfo.team.name,
                    teamLogo: playerInfo.team.logoUrl,
                    score,
                    ...stats,
                    avgRating
                });
            }
        });

        const sortedPlayers = scoredPlayers.sort((a, b) => b.score - a.score);

        const bestXI: PlayerStats[] = [];
        const selectedIds = new Set<string>();

        const formationSlots: Record<'GK' | 'DEF' | 'MID' | 'ATT', number> = { GK: 1, DEF: 4, MID: 3, ATT: 3 };
        const filledSlots: Record<keyof typeof formationSlots, number> = { GK: 0, DEF: 0, MID: 0, ATT: 0 };
        
        for (const player of sortedPlayers) {
            if (bestXI.length >= 11) break;
            const posGroup = getPositionGroup(player.POS);
            if (filledSlots[posGroup] < formationSlots[posGroup] && !selectedIds.has(player.id)) {
                bestXI.push(player);
                selectedIds.add(player.id);
                filledSlots[posGroup]++;
            }
        }
        
        const reserves = sortedPlayers.filter(p => !selectedIds.has(p.id)).slice(0, 7);
        const manager = coachRanking[0] || null;

        return { bestXI, reserves, manager };

    }, [isInitialized, finishedChampionships, coachRanking, championships]);
    
    const getFormationPositions = (players: PlayerStats[]) => {
        const gk = players.filter(p => getPositionGroup(p.POS) === 'GK');
        const defs = players.filter(p => getPositionGroup(p.POS) === 'DEF').sort((a,b) => b.score - a.score);
        const mids = players.filter(p => getPositionGroup(p.POS) === 'MID').sort((a,b) => b.score - a.score);
        const atts = players.filter(p => getPositionGroup(p.POS) === 'ATT').sort((a,b) => b.score - a.score);

        return [
            { key: 'GK', player: gk[0] || null },
            { key: 'LB', player: defs[0] || null },
            { key: 'LCB', player: defs[1] || null },
            { key: 'RCB', player: defs[2] || null },
            { key: 'RB', player: defs[3] || null },
            { key: 'CMF1', player: mids[0] || null },
            { key: 'CMF2', player: mids[1] || null },
            { key: 'CMF3', player: mids[2] || null },
            { key: 'LWF', player: atts[0] || null },
            { key: 'CF', player: atts[1] || null },
            { key: 'RWF', player: atts[2] || null },
        ];
    };

    const finalLayout = getFormationPositions(teamOfEleven.bestXI);


    if (!isInitialized) {
        return (
            <div className="flex-1 p-4 sm:p-6 md:p-8 space-y-6">
                 <Skeleton className="h-8 w-64" />
                 <div className="grid md:grid-cols-3 gap-6">
                    <Skeleton className="md:col-span-2 h-[700px] w-full" />
                    <Skeleton className="md:col-span-1 h-[700px] w-full" />
                 </div>
            </div>
        )
    }
    
     if (finishedChampionships.length === 0) {
        return (
            <div className="flex min-h-screen w-full flex-col bg-muted/40">
                <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
                    <div className="flex items-center gap-2">
                        <Link href="/" className="text-muted-foreground hover:text-foreground">
                            <Home className="h-5 w-5" />
                        </Link>
                        <ChevronRight className="h-5 w-5 text-muted-foreground" />
                        <span className="font-semibold text-foreground">Seleção da Liga</span>
                    </div>
                </header>
                <main className="flex-1 p-4 sm:p-6 md:p-8 flex items-center justify-center">
                    <Card className="w-full max-w-md">
                        <CardHeader>
                            <CardTitle>Temporada em Andamento</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-center text-muted-foreground">A Seleção da Liga será revelada ao final da temporada, quando todos os campeonatos estiverem concluídos.</p>
                        </CardContent>
                    </Card>
                </main>
            </div>
        )
    }

    return (
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
            <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
                 <div className="flex items-center gap-2">
                    <Link href="/" className="text-muted-foreground hover:text-foreground">
                        <Home className="h-5 w-5" />
                    </Link>
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    <span className="font-semibold text-foreground">Seleção da Liga</span>
                </div>
            </header>
            <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2">
                        <Card className="overflow-hidden">
                            <CardHeader>
                                <CardTitle>Campo dos Sonhos - Formação 4-3-3</CardTitle>
                                <CardDescription>A seleção dos melhores jogadores da liga, na formação do técnico campeão.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {/* Football Pitch */}
                                <div className="relative w-full aspect-[7/9] bg-gray-800 border-4 border-gray-600/50 overflow-hidden flex flex-col items-center rounded-lg">
                                    {/* Pitch Markings */}
                                    <div className="absolute top-1/2 left-0 right-0 h-[2px] bg-gray-600/50"></div>
                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 border-2 border-gray-600/50 rounded-full"></div>
                                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[60%] h-24 border-2 border-gray-600/50 rounded-b-xl border-t-0"></div>
                                    <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[60%] h-24 border-2 border-gray-600/50 rounded-t-xl border-b-0"></div>
                                    {/* Concentric Circles */}
                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] rounded-full border-2 border-gray-700/60"></div>
                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full border-2 border-gray-700/50"></div>
                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full border-2 border-gray-700/40"></div>

                                    {/* Players */}
                                    {finalLayout.map(({ key, player }) => (
                                        <FieldPlayer
                                            key={key}
                                            player={player}
                                            positionKey={key}
                                        />
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                         <Card className="mt-6">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2"><Info /> Critérios de Seleção</CardTitle>
                                <CardDescription>A seleção é formada com base em um sistema de pontuação que avalia o desempenho dos jogadores em todas as competições finalizadas.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-2">
                                    <li>A pontuação de cada jogador é calculada pela fórmula: <code className="font-mono bg-muted p-1 rounded-sm"> (Gols * 2) + (Assistências * 1.5) + (MVP * 3) + (Nota Média * 0.5)</code>.</li>
                                    <li>Os jogadores são então classificados por sua pontuação total.</li>
                                    <li>A formação tática utilizada é a 4-3-3.</li>
                                    <li>Os jogadores com a maior pontuação para cada grupo de posição (Goleiro, Defesa, Meio-Campo, Ataque) são escolhidos para preencher as 11 vagas titulares.</li>
                                    <li>Os 7 melhores jogadores seguintes na classificação geral formam o banco de reservas.</li>
                                     <li>O técnico com a maior pontuação no Ranking de Técnicos é selecionado como o treinador da Seleção da Liga.</li>
                                </ul>
                            </CardContent>
                        </Card>
                    </div>

                    <div className="lg:col-span-1">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2"><Star className="text-yellow-500 icon-glow" /> Seleção da Liga</CardTitle>
                                <CardDescription>Os 11 melhores jogadores e o técnico da temporada.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {teamOfEleven.bestXI.length > 0 ? (
                                    teamOfEleven.bestXI.map(player => {
                                        return (
                                        <div key={player.id} className="flex items-center gap-3 p-2 rounded-md hover:bg-muted">
                                            <PlayerAvatar player={player} className="h-10 w-10 border" />
                                            <div>
                                                <p className="font-semibold">{player.NOME} <span className="text-xs font-mono text-muted-foreground">({player.POS})</span></p>
                                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                     {player.teamLogo ? (
                                                        <Avatar className="h-4 w-4"><AvatarImage src={player.teamLogo} alt={player.teamName}/><AvatarFallback /></Avatar>
                                                    ) : <Shield className="h-3 w-3" />}
                                                    <span>{player.teamName}</span>
                                                </div>
                                            </div>
                                        </div>
                                    )})
                                ) : (
                                    <p className="text-sm text-muted-foreground text-center py-8">Nenhum jogador selecionado. Complete partidas para gerar a seleção.</p>
                                )}
                                <Separator />
                                 <div>
                                    <h4 className="font-semibold mb-2 flex items-center gap-2"><Crown className="icon-glow" /> Técnico</h4>
                                    {teamOfEleven.manager ? (
                                        <div className="flex items-center gap-3 p-2 rounded-md hover:bg-muted">
                                            <Avatar className="h-10 w-10 border">
                                                <AvatarImage src={`https://api.dicebear.com/8.x/bottts/svg?seed=${teamOfEleven.manager.name}`} alt={teamOfEleven.manager.name} />
                                                <AvatarFallback>{teamOfEleven.manager.name.charAt(0)}</AvatarFallback>
                                            </Avatar>
                                            <div>
                                                <p className="font-semibold">{teamOfEleven.manager.name}</p>
                                                <p className="text-xs text-muted-foreground">{teamOfEleven.manager.championships} Títulos</p>
                                            </div>
                                        </div>
                                    ) : (
                                        <p className="text-sm text-muted-foreground text-center py-4">Nenhum técnico selecionado.</p>
                                    )}
                                 </div>
                                 <Separator />
                                 <div>
                                    <h4 className="font-semibold mb-2 flex items-center gap-2">Reservas</h4>
                                    {teamOfEleven.reserves.length > 0 ? (
                                        teamOfEleven.reserves.map(player => (
                                            <div key={player.id} className="flex items-center gap-3 p-2 rounded-md hover:bg-muted text-sm">
                                               <p className="font-semibold w-8 text-center text-muted-foreground">{player.POS}</p>
                                               <p>{player.NOME}</p>
                                            </div>
                                        ))
                                    ) : (
                                         <p className="text-sm text-muted-foreground text-center py-4">Nenhum reserva selecionado.</p>
                                    )}
                                 </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </main>
        </div>
    );
}
