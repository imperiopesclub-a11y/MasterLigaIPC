

"use client";

import React, { useState, useEffect } from "react";
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Image from 'next/image';
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import {
    Goal,
    Newspaper,
    Settings,
    User,
    Inbox,
    Home,
    Users,
    ClipboardPen,
    Calendar,
    Trophy,
    List,
    BarChart2,
    Store,
    Send,
    Repeat,
    Gavel,
    Swords,
    BookOpen,
    Scale,
    ShieldCheck,
    Landmark,
    Package,
    Dices,
    DollarSign,
    Star
} from "lucide-react";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { Skeleton } from "../ui/skeleton";
import { cn } from "@/lib/utils";
import { useCurrentUser } from "@/hooks/use-current-user";

interface AppSettings {
    name: string;
    logoUrl: string;
}

const defaultSettings: AppSettings = {
    name: "LIGADASH",
    logoUrl: "",
};

const menuItems = [
    { type: 'item', href: "/", icon: Home, label: "Início", tooltip: "Início", color: "text-sky-400" },
    { type: 'item', href: "/caixa-de-entrada", icon: Inbox, label: "Caixa de Entrada", tooltip: "Caixa de Entrada", color: "text-amber-400" },
    { type: 'separator' },
    { type: 'item', href: "/info-clube", icon: User, label: "Info Clube", tooltip: "Info Clube", color: "text-teal-400" },
    { type: 'item', href: "/plantel", icon: Users, label: "Plantel", tooltip: "Plantel", color: "text-orange-400" },
    { type: 'item', href: "/tatica", icon: ClipboardPen, label: "Tática", tooltip: "Tática", color: "text-rose-400" },
    { type: 'separator' },
    { type: 'item', href: "/campeonatos", icon: Trophy, label: "Campeonatos", tooltip: "Competições", color: "text-yellow-400" },
    { type: 'item', href: "/calendario", icon: Calendar, label: "Calendário", tooltip: "Calendário", color: "text-cyan-400" },
    { type: 'item', href: "/info-liga", icon: ShieldCheck, label: "Info Liga", tooltip: "Info Liga", color: "text-green-400" },
    { type: 'item', href: "/classificacao", icon: List, label: "Classificação", tooltip: "Classificação", color: "text-indigo-400" },
    { type: 'item', href: "/jogos", icon: Swords, label: "Jogos", tooltip: "Jogos", color: "text-red-400" },
    { type: 'item', href: "/estatisticas", icon: BarChart2, label: "Estatísticas", tooltip: "Estatísticas", color: "text-lime-400" },
    { type: 'item', href: "/match-odds", icon: Scale, label: "Match Odds", tooltip: "Match Odds", color: "text-pink-400" },
    { type: 'separator' },
    { type: 'item', href: "/usuario", icon: Users, label: "Managers", tooltip: "Managers", color: "text-cyan-400" },
    { type: 'item', href: "/packs", icon: Package, label: "Elencos Base", tooltip: "Elencos", color: "text-fuchsia-400" },
    { type: 'item', href: "/draft", icon: Dices, label: "Draft de Elencos", tooltip: "Draft", color: "text-emerald-400" },
    { type: 'separator' },
    { type: 'item', href: "/mercado", icon: Store, label: "Mercado", tooltip: "Mercado", color: "text-violet-400" },
    { type: 'item', href: "/leilao", icon: Gavel, label: "Leilão", tooltip: "Leilão", color: "text-orange-500" },
    { type: 'item', href: "/propostas", icon: Send, label: "Propostas", tooltip: "Propostas", color: "text-blue-400" },
    { type: 'item', href: "/transferencias", icon: Repeat, label: "Transferências", tooltip: "Transferências", color: "text-gray-400" },
    { type: 'separator' },
    { type: 'item', href: "/financas", icon: DollarSign, label: "Finanças", tooltip: "Finanças", color: "text-green-500" },
    { type: 'item', href: "/titulos", icon: Landmark, label: "Títulos", tooltip: "Títulos", color: "text-yellow-500" },
    { type: 'item', href: "/selecao-da-liga", icon: Star, label: "Seleção da Liga", tooltip: "Seleção da Liga", color: "text-purple-400" },
    { type: 'separator' },
    { type: 'item', href: "/regulamento", icon: BookOpen, label: "Regulamento", tooltip: "Regulamento", color: "text-red-500" },
];


export function AppSidebar() {
  const [appSettings] = useLocalStorage<AppSettings>('ligadash_app_settings', defaultSettings);
  const [isMounted, setIsMounted] = useState(false);
  const { adminUser } = useCurrentUser();
  const isUserAdmin = !!adminUser;
  const pathname = usePathname(); // Call hook unconditionally

  useEffect(() => {
    setIsMounted(true);
  }, []);
  
  const renderLogo = () => {
    if (!isMounted || !appSettings?.logoUrl) {
      return <Goal className="w-8 h-8 text-primary" />;
    }
    return <Image src={appSettings.logoUrl} alt={appSettings.name} width={40} height={40} className="rounded-full object-contain" />;
  }

  return (
    <Sidebar className="bg-gradient-to-b from-sidebar to-[hsl(var(--background))]">
      <SidebarHeader className="h-14 flex items-center justify-center">
        <div className="flex items-center gap-2">
            {renderLogo()}
           <h1 className="text-xl font-bold text-primary">{isMounted ? appSettings.name : '...'}</h1>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu>
          {menuItems.map((item, index) => {
             if (item.type === 'separator') {
                 return <SidebarSeparator key={`sep-${index}`} />;
             }
             if (item.adminOnly && !isUserAdmin) {
                 return null;
             }
             return (
                 <SidebarMenuItem key={item.href}>
                     <SidebarMenuButton asChild tooltip={item.tooltip} isActive={pathname === item.href} size="sm">
                        <Link href={item.href}>
                          <item.icon className={cn("transition-all", item.color)} />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                </SidebarMenuItem>
             )
          })}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          {isUserAdmin && (
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Configurações" isActive={pathname === '/configuracoes'} size="sm">
                  <Link href="/configuracoes">
                      <Settings className="text-slate-400" />
                      <span>Configurações</span>
                  </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
