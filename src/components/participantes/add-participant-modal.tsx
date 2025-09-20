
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { User as UserIcon, Gamepad2, Flag, Shield, VenetianMask, Image as ImageIcon, Package } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { useChampionships } from "@/context/championships-context";
import { useUsersManager } from "@/hooks/use-users-manager";
import type { User } from "@/hooks/use-users-manager";
import type { NewParticipantData } from '@/hooks/use-championships-manager';
import { dbManager, type ShieldData, type FlagData, type UniformData, type StadiumData } from "@/lib/idb-manager";
import NextImage from 'next/image';
import { Autocomplete } from "../ui/autocomplete";

const addParticipantSchema = z.object({
  userId: z.string().min(1, "Selecione uma conta de usuário."),
  psnId: z.string().min(3, "O ID/PSN deve ter pelo menos 3 caracteres."),
  country: z.string().min(1, "Selecione o país."),
  teamId: z.string().min(1, "O ID da equipe é obrigatório."),
  teamName: z.string().min(2, "O nome da equipe deve ter pelo menos 2 caracteres."),
  teamAbbreviation: z.string().min(3, "A abreviação deve ter 3 caracteres.").max(3, "A abreviação deve ter 3 caracteres."),
  teamLogoUrl: z.string().url("URL inválida.").or(z.literal("")),
  uniformHomeUrl: z.string().url("URL inválida ou vazia").optional().or(z.literal('')),
  uniformAwayUrl: z.string().url("URL inválida ou vazia").optional().or(z.literal('')),
  uniformThirdUrl: z.string().url("URL inválida ou vazia").optional().or(z.literal('')),
  stadiumName: z.string().optional(),
  stadiumCapacity: z.number().optional(),
  stadiumImageUrl: z.string().url("URL inválida ou vazia").optional().or(z.literal('')),
  packId: z.string().min(1, "Selecione um elenco base para a equipe."),
});

type AddParticipantFormData = z.infer<typeof addParticipantSchema>;


type AddParticipantModalProps = {
  onSave: (data: NewParticipantData) => void;
  children: React.ReactNode;
};

export default function AddParticipantModal({ onSave, children }: AddParticipantModalProps) {
  const [open, setOpen] = React.useState(false);
  const { users: allUsers, updateUser } = useUsersManager();
  const { participants, addParticipant, playerPacks } = useChampionships();
  
  const [shields, setShields] = React.useState<ShieldData[]>([]);
  const [flags, setFlags] = React.useState<FlagData[]>([]);
  const [uniforms, setUniforms] = React.useState<UniformData[]>([]);
  const [stadiums, setStadiums] = React.useState<StadiumData[]>([]);


  React.useEffect(() => {
    if(open) {
      dbManager.getShields().then(setShields);
      dbManager.getFlags().then(setFlags);
      dbManager.getUniforms().then(setUniforms);
      dbManager.getStadiums().then(setStadiums);
    }
  }, [open]);
  
  const availableUsers = React.useMemo(() => {
    const participantUserIds = new Set(participants.map(p => p.id));
    return allUsers.filter(u => !participantUserIds.has(u.id));
  }, [allUsers, participants]);
  
    const availablePacks = React.useMemo(() => {
        const usedPackIds = new Set(participants.map(p => p.teamsInfo[0]?.team.packId).filter(Boolean));
        const extractNumber = (name: string) => {
            const match = name.match(/\d+$/);
            return match ? parseInt(match[0], 10) : Infinity;
        };
        
        return playerPacks
            .filter(p => !p.isDraft && (!usedPackIds.has(p.id)))
            .sort((a, b) => extractNumber(a.name) - extractNumber(b.name));
    }, [playerPacks, participants]);


  const form = useForm<AddParticipantFormData>({
    resolver: zodResolver(addParticipantSchema),
    defaultValues: {
        userId: "",
        psnId: "",
        country: "Brasil",
        teamId: "",
        teamName: "",
        teamAbbreviation: "",
        teamLogoUrl: "",
        packId: "",
        uniformHomeUrl: "",
        uniformAwayUrl: "",
        uniformThirdUrl: "",
        stadiumName: "",
        stadiumCapacity: 0,
        stadiumImageUrl: "",
    },
  });
  
  const logoUrlPreview = form.watch("teamLogoUrl");
  const selectedCountryName = form.watch("country");
  const selectedTeamName = form.watch("teamName");
  const selectedUserId = form.watch("userId");

  React.useEffect(() => {
    if (selectedUserId) {
        const user = allUsers.find(u => u.id === selectedUserId);
        if (user && user.username) {
            form.setValue("psnId", user.username);
        }
    }
  }, [selectedUserId, allUsers, form]);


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
    }
  }

  const onSubmit = (values: AddParticipantFormData) => {
    const selectedUser = allUsers.find(u => u.id === values.userId);
    if(!selectedUser) return;
    
    // Ensure the user status is set to 'active'
    if (selectedUser.status === 'pending') {
      updateUser({...selectedUser, status: 'active'});
    }

    const dataToSave: NewParticipantData = {
        user: { ...selectedUser, status: 'active' }, // Ensure user is marked as active
        psnId: values.psnId,
        country: values.country,
        teamId: values.teamId,
        teamName: values.teamName,
        teamAbbreviation: values.teamAbbreviation,
        teamLogoUrl: values.teamLogoUrl,
        packId: values.packId,
        status: 'Ativo',
        uniformHomeUrl: values.uniformHomeUrl,
        uniformAwayUrl: values.uniformAwayUrl,
        uniformThirdUrl: values.uniformThirdUrl,
        stadiumName: values.stadiumName,
        stadiumCapacity: values.stadiumCapacity,
        stadiumImageUrl: values.stadiumImageUrl,
    };
    onSave(dataToSave);
    form.reset();
    setOpen(false);
  };
  
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Cadastrar Novo Manager</DialogTitle>
          <DialogDescription>
            Vincule um perfil de manager a uma conta de usuário existente e configure sua equipe inicial.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <h4 className="font-semibold text-sm">Dados do Manager</h4>
             <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="userId" render={({ field }) => (<FormItem><FormLabel><UserIcon className="inline-block mr-2 h-4 w-4"/>Conta de Usuário</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Selecione um usuário..."/></SelectTrigger></FormControl><SelectContent>{availableUsers.map(user => <SelectItem key={user.id} value={user.id}>{user.username} ({user.status})</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} />
                <FormField control={form.control} name="psnId" render={({ field }) => (<FormItem><FormLabel><Gamepad2 className="inline-block mr-2 h-4 w-4"/>PSN ID</FormLabel><FormControl><Input placeholder="Preenchido ao selecionar usuário" {...field} /></FormControl><FormMessage /></FormItem>)} />
            </div>

            <Separator className="my-6"/>

            <h4 className="font-semibold text-sm">Dados da Equipe Inicial</h4>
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
             <FormField
              control={form.control}
              name="teamLogoUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <ImageIcon className="inline-block mr-2 h-4 w-4" />
                    URL da Logo (Automático)
                  </FormLabel>
                  <FormControl>
                    <Input placeholder="URL preenchida ao selecionar a equipe" {...field} disabled />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <div className="flex items-start justify-between">
                <FormField control={form.control} name="country" render={({ field }) => (<FormItem className="flex-1"><FormLabel><Flag className="inline-block mr-2 h-4 w-4"/>País da Equipe</FormLabel><Autocomplete options={flagOptions} value={field.value ? {label: field.value, value: field.value} : undefined} inputValue={field.value} onInputChange={(text) => field.onChange(text)} onValueChange={(option) => form.setValue("country", option.value)} placeholder="Selecione um país..."/><FormMessage /></FormItem>)} />
                {selectedCountry && (
                    <div className="ml-4 text-center">
                        <FormLabel>Prévia</FormLabel>
                         <NextImage src={`https://sortitoutsi.b-cdn.net/uploads/flags/${selectedCountry.id}.png`} alt="Bandeira" width={56} height={37} className="border object-contain mt-2"/>
                    </div>
                )}
            </div>
             <FormField
                control={form.control}
                name="packId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel><Package className="inline-block mr-2 h-4 w-4"/>Elenco Base</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o elenco inicial..." />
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
            
            <DialogFooter className="pt-4">
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Cancelar
                </Button>
              </DialogClose>
              <Button type="submit">Cadastrar Manager</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
