
"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Newspaper, Upload, Trash2 } from 'lucide-react';
import Papa from 'papaparse';
import { dbManager, type NewsSourceData } from '@/lib/idb-manager';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { ScrollArea } from '../ui/scroll-area';
import Image from 'next/image';

export default function NewsSourcesTab() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [newsSourceCount, setNewsSourceCount] = useState(0);
  const [newsSources, setNewsSources] = useState<NewsSourceData[]>([]);

  const fetchNewsSources = async () => {
    const data = await dbManager.getNewsSources();
    setNewsSources(data);
    setNewsSourceCount(data.length);
  };
  
  useEffect(() => {
    fetchNewsSources();
  }, []);

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        encoding: 'UTF-8',
        complete: async (results) => {
            const data = results.data as { noticias_ID: string, noticias_NAME: string, URL: string }[];
            if (!data.length || !data[0].noticias_ID || !data[0].noticias_NAME || !data[0].URL) {
                toast({
                    title: "Formato de CSV Inválido",
                    description: "O arquivo CSV deve conter as colunas 'noticias_ID', 'noticias_NAME' e 'URL'.",
                    variant: 'destructive',
                });
                return;
            }
            
            const newSources: NewsSourceData[] = data.map((row, index) => ({
                id: row.noticias_ID.trim(),
                name: row.noticias_NAME.trim(),
                url: row.URL.trim(),
            }));

            await dbManager.clearNewsSources();
            await dbManager.addNewsSources(newSources);
            await fetchNewsSources();
            
            toast({
                title: "Fontes de Notícias Importadas!",
                description: `${newSources.length} fontes foram importadas e salvas no banco de dados.`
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
  
  const handleClearNewsSources = async () => {
    await dbManager.clearNewsSources();
    await fetchNewsSources();
    toast({
        title: "Banco de Dados de Notícias Limpo!",
        description: "Todos os registros de fontes de notícias foram removidos.",
        variant: "destructive"
    });
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                 <CardTitle>Banco de Dados de Fontes de Notícias</CardTitle>
                 <CardDescription>
                    Importe e gerencie as logos das fontes de notícias. ({newsSourceCount} no banco)
                </CardDescription>
            </div>
            <div className="flex gap-2">
                 <Button asChild variant="outline">
                    <label htmlFor="csv-import-news-sources" className="cursor-pointer">
                        <Upload className="mr-2 h-4 w-4"/> Importar CSV
                    </label>
                 </Button>
                 <Input id="csv-import-news-sources" type="file" accept=".csv" className="hidden" onChange={handleFileImport} ref={fileInputRef}/>
                 
                 <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive" disabled={newsSourceCount === 0}>
                            <Trash2 className="mr-2 h-4 w-4" /> Limpar Banco de Dados
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Esta ação não pode ser desfeita. Isso excluirá permanentemente todas as {newsSourceCount} fontes de notícias do banco de dados.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={handleClearNewsSources}>Sim, excluir</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </div>
      </CardHeader>
      <CardContent>
         <ScrollArea className="h-96 w-full border rounded-md">
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {newsSources.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8 col-span-full">Nenhuma fonte de notícia no banco de dados.</p>
                ) : (
                    newsSources.map(source => (
                         <div key={source.id} className="flex items-center gap-3 p-2 rounded-md bg-muted/50">
                            <Image src={source.url.trim()} alt={source.name} width={40} height={40} className="object-contain" />
                            <div className="text-xs">
                                <p className="font-semibold truncate">{source.name}</p>
                                <p className="text-muted-foreground">ID: {source.id}</p>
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
