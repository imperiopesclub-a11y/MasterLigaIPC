
"use client";

import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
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
import type { Player } from "@/hooks/use-championships-manager";
import { DollarSign } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { parsePlayerCurrency } from "@/lib/currency-utils";
import { useCurrency } from "@/hooks/use-currency";

const formSchema = z.object({
  transferStatus: z.enum(['UNAVAILABLE', 'TRANSFER_LISTED', 'LOAN_LISTED']),
  transferValue: z.number().min(0, "O valor deve ser positivo.").optional(),
  loanFee: z.number().min(0, "O valor deve ser positivo.").optional(),
});

type ManageTransferModalProps = {
  player: Player;
  onSave: (updatedPlayer: Player) => void;
  children: React.ReactNode;
};

export default function ManageTransferModal({ player, onSave, children }: ManageTransferModalProps) {
  const [open, setOpen] = React.useState(false);
  const { formatCurrency } = useCurrency();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      transferStatus: player.transferStatus || 'UNAVAILABLE',
      transferValue: player.transferValue || parsePlayerCurrency(player['VALOR DE MERCADO']),
      loanFee: player.loanFee || 0,
    },
  });
  
  const transferStatus = useWatch({ control: form.control, name: 'transferStatus' });

  React.useEffect(() => {
    if (open) {
      form.reset({
        transferStatus: player.transferStatus || 'UNAVAILABLE',
        transferValue: player.transferValue || parsePlayerCurrency(player['VALOR DE MERCADO']),
        loanFee: player.loanFee || 0,
      });
    }
  }, [open, player, form]);

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    const valueToSave = values.transferStatus === 'TRANSFER_LISTED'
      ? (values.transferValue !== undefined ? Number(values.transferValue) : 0)
      : undefined;
    
    const loanFeeToSave = values.transferStatus === 'LOAN_LISTED'
        ? (values.loanFee !== undefined ? Number(values.loanFee) : 0)
        : undefined;

    onSave({ 
        ...player, 
        transferStatus: values.transferStatus,
        transferValue: valueToSave,
        loanFee: loanFeeToSave,
    });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Gerenciar Status: {player.NOME}</DialogTitle>
          <DialogDescription>
            Defina o status do jogador no mercado de transferências.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="transferStatus"
              render={({ field }) => (
                <FormItem className="space-y-3">
                    <FormLabel>Status do Jogador</FormLabel>
                    <FormControl>
                        <RadioGroup
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        className="space-y-2 rounded-lg border p-4"
                        >
                        <FormItem className="flex items-center space-x-3 space-y-0">
                            <FormControl>
                            <RadioGroupItem value="UNAVAILABLE" />
                            </FormControl>
                            <FormLabel className="font-normal">Indisponível</FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-3 space-y-0">
                            <FormControl>
                            <RadioGroupItem value="TRANSFER_LISTED" />
                            </FormControl>
                            <FormLabel className="font-normal">À Venda (Transferência)</FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-3 space-y-0">
                            <FormControl>
                            <RadioGroupItem value="LOAN_LISTED" />
                            </FormControl>
                            <FormLabel className="font-normal">Para Empréstimo</FormLabel>
                        </FormItem>
                        </RadioGroup>
                    </FormControl>
                    <FormMessage />
                    </FormItem>
              )}
            />
             {transferStatus === 'TRANSFER_LISTED' && (
                 <FormField
                    control={form.control}
                    name="transferValue"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Preço de Venda</FormLabel>
                        <div className="relative">
                        <DollarSign className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <FormControl>
                            <Input 
                                type="number" 
                                placeholder="Ex: 25000000" 
                                className="pl-8" 
                                {...field} 
                                value={field.value || ''}
                                onChange={e => field.onChange(parseInt(e.target.value, 10) || 0)}
                             />
                        </FormControl>
                        </div>
                        <p className="text-xs text-muted-foreground pt-1">
                            Valor formatado: {formatCurrency(field.value || 0)}
                        </p>
                        <FormMessage />
                    </FormItem>
                    )}
                />
             )}
              {transferStatus === 'LOAN_LISTED' && (
                 <FormField
                    control={form.control}
                    name="loanFee"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Taxa de Empréstimo (Mensal)</FormLabel>
                        <div className="relative">
                        <DollarSign className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <FormControl>
                            <Input 
                                type="number" 
                                placeholder="Ex: 500000" 
                                className="pl-8" 
                                {...field} 
                                value={field.value || ''}
                                onChange={e => field.onChange(parseInt(e.target.value, 10) || 0)}
                             />
                        </FormControl>
                        </div>
                        <p className="text-xs text-muted-foreground pt-1">
                            Valor formatado: {formatCurrency(field.value || 0)}
                        </p>
                        <FormMessage />
                    </FormItem>
                    )}
                />
             )}
            <DialogFooter className="pt-4">
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Cancelar
                </Button>
              </DialogClose>
              <Button type="submit">Salvar Alterações</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

    
