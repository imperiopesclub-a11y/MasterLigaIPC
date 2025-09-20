

"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { Home, ChevronRight, ClipboardList, Trash2, Bell } from 'lucide-react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useChampionships, type TransferEvent } from '@/context/championships-context';
import { useCurrency } from '@/hooks/use-currency';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import HeaderProfileMenu from '@/components/layout/header-profile-menu';
import { useCurrentUser } from '@/hooks/use-current-user';

const transferTypeLabels: Record<TransferEvent['type'], string> = {
    transfer: 'Compra',
    loan: 'Empréstimo',
    trade: 'Troca',
    auction: 'Leilão',
    free_agent: 'Agente Livre',
    loan_return: 'Ret. Empréstimo',
    release: 'Dispensa',
};

export default function TransferenciasPage() {
    const { transferHistory, isInitialized, clearTransferHistory } = useChampionships();
    const { formatCurrency } = useCurrency();
    const { toast } = useToast();
    const [isClient, setIsClient] = useState(false);
    const [filterType, setFilterType] = useState('all');
    const { adminUser } = useCurrentUser();
    const isUserAdmin = adminUser?.role === 'ADM';

    useEffect(() => {
        setIsClient(true);
    }, []);

    const filteredHistory = useMemo(() => {
        if (filterType === 'all') {
            return transferHistory;
        }
        return transferHistory.filter(t => t.type === filterType);
    }, [transferHistory, filterType]);

    const handleClearHistory = () => {
        clearTransferHistory();
        toast({
            title: "Histórico Limpo!",
            description: "O histórico de transferências foi apagado.",
        });
    }

    return (
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
            <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
                <div className="flex items-center gap-2">
                    <Link href="/" className="text-muted-foreground hover:text-foreground">
                        <Home className="h-5 w-5" />
                    </Link>
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    <span className="font-semibold text-foreground">Transferências</span>
                </div>
                <div className="ml-auto flex items-center gap-2">
                    <HeaderProfileMenu />
                </div>
            </header>
            <main className="flex-1 p-4 sm:p-6 md:p-8">
                <Card>
                    <CardHeader>
                         <div className="flex justify-between items-start">
                            <div>
                                <CardTitle>Histórico de Transferências</CardTitle>
                                <CardDescription>Visualize todas as transações de jogadores que ocorreram na liga.</CardDescription>
                            </div>
                            <div className="flex gap-2">
                                <div className="w-[200px]">
                                    <Select onValueChange={setFilterType} defaultValue="all">
                                        <SelectTrigger>
                                            <SelectValue placeholder="Filtrar por tipo..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">Todos os Tipos</SelectItem>
                                            {Object.entries(transferTypeLabels).map(([type, label]) => (
                                                <SelectItem key={type} value={type}>{label}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                {isUserAdmin && (
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="destructive" disabled={!isClient || transferHistory.length === 0}>
                                            <Trash2 className="mr-2 h-4 w-4" /> Limpar Histórico
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                        <AlertDialogTitle>Limpar Histórico de Transferências?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            Esta ação é irreversível e apagará permanentemente todos os registros de transferências. Deseja continuar?
                                        </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                        <AlertDialogAction onClick={handleClearHistory}>Sim, limpar histórico</AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                                )}
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                         <div className="relative w-full overflow-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Jogador</TableHead>
                                        <TableHead>De</TableHead>
                                        <TableHead>Para</TableHead>
                                        <TableHead>Tipo</TableHead>
                                        <TableHead className="text-right">Valor</TableHead>
                                        <TableHead className="text-right">Data</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {!isInitialized ? (
                                        Array.from({length: 5}).map((_, i) => (
                                            <TableRow key={i}>
                                                <TableCell><Skeleton className="h-6 w-32" /></TableCell>
                                                <TableCell><Skeleton className="h-6 w-32" /></TableCell>
                                                <TableCell><Skeleton className="h-6 w-32" /></TableCell>
                                                <TableCell><Skeleton className="h-6 w-20" /></TableCell>
                                                <TableCell><Skeleton className="h-6 w-24" /></TableCell>
                                                <TableCell><Skeleton className="h-6 w-24" /></TableCell>
                                            </TableRow>
                                        ))
                                    ) : filteredHistory.length > 0 ? (
                                        filteredHistory.map(transfer => (
                                            <TableRow key={transfer.id}>
                                                <TableCell>
                                                    <div className="font-medium">{transfer.playerName}</div>
                                                    <div className="text-sm text-muted-foreground">OVR: {transfer.playerOverall}</div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        {transfer.fromTeamLogo && <Avatar className="h-6 w-6"><AvatarImage src={transfer.fromTeamLogo}/><AvatarFallback/></Avatar>}
                                                        <span>{transfer.fromTeamName}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        {transfer.toTeamLogo && <Avatar className="h-6 w-6"><AvatarImage src={transfer.toTeamLogo}/><AvatarFallback/></Avatar>}
                                                        <span>{transfer.toTeamName}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <Badge className={cn({
                                                        'bg-blue-500 text-white hover:bg-blue-600': transfer.type === 'transfer',
                                                        'bg-orange-500 text-white hover:bg-orange-600': transfer.type === 'loan',
                                                        'bg-purple-500 text-white hover:bg-purple-600': transfer.type === 'trade',
                                                        'bg-green-500 text-white hover:bg-green-600': transfer.type === 'free_agent',
                                                        'bg-red-500 text-white hover:bg-red-600': transfer.type === 'auction',
                                                        'bg-gray-500 text-white hover:bg-gray-600': transfer.type === 'loan_return',
                                                        'bg-yellow-600 text-white hover:bg-yellow-700': transfer.type === 'release',
                                                    })}>
                                                        {transferTypeLabels[transfer.type]}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-right font-mono">
                                                    {typeof transfer.fee === 'number' ? formatCurrency(transfer.fee) : 'N/A'}
                                                </TableCell>
                                                <TableCell className="text-right text-muted-foreground text-xs">{format(new Date(transfer.date), 'dd/MM/yy HH:mm', { locale: ptBR })}</TableCell>
                                            </TableRow>
                                        ))
                                    ) : (
                                        <TableRow>
                                            <TableCell colSpan={6} className="h-24 text-center">
                                                Nenhuma transferência registrada para este tipo.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                         </div>
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}
