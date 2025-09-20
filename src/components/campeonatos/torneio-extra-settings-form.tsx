
"use client";

import React, { useEffect, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";
import type { TorneioExtraChampionshipSettings as ChampionshipSettings } from "./torneio-extra-modal";
import { Button } from "@/components/ui/button";
import {
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Checkbox } from "../ui/checkbox";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Separator } from "../ui/separator";
import { Alert, AlertDescription, AlertTitle } from "../ui/alert";
import { dbManager, type CompetitionData } from "@/lib/idb-manager";


const tiebreakerCriteria = [
  { id: "confrontoDireto", label: "Confronto Direto" },
  { id: "golsPro", label: "Gols Pró" },
  { id: "saldoDeGols", label: "Saldo de Gols" },
  { id: "cartoes", label: "Cartões" },
] as const;

type ChampionshipSettingsFormProps = {
  form: UseFormReturn<ChampionshipSettings>;
  onSubmit: (values: ChampionshipSettings) => void;
  onCancel: () => void;
};

export default function TorneioExtraSettingsForm({ form, onSubmit, onCancel }: ChampionshipSettingsFormProps) {
  const [competitions, setCompetitions] = useState<CompetitionData[]>([]);

  useEffect(() => {
    dbManager.getCompetitions().then(setCompetitions);
  }, []);

  const baseName = useWatch({ control: form.control, name: "baseCompetitionName" });

  useEffect(() => {
    if (baseName) {
        const matchingComp = competitions.find(c => c.name.toLowerCase() === baseName.toLowerCase());
        form.setValue('logoUrl', matchingComp?.url || '');
    }
  }, [baseName, competitions, form]);

  return (
    <>
      <DialogHeader>
        <DialogTitle>Configurar Torneio Extra</DialogTitle>
        <DialogDescription>
          Preencha as informações abaixo para criar seu campeonato.
        </DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 overflow-y-auto pr-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                    control={form.control}
                    name="baseCompetitionName"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Competição Base *</FormLabel>
                        <FormControl>
                            <Input placeholder="Ex: Super Copa dos Campeões" {...field} list="competitions-list" />
                        </FormControl>
                        <datalist id="competitions-list">
                            {competitions.map(c => <option key={c.id} value={c.name} />)}
                        </datalist>
                        <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="season"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Temporada *</FormLabel>
                        <FormControl>
                            <Input placeholder="#1" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />
            </div>
            
            <FormField
                control={form.control}
                name="totalTeams"
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>Total de Equipes</FormLabel>
                        <FormControl>
                          <Input type="text" disabled value="32 TIMES (OBRIGATÓRIO)" />
                        </FormControl>
                    </FormItem>
                )}
            />
            
            <Separator />
            
            <h3 className="font-semibold text-lg">FASE N°1</h3>
            <FormField
                control={form.control}
                name="fase1Tiebreakers"
                render={() => (
                <FormItem>
                    <div className="mb-2">
                    <FormLabel>Critérios de Desempate</FormLabel>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                    {tiebreakerCriteria.map((item) => (
                    <FormField
                        key={item.id}
                        control={form.control}
                        name="fase1Tiebreakers"
                        render={({ field }) => {
                        return (
                            <FormItem key={item.id} className="flex flex-row items-start space-x-3 space-y-0">
                            <FormControl>
                                <Checkbox
                                checked={field.value?.includes(item.id)}
                                onCheckedChange={(checked) => {
                                    return checked
                                    ? field.onChange([...(field.value || []), item.id])
                                    : field.onChange(field.value?.filter((value) => value !== item.id))
                                }}
                                />
                            </FormControl>
                            <FormLabel className="font-normal">{item.label}</FormLabel>
                            </FormItem>
                        )
                        }}
                    />
                    ))}
                    </div>
                    <FormMessage />
                </FormItem>
                )}
            />
            <FormItem>
                <FormLabel>Jogos (Turnos)</FormLabel>
                <FormControl>
                    <Input type="text" disabled value="SOMENTE IDA (OBRIGATÓRIO)" />
                </FormControl>
            </FormItem>
            
            <Separator />

            <h3 className="font-semibold text-lg">FASE N°2</h3>
            <FormItem>
                <FormLabel>Critérios de Desempate</FormLabel>
                <FormControl><Input type="text" disabled value="Quem tiver o maior placar agregado se classifica" /></FormControl>
            </FormItem>
            <FormItem>
                <FormLabel>Jogos (Turnos)</FormLabel>
                <FormControl><Input type="text" disabled value="IDA E VOLTA (OBRIGATÓRIO)" /></FormControl>
            </FormItem>

            <Separator />

            <h3 className="font-semibold text-lg">FASE N°3</h3>
            <FormItem>
                <FormLabel>Critérios de Desempate</FormLabel>
                <FormControl><Input type="text" disabled value="Quem tiver o maior placar agregado se classifica" /></FormControl>
            </FormItem>
            <FormItem>
                <FormLabel>Jogos (Turnos)</FormLabel>
                <FormControl><Input type="text" disabled value="IDA E VOLTA (OBRIGATÓRIO)" /></FormControl>
            </FormItem>

            <Separator />

            <Alert>
                <AlertTitle>OBS: DESCRIÇÃO</AlertTitle>
                <AlertDescription>
                    Os oito clubes que tiverem as melhores campanhas nessa fase N°1 garantirão vaga direta na fase N° 3 (oitavas de final). Os times colocados entre 9º ao 24º posição irão para FASE N° 2 valendo oito vagas na FASE N° 3 (oitavas de final).
                </AlertDescription>
            </Alert>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Data de Início (Opcional)</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                            {field.value ? format(field.value, "PPP", { locale: ptBR }) : <span>Escolha uma data</span>}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="endDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Data de Fim (Opcional)</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                            {field.value ? format(field.value, "PPP", { locale: ptBR }) : <span>Escolha uma data</span>}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
          </div>

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancelar
            </Button>
            <Button type="submit">Próximo</Button>
          </DialogFooter>
        </form>
      </Form>
    </>
  );
}
