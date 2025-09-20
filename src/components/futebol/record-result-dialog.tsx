
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import type { Match, Team } from "@/lib/initial-data";

const formSchema = z.object({
  scoreA: z.coerce.number().min(0, "O placar deve ser 0 ou mais."),
  scoreB: z.coerce.number().min(0, "O placar deve ser 0 ou mais."),
});

type RecordResultDialogProps = {
  match: Match;
  teams: Team[];
  onRecordResult: (matchId: string, scoreA: number, scoreB: number) => void;
};

export default function RecordResultDialog({
  match,
  teams,
  onRecordResult,
}: RecordResultDialogProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      scoreA: 0,
      scoreB: 0,
    },
  });

  const teamA = teams.find((t) => t.id === match.teamAId);
  const teamB = teams.find((t) => t.id === match.teamBId);

  function onSubmit(values: z.infer<typeof formSchema>) {
    onRecordResult(match.id, values.scoreA, values.scoreB);
    toast({
      title: "Resultado Registrado!",
      description: `O resultado de ${teamA?.name} vs ${teamB?.name} foi salvo.`,
    });
    form.reset();
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          Registrar Resultado
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Registrar Resultado da Partida</DialogTitle>
          <DialogDescription>
            Insira o placar final da partida entre {teamA?.name} e {teamB?.name}.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 py-4">
            <div className="grid grid-cols-2 items-center gap-4">
              <FormField
                control={form.control}
                name="scoreA"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-center block">{teamA?.name}</FormLabel>
                    <FormControl>
                      <Input type="number" className="text-center text-lg h-12" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="scoreB"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-center block">{teamB?.name}</FormLabel>
                    <FormControl>
                      <Input type="number" className="text-center text-lg h-12" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <DialogFooter>
              <Button type="submit">Salvar Resultado</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
