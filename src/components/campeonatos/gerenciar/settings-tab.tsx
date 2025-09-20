

"use client";

import type { Championship } from '@/hooks/use-championships-manager';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useChampionships } from '@/context/championships-context';
import { useState } from 'react';

type SettingsTabProps = {
    championship: Championship;
    onUpdate: (updatedData: Partial<Championship>) => void;
    onSimulate: () => Promise<void>;
    onFinish: () => void;
    onSimulateKnockout: () => Promise<void>;
};

const getFormatName = (type: string) => {
    switch(type) {
        case 'pontos-corridos': return 'Pontos Corridos';
        case 'mata-mata': return 'Mata-Mata';
        case 'grupos-mata-mata': return 'Grupos + Mata-Mata';
        case 'chaves-cruzadas': return 'Chaves Cruzadas';
        case 'torneio-extra': return 'Torneio Extra (UEFA)';
        default: return 'Desconhecido';
    }
}

const getKnockoutBracketName = (type?: string) => {
    if (!type) return 'N/A';
     switch(type) {
        case 'tradicional': return 'Tradicional';
        case 'aleatorio': return 'Aleatório';
        case 'melhor-pior-2': return 'Melhor vs Pior [Geral]';
        default: return 'N/A';
    }
}

const tiebreakerLabels: Record<string, string> = {
  confrontoDireto: "Confronto Direto",
  saldoDeGols: "Saldo de Gols",
  golsPro: "Gols Pró",
  cartoes: "Menos Cartões",
  aggregate: "Placar Agregado",
};

export default function SettingsTab({ championship, onUpdate, onSimulate, onFinish, onSimulateKnockout }: SettingsTabProps) {
    const [isSimulating, setIsSimulating] = useState(false);
    const { simulateLeagueStage, simulatePlayoffs } = useChampionships();
    const settings = championship.settings;
    const isRoundRobin = settings.type === 'pontos-corridos';
    const isKnockoutOnly = settings.type === 'mata-mata';
    const isGroupKnockout = settings.type === 'grupos-mata-mata' || settings.type === 'chaves-cruzadas';
    const isUefaType = settings.type === 'torneio-extra';
    
    const leagueStageFinished = isUefaType && championship.matches.filter(m => m.round <= 7).every(m => m.status === 'finished');
    const playoffsExist = championship.matches.some(m => m.round === 8);
    const playoffsFinished = playoffsExist && championship.matches.filter(m => m.round === 8).every(m => m.status === 'finished');
    
    const knockoutStageExists = championship.matches.some(m => !m.group);
    const knockoutStageFinished = knockoutStageExists && !championship.matches.some(m => !m.group && m.status === 'scheduled');


    const handleSimulation = async (simulationFn: () => Promise<void>) => {
        setIsSimulating(true);
        await simulationFn();
        setIsSimulating(false);
    }

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Configurações do Campeonato</CardTitle>
                    <CardDescription>Gerencie as configurações e o estado do campeonato.</CardDescription>
                </CardHeader>
                <CardContent className="text-sm space-y-2">
                    <p><span className="font-semibold">Nome:</span> {settings.name}</p>
                    <p><span className="font-semibold">Formato:</span> {getFormatName(settings.type)}</p>
                    <p><span className="font-semibold">Nº de Equipes:</span> {settings.totalTeams}</p>
                    {settings.type === 'pontos-corridos' && (
                        <>
                        <p><span className="font-semibold">Turnos:</span> {settings.rounds === 'ida' ? 'Somente Ida' : 'Ida e Volta'}</p>
                        <p><span className="font-semibold">Critérios de Desempate:</span> {settings.tiebreakers.join(', ')}</p>
                        </>
                    )}
                    {settings.type === 'mata-mata' && (
                        <>
                        <p><span className="font-semibold">Jogos (Todas as Fases):</span> {(settings as any).knockoutGames === 'ida' ? 'Somente Ida' : 'Ida e Volta'}</p>
                        <p><span className="font-semibold">Gols Fora (em Ida e Volta):</span> {(settings as any).awayGoals ? 'Sim' : 'Não'}</p>
                        </>
                    )}
                    {(settings.type === 'grupos-mata-mata' || settings.type === 'chaves-cruzadas') && (
                        <>
                        <p><span className="font-semibold">Total de Grupos:</span> {settings.totalGroups}</p>
                        <p><span className="font-semibold">Classificados por Grupo:</span> {settings.qualifiedPerGroup}</p>
                        <p><span className="font-semibold">Jogos (Fase de Grupos):</span> {settings.groupStageGames === 'ida' ? 'Somente Ida' : 'Ida e Volta'}</p>
                        <p><span className="font-semibold">Jogos (Mata-Mata):</span> {settings.knockoutStageGames === 'ida' ? 'Somente Ida' : 'Ida e Volta'}</p>
                        <p><span className="font-semibold">Chaveamento:</span> {getKnockoutBracketName(settings.knockoutStageBrackets)}</p>
                        </>
                    )}
                    {isUefaType && (
                        <>
                          <p><span className="font-semibold">Desempate Fase 1:</span> {(settings as any).fase1Tiebreakers?.map((t: string) => tiebreakerLabels[t] || t).join(', ')}</p>
                          <p><span className="font-semibold">Desempate Fase 2:</span> {tiebreakerLabels[(settings as any).fase2Tiebreaker] || (settings as any).fase2Tiebreaker}</p>
                          <p><span className="font-semibold">Desempate Fase 3:</span> {tiebreakerLabels[(settings as any).fase3Tiebreaker] || (settings as any).fase3Tiebreaker}</p>
                        </>
                    )}
                </CardContent>
            </Card>

            <Card className="border-destructive">
                <CardHeader>
                    <CardTitle className="text-lg text-destructive">Zona de Perigo</CardTitle>
                    <CardDescription>Ações perigosas e de teste que afetam todo o campeonato.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-4">
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                        <Button variant="destructive" disabled={isSimulating}>Finalizar Campeonato</Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                            <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Ao finalizar o campeonato, ele será movido para a aba "Finalizados" e não poderá mais ter seus resultados alterados. O pódio será definido com base na classificação atual.
                            </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={onFinish}>Sim, finalizar</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                    
                    {isRoundRobin && (
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="outline" disabled={isSimulating}>
                                    {isSimulating ? "Simulando..." : "Simular Resultados"}
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                <AlertDialogTitle>Simular Resultados?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Esta ação irá gerar resultados aleatórios para TODAS as partidas agendadas. Isso não pode ser desfeito.
                                </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleSimulation(onSimulate)}>Sim, simular</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    )}
                    
                    {isKnockoutOnly && (
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="outline" disabled={isSimulating || knockoutStageFinished}>
                                    {isSimulating ? "Simulando..." : "Simular Mata-Mata"}
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                <AlertDialogTitle>Simular Todo o Mata-Mata?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Esta ação irá gerar resultados aleatórios para TODAS as fases eliminatórias do torneio, incluindo pênaltis, até a final.
                                </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleSimulation(onSimulateKnockout)}>Sim, simular tudo</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    )}
                    
                    {isGroupKnockout && (
                        <>
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="outline" disabled={isSimulating}>
                                        {isSimulating ? "Simulando..." : "Simular Fase de Grupos"}
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                    <AlertDialogTitle>Simular Resultados da Fase de Grupos?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Esta ação irá gerar resultados aleatórios para TODAS as partidas agendadas da fase de grupos. Isso não pode ser desfeito.
                                    </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleSimulation(onSimulate)}>Sim, simular</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="outline" disabled={isSimulating || knockoutStageFinished}>
                                        {isSimulating ? "Simulando..." : "Simular Fase Final"}
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                    <AlertDialogTitle>Simular Toda a Fase Final?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Esta ação irá gerar resultados aleatórios para TODAS as fases eliminatórias do torneio, incluindo pênaltis, até a final.
                                    </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleSimulation(onSimulateKnockout)}>Sim, simular tudo</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </>
                    )}

                    {isUefaType && (
                         <>
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="outline" disabled={isSimulating || leagueStageFinished}>
                                        {isSimulating ? "Simulando..." : "Simular Fase de Liga"}
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                    <AlertDialogTitle>Simular Resultados da Fase de Liga?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Esta ação irá gerar resultados aleatórios para as 7 rodadas da Fase de Liga. Isso não pode ser desfeito.
                                    </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleSimulation(async () => simulateLeagueStage(championship.id))}>Sim, simular</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                             <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="outline" disabled={isSimulating || !leagueStageFinished || !playoffsExist || playoffsFinished}>
                                        {isSimulating ? "Simulando..." : "Simular Playoffs (Fase 2)"}
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                    <AlertDialogTitle>Simular Resultados dos Playoffs?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Esta ação irá gerar resultados aleatórios para os jogos dos playoffs (repescagem). Isso não pode ser desfeito.
                                    </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleSimulation(async () => simulatePlayoffs(championship.id))}>Sim, simular playoffs</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="outline" disabled={isSimulating || !knockoutStageExists || knockoutStageFinished}>
                                        {isSimulating ? "Simulando..." : "Simular Fase 3 (Mata-Mata)"}
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                    <AlertDialogTitle>Simular Fase 3 (Mata-Mata)?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                       Esta ação irá gerar resultados aleatórios para a próxima fase eliminatória do torneio.
                                    </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleSimulation(onSimulateKnockout)}>Sim, simular mata-mata</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                         </>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

