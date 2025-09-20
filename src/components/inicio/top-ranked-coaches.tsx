
"use client";

import React, { useState } from 'react';
import { useChampionships } from '@/context/championships-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '../ui/button';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function TopRankedCoaches() {
    const { coachRanking } = useChampionships();
    const [isExpanded, setIsExpanded] = useState(false);

    const coachesToShow = isExpanded ? coachRanking : coachRanking.slice(0, 5);

    return (
        <Card className="xl:col-span-1">
            <CardHeader>
                <CardTitle>Ranking de Managers</CardTitle>
                <CardDescription>
                    A classificação geral dos managers com base no desempenho.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-12 text-center">#</TableHead>
                            <TableHead>Manager</TableHead>
                            <TableHead className="text-center">P</TableHead>
                            <TableHead className="text-center">J</TableHead>
                            <TableHead className="text-center">V</TableHead>
                            <TableHead className="text-center">T</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {coachesToShow.length > 0 ? (
                            coachesToShow.map((coach, index) => (
                                <TableRow key={coach.name}>
                                    <TableCell className="text-center font-medium">{index + 1}</TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-3">
                                            <Avatar className="hidden h-9 w-9 sm:flex">
                                                <AvatarImage src={`https://api.dicebear.com/8.x/bottts/svg?seed=${coach.psnId}`} alt="Avatar" />
                                                <AvatarFallback>{coach.name.charAt(0)}</AvatarFallback>
                                            </Avatar>
                                            <span className="font-medium">{coach.name}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-center font-bold">{coach.points}</TableCell>
                                    <TableCell className="text-center">{coach.played}</TableCell>
                                    <TableCell className="text-center">{coach.wins}</TableCell>
                                    <TableCell className="text-center">{coach.championships}</TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={6} className="text-center h-24">
                                     Nenhum manager no ranking ainda.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
            {coachRanking.length > 5 && (
                 <CardFooter className="justify-center">
                    <Button variant="ghost" onClick={() => setIsExpanded(!isExpanded)}>
                        {isExpanded ? 'Ver menos' : 'Ver mais'}
                        <ChevronDown className={cn("ml-2 h-4 w-4 transition-transform", isExpanded && "rotate-180")} />
                    </Button>
                </CardFooter>
            )}
        </Card>
    );
}
