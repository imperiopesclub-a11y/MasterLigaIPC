
"use client";

import React, { useEffect, useState, useMemo } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useFormContext, useWatch } from "react-hook-form";
import type { GruposMataMataChampionshipSettings } from "./grupos-mata-mata-modal";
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
import { Separator } from "@/components/ui/separator";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Image as ImageIcon } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { dbManager, type CompetitionData } from "@/lib/idb-manager";
import NextImage from "next/image";

const tiebreakerCriteria = [
  { id: "confrontoDireto", label: "Confronto Direto" },
  { id: "saldoDeGols", label: "Saldo de Gols" },
  { id: "golsPro", label: "Gols Pró" },
  { id: "cartoes", label: "Menos Cartões" },
] as const;

type GruposMataMataSettingsFormProps = {
  form: UseFormReturn<GruposMataMataChampionshipSettings>;
  onSubmit: (values: GruposMataMataChampionshipSettings) => void;
  onCancel: () => void;
};

export default function GruposMataMataSettingsForm({ form, onSubmit, onCancel }: GruposMataMataSettingsFormProps) {
    
    const { control, setValue } = form;
    const totalTeams = useWatch({ control, name: 'totalTeams' });
    const [competitions, setCompetitions] = useState<CompetitionData[]>([]);

    useEffect(() => {
        dbManager.getCompetitions().then(setCompetitions);
    }, []);

    useEffect(() => {
        let groups = 0;
        if (totalTeams >= 32) groups = 8;
        else if (totalTeams >= 16) groups = 4;
        else if (totalTeams >= 8) groups = 2;
        else if (totalTeams >= 4) groups = 1;
        setValue('totalGroups', groups);
    }, [totalTeams, setValue]);
    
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
        <DialogTitle>Configurar Campeonato: Grupos + Mata-Mata</DialogTitle>
        <DialogDescription>
          Preencha as informações abaixo para criar seu campeonato. Campos com * são obrigatórios.
        </DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 overflow-y-auto pr-4">
            {/* Seção Geral */}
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
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                 <FormField
                    control={control}
                    name="totalTeams"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Total de Equipes *</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={String(field.value)}>
                        <FormControl>
                            <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                           {[4, 8, 16, 32].map(num => (
                             <SelectItem key={num} value={String(num)}>{num} equipes</SelectItem>
                           ))}
                        </SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                 <FormField
                    control={control}
                    name="totalGroups"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Total de Grupos</FormLabel>
                        <FormControl>
                          <Input type="text" disabled {...field} value={`${field.value} ${field.value > 1 ? 'grupos' : 'grupo'}`} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                 <FormField
                    control={control}
                    name="qualifiedPerGroup"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Classificados por Grupo *</FormLabel>
                         <Select onValueChange={field.onChange} defaultValue={String(field.value)}>
                        <FormControl>
                            <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                           {[1, 2, 3, 4].map(num => (
                             <SelectItem key={num} value={String(num)}>{num} classificado(s)</SelectItem>
                           ))}
                        </SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                    )}
                />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={control}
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
                control={control}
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
            
            <Separator />
            <h3 className="text-lg font-medium">Fase de Grupos</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <FormField
                    control={control}
                    name="groupStageGames"
                    render={({ field }) => (
                    <FormItem className="space-y-3">
                        <FormLabel>Jogos (Fase de Grupos) *</FormLabel>
                        <FormControl>
                        <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex flex-col space-y-1">
                            <FormItem className="flex items-center space-x-3 space-y-0"><FormControl><RadioGroupItem value="ida" /></FormControl><FormLabel className="font-normal">Somente Ida</FormLabel></FormItem>
                            <FormItem className="flex items-center space-x-3 space-y-0"><FormControl><RadioGroupItem value="ida-e-volta" /></FormControl><FormLabel className="font-normal">Ida e Volta</FormLabel></FormItem>
                        </RadioGroup>
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={control}
                    name="groupStageTiebreakers"
                    render={() => (
                    <FormItem>
                        <div className="mb-4">
                        <FormLabel>Critérios de Desempate *</FormLabel>
                        <Fd>Selecione e ordene. A ordem define a prioridade.</Fd>
                        </div>
                        {tiebreakerCriteria.map((item) => (
                        <FormField
                            key={item.id}
                            control={control}
                            name="groupStageTiebreakers"
                            render={({ field }) => (
                                <FormItem key={item.id} className="flex flex-row items-start space-x-3 space-y-0 mb-2">
                                <FormControl>
                                    <Checkbox
                                    checked={field.value?.includes(item.id)}
                                    onCheckedChange={(checked) => (
                                        checked
                                        ? field.onChange([...field.value, item.id])
                                        : field.onChange(field.value?.filter(value => value !== item.id))
                                    )}
                                    />
                                </FormControl>
                                <FormLabel className="font-normal">{item.label}</FormLabel>
                                </FormItem>
                            )}
                        />
                        ))}
                        <FormMessage />
                    </FormItem>
                    )}
                />
            </div>
            
            <Separator />
            <h3 className="text-lg font-medium">Fase de Mata-Mata</h3>

            <FormField
                control={control}
                name="knockoutStageBrackets"
                render={({ field }) => (
                <FormItem>
                    <FormLabel>Chaveamento (Mata-Mata) *</FormLabel>
                     <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                        <SelectTrigger><SelectValue placeholder="Selecione o tipo de chaveamento" /></SelectTrigger>
                    </FormControl>
                    <SelectContent>
                        <SelectItem value="aleatorio">Aleatório (Sorteio puro entre classificados)</SelectItem>
                        <SelectItem value="melhor-pior-2">Melhor vs Pior Classificado [Classificação Geral]</SelectItem>
                    </SelectContent>
                    </Select>
                    <FormMessage />
                </FormItem>
                )}
            />

             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                    control={control}
                    name="knockoutStageGames"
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
                 <FormField
                    control={control}
                    name="knockoutStageTiebreakers"
                    render={({ field }) => (
                    <FormItem className="space-y-3">
                        <FormLabel>Critério de Gols Fora *</FormLabel>
                         <Fd>(Apenas para jogos de ida e volta)</Fd>
                        <FormControl>
                        <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex flex-col space-y-1">
                            <FormItem className="flex items-center space-x-3 space-y-0"><FormControl><RadioGroupItem value="sim" /></FormControl><FormLabel className="font-normal">Sim</FormLabel></FormItem>
                            <FormItem className="flex items-center space-x-3 space-y-0"><FormControl><RadioGroupItem value="nao" /></FormControl><FormLabel className="font-normal">Não</FormLabel></FormItem>
                        </RadioGroup>
                        </FormControl>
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
