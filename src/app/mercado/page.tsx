

"use client";

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { Home, ChevronRight, Store, Search, Wallet, Lock, Ban, Handshake, Repeat, Star, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useChampionships } from '@/context/championships-context';
import type { Player, TeamDataWithGroup } from '@/hooks/use-championships-manager';
import { useCurrency } from '@/hooks/use-currency';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { useLeagueSettings } from '@/hooks/use-league-settings';
import { Alert, AlertTitle as AlertTitleUI, AlertDescription as AlertDescriptionUI } from '@/components/ui/alert';
import { useFinancialsManager } from '@/hooks/use-financials-manager';
import { Badge } from '@/components/ui/badge';
import Image from 'next/image';
import { Shield } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import MakeOfferModal from '@/components/mercado/make-offer-modal';
import TradeOfferModal from '@/components/mercado/trade-offer-modal';
import BuyPlayerModal from '@/components/mercado/buy-player-modal';
import { getPositionColorStyle } from '@/lib/player-columns';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import CountdownTimer from '@/components/ui/countdown-timer';
import { useCurrentUser } from '@/hooks/use-current-user';
import { calculateAge } from '@/lib/utils';
import { dbManager, type FlagData } from '@/lib/idb-manager';
import { PlayerAvatar } from '@/components/player/player-avatar';
import HeaderProfileMenu from '@/components/layout/header-profile-menu';


interface MarketPlayer extends Player {
    teamId: string;
    teamName: string;
    teamLogo?: string;
    isFreeAgent: boolean;
    isStarPlayer: boolean;
    transferValue: number;
}

const ITEMS_PER_PAGE = 20;

const marketPlayerColumnsConfig = [
    { key: 'NOME', label: 'Jogador', className: 'min-w-[180px] font-medium' },
    { key: 'POS', label: 'POS' },
    { key: 'IDADE', label: 'Idade' },
    { key: 'NACIONALIDADE', label: 'País'},
    { key: 'OVERALL', label: 'OVR', className: 'text-center font-bold' },
    { key: 'transferValue', label: 'Valor', className: 'text-right whitespace-nowrap' },
];

const loanPlayerColumnsConfig = [
    { key: 'NOME', label: 'Jogador', className: 'min-w-[180px] font-medium' },
    { key: 'POS', label: 'POS' },
    { key: 'IDADE', label: 'Idade', className: 'text-center' },
    { key: 'NACIONALIDADE', label: 'País'},
    { key: 'OVERALL', label: 'OVR', className: 'text-center font-bold' },
    { key: 'teamName', label: 'Equipe Atual' },
    { key: 'loanFee', label: 'Taxa de Empréstimo', className: 'text-right whitespace-nowrap' },
];

const getBallImageUrl = (color: string): string | null => {
    switch (color?.toLowerCase()) {
        case 'branca': return 'https://i.postimg.cc/15TRYVwd/BRANCA.png';
        case 'bronze': return 'https://i.postimg.cc/QNfd1yth/BRONZE.png';
        case 'prata': return 'https://i.postimg.cc/Vvks2jKx/PRATA.png';
        case 'ouro': return 'https://i.postimg.cc/brVYPsMs/OURO.png';
        case 'preta': return 'https://i.postimg.cc/L6h6T3Yf/PRETA.png';
        default: return null;
    }
};


const renderMarketPlayerCell = (
    player: MarketPlayer, 
    col: { key: string, label: string }, 
    formatCurrency: (value: number) => string,
    getFlagUrl: (countryName: string) => string | null,
    isLoan: boolean = false
): React.ReactNode => {
    switch (col.key) {
        case 'NOME':
             return (
                <div className="flex items-center gap-3">
                    <PlayerAvatar player={player} className="h-8 w-8" />
                     <div className="flex items-center gap-2">
                        {player.NOME}
                        {player.isStarPlayer && <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />}
                    </div>
                </div>
            );
        case 'POS':
             return (
                 <div style={getPositionColorStyle(player.POS)} className="text-xs font-bold text-white px-2 py-1 rounded text-center w-12">
                    {player.POS}
                </div>
            );
         case 'IDADE':
            const age = player.IDADE ? Number(player.IDADE) : calculateAge(player.NASCIMENTO);
            return (
                <span className={cn(age !== null && age <= 23 ? "font-bold text-green-600" : "")}>
                    {age ?? '-'}
                </span>
            );
        case 'NACIONALIDADE':
            const flagUrl = getFlagUrl(player.NACIONALIDADE);
            return (
                <div className="flex items-center gap-2">
                    {flagUrl && <Image src={flagUrl} alt={player.NACIONALIDADE} width={20} height={15} />}
                    <span className="text-sm">{player.NACIONALIDADE}</span>
                </div>
            )
        case 'BOLA':
            const ballType = player['BOLA'];
            const imageUrl = ballType ? getBallImageUrl(ballType) : null;
            if (!imageUrl) return <span className="text-xs text-muted-foreground">-</span>;
            return (
                 <div className="flex justify-center">
                    <Image src={imageUrl} alt={ballType} width={20} height={20} title={ballType}/>
                </div>
            )
        case 'teamName':
             return (
                 <div className="flex items-center gap-2">
                    {player.isFreeAgent ? (
                        <Badge variant="secondary">Sem Clube</Badge>
                    ) : (
                        <>
                            {player.teamLogo ? <Image src={player.teamLogo} alt={player.teamName} width={24} height={24} className="rounded-full object-cover" /> : <Shield className="h-6 w-6 text-muted-foreground" />}
                            <span className="text-sm">{player.teamName}</span>
                        </>
                    )}
                </div>
             )
        case 'transferValue':
             return formatCurrency(player.transferValue || 0);
        case 'loanFee':
             return `${formatCurrency(player.loanFee || 0)}/mês`;
        default:
            const value = player[col.key as keyof Player] as any;
            return value || '';
    }
};


export default function MercadoPage() {
    const { participants, isInitialized: champsInitialized, freeAgents } = useChampionships();
    const { settings: leagueSettings, updateSettings: updateLeagueSettings, isInitialized: leagueSettingsInitialized } = useLeagueSettings();
    const { formatCurrency, parsePlayerCurrency } = useCurrency();
    const { settings: financialSettings } = useFinancialsManager();
    const { activeTeam: currentUserTeam, isInitialized: userInitialized } = useCurrentUser();
    
    const [searchQuery, setSearchQuery] = useState('');
    const [positionFilter, setPositionFilter] = useState('all');
    const [overallFilter, setOverallFilter] = useState('all');
    const [countryFilter, setCountryFilter] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [activeTab, setActiveTab] = useState('buy');
    const [flags, setFlags] = useState<FlagData[]>([]);
    
    // State for trades
    const [tradePartnerId, setTradePartnerId] = useState<string | null>(null);
    const [playersToGive, setPlayersToGive] = useState<Set<string>>(new Set());
    const [playersToReceive, setPlayersToReceive] = useState<Set<string>>(new Set());
    const [amountToGive, setAmountToGive] = useState(0);
    const [amountToReceive, setAmountToReceive] = useState(0);
    
    useEffect(() => {
        dbManager.getFlags().then(setFlags);
    }, []);

    const getFlagUrl = (countryName: string): string | null => {
        if (!countryName || flags.length === 0) return null;
        const flag = flags.find(f => f.name === countryName);
        return flag ? `https://sortitoutsi.b-cdn.net/uploads/flags/${flag.id}.png` : null;
    };

    
    const isInitialized = champsInitialized && leagueSettingsInitialized && userInitialized;
    
    const salaryPercentage = useMemo(() => (financialSettings?.['pontos-corridos']?.salaryPercentage || 5) / 100, [financialSettings]);
    
    const otherTeams = useMemo(() => {
        if (!currentUserTeam) return [];
        return participants
            .flatMap(p => p.teamsInfo.map(ti => ti.team))
            .filter(t => t.id !== currentUserTeam.id);
    }, [participants, currentUserTeam]);

    const tradePartnerTeam = useMemo(() => {
        if (!tradePartnerId) return null;
        return otherTeams.find(t => t.id === tradePartnerId);
    }, [tradePartnerId, otherTeams]);
    
    // Reset trade state when partner changes
    React.useEffect(() => {
        setPlayersToGive(new Set());
        setPlayersToReceive(new Set());
        setAmountToGive(0);
        setAmountToReceive(0);
    }, [tradePartnerId]);

    const allMarketPlayers = useMemo((): MarketPlayer[] => {
        if (!isInitialized) return [];

        const teamMaxOveralls = new Map<string, number>();
        participants.forEach(p => {
             p.teamsInfo.forEach(ti => {
                const teamPlayers = ti.team.players || [];
                if (teamPlayers.length > 0) {
                    const maxOvr = Math.max(...teamPlayers.map(player => parseInt(player.OVERALL, 10) || 0));
                    teamMaxOveralls.set(ti.team.id!, maxOvr);
                }
            })
        });

        const playersFromTeams = participants.flatMap(p => 
            p.teamsInfo.flatMap(ti => 
                (ti.team.players || []).map(player => ({
                    ...player,
                    teamId: ti.team.id!,
                    teamName: ti.team.name,
                    teamLogo: ti.team.logoUrl,
                    isFreeAgent: false,
                    isStarPlayer: (parseInt(player.OVERALL, 10) || 0) === teamMaxOveralls.get(ti.team.id!),
                    transferValue: player.transferValue || 0,
                }))
            )
        );
        
        const freeAgentsWithData = freeAgents.map(p => {
            const overall = parseInt(p.OVERALL, 10);
            const csvValue = parsePlayerCurrency(p['VALOR DE MERCADO']);
            let marketValue;

            if (csvValue > 0) {
                marketValue = csvValue;
            } else {
                 const rule = leagueSettings.freeAgentValueRules.find(r => overall >= r.minOverall && overall <= r.maxOverall);
                 marketValue = rule ? rule.value : 0;
            }
           
            return {
                ...p,
                teamId: 'free-agent',
                teamName: 'Agente Livre',
                isFreeAgent: true,
                isStarPlayer: false,
                transferValue: marketValue,
            };
        });

        return [...playersFromTeams, ...freeAgentsWithData].sort((a,b) => parseInt(b.OVERALL, 10) - parseInt(a.OVERALL, 10));

    }, [participants, freeAgents, isInitialized, leagueSettings.freeAgentValueRules, parsePlayerCurrency]);


    const playersForSale = useMemo(() => allMarketPlayers.filter(p => p.transferStatus === 'TRANSFER_LISTED' || p.isFreeAgent), [allMarketPlayers]);
    const playersForLoan = useMemo(() => allMarketPlayers.filter(p => p.transferStatus === 'LOAN_LISTED'), [allMarketPlayers]);

    const availableCountries = useMemo(() => {
        const countries = new Set(allMarketPlayers.map(p => p.NACIONALIDADE).filter(Boolean));
        return Array.from(countries).sort();
    }, [allMarketPlayers]);
    
    const availablePositions = useMemo(() => {
        const positions = new Set(allMarketPlayers.map(p => p.POS).filter(Boolean));
        return Array.from(positions).sort();
    }, [allMarketPlayers]);

    const filteredPlayers = useMemo(() => {
        const sourceList = activeTab === 'buy' ? playersForSale : playersForLoan;
        
        return sourceList.filter(p => {
            const nameMatch = p.NOME.toLowerCase().includes(searchQuery.toLowerCase());
            
            const posMatch = positionFilter === 'all' || p.POS === positionFilter;
            
            let overallMatch = true;
            if (overallFilter !== 'all') {
                const [min, max] = overallFilter.split('-').map(Number);
                const overall = parseInt(p.OVERALL, 10);
                overallMatch = overall >= min && overall <= (max || 99);
            }
            
            const countryMatch = countryFilter === 'all' || p.NACIONALIDADE === countryFilter;

            return nameMatch && posMatch && overallMatch && countryMatch;
        });
    }, [playersForSale, playersForLoan, activeTab, searchQuery, positionFilter, overallFilter, countryFilter]);
    
    const totalPages = Math.ceil(filteredPlayers.length / ITEMS_PER_PAGE);

    const paginatedPlayers = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        const endIndex = startIndex + ITEMS_PER_PAGE;
        return filteredPlayers.slice(startIndex, endIndex);
    }, [filteredPlayers, currentPage]);

    const tradePlayersToGive = useMemo(() => currentUserTeam?.players?.filter(p => playersToGive.has(p.id)) || [], [currentUserTeam, playersToGive]);
    const tradePlayersToReceive = useMemo(() => tradePartnerTeam?.players?.filter(p => playersToReceive.has(p.id)) || [], [tradePartnerTeam, playersToReceive]);

    const handleMarketClose = useCallback(() => {
        updateLeagueSettings({ isMarketOpen: false });
    }, [updateLeagueSettings]);

     if (!isInitialized) {
        return (
            <div className="flex-1 p-4 sm:p-6 md:p-8 space-y-4">
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-20 w-full mb-6" />
                <Skeleton className="h-96 w-full" />
            </div>
        )
    }

    const renderPlayerTable = (players: Player[], selectionSet: Set<string>, setSelection: (newSet: Set<string>) => void) => (
         <div className="relative w-full overflow-auto border rounded-md h-96">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-[50px] text-center"></TableHead>
                        <TableHead>POS</TableHead>
                        <TableHead>Jogador</TableHead>
                        <TableHead>OVR</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {players.length > 0 ? (
                        players.map((player) => (
                            <TableRow key={player.id}>
                                <TableCell>
                                     <Checkbox 
                                        checked={selectionSet.has(player.id)}
                                        onCheckedChange={(checked) => {
                                            const newSet = new Set(selectionSet);
                                            if(checked) newSet.add(player.id);
                                            else newSet.delete(player.id);
                                            setSelection(newSet);
                                        }}
                                     />
                                </TableCell>
                                 <TableCell><div style={getPositionColorStyle(player.POS)} className="text-xs font-bold text-white px-2 py-1 rounded text-center w-12">{player.POS}</div></TableCell>
                                <TableCell>
                                    <div className="flex items-center gap-3">
                                        <PlayerAvatar player={player} className="h-8 w-8" />
                                        <span>{player.NOME}</span>
                                    </div>
                                </TableCell>
                                <TableCell>{player.OVERALL}</TableCell>
                            </TableRow>
                        ))
                    ) : (
                        <TableRow>
                            <TableCell colSpan={4} className="h-24 text-center">
                                Nenhum jogador no elenco.
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </div>
    );
    
    return (
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
            <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
                <div className="flex items-center gap-2">
                    <Link href="/" className="text-muted-foreground hover:text-foreground">
                        <Home className="h-5 w-5" />
                    </Link>
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    <span className="font-semibold text-foreground">Mercado</span>
                </div>
                <div className="ml-auto flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <Wallet className="h-5 w-5"/>
                        <span className="font-semibold">{formatCurrency(currentUserTeam?.budget || 0)}</span>
                    </div>
                    <HeaderProfileMenu />
                </div>
            </header>
            <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-6">
                 {isInitialized && leagueSettings.isMarketOpen && leagueSettings.marketEnd && (
                     <CountdownTimer 
                        targetDate={leagueSettings.marketEnd}
                        onEnd={handleMarketClose}
                        prefix="O mercado de transferências fecha em:"
                     />
                )}
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                    <TabsList className="grid w-full grid-cols-3 mb-6">
                        <TabsTrigger value="buy"><Store className="mr-2 h-4 w-4"/>Comprar Jogadores</TabsTrigger>
                        <TabsTrigger value="loan"><Handshake className="mr-2 h-4 w-4"/>Empréstimos</TabsTrigger>
                        <TabsTrigger value="trade"><Repeat className="mr-2 h-4 w-4"/>Trocas</TabsTrigger>
                    </TabsList>
                    
                     <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><Store/> Central de Transferências</CardTitle>
                            <CardDescription>Explore jogadores disponíveis e faça propostas para fortalecer sua equipe.</CardDescription>
                            {!leagueSettings.isMarketOpen && (
                                <Alert variant="destructive" className="mt-4">
                                    <Lock className="h-4 w-4" />
                                    <AlertTitleUI>Mercado Fechado</AlertTitleUI>
                                    <AlertDescriptionUI>
                                        A janela de transferências não está aberta no momento. Aguarde o período definido pelo administrador da liga.
                                    </AlertDescriptionUI>
                                </Alert>
                            )}
                            {activeTab !== 'trade' && (
                                <div className="pt-4 grid grid-cols-1 md:grid-cols-5 gap-4">
                                    <div className="relative md:col-span-2">
                                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground"/>
                                        <Input 
                                            placeholder="Buscar por nome do jogador..." 
                                            className="pl-8"
                                            value={searchQuery}
                                            onChange={e => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                                        />
                                    </div>
                                     <Select onValueChange={value => { setPositionFilter(value); setCurrentPage(1); }} value={positionFilter}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Filtrar por posição" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">Todas as Posições</SelectItem>
                                            {availablePositions.map(pos => <SelectItem key={pos} value={pos}>{pos}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                    <Select onValueChange={value => { setOverallFilter(value); setCurrentPage(1); }} value={overallFilter}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Filtrar por overall" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">Todos os Overalls</SelectItem>
                                            <SelectItem value="90-99">90-99</SelectItem>
                                            <SelectItem value="85-89">85-89</SelectItem>
                                            <SelectItem value="80-84">80-84</SelectItem>
                                            <SelectItem value="75-79">75-79</SelectItem>
                                            <SelectItem value="70-74">70-74</SelectItem>
                                            <SelectItem value="65-69">65-69</SelectItem>
                                            <SelectItem value="0-64">Abaixo de 65</SelectItem>
                                        </SelectContent>
                                    </Select>
                                     <Select onValueChange={value => { setCountryFilter(value); setCurrentPage(1); }} value={countryFilter}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Filtrar por país" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">Todos os Países</SelectItem>
                                            {availableCountries.map(country => (
                                                <SelectItem key={country} value={country}>{country}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}
                        </CardHeader>
                        <CardContent>
                            <TabsContent value="buy" className="m-0">
                                <div className="relative w-full overflow-auto">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                {marketPlayerColumnsConfig.map(col => <TableHead key={col.key as string} className={cn(col.className, "whitespace-nowrap")}>{col.label}</TableHead>)}
                                                <TableHead className="text-center whitespace-nowrap">Ações</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {paginatedPlayers.length > 0 ? (
                                                paginatedPlayers.map((player) => {
                                                    const isHighOverallFreeAgent = player.isFreeAgent && parseInt(player.OVERALL, 10) >= 85;
                                                    const canBuy = leagueSettings.isMarketOpen && player.teamId !== currentUserTeam?.id && (!isHighOverallFreeAgent || leagueSettings.allowHighOverallPurchase);
                                                    
                                                    return (
                                                        <TableRow key={player.id}>
                                                            {marketPlayerColumnsConfig.map(col => (
                                                                <TableCell key={`${player.id}-${col.key}`} className={cn(col.className)}>
                                                                    {renderMarketPlayerCell(
                                                                        player, col, formatCurrency, getFlagUrl
                                                                    )}
                                                                </TableCell>
                                                            ))}
                                                            <TableCell className="text-center">
                                                                {isHighOverallFreeAgent && !leagueSettings.allowHighOverallPurchase ? (
                                                                    <Badge variant="outline"><Ban className="mr-2 h-4 w-4" />Apenas Leilão</Badge>
                                                                ) : (
                                                                    <BuyPlayerModal player={player} buyerTeam={currentUserTeam}>
                                                                        <Button size="sm" disabled={!canBuy}>Comprar Agora</Button>
                                                                    </BuyPlayerModal>
                                                                )}
                                                            </TableCell>
                                                        </TableRow>
                                                    )
                                                })
                                            ) : (
                                                <TableRow>
                                                    <TableCell colSpan={marketPlayerColumnsConfig.length + 1} className="h-24 text-center">
                                                        Nenhum jogador à venda com os filtros atuais.
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </div>
                            </TabsContent>
                             <TabsContent value="loan" className="m-0">
                                 <div className="relative w-full overflow-auto">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                {loanPlayerColumnsConfig.map(col => <TableHead key={col.key as string} className={cn(col.className, "whitespace-nowrap")}>{col.label}</TableHead>)}
                                                <TableHead className="text-center whitespace-nowrap">Ações</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {paginatedPlayers.length > 0 ? (
                                                paginatedPlayers.map((player) => {
                                                     const canLoan = leagueSettings.isMarketOpen && player.teamId !== currentUserTeam?.id;
                                                    return (
                                                        <TableRow key={player.id}>
                                                            {loanPlayerColumnsConfig.map(col => (
                                                                <TableCell key={`${player.id}-${col.key}`} className={cn(col.className)}>
                                                                    {renderMarketPlayerCell(
                                                                        player, col, formatCurrency, getFlagUrl, true
                                                                    )}
                                                                </TableCell>
                                                            ))}
                                                            <TableCell className="text-center">
                                                                 <MakeOfferModal player={player} buyerTeam={currentUserTeam} offerType="loan">
                                                                    <Button size="sm" disabled={!canLoan}>Propor Empréstimo</Button>
                                                                </MakeOfferModal>
                                                            </TableCell>
                                                        </TableRow>
                                                    )
                                                })
                                            ) : (
                                                <TableRow>
                                                    <TableCell colSpan={loanPlayerColumnsConfig.length + 1} className="h-24 text-center">
                                                        Nenhum jogador para empréstimo com os filtros atuais.
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </div>
                             </TabsContent>
                             <TabsContent value="trade" className="space-y-4 m-0">
                                <div className="p-4 border rounded-lg">
                                    <Label htmlFor="trade-partner">Selecione uma equipe para negociar</Label>
                                    <Select onValueChange={setTradePartnerId} value={tradePartnerId || undefined}>
                                        <SelectTrigger id="trade-partner">
                                            <SelectValue placeholder="Escolha um parceiro de troca..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {otherTeams.map(team => (
                                                <SelectItem key={team.id!} value={team.id!}>
                                                    <div className="flex items-center gap-2">
                                                        <Avatar className="h-6 w-6"><AvatarImage src={team.logoUrl}/><AvatarFallback>{team.name.charAt(0)}</AvatarFallback></Avatar>
                                                        {team.name}
                                                    </div>
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                {tradePartnerId && tradePartnerTeam && (
                                     <div className="space-y-6">
                                         <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                            <div>
                                                <h3 className="font-semibold mb-2">Seu Elenco ({currentUserTeam?.name})</h3>
                                                {renderPlayerTable(currentUserTeam?.players || [], playersToGive, setPlayersToGive)}
                                            </div>
                                            <div>
                                                <h3 className="font-semibold mb-2">Elenco de {tradePartnerTeam?.name}</h3>
                                                {renderPlayerTable(tradePartnerTeam?.players || [], playersToReceive, setPlayersToReceive)}
                                            </div>
                                         </div>
                                         <div className="p-4 border rounded-lg grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                                             <div>
                                                 <Label>Valor a enviar</Label>
                                                 <Input type="number" placeholder="0" value={amountToGive} onChange={e => setAmountToGive(Number(e.target.value))}/>
                                             </div>
                                              <div>
                                                 <Label>Valor a receber</Label>
                                                 <Input type="number" placeholder="0" value={amountToReceive} onChange={e => setAmountToReceive(Number(e.target.value))}/>
                                             </div>
                                             <TradeOfferModal
                                                fromTeam={currentUserTeam}
                                                toTeam={tradePartnerTeam}
                                                playersToGive={tradePlayersToGive}
                                                playersToReceive={tradePlayersToReceive}
                                                amountToGive={amountToGive}
                                                amountToReceive={amountToReceive}
                                             >
                                                 <Button className="w-full">Revisar Proposta de Troca</Button>
                                             </TradeOfferModal>
                                         </div>
                                     </div>
                                )}
                             </TabsContent>

                             {activeTab !== 'trade' && totalPages > 1 && (
                                <div className="flex justify-center items-center gap-2 mt-4">
                                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))} disabled={currentPage === 1}>
                                        Anterior
                                    </Button>
                                    <span className="text-sm text-muted-foreground">
                                        Página {currentPage} de {totalPages}
                                    </span>
                                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))} disabled={currentPage === totalPages}>
                                        Próxima
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </Tabs>
            </main>
        </div>
    );
}
