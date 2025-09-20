
"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Flag, Upload, FileText, Trash2 } from 'lucide-react';
import Papa from 'papaparse';
import { dbManager, type FlagData } from '@/lib/idb-manager';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { ScrollArea } from '../ui/scroll-area';
import { Avatar, AvatarImage, AvatarFallback } from '../ui/avatar';
import Image from 'next/image';

export default function FlagsTab() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [flagCount, setFlagCount] = useState(0);
  const [flags, setFlags] = useState<FlagData[]>([]);

  const fetchFlags = async () => {
    const data = await dbManager.getFlags();
    data.sort((a, b) => a.order - b.order); // Sort by order
    setFlags(data);
    setFlagCount(data.length);
  };
  
  useEffect(() => {
    fetchFlags();
  }, []);

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        encoding: 'UTF-8',
        complete: async (results) => {
            const data = results.data as { NationID: string, NationName: string }[];
            if (!data.length || !data[0].NationID || !data[0].NationName) {
                toast({
                    title: "Formato de CSV Inválido",
                    description: "O arquivo CSV deve conter as colunas 'NationID' e 'NationName'.",
                    variant: 'destructive',
                });
                return;
            }
            
            const newFlags: FlagData[] = data.map((row, index) => ({
                id: row.NationID,
                name: row.NationName,
                order: index,
            }));

            await dbManager.clearFlags();
            await dbManager.addFlags(newFlags);
            await fetchFlags();
            
            toast({
                title: "Bandeiras Importadas!",
                description: `${newFlags.length} bandeiras foram importadas e salvas no banco de dados.`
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
  
  const handleClearFlags = async () => {
    await dbManager.clearFlags();
    await fetchFlags();
    toast({
        title: "Banco de Dados de Bandeiras Limpo!",
        description: "Todos os registros de bandeiras foram removidos.",
        variant: "destructive"
    });
  }


  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                 <CardTitle>Banco de Dados de Bandeiras</CardTitle>
                 <CardDescription>
                    Importe um CSV (colunas 'NationID', 'NationName') para popular o banco de bandeiras. 
                    Atualmente, há {flagCount} bandeiras no banco.
                </CardDescription>
            </div>
            <div className="flex gap-2">
                 <Button asChild variant="outline">
                    <label htmlFor="csv-import-flags" className="cursor-pointer">
                        <Upload className="mr-2 h-4 w-4"/> Importar CSV
                    </label>
                 </Button>
                 <Input id="csv-import-flags" type="file" accept=".csv" className="hidden" onChange={handleFileImport} ref={fileInputRef}/>
                 
                 <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive" disabled={flagCount === 0}>
                            <Trash2 className="mr-2 h-4 w-4" /> Limpar Banco de Dados
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Esta ação não pode ser desfeita. Isso excluirá permanentemente todas as {flagCount} bandeiras do banco de dados.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={handleClearFlags}>Sim, excluir</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </div>
      </CardHeader>
      <CardContent>
         <ScrollArea className="h-96 w-full border rounded-md">
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {flags.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8 col-span-full">Nenhuma bandeira no banco de dados.</p>
                ) : (
                    flags.map(flag => (
                         <div key={flag.id} className="flex items-center gap-3 p-2 rounded-md bg-muted/50">
                            <Image src={`https://sortitoutsi.b-cdn.net/uploads/flags/${flag.id}.png`} alt={flag.name} width={30} height={20} />
                            <div className="text-xs">
                                <p className="font-semibold truncate">{flag.name}</p>
                                <p className="text-muted-foreground">ID: {flag.id}</p>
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
