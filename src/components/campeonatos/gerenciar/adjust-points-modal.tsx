
"use client";

import { useState } from "react";
import * as z from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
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
import type { TeamData } from "../pontos-corridos-modal";
import { Minus, Plus } from "lucide-react";

const formSchema = z.object({
  points: z.coerce.number().min(1, "O valor deve ser de pelo menos 1 ponto."),
});

type AdjustPointsModalProps = {
  team: TeamData;
  onAdjust: (teamId: string, points: number) => void;
  children: React.ReactNode;
};

export default function AdjustPointsModal({ team, onAdjust, children }: AdjustPointsModalProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      points: 1,
    },
  });

  const handleAdjustPoints = (operation: 'add' | 'subtract') => {
    form.handleSubmit((values) => {
        const pointsValue = values.points;
        const adjustment = operation === 'add' ? pointsValue : -pointsValue;

        onAdjust(team.id!, adjustment);

        toast({
            title: "Pontuação Ajustada!",
            description: `${pointsValue} ponto(s) foram ${operation === 'add' ? 'adicionados à equipe' : 'deduzidos da equipe'} ${team.name}.`,
        });

        form.reset();
        setOpen(false);
    })();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Ajustar Pontos - {team.name}</DialogTitle>
          <DialogDescription>
            Adicione ou remova pontos da equipe na tabela de classificação.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="points"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Pontos a ajustar</FormLabel>
                  <FormControl>
                    <Input type="number" min="1" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </form>
        </Form>
        <DialogFooter className="flex flex-row justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button variant="destructive" onClick={() => handleAdjustPoints('subtract')}>
                <Minus className="mr-2 h-4 w-4" /> Remover Pontos
            </Button>
            <Button className="bg-green-600 hover:bg-green-700" onClick={() => handleAdjustPoints('add')}>
                <Plus className="mr-2 h-4 w-4" /> Adicionar Pontos
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
