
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
import TorneioExtraSettingsForm from "./torneio-extra-settings-form";
import CreateTeamsForm from "./create-teams-form"; 
import { useChampionships } from "@/context/championships-context";
import type { Player, Championship, ChampionshipSettings, TeamDataWithGroup } from "@/hooks/use-championships-manager";
import DrawPotsForm from "./draw-pots-form";

const createTorneioExtraSettingsSchema = (existingChampionships: Pick<Championship, 'settings'>[]) => z.object({
  type: z.literal("torneio-extra"),
  name: z.string().optional(),
  logoUrl: z.string().url().optional().or(z.literal('')),
  baseCompetitionName: z.string().min(1, "A competição base é obrigatória."),
  season: z.string().min(1, "A temporada é obrigatória."),
  totalTeams: z.literal(32),
  fase1Tiebreakers: z.array(z.string()).min(1, "Selecione ao menos um critério."),
  fase1Games: z.literal("ida"),
  fase2Tiebreaker: z.literal("aggregate"),
  fase2Games: z.literal("ida-e-volta"),
  fase3Tiebreaker: z.literal("aggregate"),
  fase3Games: z.literal("ida-e-volta"),
  startDate: z.date().optional(),
  endDate: z.date().optional(),
});

export type TorneioExtraChampionshipSettings = z.infer<ReturnType<typeof createTorneioExtraSettingsSchema>>;

type TorneioExtraModalProps = {
  children: React.ReactNode;
};

export default function TorneioExtraModal({ children }: TorneioExtraModalProps) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [championshipSettings, setChampionshipSettings] = useState<TorneioExtraChampionshipSettings | null>(null);
  const [teams, setTeams] = useState<TeamDataWithGroup[]>([]);
  const [playersByTeam, setPlayersByTeam] = useState<Record<string, Player[]>>({});
  
  const { toast } = useToast();
  const { championships, addChampionship, participants } = useChampionships();
  const router = useRouter();
  
  const formSchema = createTorneioExtraSettingsSchema(championships);

  const form = useForm<TorneioExtraChampionshipSettings>({
    resolver: zodResolver(formSchema),
    defaultValues: {
        type: "torneio-extra",
        baseCompetitionName: "",
        season: "#1",
        totalTeams: 32,
        fase1Tiebreakers: ["confrontoDireto", "golsPro", "saldoDeGols", "cartoes"],
        fase1Games: 'ida',
        fase2Tiebreaker: "aggregate",
        fase2Games: "ida-e-volta",
        fase3Tiebreaker: "aggregate",
        fase3Games: "ida-e-volta",
    },
  });
  
  const resetModalState = () => {
    form.reset();
    setStep(1);
    setChampionshipSettings(null);
    setTeams([]);
    setPlayersByTeam({});
  };

  function onSettingsSubmit(values: TorneioExtraChampionshipSettings) {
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
  
  const handleGenerateChampionship = async (teamsWithPots: TeamDataWithGroup[]) => {
      if (!championshipSettings) {
        toast({ title: "Erro", description: "Configurações do campeonato não encontradas.", variant: "destructive" });
        return;
      }
      
      const newChampionshipId = await addChampionship({
          settings: championshipSettings as any,
          teams: teamsWithPots,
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
            <TorneioExtraSettingsForm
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
            <DrawPotsForm
                teams={teams}
                onBack={() => setStep(2)}
                onCancel={handleCancel}
                onFinish={handleGenerateChampionship}
            />
        )}
      </DialogContent>
    </Dialog>
  );
}
