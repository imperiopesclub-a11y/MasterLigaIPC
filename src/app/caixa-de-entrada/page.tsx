
"use client";

import React, { useState, useMemo, useCallback, useEffect } from "react";
import Link from 'next/link';
import { Home, ChevronRight, Inbox, MailOpen, Search, Trash2 } from "lucide-react";
import { useChampionships } from "@/context/championships-context";
import { type Notification } from "@/hooks/use-championships-manager";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatDistanceToNow, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import NotificationViewer from "@/components/caixa-de-entrada/notification-viewer";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import HeaderProfileMenu from "@/components/layout/header-profile-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

export default function CaixaDeEntradaPage() {
    const { notifications, news, setNotifications, isInitialized, clearNotifications } = useChampionships();
    const [selectedNotificationId, setSelectedNotificationId] = useState<string | null>(null);
    const { toast } = useToast();

    useEffect(() => {
        if (isInitialized && notifications && notifications.length > 0 && !selectedNotificationId) {
            setSelectedNotificationId(notifications[0].id);
        }
    }, [isInitialized, notifications, selectedNotificationId]);

    const handleSelectNotification = useCallback((id: string) => {
        setSelectedNotificationId(id);
        setNotifications(prev => 
            (prev || []).map(n => n.id === id ? { ...n, isRead: true } : n)
        );
    }, [setNotifications]);

    const selectedNotification = useMemo(() => {
        return (notifications || []).find(n => n.id === selectedNotificationId) || null;
    }, [notifications, selectedNotificationId]);

    const selectedNewsItem = useMemo(() => {
        if(selectedNotification?.type !== 'news' || !news) return null;
        return news.find(n => n.relatedEvent?.type === 'championship_end' && n.relatedEvent.championshipId === selectedNotification.link) || 
               news.find(n => n.relatedEvent?.type === 'transfer' && n.relatedEvent.transferId === selectedNotification.link) ||
               news.find(n => n.headline === selectedNotification.message.replace('📰 ',''));
    }, [selectedNotification, news]);

    const handleClearInbox = () => {
        clearNotifications();
        setSelectedNotificationId(null);
        toast({
            title: "Caixa de Entrada Limpa!",
            description: "Todas as notificações foram removidas."
        });
    }

    if (!isInitialized) {
        return (
             <div className="flex-1 p-4 sm:p-6 md:p-8 grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-1"><Skeleton className="h-full w-full" /></div>
                <div className="md:col-span-2"><Skeleton className="h-full w-full" /></div>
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
                    <span className="font-semibold text-foreground">Caixa de Entrada</span>
                </div>
                <div className="ml-auto flex items-center gap-2">
                    <HeaderProfileMenu />
                </div>
            </header>
            <main className="flex-1 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 p-4 sm:p-6 md:p-8">
                {/* Left Column: Notification List */}
                <div className="md:col-span-1 lg:col-span-1 xl:col-span-1 bg-card border rounded-lg flex flex-col h-full max-h-[calc(100vh-120px)]">
                    <div className="p-4 border-b">
                         <div className="flex items-center justify-between">
                            <h2 className="text-lg font-semibold flex items-center gap-2"><Inbox/> Caixa de Entrada</h2>
                             <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="icon" disabled={notifications.length === 0}>
                                        <Trash2 className="h-4 w-4"/>
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Limpar Caixa de Entrada?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            Esta ação não pode ser desfeita. Todas as notificações serão permanentemente removidas.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                        <AlertDialogAction onClick={handleClearInbox}>Limpar</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                         </div>
                         <div className="relative mt-2">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground"/>
                            <Input placeholder="Buscar..." className="pl-8"/>
                         </div>
                    </div>
                    <ScrollArea className="flex-1">
                        {notifications.length === 0 ? (
                             <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground p-8">
                                <Inbox className="h-12 w-12 mb-4"/>
                                <h3 className="text-lg font-semibold">Caixa Vazia</h3>
                                <p className="text-sm">Nenhuma notificação por aqui.</p>
                            </div>
                        ) : (
                            <div className="p-2 space-y-1">
                                {(notifications || []).map(n => (
                                    <button
                                        key={n.id}
                                        onClick={() => handleSelectNotification(n.id)}
                                        className={cn(
                                            "w-full text-left p-3 rounded-md hover:bg-muted/50 transition-colors flex flex-col",
                                            selectedNotificationId === n.id && 'bg-muted',
                                            !n.isRead && 'font-bold'
                                        )}
                                    >
                                        <span className="text-sm truncate">{n.message}</span>
                                        <span className={cn("text-xs", !n.isRead ? "text-primary" : "text-muted-foreground")}>
                                            {formatDistanceToNow(parseISO(n.timestamp), { addSuffix: true, locale: ptBR })}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </ScrollArea>
                </div>

                {/* Right Column: Content Viewer */}
                 <div className="md:col-span-2 lg:col-span-3 xl:col-span-4 bg-card border rounded-lg h-full max-h-[calc(100vh-120px)] overflow-y-auto">
                    {selectedNotification ? (
                        <NotificationViewer notification={selectedNotification} newsItem={selectedNewsItem}/>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground p-8">
                            <MailOpen className="h-16 w-16 mb-4"/>
                            <h3 className="text-xl font-semibold">Selecione uma mensagem</h3>
                            <p>Escolha um item da sua caixa de entrada para ver os detalhes.</p>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
