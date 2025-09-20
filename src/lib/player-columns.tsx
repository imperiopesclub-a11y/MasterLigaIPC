
"use client";

import { Player, TeamDataWithGroup } from '@/hooks/use-championships-manager';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Star, Repeat, Gem, Search, Award, Trophy, Medal, Captions, StarHalf } from "lucide-react";
import { cn } from "./utils";
import { parsePlayerCurrency as parseCurrencyUtil } from "@/lib/currency-utils";
import { calculateAge } from "@/lib/utils";
import NextImage from 'next/image';
import Link from "next/link";
import PlayerIframeModal from "@/components/plantel/player-iframe-modal";
import { PlayerAvatar } from '@/components/player/player-avatar';

export interface PlayerColumnConfig {
    key: keyof Player | string;
    label: string;
    className?: string;
}

export const getPositionColorStyle = (pos: string): React.CSSProperties => {
    const position = pos?.toUpperCase() || '';
    const styles: React.CSSProperties = { color: 'white' };

    if (['GK'].includes(position)) {
        styles.backgroundColor = '#5a1482';
    } else if (['CB'].includes(position)) {
        styles.backgroundColor = '#1e4682';
    } else if (['RB', 'LB'].includes(position)) {
        styles.backgroundColor = '#1978d2';
    } else if (['DMF', 'CMF', 'RMF', 'LMF', 'AMF'].includes(position)) {
        styles.backgroundColor = '#c85e00';
    } else if (['RWF', 'LWF', 'SS', 'CF', 'CA'].includes(position)) {
        styles.backgroundColor = '#821414';
    } else {
        styles.backgroundColor = '#6b7280'; // gray-500
    }
    return styles;
};

export const getPositionTextColor = (pos: string): string => {
    const position = pos?.toUpperCase() || '';
    if (['GK'].includes(position)) return 'text-purple-400';
    if (['CB'].includes(position)) return 'text-blue-400';
    if (['RB', 'LB'].includes(position)) return 'text-sky-400';
    if (['DMF', 'CMF', 'RMF', 'LMF', 'AMF'].includes(position)) return 'text-orange-400';
    if (['RWF', 'LWF', 'SS', 'CF', 'CA'].includes(position)) return 'text-red-400';
    return 'text-gray-400';
};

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


export const playerColumnsConfig: PlayerColumnConfig[] = [
    { key: 'POS', label: 'POS', className: "w-12 text-xs" },
    { key: 'NOME', label: 'Jogador', className: 'min-w-[150px] font-medium' },
    { key: 'IDADE', label: 'Idade', className: 'text-center w-16 text-xs' },
    { key: 'NACIONALIDADE', label: 'País', className: 'w-24 pr-4' },
    { key: 'OVERALL', label: 'OVR', className: 'text-center font-bold w-16 p-2' },
    { key: 'BOLA', label: 'Bola', className: 'text-center w-12' },
    { key: 'POTENCIAL', label: 'Potencial', className: 'w-24 text-center' },
    { key: 'STATUS', label: 'Status', className: 'w-20 text-xs' },
    { key: 'INFO', label: 'Info', className: 'w-12 text-center' },
    { key: 'END CLUB', label: 'Carreira', className: 'w-24 text-center' },
    { key: 'SÁLARIO', label: 'Salário', className: 'text-right whitespace-nowrap text-xs' },
    { key: 'VALOR DE MERCADO', label: 'Valor', className: 'text-right whitespace-nowrap text-xs' },
];

const getRatingFromPotential = (potentialValue: string | number | undefined): number => {
    if (potentialValue === undefined || potentialValue === null) return 0;
    const potentialString = String(potentialValue).replace(',', '.');
    const numericPotential = parseFloat(potentialString);
    if (isNaN(numericPotential)) return 0;
    return numericPotential;
};

const StarRating = ({ rating }: { rating: number }) => {
    const totalStars = 5;
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;
    const emptyStars = totalStars - fullStars - (hasHalfStar ? 1 : 0);
    const starColor = "#facc15"; // Tailwind's yellow-400
    const emptyColor = "#d1d5db"; // Tailwind's gray-300

    return (
        <div className="flex justify-center items-center">
            {[...Array(fullStars)].map((_, i) => (
                <Star key={`full-${i}`} className="h-3 w-3" style={{ fill: starColor, color: starColor }} />
            ))}
            {hasHalfStar && <StarHalf key="half" className="h-3 w-3" style={{ fill: starColor, color: starColor }} />}
            {[...Array(Math.max(0, emptyStars))].map((_, i) => (
                 <Star key={`empty-${i}`} className="h-3 w-3" style={{ color: emptyColor, fill: 'transparent' }} />
            ))}
        </div>
    );
};


export const renderPlayerCell = (
    player: Player, 
    col: PlayerColumnConfig, 
    index: number,
    formatCurrency: (value: number) => string,
    team?: TeamDataWithGroup,
    getFlagUrl?: (countryName: string) => string | null
): React.ReactNode => {
    const value = player[col.key as keyof Player] as any;

    switch (col.key) {
        case 'POS':
            return (
                <div style={getPositionColorStyle(player.POS)} className="text-xs font-bold text-white px-1 py-0.5 rounded text-center">
                    {player.POS}
                </div>
            );
        case 'OVERALL':
            return (
                <span className="font-bold text-lg">{value}</span>
            );
        case 'BOLA':
            const ballType = player['BOLA'];
            const imageUrl = ballType ? getBallImageUrl(ballType) : null;
            if (!imageUrl) return <span className="text-xs text-muted-foreground">-</span>;
            return (
                 <div className="flex justify-center">
                    <NextImage src={imageUrl} alt={ballType} width={20} height={20} title={ballType}/>
                </div>
            )
        case 'NOME':
             const pesdbUrl = player.PESDB_ID ? `https://pesdb.net/efootball/?id=${player.PESDB_ID}&mode=authentic` : `https://pesdb.net/efootball/?name=${encodeURIComponent(player.NOME)}&mode=authentic`;
             return (
                <PlayerIframeModal url={pesdbUrl} title={player.NOME}>
                    <div className="flex items-center gap-2 cursor-pointer hover:underline">
                        <PlayerAvatar player={player} className="h-10 w-10" />
                        <span className="text-xs">{player.NOME}</span>
                    </div>
                </PlayerIframeModal>
            );
        case 'IDADE':
            const age = player.IDADE && Number(player.IDADE) > 0 ? Number(player.IDADE) : calculateAge(player.NASCIMENTO);
            return (
                <div className="flex items-center justify-center gap-1.5">
                    <span className={cn("text-xs", age !== null && age <= 23 ? "font-bold text-green-600" : "")}>
                        {age ?? '-'}
                    </span>
                </div>
             );
        case 'STATUS':
            if (team) {
                if (player.id === team.captainId) return <div className="flex justify-center"><Captions className="h-4 w-4 text-yellow-400" title="Capitão" /></div>;
                if (player.id === team.viceCaptainId) return <div className="flex justify-center"><Medal className="h-4 w-4 text-gray-400" title="Vice-Capitão" /></div>;
                if (player.id === team.keyPlayerId) return <div className="flex justify-center"><Star className="h-4 w-4 text-amber-500" title="Jogador Chave" /></div>;
                if (player.id === team.youngProspectId) return <div className="flex justify-center"><Gem className="h-4 w-4 text-blue-500" title="Jovem Promessa" /></div>;
            }
            if (player.transferStatus === 'TRANSFER_LISTED') return <span className="text-xs font-semibold text-green-600">À Venda</span>
            if (player.transferStatus === 'LOAN_LISTED') return <span className="text-xs font-semibold text-blue-600">Empréstimo</span>
            if (player.STATUS === 'Emprestado') return <span className="text-xs font-semibold text-orange-600 flex items-center gap-1"><Repeat className="h-3 w-3"/> Emprestado</span>
            
            return <span className="text-xs text-muted-foreground">-</span>;
        case 'INFO':
            if (player.INFO === 'BASE') {
                return (
                    <div className="flex justify-center">
                         <Gem className="h-4 w-4 text-emerald-600" />
                    </div>
                )
            }
            return <span className="text-xs text-muted-foreground">-</span>;
        case 'POTENCIAL':
            const rating = getRatingFromPotential(player['POTENCIAL']);
            return <StarRating rating={rating} />;
        case 'SÁLARIO':
             return <span className="text-xs">{formatCurrency(parseCurrencyUtil(value))}</span>;
        case 'VALOR DE MERCADO':
            let marketValue = parseCurrencyUtil(value);
            if (player.INFO === 'BASE') {
                marketValue /= 2;
            }
            return <span className="text-xs">{formatCurrency(marketValue)}</span>;
        case 'NACIONALIDADE':
             if (!player.NACIONALIDADE || !getFlagUrl) return <span className="text-xs">{player.NACIONALIDADE || '-'}</span>;
             const flagUrl = getFlagUrl(player.NACIONALIDADE);
             return (
                 <div className="flex items-center gap-2">
                    {flagUrl && <NextImage src={flagUrl} alt={player.NACIONALIDADE} width={20} height={15} />}
                    <span className="text-xs">{player.NACIONALIDADE}</span>
                 </div>
             );
        case 'END CLUB':
            if (value === 'FIM DE CARREIRA') {
                return (
                    <div className="flex justify-center">
                        <NextImage src="https://i.postimg.cc/6QH8HX9r/123.png" alt="Fim de Carreira" width={32} height={32} title="Fim de Carreira" />
                    </div>
                );
            }
            return <span className="text-xs text-center">{value || ''}</span>;
        default:
            return <span className="text-xs">{value || ''}</span>;
    }
};

export const formations: Record<string, { name: string; positions: string[] }> = {
    '4-4-2': { name: '4-4-2', positions: ['GK', 'RB', 'CB', 'CB', 'LB', 'RMF', 'CMF', 'CMF', 'LMF', 'CF', 'CF'] },
    '4-3-3': { name: '4-3-3', positions: ['GK', 'RB', 'CB', 'CB', 'LB', 'CMF', 'CMF', 'AMF', 'RWF', 'CF', 'LWF'] },
    '4-2-3-1': { name: '4-2-3-1', positions: ['GK', 'RB', 'CB', 'CB', 'LB', 'DMF', 'DMF', 'RMF', 'AMF', 'LMF', 'CF'] },
    '3-5-2': { name: '3-5-2', positions: ['GK', 'CB', 'CB', 'CB', 'RMF', 'CMF', 'DMF', 'CMF', 'LMF', 'CF', 'CF'] },
    '5-3-2': { name: '5-3-2', positions: ['GK', 'RB', 'CB', 'CB', 'CB', 'LB', 'CMF', 'CMF', 'AMF', 'CF', 'CF'] },
    '4-1-2-3': { name: '4-1-2-3', positions: ['GK', 'RB', 'CB', 'CB', 'LB', 'DMF', 'CMF', 'AMF', 'RWF', 'CF', 'LWF'] },
    '4-2-2-2': { name: '4-2-2-2', positions: ['GK', 'RB', 'CB', 'CB', 'LB', 'DMF', 'DMF', 'RMF', 'LMF', 'CF', 'CF'] },
    '3-4-3': { name: '3-4-3', positions: ['GK', 'CB', 'CB', 'CB', 'RMF', 'CMF', 'CMF', 'LMF', 'RWF', 'CF', 'LWF'] },
};

export const positionClasses: Record<string, string> = {
    GK: 'top-[92%] left-1/2 -translate-x-1/2 -translate-y-1/2',
    CB: 'top-[80%] left-1/2 -translate-x-1/2 -translate-y-1/2',
    RB: 'top-[78%] left-[85%] -translate-x-1/2 -translate-y-1/2',
    LB: 'top-[78%] left-[15%] -translate-x-1/2 -translate-y-1/2',
    DMF: 'top-[65%] left-1/2 -translate-x-1/2 -translate-y-1/2',
    CMF: 'top-[50%] left-1/2 -translate-x-1/2 -translate-y-1/2',
    RMF: 'top-[50%] left-[75%] -translate-x-1/2 -translate-y-1/2',
    LMF: 'top-[50%] left-[25%] -translate-x-1/2 -translate-y-1/2',
    AMF: 'top-[35%] left-1/2 -translate-x-1/2 -translate-y-1/2',
    RWF: 'top-[20%] left-[80%] -translate-x-1/2 -translate-y-1/2',
    LWF: 'top-[20%] left-[20%] -translate-x-1/2 -translate-y-1/2',
    SS: 'top-[22%] left-[40%] -translate-x-1/2 -translate-y-1/2',
    CF: 'top-[15%] left-1/2 -translate-x-1/2 -translate-y-1/2',
};
