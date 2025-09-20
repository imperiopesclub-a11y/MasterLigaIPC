

"use client";

import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Banknote, TrendingUp, TrendingDown, Wallet, Users, Scale, Coins } from 'lucide-react';
import { useCurrency } from '@/hooks/use-currency';

interface FinancialCardProps {
    balance: number;
    competitionBalance: number;
    squadValue: number;
    totalRevenue: number;
    totalExpenses: number;
    squadSalary: number;
}

export default function FinancialCard({ balance, competitionBalance, squadValue, totalRevenue, totalExpenses, squadSalary }: FinancialCardProps) {
    const { formatCurrency } = useCurrency();

    return (
        <Card className="h-full flex flex-col">
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Banknote/> Finanças da Equipe</CardTitle>
                <CardDescription>Resumo financeiro consolidado da equipe em todas as competições.</CardDescription>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-center gap-4">
                 <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
                    <div className="p-4 rounded-lg bg-blue-500/10 text-blue-700">
                        <p className="text-sm font-semibold flex items-center justify-center gap-1"><Wallet /> Orçamento Atual</p>
                        <p className="text-2xl font-bold">{formatCurrency(balance)}</p>
                    </div>
                    <div className="p-4 rounded-lg bg-purple-500/10 text-purple-700">
                        <p className="text-sm font-semibold flex items-center justify-center gap-1"><Users /> Valor do Elenco</p>
                        <p className="text-2xl font-bold">{formatCurrency(squadValue)}</p>
                    </div>
                     <div className="p-4 rounded-lg bg-red-500/10 text-red-700">
                        <p className="text-sm font-semibold flex items-center justify-center gap-1"><Coins /> Folha Salarial</p>
                        <p className="text-2xl font-bold">{formatCurrency(squadSalary)}</p>
                    </div>
                 </div>
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center mt-2">
                    <div className="p-4 rounded-lg bg-green-500/10 text-green-700">
                        <p className="text-sm font-semibold flex items-center justify-center gap-1"><TrendingUp /> Receita (Comp.)</p>
                        <p className="text-xl font-bold">{formatCurrency(totalRevenue)}</p>
                    </div>
                    <div className="p-4 rounded-lg bg-red-500/10 text-red-700">
                        <p className="text-sm font-semibold flex items-center justify-center gap-1"><TrendingDown/> Despesa (Comp.)</p>
                        <p className="text-xl font-bold">{formatCurrency(totalExpenses)}</p>
                    </div>
                    <div className="p-4 rounded-lg bg-muted">
                        <p className="text-sm font-semibold flex items-center justify-center gap-1"><Scale /> Balanço (Comp.)</p>
                        <p className="text-xl font-bold text-primary">{formatCurrency(competitionBalance)}</p>
                    </div>
                 </div>
            </CardContent>
        </Card>
    );
}
