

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
import { DollarSign, Save } from "lucide-react";
import { useCurrency } from "@/hooks/use-currency";

const formSchema = z.object({
  budget: z.coerce.number().min(0, "O orçamento não pode ser negativo."),
});

type SetInitialBudgetModalProps = {
  onSave: (budget: number) => void;
  children: React.ReactNode;
};

export default function SetInitialBudgetModal({ onSave, children }: SetInitialBudgetModalProps) {
  const [open, setOpen] = React.useState(false);
  const { formatCurrency } = useCurrency();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      budget: 50000000,
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    onSave(values.budget);
    form.reset();
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Definir Orçamento Inicial</DialogTitle>
          <DialogDescription>
            Defina o valor do orçamento inicial para todos os participantes ativos da liga. Esta ação sobrescreverá os orçamentos existentes.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="budget"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Valor do Orçamento</FormLabel>
                   <div className="relative">
                        <DollarSign className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <FormControl>
                            <Input 
                                type="number" 
                                placeholder="Ex: 50000000" 
                                className="pl-8" 
                                {...field} 
                             />
                        </FormControl>
                    </div>
                     <p className="text-xs text-muted-foreground pt-1">
                        Valor formatado: {formatCurrency(field.value)}
                    </p>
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
              <Button type="submit"><Save className="mr-2 h-4 w-4" />Aplicar Orçamento</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
