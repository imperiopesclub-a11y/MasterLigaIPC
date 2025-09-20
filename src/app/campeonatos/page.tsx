
"use client";

import React from "react";
import {
  Home,
  ChevronRight,
  Search,
  Trophy,
  PlusCircle,
  Eye,
  Trash2,
  List,
  CheckCircle,
} from "lucide-react";
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter
} from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import HeaderProfileMenu from "@/components/layout/header-profile-menu";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";
import PontosCorridosModal from "@/components/campeonatos/pontos-corridos-modal";
import MataMataModal from "@/components/campeonatos/mata-mata-modal";
import GruposMataMataModal from "@/components/campeonatos/grupos-mata-mata-modal";
import { useChampionships } from '@/context/championships-context';
import type { Championship } from "@/hooks/use-championships-manager";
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
import ChavesCruzadasModal from "@/components/campeonatos/chaves-cruzadas-modal";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useLocalStorage } from "@/hooks/use-local-storage";
import type { Currency } from "@/hooks/use-currency";
import TorneioExtraModal from "@/components/campeonatos/torneio-extra-modal";


const championshipTypes = [
  {
    title: "Pontos Corridos",
    description: "Formato clássico de liga. Todos jogam contra todos em um ou dois turnos. O campeão é quem soma mais pontos.",
    color: "bg-blue-500/10 border-blue-500",
    iconColor: "text-blue-600",
    modal: PontosCorridosModal,
  },
  {
    title: "Mata-Mata",
    description: "Competição de eliminação direta. Perdeu, está fora. Ideal para copas rápidas e emocionantes.",
    color: "bg-red-500/10 border-red-500",
    iconColor: "text-red-600",
    modal: MataMataModal,
  },
  {
    title: "Grupos + Mata-Mata",
    description: "Fase de grupos inicial onde os melhores avançam para a fase de eliminação direta (mata-mata).",
    color: "bg-green-500/10 border-green-500",
    iconColor: "text-green-600",
    modal: GruposMataMataModal, 
  },
  {
    title: "Chaves Cruzadas",
    description: 'Equipes do "Grupo A" enfrentam apenas as do "Grupo B". Os melhores classificados avançam para o mata-mata.',
    color: "bg-purple-500/10 border-purple-500",
    iconColor: "text-purple-600",
    modal: ChavesCruzadasModal,
  },
  {
    title: "TORNEIO EXTRA",
    description: "Crie um torneio customizado com regras específicas para eventos especiais.",
    color: "bg-yellow-500/10 border-yellow-500",
    iconColor: "text-yellow-600",
    modal: TorneioExtraModal,
  },
];

interface AppSettings {
    name: string;
    logoUrl: string;
    theme: 'dark';
    currency: Currency;
}

const defaultAppSettings: AppSettings = {
    name: "LIGADASH",
    logoUrl: "",
    theme: "dark",
    currency: 'EUR',
};


const getChampionshipDescription = (champ: Championship) => {
    const { settings } = champ;
    let description = `${champ.teams.length} equipes`;
    
    if (settings.type === 'pontos-corridos') {
        description += ` | ${settings.rounds === 'ida' ? 'Somente Ida' : 'Ida e Volta'}`;
    } else if (settings.type === 'mata-mata') {
        description += ` | Mata-Mata`;
    } else if (settings.type === 'grupos-mata-mata') {
        description += ` | ${settings.totalGroups} Grupos de ${settings.totalTeams / settings.totalGroups}`;
    } else if (settings.type === 'chaves-cruzadas') {
        description += ` | 2 Grupos (Confronto Cruzado)`;
    } else if (settings.type === 'torneio-extra') {
        description += ` | Formato UEFA`;
    }
    return description;
}

export default function CampeonatosPage() {
    const { toast } = useToast();
    const router = useRouter();
    const { championships, deleteChampionship, participants } = useChampionships();
    const { adminUser } = useCurrentUser();
    const isUserAdmin = adminUser?.role === 'ADM';
    const [appSettings] = useLocalStorage<AppSettings>('ligadash_app_settings', defaultAppSettings);

    const activeChampionships = championships.filter(c => c && !c.finished);
    const finishedChampionships = championships.filter(c => c && c.finished);

    const handleCreate = (type: string) => {
        toast({
            title: "Campeonato em Criação!",
            description: `Iniciando a criação de um campeonato do tipo: ${type}.`,
        });
    };

    const handleDelete = (id: string, name: string) => {
        deleteChampionship(id);
        toast({
            title: "Campeonato Excluído",
            description: `O campeonato "${name}" foi excluído com sucesso.`,
            variant: "destructive"
        });
    }

  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
        <div className="flex items-center gap-2">
          <Link href="/" className="text-muted-foreground hover:text-foreground">
            <Home className="h-5 w-5" />
          </Link>
          <ChevronRight className="h-5 w-5 text-muted-foreground" />
          <span className="font-semibold text-foreground">Campeonatos</span>
        </div>
        <div className="relative ml-auto flex-1 md:grow-0">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Buscar campeonatos..."
            className="w-full rounded-lg bg-background pl-8 md:w-[200px] lg:w-[320px]"
          />
        </div>
        <HeaderProfileMenu />
      </header>
      <main className="flex-1 p-4 sm:p-6 md:p-8">
        <Tabs defaultValue={isUserAdmin ? "criar" : "andamento"}>
          <TabsList className={cn("grid w-full mb-6", isUserAdmin ? "grid-cols-3" : "grid-cols-2")}>
            {isUserAdmin && (
              <TabsTrigger value="criar">
                <PlusCircle className="mr-2 h-4 w-4" /> Criar Novo
              </TabsTrigger>
            )}
            <TabsTrigger value="andamento">
              <List className="mr-2 h-4 w-4" /> Em Andamento
            </TabsTrigger>
            <TabsTrigger value="finalizados">
              <CheckCircle className="mr-2 h-4 w-4" /> Finalizados
            </TabsTrigger>
          </TabsList>
          
          {isUserAdmin && (
            <TabsContent value="criar">
              <Card>
                  <CardHeader>
                      <CardTitle>Criar Novo Campeonato</CardTitle>
                      <CardDescription>Escolha um formato para iniciar a configuração do seu novo campeonato.</CardDescription>
                  </CardHeader>
                  <CardContent className="grid gap-6 md:grid-cols-2">
                    {championshipTypes.map((type) => {
                        const ModalComponent = type.modal;
                        return (
                          <Card key={type.title} className={type.color}>
                            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                              <CardTitle className="text-lg font-semibold">{type.title}</CardTitle>
                              <Trophy className={`h-6 w-6 ${type.iconColor}`} />
                            </CardHeader>
                            <CardContent>
                              <p className="text-sm text-muted-foreground">{type.description}</p>
                            </CardContent>
                            <CardFooter>
                              {ModalComponent ? (
                                <ModalComponent>
                                  <Button className="w-full">
                                    <PlusCircle className="mr-2 h-4 w-4" /> Criar
                                  </Button>
                                </ModalComponent>
                              ) : (
                                <Button className="w-full" onClick={() => handleCreate(type.title)} disabled>
                                  <PlusCircle className="mr-2 h-4 w-4" /> Criar
                                </Button>
                              )}
                            </CardFooter>
                          </Card>
                        );
                      })}
                  </CardContent>
              </Card>
            </TabsContent>
          )}

          <TabsContent value="andamento">
            <Card>
              <CardHeader>
                <CardTitle>Campeonatos em Andamento</CardTitle>
                <CardDescription>Visualize e gerencie os campeonatos que estão acontecendo.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                 {activeChampionships.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">Nenhum campeonato em andamento.</p>
                 ) : (
                    activeChampionships.map((champ, index) => (
                        <React.Fragment key={champ.id}>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    {champ.settings.logoUrl && <Image src={champ.settings.logoUrl} alt={champ.settings.name} width={48} height={48} className="object-contain" />}
                                    <div>
                                        <h3 className="font-semibold">{champ.settings.name}</h3>
                                        <p className="text-sm text-muted-foreground">{getChampionshipDescription(champ)}</p>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <Link href={`/campeonatos/${champ.id}`} className={cn(buttonVariants({ variant: "outline", size: "icon" }))}>
                                        <Eye className="h-4 w-4" />
                                        <span className="sr-only">Visualizar</span>
                                    </Link>
                                    {isUserAdmin && (
                                      <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                          <Button variant="destructive" size="icon">
                                            <Trash2 className="h-4 w-4" />
                                            <span className="sr-only">Excluir</span>
                                          </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                          <AlertDialogHeader>
                                            <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                              Essa ação não pode ser desfeita. Isso excluirá permanentemente o campeonato "{champ.settings.name}".
                                            </AlertDialogDescription>
                                          </AlertDialogHeader>
                                          <AlertDialogFooter>
                                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => handleDelete(champ.id, champ.settings.name)}>Excluir</AlertDialogAction>
                                          </AlertDialogFooter>
                                        </AlertDialogContent>
                                      </AlertDialog>
                                    )}
                                </div>
                            </div>
                            {index < activeChampionships.length - 1 && <Separator />}
                        </React.Fragment>
                    ))
                 )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="finalizados">
            <Card>
              <CardHeader>
                <CardTitle>Campeonatos Finalizados</CardTitle>
                <CardDescription>Histórico de todos os campeonatos já concluídos.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {finishedChampionships.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">Nenhum campeonato finalizado.</p>
                 ) : (
                    finishedChampionships.map((champ, index) => (
                         <React.Fragment key={champ.id}>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    {champ.settings.logoUrl && <Image src={champ.settings.logoUrl} alt={champ.settings.name} width={48} height={48} className="object-contain" />}
                                    <div>
                                        <h3 className="font-semibold">{champ.settings.name}</h3>
                                        <p className="text-sm text-muted-foreground">{getChampionshipDescription(champ)}</p>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                     <Link href={`/campeonatos/${champ.id}`} className={cn(buttonVariants({ variant: "outline", size: "icon" }))}>
                                        <Eye className="h-4 w-4" />
                                        <span className="sr-only">Visualizar</span>
                                     </Link>
                                    {isUserAdmin && (
                                      <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                          <Button variant="destructive" size="icon">
                                            <Trash2 className="h-4 w-4" />
                                            <span className="sr-only">Excluir</span>
                                          </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                          <AlertDialogHeader>
                                            <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                              Essa ação não pode ser desfeita. Isso excluirá permanentemente o campeonato "{champ.settings.name}".
                                            </AlertDialogDescription>
                                          </AlertDialogHeader>
                                          <AlertDialogFooter>
                                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => handleDelete(champ.id, champ.settings.name)}>Excluir</AlertDialogAction>
                                          </AlertDialogFooter>
                                        </AlertDialogContent>
                                      </AlertDialog>
                                    )}
                                </div>
                            </div>
                            {index < finishedChampionships.length - 1 && <Separator />}
                        </React.Fragment>
                    ))
                 )}
              </CardContent>
            </Card>
          </TabsContent>

        </Tabs>
      </main>
    </div>
  );
}
