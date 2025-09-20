
"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Trophy, Upload, Trash2 } from 'lucide-react';
import Papa from 'papaparse';
import { dbManager, type TrophyData } from '@/lib/idb-manager';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { ScrollArea } from '../ui/scroll-area';
import Image from 'next/image';

export default function TrophiesTab() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [trophyCount, setTrophyCount] = useState(0);
  const [trophies, setTrophies] = useState<TrophyData[]>([]);

  const fetchTrophies = async () => {
    const data = await dbManager.getTrophies();
    data.sort((a, b) => a.order - b.order); // Sort by order
    setTrophies(data);
    setTrophyCount(data.length);
  };

  useEffect(() => {
    fetchTrophies();
  }, []);

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        encoding: 'UTF-8',
        complete: async (results) => {
            const data = results.data as { Trophies_ID: string, Trophies_NAME: string }[];
            if (!data.length || !data[0].Trophies_ID || !data[0].Trophies_NAME) {
                toast({
                    title: "Formato de CSV Inválido",
                    description: "O arquivo CSV deve conter as colunas 'Trophies_ID' e 'Trophies_NAME'.",
                    variant: 'destructive',
                });
                return;
            }
            
            const newTrophies: TrophyData[] = data.map((row, index) => ({
                id: row.Trophies_ID,
                name: row.Trophies_NAME,
                order: index,
            }));

            await dbManager.clearTrophies();
            await dbManager.addTrophies(newTrophies);
            await fetchTrophies();
            
            toast({
                title: "Troféus Importados!",
                description: `${newTrophies.length} troféus foram importados e salvos no banco de dados.`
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
  
  const handleClearTrophies = async () => {
    await dbManager.clearTrophies();
    await fetchTrophies();
    toast({
        title: "Banco de Dados de Troféus Limpo!",
        description: "Todos os registros de troféus foram removidos.",
        variant: "destructive"
    });
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                 <CardTitle>Banco de Dados de Troféus</CardTitle>
                 <CardDescription>
                    Importe e gerencie as imagens dos troféus para cada competição. ({trophyCount} no banco)
                </CardDescription>
            </div>
            <div className="flex gap-2">
                 <Button asChild variant="outline">
                    <label htmlFor="csv-import-trophies" className="cursor-pointer">
                        <Upload className="mr-2 h-4 w-4"/> Importar CSV
                    </label>
                 </Button>
                 <Input id="csv-import-trophies" type="file" accept=".csv" className="hidden" onChange={handleFileImport} ref={fileInputRef}/>
                 
                 <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive" disabled={trophyCount === 0}>
                            <Trash2 className="mr-2 h-4 w-4" /> Limpar Banco de Dados
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Esta ação não pode ser desfeita. Isso excluirá permanentemente todos os {trophyCount} troféus do banco de dados.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={handleClearTrophies}>Sim, excluir</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </div>
      </CardHeader>
      <CardContent>
         <ScrollArea className="h-96 w-full border rounded-md">
            <div className="p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {trophies.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8 col-span-full">Nenhum troféu no banco de dados.</p>
                ) : (
                    trophies.map(trophy => (
                         <div key={trophy.id} className="flex flex-col items-center justify-center gap-2 p-2 rounded-md bg-muted/50">
                            <Image src={`https://sortitoutsi.b-cdn.net/uploads/trophy/${trophy.id}.png`} alt={trophy.name} width={64} height={64} className="object-contain" />
                            <div className="text-xs text-center">
                                <p className="font-semibold truncate">{trophy.name}</p>
                                <p className="text-muted-foreground">ID: {trophy.id}</p>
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

    
