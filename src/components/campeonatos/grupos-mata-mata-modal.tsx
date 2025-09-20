"use client";

import { useState } from "react";
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
import DrawGroupsForm from "./draw-groups-form";
import GruposMataMataSettingsForm from "./grupos-mata-mata-settings-form";
import { useChampionships } from "@/context/championships-context";
import type { Player, Championship, ChampionshipSettings, TeamDataWithGroup } from "@/hooks/use-championships-manager";
import CreateTeamsForm from "./create-teams-form";

const createGruposMataMataSettingsSchema = (existingChampionships: Pick<Championship, 'settings'>[]) => z.object({
  type: z.literal("grupos-mata-mata"),
  baseCompetitionName: z.string().min(1, "A competição base é obrigatória."),
  season: z.string().min(1, "A temporada é obrigatória."),
  name: z.string().optional(), // Será gerado automaticamente
  logoUrl: z.string().optional(),
  totalTeams: z.coerce.number()
    .min(4, "Mínimo de 4 equipes")
    .max(32, "Máximo de 32 equipes")
    .refine(val => val % 2 === 0, "O número de equipes deve ser par."),
  totalGroups: z.coerce.number(),
  qualifiedPerGroup: z.coerce.number().min(1, "Deve classificar pelo menos 1 por grupo."),
  groupStageGames: z.enum(["ida", "ida-e-volta"]),
  groupStageTiebreakers: z.array(z.string()).min(1, "Selecione ao menos um critério."),
  knockoutStageBrackets: z.enum(["aleatorio", "melhor-pior-2"]),
  knockoutStageGames: z.enum(["ida", "ida-e-volta"]),
  knockoutStageTiebreakers: z.enum(["sim", "nao"]),
  finalGame: z.enum(["ida", "ida-e-volta"]), // This will be set to 'ida' by default and not shown
  startDate: z.date().optional(),
  endDate: z.date().optional(),
});

export type GruposMataMataChampionshipSettings = z.infer<ReturnType<typeof createGruposMataMataSettingsSchema>>;

type GruposMataMataModalProps = {
  children: React.ReactNode;
};

export default function GruposMataMataModal({ children }: GruposMataMataModalProps) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [championshipSettings, setChampionshipSettings] = useState<GruposMataMataChampionshipSettings | null>(null);
  const [teams, setTeams] = useState<TeamDataWithGroup[]>([]);
  const [playersByTeam, setPlayersByTeam] = useState<Record<string, Player[]>>({});
  const { toast } = useToast();
  const { championships, addChampionship, participants } = useChampionships();
  const router = useRouter();
  
  const formSchema = createGruposMataMataSettingsSchema(championships);

  const form = useForm<GruposMataMataChampionshipSettings>({
    resolver: zodResolver(formSchema),
    defaultValues: {
        type: "grupos-mata-mata",
        baseCompetitionName: "",
        season: "#1",
        name: "",
        totalTeams: 8,
        totalGroups: 2,
        qualifiedPerGroup: 2,
        groupStageGames: 'ida',
        groupStageTiebreakers: ["confrontoDireto", "saldoDeGols", "golsPro"],
        knockoutStageBrackets: 'aleatorio',
        knockoutStageGames: 'ida',
        finalGame: 'ida', // Final is always single leg
        knockoutStageTiebreakers: 'sim',
    },
    context: { championships }
  });
  
  const resetModalState = () => {
    form.reset();
    setStep(1);
    setChampionshipSettings(null);
    setTeams([]);
    setPlayersByTeam({});
  };

  function onSettingsSubmit(values: GruposMataMataChampionshipSettings) {
    const finalValues = { ...values, name: `${values.baseCompetitionName} - Temporada ${values.season}` };
    setChampionshipSettings(finalValues);
    setStep(2);
  }

  const onTeamsAndPlayersSubmit = (data: { teams: TeamDataWithGroup[], players: Record<string, Player[]> }) => {
    setTeams(data.teams);
    setPlayersByTeam(data.players);
    if (championshipSettings?.totalGroups === 1) {
        const teamsWithSingleGroup = data.teams.map(team => ({
            ...team,
            group: 'Grupo A'
        }));
        handleGenerateChampionship(teamsWithSingleGroup);
    } else {
        setStep(3);
    }
  };

  const handleCancel = () => {
    setOpen(false);
    setTimeout(() => {
        resetModalState();
    }, 300);
  };
  
  const handleGenerateChampionship = async (teamsWithGroups: TeamDataWithGroup[]) => {
      if (!championshipSettings) {
        toast({ title: "Erro", description: "Configurações do campeonato não encontradas.", variant: "destructive" });
        return;
      }
      
      const newChampionshipId = await addChampionship({
          settings: championshipSettings as ChampionshipSettings,
          teams: teamsWithGroups,
          players: playersByTeam,
      });

      toast({
          title: "Campeonato Gerado!",
          description: `O campeonato "${championshipSettings?.name}" foi gerado com sucesso.`,
      });

      handleCancel();
      router.push(`/campeonatos/${newChampionshipId}`);
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
        if (!isOpen) {
            handleCancel();
        } else {
            setOpen(true);
        }
    }}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-6xl max-h-[90vh] flex flex-col">
        {step === 1 && (
            <GruposMataMataSettingsForm
                form={form} 
                onSubmit={onSettingsSubmit} 
                onCancel={handleCancel}
            />
        )}
        {step === 2 && championshipSettings && (
             <CreateTeamsForm 
                settings={championshipSettings} 
                participants={participants}
                onBack={() => setStep(1)}
                onCancel={handleCancel}
                onFinish={onTeamsAndPlayersSubmit}
            />
        )}
        {step === 3 && championshipSettings && teams.length > 0 && (
            <DrawGroupsForm
                teams={teams}
                settings={championshipSettings}
                onBack={() => setStep(2)}
                onCancel={handleCancel}
                onFinish={handleGenerateChampionship}
            />
        )}
      </DialogContent>
    </Dialog>
  );
}
