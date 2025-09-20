
"use client";

import { useMemo } from 'react';
import type { TeamDataWithGroup, Championship, Match, Player } from '@/hooks/use-championships-manager';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Shield, Award, Handshake, Star, ShieldAlert } from 'lucide-react';
import Image from 'next/image';

interface TeamStatsTabProps {
    team: TeamDataWithGroup;
    championship: Championship;
}

export default function TeamStatsTab({ team, championship }: TeamStatsTabProps) {
    const { players: allPlayers, matches } = championship;
    const teamPlayers = allPlayers[team.id!] || [];
    
    const teamMatches = useMemo(() => {
        return matches.filter(m => m.status === 'finished' && (m.teamAId === team.id || m.teamBId === team.id));
    }, [matches, team.id]);

    const summaryStats = useMemo(() => {
        let wins = 0, draws = 0, losses = 0, goalsFor = 0, goalsAgainst = 0;
        
        teamMatches.forEach(match => {
            const isTeamA = match.teamAId === team.id;
            const scoreFor = isTeamA ? match.scoreA! : match.scoreB!;
            const scoreAgainst = isTeamA ? match.scoreB! : match.scoreA!;
            
            goalsFor += scoreFor;
            goalsAgainst += scoreAgainst;

            if (scoreFor > scoreAgainst) wins++;
            else if (scoreFor < scoreAgainst) losses++;
            else draws++;
        });

        return {
            played: teamMatches.length,
            wins, draws, losses, goalsFor, goalsAgainst,
            goalDifference: goalsFor - goalsAgainst
        };
    }, [teamMatches, team.id]);

    const getPlayerInfo = (playerId: string) => {
        return teamPlayers.find(p => p.id === playerId);
    };

    const topScorers = useMemo(() => {
        const scorerMap = new Map<string, number>();
        teamMatches.forEach(match => {
            match.details?.goals.forEach(goal => {
                if(goal.teamId === team.id) {
                    scorerMap.set(goal.playerId, (scorerMap.get(goal.playerId) || 0) + 1);
                }
            });
        });
        return Array.from(scorerMap.entries()).sort((a,b) => b[1] - a[1]).slice(0,5);
    }, [teamMatches, team.id]);

     const topAssists = useMemo(() => {
        const assistMap = new Map<string, number>();
        teamMatches.forEach(match => {
            match.details?.assists.forEach(assist => {
                if(assist.teamId === team.id) {
                    assistMap.set(assist.playerId, (assistMap.get(assist.playerId) || 0) + 1);
                }
            });
        });
        return Array.from(assistMap.entries()).sort((a,b) => b[1] - a[1]).slice(0,5);
    }, [teamMatches, team.id]);
    
     const topMvps = useMemo(() => {
        const mvpMap = new Map<string, number>();
        teamMatches.forEach(match => {
            if (match.details?.motm?.playerId && teamPlayers.some(p => p.id === match.details.motm?.playerId)) {
                mvpMap.set(match.details.motm.playerId, (mvpMap.get(match.details.motm.playerId) || 0) + 1);
            }
        });
        return Array.from(mvpMap.entries()).sort((a,b) => b[1] - a[1]).slice(0,5);
    }, [teamMatches, teamPlayers]);

     const cardRankings = useMemo(() => {
        const cardMap = new Map<string, { yellow: number; red: number }>();
        teamMatches.forEach(match => {
            match.details?.cards.forEach(card => {
                if (card.teamId === team.id) {
                    const current = cardMap.get(card.playerId) || { yellow: 0, red: 0 };
                    if (card.color === 'yellow') current.yellow++;
                    if (card.color === 'red') current.red++;
                    cardMap.set(card.playerId, current);
                }
            });
        });
        return Array.from(cardMap.entries())
            .sort((a, b) => (b[1].red * 3 + b[1].yellow) - (a[1].red * 3 + a[1].yellow))
            .slice(0, 5);
    }, [teamMatches, team.id]);

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader><CardTitle>Resumo Geral</CardTitle></CardHeader>
                <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                    <div className="p-2 rounded-lg bg-muted"><p className="text-xs text-muted-foreground">Jogos</p><p className="text-lg font-bold">{summaryStats.played}</p></div>
                    <div className="p-2 rounded-lg bg-muted"><p className="text-xs text-muted-foreground">Vitórias</p><p className="text-lg font-bold">{summaryStats.wins}</p></div>
                    <div className="p-2 rounded-lg bg-muted"><p className="text-xs text-muted-foreground">Empates</p><p className="text-lg font-bold">{summaryStats.draws}</p></div>
                    <div className="p-2 rounded-lg bg-muted"><p className="text-xs text-muted-foreground">Derrotas</p><p className="text-lg font-bold">{summaryStats.losses}</p></div>
                    <div className="p-2 rounded-lg bg-muted"><p className="text-xs text-muted-foreground">Gols Pró</p><p className="text-lg font-bold">{summaryStats.goalsFor}</p></div>
                    <div className="p-2 rounded-lg bg-muted"><p className="text-xs text-muted-foreground">Gols Contra</p><p className="text-lg font-bold">{summaryStats.goalsAgainst}</p></div>
                    <div className="p-2 rounded-lg bg-muted col-span-2"><p className="text-xs text-muted-foreground">Saldo de Gols</p><p className="text-lg font-bold">{summaryStats.goalDifference}</p></div>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                    <CardHeader><CardTitle className="flex items-center gap-2"><Award className="text-yellow-500" /> Artilharia da Equipe</CardTitle></CardHeader>
                    <CardContent>
                       <Table>
                           <TableHeader><TableRow><TableHead>Jogador</TableHead><TableHead className="text-right">Gols</TableHead></TableRow></TableHeader>
                           <TableBody>
                                {topScorers.length > 0 ? topScorers.map(([playerId, goals]) => (
                                    <TableRow key={playerId}>
                                        <TableCell>{getPlayerInfo(playerId)?.NOME || '?'}</TableCell>
                                        <TableCell className="text-right font-bold">{goals}</TableCell>
                                    </TableRow>
                                )) : <TableRow><TableCell colSpan={2} className="text-center">Nenhum gol.</TableCell></TableRow>}
                           </TableBody>
                       </Table>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader><CardTitle className="flex items-center gap-2"><Handshake className="text-blue-500" /> Líderes em Assistências</CardTitle></CardHeader>
                    <CardContent>
                       <Table>
                           <TableHeader><TableRow><TableHead>Jogador</TableHead><TableHead className="text-right">Assist.</TableHead></TableRow></TableHeader>
                           <TableBody>
                                {topAssists.length > 0 ? topAssists.map(([playerId, assists]) => (
                                    <TableRow key={playerId}>
                                        <TableCell>{getPlayerInfo(playerId)?.NOME || '?'}</TableCell>
                                        <TableCell className="text-right font-bold">{assists}</TableCell>
                                    </TableRow>
                                )) : <TableRow><TableCell colSpan={2} className="text-center">Nenhuma assistência.</TableCell></TableRow>}
                           </TableBody>
                       </Table>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader><CardTitle className="flex items-center gap-2"><Star className="text-purple-500" /> Mais Vezes MVP</CardTitle></CardHeader>
                    <CardContent>
                       <Table>
                           <TableHeader><TableRow><TableHead>Jogador</TableHead><TableHead className="text-right">Prêmios</TableHead></TableRow></TableHeader>
                           <TableBody>
                               {topMvps.length > 0 ? topMvps.map(([playerId, count]) => (
                                   <TableRow key={playerId}>
                                       <TableCell>{getPlayerInfo(playerId)?.NOME || '?'}</TableCell>
                                       <TableCell className="text-right font-bold">{count}</TableCell>
                                   </TableRow>
                               )) : <TableRow><TableCell colSpan={2} className="text-center">Nenhum MVP.</TableCell></TableRow>}
                           </TableBody>
                       </Table>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader><CardTitle className="flex items-center gap-2"><ShieldAlert className="text-red-500" /> Disciplina</CardTitle></CardHeader>
                    <CardContent>
                       <Table>
                           <TableHeader><TableRow><TableHead>Jogador</TableHead><TableHead className="text-center">Amarelos</TableHead><TableHead className="text-center">Vermelhos</TableHead></TableRow></TableHeader>
                           <TableBody>
                               {cardRankings.length > 0 ? cardRankings.map(([playerId, cards]) => (
                                   <TableRow key={playerId}>
                                       <TableCell>{getPlayerInfo(playerId)?.NOME || '?'}</TableCell>
                                       <TableCell className="text-center font-bold">{cards.yellow}</TableCell>
                                       <TableCell className="text-center font-bold">{cards.red}</TableCell>
                                   </TableRow>
                               )) : <TableRow><TableCell colSpan={3} className="text-center">Nenhum cartão.</TableCell></TableRow>}
                           </TableBody>
                       </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}


