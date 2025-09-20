
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { useChampionships } from '@/context/championships-context';
import type { Match, TeamDataWithGroup, Championship } from '@/hooks/use-championships-manager';
import { useLeagueSettings } from '@/hooks/use-league-settings';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Home,
  ChevronRight,
  Calendar as CalendarIcon,
  Shirt,
  Store,
  Gavel,
  Minus,
} from "lucide-react";
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import { Calendar } from '@/components/ui/calendar';
import Image from 'next/image';
import { Badge } from '@/components/ui/badge';
import { format, isSameDay, parseISO, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { DateRange } from 'react-day-picker';
import HeaderProfileMenu from '@/components/layout/header-profile-menu';


interface MatchWithDetails extends Match {
    teamA: TeamDataWithGroup | undefined;
    teamB: TeamDataWithGroup | undefined;
    championshipName: string;
}

const DayWithEvents = ({ date, allMatches, leagueSettings, selectedChampionshipId, championships }: { date: Date, allMatches: MatchWithDetails[], leagueSettings: ReturnType<typeof useLeagueSettings>['settings'], selectedChampionshipId: string | null, championships: Championship[] }) => {
    const dayMatches = useMemo(() => allMatches.filter(m => isSameDay(new Date(m.date), date)), [allMatches, date]);
    
    const isMarketDay = leagueSettings.marketStart && leagueSettings.marketEnd && isWithinInterval(date, { start: parseISO(leagueSettings.marketStart), end: parseISO(leagueSettings.marketEnd) });
    const isAuctionDay = leagueSettings.auctionStart && leagueSettings.auctionEnd && isWithinInterval(date, { start: parseISO(leagueSettings.auctionStart), end: parseISO(leagueSettings.auctionEnd) });
    
    let isSeasonDay = false;
    // Use league-wide season if no specific championship is selected
    if (!selectedChampionshipId && leagueSettings.seasonStart && leagueSettings.seasonEnd) {
        isSeasonDay = isWithinInterval(date, { start: parseISO(leagueSettings.seasonStart), end: parseISO(leagueSettings.seasonEnd) });
    } 
    // Otherwise, check the selected championship's season
    else if (selectedChampionshipId) {
        const champ = championships.find(c => c.id === selectedChampionshipId);
        if (champ?.settings.startDate && champ?.settings.endDate) {
            const start = parseISO(champ.settings.startDate);
            const end = parseISO(champ.settings.endDate);
            if(date >= start && date <= end) {
                isSeasonDay = true;
            }
        }
    }


    return (
        <div className="flex flex-col h-full">
            <time dateTime={date.toISOString()} className="pl-1 pt-1">{format(date, 'd')}</time>
            <div className="flex-1"></div>
            <div className="flex flex-col p-1 gap-0.5">
                {dayMatches.length > 0 && <div className="h-1.5 w-full bg-primary rounded-full" title={`${dayMatches.length} jogo(s)`}></div>}
                {isSeasonDay && <div className="h-1.5 w-full bg-green-500 rounded-full" title="Temporada"></div>}
                {isMarketDay && <div className="h-1.5 w-full bg-orange-500 rounded-full" title="Mercado Aberto"></div>}
                {isAuctionDay && <div className="h-1.5 w-full bg-purple-500 rounded-full" title="Leilão Ativo"></div>}
            </div>
        </div>
    );
};


export default function CalendarioPage() {
    const { championships, isInitialized: champsInitialized } = useChampionships();
    const { settings: leagueSettings, isInitialized: leagueSettingsInitialized } = useLeagueSettings();
    const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [selectedChampionshipId, setSelectedChampionshipId] = useState<string | null>(null);
    
    const isInitialized = champsInitialized && leagueSettingsInitialized;

    const allMatches = useMemo((): MatchWithDetails[] => {
        if (!isInitialized) return [];
        return championships.flatMap(c => 
            (c.matches || []).map(m => ({
                ...m,
                teamA: c.teams.find(t => t.id === m.teamAId),
                teamB: c.teams.find(t => t.id === m.teamBId),
                championshipName: c.settings.name,
            }))
        );
    }, [championships, isInitialized]);
    

    const handleDateSelect = (date: Date | undefined) => {
        setSelectedDate(date);
    }
    
    if (!isInitialized) {
        return (
            <div className="flex-1 p-4 sm:p-6 md:p-8 space-y-4">
                <Skeleton className="h-8 w-64" />
                <Skeleton className="md:col-span-1 h-96" />
            </div>
        )
    }

    return (
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
            <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
                 <div className="flex items-center gap-2">
                    <Link href="/" className="text-muted-foreground hover:text-foreground">
                        <Home className="h-5 w-5" />
                    </Link>
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    <span className="font-semibold text-foreground">Calendário</span>
                </div>
                 <div className="ml-auto flex items-center gap-2">
                    <HeaderProfileMenu />
                </div>
            </header>
            <main className="flex-1 p-4 sm:p-6 md:p-8">
                <div className="bg-background rounded-lg shadow-sm border">
                    <Calendar
                        mode="single"
                        selected={selectedDate}
                        onSelect={handleDateSelect}
                        month={currentMonth}
                        onMonthChange={setCurrentMonth}
                        locale={ptBR}
                        className="p-0"
                        classNames={{
                           table: 'w-full h-full border-collapse',
                           head_row: 'flex border-b',
                           head_cell: 'w-full text-muted-foreground font-normal text-sm capitalize p-2',
                           row: 'flex w-full border-b',
                           cell: 'h-24 lg:h-32 w-full text-center text-sm p-0 relative [&:has([aria-selected])]:bg-accent/50 first:[&:has([aria-selected])]:rounded-l-lg last:[&:has([aria-selected])]:rounded-r-lg focus-within:relative focus-within:z-20 border-l',
                           day: 'w-full h-full p-0 focus:relative focus:z-20',
                           day_selected: 'bg-primary/20 text-primary',
                           day_today: 'bg-accent text-accent-foreground',
                           day_outside: 'text-muted-foreground opacity-50',
                           day_disabled: 'text-muted-foreground opacity-50',
                           caption: 'flex justify-center items-center relative h-16 bg-foreground text-background px-4',
                           caption_label: 'text-xl font-bold uppercase tracking-wider',
                           nav_button_previous: 'absolute left-2 text-background hover:text-background/80',
                           nav_button_next: 'absolute right-2 text-background hover:text-background/80',
                        }}
                        components={{
                            DayContent: ({ date }) => <DayWithEvents date={date} allMatches={allMatches} leagueSettings={leagueSettings} selectedChampionshipId={selectedChampionshipId} championships={championships} />
                        }}
                    />
                </div>
                
                 
                  <div className="mt-6 border-t pt-4">
                     <h4 className="font-semibold mb-2">Legenda</h4>
                     <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
                        <div className="flex items-center gap-2"><div className="w-3 h-1.5 rounded-full bg-primary"></div> Jogo(s) Agendado(s)</div>
                        <div className="flex items-center gap-2"><div className="w-3 h-1.5 rounded-full bg-green-500"></div> Período da Temporada</div>
                        <div className="flex items-center gap-2"><div className="w-3 h-1.5 rounded-full bg-orange-500"></div> Mercado Aberto</div>
                        <div className="flex items-center gap-2"><div className="w-3 h-1.5 rounded-full bg-purple-500"></div> Leilão Ativo</div>
                    </div>
                </div>

            </main>
        </div>
    );
}
