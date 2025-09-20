
"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import type { Player, TeamDataWithGroup } from "@/hooks/use-championships-manager";
import { useChampionships } from "@/context/championships-context";
import { useCurrency } from "@/hooks/use-currency";
import { Avatar, AvatarImage, AvatarFallback } from "../ui/avatar";
import { DollarSign, ShoppingCart } from "lucide-react";
import { PlayerAvatar } from "../player/player-avatar";


interface BuyPlayerModalProps {
  player: Player & { isFreeAgent?: boolean, teamId?: string, transferValue?: number };
  buyerTeam: TeamDataWithGroup | null;
  children: React.ReactNode;
}

export default function BuyPlayerModal({ player, buyerTeam, children }: BuyPlayerModalProps) {
    const [open, setOpen] = React.useState(false);
    const { toast } = useToast();
    const { signFreeAgent, buyListedPlayer } = useChampionships();
    const { formatCurrency } = useCurrency();

    const transferFee = player.transferValue || 0;
    const sellingTeamId = player.isFreeAgent ? 'free-agent' : player.teamId;

    const handleConfirmPurchase = () => {
        if (!buyerTeam || !sellingTeamId) {
            toast({ title: "Erro", description: "Não foi possível identificar o comprador ou vendedor.", variant: "destructive" });
            return;
        }

        if ((buyerTeam.budget || 0) < transferFee) {
            toast({ title: "Orçamento Insuficiente", description: "Você não tem saldo para esta compra.", variant: "destructive"});
            return;
        }

        if (player.isFreeAgent) {
            signFreeAgent(player, buyerTeam.id!, transferFee);
        } else {
            buyListedPlayer(player, sellingTeamId, buyerTeam.id!, transferFee);
        }

        toast({
            title: "Transferência Concluída!",
            description: `${player.NOME} agora faz parte da sua equipe.`,
        });
        setOpen(false);
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>{children}</DialogTrigger>
        <DialogContent>
            <DialogHeader>
            <DialogTitle>Confirmar Compra</DialogTitle>
            <DialogDescription>
                Revise os detalhes da transação. A transferência será processada imediatamente.
            </DialogDescription>
            </DialogHeader>
            <div className="flex items-center gap-4 py-4">
                 <PlayerAvatar player={player} className="w-16 h-16"/>
                <div>
                    <h3 className="font-bold text-lg">{player.NOME} <span className="text-sm font-normal text-muted-foreground">(OVR {player.OVERALL})</span></h3>
                    <p className="text-sm text-muted-foreground">Posição: {player.POS}</p>
                </div>
            </div>
            
            <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                    <span className="text-muted-foreground">Valor da Transferência:</span>
                    <span className="font-semibold">{formatCurrency(transferFee)}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-muted-foreground">Seu Saldo Atual:</span>
                    <span className="font-semibold">{formatCurrency(buyerTeam?.budget || 0)}</span>
                </div>
                 <div className="flex justify-between pt-2 border-t">
                    <span className="text-muted-foreground">Saldo Restante:</span>
                    <span className="font-semibold">{formatCurrency((buyerTeam?.budget || 0) - transferFee)}</span>
                </div>
            </div>

            <DialogFooter className="pt-6">
                <DialogClose asChild>
                    <Button type="button" variant="outline">
                    Cancelar
                    </Button>
                </DialogClose>
                <Button onClick={handleConfirmPurchase}><ShoppingCart className="mr-2 h-4 w-4" /> Confirmar Compra</Button>
            </DialogFooter>
        </DialogContent>
        </Dialog>
    );
}

      
