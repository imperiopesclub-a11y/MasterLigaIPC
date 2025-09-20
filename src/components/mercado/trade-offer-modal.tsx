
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
import { ArrowLeftRight, Send, ArrowRight, DollarSign } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "../ui/avatar";
import { Separator } from "../ui/separator";
import { useCurrency } from "@/hooks/use-currency";
import { PlayerAvatar } from "../player/player-avatar";

interface TradeOfferModalProps {
  fromTeam: TeamDataWithGroup | null;
  toTeam: TeamDataWithGroup | null;
  playersToGive: Player[];
  playersToReceive: Player[];
  amountToGive: number;
  amountToReceive: number;
  children: React.ReactNode;
}

export default function TradeOfferModal({ 
    children, 
    fromTeam, 
    toTeam,
    playersToGive,
    playersToReceive,
    amountToGive,
    amountToReceive
}: TradeOfferModalProps) {
    const [open, setOpen] = React.useState(false);
    const { formatCurrency } = useCurrency();
    const { makeOffer } = useChampionships();
    const { toast } = useToast();

    const handleSendOffer = () => {
        if (!fromTeam || !toTeam) {
            toast({ title: "Erro", description: "Times inválidos para a troca.", variant: "destructive" });
            return;
        }
        if (playersToGive.length === 0 && playersToReceive.length === 0 && amountToGive === 0 && amountToReceive === 0) {
            toast({ title: "Proposta Vazia", description: "Você deve incluir jogadores ou dinheiro na proposta.", variant: "destructive"});
            return;
        }

        makeOffer({
            type: 'trade',
            fromTeamId: fromTeam.id!,
            toTeamId: toTeam.id!,
            playersOffered: playersToGive.map(p => p.id),
            playersRequested: playersToReceive.map(p => p.id),
            cashOffered: amountToGive,
            cashRequested: amountToReceive,
        });

        toast({
            title: "Proposta de Troca Enviada!",
            description: `Sua proposta para ${toTeam.name} foi enviada para análise.`,
        });

        setOpen(false);
    }
    
    const renderPlayerList = (players: Player[]) => {
        if (players.length === 0) return <p className="text-sm text-muted-foreground text-center">Nenhum jogador</p>;
        return players.map(p => (
            <div key={p.id} className="flex items-center gap-2 text-xs">
                <PlayerAvatar player={p} className="h-5 w-5" />
                <span className="font-medium">{p.NOME}</span>
                <span className="text-muted-foreground">(OVR {p.OVERALL})</span>
            </div>
        ));
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>{children}</DialogTrigger>
        <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><ArrowLeftRight/>Revisar Proposta de Troca</DialogTitle>
                <DialogDescription>
                    Confirme os detalhes da sua proposta de troca para {toTeam?.name} antes de enviá-la.
                </DialogDescription>
            </DialogHeader>
            <div className="py-4 grid grid-cols-2 gap-4">
                {/* Sending */}
                <div className="p-4 border rounded-lg space-y-3">
                    <h3 className="font-semibold text-center">Você Envia</h3>
                    <Separator/>
                    <div className="space-y-2">{renderPlayerList(playersToGive)}</div>
                    {amountToGive > 0 && (
                        <>
                            <Separator/>
                            <div className="flex items-center justify-center gap-2 font-semibold">
                                <DollarSign className="h-4 w-4"/>
                                {formatCurrency(amountToGive)}
                            </div>
                        </>
                    )}
                </div>

                {/* Receiving */}
                 <div className="p-4 border rounded-lg space-y-3">
                    <h3 className="font-semibold text-center">Você Recebe</h3>
                    <Separator/>
                    <div className="space-y-2">{renderPlayerList(playersToReceive)}</div>
                    {amountToReceive > 0 && (
                        <>
                            <Separator/>
                            <div className="flex items-center justify-center gap-2 font-semibold">
                                <DollarSign className="h-4 w-4"/>
                                {formatCurrency(amountToReceive)}
                            </div>
                        </>
                    )}
                </div>
            </div>
            <DialogFooter>
                <DialogClose asChild>
                    <Button type="button" variant="outline">
                        Cancelar
                    </Button>
                </DialogClose>
                <Button onClick={handleSendOffer}><Send className="mr-2 h-4 w-4" /> Enviar Proposta</Button>
            </DialogFooter>
        </DialogContent>
        </Dialog>
    );
}
