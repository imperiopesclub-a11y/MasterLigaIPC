
"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Shield, Upload, FileText, Trash2 } from 'lucide-react';
import Papa from 'papaparse';
import { dbManager, type ShieldData } from '@/lib/idb-manager';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { ScrollArea } from '../ui/scroll-area';
import { Avatar, AvatarImage, AvatarFallback } from '../ui/avatar';


export default function ShieldsTab() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [shieldCount, setShieldCount] = useState(0);
  const [shields, setShields] = useState<ShieldData[]>([]);

  const fetchShields = async () => {
    const data = await dbManager.getShields();
    data.sort((a, b) => a.order - b.order); // Sort by order
    setShields(data);
    setShieldCount(data.length);
  };
  
  useEffect(() => {
    fetchShields();
  }, []);

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        encoding: 'UTF-8',
        complete: async (results) => {
            const data = results.data as { ID: string, NAME: string, Abbreviation?: string }[];
            if (!data.length || !data[0].ID || !data[0].NAME) {
                toast({
                    title: "Formato de CSV Inválido",
                    description: "O arquivo CSV deve conter as colunas 'ID' e 'NAME'.",
                    variant: 'destructive',
                });
                return;
            }
            
            const newShields: ShieldData[] = data.map((row, index) => ({
                id: row.ID,
                name: row.NAME,
                abbreviation: row.Abbreviation || '',
                order: index,
            }));

            await dbManager.clearShields();
            await dbManager.addShields(newShields);
            await fetchShields(); // Re-fetch to update UI
            
            toast({
                title: "Escudos Importados!",
                description: `${newShields.length} escudos foram importados e salvos no banco de dados.`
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
  
  const handleClearShields = async () => {
    await dbManager.clearShields();
    await fetchShields();
    toast({
        title: "Banco de Dados de Escudos Limpo!",
        description: "Todos os escudos foram removidos do banco de dados local.",
        variant: "destructive"
    });
  }


  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                 <CardTitle>Banco de Dados de Escudos</CardTitle>
                 <CardDescription>
                    Importe um arquivo CSV (com colunas 'ID', 'NAME', 'Abbreviation') para criar um banco de dados de escudos. 
                    Isso permitirá o preenchimento automático ao criar novas equipes. Atualmente, há {shieldCount} escudos no banco.
                </CardDescription>
            </div>
            <div className="flex gap-2">
                 <Button asChild variant="outline">
                    <label htmlFor="csv-import-shields" className="cursor-pointer">
                        <Upload className="mr-2 h-4 w-4"/> Importar CSV
                    </label>
                 </Button>
                 <Input id="csv-import-shields" type="file" accept=".csv" className="hidden" onChange={handleFileImport} ref={fileInputRef}/>
                 
                 <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive" disabled={shieldCount === 0}>
                            <Trash2 className="mr-2 h-4 w-4" /> Limpar Banco de Dados
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Esta ação não pode ser desfeita. Isso excluirá permanentemente todos os {shieldCount} escudos do banco de dados.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={handleClearShields}>Sim, excluir</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </div>
      </CardHeader>
      <CardContent>
         <ScrollArea className="h-96 w-full border rounded-md">
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {shields.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8 col-span-full">Nenhum escudo no banco de dados.</p>
                ) : (
                    shields.map(shield => (
                         <div key={shield.id} className="flex items-center gap-3 p-2 rounded-md bg-muted/50">
                            <Avatar className="h-10 w-10 border">
                                <AvatarImage src={`https://sortitoutsi.b-cdn.net/uploads/team/${shield.id}.png`} alt={shield.name} />
                                <AvatarFallback><Shield/></AvatarFallback>
                            </Avatar>
                            <div className="text-xs">
                                <p className="font-semibold truncate">{shield.name}</p>
                                <p className="text-muted-foreground">ID: {shield.id}</p>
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
