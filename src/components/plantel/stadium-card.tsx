
"use client";

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import Image from 'next/image';
import { TeamDataWithGroup } from '@/hooks/use-championships-manager';
import { cn } from '@/lib/utils';
import { Landmark } from 'lucide-react';

interface StadiumCardProps {
    team: TeamDataWithGroup | null;
}

export default function StadiumCard({ team }: StadiumCardProps) {
    if (!team) return null;

    // Prioritize real data, then fall back to generated data
    const stadiumName = team.stadiumName;
    const stadiumCapacity = team.stadiumCapacity;
    const stadiumImageUrl = team.stadiumImageUrl;

    return (
        <Card className="overflow-hidden relative aspect-[16/6]">
             {stadiumImageUrl ? (
                <div className="w-full h-full relative">
                    <Image 
                        src={stadiumImageUrl} 
                        alt={`Estádio de ${stadiumName}`} 
                        layout="fill"
                        className="object-cover"
                        unoptimized
                    />
                </div>
             ) : (
                <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                    <Landmark className="h-24 w-24 text-gray-400"/>
                </div>
             )}
            <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/70 to-transparent">
                <h3 className="text-white text-xl font-bold text-center drop-shadow-md">{stadiumName || 'Estádio não definido'}</h3>
            </div>
            <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/70 to-transparent text-center">
                <p className="text-white/80 text-sm uppercase tracking-wider drop-shadow-sm">Capacidade</p>
                <p className="text-white text-3xl font-bold drop-shadow-md">{stadiumCapacity ? stadiumCapacity.toLocaleString('pt-BR') : '-'}
</p>
            </div>
        </Card>
    );
}

    