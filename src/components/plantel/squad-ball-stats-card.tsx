
"use client";

import { useMemo } from 'react';
import type { Player } from '@/hooks/use-championships-manager';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Target } from 'lucide-react';
import NextImage from 'next/image';

interface SquadBallStatsCardProps {
    players: Player[];
}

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

export default function SquadBallStatsCard({ players }: SquadBallStatsCardProps) {
    const ballStats = useMemo(() => {
        const counts = {
            'Branca': 0,
            'Bronze': 0,
            'Prata': 0,
            'Ouro': 0,
            'Preta': 0,
        };

        players.forEach(p => {
            const ballType = p['BOLA'];
            if (ballType) {
                const normalizedType = ballType.charAt(0).toUpperCase() + ballType.slice(1).toLowerCase();
                if (normalizedType in counts) {
                    counts[normalizedType as keyof typeof counts]++;
                }
            }
        });

        return Object.entries(counts).map(([label, value]) => ({
            label, value, imageUrl: getBallImageUrl(label)
        }));
    }, [players]);

    return (
        <Card className="h-full">
            <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Jogadores por "Bola"</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-3 pt-2">
                    {ballStats.map(stat => (
                        <div key={stat.label} className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                 {stat.imageUrl ? (
                                    <NextImage src={stat.imageUrl} alt={stat.label} width={20} height={20} />
                                 ) : (
                                    <div className="h-5 w-5 rounded-full bg-gray-200 border-2"></div>
                                 )}
                                <p className="font-semibold text-sm">{stat.label}</p>
                            </div>
                            <p className="font-bold text-sm">{stat.value}</p>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}
