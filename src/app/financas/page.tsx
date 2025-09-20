

"use client";

import React, { useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { Home, ChevronRight, DollarSign, Wallet, TrendingUp, TrendingDown, Info, Scale, Check, BadgeEuro, HandCoins, Banknote as BanknoteIcon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useFinancialsManager, type FinancialRules, type FinancialSettings } from '@/hooks/use-financials-manager';
import { useChampionships, type Championship, type Participant, type TeamDataWithGroup } from '@/context/championships-context';
import { calculateFinancialStatement } from '@/hooks/use-championships-manager';
import { useCurrency } from '@/hooks/use-currency';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import FinancialStatement from '@/components/plantel/financial-statement';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from '@/hooks/use-toast';
import HeaderProfileMenu from '@/components/layout/header-profile-menu';
import { useCurrentUser } from '@/hooks/use-current-user';


export default function FinancasPage() {
    const { settings: financialSettings, isInitialized: financialsInitialized } = useFinancialsManager();
    const { 
        championships, 
        participants, 
        isInitialized: champsInitialized, 
        updateTeam, 
        getParticipantFinancialSummary, 
        recordInitialPayments,
        payAllInitialFees,
        deductAllSalaries,
    } = useChampionships();
    const { formatCurrency } = useCurrency();
    const { toast } = useToast();
    const { adminUser } = useCurrentUser();
    const isUserAdmin = adminUser?.role === 'ADM';

    const [isClient, setIsClient] = React.useState(false);
    React.useEffect(() => {
        setIsClient(true);
    }, []);
    
    const isInitialized = financialsInitialized && champsInitialized;
    
    const activeParticipants = useMemo(() => {
        if (!isInitialized) return [];
        return participants.filter(p => p.status === 'Ativo');
    }, [participants, isInitialized]);
    
    const activeChampionships = useMemo(() => {
        if (!isInitialized) return [];
        return championships.filter(c => !c.finished);
    }, [championships, isInitialized]);

    const handleRecordInitialPayments = useCallback((championshipId: string, teamId: string) => {
        recordInitialPayments(championshipId, teamId);
    }, [recordInitialPayments]);

    const handlePayAllFees = () => {
        payAllInitialFees();
        toast({
            title: "Pagamentos Realizados!",
            description: "Todas as cotas de TV e patrocínios pendentes foram creditados aos orçamentos das equipes.",
        });
    };

    const handleDeductAllSalaries = () => {
        deductAllSalaries();
        toast({
            title: "Salários Deduzidos!",
            description: "Todos os salários pendentes da temporada foram deduzidos dos orçamentos das equipes.",
        });
    }

    const renderContent = () => {
         if (!isInitialized) {
            return (
                <div className="space-y-4">
                    {Array.from({length: 3}).map((_, i) => <Skeleton key={i} className="h-40 w-full" />)}
                </div>
            )
        }
        
        return (
             <Accordion type="multiple" className="w-full space-y-4">
                {activeParticipants.map(participant => (
                     <ParticipantFinancials 
                        key={participant.id}
                        participant={participant}
                        championships={activeChampionships}
                        financialSettings={financialSettings}
                        formatCurrency={formatCurrency}
                        handleRecordInitialPayments={handleRecordInitialPayments}
                        getParticipantFinancialSummary={getParticipantFinancialSummary}
                     />
                ))}
             </Accordion>
        )
    };

    return (
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
            <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
                <div className="flex items-center gap-2">
                    <Link href="/" className="text-muted-foreground hover:text-foreground">
                        <Home className="h-5 w-5" />
                    </Link>
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    <span className="font-semibold text-foreground">Finanças</span>
                </div>
                <div className="ml-auto flex items-center gap-2">
                    <HeaderProfileMenu />
                </div>
            </header>
            <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-6">
                {isUserAdmin && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><BanknoteIcon/>Ações Financeiras Globais</CardTitle>
                            <CardDescription>Execute ações financeiras para todos os participantes da liga de uma só vez.</CardDescription>
                        </CardHeader>
                        <CardContent className="flex flex-wrap gap-4">
                            {isClient && (
                                <>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button disabled={championships.length === 0}>
                                                <HandCoins className="mr-2 h-4 w-4"/> Pagar Cotas e Patrocínios (Todos)
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>Pagar todas as Cotas e Patrocínios?</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    Esta ação irá creditar os valores de Cota de TV e Patrocínio para TODAS as equipes em TODAS as competições que ainda não receberam. Esta ação é irreversível. Deseja continuar?
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                <AlertDialogAction onClick={handlePayAllFees}>Sim, pagar tudo</AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button variant="destructive" disabled={championships.length === 0}>
                                                <DollarSign className="mr-2 h-4 w-4"/> Deduzir Salários da Temporada (Todos)
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>Deduzir todos os Salários?</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    Esta ação irá calcular e deduzir os salários de TODAS as equipes que ainda não tiveram os salários descontados nesta temporada. Esta ação é irreversível. Deseja continuar?
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                <AlertDialogAction onClick={handleDeductAllSalaries}>Sim, deduzir salários</AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </>
                            )}
                        </CardContent>
                    </Card>
                )}

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><DollarSign/> Extrato Financeiro dos Managers</CardTitle>
                        <CardDescription>Acompanhe as receitas, despesas e o balanço financeiro de cada participante ativo por competição.</CardDescription>
                    </CardHeader>
                    <CardContent>
                       {renderContent()}
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}

const getFormatName = (type: string) => {
    switch(type) {
        case 'pontos-corridos': return 'Pontos Corridos';
        case 'mata-mata': return 'Mata-Mata';
        case 'grupos-mata-mata': return 'Grupos + Mata-Mata';
        case 'chaves-cruzadas': return 'Chaves Cruzadas';
        case 'torneio-extra': return 'Torneio Extra';
        default: return 'Desconhecido';
    }
}

const ParticipantFinancials = ({ participant, championships, financialSettings, formatCurrency, handleRecordInitialPayments, getParticipantFinancialSummary }: {
    participant: Participant;
    championships: Championship[];
    financialSettings: FinancialSettings;
    formatCurrency: (value: number) => string;
    handleRecordInitialPayments: (championshipId: string, teamId: string) => void;
    getParticipantFinancialSummary: (participant: Participant, financialSettings: FinancialSettings) => { totalRevenue: number; totalExpenses: number; competitionBalance: number, finalBalance: number; };
}) => {

     const globalFinancials = useMemo(() => {
        return getParticipantFinancialSummary(participant, financialSettings);
    }, [participant, financialSettings, getParticipantFinancialSummary, championships]);


    return (
        <AccordionItem value={participant.id} className="border rounded-lg bg-card">
            <AccordionTrigger className="p-4 hover:bg-muted/50 rounded-md">
                <div className="flex items-center gap-4 w-full">
                    <div className="flex-1 flex items-center gap-4">
                        <Avatar className="h-12 w-12 border">
                            <AvatarImage src={`https://api.dicebear.com/8.x/bottts/svg?seed=${participant.psnId}`} alt={participant.manager} />
                            <AvatarFallback>{participant.manager.slice(0,2)}</AvatarFallback>
                        </Avatar>
                        <div>
                            <h3 className="font-semibold text-lg">{participant.manager}</h3>
                            <p className="text-sm text-muted-foreground">{participant.teamsInfo.map(ti => ti.team.name).join(', ')}</p>
                        </div>
                    </div>
                     <div className="grid grid-cols-3 gap-x-8 text-center text-sm mr-8">
                        <div>
                            <p className="text-green-600 font-semibold">{formatCurrency(globalFinancials.totalRevenue)}</p>
                            <p className="text-xs text-muted-foreground">Receita (Comp.)</p>
                        </div>
                        <div>
                            <p className="text-red-600 font-semibold">{formatCurrency(globalFinancials.totalExpenses)}</p>
                            <p className="text-xs text-muted-foreground">Despesa (Comp.)</p>
                        </div>
                         <div>
                            <p className="font-bold">{formatCurrency(globalFinancials.finalBalance + globalFinancials.competitionBalance)}</p>
                            <p className="text-xs text-muted-foreground">Balanço Final</p>
                        </div>
                    </div>
                </div>
            </AccordionTrigger>
            <AccordionContent className="p-4 pt-0">
                {championships.length > 0 ? (
                    <div className="space-y-4">
                        {championships.map(champ => {
                            const participantTeamInChamp = champ.teams.find(t => t.manager === participant.manager);
                            if (!participantTeamInChamp) return null;
                            
                            const rules = financialSettings[champ.settings.type as keyof typeof financialSettings];
                            if (!rules) return <p key={champ.id}>Regras não encontradas</p>;

                            const statement = calculateFinancialStatement(participantTeamInChamp, champ, rules, formatCurrency);

                            return (
                                <Card key={champ.id} className="bg-background">
                                    <CardHeader>
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <CardTitle className="text-base flex items-center gap-2">
                                                    {champ.settings.name}
                                                </CardTitle>
                                                <CardDescription>
                                                    {getFormatName(champ.settings.type)} • Extrato da equipe {participantTeamInChamp.name}
                                                </CardDescription>
                                            </div>
                                             <Badge variant={champ.finished ? "secondary" : "default"}>
                                                {champ.finished ? "Finalizado" : "Em Andamento"}
                                            </Badge>
                                        </div>
                                    </CardHeader>
                                    <CardContent>
                                        <FinancialStatement 
                                            statement={statement} 
                                            formatCurrency={formatCurrency}
                                            onInitialPayment={() => handleRecordInitialPayments(champ.id, participantTeamInChamp.id!)}
                                        />
                                    </CardContent>
                                </Card>
                            )
                        })}
                    </div>
                ) : (
                    <p className="text-center text-muted-foreground py-4">Nenhum campeonato em andamento para exibir.</p>
                )}
            </AccordionContent>
        </AccordionItem>
    );
};
