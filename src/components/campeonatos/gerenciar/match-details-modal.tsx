
"use client";

import { useState, useEffect } from "react";
import * as z from "zod";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import type { Match, Player, GoalEvent, AssistEvent, CardEvent, MotmEvent, Championship, MatchInTie, MataMataChampionshipSettings, GruposMataMataChampionshipSettings } from "@/hooks/use-championships-manager";
import type { TeamData } from "../pontos-corridos-modal";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select";
import { Trash2, PlusCircle, Star, Award, ShieldAlert, Disc2, Handshake, Gavel, NotebookPen } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import Image from "next/image";
import { Shield } from 'lucide-react';
import { Slider } from "@/components/ui/slider";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle as AlertTitleDialog, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { PlayerAvatar } from "@/components/player/player-avatar";


type MatchDetailsModalProps = {
  children: React.ReactNode;
  match: Match;
  championship: Championship;
  onResultUpdate: (updatedMatch: Match) => void;
  onApplyWO: (matchId: string, winnerId: string) => void;
  isUserAdmin: boolean;
};

const goalEventSchema = z.object({
  id: z.string(),
  playerId: z.string().min(1, "Selecione um jogador."),
  teamId: z.string(),
});

const assistEventSchema = z.object({
  id: z.string(),
  playerId: z.string().min(1, "Selecione um jogador."),
  teamId: z.string(),
});

const cardEventSchema = z.object({
  id: z.string(),
  playerId: z.string().min(1, "Selecione um jogador."),
  teamId: z.string(),
  color: z.enum(["yellow", "red"]),
  minute: z.coerce.number().min(0).max(120),
});

const motmSchema = z.object({
    playerId: z.string().optional(),
    rating: z.coerce.number().min(0).max(10).optional(),
}).optional();

const playerRatingSchema = z.record(z.coerce.number().min(0).max(10));


const formSchema = z.object({
  scoreA: z.coerce.number().min(0, "O placar deve ser >= 0"),
  scoreB: z.coerce.number().min(0, "O placar deve ser >= 0"),
  penaltyScoreA: z.coerce.number().min(0, "O placar deve ser >= 0").optional(),
  penaltyScoreB: z.coerce.number().min(0, "O placar deve ser >= 0").optional(),
  goals: z.array(goalEventSchema),
  assists: z.array(assistEventSchema),
  cards: z.array(cardEventSchema),
  motm: motmSchema,
  playerRatings: z.object({
      teamA: playerRatingSchema,
      teamB: playerRatingSchema
  }).optional(),
});


export default function MatchDetailsModal({ children, match, championship, onResultUpdate, onApplyWO, isUserAdmin }: MatchDetailsModalProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const { teams, players, settings, matches } = championship;
  const teamA = teams.find(t => t.id === match.teamAId)!;
  const teamB = teams.find(t => t.id === match.teamBId)!;
  const playersA = players[teamA?.id] || [];
  const playersB = players[teamB?.id] || [];
  const allPlayers = [...playersA, ...playersB];

  const [showPenalties, setShowPenalties] = useState(false);
  const [aggregateScore, setAggregateScore] = useState<string | null>(null);

  const safeDetails = match.details || { goals: [], assists: [], cards: [], motm: undefined };

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      scoreA: match.scoreA ?? 0,
      scoreB: match.scoreB ?? 0,
      penaltyScoreA: match.penaltyScoreA ?? '',
      penaltyScoreB: match.penaltyScoreB ?? '',
      goals: safeDetails.goals || [],
      assists: safeDetails.assists || [],
      cards: safeDetails.cards || [],
      motm: safeDetails.motm || { playerId: '', rating: 0 },
      playerRatings: {
          teamA: safeDetails.playerRatings?.[teamA.id] || {},
          teamB: safeDetails.playerRatings?.[teamB.id] || {}
      }
    },
  });

  const { fields: goalFields, append: appendGoal, remove: removeGoal } = useFieldArray({
    control: form.control,
    name: "goals",
  });
  
  const { fields: assistFields, append: appendAssist, remove: removeAssist } = useFieldArray({
    control: form.control,
    name: "assists",
  });

  const { fields: cardFields, append: appendCard, remove: removeCard } = useFieldArray({
    control: form.control,
    name: "cards",
  });

  const mvpPlayerId = form.watch("motm.playerId");
  
  const scoreA = form.watch("scoreA");
  const scoreB = form.watch("scoreB");
  
  const canEdit = !championship.finished || isUserAdmin;

  useEffect(() => {
    // Rule 1: Never show penalties for group stage matches or round-robin championships.
    if (match.group || settings.type === 'pontos-corridos') {
        setShowPenalties(false);
        setAggregateScore(null);
        return;
    }
    
    // At this point, we are only in a knockout stage.
    if (!teamA || !teamB) return;

    let awayGoalsRule = false;
    if (settings.type === 'mata-mata') {
      awayGoalsRule = settings.awayGoals;
    } else if (settings.type === 'grupos-mata-mata' || settings.type === 'chaves-cruzadas') {
      let isFinal = match.round === 2;
      let isKnockoutStage = !isFinal;
      if (isKnockoutStage) {
        awayGoalsRule = settings.knockoutStageGames === 'ida-e-volta' && settings.knockoutStageTiebreakers === 'sim';
      } else { // isFinal
        awayGoalsRule = (settings as any).finalGame === 'ida-e-volta' && settings.knockoutStageTiebreakers === 'sim';
      }
    }


    // --- Single leg match (no tieId or it's a final configured as single leg) ---
    const isSingleLegTie = !match.tieId || !matches.find(m => m.tieId === match.tieId && m.matchInTie === 2);
    if (isSingleLegTie) { 
        setShowPenalties(scoreA === scoreB);
        setAggregateScore(null);
        return;
    }
    
    // --- Two-legged tie ---
    const firstLeg = matches.find(m => m.tieId === match.tieId && m.matchInTie === 1);
    
    // This should not happen if isSingleLegTie is false, but as a safeguard.
    if (!firstLeg) {
         setShowPenalties(scoreA === scoreB);
         setAggregateScore(null);
         return;
    }
    
    // Can't calculate aggregate until first leg is finished
    if (firstLeg.status !== 'finished' && match.id !== firstLeg.id) {
        setAggregateScore("Aguardando 1º jogo");
        setShowPenalties(false);
        return;
    }

    let aggScore1 = 0;
    let aggScore2 = 0;
    let awayGoals1 = 0;
    let awayGoals2 = 0;
    
    // Determine which team is which in the aggregate context
    const team1Id = firstLeg.teamAId;
    const team2Id = firstLeg.teamBId;

    const firstLegScoreTeam1 = firstLeg.scoreA ?? 0;
    const firstLegScoreTeam2 = firstLeg.scoreB ?? 0;
    
    // Scores for the current match being edited
    const currentMatchScoreTeam1 = match.teamAId === team1Id ? scoreA : scoreB;
    const currentMatchScoreTeam2 = match.teamBId === team2Id ? scoreB : scoreA;
    
    // If we're editing the first leg, the second leg scores are from stored data
    const secondLeg = matches.find(m => m.tieId === match.tieId && m.matchInTie === 2)!;
    const secondLegScoreTeam1 = secondLeg.scoreB ?? 0; // Team1 is away in 2nd leg
    const secondLegScoreTeam2 = secondLeg.scoreA ?? 0; // Team2 is home in 2nd leg

    if (match.id === firstLeg.id) {
      aggScore1 = currentMatchScoreTeam1 + secondLegScoreTeam1;
      aggScore2 = currentMatchScoreTeam2 + secondLegScoreTeam2;
      awayGoals1 = secondLegScoreTeam1;
      awayGoals2 = currentMatchScoreTeam1;
    } else { // editing second leg
      aggScore1 = firstLegScoreTeam1 + currentMatchScoreTeam1;
      aggScore2 = firstLegScoreTeam2 + currentMatchScoreTeam2;
      awayGoals1 = currentMatchScoreTeam1;
      awayGoals2 = firstLegScoreTeam2;
    }

    setAggregateScore(`${aggScore1} - ${aggScore2}`);

    // Only show penalties on the second leg.
    if (match.matchInTie !== 2) {
        setShowPenalties(false);
        return;
    }
    
    // Tie-breaking logic for second leg
    if (aggScore1 !== aggScore2) {
        setShowPenalties(false); // Winner on aggregate
        return;
    }
    
    // Aggregate is tied, check away goals if rule applies
    if (awayGoalsRule) {
        if (awayGoals1 !== awayGoals2) {
            setShowPenalties(false); // Winner on away goals
            return;
        }
    }
    
    // If aggregate is tied (and away goals didn't decide it, or rule is off), penalties are needed.
    setShowPenalties(true);

  }, [scoreA, scoreB, match, matches, settings, teamA, teamB, open]); // Added open to re-trigger on modal open

  
  const onSubmit = (values: z.infer<typeof formSchema>) => {
    const updatedMatch: Match = {
        ...match,
        scoreA: values.scoreA,
        scoreB: values.scoreB,
        penaltyScoreA: showPenalties ? values.penaltyScoreA : undefined,
        penaltyScoreB: showPenalties ? values.penaltyScoreB : undefined,
        status: 'finished',
        details: {
            goals: values.goals,
            assists: values.assists,
            cards: values.cards,
            motm: values.motm,
            playerRatings: {
                [teamA.id!]: values.playerRatings?.teamA || {},
                [teamB.id!]: values.playerRatings?.teamB || {}
            }
        }
    };
    onResultUpdate(updatedMatch);
    toast({
        title: "Resultado Salvo!",
        description: "O resultado e os detalhes da partida foram atualizados."
    })
    setOpen(false);
  };

  const handleApplyWO = (winnerId: string) => {
    onApplyWO(match.id, winnerId);
    toast({
      title: "W.O. Aplicado!",
      description: "O resultado foi definido como 1x0 e a partida finalizada.",
    });
    setOpen(false);
  };
  
  if(!teamA || !teamB) return null;

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      setOpen(isOpen);
      if(isOpen) {
        form.reset({
          scoreA: match.scoreA ?? 0,
          scoreB: match.scoreB ?? 0,
          penaltyScoreA: match.penaltyScoreA ?? '',
          penaltyScoreB: match.penaltyScoreB ?? '',
          goals: safeDetails.goals || [],
          assists: safeDetails.assists || [],
          cards: safeDetails.cards || [],
          motm: safeDetails.motm || { playerId: '', rating: 0 },
          playerRatings: {
              teamA: safeDetails.playerRatings?.[teamA.id!] || {},
              teamB: safeDetails.playerRatings?.[teamB.id!] || {}
          }
        });
      }
    }}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Detalhes da Partida</DialogTitle>
          <DialogDescription>
            Registre o placar e outros eventos da partida entre {teamA.name} e {teamB.name}.
            {match.tieId && match.matchInTie && ` (Jogo ${match.matchInTie} de 2)`}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 flex-1 flex flex-col min-h-0">
                <div className="flex-1 overflow-y-auto pr-2 -mr-2">
                    <Tabs defaultValue="placar" className="flex-1 flex flex-col min-h-0">
                    <TabsList className="grid w-full grid-cols-5">
                        <TabsTrigger value="placar"><Disc2 className="mr-2"/>Placar e MVP</TabsTrigger>
                        <TabsTrigger value="notas"><NotebookPen className="mr-2"/>Notas</TabsTrigger>
                        <TabsTrigger value="gols"><Award className="mr-2"/>Gols</TabsTrigger>
                        <TabsTrigger value="assistencias"><Handshake className="mr-2"/>Assistências</TabsTrigger>
                        <TabsTrigger value="cartoes"><ShieldAlert className="mr-2"/>Cartões</TabsTrigger>
                    </TabsList>

                    <TabsContent value="placar" className="space-y-4 pt-4">
                        <div className="grid grid-cols-2 gap-4 items-start">
                            <FormField
                                control={form.control}
                                name="scoreA"
                                render={({ field }) => (
                                    <FormItem>
                                        <Label className="text-center block font-semibold text-lg">{teamA.name}</Label>
                                        <FormControl>
                                        <Input type="number" className="h-16 text-4xl text-center font-bold" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                                />
                            <FormField
                                control={form.control}
                                name="scoreB"
                                render={({ field }) => (
                                    <FormItem>
                                        <Label className="text-center block font-semibold text-lg">{teamB.name}</Label>
                                        <FormControl>
                                        <Input type="number" className="h-16 text-4xl text-center font-bold" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                                />
                        </div>
                        {aggregateScore && (
                            <Alert>
                            <AlertTitle>Placar Agregado</AlertTitle>
                            <AlertDescription>
                                O placar agregado atual deste confronto é <span className="font-bold">{aggregateScore}</span>.
                            </AlertDescription>
                            </Alert>
                        )}
                        {showPenalties && (
                            <div className="border p-4 rounded-md">
                                <h3 className="text-center font-semibold mb-2">Disputa de Pênaltis</h3>
                                <div className="grid grid-cols-2 gap-4 items-start">
                                    <FormField
                                        control={form.control}
                                        name="penaltyScoreA"
                                        render={({ field }) => (
                                            <FormItem>
                                                <Label className="text-center block">{teamA.name}</Label>
                                                <FormControl>
                                                <Input type="number" placeholder="Pênaltis" className="h-12 text-2xl text-center font-bold" {...field} value={field.value ?? ""} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="penaltyScoreB"
                                        render={({ field }) => (
                                            <FormItem>
                                                <Label className="text-center block">{teamB.name}</Label>
                                                <FormControl>
                                                <Input type="number" placeholder="Pênaltis" className="h-12 text-2xl text-center font-bold" {...field} value={field.value ?? ""} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>
                        )}
                        <div className="grid grid-cols-1 pt-4">
                            <FormField
                                control={form.control}
                                name="motm.playerId"
                                render={({ field }) => (
                                    <FormItem>
                                        <Label className="flex items-center gap-2"><Star className="text-yellow-500"/> Man of the Match (MVP)</Label>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Selecione o melhor jogador da partida" />
                                            </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectGroup>
                                                    <SelectLabel>{teamA.name}</SelectLabel>
                                                    {playersA.map(p => <SelectItem key={p.id} value={p.id}>{p.NOME}</SelectItem>)}
                                                </SelectGroup>
                                                <SelectGroup>
                                                    <SelectLabel>{teamB.name}</SelectLabel>
                                                    {playersB.map(p => <SelectItem key={p.id} value={p.id}>{p.NOME}</SelectItem>)}
                                                </SelectGroup>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                    </TabsContent>
                    
                    <TabsContent value="notas" className="flex-1 flex flex-col min-h-0 pt-4">
                        <div className="grid grid-cols-2 gap-6 flex-1 min-h-0">
                            <div className="flex flex-col gap-2">
                                <h4 className="font-semibold text-center">{teamA.name}</h4>
                                <ScrollArea className="flex-1 pr-4 border rounded-md">
                                    <div className="space-y-4 p-4">
                                    {playersA.map(player => (
                                        <Controller
                                            key={player.id}
                                            control={form.control}
                                            name={`playerRatings.teamA.${player.id}`}
                                            defaultValue={0}
                                            render={({ field: { value, onChange } }) => (
                                                <FormItem>
                                                    <div className="flex items-center justify-between">
                                                        <FormLabel className="flex items-center gap-2 text-sm">
                                                            <PlayerAvatar player={player} className="h-6 w-6"/>
                                                            {player.NOME}
                                                        </FormLabel>
                                                        <span className="text-sm font-bold w-10 text-center">{value?.toFixed(1) || '0.0'}</span>
                                                    </div>
                                                    <FormControl>
                                                        <Slider
                                                            defaultValue={[Number(value) || 0]}
                                                            max={10}
                                                            step={0.5}
                                                            onValueChange={(vals) => onChange(vals[0])}
                                                        />
                                                    </FormControl>
                                                </FormItem>
                                            )}
                                        />
                                    ))}
                                    </div>
                                </ScrollArea>
                            </div>
                            <div className="flex flex-col gap-2">
                                <h4 className="font-semibold text-center">{teamB.name}</h4>
                                <ScrollArea className="flex-1 pr-4 border rounded-md">
                                    <div className="space-y-4 p-4">
                                    {playersB.map(player => (
                                        <Controller
                                            key={player.id}
                                            control={form.control}
                                            name={`playerRatings.teamB.${player.id}`}
                                            defaultValue={0}
                                            render={({ field: { value, onChange } }) => (
                                                <FormItem>
                                                    <div className="flex items-center justify-between">
                                                        <FormLabel className="flex items-center gap-2 text-sm">
                                                            <PlayerAvatar player={player} className="h-6 w-6"/>
                                                            {player.NOME}
                                                        </FormLabel>
                                                        <span className="text-sm font-bold w-10 text-center">{value?.toFixed(1) || '0.0'}</span>
                                                    </div>
                                                    <FormControl>
                                                        <Slider
                                                            defaultValue={[Number(value) || 0]}
                                                            max={10}
                                                            step={0.5}
                                                            onValueChange={(vals) => onChange(vals[0])}
                                                        />
                                                    </FormControl>
                                                </FormItem>
                                            )}
                                        />
                                    ))}
                                    </div>
                                </ScrollArea>
                            </div>
                        </div>
                    </TabsContent>

                    <TabsContent value="gols" className="flex-1 flex flex-col min-h-0 pt-4">
                        <div className="grid grid-cols-2 gap-6 flex-1 min-h-0">
                        {/* Team A Goals */}
                        <div className="flex flex-col gap-2">
                            <div className="flex items-center gap-2 font-semibold">
                            {teamA.logoUrl ? <Image src={teamA.logoUrl} alt={teamA.name} width={40} height={40} className="rounded-full object-cover" /> : <Shield className="h-10 w-10 text-muted-foreground" />}
                            {teamA.name}
                            </div>
                            <Button type="button" size="sm" onClick={() => appendGoal({ id: crypto.randomUUID(), playerId: "", teamId: teamA.id! })}>
                                <PlusCircle className="mr-2"/> Adicionar Gol
                            </Button>
                            <ScrollArea className="flex-1 mt-2 pr-4 border rounded-md">
                                <div className="space-y-4 p-4">
                                {goalFields.filter(f => f.teamId === teamA.id).length === 0 && <p className="text-center text-xs text-muted-foreground py-4">Nenhum gol registrado.</p>}
                                {goalFields.map((field, index) => field.teamId === teamA.id && (
                                    <div key={field.id} className="flex gap-2 items-end">
                                        <FormField
                                        control={form.control}
                                        name={`goals.${index}.playerId`}
                                        render={({ field }) => (
                                            <FormItem className="flex-1">
                                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                <FormControl><SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger></FormControl>
                                                <SelectContent>
                                                    {playersA.map(p => <SelectItem key={p.id} value={p.id}>{p.NOME}</SelectItem>)}
                                                </SelectContent>
                                            </Select>
                                            </FormItem>
                                        )}
                                        />
                                        <Button type="button" variant="destructive" size="icon" onClick={() => removeGoal(index)}><Trash2/></Button>
                                    </div>
                                ))}
                                </div>
                            </ScrollArea>
                        </div>

                        {/* Team B Goals */}
                        <div className="flex flex-col gap-2">
                            <div className="flex items-center gap-2 font-semibold">
                                {teamB.logoUrl ? <Image src={teamB.logoUrl} alt={teamB.name} width={40} height={40} className="rounded-full object-cover" /> : <Shield className="h-10 w-10 text-muted-foreground" />}
                                {teamB.name}
                            </div>
                            <Button type="button" size="sm" onClick={() => appendGoal({ id: crypto.randomUUID(), playerId: "", teamId: teamB.id! })}>
                                <PlusCircle className="mr-2"/> Adicionar Gol
                            </Button>
                            <ScrollArea className="flex-1 mt-2 pr-4 border rounded-md">
                            <div className="space-y-4 p-4">
                                {goalFields.filter(f => f.teamId === teamB.id).length === 0 && <p className="text-center text-xs text-muted-foreground py-4">Nenhum gol registrado.</p>}
                                {goalFields.map((field, index) => field.teamId === teamB.id && (
                                    <div key={field.id} className="flex gap-2 items-end">
                                        <FormField
                                        control={form.control}
                                        name={`goals.${index}.playerId`}
                                        render={({ field }) => (
                                            <FormItem className="flex-1">
                                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                <FormControl><SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger></FormControl>
                                                <SelectContent>
                                                    {playersB.map(p => <SelectItem key={p.id} value={p.id}>{p.NOME}</SelectItem>)}
                                                </SelectContent>
                                            </Select>
                                            </FormItem>
                                        )}
                                        />
                                        <Button type="button" variant="destructive" size="icon" onClick={() => removeGoal(index)}><Trash2/></Button>
                                    </div>
                                ))}
                                </div>
                            </ScrollArea>
                        </div>
                        </div>
                    </TabsContent>

                    <TabsContent value="assistencias" className="flex-1 flex flex-col min-h-0 pt-4">
                        <div className="grid grid-cols-2 gap-6 flex-1 min-h-0">
                        {/* Team A Assists */}
                        <div className="flex flex-col gap-2">
                            <div className="flex items-center gap-2 font-semibold">
                            {teamA.logoUrl ? <Image src={teamA.logoUrl} alt={teamA.name} width={40} height={40} className="rounded-full object-cover" /> : <Shield className="h-10 w-10 text-muted-foreground" />}
                            {teamA.name}
                            </div>
                            <Button type="button" size="sm" onClick={() => appendAssist({ id: crypto.randomUUID(), playerId: "", teamId: teamA.id! })}>
                                <PlusCircle className="mr-2"/> Adicionar Assistência
                            </Button>
                            <ScrollArea className="flex-1 mt-2 pr-4 border rounded-md">
                                <div className="space-y-4 p-4">
                                {assistFields.filter(f => f.teamId === teamA.id).length === 0 && <p className="text-center text-xs text-muted-foreground py-4">Nenhuma assistência registrada.</p>}
                                {assistFields.map((field, index) => field.teamId === teamA.id && (
                                    <div key={field.id} className="flex gap-2 items-end">
                                        <FormField
                                        control={form.control}
                                        name={`assists.${index}.playerId`}
                                        render={({ field }) => (
                                            <FormItem className="flex-1">
                                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                <FormControl><SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger></FormControl>
                                                <SelectContent>
                                                    {playersA.map(p => <SelectItem key={p.id} value={p.id}>{p.NOME}</SelectItem>)}
                                                </SelectContent>
                                            </Select>
                                            </FormItem>
                                        )}
                                        />
                                        <Button type="button" variant="destructive" size="icon" onClick={() => removeAssist(index)}><Trash2/></Button>
                                    </div>
                                ))}
                                </div>
                            </ScrollArea>
                        </div>

                        {/* Team B Assists */}
                        <div className="flex flex-col gap-2">
                            <div className="flex items-center gap-2 font-semibold">
                                {teamB.logoUrl ? <Image src={teamB.logoUrl} alt={teamB.name} width={40} height={40} className="rounded-full object-cover" /> : <Shield className="h-10 w-10 text-muted-foreground" />}
                                {teamB.name}
                            </div>
                            <Button type="button" size="sm" onClick={() => appendAssist({ id: crypto.randomUUID(), playerId: "", teamId: teamB.id! })}>
                                <PlusCircle className="mr-2"/> Adicionar Assistência
                            </Button>
                            <ScrollArea className="flex-1 mt-2 pr-4 border rounded-md">
                            <div className="space-y-4 p-4">
                                {assistFields.filter(f => f.teamId === teamB.id).length === 0 && <p className="text-center text-xs text-muted-foreground py-4">Nenhuma assistência registrada.</p>}
                                {assistFields.map((field, index) => field.teamId === teamB.id && (
                                    <div key={field.id} className="flex gap-2 items-end">
                                        <FormField
                                        control={form.control}
                                        name={`assists.${index}.playerId`}
                                        render={({ field }) => (
                                            <FormItem className="flex-1">
                                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                <FormControl><SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger></FormControl>
                                                <SelectContent>
                                                    {playersB.map(p => <SelectItem key={p.id} value={p.id}>{p.NOME}</SelectItem>)}
                                                </SelectContent>
                                            </Select>
                                            </FormItem>
                                        )}
                                        />
                                        <Button type="button" variant="destructive" size="icon" onClick={() => removeAssist(index)}><Trash2/></Button>
                                    </div>
                                ))}
                                </div>
                            </ScrollArea>
                        </div>
                        </div>
                    </TabsContent>
                    
                    <TabsContent value="cartoes" className="flex-1 flex flex-col min-h-0 pt-4">
                        <div className="grid grid-cols-2 gap-6 flex-1 min-h-0">
                        {/* Team A Cards */}
                        <div className="flex flex-col gap-2">
                            <div className="flex items-center gap-2 font-semibold">
                            {teamA.logoUrl ? <Image src={teamA.logoUrl} alt={teamA.name} width={40} height={40} className="rounded-full object-cover" /> : <Shield className="h-10 w-10 text-muted-foreground" />}
                            {teamA.name}
                            </div>
                            <Button type="button" size="sm" onClick={() => appendCard({ id: crypto.randomUUID(), playerId: "", teamId: teamA.id!, minute: 0, color: "yellow" })}>
                                <PlusCircle className="mr-2"/> Adicionar Cartão
                            </Button>
                            <ScrollArea className="flex-1 mt-2 pr-4 border rounded-md">
                                <div className="space-y-4 p-4">
                                {cardFields.filter(f => f.teamId === teamA.id).length === 0 && <p className="text-center text-xs text-muted-foreground py-4">Nenhum cartão registrado.</p>}
                                {cardFields.map((field, index) => field.teamId === teamA.id && (
                                    <div key={field.id} className="grid grid-cols-[1fr_80px_70px_auto] gap-2 items-end">
                                        <FormField control={form.control} name={`cards.${index}.playerId`} render={({ field }) => (<FormItem><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Jogador" /></SelectTrigger></FormControl><SelectContent>{playersA.map(p => <SelectItem key={p.id} value={p.id}>{p.NOME}</SelectItem>)}</SelectContent></Select></FormItem>)} />
                                        <FormField control={form.control} name={`cards.${index}.color`} render={({ field }) => (<FormItem><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent><SelectItem value="yellow">Amarelo</SelectItem><SelectItem value="red">Vermelho</SelectItem></SelectContent></Select></FormItem>)} />
                                        <FormField control={form.control} name={`cards.${index}.minute`} render={({ field }) => (<FormItem><FormControl><Input type="number" placeholder="Min" {...field} /></FormControl></FormItem>)} />
                                        <Button type="button" variant="destructive" size="icon" onClick={() => removeCard(index)}><Trash2/></Button>
                                    </div>
                                ))}
                                </div>
                            </ScrollArea>
                        </div>
                        {/* Team B Cards */}
                        <div className="flex flex-col gap-2">
                            <div className="flex items-center gap-2 font-semibold">
                                {teamB.logoUrl ? <Image src={teamB.logoUrl} alt={teamB.name} width={40} height={40} className="rounded-full object-cover" /> : <Shield className="h-10 w-10 text-muted-foreground" />}
                                {teamB.name}
                            </div>
                            <Button type="button" size="sm" onClick={() => appendCard({ id: crypto.randomUUID(), playerId: "", teamId: teamB.id!, minute: 0, color: "yellow" })}>
                                <PlusCircle className="mr-2"/> Adicionar Cartão
                            </Button>
                            <ScrollArea className="flex-1 mt-2 pr-4 border rounded-md">
                            <div className="space-y-4 p-4">
                                {cardFields.filter(f => f.teamId === teamB.id).length === 0 && <p className="text-center text-xs text-muted-foreground py-4">Nenhum cartão registrado.</p>}
                                {cardFields.map((field, index) => field.teamId === teamB.id && (
                                    <div key={field.id} className="grid grid-cols-[1fr_80px_70px_auto] gap-2 items-end">
                                        <FormField control={form.control} name={`cards.${index}.playerId`} render={({ field }) => (<FormItem><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Jogador" /></SelectTrigger></FormControl><SelectContent>{playersB.map(p => <SelectItem key={p.id} value={p.id}>{p.NOME}</SelectItem>)}</SelectContent></Select></FormItem>)} />
                                        <FormField control={form.control} name={`cards.${index}.color`} render={({ field }) => (<FormItem><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent><SelectItem value="yellow">Amarelo</SelectItem><SelectItem value="red">Vermelho</SelectItem></SelectContent></Select></FormItem>)} />
                                        <FormField control={form.control} name={`cards.${index}.minute`} render={({ field }) => (<FormItem><FormControl><Input type="number" placeholder="Min" {...field} /></FormControl></FormItem>)} />
                                        <Button type="button" variant="destructive" size="icon" onClick={() => removeCard(index)}><Trash2/></Button>
                                    </div>
                                ))}
                                </div>
                            </ScrollArea>
                        </div>
                        </div>
                    </TabsContent>
                    </Tabs>
                </div>
                
                <DialogFooter className="pt-4 mt-auto">
                    <div className="flex-1 flex gap-2">
                       <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button type="button" variant="outline" disabled={!canEdit}><Gavel className="mr-2 h-4 w-4"/>W.O. para {teamA.name}</Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertTitleDialog>Confirmar W.O.?</AlertTitleDialog>
                              <AlertDescription>
                                  Isso aplicará o resultado de 1x0 para {teamA.name}, finalizará a partida e não poderá ser desfeito facilmente. Deseja continuar?
                              </AlertDescription>
                            </AlertDialogHeader>
                             <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleApplyWO(teamA.id!)}>Sim, aplicar W.O.</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                           <Button type="button" variant="outline" disabled={!canEdit}><Gavel className="mr-2 h-4 w-4"/>W.O. para {teamB.name}</Button>
                          </AlertDialogTrigger>
                           <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertTitleDialog>Confirmar W.O.?</AlertTitleDialog>
                              <AlertDescription>
                                  Isso aplicará o resultado de 1x0 para {teamB.name}, finalizará a partida e não poderá ser desfeito facilmente. Deseja continuar?
                              </AlertDescription>
                            </AlertDialogHeader>
                             <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleApplyWO(teamB.id!)}>Sim, aplicar W.O.</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                    </div>
                    <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
                    <Button type="submit" disabled={!canEdit}>Salvar Detalhes da Partida</Button>
                </DialogFooter>
            </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
