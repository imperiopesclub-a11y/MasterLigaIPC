
"use client";

import type { Championship } from '@/hooks/use-championships-manager';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useMemo } from 'react';
import { ShieldAlert, Trophy, Star, Shield, TrendingUp } from 'lucide-react';
import Image from 'next/image';

type StatsTabProps = {
    championship: Championship;
};

export default function StatsTab({ championship }: StatsTabProps) {
    const { matches, teams, players } = championship;

    const finishedMatches = useMemo(() => matches.filter(m => m.status === 'finished'), [matches]);
    
    const goalsScored = useMemo(() => finishedMatches.reduce((acc, m) => acc + (m.scoreA || 0) + (m.scoreB || 0), 0), [finishedMatches]);
    
    const getPlayerInfo = (playerId: string) => {
        for (const teamId in players) {
            const player = players[teamId].find(p => p.id === playerId);
            if (player) {
                const team = teams.find(t => t.id === teamId);
                return {
                    name: player.NOME || "Desconhecido",
                    teamName: team?.name || "Desconhecido",
                    teamLogo: team?.logoUrl
                };
            }
        }
        return { name: "Desconhecido", teamName: "Desconhecido", teamLogo: undefined };
    }

    const topScorers = useMemo(() => {
        const scorerMap = new Map<string, number>();
        finishedMatches.forEach(match => {
            match.details?.goals.forEach(goal => {
                scorerMap.set(goal.playerId, (scorerMap.get(goal.playerId) || 0) + 1);
            });
        });
        return Array.from(scorerMap.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);
    }, [finishedMatches, players]);

    const topAssists = useMemo(() => {
        const assistMap = new Map<string, number>();
        finishedMatches.forEach(match => {
            match.details?.assists.forEach(assist => {
                assistMap.set(assist.playerId, (assistMap.get(assist.playerId) || 0) + 1);
            });
        });
        return Array.from(assistMap.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);
    }, [finishedMatches, players]);

    const motmWinners = useMemo(() => {
        const motmMap = new Map<string, number>();
         finishedMatches.forEach(match => {
            if (match.details?.motm?.playerId) {
                motmMap.set(match.details.motm.playerId, (motmMap.get(match.details.motm.playerId) || 0) + 1);
            }
        });
        return Array.from(motmMap.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);
    },[finishedMatches, players])

     const cardRankings = useMemo(() => {
        const cardMap = new Map<string, { yellow: number; red: number }>();
        finishedMatches.forEach(match => {
            match.details?.cards.forEach(card => {
                const current = cardMap.get(card.playerId) || { yellow: 0, red: 0 };
                if (card.color === 'yellow') current.yellow++;
                if (card.color === 'red') current.red++;
                cardMap.set(card.playerId, current);
            });
        });
        return Array.from(cardMap.entries())
            .sort((a, b) => {
                if (b[1].red !== a[1].red) return b[1].red - a[1].red;
                return b[1].yellow - a[1].yellow;
            })
            .slice(0, 5);
    }, [finishedMatches, players]);
    
    const bestTeamsByWins = useMemo(() => {
        const winsMap = new Map<string, number>();
        teams.forEach(t => t.id && winsMap.set(t.id, 0));

        finishedMatches.forEach(match => {
            if (match.scoreA === undefined || match.scoreB === undefined) return;
            if (match.scoreA > match.scoreB) {
                winsMap.set(match.teamAId, (winsMap.get(match.teamAId) || 0) + 1);
            } else if (match.scoreB > match.scoreA) {
                winsMap.set(match.teamBId, (winsMap.get(match.teamBId) || 0) + 1);
            }
        });

        return Array.from(winsMap.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([teamId, wins]) => ({
                teamId: teamId,
                teamName: teams.find(t => t.id === teamId)?.name || 'Desconhecido',
                teamLogo: teams.find(t => t.id === teamId)?.logoUrl,
                wins,
            }));
    }, [finishedMatches, teams]);

    const topMvpByRating = useMemo(() => {
        const ratingMap = new Map<string, { totalRating: number; count: number }>();
        finishedMatches.forEach(match => {
            if (match.details?.playerRatings) {
                for (const teamId in match.details.playerRatings) {
                    const teamRatings = match.details.playerRatings[teamId];
                    if (teamRatings) {
                        for (const playerId in teamRatings) {
                            const rating = teamRatings[playerId];
                            if (typeof rating === 'number' && !isNaN(rating) && rating > 0) {
                                const current = ratingMap.get(playerId) || { totalRating: 0, count: 0 };
                                current.totalRating += rating;
                                current.count++;
                                ratingMap.set(playerId, current);
                            }
                        }
                    }
                }
            }
        });

        return Array.from(ratingMap.entries())
            .map(([playerId, data]) => ({ playerId, avgRating: data.totalRating / data.count }))
            .sort((a, b) => b.avgRating - a.avgRating)
            .slice(0, 5);
    }, [finishedMatches]);


    return (
        <div className="grid gap-6">
            <Card>
                <CardHeader>
                    <CardTitle>Estatísticas Gerais</CardTitle>
                    <CardDescription>Métricas e dados gerais da competição.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Card>
                            <CardHeader><CardTitle>Partidas</CardTitle></CardHeader>
                            <CardContent>
                                <p className="text-2xl font-bold">{finishedMatches.length} / {matches.length}</p>
                                <p className="text-xs text-muted-foreground">Jogadas</p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader><CardTitle>Gols</CardTitle></CardHeader>
                            <CardContent>
                                <p className="text-2xl font-bold">{goalsScored}</p>
                                <p className="text-xs text-muted-foreground">Marcados no total</p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader><CardTitle>Média de Gols</CardTitle></CardHeader>
                            <CardContent>
                                <p className="text-2xl font-bold">
                                    {finishedMatches.length > 0 ? (goalsScored / finishedMatches.length).toFixed(2) : '0.00'}
                                </p>
                                <p className="text-xs text-muted-foreground">Por partida</p>
                            </CardContent>
                        </Card>
                    </div>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                 <Card>
                    <CardHeader><CardTitle>Artilharia</CardTitle></CardHeader>
                    <CardContent>
                       <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Jogador</TableHead>
                                    <TableHead>Equipe</TableHead>
                                    <TableHead className="text-right">Gols</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {topScorers.length > 0 ? topScorers.map(([playerId, goals]) => {
                                    const { name, teamName, teamLogo } = getPlayerInfo(playerId);
                                    return (
                                        <TableRow key={playerId}>
                                            <TableCell className="font-medium">{name}</TableCell>
                                            <TableCell>
                                                 <div className="flex items-center gap-2">
                                                    {teamLogo ? <Image src={teamLogo} alt={teamName} width={24} height={24} className="rounded-full object-cover" /> : <Shield className="h-6 w-6 text-muted-foreground" />}
                                                    {teamName}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right font-bold">{goals}</TableCell>
                                        </TableRow>
                                    )
                                }) : (
                                    <TableRow><TableCell colSpan={3} className="text-center h-24">Nenhum gol marcado ainda.</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader><CardTitle>Líderes em Assistências</CardTitle></CardHeader>
                    <CardContent>
                       <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Jogador</TableHead>
                                    <TableHead>Equipe</TableHead>
                                    <TableHead className="text-right">Assist.</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {topAssists.length > 0 ? topAssists.map(([playerId, assists]) => {
                                     const { name, teamName, teamLogo } = getPlayerInfo(playerId);
                                     return (
                                        <TableRow key={playerId}>
                                            <TableCell className="font-medium">{name}</TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    {teamLogo ? <Image src={teamLogo} alt={teamName} width={24} height={24} className="rounded-full object-cover" /> : <Shield className="h-6 w-6 text-muted-foreground" />}
                                                    {teamName}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right font-bold">{assists}</TableCell>
                                        </TableRow>
                                     )
                                }) : (
                                    <TableRow><TableCell colSpan={3} className="text-center h-24">Nenhuma assistência registrada.</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader><CardTitle className="flex items-center gap-2"><Star className="text-yellow-500" /> Mais Vezes MVP</CardTitle></CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Jogador</TableHead>
                                    <TableHead>Equipe</TableHead>
                                    <TableHead className="text-right">Prêmios</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                 {motmWinners.length > 0 ? motmWinners.map(([playerId, wins]) => {
                                      const { name, teamName, teamLogo } = getPlayerInfo(playerId);
                                      return (
                                        <TableRow key={playerId}>
                                            <TableCell className="font-medium">{name}</TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    {teamLogo ? <Image src={teamLogo} alt={teamName} width={24} height={24} className="rounded-full object-cover" /> : <Shield className="h-6 w-6 text-muted-foreground" />}
                                                    {teamName}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right font-bold">{wins}</TableCell>
                                        </TableRow>
                                      )
                                 }) : (
                                    <TableRow><TableCell colSpan={3} className="text-center h-24">Nenhum MVP definido ainda.</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader><CardTitle className="flex items-center gap-2"><TrendingUp className="text-blue-500" /> Melhor Nota Média</CardTitle></CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Jogador</TableHead>
                                    <TableHead>Equipe</TableHead>
                                    <TableHead className="text-right">Nota</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                 {topMvpByRating.length > 0 ? topMvpByRating.map(item => {
                                      const { name, teamName, teamLogo } = getPlayerInfo(item.playerId);
                                      return (
                                        <TableRow key={item.playerId}>
                                            <TableCell className="font-medium">{name}</TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    {teamLogo ? <Image src={teamLogo} alt={teamName} width={24} height={24} className="rounded-full object-cover" /> : <Shield className="h-6 w-6 text-muted-foreground" />}
                                                    {teamName}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right font-bold">{item.avgRating.toFixed(2)}</TableCell>
                                        </TableRow>
                                      )
                                 }) : (
                                    <TableRow><TableCell colSpan={3} className="text-center h-24">Nenhuma nota registrada.</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader><CardTitle className="flex items-center gap-2"><ShieldAlert className="text-orange-500" /> Cartões</CardTitle></CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Jogador</TableHead>
                                    <TableHead>Equipe</TableHead>
                                    <TableHead className="text-center">Amarelos</TableHead>
                                    <TableHead className="text-center">Vermelhos</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                 {cardRankings.length > 0 ? cardRankings.map(([playerId, cards]) => {
                                      const { name, teamName, teamLogo } = getPlayerInfo(playerId);
                                      return (
                                        <TableRow key={playerId}>
                                            <TableCell className="font-medium">{name}</TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    {teamLogo ? <Image src={teamLogo} alt={teamName} width={24} height={24} className="rounded-full object-cover" /> : <Shield className="h-6 w-6 text-muted-foreground" />}
                                                    {teamName}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center font-bold">{cards.yellow}</TableCell>
                                            <TableCell className="text-center font-bold">{cards.red}</TableCell>
                                        </TableRow>
                                      )
                                 }) : (
                                    <TableRow><TableCell colSpan={4} className="text-center h-24">Nenhum cartão registrado.</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader><CardTitle className="flex items-center gap-2"><Trophy className="text-green-500"/> Melhores Equipes</CardTitle></CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Equipe</TableHead>
                                    <TableHead className="text-right">Vitórias</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {bestTeamsByWins.length > 0 ? bestTeamsByWins.map((team) => (
                                    <TableRow key={team.teamId}>
                                        <TableCell>
                                            <div className="flex items-center gap-2 font-medium">
                                                {team.teamLogo ? <Image src={team.teamLogo} alt={team.teamName} width={24} height={24} className="rounded-full object-cover" /> : <Shield className="h-6 w-6 text-muted-foreground" />}
                                                {team.teamName}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right font-bold">{team.wins}</TableCell>
                                    </TableRow>
                                )) : (
                                    <TableRow><TableCell colSpan={2} className="text-center h-24">Nenhuma vitória registrada.</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

    

    