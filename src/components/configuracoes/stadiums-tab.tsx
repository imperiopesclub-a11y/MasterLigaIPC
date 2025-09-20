
"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Landmark, Upload, Trash2 } from 'lucide-react';
import Papa from 'papaparse';
import { dbManager, type StadiumData } from '@/lib/idb-manager';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { ScrollArea } from '../ui/scroll-area';
import Image from 'next/image';
import { useChampionships } from '@/context/championships-context';

export default function StadiumsTab() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [stadiumCount, setStadiumCount] = useState(0);
  const [stadiums, setStadiums] = useState<StadiumData[]>([]);
  const { updateTeamStadiums } = useChampionships();

  const fetchStadiums = async () => {
    const data = await dbManager.getStadiums();
    data.sort((a, b) => a.order - b.order); // Sort by order
    setStadiums(data);
    setStadiumCount(data.length);
  };
  
  useEffect(() => {
    fetchStadiums();
  }, []);

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        encoding: 'UTF-8',
        complete: async (results) => {
            const data = results.data as any[];
            const requiredColumns = ['id_stadium', 'name_team', 'stadiumurl', 'nome estadio', 'capacidade'];
            const fileColumns = (results.meta.fields || []).map(f => f.toLowerCase().trim());
            
            if (!data.length || !requiredColumns.every(col => fileColumns.includes(col))) {
                toast({
                    title: "Formato de CSV Inválido",
                    description: `O arquivo CSV deve conter as colunas: ${requiredColumns.join(', ')}.`,
                    variant: 'destructive',
                });
                return;
            }

            const findKey = (keys: string[], target: string): string | undefined => {
                return keys.find(k => k.toLowerCase().trim() === target);
            }

            const newStadiums: StadiumData[] = data.map((row, index) => {
                 const keys = Object.keys(row);
                 return {
                    id: row[findKey(keys, 'id_stadium')!],
                    name: row[findKey(keys, 'name_team')!],
                    capacity: parseInt(row[findKey(keys, 'capacidade')!], 10) || 0,
                    stadiumName: row[findKey(keys, 'nome estadio')!],
                    imageUrl: row[findKey(keys, 'stadiumurl')!],
                    order: index,
                 }
            }).filter(s => s.id && s.name && s.stadiumName);

            await dbManager.clearStadiums();
            await dbManager.addStadiums(newStadiums);
            
            updateTeamStadiums(newStadiums);
            
            await fetchStadiums();
            
            toast({
                title: "Estádios Importados!",
                description: `${newStadiums.length} estádios foram importados e as equipes atualizadas.`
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
  
  const handleClearStadiums = async () => {
    await dbManager.clearStadiums();
    await fetchStadiums();
    toast({
        title: "Banco de Dados de Estádios Limpo!",
        description: "Todos os registros de estádios foram removidos.",
        variant: "destructive"
    });
  }


  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                 <CardTitle>Banco de Dados de Estádios</CardTitle>
                 <CardDescription>
                    Importe um CSV (colunas 'ID_STADIUM', 'NAME_TEAM', 'stadiumUrl', 'NOME ESTADIO', 'CAPACIDADE') para associar estádios às equipes.
                    ({stadiumCount} no banco)
                </CardDescription>
            </div>
            <div className="flex gap-2">
                 <Button asChild variant="outline">
                    <label htmlFor="csv-import-stadiums" className="cursor-pointer">
                        <Upload className="mr-2 h-4 w-4"/> Importar CSV
                    </label>
                 </Button>
                 <Input id="csv-import-stadiums" type="file" accept=".csv" className="hidden" onChange={handleFileImport} ref={fileInputRef}/>
                 
                 <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive" disabled={stadiumCount === 0}>
                            <Trash2 className="mr-2 h-4 w-4" /> Limpar Banco de Dados
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Esta ação não pode ser desfeita. Isso excluirá permanentemente todos os {stadiumCount} estádios do banco de dados. As equipes não perderão os dados já salvos.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={handleClearStadiums}>Sim, excluir</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </div>
      </CardHeader>
      <CardContent>
         <ScrollArea className="h-96 w-full border rounded-md">
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {stadiums.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8 col-span-full">Nenhum estádio no banco de dados.</p>
                ) : (
                    stadiums.map(stadium => (
                         <div key={stadium.id} className="flex items-center gap-3 p-2 rounded-md bg-muted/50">
                            {stadium.imageUrl ? (
                                <Image src={stadium.imageUrl} alt={stadium.name} width={60} height={40} className="object-cover rounded-md" unoptimized/>
                            ) : (
                                <div className="w-[60px] h-[40px] bg-gray-200 rounded-md flex items-center justify-center">
                                    <Landmark className="h-6 w-6 text-gray-400" />
                                </div>
                            )}
                            <div className="text-xs">
                                <p className="font-semibold truncate">{stadium.stadiumName}</p>
                                <p className="text-muted-foreground">Equipe: {stadium.name}</p>
                                <p className="text-muted-foreground">Capacidade: {stadium.capacity.toLocaleString('pt-BR')}</p>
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
