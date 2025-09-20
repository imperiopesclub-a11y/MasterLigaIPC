
"use client";

import { useState, useMemo, useEffect } from 'react';
import type { Player, PlayerPack, TeamDataWithGroup } from '@/hooks/use-championships-manager';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { playerColumnsConfig, renderPlayerCell } from '@/lib/player-columns';
import { cn } from '@/lib/utils';
import { useCurrency } from '@/hooks/use-currency';
import MakeOfferModal from '../mercado/make-offer-modal';
import { SendToBack } from 'lucide-react';
import { useLeagueSettings } from '@/hooks/use-league-settings';
import { dbManager, type FlagData } from '@/lib/idb-manager';

interface ViewPackModalProps {
    pack: PlayerPack & { teamId?: string };
    viewingTeam?: TeamDataWithGroup;
    currentUserTeam?: TeamDataWithGroup | null;
    children: React.ReactNode;
}

const positionOrder: string[] = ['GK', 'CB', 'RB', 'LB', 'DMF', 'CMF', 'RMF', 'LMF', 'AMF', 'RWF', 'LWF', 'SS', 'CF'];

export default function ViewPackModal({ pack, viewingTeam, currentUserTeam, children }: ViewPackModalProps) {
    const [open, setOpen] = useState(false);
    const { formatCurrency } = useCurrency();
    const { settings: leagueSettings } = useLeagueSettings();
    const [flags, setFlags] = useState<FlagData[]>([]);

    useEffect(() => {
        dbManager.getFlags().then(setFlags);
    }, []);

    const getFlagUrl = (countryName: string): string | null => {
        if (!countryName || flags.length === 0) return null;
        const flag = flags.find(f => f.name === countryName);
        return flag ? `https://sortitoutsi.b-cdn.net/uploads/flags/${flag.id}.png` : null;
    };

    const sortedPlayers = useMemo(() => {
        return [...pack.players].sort((a, b) => {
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
    }, [pack.players]);

    const maxOverall = useMemo(() => {
        if (pack.players.length === 0) return 0;
        return Math.max(...pack.players.map(p => parseInt(p.OVERALL, 10) || 0));
    }, [pack.players]);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-7xl max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Visualizando Elenco: {pack.name}</DialogTitle>
                    <DialogDescription>
                        Lista de todos os {pack.players.length} jogadores incluídos neste elenco.
                    </DialogDescription>
                </DialogHeader>
                 <div className="flex-1 min-h-0 overflow-y-auto">
                    <div className="relative w-full overflow-auto">
                        <Table>
                            <TableHeader className="sticky top-0 bg-secondary z-10">
                                <TableRow>
                                    {playerColumnsConfig.map((col) => (
                                        <TableHead key={col.key as string} className={cn(col.className, "whitespace-nowrap")}>
                                            {col.label}
                                        </TableHead>
                                    ))}
                                    {viewingTeam && <TableHead className="text-center">Ações</TableHead>}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {sortedPlayers.length > 0 ? (
                                    sortedPlayers.map((player, index) => {
                                        const playerWithTeamContext = { ...player, teamId: pack.teamId };
                                        const isTransferListed = player.transferStatus === 'TRANSFER_LISTED';
                                        const isLoanListed = player.transferStatus === 'LOAN_LISTED';
                                        const isMyPlayer = viewingTeam?.id === currentUserTeam?.id;
                                        const canMakeOffer = leagueSettings.isMarketOpen && viewingTeam && !isMyPlayer && (isTransferListed || isLoanListed);

                                        return (
                                            <TableRow key={player.id || index}>
                                                {playerColumnsConfig.map(col => (
                                                     <TableCell key={`${player.id || index}-${col.key}`} className={cn(col.className)}>
                                                        {renderPlayerCell(
                                                            player,
                                                            col, 
                                                            index,
                                                            formatCurrency,
                                                            (parseInt(player.OVERALL, 10) || 0) === maxOverall,
                                                            getFlagUrl
                                                        )}
                                                    </TableCell>
                                                ))}
                                                {viewingTeam && (
                                                    <TableCell className="text-center">
                                                        {canMakeOffer && (
                                                            <MakeOfferModal player={playerWithTeamContext} buyerTeam={currentUserTeam || null} offerType={isLoanListed ? "loan" : "purchase"}>
                                                                <Button variant="outline" size="xs">
                                                                    <SendToBack className="mr-2 h-3 w-3" />
                                                                    Fazer Proposta
                                                                </Button>
                                                            </MakeOfferModal>
                                                        )}
                                                    </TableCell>
                                                )}
                                            </TableRow>
                                        );
                                    })
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={playerColumnsConfig.length + (viewingTeam ? 1 : 0)} className="h-24 text-center">
                                            Nenhum jogador neste elenco.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </div>
                <DialogFooter className="pt-4 mt-auto">
                     <Button variant="outline" onClick={() => setOpen(false)}>
                        Fechar
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
