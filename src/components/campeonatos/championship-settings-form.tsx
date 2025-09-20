
"use client";

import { useForm, useWatch } from "react-hook-form";
import type { UseFormReturn } from "react-hook-form";
import type { PontosCorridosChampionshipSettings as ChampionshipSettings } from "./pontos-corridos-modal";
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
import {
  RadioGroup,
  RadioGroupItem
} from "@/components/ui/radio-group";
import { Checkbox } from "../ui/checkbox";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Image as ImageIcon } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { dbManager, type CompetitionData } from "@/lib/idb-manager";
import React, { useEffect, useState } from "react";
import NextImage from "next/image";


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

export default function ChampionshipSettingsForm({ form, onSubmit, onCancel }: ChampionshipSettingsFormProps) {
  const [competitions, setCompetitions] = useState<CompetitionData[]>([]);

  useEffect(() => {
    dbManager.getCompetitions().then(setCompetitions);
  }, []);
  
  const logoUrl = useWatch({ control: form.control, name: "logoUrl" });
  const baseName = useWatch({ control: form.control, name: "baseCompetitionName" });

  useEffect(() => {
    if(baseName) {
        const matchingComp = competitions.find(c => c.name.toLowerCase() === baseName.toLowerCase());
        if(matchingComp) {
            form.setValue('logoUrl', matchingComp.url);
        } else {
            form.setValue('logoUrl', '');
        }
    }
  }, [baseName, competitions, form]);


  return (
    <>
      <DialogHeader>
        <DialogTitle>Configurar Campeonato de Pontos Corridos</DialogTitle>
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
           {logoUrl && (
             <div className="space-y-2">
                <FormLabel>Logo da Competição</FormLabel>
                <div className="flex items-center gap-4 p-2 border rounded-md">
                     <NextImage src={logoUrl} alt="Prévia da logo" width={40} height={40} className="object-contain" />
                     <Input value={logoUrl} readOnly disabled />
                </div>
             </div>
           )}

          <div className="grid grid-cols-3 gap-4">
            <FormField
                control={form.control}
                name="totalTeams"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Total de Equipes *</FormLabel>
                    <Select onValueChange={(val) => field.onChange(Number(val))} defaultValue={String(field.value)}>
                        <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder="Selecione o número de equipes" />
                            </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            {[...Array(9)].map((_, i) => {
                                const num = (i + 2) * 2; // 4, 6, 8, ..., 20
                                return <SelectItem key={num} value={String(num)}>{num} equipes</SelectItem>
                            })}
                        </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="accessZone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Zona de Acesso *</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="relegationZone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Zona de Rebaixamento *</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
          </div>

          <FormField
            control={form.control}
            name="tiebreakers"
            render={() => (
              <FormItem>
                <div className="mb-4">
                  <FormLabel>Critérios de Desempate *</FormLabel>
                  <p className="text-sm text-muted-foreground">
                    Selecione um ou mais critérios. A ordem de seleção definirá a prioridade.
                  </p>
                </div>
                {tiebreakerCriteria.map((item) => (
                  <FormField
                    key={item.id}
                    control={form.control}
                    name="tiebreakers"
                    render={({ field }) => {
                      return (
                        <FormItem
                          key={item.id}
                          className="flex flex-row items-start space-x-3 space-y-0 mb-2"
                        >
                          <FormControl>
                            <Checkbox
                              checked={field.value?.includes(item.id)}
                              onCheckedChange={(checked) => {
                                return checked
                                  ? field.onChange([...(field.value || []), item.id])
                                  : field.onChange(
                                      field.value?.filter(
                                        (value) => value !== item.id
                                      )
                                    )
                              }}
                            />
                          </FormControl>
                          <FormLabel className="font-normal">
                            {item.label}
                          </FormLabel>
                        </FormItem>
                      )
                    }}
                  />
                ))}
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="rounds"
            render={({ field }) => (
              <FormItem className="space-y-3">
                <FormLabel>Jogos (Turnos) *</FormLabel>
                <FormControl>
                  <RadioGroup
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    className="flex flex-col space-y-1"
                  >
                    <FormItem className="flex items-center space-x-3 space-y-0">
                      <FormControl>
                        <RadioGroupItem value="ida" />
                      </FormControl>
                      <FormLabel className="font-normal">
                        Somente Ida
                      </FormLabel>
                    </FormItem>
                    <FormItem className="flex items-center space-x-3 space-y-0">
                      <FormControl>
                        <RadioGroupItem value="ida-e-volta" />
                      </FormControl>
                      <FormLabel className="font-normal">
                        Ida e Volta
                      </FormLabel>
                    </FormItem>
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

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
