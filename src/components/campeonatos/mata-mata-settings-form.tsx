

"use client";

import { useForm, useWatch } from "react-hook-form";
import type { UseFormReturn } from "react-hook-form";
import type { MataMataChampionshipSettings } from "./mata-mata-modal";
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
  FormDescription as Fd,
} from "@/components/ui/form";
import {
  RadioGroup,
  RadioGroupItem
} from "@/components/ui/radio-group";
import { Checkbox } from "../ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Image as ImageIcon } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { dbManager, type CompetitionData } from "@/lib/idb-manager";
import React, { useEffect, useState, useMemo } from "react";
import NextImage from "next/image";

type MataMataSettingsFormProps = {
  form: UseFormReturn<MataMataChampionshipSettings>;
  onSubmit: (values: MataMataChampionshipSettings) => void;
  onCancel: () => void;
};

export default function MataMataSettingsForm({ form, onSubmit, onCancel }: MataMataSettingsFormProps) {
    const [competitions, setCompetitions] = useState<CompetitionData[]>([]);

    useEffect(() => {
        dbManager.getCompetitions().then(setCompetitions);
    }, []);

    const knockoutGames = useWatch({ control: form.control, name: 'knockoutGames' });
    const baseName = useWatch({ control: form.control, name: "baseCompetitionName" });

    useEffect(() => {
        if(baseName) {
            const matchingComp = competitions.find(c => c.name.toLowerCase() === baseName.toLowerCase());
            form.setValue('logoUrl', matchingComp?.url || '');
        }
    }, [baseName, competitions, form]);

  return (
    <>
      <DialogHeader>
        <DialogTitle>Configurar Campeonato de Mata-Mata</DialogTitle>
        <DialogDescription>
          Preencha as informações abaixo para criar seu campeonato. Campos com * são obrigatórios.
        </DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 overflow-y-auto pr-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="baseCompetitionName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Competição Base *</FormLabel>
                   <FormControl>
                        <Input placeholder="Digite ou selecione uma competição..." {...field} list="competitions-list" />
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
                <FormLabel>Total de Equipes *</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o número de equipes" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="4">4 equipes</SelectItem>
                    <SelectItem value="8">8 equipes</SelectItem>
                    <SelectItem value="16">16 equipes</SelectItem>
                    <SelectItem value="32">32 equipes</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
                control={form.control}
                name="knockoutGames"
                render={({ field }) => (
                <FormItem className="space-y-3">
                    <FormLabel>Jogos (Mata-Mata) *</FormLabel>
                    <FormControl>
                    <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex flex-col space-y-1">
                        <FormItem className="flex items-center space-x-3 space-y-0"><FormControl><RadioGroupItem value="ida" /></FormControl><FormLabel className="font-normal">Somente Ida</FormLabel></FormItem>
                        <FormItem className="flex items-center space-x-3 space-y-0"><FormControl><RadioGroupItem value="ida-e-volta" /></FormControl><FormLabel className="font-normal">Ida e Volta</FormLabel></FormItem>
                    </RadioGroup>
                    </FormControl>
                     <Fd>
                        Esta escolha se aplicará a todas as fases, incluindo a final.
                     </Fd>
                    <FormMessage />
                </FormItem>
                )}
            />
             {(knockoutGames === 'ida-e-volta') && (
                 <FormField
                    control={form.control}
                    name="awayGoals"
                    render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                        <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                        />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                        <FormLabel>
                            Critério de Gols Fora
                        </FormLabel>
                        <Fd>
                           Habilitar o gol fora de casa como critério de desempate em jogos de ida e volta.
                        </Fd>
                        </div>
                    </FormItem>
                    )}
                />
            )}
          </div>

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
