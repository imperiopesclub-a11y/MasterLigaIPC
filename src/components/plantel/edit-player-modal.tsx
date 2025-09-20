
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
import { BarChart, DollarSign, Calendar, Info, Hash, Gem, Award } from "lucide-react";
import { parsePlayerCurrency as parseCurrencyUtil } from "@/lib/currency-utils";
import { useCurrency } from "@/hooks/use-currency";
import { useFinancialsManager } from "@/hooks/use-financials-manager";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";

const formSchema = z.object({
  OVERALL: z.string().refine(val => !isNaN(parseInt(val, 10)) && parseInt(val, 10) >= 0 && parseInt(val, 10) <= 99, {
    message: "Overall deve ser um número entre 0 e 99.",
  }),
  'VALOR DE MERCADO': z.string().min(1, "O valor de mercado é obrigatório."),
  'SÁLARIO': z.string().min(1, "O salário é obrigatório."),
  NASCIMENTO: z.string().optional(),
  INFO: z.string().optional(),
  'END CLUB': z.string().optional(),
  ID: z.string().optional(),
  PESDB_ID: z.string().optional(),
});

type EditPlayerModalProps = {
  player: Player;
  onSave: (updatedPlayer: Player) => void;
  children: React.ReactNode;
};

export default function EditPlayerModal({ player, onSave, children }: EditPlayerModalProps) {
  const [open, setOpen] = React.useState(false);
  const { formatCurrency } = useCurrency();
  const { settings: financialSettings } = useFinancialsManager();
  
  const salaryPercentage = financialSettings['pontos-corridos'].salaryPercentage / 100;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      OVERALL: player.OVERALL,
      'VALOR DE MERCADO': String(player['VALOR DE MERCADO']),
      'SÁLARIO': String(player['SÁLARIO']),
      NASCIMENTO: player.NASCIMENTO,
      INFO: player.INFO,
      'END CLUB': player['END CLUB'],
      ID: player.ID,
      PESDB_ID: player.PESDB_ID,
    },
  });

  const marketValue = useWatch({
    control: form.control,
    name: 'VALOR DE MERCADO'
  });

  React.useEffect(() => {
    if (marketValue) {
        try {
            const numericValue = parseCurrencyUtil(marketValue);
            const salary = numericValue * salaryPercentage;
            form.setValue('SÁLARIO', String(salary));
        } catch (error) {
            console.error("Could not parse market value:", error);
        }
    }
  }, [marketValue, form, salaryPercentage]);
  
  React.useEffect(() => {
    if(open) {
      form.reset({
        OVERALL: player.OVERALL,
        'VALOR DE MERCADO': String(player['VALOR DE MERCADO']),
        'SÁLARIO': String(player['SÁLARIO']),
        NASCIMENTO: player.NASCIMENTO,
        INFO: player.INFO || 'NORMAL',
        'END CLUB': player['END CLUB'] || '',
        ID: player.ID || '',
        PESDB_ID: player.PESDB_ID || '',
      });
    }
  }, [open, player, form]);


  const onSubmit = (values: z.infer<typeof formSchema>) => {
    const finalValues = {
        ...values,
        INFO: values.INFO === 'NORMAL' ? '' : values.INFO,
        'END CLUB': values['END CLUB'] === 'NORMAL' ? '' : values['END CLUB'],
    }

    onSave({ 
        ...player, 
        ...finalValues,
        'VALOR DE MERCADO': values['VALOR DE MERCADO'],
        'SÁLARIO': values['SÁLARIO'],
    });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Editar Jogador: {player.NOME}</DialogTitle>
          <DialogDescription>
            Atualize as informações do jogador abaixo. O salário é calculado como {salaryPercentage * 100}% do valor de mercado.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
                <FormField
                    control={form.control}
                    name="OVERALL"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Overall</FormLabel>
                        <div className="relative">
                        <BarChart className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <FormControl>
                            <Input placeholder="Ex: 85" className="pl-8" {...field} />
                        </FormControl>
                        </div>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                 <FormField
                    control={form.control}
                    name="NASCIMENTO"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Nascimento</FormLabel>
                        <div className="relative">
                        <Calendar className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <FormControl>
                            <Input placeholder="dd/mm/aaaa" className="pl-8" {...field} />
                        </FormControl>
                        </div>
                        <FormMessage />
                    </FormItem>
                    )}
                />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <FormField
                    control={form.control}
                    name="VALOR DE MERCADO"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Valor de Mercado</FormLabel>
                        <div className="relative">
                        <DollarSign className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <FormControl>
                            <Input placeholder="Ex: 25.5M" className="pl-8" {...field} />
                        </FormControl>
                        </div>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="SÁLARIO"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Salário</FormLabel>
                        <div className="relative">
                        <DollarSign className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <FormControl>
                            <Input placeholder="Ex: 1.2M" className="pl-8" {...field} disabled/>
                        </FormControl>
                        </div>
                        <FormMessage />
                    </FormItem>
                    )}
                />
            </div>
             <div className="grid grid-cols-2 gap-4">
                <FormField
                    control={form.control}
                    name="ID"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Sortitoutsi ID</FormLabel>
                        <div className="relative">
                        <Hash className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <FormControl>
                            <Input placeholder="Ex: 92026209" className="pl-8" {...field} />
                        </FormControl>
                        </div>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                  <FormField
                    control={form.control}
                    name="PESDB_ID"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>PES DB ID</FormLabel>
                        <div className="relative">
                        <Hash className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <FormControl>
                            <Input placeholder="Ex: 112789" className="pl-8" {...field} />
                        </FormControl>
                        </div>
                        <FormMessage />
                    </FormItem>
                    )}
                />
            </div>
             <FormField
                control={form.control}
                name="INFO"
                render={({ field }) => (
                <FormItem>
                    <FormLabel>Informações Adicionais</FormLabel>
                     <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                        <SelectTrigger>
                            <SelectValue placeholder="Selecione um status" />
                        </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            <SelectItem value="NORMAL">Normal</SelectItem>
                            <SelectItem value="BASE"><div className="flex items-center gap-2"><Gem className="h-4 w-4"/>Jogador da Base</div></SelectItem>
                        </SelectContent>
                    </Select>
                    <FormMessage />
                </FormItem>
                )}
            />
             <FormField
                control={form.control}
                name="END CLUB"
                render={({ field }) => (
                <FormItem>
                    <FormLabel>Carreira</FormLabel>
                     <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                        <SelectTrigger>
                            <SelectValue placeholder="Selecione um status de carreira" />
                        </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            <SelectItem value="NORMAL">Em atividade</SelectItem>
                            <SelectItem value="FIM DE CARREIRA"><div className="flex items-center gap-2"><Award className="h-4 w-4"/>Fim de Carreira</div></SelectItem>
                        </SelectContent>
                    </Select>
                    <FormMessage />
                </FormItem>
                )}
            />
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
