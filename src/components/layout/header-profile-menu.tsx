
"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Crown, Settings, Shirt, LogOut, ChevronDown, UserCog } from 'lucide-react';
import { useCurrentUser } from '@/hooks/use-current-user';
import { useImpersonation } from '@/hooks/use-impersonation';
import { useAuth } from '@/app/auth/page';

const DateTimeDisplay = () => {
    const [dateTime, setDateTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => setDateTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const timeString = dateTime.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const dateString = dateTime.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    }).replace('.', '');

    return (
        <div className="text-right text-xs text-muted-foreground hidden md:block">
            <p className="font-semibold text-sm text-foreground capitalize">
                {dateTime.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}, {timeString}
            </p>
            <p>{dateString}</p>
        </div>
    );
};


export default function HeaderProfileMenu() {
    const { authenticatedUser, loadingAuth } = useAuth();
    const { isInitialized, adminUser, activeParticipant, isImpersonating } = useCurrentUser();
    const { logout } = useAuth();
    const { setImpersonatedParticipantId } = useImpersonation();
    
    const displayName = activeParticipant?.manager || adminUser?.username || authenticatedUser?.username;
    const avatarSeed = activeParticipant?.psnId || adminUser?.username || authenticatedUser?.id;
    const userRole = adminUser?.role;

    return (
        <div className="flex items-center gap-4">
            <DateTimeDisplay />
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="flex items-center gap-2">
                        <div className="relative">
                            <Avatar className="h-8 w-8">
                                {!authenticatedUser || loadingAuth ? (
                                     <AvatarFallback><Skeleton className="h-8 w-8 rounded-full" /></AvatarFallback>
                                ) : (
                                    <>
                                        <AvatarImage src={`https://api.dicebear.com/8.x/bottts/svg?seed=${avatarSeed}`} alt={displayName} />
                                        <AvatarFallback>{displayName?.charAt(0)}</AvatarFallback>
                                    </>
                                )}
                            </Avatar>
                            {userRole === 'ADM' && !isImpersonating && <Crown className="absolute -top-1 -right-1 h-4 w-4 text-yellow-500 fill-yellow-500 transform rotate-12" />}
                            {isImpersonating && <UserCog className="absolute -top-1 -right-1 h-4 w-4 text-blue-500 fill-blue-500" />}
                        </div>
                        <span className="hidden md:inline">{!authenticatedUser || loadingAuth ? <Skeleton className="h-4 w-20"/> : displayName}</span>
                        <ChevronDown className="h-4 w-4 hidden md:inline" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Minha Conta</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild><Link href="/plantel" className="flex items-center w-full"><Shirt className="mr-2 h-4 w-4"/>Meu Plantel</Link></DropdownMenuItem>
                    {userRole === 'ADM' && (
                        <>
                            <DropdownMenuItem asChild><Link href="/configuracoes" className="flex items-center w-full"><Settings className="mr-2 h-4 w-4"/>Configurações</Link></DropdownMenuItem>
                            <DropdownMenuSeparator />
                        </>
                    )}
                    {isImpersonating && (
                        <DropdownMenuItem onClick={() => setImpersonatedParticipantId(null)}>
                            <UserCog className="mr-2 h-4 w-4"/> Voltar para Admin
                        </DropdownMenuItem>
                    )}
                    <DropdownMenuItem onClick={logout}><LogOut className="mr-2 h-4 w-4"/>Sair</DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );
}
