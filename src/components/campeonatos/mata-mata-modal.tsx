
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
import MataMataSettingsForm from "./mata-mata-settings-form";
import DrawBracketsForm from "./draw-brackets-form";
import { useChampionships } from "@/context/championships-context";
import type { Player, Championship, ChampionshipSettings, TeamDataWithGroup } from "@/hooks/use-championships-manager";
import type { TeamData } from "./pontos-corridos-modal";
import CreateTeamsForm from "./create-teams-form";


const createMataMataSettingsSchema = (existingChampionships: Pick<Championship, 'settings'>[]) => z.object({
  type: z.literal("mata-mata"),
  baseCompetitionName: z.string().min(1, "A competição base é obrigatória."),
  season: z.string().min(1, "A temporada é obrigatória."),
  name: z.string().optional(), // Será gerado automaticamente
  logoUrl: z.string().optional(),
  totalTeams: z.enum(["4", "8", "16", "32"], {
    required_error: "Você deve selecionar o total de equipes.",
  }),
  knockoutGames: z.enum(["ida", "ida-e-volta"], {
    required_error: "Você precisa selecionar o tipo de jogo.",
  }),
  awayGoals: z.boolean().default(false),
  startDate: z.date().optional(),
  endDate: z.date().optional(),
});

export type MataMataChampionshipSettings = z.infer<ReturnType<typeof createMataMataSettingsSchema>>;

type MataMataModalProps = {
  children: React.ReactNode;
};

export default function MataMataModal({ children }: MataMataModalProps) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [championshipSettings, setChampionshipSettings] = useState<MataMataChampionshipSettings | null>(null);
  const [teams, setTeams] = useState<TeamDataWithGroup[]>([]);
  const [playersByTeam, setPlayersByTeam] = useState<Record<string, Player[]>>({});
  const { toast } = useToast();
  const { championships, addChampionship, participants } = useChampionships();
  const router = useRouter();
  
  const mataMataSettingsSchema = createMataMataSettingsSchema(championships);

  const form = useForm<MataMataChampionshipSettings>({
    resolver: zodResolver(mataMataSettingsSchema),
    defaultValues: {
        type: "mata-mata",
        baseCompetitionName: "",
        season: "#1",
        name: "",
        awayGoals: false,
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

  function onSettingsSubmit(values: MataMataChampionshipSettings) {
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
  
  const handleGenerateChampionship = async (initialPairings: { teamA: TeamData, teamB: TeamData }[]) => {
      if (!championshipSettings) {
        toast({ title: "Erro", description: "Configurações do campeonato não encontradas.", variant: "destructive" });
        return;
      }
      
      const newChampionshipId = await addChampionship({
          settings: championshipSettings as ChampionshipSettings,
          teams: teams,
          players: playersByTeam,
          initialPairings,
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
            <MataMataSettingsForm 
                form={form} 
                onSubmit={onSettingsSubmit} 
                onCancel={handleCancel}
            />
        )}
        {step === 2 && championshipSettings && (
             <CreateTeamsForm 
                settings={{...championshipSettings, totalTeams: parseInt(championshipSettings.totalTeams)}} 
                participants={participants}
                onBack={() => setStep(1)}
                onCancel={handleCancel}
                onFinish={onTeamsAndPlayersSubmit}
            />
        )}
        {step === 3 && championshipSettings && teams.length > 0 && (
            <DrawBracketsForm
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
