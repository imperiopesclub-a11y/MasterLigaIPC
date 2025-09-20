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
import ChampionshipSettingsForm from "./pontos-corridos-settings-form";
import { useChampionships } from "@/context/championships-context";
import type { Player, Championship, ChampionshipSettings, TeamDataWithGroup } from "@/hooks/use-championships-manager";
import CreateTeamsForm from "./create-teams-form";


const teamSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, "O nome da equipe deve ter pelo menos 2 caracteres."),
  abbreviation: z.string().min(3, "A abreviação deve ter 3 caracteres.").max(3, "A abreviação deve ter 3 caracteres."),
  manager: z.string().min(2, "O nome do manager deve ter pelo menos 2 caracteres."),
  psnId: z.string().min(3, "O ID/PSN deve ter pelo menos 3 caracteres."),
  country: z.string().min(1, "Selecione o país."),
  logoUrl: z.string().url("URL inválida.").or(z.literal("")),
});
export type TeamData = z.infer<typeof teamSchema>;

const createPontosCorridosSchema = (existingChampionships: Pick<Championship, 'settings'>[]) => z.object({
  type: z.literal("pontos-corridos"),
  baseCompetitionName: z.string().min(1, "A competição base é obrigatória."),
  season: z.string().min(1, "A temporada é obrigatória."),
  name: z.string().optional(), // Será gerado automaticamente
  logoUrl: z.string().optional(),
  totalTeams: z.coerce.number().min(4, "O mínimo de equipes é 4."),
  accessZone: z.coerce.number().min(1, "A zona de acesso é obrigatória."),
  relegationZone: z.coerce.number().min(1, "A zona de rebaixamento é obrigatória."),
  tiebreakers: z.array(z.string()).refine((value) => value.some((item) => item), {
    message: "Você deve selecionar pelo menos um critério de desempate.",
  }),
  rounds: z.enum(["ida", "ida-e-volta"], {
    required_error: "Você precisa selecionar o tipo de turno.",
  }),
  startDate: z.date().optional(),
  endDate: z.date().optional(),
});

export type PontosCorridosChampionshipSettings = z.infer<ReturnType<typeof createPontosCorridosSchema>>;


type PontosCorridosModalProps = {
  children: React.ReactNode;
};

export default function PontosCorridosModal({ children }: PontosCorridosModalProps) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [championshipSettings, setChampionshipSettings] = useState<PontosCorridosChampionshipSettings | null>(null);
  const { toast } = useToast();
  const { championships, addChampionship, participants } = useChampionships();
  const router = useRouter();

  const formSchema = createPontosCorridosSchema(championships);

  const form = useForm<PontosCorridosChampionshipSettings>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      type: "pontos-corridos",
      baseCompetitionName: "",
      season: "#1",
      name: "",
      totalTeams: 4,
      accessZone: 1,
      relegationZone: 1,
      tiebreakers: ["confrontoDireto", "saldoDeGols", "golsPro"],
    },
    context: { championships }
  });
  
  const resetModalState = () => {
    form.reset();
    setStep(1);
    setChampionshipSettings(null);
  };

  function onSettingsSubmit(values: PontosCorridosChampionshipSettings) {
    // Gera o nome final aqui
    const finalValues = { ...values, name: `${values.baseCompetitionName} - Temporada ${values.season}` };
    setChampionshipSettings(finalValues);
    setStep(2);
  }

  const handleCancel = () => {
    setOpen(false);
    setTimeout(() => {
        resetModalState();
    }, 300);
  };
  
  const handleGenerateChampionship = async (data: { teams: TeamDataWithGroup[], players: Record<string, Player[]> }) => {
      if (!championshipSettings) {
        toast({ title: "Erro", description: "Configurações do campeonato não encontradas.", variant: "destructive" });
        return;
      }
      
      const newChampionshipId = await addChampionship({
          settings: championshipSettings as ChampionshipSettings,
          teams: data.teams,
          players: data.players,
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
            <ChampionshipSettingsForm 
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
                onFinish={handleGenerateChampionship}
            />
        )}
      </DialogContent>
    </Dialog>
  );
}
