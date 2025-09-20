
"use client";

import { useState, useMemo, useCallback } from 'react';
import type { Player, TeamDataWithGroup, Formation, TacticalPosition } from '@/hooks/use-championships-manager';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { GripVertical, Save, Undo2, Medal, Gem, Star as StarIcon, Captions } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formations, getPositionColorStyle, getPositionTextColor } from '@/lib/player-columns';
import { PlayerAvatar } from '../player/player-avatar';

interface TacticalBoardProps {
    team: TeamDataWithGroup;
    players: Player[];
    onSave: (updatedTeam: TeamDataWithGroup) => void;
}

const PlayerOnPitch = ({ player, team, x, y, onDragStart }: { player: Player, team: TeamDataWithGroup, x: number, y: number, onDragStart?: (e: React.DragEvent) => void }) => {
    
    const roleIcon = useMemo(() => {
        if (player.id === team.captainId) return <Captions className="h-4 w-4 text-yellow-400 fill-yellow-400" title="Capitão"/>;
        if (player.id === team.viceCaptainId) return <Medal className="h-4 w-4 text-gray-400" title="Vice-Capitão"/>;
        if (player.id === team.keyPlayerId) return <StarIcon className="h-4 w-4 text-amber-500" title="Jogador Chave"/>;
        if (player.id === team.youngProspectId) return <Gem className="h-4 w-4 text-blue-400" title="Jovem Promessa"/>;
        return null;
    }, [player.id, team]);
    
    return (
        <div 
            draggable 
            onDragStart={onDragStart}
            className="absolute flex flex-col items-center gap-1 text-center w-24 cursor-grab active:cursor-grabbing group"
            style={{ left: `${x}%`, top: `${y}%`, transform: 'translate(-50%, -50%)' }}
        >
            <div className="relative">
                <PlayerAvatar player={player} className="w-12 h-12 drop-shadow-lg" />
                 {roleIcon && (
                    <div className="absolute -top-1 -right-1 bg-gray-900/80 rounded-full p-0.5">
                        {roleIcon}
                    </div>
                )}
            </div>
            <div className="text-xs font-semibold bg-gray-900/70 text-white px-1.5 py-1 rounded-sm w-full text-center shadow-lg">
                 <div className="flex items-center justify-center gap-1.5 mb-0.5">
                    <span
                        style={getPositionColorStyle(player.POS)}
                        className="text-xs font-bold text-white px-1 py-0.5 rounded"
                    >
                        {player.POS}
                    </span>
                    <span className="font-bold text-sm">{player.OVERALL}</span>
                </div>
                <p className="font-semibold text-white/90 text-xs leading-tight break-words">
                    {player.NOME}
                </p>
            </div>
        </div>
    );
};

const positionOrder: string[] = ['GK', 'CB', 'RB', 'LB', 'DMF', 'CMF', 'RMF', 'LMF', 'AMF', 'RWF', 'LWF', 'SS', 'CF'];

export default function TacticalBoard({ team, players, onSave }: TacticalBoardProps) {
    const [formation, setFormation] = useState<Formation>(
        team.formation || { type: '4-3-3', positions: [] }
    );
    const [isDirty, setIsDirty] = useState(false);

    const handleFormationChange = (type: string) => {
        setIsDirty(true);
        setFormation(prev => ({...prev, type}));
    };

    const getPlayerById = useCallback((id: string | null) => {
        if (!id) return null;
        return players.find(p => p.id === id) || null;
    }, [players]);
    
    const positionedPlayerIds = useMemo(() => {
        return new Set(formation.positions.map(p => p.playerId));
    }, [formation]);
    
    const availablePlayers = useMemo(() => {
        return players
            .filter(p => !positionedPlayerIds.has(p.id))
            .sort((a, b) => {
                const posA = a.POS === 'CA' ? 'CF' : a.POS;
                const posB = b.POS === 'CA' ? 'CF' : b.POS;
                const indexA = positionOrder.indexOf(posA);
                const indexB = positionOrder.indexOf(posB);
                
                const effectiveIndexA = indexA === -1 ? Infinity : indexA;
                const effectiveIndexB = indexB === -1 ? Infinity : indexB;

                if(effectiveIndexA !== effectiveIndexB) {
                    return effectiveIndexA - effectiveIndexB;
                }
                return (parseInt(b.OVERALL, 10) || 0) - (parseInt(a.OVERALL, 10) || 0);
            });
    }, [players, positionedPlayerIds]);

    const onDragStart = (e: React.DragEvent, player: Player) => {
        e.dataTransfer.setData('player', JSON.stringify(player));
    };

    const onDrop = (e: React.DragEvent) => {
        e.preventDefault();
        const player = JSON.parse(e.dataTransfer.getData('player')) as Player;
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        
        setIsDirty(true);
        setFormation(prev => {
            const existingIndex = prev.positions.findIndex(p => p.playerId === player.id);
            if (existingIndex > -1) {
                const newPositions = [...prev.positions];
                newPositions[existingIndex] = { ...newPositions[existingIndex], x, y };
                return { ...prev, positions: newPositions };
            } else {
                 return { ...prev, positions: [...prev.positions, { playerId: player.id, x, y, positionKey: player.POS }] };
            }
        });
    };
    
     const onListDrop = (e: React.DragEvent) => {
        e.preventDefault();
        const player = JSON.parse(e.dataTransfer.getData('player')) as Player;
        
        setIsDirty(true);
        setFormation(prev => ({
            ...prev,
            positions: prev.positions.filter(p => p.playerId !== player.id)
        }));
    };
    
    const onDragOver = (e: React.DragEvent) => {
        e.preventDefault();
    };

    const handleSave = () => {
        onSave({ ...team, formation });
        setIsDirty(false);
    };

    const handleReset = () => {
        setFormation(prev => ({ ...prev, positions: [] }));
        setIsDirty(true);
    };

    return (
        <Card>
            <CardHeader className="flex flex-row justify-between items-start">
                <div>
                    <CardTitle>Quadro Tático</CardTitle>
                    <CardDescription>Arraste os jogadores para posicioná-los livremente no campo.</CardDescription>
                </div>
                 <div className="flex gap-2">
                     <Button onClick={handleReset} variant="outline" disabled={formation.positions.length === 0}>
                        <Undo2 className="mr-2 h-4 w-4" />
                        Resetar Campo
                    </Button>
                    <Select onValueChange={handleFormationChange} defaultValue={formation.type}>
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Formação Tática" />
                        </SelectTrigger>
                        <SelectContent>
                            {Object.values(formations).map(f => (
                                <SelectItem key={f.name} value={f.name}>{f.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                     <Button onClick={handleSave} disabled={!isDirty}>
                        <Save className="mr-2 h-4 w-4" />
                        Salvar Tática
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                 <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-6">
                    <div 
                        onDrop={onDrop}
                        onDragOver={onDragOver}
                        className="relative w-full aspect-[7/9] bg-gray-800 border-4 border-gray-600/50 overflow-hidden flex flex-col items-center rounded-lg"
                    >
                        {/* Pitch Markings */}
                        <div className="absolute top-1/2 left-0 right-0 h-[2px] bg-gray-600/50"></div>
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 border-2 border-gray-600/50 rounded-full"></div>
                        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[60%] h-24 border-2 border-gray-600/50 rounded-b-xl border-t-0"></div>
                        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[60%] h-24 border-2 border-gray-600/50 rounded-t-xl border-b-0"></div>
                        {/* Concentric Circles */}
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] rounded-full border-2 border-gray-700/60"></div>
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full border-2 border-gray-700/50"></div>
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full border-2 border-gray-700/40"></div>
                        
                        {formation.positions.map(({ playerId, x, y }) => {
                            const player = getPlayerById(playerId);
                            if (!player) return null;
                            return (
                                <PlayerOnPitch
                                    key={playerId}
                                    player={player}
                                    team={team}
                                    x={x}
                                    y={y}
                                    onDragStart={(e) => onDragStart(e, player)}
                                />
                            )
                        })}
                    </div>

                    <Card 
                        className="flex flex-col"
                        onDrop={onListDrop}
                        onDragOver={onDragOver}
                    >
                        <CardHeader className="flex-shrink-0">
                            <CardTitle className="text-lg">Jogadores Disponíveis</CardTitle>
                            <CardDescription>Arraste um jogador para o campo.</CardDescription>
                        </CardHeader>
                        <CardContent className="flex-grow p-4">
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
                                {availablePlayers.length > 0 ? (
                                    availablePlayers.map(p => (
                                    <div 
                                        key={p.id}
                                        draggable
                                        onDragStart={(e) => onDragStart(e, p)}
                                        className="p-2 rounded-md bg-muted hover:bg-muted/80 flex flex-col items-center text-center gap-1 cursor-grab active:cursor-grabbing"
                                    >
                                        <div style={getPositionColorStyle(p.POS)} className="text-xs font-bold text-white px-1 py-0.5 rounded w-12 text-center">
                                            {p.POS}
                                        </div>
                                        <PlayerAvatar player={p} className="w-10 h-10"/>
                                        <div className="text-xs w-full">
                                            <p className="font-semibold truncate">{p.NOME}</p>
                                            <p className="text-muted-foreground">OVR: {p.OVERALL}</p>
                                        </div>
                                    </div>
                                    ))
                                ) : (
                                    <p className="text-center text-muted-foreground pt-10 col-span-full">Todos os jogadores foram posicionados.</p>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </CardContent>
        </Card>
    );
}
