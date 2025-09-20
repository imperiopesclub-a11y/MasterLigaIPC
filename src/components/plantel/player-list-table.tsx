

"use client";

import { useMemo, useState, useEffect } from 'react';
import type { Player, TeamDataWithGroup } from '@/hooks/use-championships-manager';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Edit, Trash2, SendToBack, FileDown, Gem, Search, Star, Medal, Captions, Award, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import EditPlayerModal from './edit-player-modal';
import { useChampionships } from '@/context/championships-context';
import { useCurrency } from '@/hooks/use-currency';
import ManageTransferModal from './manage-transfer-modal';
import { useLeagueSettings } from '@/hooks/use-league-settings';
import Papa from 'papaparse';
import { playerColumnsConfig, renderPlayerCell } from '@/lib/player-columns';
import Link from 'next/link';
import { dbManager, type FlagData } from '@/lib/idb-manager';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/dropdown-menu';
import Image from 'next/image';


interface PlayerListTableProps {
    players: Player[];
    teamId: string;
    onEditPlayer: (player: Player) => void;
    cardTitle?: string;
    cardDescription?: string;
    isUserAdmin: boolean;
}

const positionOrder: string[] = ['GK', 'CB', 'RB', 'LB', 'DMF', 'CMF', 'RMF', 'LMF', 'AMF', 'RWF', 'LWF', 'SS', 'CF'];

export default function PlayerListTable({ 
    players, 
    teamId, 
    onEditPlayer, 
    cardTitle = "Elenco de Jogadores", 
    cardDescription = "Informações detalhadas sobre todos os jogadores da equipe.",
    isUserAdmin,
}: PlayerListTableProps) {
    const { releasePlayer, endPlayerLoan, getTeamById, updateTeam } = useChampionships();
    const { formatCurrency } = useCurrency();
    const [flags, setFlags] = useState<FlagData[]>([]);

    const team = getTeamById(teamId);
    
    const isRetiredList = cardTitle === "Jogadores Aposentados";

    useEffect(() => {
        dbManager.getFlags().then(setFlags);
    }, []);

    const getFlagUrl = (countryName: string): string | null => {
        if (!countryName || flags.length === 0) return null;
        const flag = flags.find(f => f.name === countryName);
        return flag ? `https://sortitoutsi.b-cdn.net/uploads/flags/${flag.id}.png` : null;
    };

    const sortedPlayers = useMemo(() => {
        return [...players].sort((a, b) => {
            const posA = a.POS === 'CA' ? 'CF' : a.POS;
            const posB = b.POS === 'CA' ? 'CF' : b.POS;
            const posIndexA = positionOrder.indexOf(posA);
            const posIndexB = positionOrder.indexOf(posB);

            const effectiveIndexA = posIndexA === -1 ? Infinity : posIndexA;
            const effectiveIndexB = posIndexB === -1 ? Infinity : posIndexB;

            if (effectiveIndexA !== effectiveIndexB) {
                return effectiveIndexA - effectiveIndexB;
            }

            const overallA = parseInt(a.OVERALL, 10) || 0;
            const overallB = parseInt(b.OVERALL, 10) || 0;
            return overallB - overallA;
        });
    }, [players]);

    const handleReleasePlayer = (player: Player) => {
        if (player.STATUS === 'Emprestado' && player.loanInfo?.originalTeamId) {
            endPlayerLoan(player, teamId);
        } else {
            releasePlayer(player, teamId);
        }
    };
    
    const handleSetRole = (playerId: string, role: 'captainId' | 'viceCaptainId' | 'keyPlayerId' | 'youngProspectId') => {
        if(!team) return;
        const updatedTeam = { ...team, [role]: playerId };
        updateTeam(teamId, updatedTeam);
    };

    return (
        <Card>
            <CardHeader className="flex flex-row items-start justify-between">
                <div>
                    <CardTitle>{cardTitle} ({players.length})</CardTitle>
                    <CardDescription>{cardDescription}</CardDescription>
                </div>
            </CardHeader>
            <CardContent className="p-0">
                 <div className="relative w-full overflow-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                {playerColumnsConfig.map(col => <TableHead key={col.key as string} className={cn(col.className, "whitespace-nowrap")}>{col.label}</TableHead>)}
                                <TableHead className="text-center whitespace-nowrap">Ações</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {sortedPlayers.length > 0 ? (
                                sortedPlayers.map((player, index) => {
                                    const isLoanedPlayer = player.STATUS === 'Emprestado';
                                    const hasTmId = !!player.TM_ID;

                                    const tmButton = (
                                        <Button variant="ghost" size="icon" className="h-7 w-7" disabled={!hasTmId}>
                                            <Image 
                                                src="https://i.postimg.cc/8s8q5KfP/TM-LOGO.png" 
                                                alt="Transfermarkt" 
                                                width={16} 
                                                height={16} 
                                                className={cn(!hasTmId && 'grayscale opacity-50')}
                                            />
                                        </Button>
                                    );
                                    
                                    return (
                                        <TableRow key={player.id}>
                                            {playerColumnsConfig.map(col => (
                                                <TableCell key={`${player.id}-${col.key}`} className={cn(col.className, "px-2 py-1")}>
                                                      {renderPlayerCell(player, col, index, formatCurrency, team, getFlagUrl)}
                                                </TableCell>
                                            ))}
                                            <TableCell className="text-center px-2 py-1">
                                                <div className="flex items-center justify-center gap-1">
                                                     {hasTmId ? (
                                                        <Link href={`https://www.transfermarkt.com.br/qualunque/profil/spieler/${player.TM_ID}`} target="_blank" rel="noopener noreferrer">
                                                            {tmButton}
                                                        </Link>
                                                    ) : (
                                                        tmButton
                                                    )}
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                             <Button variant="ghost" size="icon" className="h-7 w-7">
                                                                <Award className="h-4 w-4" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent>
                                                            <DropdownMenuItem onClick={() => handleSetRole(player.id, 'captainId')}><Captions className="mr-2 h-4 w-4"/>Definir como Capitão</DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => handleSetRole(player.id, 'viceCaptainId')}><Medal className="mr-2 h-4 w-4"/>Definir como Vice-Capitão</DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => handleSetRole(player.id, 'keyPlayerId')}><Star className="mr-2 h-4 w-4"/>Definir como Jogador Chave</DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => handleSetRole(player.id, 'youngProspectId')}><Gem className="mr-2 h-4 w-4"/>Definir como Jovem Promessa</DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                    
                                                    <ManageTransferModal player={player} onSave={onEditPlayer}>
                                                        <Button variant="ghost" size="icon" className="h-7 w-7">
                                                            <SendToBack className="h-4 w-4" />
                                                        </Button>
                                                    </ManageTransferModal>
                                                    <EditPlayerModal player={player} onSave={onEditPlayer}>
                                                        <Button variant="ghost" size="icon" className="h-7 w-7">
                                                            <Edit className="h-4 w-4" />
                                                        </Button>
                                                    </EditPlayerModal>
                                                     <AlertDialog>
                                                        <AlertDialogTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10">
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </AlertDialogTrigger>
                                                        <AlertDialogContent>
                                                            <AlertDialogHeader>
                                                                <AlertDialogTitle>
                                                                    {isLoanedPlayer ? `Encerrar Empréstimo de ${player.NOME}?` : `Dispensar ${player.NOME}?`}
                                                                </AlertDialogTitle>
                                                                <AlertDialogDescription>
                                                                    {isLoanedPlayer 
                                                                        ? "Esta ação removerá o jogador do seu elenco e o devolverá à sua equipe de origem. Esta ação é irreversível."
                                                                        : "Esta ação removerá o jogador do seu elenco e você receberá 10% do valor de mercado dele. Esta ação é irreversível."
                                                                    }
                                                                </AlertDialogDescription>
                                                            </AlertDialogHeader>
                                                            <AlertDialogFooter>
                                                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                                <AlertDialogAction onClick={() => handleReleasePlayer(player)}>
                                                                    {isLoanedPlayer ? "Encerrar Empréstimo" : "Dispensar Jogador"}
                                                                </AlertDialogAction>
                                                            </AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    )
                                })
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={playerColumnsConfig.length + 1} className="h-24 text-center">
                                        Nenhum jogador encontrado.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    );
}
