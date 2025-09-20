
"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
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
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import type { Player, TeamDataWithGroup } from "@/hooks/use-championships-manager";
import { useChampionships } from "@/context/championships-context";
import { useCurrency } from "@/hooks/use-currency";
import { Avatar, AvatarImage, AvatarFallback } from "../ui/avatar";
import { DollarSign, Send } from "lucide-react";
import { PlayerAvatar } from "../player/player-avatar";


const offerSchema = z.object({
  amount: z.coerce.number().min(1, "A proposta deve ser maior que zero."),
});

interface MakeOfferModalProps {
  player: Player & { transferValue?: number; loanFee?: number, teamId?: string };
  buyerTeam: TeamDataWithGroup | null;
  offerType: 'purchase' | 'loan';
  children: React.ReactNode;
}

export default function MakeOfferModal({ player, buyerTeam, offerType, children }: MakeOfferModalProps) {
    const [open, setOpen] = React.useState(false);
    const { toast } = useToast();
    const { makeOffer } = useChampionships();
    const { formatCurrency, parsePlayerCurrency } = useCurrency();

    const isLoan = offerType === 'loan';
    const defaultValue = isLoan ? (player.loanFee || 0) : (player.transferValue || 0);

    const form = useForm<z.infer<typeof offerSchema>>({
        resolver: zodResolver(offerSchema),
        defaultValues: {
            amount: defaultValue,
        },
    });
    
    React.useEffect(() => {
        if(open) {
            form.reset({
                amount: defaultValue,
            })
        }
    }, [open, player, form, defaultValue]);


    const onSubmit = (values: z.infer<typeof offerSchema>) => {
        if (!buyerTeam) {
            toast({ title: "Erro", description: "Equipe compradora não encontrada.", variant: "destructive" });
            return;
        }
        if (!player.teamId) {
             toast({ title: "Erro", description: "Equipe vendedora não encontrada.", variant: "destructive" });
            return;
        }
        if ((buyerTeam.budget || 0) < values.amount) {
            toast({ title: "Orçamento Insuficiente", description: "Você não tem saldo para esta proposta.", variant: "destructive"});
            return;
        }

        makeOffer({
            playerId: player.id,
            fromTeamId: player.teamId,
            toTeamId: buyerTeam.id!,
            amount: values.amount,
            type: offerType,
        });

        toast({
            title: "Proposta Enviada!",
            description: `Sua proposta por ${player.NOME} no valor de ${formatCurrency(values.amount)} foi enviada.`,
        });
        setOpen(false);
    };

    const title = isLoan ? "Fazer Proposta de Empréstimo" : "Fazer Proposta de Compra";
    const description = isLoan 
        ? "Sua proposta será enviada para o time dono do passe. Se aceita, a taxa mensal será deduzida do seu orçamento."
        : "Sua proposta será enviada para o time dono do passe. Se aceita, o valor será deduzido do seu orçamento.";

    return (
        <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>{children}</DialogTrigger>
        <DialogContent>
            <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>
               {description}
            </DialogDescription>
            </DialogHeader>
            <div className="flex items-center gap-4 py-4">
                 <PlayerAvatar player={player} className="w-16 h-16"/>
                <div>
                    <h3 className="font-bold text-lg">{player.NOME} <span className="text-sm font-normal text-muted-foreground">(OVR {player.OVERALL})</span></h3>
                    <p className="text-sm">
                        {isLoan ? `Taxa de Empréstimo: ${formatCurrency(defaultValue)}` : `Valor de Venda: ${formatCurrency(defaultValue)}`}
                    </p>
                    <p className="text-sm text-muted-foreground">Seu Saldo: {formatCurrency(buyerTeam?.budget || 0)}</p>
                </div>
            </div>
            <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                 <FormField
                    control={form.control}
                    name="amount"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Valor da Proposta</FormLabel>
                        <div className="relative">
                            <DollarSign className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <FormControl>
                                <Input type="number" className="pl-8" {...field} />
                            </FormControl>
                        </div>
                        <FormMessage />
                    </FormItem>
                    )}
                />

                <DialogFooter>
                <DialogClose asChild>
                    <Button type="button" variant="outline">
                    Cancelar
                    </Button>
                </DialogClose>
                <Button type="submit"><Send className="mr-2 h-4 w-4" /> Enviar Proposta</Button>
                </DialogFooter>
            </form>
            </Form>
        </DialogContent>
        </Dialog>
    );
}
