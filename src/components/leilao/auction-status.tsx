
"use client";

import React from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Hammer } from 'lucide-react';
import type { Auction } from '@/hooks/use-championships-manager';

interface AuctionStatusProps {
    isMounted: boolean;
    auction: Auction | null | undefined;
}

const AuctionStatus: React.FC<AuctionStatusProps> = ({ isMounted, auction }) => {
    if (!isMounted) {
        return <Skeleton className="h-20 w-full" />;
    }
    if (auction?.status === 'active') {
        return (
            <Alert variant="default" className="bg-green-500/10 border-green-500/50">
                <Hammer className="h-4 w-4 text-green-600" />
                <AlertTitle className="text-green-700">Leilão em Andamento!</AlertTitle>
                <AlertDescription>
                    O leilão está ativo. Acompanhe os lances e aguarde sua vez.
                </AlertDescription>
            </Alert>
        );
    }
    if (auction?.status === 'pending') {
         return (
            <Alert variant="default" className="bg-blue-500/10 border-blue-500/50">
                <Hammer className="h-4 w-4 text-blue-600" />
                <AlertTitle className="text-blue-700">Leilão Agendado!</AlertTitle>
                <AlertDescription>
                    O leilão está configurado e aguardando o início. Ative-o na página de configurações.
                </AlertDescription>
            </Alert>
        );
    }
    return (
        <Alert>
            <Hammer className="h-4 w-4" />
            <AlertTitle>Nenhum leilão ativo no momento.</AlertTitle>
            <AlertDescription>
               Configure um novo leilão para começar.
            </AlertDescription>
        </Alert>
    );
};

export default React.memo(AuctionStatus);

    