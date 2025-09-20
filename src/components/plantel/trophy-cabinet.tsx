
"use client";

import { useMemo } from 'react';
import type { Championship } from '@/hooks/use-championships-manager';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Trophy, Shield } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import Image from 'next/image';

interface TrophyInfo {
    id: string;
    name: string;
    trophyId?: string;
}

interface TrophyCabinetProps {
    trophies: TrophyInfo[];
}

export default function TrophyCabinet({ trophies }: TrophyCabinetProps) {

    return (
        <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Galeria de Troféus</CardTitle>
                <Trophy className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <TooltipProvider>
                    <div className="flex flex-wrap gap-4 py-4 min-h-[120px] items-center">
                        {trophies.length > 0 ? (
                            trophies.map(t => (
                                <Tooltip key={t.id}>
                                    <TooltipTrigger>
                                        <div className="flex flex-col items-center">
                                            {t.trophyId ? (
                                                <Image 
                                                    src={`https://sortitoutsi.b-cdn.net/uploads/trophy/${t.trophyId}.png`} 
                                                    alt={t.name}
                                                    width={64}
                                                    height={64}
                                                    className="object-contain h-16 w-16"
                                                />
                                            ) : (
                                                <Trophy className="h-16 w-16 text-yellow-500" />
                                            )}
                                            <p className="text-xs text-muted-foreground mt-1 max-w-[80px] text-center truncate">{t.name}</p>
                                        </div>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p>{t.name}</p>
                                    </TooltipContent>
                                </Tooltip>
                            ))
                        ) : (
                            <div className="w-full text-center text-muted-foreground">
                                <Shield className="h-8 w-8 mx-auto mb-2" />
                                <p>Nenhum troféu conquistado ainda.</p>
                            </div>
                        )}
                    </div>
                </TooltipProvider>
            </CardContent>
        </Card>
    );
}
