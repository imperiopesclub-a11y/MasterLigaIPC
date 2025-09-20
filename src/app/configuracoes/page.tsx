

"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Home, ChevronRight, Settings, Upload, CheckCircle, FileText, Image as ImageIcon, VenetianMask, Users, Palette, Store, UserPlus, DollarSign, Percent, ListPlus, PiggyBank, Award, Trophy, Crown, Gamepad2, Flag, Edit, Trash2, Coins, BarChartHorizontal, UserRoundPlus, Package, Swords, Shield, Repeat, Sigma, Wrench, Gavel, Calendar as CalendarIcon, Clock, Lock, Save, UserCog, History, Dices, AlertTriangle, Eye, XCircle, Shirt, Medal, Landmark, Bot, Star, Newspaper } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import NextImage from 'next/image';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { Alert, AlertDescription, AlertTitle as AlertTitleUI } from '@/components/ui/alert';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import type { Currency } from '@/hooks/use-currency';
import { useUsersManager, type User, type NewUserCreationData } from '@/hooks/use-users-manager';
import EditUserModal from '@/components/users/edit-user-modal';
import AddUserModal from '@/components/users/add-user-modal';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle as AlertDialogTitleDialog, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import ImportFreeAgentsTab from '@/components/configuracoes/import-free-agents-tab';
import ImportPacksTab from '@/components/configuracoes/import-packs-tab';
import { useFinancialsManager, type FinancialSettings, type FinancialRules } from '@/hooks/use-financials-manager';
import { useCurrency } from '@/hooks/use-currency';
import { useLeagueSettings, type FreeAgentValueRule, type LeagueSettings as LeagueSettingsType } from '@/hooks/use-league-settings';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format, setHours, setMinutes, parseISO } from 'date-fns';
import { useChampionships } from '@/context/championships-context';
import type { Player } from '@/hooks/use-championships-manager';
import { useImpersonation } from '@/hooks/use-impersonation';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCurrentUser } from '@/hooks/use-current-user';
import DraftElencosModal from '@/components/packs/draft-elencos-modal';
import ViewPackModal from '@/components/packs/view-pack-modal';
import { dbManager } from '@/lib/idb-manager';
import ShieldsTab from '@/components/configuracoes/shields-tab';
import FlagsTab from '@/components/configuracoes/flags-tab';
import UniformsTab from '@/components/configuracoes/uniforms-tab';
import TrophiesTab from '@/components/configuracoes/trophies-tab';
import CompetitionsTab from '@/components/configuracoes/competitions-tab';
import StadiumsTab from '@/components/configuracoes/stadiums-tab';
import HeaderProfileMenu from '@/components/layout/header-profile-menu';
import NewsSourcesTab from '@/components/configuracoes/news-sources-tab';


interface AppSettings {
    name: string;
    logoUrl: string;
    theme: 'dark';
    currency: Currency;
}

const defaultAppSettings: AppSettings = {
    name: "LIGADASH",
    logoUrl: "",
    theme: "dark",
    currency: 'EUR',
};

const competitionTypes = [
    { key: 'pontos-corridos', name: 'Pontos Corridos' },
    { key: 'grupos-mata-mata', name: 'Grupos + Mata-Mata' },
    { key: 'mata-mata', name: 'Mata-Mata' },
    { key: 'chaves-cruzadas', name: 'Chaves Cruzadas' },
    { key: 'torneio-extra', name: 'Torneio Extra' },
] as const;


export default function ConfiguracoesPage() {
    const { toast } = useToast();
    const { formatCurrency } = useCurrency();
    const [globalAppSettings, setGlobalAppSettings] = useLocalStorage<AppSettings>('ligadash_app_settings', defaultAppSettings);
    const { users, addUser, updateUser, deleteUser, clearAllUsers, isInitialized: usersInitialized } = useUsersManager();
    const { settings: globalFinancialSettings, updateSettings: updateGlobalFinancialSettings, isInitialized: financialsInitialized } = useFinancialsManager();
    const { settings: globalLeagueSettings, updateSettings: updateGlobalLeagueSettings, isInitialized: leagueSettingsInitialized } = useLeagueSettings();
    const { participants, endSeason } = useChampionships();
    const { adminUser } = useCurrentUser();
    const { impersonatedParticipantId, setImpersonatedParticipantId } = useImpersonation();
    
    // Local state for UI components, synced with the hook's state
    const [localAppSettings, setLocalAppSettings] = useState<AppSettings>(globalAppSettings);
    const [localLeagueSettings, setLocalLeagueSettings] = useState<LeagueSettingsType>(globalLeagueSettings);
    const [localFinancialSettings, setLocalFinancialSettings] = useState<FinancialSettings>(globalFinancialSettings);
    const [isClient, setIsClient] = useState(false);

    const isInitialized = financialsInitialized && leagueSettingsInitialized && usersInitialized;

    const sortedUsers = useMemo(() => {
        return [...users].sort((a, b) => {
            if (a.role === 'ADM' && b.role !== 'ADM') return -1;
            if (a.role !== 'ADM' && b.role === 'ADM') return 1;
            return a.username.localeCompare(b.username);
        });
    }, [users]);
    
    const handleEndSeason = () => {
        endSeason();
        toast({
            title: "Temporada Finalizada!",
            description: "As finanças foram atualizadas e os campeonatos arquivados. Pronto para começar uma nova temporada!",
        });
    }

    useEffect(() => {
        setIsClient(true);
    }, []);

    // Effect to sync local state with the state from the hook whenever it changes
    useEffect(() => {
        setLocalAppSettings(globalAppSettings);
    }, [globalAppSettings]);

    useEffect(() => {
        setLocalLeagueSettings(globalLeagueSettings);
    }, [globalLeagueSettings]);
    
    useEffect(() => {
        setLocalFinancialSettings(globalFinancialSettings);
    }, [globalFinancialSettings]);


    const handleSaveLeagueSettings = async () => {
        try {
            await updateGlobalLeagueSettings(localLeagueSettings);
            toast({ title: "Configurações Salvas!", description: "As configurações da liga foram atualizadas com sucesso." });
        } catch (error) {
            console.error("Failed to save league settings:", error);
            toast({ title: "Erro ao Salvar", description: "Não foi possível salvar as configurações da liga.", variant: "destructive" });
        }
    };

    const handleSaveAppSettings = () => {
        setGlobalAppSettings(localAppSettings);
        toast({
            title: "Configurações Salvas!",
            description: "A aparência da aplicação foi atualizada.",
        });
    };
    
    const handleLogoFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            if (!file.type.startsWith('image/')) {
                toast({
                    title: "Arquivo Inválido",
                    description: "Por favor, selecione um arquivo de imagem.",
                    variant: "destructive"
                });
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => {
                setLocalAppSettings(prev => ({...prev, logoUrl: reader.result as string}));
            };
            reader.readAsDataURL(file);
        }
    };
    
    const handleAddUser = (data: NewUserCreationData) => {
        addUser(data);
        toast({
            title: "Usuário Criado!",
            description: `A conta para ${data.username} foi criada com sucesso.`
        });
    };

    const handleSaveUser = (updatedData: User) => {
        updateUser(updatedData);
        toast({
            title: "Usuário Atualizado!",
            description: `As informações de ${updatedData.username} foram salvas.`,
        });
    };
    
    const handleDeleteUser = (userId: string, username: string) => {
        deleteUser(userId);
        toast({
            title: "Usuário Excluído!",
            description: `O usuário ${username} foi removido.`,
            variant: "destructive"
        });
    };

    const handleClearUsers = () => {
        clearAllUsers();
        toast({
            title: "Contas Locais Resetadas!",
            description: 'As contas de usuário locais foram removidas. Recarregue a página e registre-se novamente.',
            variant: "destructive"
        });
        setTimeout(() => window.location.reload(), 1500);
    }
    
    const handleFinancialSettingsChange = (
      type: keyof FinancialSettings,
      field: keyof FinancialRules,
      value: number | string
    ) => {
        const numericValue = typeof value === 'string' ? parseFloat(value) : value;
        if(isNaN(numericValue)) return;
        
        setLocalFinancialSettings(prevSettings => {
            const newSettings = JSON.parse(JSON.stringify(prevSettings)); // Deep copy
            newSettings[type][field] = numericValue;
            return newSettings;
        });
    };

    const handlePositionPrizeChange = (
      type: keyof FinancialSettings,
      positionKey: keyof FinancialRules['positionPrizes'],
      value: number | string
    ) => {
         const numericValue = typeof value === 'string' ? parseFloat(value) : value;
        if(isNaN(numericValue)) return;
        setLocalFinancialSettings(prev => ({
            ...prev,
            [type]: {
                ...prev[type],
                positionPrizes: {
                    ...prev[type].positionPrizes,
                    [positionKey]: numericValue,
                }
            }
        }));
    }
    
    const handleSaveFinancialSettings = () => {
        updateGlobalFinancialSettings(localFinancialSettings);
        toast({ title: "Regras Financeiras Salvas!", description: "As regras para todas as competições foram atualizadas." });
    }

    const handleDateTimeChange = (
      field: keyof LeagueSettingsType, 
      date: Date | undefined, 
      time: string
    ) => {
      if (!date) {
        setLocalLeagueSettings(prev => ({ ...prev, [field]: null }));
        return;
      }
      const [hours, minutes] = time.split(':').map(Number);
      const newDate = setMinutes(setHours(date, hours), minutes);
      setLocalLeagueSettings(prev => ({ ...prev, [field]: newDate.toISOString() }));
    };

    const extractTime = (isoString: string | null) => {
        if (!isoString) return '00:00';
        return format(parseISO(isoString), 'HH:mm');
    }

    if (!isClient || !isInitialized) {
        return (
             <div className="flex-1 p-4 sm:p-6 md:p-8 space-y-6">
                 <div className="mx-auto max-w-4xl space-y-6">
                    <Skeleton className="h-48 w-full" />
                    <Skeleton className="h-96 w-full" />
                    <Skeleton className="h-64 w-full" />
                 </div>
            </div>
        )
    }

    return (
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
            <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
                <div className="flex items-center gap-2">
                    <Link href="/" className="text-muted-foreground hover:text-foreground">
                        <Home className="h-5 w-5" />
                    </Link>
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    <span className="font-semibold text-foreground">Configurações</span>
                </div>
                 <div className="ml-auto flex items-center gap-2">
                    <HeaderProfileMenu />
                </div>
            </header>
            <main className="flex-1 p-4 sm:p-6 md:p-8">
                 <Tabs defaultValue="aparencia" className="max-w-4xl mx-auto">
                     <TabsList className="grid w-full grid-cols-4 mb-6">
                        <TabsTrigger value="aparencia"><Palette className="mr-2"/> Aparência</TabsTrigger>
                        <TabsTrigger value="liga"><Settings className="mr-2"/> Geral da Liga</TabsTrigger>
                        <TabsTrigger value="temporada"><History className="mr-2"/> Temporada</TabsTrigger>
                        <TabsTrigger value="usuarios"><Users className="mr-2"/> Contas</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="aparencia">
                        <div className="space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Configurações da Aplicação</CardTitle>
                                    <CardDescription>Gerencie a identidade visual da sua liga.</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    <div className="flex items-center gap-4">
                                        <Label className="w-[150px] shrink-0"><VenetianMask className="inline-block mr-2 h-4 w-4"/>Nome da Aplicação</Label>
                                        <Input 
                                            id="appName" 
                                            value={localAppSettings.name}
                                            onChange={(e) => setLocalAppSettings(prev => ({...prev, name: e.target.value}))}
                                        />
                                    </div>
                                    <div className="flex items-start gap-4">
                                    <Label className="w-[150px] shrink-0 pt-2"><ImageIcon className="inline-block mr-2 h-4 w-4"/>Logo da Aplicação</Label>
                                        <div className="flex-grow flex items-center gap-4">
                                            <div className="flex-shrink-0">
                                                {localAppSettings.logoUrl && (
                                                    <NextImage src={localAppSettings.logoUrl} alt="Prévia da logo" width={64} height={64} className="rounded-lg object-contain border p-1" />
                                                )}
                                            </div>
                                            <div className="flex-grow flex items-center gap-2">
                                                <Input 
                                                    id="appLogo" 
                                                    value={localAppSettings.logoUrl.startsWith('data:') ? 'Arquivo local carregado' : localAppSettings.logoUrl}
                                                    placeholder="https://exemplo.com/logo.png"
                                                    onChange={(e) => setLocalAppSettings(prev => ({...prev, logoUrl: e.target.value}))}
                                                    readOnly={localAppSettings.logoUrl.startsWith('data:')}
                                                />
                                                <Button asChild variant="outline" size="icon">
                                                    <Label htmlFor="logo-upload" className="cursor-pointer">
                                                        <Upload className="h-4 w-4"/>
                                                    </Label>
                                                </Button>
                                                <Input id="logo-upload" type="file" accept="image/*" className="hidden" onChange={handleLogoFileChange} />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <Label className="w-[150px] shrink-0"><DollarSign className="inline-block mr-2 h-4 w-4"/>Moeda Monetária</Label>
                                        <RadioGroup
                                            value={localAppSettings.currency}
                                            onValueChange={(value: Currency) => setLocalAppSettings(prev => ({...prev, currency: value}))}
                                            className="flex-grow grid grid-cols-1 md:grid-cols-3 gap-2"
                                        >
                                            <Label htmlFor="currency-eur" className={cn("block p-2 rounded-lg border-2 cursor-pointer text-center", localAppSettings.currency === 'EUR' && "border-primary")}>
                                                <RadioGroupItem value="EUR" id="currency-eur" className="sr-only" />
                                                <span className="font-semibold text-sm">€ EURO</span>
                                            </Label>
                                            <Label htmlFor="currency-usd" className={cn("block p-2 rounded-lg border-2 cursor-pointer text-center", localAppSettings.currency === 'USD' && "border-primary")}>
                                                <RadioGroupItem value="USD" id="currency-usd" className="sr-only" />
                                                <span className="font-semibold text-sm">$ DÓLAR</span>
                                            </Label>
                                            <Label htmlFor="currency-brl" className={cn("block p-2 rounded-lg border-2 cursor-pointer text-center", localAppSettings.currency === 'BRL' && "border-primary")}>
                                                <RadioGroupItem value="BRL" id="currency-brl" className="sr-only" />
                                                <span className="font-semibold text-sm">R$ REAL</span>
                                            </Label>
                                        </RadioGroup>
                                    </div>
                                    <Button onClick={handleSaveAppSettings}>Salvar Aparência</Button>
                                </CardContent>
                            </Card>
                            {adminUser?.role === 'ADM' && (
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2"><UserCog/>Modo de Teste (Personificação)</CardTitle>
                                        <CardDescription>Assuma o papel de outro manager para testar o mercado, leilões e outras funcionalidades interativas.</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="flex items-center gap-4">
                                            <Label className="w-[150px]">Atuar como:</Label>
                                            <Select
                                                value={impersonatedParticipantId || 'admin'}
                                                onValueChange={(id) => setImpersonatedParticipantId(id === 'admin' ? null : id)}
                                            >
                                                <SelectTrigger className="flex-1">
                                                    <SelectValue placeholder="Selecione um manager..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="admin">Você (Administrador)</SelectItem>
                                                    <Separator/>
                                                    {participants.filter(p => p.status === 'Ativo').map(p => (
                                                        <SelectItem key={p.id} value={p.id}>{p.manager}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </CardContent>
                                </Card>
                            )}
                        </div>
                    </TabsContent>
                    
                    <TabsContent value="liga">
                         <div className="space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Configurações Gerais da Liga</CardTitle>
                                    <CardDescription>Controle o status do mercado, leilão e outras regras gerais.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <Tabs defaultValue="periodos" className="w-full">
                                        <TabsList className="grid w-full grid-cols-9">
                                            <TabsTrigger value="periodos">Períodos</TabsTrigger>
                                            <TabsTrigger value="elencos">Elencos</TabsTrigger>
                                            <TabsTrigger value="escudos">Escudos</TabsTrigger>
                                            <TabsTrigger value="bandeiras">Bandeiras</TabsTrigger>
                                            <TabsTrigger value="uniformes">Uniformes</TabsTrigger>
                                            <TabsTrigger value="estadios">Estádios</TabsTrigger>
                                            <TabsTrigger value="trofeus">Troféus</TabsTrigger>
                                            <TabsTrigger value="competicoes">Competições</TabsTrigger>
                                            <TabsTrigger value="noticias"><Newspaper className="mr-2 h-4 w-4"/>Notícias</TabsTrigger>
                                        </TabsList>
                                        <TabsContent value="periodos" className="pt-6 space-y-6">
                                            <Card>
                                                <CardHeader>
                                                    <CardTitle>Períodos e Status dos Eventos</CardTitle>
                                                    <CardDescription>Defina as datas de início/fim ou force a abertura/fechamento dos eventos manualmente.</CardDescription>
                                                </CardHeader>
                                                <CardContent className="space-y-4">
                                                    {/* Season Period */}
                                                    <div className="space-y-4 p-4 border rounded-lg">
                                                        <Label className="font-semibold md:col-span-2"><Trophy className="inline-block mr-2 h-4 w-4" /> Período da Temporada</Label>
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                            <div className="flex flex-col space-y-1"><Label>Data de Início</Label><Popover><PopoverTrigger asChild><Button variant="outline" className="w-full justify-start text-left font-normal"><CalendarIcon className="mr-2 h-4 w-4" />{localLeagueSettings.seasonStart ? format(new Date(localLeagueSettings.seasonStart), 'PPP') : 'Definir data'}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={localLeagueSettings.seasonStart ? new Date(localLeagueSettings.seasonStart) : undefined} onSelect={(date) => handleDateTimeChange('seasonStart', date, extractTime(localLeagueSettings.seasonStart))} /></PopoverContent></Popover></div>
                                                            <div className="flex flex-col space-y-1"><Label>Data de Fim</Label><Popover><PopoverTrigger asChild><Button variant="outline" className="w-full justify-start text-left font-normal"><CalendarIcon className="mr-2 h-4 w-4" />{localLeagueSettings.seasonEnd ? format(new Date(localLeagueSettings.seasonEnd), 'PPP') : 'Definir data'}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={localLeagueSettings.seasonEnd ? new Date(localLeagueSettings.seasonEnd) : undefined} onSelect={(date) => handleDateTimeChange('seasonEnd', date, extractTime(localLeagueSettings.seasonEnd))} /></PopoverContent></Popover></div>
                                                        </div>
                                                    </div>
                                                    {/* Market Period */}
                                                    <div className="space-y-4 p-4 border rounded-lg">
                                                        <Label className="font-semibold flex items-center gap-2"><Store className="h-4 w-4" /> Controle do Mercado</Label>
                                                        <div className="flex items-center space-x-2">
                                                            <Switch id="market-switch" checked={localLeagueSettings.isMarketOpen} onCheckedChange={(checked) => setLocalLeagueSettings(prev => ({...prev, isMarketOpen: checked}))} />
                                                            <Label htmlFor="market-switch">Forçar Abertura do Mercado</Label>
                                                        </div>
                                                        <div className="flex items-center space-x-2">
                                                            <Switch id="allow-high-ovr-purchase" checked={localLeagueSettings.allowHighOverallPurchase} onCheckedChange={(checked) => setLocalLeagueSettings(prev => ({...prev, allowHighOverallPurchase: checked}))} />
                                                            <Label htmlFor="allow-high-ovr-purchase" className="flex items-center gap-1">Permitir Compra Direta de Estrelas <Star className="h-3 w-3 text-yellow-500 fill-yellow-500"/> (OVR 85+)</Label>
                                                        </div>
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                            <div className="flex flex-col space-y-1"><Label>Data de Início</Label><div className="flex gap-2"><Popover><PopoverTrigger asChild><Button variant="outline" className="flex-1 justify-start text-left font-normal"><CalendarIcon className="mr-2 h-4 w-4" />{localLeagueSettings.marketStart ? format(new Date(localLeagueSettings.marketStart), 'PPP') : 'Data'}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={localLeagueSettings.marketStart ? new Date(localLeagueSettings.marketStart) : undefined} onSelect={(date) => handleDateTimeChange('marketStart', date, extractTime(localLeagueSettings.marketStart))} /></PopoverContent></Popover><Input type="time" className="w-[120px]" value={extractTime(localLeagueSettings.marketStart)} onChange={(e) => handleDateTimeChange('marketStart', localLeagueSettings.marketStart ? new Date(localLeagueSettings.marketStart) : new Date(), e.target.value)} /></div></div>
                                                            <div className="flex flex-col space-y-1"><Label>Data de Fim</Label><div className="flex gap-2"><Popover><PopoverTrigger asChild><Button variant="outline" className="flex-1 justify-start text-left font-normal"><CalendarIcon className="mr-2 h-4 w-4" />{localLeagueSettings.marketEnd ? format(new Date(localLeagueSettings.marketEnd), 'PPP') : 'Data'}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={localLeagueSettings.marketEnd ? new Date(localLeagueSettings.marketEnd) : undefined} onSelect={(date) => handleDateTimeChange('marketEnd', date, extractTime(localLeagueSettings.marketEnd))} /></PopoverContent></Popover><Input type="time" className="w-[120px]" value={extractTime(localLeagueSettings.marketEnd)} onChange={(e) => handleDateTimeChange('marketEnd', localLeagueSettings.marketEnd ? new Date(localLeagueSettings.marketEnd) : new Date(), e.target.value)} /></div></div>
                                                        </div>
                                                    </div>
                                                    {/* Auction Period */}
                                                    <div className="space-y-4 p-4 border rounded-lg">
                                                        <Label className="font-semibold flex items-center gap-2"><Gavel className="h-4 w-4" /> Controle do Leilão</Label>
                                                        <div className="flex items-center space-x-2">
                                                            <Switch id="auction-switch" checked={localLeagueSettings.isAuctionOpen} onCheckedChange={(checked) => setLocalLeagueSettings(prev => ({...prev, isAuctionOpen: checked}))} />
                                                            <Label htmlFor="auction-switch">Forçar Abertura do Leilão</Label>
                                                        </div>
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                             <div className="flex flex-col space-y-1"><Label>Data de Início</Label><div className="flex gap-2"><Popover><PopoverTrigger asChild><Button variant="outline" className="flex-1 justify-start text-left font-normal"><CalendarIcon className="mr-2 h-4 w-4" />{localLeagueSettings.auctionStart ? format(new Date(localLeagueSettings.auctionStart), 'PPP') : 'Data'}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={localLeagueSettings.auctionStart ? new Date(localLeagueSettings.auctionStart) : undefined} onSelect={(date) => handleDateTimeChange('auctionStart', date, extractTime(localLeagueSettings.auctionStart))} /></PopoverContent></Popover><Input type="time" className="w-[120px]" value={extractTime(localLeagueSettings.auctionStart)} onChange={(e) => handleDateTimeChange('auctionStart', localLeagueSettings.auctionStart ? new Date(localLeagueSettings.auctionStart) : new Date(), e.target.value)} /></div></div>
                                                             <div className="flex flex-col space-y-1"><Label>Data de Fim</Label><div className="flex gap-2"><Popover><PopoverTrigger asChild><Button variant="outline" className="flex-1 justify-start text-left font-normal"><CalendarIcon className="mr-2 h-4 w-4" />{localLeagueSettings.auctionEnd ? format(new Date(localLeagueSettings.auctionEnd), 'PPP') : 'Data'}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={localLeagueSettings.auctionEnd ? new Date(localLeagueSettings.auctionEnd) : undefined} onSelect={(date) => handleDateTimeChange('auctionEnd', date, extractTime(localLeagueSettings.auctionEnd))} /></PopoverContent></Popover><Input type="time" className="w-[120px]" value={extractTime(localLeagueSettings.auctionEnd)} onChange={(e) => handleDateTimeChange('auctionEnd', localLeagueSettings.auctionEnd ? new Date(localLeagueSettings.auctionEnd) : new Date(), e.target.value)} /></div></div>
                                                        </div>
                                                        <div>
                                                            <Label htmlFor="turn-duration">Duração do Turno (segundos)</Label>
                                                            <Input
                                                                id="turn-duration"
                                                                type="number"
                                                                value={localLeagueSettings.auctionTurnDuration || 60}
                                                                onChange={(e) => setLocalLeagueSettings({ ...localLeagueSettings, auctionTurnDuration: parseInt(e.target.value, 10) || 60 })}
                                                            />
                                                        </div>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        </TabsContent>
                                        <TabsContent value="elencos" className="pt-6 space-y-6">
                                            <Card>
                                                <CardHeader>
                                                    <CardTitle>Fonte dos Elencos</CardTitle>
                                                    <CardDescription>
                                                        Escolha como os elencos iniciais serão definidos para os campeonatos.
                                                    </CardDescription>
                                                </CardHeader>
                                                <CardContent>
                                                    <RadioGroup
                                                        value={localLeagueSettings.squadSource}
                                                        onValueChange={(value: 'packs' | 'draft') => setLocalLeagueSettings(prev => ({...prev, squadSource: value}))}
                                                        className="space-y-2"
                                                    >
                                                        <Label htmlFor="source-packs" className="flex items-start gap-4 rounded-lg border p-4 cursor-pointer hover:bg-muted/50">
                                                            <RadioGroupItem value="packs" id="source-packs" className="mt-1"/>
                                                            <div className="flex-1">
                                                                <p className="font-semibold">Packs de Elenco Importados</p>
                                                                <p className="text-sm text-muted-foreground">Os managers escolhem um elenco a partir de uma lista de packs de jogadores importados via CSV.</p>
                                                            </div>
                                                        </Label>
                                                        <Label htmlFor="source-draft" className="flex items-start gap-4 rounded-lg border p-4 cursor-pointer hover:bg-muted/50">
                                                            <RadioGroupItem value="draft" id="source-draft" className="mt-1" />
                                                            <div className="flex-1">
                                                                <p className="font-semibold">Draft de Elencos</p>
                                                                <p className="text-sm text-muted-foreground">O sistema gera elencos balanceados automaticamente a partir da lista de jogadores livres e os atribui aos managers.</p>
                                                            </div>
                                                        </Label>
                                                    </RadioGroup>
                                                </CardContent>
                                            </Card>
                                            <ImportPacksTab />
                                            <ImportFreeAgentsTab />
                                        </TabsContent>
                                        <TabsContent value="escudos" className="pt-6 space-y-6">
                                        <ShieldsTab />
                                        </TabsContent>
                                        <TabsContent value="bandeiras" className="pt-6 space-y-6">
                                        <FlagsTab />
                                        </TabsContent>
                                        <TabsContent value="uniformes" className="pt-6 space-y-6">
                                        <UniformsTab />
                                        </TabsContent>
                                        <TabsContent value="estadios" className="pt-6 space-y-6">
                                        <StadiumsTab />
                                        </TabsContent>
                                        <TabsContent value="trofeus" className="pt-6 space-y-6">
                                        <TrophiesTab />
                                        </TabsContent>
                                        <TabsContent value="competicoes" className="pt-6 space-y-6">
                                        <CompetitionsTab />
                                        </TabsContent>
                                        <TabsContent value="noticias" className="pt-6 space-y-6">
                                        <NewsSourcesTab />
                                        </TabsContent>
                                    </Tabs>
                                </CardContent>
                            </Card>
                            <Button onClick={handleSaveLeagueSettings} className="w-full mt-6">
                                <Save className="mr-2 h-4 w-4" /> Salvar Configurações da Liga
                            </Button>
                        </div>
                    </TabsContent>
                    
                    <TabsContent value="temporada">
                        <div className="space-y-6">
                             <Card>
                                <CardHeader>
                                    <CardTitle>Finanças da Temporada</CardTitle>
                                    <CardDescription>Defina os prêmios e multas para cada tipo de competição de forma independente.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                     <Tabs defaultValue="pontos-corridos" className="w-full">
                                        <TabsList className="grid w-full grid-cols-5">
                                            {competitionTypes.map(type => (
                                                <TabsTrigger key={type.key} value={type.key}>{type.name}</TabsTrigger>
                                            ))}
                                        </TabsList>
                                        {competitionTypes.map(type => (
                                            <TabsContent key={type.key} value={type.key} className="pt-4">
                                                <div className="space-y-4">
                                                    {/* Prêmios e Cotas */}
                                                    <Label className="text-lg font-semibold">Prêmios e Cotas</Label>
                                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                                        <div className="space-y-2">
                                                            <Label>Cota de TV</Label>
                                                            <Input type="number" value={localFinancialSettings[type.key]?.tvCota || 0} onChange={(e) => handleFinancialSettingsChange(type.key, 'tvCota', e.target.value)} />
                                                        </div>
                                                        <div className="space-y-2">
                                                            <Label>Patrocínio</Label>
                                                            <Input type="number" value={localFinancialSettings[type.key]?.sponsorship || 0} onChange={(e) => handleFinancialSettingsChange(type.key, 'sponsorship', e.target.value)} />
                                                        </div>
                                                        <div className="space-y-2">
                                                            <Label>Prêmio por Vitória</Label>
                                                            <Input type="number" value={localFinancialSettings[type.key]?.winPrize || 0} onChange={(e) => handleFinancialSettingsChange(type.key, 'winPrize', e.target.value)} />
                                                        </div>
                                                        <div className="space-y-2">
                                                            <Label>Prêmio por Empate</Label>
                                                            <Input type="number" value={localFinancialSettings[type.key]?.drawPrize || 0} onChange={(e) => handleFinancialSettingsChange(type.key, 'drawPrize', e.target.value)} />
                                                        </div>
                                                        <div className="space-y-2">
                                                            <Label>Prêmio por Gol</Label>
                                                            <Input type="number" value={localFinancialSettings[type.key]?.goalPrize || 0} onChange={(e) => handleFinancialSettingsChange(type.key, 'goalPrize', e.target.value)} />
                                                        </div>
                                                        <div className="space-y-2">
                                                            <Label>Prêmio por Jogo</Label>
                                                            <Input type="number" value={localFinancialSettings[type.key]?.gamePrize || 0} onChange={(e) => handleFinancialSettingsChange(type.key, 'gamePrize', e.target.value)} />
                                                        </div>
                                                    </div>
                                                    {/* Prêmios por Posição */}
                                                    <Separator className="my-4"/>
                                                    <Label className="text-lg font-semibold">Prêmios por Posição Final</Label>
                                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-2">
                                                    {Object.entries(localFinancialSettings[type.key]?.positionPrizes || {}).map(([posKey, value]) => (
                                                        <div className="space-y-2" key={posKey}>
                                                            <Label>
                                                                {posKey.charAt(0).toUpperCase() + posKey.slice(1).replace(/([A-Z])/g, ' $1').replace('Place', 'º Lugar').replace('champion', 'Campeão')}
                                                            </Label>
                                                            <Input type="number" value={value as number} onChange={(e) => handlePositionPrizeChange(type.key, posKey as keyof FinancialRules['positionPrizes'], e.target.value)} />
                                                        </div>
                                                    ))}
                                                    </div>
                                                     {/* Premiação por Competição */}
                                                    <Separator className="my-4"/>
                                                    <Label className="text-lg font-semibold">Premiação por Competição</Label>
                                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-2">
                                                         <div className="space-y-2">
                                                            <Label>Melhor Ataque</Label>
                                                            <Input type="number" value={localFinancialSettings[type.key]?.bestAttackPrize || 0} onChange={(e) => handleFinancialSettingsChange(type.key, 'bestAttackPrize', e.target.value)} />
                                                        </div>
                                                        <div className="space-y-2">
                                                            <Label>Melhor Defesa</Label>
                                                            <Input type="number" value={localFinancialSettings[type.key]?.bestDefensePrize || 0} onChange={(e) => handleFinancialSettingsChange(type.key, 'bestDefensePrize', e.target.value)} />
                                                        </div>
                                                    </div>
                                                     {/* Multas e Salários */}
                                                    <Separator className="my-4"/>
                                                    <Label className="text-lg font-semibold">Multas e Salários</Label>
                                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-2">
                                                        <div className="space-y-2">
                                                            <Label>Multa por Cartão Amarelo</Label>
                                                            <Input type="number" value={localFinancialSettings[type.key]?.yellowCardFine || 0} onChange={(e) => handleFinancialSettingsChange(type.key, 'yellowCardFine', e.target.value)} />
                                                        </div>
                                                        <div className="space-y-2">
                                                            <Label>Multa por Cartão Vermelho</Label>
                                                            <Input type="number" value={localFinancialSettings[type.key]?.redCardFine || 0} onChange={(e) => handleFinancialSettingsChange(type.key, 'redCardFine', e.target.value)} />
                                                        </div>
                                                        <div className="space-y-2">
                                                            <Label>Multa por W.O.</Label>
                                                            <Input type="number" value={localFinancialSettings[type.key]?.woFine || 0} onChange={(e) => handleFinancialSettingsChange(type.key, 'woFine', e.target.value)} />
                                                        </div>
                                                        <div className="space-y-2">
                                                            <Label>% Salário sobre Valor de Mercado</Label>
                                                            <Input type="number" value={localFinancialSettings[type.key]?.salaryPercentage || 0} onChange={(e) => handleFinancialSettingsChange(type.key, 'salaryPercentage', e.target.value)} />
                                                        </div>
                                                    </div>
                                                </div>
                                            </TabsContent>
                                        ))}
                                     </Tabs>
                                     <p className="text-muted-foreground text-sm mt-4">Estas regras financeiras são aplicadas quando uma temporada é encerrada.</p>
                                    <div className="mt-6 flex justify-end">
                                        <Button onClick={handleSaveFinancialSettings}><Save className="mr-2 h-4 w-4" /> Salvar Todas as Regras Financeiras</Button>
                                    </div>
                                </CardContent>
                            </Card>
                             <Card>
                                <CardHeader>
                                    <CardTitle>Gerenciamento da Temporada</CardTitle>
                                    <CardDescription>Ações importantes que afetam o progresso e a conclusão da temporada atual.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="p-4 border border-destructive/50 rounded-lg">
                                        <h3 className="font-semibold text-destructive">Encerrar e Arquivar Temporada</h3>
                                        <p className="text-sm text-muted-foreground mt-1">
                                            Esta ação é irreversível. Ela irá calcular e aplicar permanentemente todas as receitas e despesas aos orçamentos das equipes, e mover todos os campeonatos para o histórico.
                                        </p>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="destructive" className="mt-4">Encerrar e Arquivar Temporada</Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                <AlertDialogTitleDialog>Encerrar a Temporada?</AlertDialogTitleDialog>
                                                <AlertDialogDescription>
                                                    Deseja mesmo continuar? Esta ação não pode ser desfeita. Todos os campeonatos serão finalizados e os dados financeiros consolidados.
                                                </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                <AlertDialogAction onClick={handleEndSeason}>Sim, encerrar temporada</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>

                    <TabsContent value="usuarios">
                        <Card>
                            <CardHeader>
                                <div className="flex justify-between items-start">
                                    <div>
                                        <CardTitle>Gerenciamento de Contas ({users.length})</CardTitle>
                                        <CardDescription>Crie, edite ou remova contas de usuários do sistema.</CardDescription>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="destructive" disabled={users.length === 0}><Trash2 className="mr-2 h-4 w-4"/> Limpar Todas as Contas</Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitleDialog>Limpar todas as contas?</AlertDialogTitleDialog>
                                                    <AlertDialogDescription>
                                                        Esta ação é irreversível e excluirá permanentemente TODAS as contas de usuário do sistema. Você precisará se registrar novamente.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                    <AlertDialogAction onClick={handleClearUsers}>Sim, limpar tudo</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                         <AddUserModal onSave={handleAddUser} allUsers={users}>
                                            <Button><UserPlus className="mr-2 h-4 w-4"/> Criar Nova Conta</Button>
                                         </AddUserModal>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent>
                                {sortedUsers.length === 0 ? (
                                    <p className="text-center text-muted-foreground py-8">Nenhum usuário cadastrado.</p>
                                ) : (
                                    <div className="space-y-4">
                                    {sortedUsers.map(user => (
                                        <Card key={user.id} className="flex items-center p-3 gap-3 bg-card/50">
                                            <Avatar className="w-10 h-10 border">
                                                <AvatarImage src={`https://api.dicebear.com/8.x/bottts/svg?seed=${user.username}`} alt={user.username} />
                                                <AvatarFallback>{user.username.charAt(0)}</AvatarFallback>
                                            </Avatar>
                                            <div className='flex-1'>
                                                <h3 className="font-semibold text-md">{user.username}</h3>
                                                <p className='text-xs text-muted-foreground'>{user.email}</p>
                                            </div>
                                             <Badge variant={
                                                user.status === 'active' ? 'default' :
                                                user.status === 'pending' ? 'secondary' : 'destructive'
                                             } className={cn(
                                                user.status === 'active' && 'bg-green-600',
                                                user.status === 'pending' && 'bg-yellow-500',
                                             )}>
                                                {user.status === 'active' ? 'Ativo' : user.status === 'pending' ? 'Pendente' : 'Inativo'}
                                            </Badge>
                                            <Badge variant={user.role === 'ADM' ? 'default' : 'secondary'} className={cn(user.role === 'ADM' && 'bg-purple-600 text-white')}>{user.role}</Badge>
                                            <div className="flex gap-1">
                                                 {user.status === 'pending' && (
                                                    <Button variant="outline" size="sm" onClick={() => handleSaveUser({...user, status: 'active'})}>Ativar</Button>
                                                 )}
                                                <EditUserModal user={user} onSave={handleSaveUser}>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8"><Edit className="h-4 w-4" /></Button>
                                                </EditUserModal>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive" disabled={user.role === 'ADM'}>
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                        <AlertDialogTitleDialog>Você tem certeza?</AlertDialogTitleDialog>
                                                        <AlertDialogDescription>
                                                            Essa ação não pode ser desfeita. Isso excluirá o usuário "{user.username}" permanentemente.
                                                        </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => handleDeleteUser(user.id, user.username)}>Excluir</AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </div>
                                        </Card>
                                    ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </main>
        </div>
    );
}
