
"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Upload, Trash2 } from 'lucide-react';
import Papa from 'papaparse';
import { dbManager, type CompetitionData } from '@/lib/idb-manager';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { ScrollArea } from '../ui/scroll-area';
import { Avatar, AvatarImage, AvatarFallback } from '../ui/avatar';
import Image from 'next/image';

export default function CompetitionsTab() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [competitionCount, setCompetitionCount] = useState(0);
  const [competitions, setCompetitions] = useState<CompetitionData[]>([]);

  const fetchCompetitions = async () => {
    const data = await dbManager.getCompetitions();
    data.sort((a, b) => a.order - b.order); // Sort by order
    setCompetitions(data);
    setCompetitionCount(data.length);
  };
  
  useEffect(() => {
    fetchCompetitions();
  }, []);

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        encoding: 'UTF-8',
        complete: async (results) => {
            const data = results.data as { competition_ID: string, competition_NAME: string, URL: string }[];
            if (!data.length || !data[0].competition_ID || !data[0].competition_NAME || !data[0].URL) {
                toast({
                    title: "Formato de CSV Inválido",
                    description: "O arquivo CSV deve conter as colunas 'competition_ID', 'competition_NAME' e 'URL'.",
                    variant: 'destructive',
                });
                return;
            }
            
            const newCompetitions: CompetitionData[] = data.map((row, index) => ({
                id: row.competition_ID.trim(),
                name: row.competition_NAME.trim(),
                url: row.URL.trim(),
                order: index,
            }));

            await dbManager.clearCompetitions();
            await dbManager.addCompetitions(newCompetitions);
            await fetchCompetitions();
            
            toast({
                title: "Competições Importadas!",
                description: `${newCompetitions.length} competições foram importadas e salvas no banco de dados.`
            });
        },
        error: (error) => {
            toast({
                title: 'Erro ao processar o CSV',
                description: error.message,
                variant: 'destructive',
            });
        }
    });

    if (fileInputRef.current) {
        fileInputRef.current.value = "";
    }
  };
  
  const handleClearCompetitions = async () => {
    await dbManager.clearCompetitions();
    await fetchCompetitions();
    toast({
        title: "Banco de Dados de Competições Limpo!",
        description: "Todos os registros de competições foram removidos.",
        variant: "destructive"
    });
  }


  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                 <CardTitle>Banco de Dados de Competições</CardTitle>
                 <CardDescription>
                    Importe e gerencie as logos das competições. ({competitionCount} no banco)
                </CardDescription>
            </div>
            <div className="flex gap-2">
                 <Button asChild variant="outline">
                    <label htmlFor="csv-import-competitions" className="cursor-pointer">
                        <Upload className="mr-2 h-4 w-4"/> Importar CSV
                    </label>
                 </Button>
                 <Input id="csv-import-competitions" type="file" accept=".csv" className="hidden" onChange={handleFileImport} ref={fileInputRef}/>
                 
                 <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive" disabled={competitionCount === 0}>
                            <Trash2 className="mr-2 h-4 w-4" /> Limpar Banco de Dados
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Esta ação não pode ser desfeita. Isso excluirá permanentemente todas as {competitionCount} competições do banco de dados.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={handleClearCompetitions}>Sim, excluir</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </div>
      </CardHeader>
      <CardContent>
         <ScrollArea className="h-96 w-full border rounded-md">
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {competitions.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8 col-span-full">Nenhuma competição no banco de dados.</p>
                ) : (
                    competitions.map(comp => (
                         <div key={comp.id} className="flex items-center gap-3 p-2 rounded-md bg-muted/50">
                            <Image src={comp.url.trim()} alt={comp.name} width={40} height={40} className="object-contain" />
                            <div className="text-xs">
                                <p className="font-semibold truncate">{comp.name}</p>
                                <p className="text-muted-foreground">ID: {comp.id}</p>
                            </div>
                        </div>
                    ))
                )}
            </div>
         </ScrollArea>
      </CardContent>
    </Card>
  );
}
