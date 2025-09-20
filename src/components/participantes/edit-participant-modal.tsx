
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { User, Gamepad2, Flag, Shield, VenetianMask, Image as ImageIcon, Shirt, Activity, Landmark, Hash, Package } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import type { Participant, Player } from '@/hooks/use-championships-manager';
import { dbManager, type ShieldData, type FlagData, type UniformData, type StadiumData } from "@/lib/idb-manager";
import NextImage from 'next/image';
import { Autocomplete } from "../ui/autocomplete";
import { ScrollArea } from "../ui/scroll-area";
import { useLeagueSettings } from "@/hooks/use-league-settings";
import { useChampionships } from "@/context/championships-context";


const editParticipantSchema = z.object({
  manager: z.string().min(2, "O nome do manager é obrigatório."),
  psnId: z.string().min(3, "O ID/PSN deve ter pelo menos 3 caracteres."),
  country: z.string().min(1, "Selecione o país."),
  status: z.enum(['Ativo', 'Inativo']),
  teamId: z.string().optional(),
  teamName: z.string().min(2, "O nome da equipe deve ter pelo menos 2 caracteres."),
  teamAbbreviation: z.string().min(3, "A abreviação deve ter 3 caracteres.").max(3, "A abreviação deve ter 3 caracteres."),
  teamLogoUrl: z.string().url("URL inválida.").or(z.literal("")),
  uniformHomeUrl: z.string().url("URL inválida ou vazia").optional().or(z.literal('')),
  uniformAwayUrl: z.string().url("URL inválida ou vazia").optional().or(z.literal('')),
  uniformThirdUrl: z.string().url("URL inválida ou vazia").optional().or(z.literal('')),
  stadiumName: z.string().optional(),
  stadiumCapacity: z.number().optional(),
  stadiumImageUrl: z.string().url("URL inválida ou vazia").optional().or(z.literal('')),
  packId: z.string().optional(),
});

type EditParticipantFormData = z.infer<typeof editParticipantSchema>;

type EditParticipantModalProps = {
  participant: Participant;
  onSave: (data: Participant) => void;
  children: React.ReactNode;
};

export default function EditParticipantModal({ participant, onSave, children }: EditParticipantModalProps) {
  const [open, setOpen] = React.useState(false);
  const [shields, setShields] = React.useState<ShieldData[]>([]);
  const [flags, setFlags] = React.useState<FlagData[]>([]);
  const [uniforms, setUniforms] = React.useState<UniformData[]>([]);
  const [stadiums, setStadiums] = React.useState<StadiumData[]>([]);
  
  const { settings: leagueSettings } = useLeagueSettings();
  const { playerPacks, participants: allParticipants } = useChampionships();

  const team = participant.teamsInfo[0]?.team;

  const form = useForm<EditParticipantFormData>({
    resolver: zodResolver(editParticipantSchema),
    defaultValues: {
      manager: participant.manager,
      psnId: participant.psnId,
      country: participant.country,
      status: participant.status,
      teamId: team?.id || '',
      teamName: team?.name || '',
      teamAbbreviation: team?.abbreviation || '',
      teamLogoUrl: team?.logoUrl || '',
      uniformHomeUrl: team?.uniformHomeUrl || '',
      uniformAwayUrl: team?.uniformAwayUrl || '',
      uniformThirdUrl: team?.uniformThirdUrl || '',
      stadiumName: team?.stadiumName || '',
      stadiumCapacity: team?.stadiumCapacity || 0,
      stadiumImageUrl: team?.stadiumImageUrl || '',
      packId: team?.packId || '',
    },
  });
  
  const teamId = form.watch("teamId");

  React.useEffect(() => {
    if (open) {
      dbManager.getShields().then(setShields);
      dbManager.getFlags().then(setFlags);
      dbManager.getUniforms().then(setUniforms);
      dbManager.getStadiums().then(setStadiums);
      form.reset({
        manager: participant.manager,
        psnId: participant.psnId,
        country: participant.country,
        status: participant.status,
        teamId: team?.id || '',
        teamName: team?.name || '',
        teamAbbreviation: team?.abbreviation || '',
        teamLogoUrl: team?.logoUrl || '',
        uniformHomeUrl: team?.uniformHomeUrl || '',
        uniformAwayUrl: team?.uniformAwayUrl || '',
        uniformThirdUrl: team?.uniformThirdUrl || '',
        stadiumName: team?.stadiumName || '',
        stadiumCapacity: team?.stadiumCapacity || 0,
        stadiumImageUrl: team?.stadiumImageUrl || '',
        packId: team?.packId || '',
      });
    }
  }, [open, participant, team, form]);
  
  const logoUrlPreview = form.watch("teamLogoUrl");
  const selectedCountryName = form.watch("country");

  const selectedCountry = React.useMemo(() => {
      return flags.find(f => f.name === selectedCountryName);
  }, [flags, selectedCountryName]);
  
  const shieldOptions = React.useMemo(() => shields.map(s => ({
    value: s.name,
    label: s.name,
    ...s
  })), [shields]);

  const flagOptions = React.useMemo(() => flags.map(f => ({
      value: f.name,
      label: f.name,
      id: f.id,
  })), [flags]);
  
  const availablePacks = React.useMemo(() => {
    const usedPackIds = new Set(allParticipants.map(p => p.teamsInfo[0]?.team.packId).filter(Boolean));
    const currentPackId = team?.packId;
    
    const extractNumber = (name: string) => {
        const match = name.match(/\d+$/);
        return match ? parseInt(match[0], 10) : Infinity;
    };
    
    return playerPacks
        .filter(p => !p.isDraft && (!usedPackIds.has(p.id) || p.id === currentPackId))
        .sort((a,b) => extractNumber(a.name) - extractNumber(b.name));
  }, [playerPacks, allParticipants, team]);

  const onTeamSelect = (option: ShieldData) => {
    form.setValue("teamName", option.name);
    form.setValue("teamId", option.id);
    form.setValue("teamLogoUrl", `https://sortitoutsi.b-cdn.net/uploads/team/${option.id}.png`);
    form.setValue("teamAbbreviation", option.abbreviation || '');
    
    const uniform = uniforms.find(u => u.id === option.id);
    if(uniform) {
        form.setValue("uniformHomeUrl", uniform.uniformHomeUrl || '');
        form.setValue("uniformAwayUrl", uniform.uniformAwayUrl || '');
        form.setValue("uniformThirdUrl", uniform.uniformThirdUrl || '');
    }
    
    const stadium = stadiums.find(s => s.id === option.id);
    if (stadium) {
        form.setValue("stadiumName", stadium.stadiumName);
        form.setValue("stadiumCapacity", stadium.capacity);
        form.setValue("stadiumImageUrl", stadium.imageUrl);
    } else {
        form.setValue("stadiumName", "");
        form.setValue("stadiumCapacity", 0);
        form.setValue("stadiumImageUrl", "");
    }
  }


  const onSubmit = (values: EditParticipantFormData) => {
    
    let updatedPlayers: Player[] | undefined = team?.players;
    if (values.packId && values.packId !== team?.packId) {
        const selectedPack = playerPacks.find(p => p.id === values.packId);
        updatedPlayers = selectedPack ? selectedPack.players.map(p => ({...p, id: crypto.randomUUID()})) : [];
    }

    const updatedParticipant: Participant = {
        ...participant,
        manager: values.manager,
        psnId: values.psnId,
        country: values.country,
        status: values.status,
        teamsInfo: [
            {
                ...participant.teamsInfo[0],
                team: {
                    ...participant.teamsInfo[0].team,
                    id: values.teamId,
                    name: values.teamName,
                    abbreviation: values.teamAbbreviation,
                    logoUrl: values.teamLogoUrl,
                    uniformHomeUrl: values.uniformHomeUrl,
                    uniformAwayUrl: values.uniformAwayUrl,
                    uniformThirdUrl: values.uniformThirdUrl,
                    stadiumName: values.stadiumName,
                    stadiumCapacity: values.stadiumCapacity,
                    stadiumImageUrl: values.stadiumImageUrl,
                    packId: values.packId,
                    players: updatedPlayers,
                }
            }
        ]
    };
    onSave(updatedParticipant);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Editar Manager: {participant.manager}</DialogTitle>
          <DialogDescription>
            Altere as informações do manager e da sua equipe.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
            <ScrollArea className="max-h-[70vh] pr-6">
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                <h4 className="font-semibold">Dados do Manager</h4>
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="manager" render={({ field }) => (<FormItem><FormLabel><User className="inline-block mr-2 h-4 w-4"/>Nome</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                  <FormField control={form.control} name="psnId" render={({ field }) => (<FormItem><FormLabel><Gamepad2 className="inline-block mr-2 h-4 w-4"/>PSN ID</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                </div>
                <FormField control={form.control} name="status" render={({ field }) => (<FormItem><FormLabel><Activity className="inline-block mr-2 h-4 w-4"/>Status</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent><SelectItem value="Ativo">Ativo</SelectItem><SelectItem value="Inativo">Inativo</SelectItem></SelectContent></Select><FormMessage /></FormItem>)} />

                <Separator className="my-6"/>
                <h4 className="font-semibold">Dados da Equipe</h4>

                <div className="flex items-start justify-between">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
                        <FormField
                          control={form.control}
                          name="teamName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel><Shield className="inline-block mr-2 h-4 w-4" />Nome da Equipe</FormLabel>
                              <Autocomplete
                                options={shieldOptions}
                                value={field.value ? { label: field.value, value: field.value } : undefined}
                                inputValue={field.value}
                                onInputChange={(text) => field.onChange(text)}
                                onValueChange={onTeamSelect}
                                placeholder="Selecione ou digite..."
                              />
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField control={form.control} name="teamAbbreviation" render={({ field }) => (<FormItem><FormLabel><VenetianMask className="inline-block mr-2 h-4 w-4"/>Abreviação</FormLabel><FormControl><Input placeholder="Ex: COR" {...field} maxLength={3} /></FormControl><FormMessage /></FormItem>)} />
                    </div>
                    {logoUrlPreview && (
                        <div className="ml-4 text-center">
                            <FormLabel>Prévia</FormLabel>
                            <NextImage src={logoUrlPreview} alt="Prévia" width={48} height={48} className="object-contain mt-2"/>
                        </div>
                    )}
                </div>
                
                <FormField control={form.control} name="teamId" render={({ field }) => (<FormItem><FormLabel><Hash className="inline-block mr-2 h-4 w-4"/>ID da Equipe</FormLabel><FormControl><Input {...field} disabled /></FormControl><FormMessage /></FormItem>)} />

                <FormField control={form.control} name="teamLogoUrl" render={({ field }) => (<FormItem><FormLabel><ImageIcon className="inline-block mr-2 h-4 w-4" />URL da Logo</FormLabel><FormControl><Input {...field} disabled /></FormControl><FormMessage /></FormItem>)} />
                <FormField control={form.control} name="country" render={({ field }) => (<FormItem><FormLabel><Flag className="inline-block mr-2 h-4 w-4"/>País</FormLabel><Autocomplete options={flagOptions} value={field.value ? {label: field.value, value: field.value} : undefined} inputValue={field.value} onInputChange={(text) => field.onChange(text)} onValueChange={(option) => form.setValue("country", option.value)} placeholder="Selecione um país..."/><FormMessage /></FormItem>)} />

                {leagueSettings.squadSource === 'packs' && (
                    <FormField
                        control={form.control}
                        name="packId"
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel><Package className="inline-block mr-2 h-4 w-4"/>Elenco Base</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                                <SelectTrigger>
                                <SelectValue placeholder="Selecione o elenco da equipe..." />
                                </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                {availablePacks.map(pack => (
                                    <SelectItem key={pack.id} value={pack.id}>{pack.name}</SelectItem>
                                ))}
                            </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                )}

                <Separator className="my-6"/>
                <h4 className="font-semibold flex items-center gap-2"><Shirt/>URLs dos Uniformes</h4>

                <FormField control={form.control} name="uniformHomeUrl" render={({ field }) => (<FormItem><FormLabel>Uniforme Casa (Home)</FormLabel><FormControl><Input placeholder="URL para o uniforme principal" {...field} disabled /></FormControl><FormMessage /></FormItem>)} />
                <FormField control={form.control} name="uniformAwayUrl" render={({ field }) => (<FormItem><FormLabel>Uniforme Fora (Away)</FormLabel><FormControl><Input placeholder="URL para o segundo uniforme" {...field} disabled /></FormControl><FormMessage /></FormItem>)} />
                <FormField control={form.control} name="uniformThirdUrl" render={({ field }) => (<FormItem><FormLabel>Uniforme Alternativo (Third)</FormLabel><FormControl><Input placeholder="URL para o uniforme alternativo" {...field} disabled /></FormControl><FormMessage /></FormItem>)} />
                
                <Separator className="my-6"/>
                <h4 className="font-semibold flex items-center gap-2"><Landmark/>Dados do Estádio</h4>

                <FormField control={form.control} name="stadiumName" render={({ field }) => (<FormItem><FormLabel>Nome do Estádio</FormLabel><FormControl><Input placeholder="Nome do estádio" {...field} disabled /></FormControl><FormMessage /></FormItem>)} />
                <FormField control={form.control} name="stadiumCapacity" render={({ field }) => (<FormItem><FormLabel>Capacidade</FormLabel><FormControl><Input type="number" placeholder="Capacidade do estádio" {...field} disabled /></FormControl><FormMessage /></FormItem>)} />
                <FormField control={form.control} name="stadiumImageUrl" render={({ field }) => (<FormItem><FormLabel>URL da Imagem do Estádio</FormLabel><FormControl><Input placeholder="URL da imagem" {...field} disabled /></FormControl><FormMessage /></FormItem>)} />
              
              <DialogFooter className="pt-4 sticky bottom-0 bg-background py-4">
                  <DialogClose asChild><Button type="button" variant="outline">Cancelar</Button></DialogClose>
                  <Button type="submit">Salvar Alterações</Button>
              </DialogFooter>
              </form>
            </ScrollArea>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
