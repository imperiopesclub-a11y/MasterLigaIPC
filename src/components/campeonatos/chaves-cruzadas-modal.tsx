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
import ChavesCruzadasSettingsForm from "./chaves-cruzadas-settings-form";
import { useChampionships } from "@/context/championships-context";
import type { Player, Championship, ChampionshipSettings, TeamDataWithGroup } from "@/hooks/use-championships-manager";
import CreateTeamsForm from "./create-teams-form";

const createChavesCruzadasSettingsSchema = (existingChampionships: Pick<Championship, 'settings'>[]) => z.object({
  type: z.literal("chaves-cruzadas"),
  baseCompetitionName: z.string().min(1, "A competição base é obrigatória."),
  season: z.string().min(1, "A temporada é obrigatória."),
  name: z.string().optional(), // Será gerado automaticamente
  logoUrl: z.string().optional(),
  totalTeams: z.coerce.number()
    .refine(val => [4, 8, 16, 32].includes(val), "Selecione um número válido de equipes."),
  totalGroups: z.literal(2),
  qualifiedPerGroup: z.coerce.number().min(1, "Deve classificar pelo menos 1 por grupo."),
  groupStageGames: z.enum(["ida", "ida-e-volta"]),
  groupStageTiebreakers: z.array(z.string()).min(1, "Selecione ao menos um critério."),
  knockoutStageGames: z.enum(["ida", "ida-e-volta"]),
  knockoutStageTiebreakers: z.enum(["sim", "nao"]),
  knockoutStageBrackets: z.enum(["aleatorio", "melhor-pior-2"]),
  startDate: z.date().optional(),
  endDate: z.date().optional(),
});

export type ChavesCruzadasChampionshipSettings = z.infer<ReturnType<typeof createChavesCruzadasSettingsSchema>>;

type ChavesCruzadasModalProps = {
  children: React.ReactNode;
};

export default function ChavesCruzadasModal({ children }: ChavesCruzadasModalProps) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [championshipSettings, setChampionshipSettings] = useState<ChavesCruzadasChampionshipSettings | null>(null);
  const [teams, setTeams] = useState<TeamDataWithGroup[]>([]);
  const [playersByTeam, setPlayersByTeam] = useState<Record<string, Player[]>>({});
  const { toast } = useToast();
  const { championships, addChampionship, participants } = useChampionships();
  const router = useRouter();
  
  const formSchema = createChavesCruzadasSettingsSchema(championships);

  const form = useForm<ChavesCruzadasChampionshipSettings>({
    resolver: zodResolver(formSchema),
    defaultValues: {
        type: "chaves-cruzadas",
        baseCompetitionName: "",
        season: "#1",
        name: "",
        totalTeams: 8,
        totalGroups: 2,
        qualifiedPerGroup: 2,
        groupStageGames: 'ida',
        groupStageTiebreakers: ["confrontoDireto", "saldoDeGols", "golsPro"],
        knockoutStageGames: 'ida',
        knockoutStageTiebreakers: 'sim',
        knockoutStageBrackets: 'melhor-pior-2',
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

  function onSettingsSubmit(values: ChavesCruzadasChampionshipSettings) {
    const finalValues = { ...values, name: `${values.baseCompetitionName} - Temporada ${values.season}` };
    setChampionshipSettings(finalValues);
    setStep(2);
  }

  const onTeamsAndPlayersSubmit = (data: { teams: TeamDataWithGroup[], players: Record<string, Player[]> }) => {
    setTeams(data.teams);
    setPlayersByTeam(data.players);
    setStep(3);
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
            <ChavesCruzadasSettingsForm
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
                settings={{...championshipSettings, totalGroups: 2}}
                onBack={() => setStep(2)}
                onCancel={handleCancel}
                onFinish={handleGenerateChampionship}
            />
        )}
      </DialogContent>
    </Dialog>
  );
}
