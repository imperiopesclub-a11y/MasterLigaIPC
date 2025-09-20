

"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useChampionships } from '@/context/championships-context';
import type { Championship, TeamDataWithGroup, Match as MatchType } from '@/hooks/use-championships-manager';
import {
  Home,
  ChevronRight,
  Settings,
  Trophy,
  BarChart2,
  Users,
  LayoutGrid,
  Swords,
  Shield,
  Info,
  Award,
  Shuffle,
  Landmark,
  Calendar,
  Layers,
} from "lucide-react";
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import StandingsTab from '@/components/campeonatos/gerenciar/standings-tab';
import MatchesTab from '@/components/campeonatos/gerenciar/matches-tab';
import StatsTab from '@/components/campeonatos/gerenciar/stats-tab';
import SettingsTab from '@/components/campeonatos/gerenciar/settings-tab';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import PodiumDisplay from '@/components/campeonatos/gerenciar/podium';
import { useCurrentUser } from '@/hooks/use-current-user';
import { calculateStandings } from '@/lib/championship-utils';
import Image from 'next/image';
import TeamScheduleTab from '@/components/campeonatos/gerenciar/team-schedule-tab';
import PotsTab from '@/components/campeonatos/gerenciar/pots-tab';
import DrawKnockoutForm from '@/components/campeonatos/gerenciar/draw-knockout-form';
import { getKnockoutWinnerAndLoser } from '@/hooks/use-championships-manager';
import DrawKnockoutModal from '@/components/campeonatos/gerenciar/draw-knockout-modal';
import HeaderProfileMenu from '@/components/layout/header-profile-menu';


type Pairing = { teamA: TeamDataWithGroup; teamB: TeamDataWithGroup };
type PreviewPairing = { rankA: number, teamA: TeamDataWithGroup, rankB: number, teamB: TeamDataWithGroup };

const renderTeamList = (teams: TeamDataWithGroup[], title: string, potNumber?: number) => (
    <Card>
        <CardHeader>
            <CardTitle className="text-lg">{title}</CardTitle>
            <CardDescription>{teams.length} equipes classificadas</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-2">
            {teams.map(team => (
                <div key={team.id} className="flex items-center gap-2 p-1.5 bg-muted/50 rounded-md">
                     {team.logoUrl ? <Image src={team.logoUrl} alt={team.name} width={24} height={24} className="object-contain" /> : <Shield className="h-6 w-6"/>}
                     <span className="text-sm font-medium truncate">{team.name}</span>
                </div>
            ))}
        </CardContent>
    </Card>
);

export default function GerenciarCampeonatoPage() {
    const router = useRouter();
    const params = useParams();
    const { championships, getChampionship, updateChampionship, simulateAllResults, isInitialized, generateKnockoutFromPairings, finishChampionship, simulateKnockoutStage, generateUefaKnockoutDraw, generateSinglePotKnockoutDraw } = useChampionships();
    const [championship, setChampionship] = useState<Championship | null>(null);
    const [loading, setLoading] = useState(true);
    const [isSimulating, setIsSimulating] = useState(false);
    const [activeTab, setActiveTab] = useState("classificacao");
    const { toast } = useToast();
    const { adminUser } = useCurrentUser();
    const isUserAdmin = adminUser?.role === 'ADM';

    const id = params.id as string;
    
    const fireConfetti = () => {
        const confettiScriptId = 'confetti-script';
        if (document.getElementById(confettiScriptId)) {
            (window as any).confetti({
                particleCount: 200,
                spread: 90,
                origin: { y: 0.6 },
                zIndex: 1000,
            });
            return;
        }

        const script = document.createElement('script');
        script.id = confettiScriptId;
        script.src = 'https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.3/dist/confetti.browser.min.js';
        script.onload = () => {
            if (typeof (window as any).confetti === 'function') {
                (window as any).confetti({
                    particleCount: 200,
                    spread: 90,
                    origin: { y: 0.6 },
                    zIndex: 1000,
                });
            }
        };
        script.onerror = (error) => {
            console.error('Failed to load confetti script:', error);
        };
        document.body.appendChild(script);
    };

    useEffect(() => {
        if (id && isInitialized) {
            const foundChampionship = getChampionship(id);
            if (foundChampionship) {
                setChampionship(foundChampionship);
                if (foundChampionship.finished) {
                     setActiveTab("podio");
                }
            } else {
                router.push('/campeonatos');
            }
            setLoading(false);
        }
    }, [id, isInitialized, getChampionship, router, championships]);
    
     useEffect(() => {
      if (championship?.finished && activeTab === 'podio' && typeof window !== 'undefined') {
        const hasFiredKey = `confetti_fired_${championship.id}`;
        if (!sessionStorage.getItem(hasFiredKey)) {
          fireConfetti();
          sessionStorage.setItem(hasFiredKey, 'true');
        }
      }
    }, [championship?.id, championship?.finished, activeTab]);

    const handleUpdate = (updatedData: Partial<Championship>) => {
        if (championship) {
            const updatedChamp = { ...championship, ...updatedData };
            updateChampionship(updatedChamp);
            setChampionship(updatedChamp);
        }
    };
    
    const onSimulate = async () => {
        if (championship) {
            setIsSimulating(true);
            await simulateAllResults(championship.id);
            toast({
                title: "Simulação Concluída!",
                description: "Todos os jogos da fase de grupos foram simulados.",
            });
            const updatedChamp = getChampionship(championship.id);
            if (updatedChamp) {
                setChampionship(updatedChamp);
            }
            setIsSimulating(false);
        }
    }

    const handleSimulateKnockout = async () => {
        if (championship) {
            setIsSimulating(true);
            await simulateKnockoutStage(championship.id);
            toast({
                title: "Simulação Concluída!",
                description: "Todos os jogos da fase final foram simulados.",
            });
            const updatedChamp = getChampionship(championship.id);
             if (updatedChamp) {
                setChampionship(updatedChamp);
            }
            setIsSimulating(false);
        }
    }

    const handleFinishChampionship = () => {
        if (championship) {
            finishChampionship(championship.id);
            const finishedChamp = getChampionship(championship.id);
             if(finishedChamp) {
                 setChampionship(finishedChamp);
             }
            setActiveTab("podio");
            toast({
                title: "Campeonato Finalizado!",
                description: `O campeonato "${championship.settings.name}" foi marcado como finalizado.`,
            });
        }
    };

    const handleDraw = (pairings: Pairing[]) => {
        if (championship) {
            generateKnockoutFromPairings(championship.id, pairings);
             const updatedChamp = getChampionship(championship.id);
            if (updatedChamp) {
                setChampionship(updatedChamp);
            }
            toast({
                title: "Sorteio Realizado!",
                description: "Os confrontos da fase final foram sorteados com sucesso.",
            });
        }
    }
    
    const { 
        hasGroupMatches, 
        hasKnockoutMatches, 
        allGroupMatchesFinished, 
        previewPairings, 
        showBestVsWorstPreview,
        uefaQualifiedTeams,
        uefaAllPlayoffsFinished,
        uefaPlayoffsExist,
        uefaHasOctavos
    } = useMemo(() => {
        if (!championship) return { hasGroupMatches: false, hasKnockoutMatches: false, allGroupMatchesFinished: false, previewPairings: [], showBestVsWorstPreview: false, uefaQualifiedTeams: [], uefaAllPlayoffsFinished: false, uefaPlayoffsExist: false, uefaHasOctavos: false };
        
        const { teams, matches, settings, pointAdjustments } = championship;

        // UEFA Type Logic
        if (settings.type === 'torneio-extra') {
            const leagueMatches = matches.filter(m => m.round >= 1 && m.round <= 7);
            const scheduledLeagueGames = teams.length * 7 / 2;
            const leagueFinished = leagueMatches.length >= scheduledLeagueGames && leagueMatches.every(m => m.status === 'finished');

            const playoffMatches = matches.filter(m => m.round === 8);
            const playoffsExist = playoffMatches.length > 0;
            const playoffsFinished = playoffsExist && playoffMatches.every(m => m.status === 'finished');
            
            const hasOctavos = matches.some(m => m.round === 9);

            const pot1Teams = leagueFinished 
                ? calculateStandings(teams, leagueMatches, (settings as any).fase1Tiebreakers || [], pointAdjustments)
                    .slice(0, 8).map(s => teams.find(t => t.id === s.teamId)!)
                : [];
                
            const tieIds = [...new Set(playoffMatches.map(m => m.tieId).filter(Boolean))];
            const pot2Teams = playoffsFinished
                ? tieIds.map(tieId => {
                    const { winner } = getKnockoutWinnerAndLoser(tieId!, playoffMatches, true);
                    return winner ? teams.find(t => t.id === winner) : null;
                }).filter((t): t is TeamDataWithGroup => !!t)
                : [];

            return {
                hasGroupMatches: true,
                hasKnockoutMatches: true,
                allGroupMatchesFinished: leagueFinished,
                previewPairings: [],
                showBestVsWorstPreview: false,
                uefaQualifiedTeams: [...pot1Teams, ...pot2Teams],
                uefaAllPlayoffsFinished: playoffsFinished,
                uefaPlayoffsExist: playoffsExist,
                uefaHasOctavos: hasOctavos
            };
        }

        // Existing logic for other types
        const groupMatches = championship.matches.filter(m => m.group);
        const hasGroupMatches = groupMatches.length > 0;
        const allGroupMatchesFinished = hasGroupMatches && groupMatches.every(m => m.status === 'finished');
        const hasKnockoutMatches = championship.matches.some(m => !m.group);
        const isGroupOrCrossedType = championship.settings.type === 'grupos-mata-mata' || championship.settings.type === 'chaves-cruzadas';
        const isBestVsWorst = isGroupOrCrossedType && championship.settings.knockoutStageBrackets === 'melhor-pior-2';
        
        let previewPairings: PreviewPairing[] = [];
        let showBestVsWorstPreview = false;

        if (isBestVsWorst && allGroupMatchesFinished && !championship.knockoutGenerated) {
            const settings = championship.settings;
            const tiebreakers = (settings as any).groupStageTiebreakers || settings.tiebreakers;
            
            const numQualifiers = settings.totalGroups * settings.qualifiedPerGroup;
            const generalStandings = calculateStandings(championship.teams, championship.matches, tiebreakers, championship.pointAdjustments);
            const qualifiedFromGeneral = generalStandings.slice(0, numQualifiers);
            
            for (let i = 0; i < qualifiedFromGeneral.length / 2; i++) {
                const teamAStandings = qualifiedFromGeneral[i];
                const teamBStandings = qualifiedFromGeneral[qualifiedFromGeneral.length - 1 - i];
                
                const teamA = championship.teams.find(t => t.id === teamAStandings.teamId);
                const teamB = championship.teams.find(t => t.id === teamBStandings.teamId);

                if (teamA && teamB) {
                    previewPairings.push({ 
                        rankA: i + 1,
                        teamA,
                        rankB: qualifiedFromGeneral.length - i,
                        teamB,
                    });
                }
            }
            showBestVsWorstPreview = true;
        }

        return { hasGroupMatches, hasKnockoutMatches, allGroupMatchesFinished, previewPairings, showBestVsWorstPreview, uefaQualifiedTeams: [], uefaAllPlayoffsFinished: false, uefaPlayoffsExist: false, uefaHasOctavos: false };
    }, [championship]);
    
     const handleDrawSinglePot = (pairings: Pairing[]) => {
        if (championship) {
            generateSinglePotKnockoutDraw(championship.id, pairings);
            toast({
                title: "Sorteio Realizado!",
                description: "Confrontos das oitavas de final gerados com sucesso."
            });
        }
    };


    if (loading || !championship) {
        return (
            <div className="flex-1 p-4 sm:p-6 md:p-8 space-y-4">
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-10 w-full mb-6" />
                <Skeleton className="h-96 w-full" />
            </div>
        )
    }
    
    const isGroupBased = championship.settings.type === 'grupos-mata-mata' || championship.settings.type === 'chaves-cruzadas';
    const isUefaType = championship.settings.type === 'torneio-extra';
    const canEdit = !championship.finished || isUserAdmin;
    const isRoundRobin = championship.settings.type === 'pontos-corridos';
    
    const tabList = [
        ...(championship.finished ? [{ value: "podio", label: "Pódio", icon: Award }] : []),
        ...(isUefaType ? [{ value: "classificacao", label: "Classificação", icon: Trophy }] : []),
        ...(isUefaType ? [{ value: "calendario", label: "Calendário", icon: Calendar }] : []),
        ...(!isUefaType ? [{ value: "classificacao", label: "Classificação", icon: Trophy }] : []),
        { value: "jogos", label: 'Jogos', icon: Swords },
        { value: "estatisticas", label: "Estatísticas", icon: BarChart2 },
        ...(isUserAdmin ? [{ value: "configuracoes", label: "Configurações", icon: Settings }] : []),
    ];
    
    const showRandomDrawButton = isGroupBased && allGroupMatchesFinished && !championship.knockoutGenerated && championship.settings.knockoutStageBrackets === 'aleatorio';

    return (
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
            <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
                 <div className="flex items-center gap-2">
                    <Link href="/" className="text-muted-foreground hover:text-foreground">
                        <Home className="h-5 w-5" />
                    </Link>
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    <Link href="/campeonatos" className="text-muted-foreground hover:text-foreground">
                        Campeonatos
                    </Link>
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    <span className="font-semibold text-foreground">{championship.settings.name}</span>
                </div>
                <div className="ml-auto flex items-center gap-2">
                    <HeaderProfileMenu />
                    <Button variant="outline" onClick={() => router.push('/campeonatos')}>
                        Voltar para Campeonatos
                    </Button>
                </div>
            </header>
            <main className="flex-1 p-4 sm:p-6 md:p-8">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                    <TabsList className="grid w-full mb-6" style={{ gridTemplateColumns: `repeat(${tabList.length}, minmax(0, 1fr))` }}>
                       {tabList.map(({ value, label, icon: Icon }) => (
                           <TabsTrigger key={value} value={value}><Icon className="mr-2 h-4 w-4" /> {label}</TabsTrigger>
                       ))}
                    </TabsList>
                    
                    {championship.finished && (
                        <TabsContent value="podio">
                           <PodiumDisplay championship={championship} />
                        </TabsContent>
                    )}

                    <TabsContent value="classificacao">
                        {isGroupBased ? (
                            <Tabs defaultValue="geral" className="w-full">
                                <TabsList className="grid w-full grid-cols-2 mb-4">
                                    <TabsTrigger value="geral"><Users className="mr-2 h-4 w-4"/> Geral</TabsTrigger>
                                    <TabsTrigger value="grupos"><LayoutGrid className="mr-2 h-4 w-4"/> Por Grupo</TabsTrigger>
                                </TabsList>
                                <TabsContent value="geral">
                                    <StandingsTab 
                                        championship={championship} 
                                        onUpdate={handleUpdate} 
                                        viewMode="general" 
                                        isUserAdmin={isUserAdmin} 
                                        canEdit={canEdit}
                                        logoUrl={championship.settings.logoUrl}
                                    />
                                </TabsContent>
                                <TabsContent value="grupos">
                                     <StandingsTab 
                                        championship={championship} 
                                        onUpdate={handleUpdate} 
                                        viewMode="groups" 
                                        isUserAdmin={isUserAdmin} 
                                        canEdit={canEdit}
                                        logoUrl={championship.settings.logoUrl}
                                    />
                                </TabsContent>
                            </Tabs>
                        ) : (
                             <StandingsTab 
                                championship={championship} 
                                onUpdate={handleUpdate} 
                                viewMode="general" 
                                isUserAdmin={isUserAdmin} 
                                canEdit={canEdit}
                                logoUrl={championship.settings.logoUrl}
                            />
                        )}
                    </TabsContent>
                    
                     <TabsContent value="jogos">
                        {isUefaType ? (
                             <Tabs defaultValue="fase-liga" className="w-full">
                                <TabsList className="grid w-full grid-cols-3 mb-4">
                                    <TabsTrigger value="fase-liga"><Shield className="mr-2 h-4 w-4"/>Fase de Liga</TabsTrigger>
                                    <TabsTrigger value="playoffs"><LayoutGrid className="mr-2 h-4 w-4"/>Playoffs (Repescagem)</TabsTrigger>
                                    <TabsTrigger value="mata-mata"><Trophy className="mr-2 h-4 w-4"/>Mata-Mata</TabsTrigger>
                                </TabsList>
                                <TabsContent value="fase-liga">
                                    <MatchesTab championship={championship} onUpdate={handleUpdate} stage="group" isUserAdmin={isUserAdmin} canEdit={canEdit} />
                                </TabsContent>
                                <TabsContent value="playoffs">
                                    <MatchesTab championship={championship} onUpdate={handleUpdate} stage="playoffs" isUserAdmin={isUserAdmin} canEdit={canEdit} />
                                </TabsContent>
                                <TabsContent value="mata-mata">
                                    {uefaHasOctavos ? (
                                        <MatchesTab championship={championship} onUpdate={handleUpdate} stage="knockout-finals" isUserAdmin={isUserAdmin} canEdit={canEdit} />
                                    ) : uefaAllPlayoffsFinished ? (
                                         <DrawKnockoutForm championship={{...championship, teams: uefaQualifiedTeams, settings: {...championship.settings, totalGroups: 1, qualifiedPerGroup: 16, groupStageTiebreakers: []}}} onDraw={handleDrawSinglePot}>
                                            <Button size="lg"><Shuffle className="mr-2" /> Sortear Confrontos das Oitavas</Button>
                                        </DrawKnockoutForm>
                                    ) : (
                                        <Alert>
                                            <Trophy className="h-4 w-4"/>
                                            <AlertTitle>Aguardando Playoffs</AlertTitle>
                                            <AlertDescription>
                                                Conclua todos os jogos dos Playoffs (Repescagem) para poder sortear os confrontos das Oitavas de Final.
                                            </AlertDescription>
                                        </Alert>
                                    )}
                                </TabsContent>
                            </Tabs>
                        ) : isGroupBased ? (
                             <Tabs defaultValue="fase-grupos" className="w-full">
                                <TabsList className="grid w-full grid-cols-2 mb-4">
                                    <TabsTrigger value="fase-grupos"><Shield className="mr-2 h-4 w-4"/>Fase de Grupos</TabsTrigger>
                                    <TabsTrigger value="fase-final"><Trophy className="mr-2 h-4 w-4"/>Mata-Mata (Fase Final)</TabsTrigger>
                                </TabsList>
                                <TabsContent value="fase-grupos">
                                    <MatchesTab championship={championship} onUpdate={handleUpdate} stage="group" isUserAdmin={isUserAdmin} canEdit={canEdit} />
                                </TabsContent>
                                 <TabsContent value="fase-final">
                                     {showRandomDrawButton ? (
                                        <DrawKnockoutForm championship={championship} onDraw={handleDraw}>
                                            <Button size="lg"><Shuffle className="mr-2" /> Sortear Confrontos</Button>
                                        </DrawKnockoutForm>
                                     ) : showBestVsWorstPreview ? (
                                         <Card>
                                            <CardHeader>
                                                <CardTitle>Prévia do Mata-Mata (Melhor vs. Pior)</CardTitle>
                                                <CardDescription>Estes são os confrontos baseados na classificação geral dos classificados. Confirme para gerar os jogos.</CardDescription>
                                            </CardHeader>
                                            <CardContent className="space-y-4">
                                                {previewPairings.map((p, i) => (
                                                    <Card key={i} className="p-4 bg-muted/50">
                                                    <div className="flex items-center justify-center space-x-4">
                                                        <div className="flex-1 text-right flex items-center justify-end gap-2">
                                                            <div className="flex flex-col items-end">
                                                                <span className="font-semibold">{p.teamA.name}</span>
                                                                <span className="text-xs text-muted-foreground">{p.rankA}º classificado</span>
                                                            </div>
                                                            {p.teamA.logoUrl ? <Image src={p.teamA.logoUrl} alt={p.teamA.name} width={32} height={32} className="object-contain" /> : <Shield className="w-8 h-8 text-muted-foreground" />}
                                                        </div>
                                                        <span className="font-bold text-muted-foreground">vs</span>
                                                        <div className="flex-1 text-left flex items-center justify-start gap-2">
                                                            {p.teamB.logoUrl ? <Image src={p.teamB.logoUrl} alt={p.teamB.name} width={32} height={32} className="object-contain" /> : <Shield className="w-8 h-8 text-muted-foreground" />}
                                                            <div className="flex flex-col items-start">
                                                                <span className="font-semibold">{p.teamB.name}</span>
                                                                <span className="text-xs text-muted-foreground">{p.rankB}º classificado</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </Card>
                                                ))}
                                                <div className="flex justify-center pt-4">
                                                    <Button onClick={() => handleDraw(previewPairings as Pairing[])}>Confirmar e Gerar Jogos da Fase Final</Button>
                                                </div>
                                            </CardContent>
                                        </Card>
                                     ) : (
                                        <MatchesTab 
                                            championship={championship}
                                            onUpdate={handleUpdate} 
                                            stage="knockout"
                                            isUserAdmin={isUserAdmin} 
                                            canEdit={canEdit}
                                        />
                                    )}
                                </TabsContent>
                            </Tabs>
                         ) : (
                             <MatchesTab championship={championship} onUpdate={handleUpdate} stage="all" isUserAdmin={isUserAdmin} canEdit={canEdit} />
                         )}
                    </TabsContent>
                    
                    <TabsContent value="estatisticas">
                        <StatsTab championship={championship} />
                    </TabsContent>
                    
                    {isUefaType && (
                        <>
                            <TabsContent value="calendario">
                                <TeamScheduleTab championship={championship} />
                            </TabsContent>
                        </>
                    )}

                    {isUserAdmin && (
                        <TabsContent value="configuracoes">
                            <SettingsTab championship={championship} onUpdate={handleUpdate} onSimulate={onSimulate} isSimulating={isSimulating} onFinish={handleFinishChampionship} onSimulateKnockout={handleSimulateKnockout} />
                        </TabsContent>
                    )}
                </Tabs>
            </main>
        </div>
    );
}
