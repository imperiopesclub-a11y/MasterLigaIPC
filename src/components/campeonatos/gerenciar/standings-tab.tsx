
"use client";

import type { Championship } from '@/hooks/use-championships-manager';
import type { TeamData } from '@/components/campeonatos/pontos-corridos-modal';
import { calculateStandings } from '@/lib/championship-utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from '@/components/ui/button';
import { useState, useMemo } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Shield, Edit, CheckCircle, XCircle, MinusCircle, User } from 'lucide-react';
import EditTeamModal from './edit-team-modal';
import Image from 'next/image';
import TeamDetailsModal from './team-details-modal';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import AdjustPointsModal from './adjust-points-modal';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';


type StandingsTabProps = {
    championship: Championship;
    onUpdate: (updatedData: Partial<Championship>) => void;
    viewMode: 'general' | 'groups';
    isUserAdmin: boolean;
    canEdit: boolean;
    logoUrl?: string | null;
};

const FormIcon = ({ result }: { result: 'W' | 'D' | 'L' }) => {
    const className = cn("h-4 w-4", {
        "text-green-500": result === 'W',
        "text-gray-400": result === 'D',
        "text-red-500": result === 'L',
    });
    const tooltipText = result === 'W' ? 'Vitória' : result === 'D' ? 'Empate' : 'Derrota';
    
    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger>
                    {result === 'W' && <CheckCircle className={className} />}
                    {result === 'D' && <MinusCircle className={className} />}
                    {result === 'L' && <XCircle className={className} />}
                </TooltipTrigger>
                <TooltipContent><p>{tooltipText}</p></TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
};

const StandingsTable = ({
    standings,
    championship,
    onUpdate,
    title,
    description,
    logoUrl,
    isGrouped = false,
    isUserAdmin,
    canEdit,
}: {
    standings: ReturnType<typeof calculateStandings>;
    championship: Championship;
    onUpdate: (updatedData: Partial<Championship>) => void;
    title: string;
    description: string;
    logoUrl?: string | null;
    isGrouped?: boolean;
    isUserAdmin: boolean;
    canEdit: boolean;
}) => {
    const { toast } = useToast();
    
    const { accessZone, relegationZone, totalTeams } = championship.settings;
    const { qualifiedPerGroup } = (championship.settings as any).qualifiedPerGroup ? championship.settings : { qualifiedPerGroup: 0 };
    
    const getRowClass = (index: number) => {
        if(isGrouped) {
             if (index < qualifiedPerGroup) {
                return "bg-blue-500/10";
            }
        } else if (championship.settings.type === 'torneio-extra') {
             if (index < 8) return "bg-green-500/10"; // Qualified directly
             if (index >= 8 && index < 24) return "bg-yellow-500/10"; // Playoffs
        } else {
            if (championship.settings.type === 'pontos-corridos') {
                if (index < accessZone) return "bg-blue-500/10";
                if (index >= totalTeams - relegationZone) return "bg-red-500/10";
            }
        }
        return "";
    };

    const handleSaveTeam = (updatedTeam: TeamData) => {
        const updatedTeams = championship.teams.map(t =>
            t.id === updatedTeam.id ? updatedTeam : t
        );
        onUpdate({ teams: updatedTeams });
        toast({
            title: "Equipe Atualizada!",
            description: `As informações da equipe "${updatedTeam.name}" foram salvas.`,
        });
    };
    
    const handleAdjustPoints = (teamId: string, points: number) => {
        const currentAdjustments = championship.pointAdjustments || {};
        const newAdjustments = {
            ...currentAdjustments,
            [teamId]: (currentAdjustments[teamId] || 0) + points,
        };
        onUpdate({ pointAdjustments: newAdjustments });
    };

    const getTiebreakerText = () => {
        const settings = championship.settings;
        let tiebreakersArray: string[] = [];

        if (settings.type === 'torneio-extra') {
            tiebreakersArray = (settings as any).fase1Tiebreakers || [];
        } else if (Array.isArray(settings.tiebreakers)) {
            tiebreakersArray = settings.tiebreakers;
        }

        return tiebreakersArray.length > 0 ? tiebreakersArray.join(', ') : 'N/A';
    };
    
    return (
        <Card>
            <CardHeader>
                <div className="flex items-center gap-4">
                    {logoUrl && <Image src={logoUrl} alt={title} width={56} height={56} className="object-contain" />}
                    <div>
                        <CardTitle>{title}</CardTitle>
                        <CardDescription>{description}</CardDescription>
                         <p className="text-xs text-muted-foreground mt-1">Critérios de Desempate: {getTiebreakerText()}</p>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-[50px] text-center">Pos</TableHead>
                            <TableHead>Equipe</TableHead>
                            <TableHead className="text-center">P</TableHead>
                            <TableHead className="text-center">J</TableHead>
                            <TableHead className="text-center">V</TableHead>
                            <TableHead className="text-center">E</TableHead>
                            <TableHead className="text-center">D</TableHead>
                            <TableHead className="text-center">GP</TableHead>
                            <TableHead className="text-center">GC</TableHead>
                            <TableHead className="text-center">SG</TableHead>
                             <TableHead className="text-center">Últimos 5</TableHead>
                             {isUserAdmin && <TableHead className="text-center w-[150px]">Ações</TableHead>}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {standings.map((s, index) => {
                            const team = championship.teams.find(t => t.id === s.teamId);
                            if (!team) return null;

                            return (
                                <TableRow key={s.teamId} className={getRowClass(index)}>
                                    <TableCell className="font-medium text-center">{index + 1}</TableCell>
                                    <TableCell className="font-medium">
                                        <TeamDetailsModal team={team} championship={championship}>
                                            <Button variant="link" className="p-0 h-auto font-medium text-base text-foreground flex items-center gap-3 text-left">
                                                {team.logoUrl && <Image src={team.logoUrl} alt={team.name} width={32} height={32} className="object-contain" />}
                                                <div>
                                                    <span>{s.teamName}</span>
                                                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                                                        <User className="h-3 w-3" />
                                                        {s.managerName}
                                                    </p>
                                                    {s.pointsAdjusted !== 0 && (
                                                        <p className={`text-xs font-semibold mt-1 ${s.pointsAdjusted > 0 ? 'text-green-600' : 'text-destructive'}`}>
                                                            (Ajuste: {s.pointsAdjusted > 0 ? '+' : ''}{s.pointsAdjusted} pts)
                                                        </p>
                                                    )}
                                                </div>
                                            </Button>
                                       </TeamDetailsModal>
                                    </TableCell>
                                    <TableCell className="font-extrabold text-lg text-center">{s.points}</TableCell>
                                    <TableCell className="text-center">{s.played}</TableCell>
                                    <TableCell className="text-center">{s.wins}</TableCell>
                                    <TableCell className="text-center">{s.draws}</TableCell>
                                    <TableCell className="text-center">{s.losses}</TableCell>
                                    <TableCell className="text-center">{s.goalsFor}</TableCell>
                                    <TableCell className="text-center">{s.goalsAgainst}</TableCell>
                                    <TableCell className="text-center">{s.goalDifference}</TableCell>
                                     <TableCell className="text-center">
                                        <div className="flex items-center justify-center gap-1">
                                            {s.form.map((result, i) => <FormIcon key={i} result={result} />)}
                                        </div>
                                    </TableCell>
                                     {isUserAdmin && (
                                        <TableCell className="text-center">
                                            <div className="flex items-center justify-center gap-1">
                                                <AdjustPointsModal team={team} onAdjust={handleAdjustPoints}>
                                                    <Button variant="outline" size="icon" className="h-8 w-8" disabled={!canEdit}>
                                                        <Edit className="h-4 w-4" />
                                                    </Button>
                                                </AdjustPointsModal>
                                            </div>
                                        </TableCell>
                                    )}
                                </TableRow>
                            )
                        })}
                    </TableBody>
                </Table>
                 <div className="flex flex-wrap justify-end gap-4 mt-4 p-4 text-xs">
                     {isGrouped && (
                         <div className="flex items-center gap-2">
                            <div className="w-4 h-4 rounded-full bg-blue-500/50 border border-blue-600"></div>
                            <span>Zona de Classificação</span>
                        </div>
                     )}
                     {!isGrouped && championship.settings.type === 'torneio-extra' && (
                         <>
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded-full bg-green-500/50 border border-green-600"></div>
                                <span>Classificação Direta (Oitavas)</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded-full bg-yellow-500/50 border border-yellow-600"></div>
                                <span>Repescagem (Playoffs)</span>
                            </div>
                         </>
                     )}
                     {!isGrouped && championship.settings.type === 'pontos-corridos' && (
                        <>
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded-full bg-blue-500/50 border border-blue-600"></div>
                                <span>Zona de Acesso / Campeão</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded-full bg-red-500/50 border border-red-600"></div>
                                <span>Zona de Rebaixamento</span>
                            </div>
                        </>
                     )}
                </div>
            </CardContent>
        </Card>
    )
}

export default function StandingsTab({ championship, onUpdate, viewMode, isUserAdmin, canEdit, logoUrl }: StandingsTabProps) {
    if (viewMode === 'groups') {
        const groups = [...new Set(championship.teams.map(t => t.group).filter(Boolean))].sort();
        
        return (
            <Accordion type="multiple" className="w-full space-y-2">
                {groups.map(groupName => {
                    const groupStandings = calculateStandings(
                        championship.teams,
                        championship.matches,
                        (championship.settings as any).groupStageTiebreakers || [],
                        championship.pointAdjustments,
                        groupName
                    );
                    return (
                        <AccordionItem value={groupName} key={groupName}>
                            <AccordionTrigger className="text-lg font-semibold bg-card border rounded-md hover:bg-muted/80">
                                Classificação - {groupName}
                            </AccordionTrigger>
                            <AccordionContent className="pt-2">
                                <StandingsTable
                                    standings={groupStandings}
                                    championship={championship}
                                    onUpdate={onUpdate}
                                    title={`Desempenho do ${groupName}`}
                                    description={`Acompanhe a classificação em tempo real.`}
                                    logoUrl={logoUrl}
                                    isGrouped={true}
                                    isUserAdmin={isUserAdmin}
                                    canEdit={canEdit}
                                />
                            </AccordionContent>
                        </AccordionItem>
                    );
                })}
            </Accordion>
        );
    }
    
    // Default to 'general' view
    const standingsTiebreakers = championship.settings.type === 'torneio-extra' 
        ? (championship.settings as any).fase1Tiebreakers 
        : championship.settings.tiebreakers;

    const generalStandings = calculateStandings(
        championship.teams, 
        championship.matches, 
        standingsTiebreakers || [], 
        championship.pointAdjustments
    );

    return (
       <StandingsTable
            standings={generalStandings}
            championship={championship}
            onUpdate={onUpdate}
            title={championship.settings.name}
            description="Acompanhe a classificação em tempo real do campeonato. Clique no nome da equipe para ver seus detalhes."
            logoUrl={logoUrl}
            isUserAdmin={isUserAdmin}
            canEdit={canEdit}
        />
    );
}
