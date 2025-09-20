
"use client";

import { useMemo } from 'react';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, HandCoins } from 'lucide-react';

interface Statement {
    revenue: Record<string, { label: string; value: number; detail: string; isManual?: boolean; paid?: boolean; }>;
    expenses: Record<string, { label: string; value: number; detail: string; isManual?: boolean; paid?: boolean; }>;
    totalRevenue: number;
    totalExpenses: number;
    balance: number;
}

interface FinancialStatementProps {
    statement: Statement;
    formatCurrency: (value: number) => string;
    onInitialPayment: () => void;
}

export default function FinancialStatement({ statement, formatCurrency, onInitialPayment }: FinancialStatementProps) {
    
    const renderRow = (label: string, detail: string, value: number, isManual = false, paid = false) => (
        <TableRow key={label}>
            <TableCell>
                <p className="font-medium">{label}</p>
                <p className="text-xs text-muted-foreground">{detail}</p>
            </TableCell>
            <TableCell className="text-right font-semibold">{formatCurrency(value)}</TableCell>
            {isManual && (
                <TableCell className="text-center w-32">
                    {paid ? (
                        <Badge variant="secondary" className="bg-green-100 text-green-800"><Check className="mr-1 h-3 w-3" /> Pago</Badge>
                    ) : (
                       <Badge variant="destructive">Pendente</Badge>
                    )}
                </TableCell>
            )}
        </TableRow>
    );
    
    const hasManualRevenue = Object.values(statement.revenue).some(item => item.isManual);
    const hasPendingInitialPayments = Object.values(statement.revenue).some(item => item.isManual && !item.paid);

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <h4 className="font-semibold text-green-600 mb-2">Receitas</h4>
                    <Table>
                        <TableBody>
                            {Object.entries(statement.revenue).map(([key, item]) => 
                                renderRow(item.label, item.detail, item.value, item.isManual, item.paid)
                            )}
                            <TableRow className="bg-green-500/10 font-bold">
                                <TableCell>Total de Receitas</TableCell>
                                <TableCell className="text-right">{formatCurrency(statement.totalRevenue)}</TableCell>
                                {hasManualRevenue && <TableCell></TableCell>}
                            </TableRow>
                        </TableBody>
                    </Table>
                </div>
                <div>
                    <h4 className="font-semibold text-red-600 mb-2">Despesas</h4>
                    <Table>
                        <TableBody>
                            {Object.entries(statement.expenses).map(([key, item]) => 
                                renderRow(item.label, item.detail, item.value, item.isManual, item.paid)
                            )}
                            <TableRow className="bg-red-500/10 font-bold">
                                <TableCell>Total de Despesas</TableCell>
                                <TableCell className="text-right">{formatCurrency(statement.totalExpenses)}</TableCell>
                            </TableRow>
                        </TableBody>
                    </Table>
                </div>
            </div>

            {hasPendingInitialPayments && (
                 <div className="text-center pt-2">
                     <Button onClick={onInitialPayment}>
                        <HandCoins className="mr-2 h-4 w-4"/> Registrar Pagamentos Iniciais
                     </Button>
                </div>
            )}

             <div className="md:col-span-2 mt-4 p-4 rounded-lg bg-muted flex justify-between items-center">
                <h4 className="text-lg font-bold">Balanço Final (Competição)</h4>
                <p className="text-lg font-bold">{formatCurrency(statement.balance)}</p>
            </div>
        </div>
    );
}
