
"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Shirt, Upload, Trash2 } from 'lucide-react';
import Papa from 'papaparse';
import { dbManager, type UniformData } from '@/lib/idb-manager';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { ScrollArea } from '../ui/scroll-area';
import Image from 'next/image';
import { useChampionships } from '@/context/championships-context';

export default function UniformsTab() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uniformCount, setUniformCount] = useState(0);
  const [uniforms, setUniforms] = useState<UniformData[]>([]);
  const { updateTeamUniforms } = useChampionships();

  const fetchUniforms = async () => {
    const data = await dbManager.getUniforms();
    data.sort((a, b) => a.order - b.order); // Sort by order
    setUniforms(data);
    setUniformCount(data.length);
  };
  
  useEffect(() => {
    fetchUniforms();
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
            const fields = (results.meta.fields || []).map(f => f.toLowerCase().trim());

            const hasRequiredFields = ['id', 'name'].every(requiredField => fields.includes(requiredField));

            if (!data.length || !hasRequiredFields) {
                toast({
                    title: "Formato de CSV Inválido",
                    description: "O arquivo CSV deve conter as colunas 'ID' e 'NAME'.",
                    variant: 'destructive',
                });
                return;
            }
            
            const findKey = (keys: string[], target: string): string | undefined => {
                return keys.find(k => k.toLowerCase().trim() === target);
            }

            const newUniforms: UniformData[] = data.map((row, index) => {
                 const keys = Object.keys(row);
                 return {
                    id: row[findKey(keys, 'id')!],
                    name: row[findKey(keys, 'name')!],
                    uniformHomeUrl: row[findKey(keys, 'uniformhomeurl')!],
                    uniformAwayUrl: row[findKey(keys, 'uniformawayurl')!],
                    uniformThirdUrl: row[findKey(keys, 'uniformthirdurl')!],
                    order: index,
                }
            }).filter(u => u.id && u.name);

            // Update teams based on the CSV
            updateTeamUniforms(newUniforms);

            // Update the local DB for visualization in this tab
            await dbManager.clearUniforms();
            await dbManager.addUniforms(newUniforms);
            await fetchUniforms(); 
            
            toast({
                title: "Uniformes Importados!",
                description: `${newUniforms.length} registros de uniformes foram processados e as equipes atualizadas.`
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
  
  const handleClearUniforms = async () => {
    await dbManager.clearUniforms();
    await fetchUniforms();
    toast({
        title: "Banco de Dados de Uniformes Limpo!",
        description: "Todos os registros de uniformes foram removidos.",
        variant: "destructive"
    });
  }


  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                 <CardTitle>Banco de Dados de Uniformes</CardTitle>
                 <CardDescription>
                    Importe um CSV (colunas 'ID', 'NAME', 'uniformHomeUrl', 'uniformAwayUrl', 'uniformThirdUrl') para associar os uniformes às equipes.
                </CardDescription>
            </div>
            <div className="flex gap-2">
                 <Button asChild variant="outline">
                    <label htmlFor="csv-import-uniforms" className="cursor-pointer">
                        <Upload className="mr-2 h-4 w-4"/> Importar CSV
                    </label>
                 </Button>
                 <Input id="csv-import-uniforms" type="file" accept=".csv" className="hidden" onChange={handleFileImport} ref={fileInputRef}/>
                 
                 <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive" disabled={uniformCount === 0}>
                            <Trash2 className="mr-2 h-4 w-4" /> Limpar Banco de Dados
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Esta ação não pode ser desfeita. Isso excluirá permanentemente todos os {uniformCount} registros de uniformes da visualização. As equipes não perderão os links já salvos.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={handleClearUniforms}>Sim, limpar</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </div>
      </CardHeader>
      <CardContent>
         <ScrollArea className="h-96 w-full border rounded-md">
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {uniforms.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8 col-span-full">Nenhum uniforme no banco de dados.</p>
                ) : (
                    uniforms.map(uniform => (
                         <div key={uniform.id} className="flex flex-col items-center justify-center gap-2 p-2 rounded-md bg-muted/50">
                            <div className="flex gap-1">
                                {uniform.uniformHomeUrl && <Image src={uniform.uniformHomeUrl} alt={`${uniform.name} Home`} width={40} height={40} className="object-contain" />}
                                {uniform.uniformAwayUrl && <Image src={uniform.uniformAwayUrl} alt={`${uniform.name} Away`} width={40} height={40} className="object-contain" />}
                                {uniform.uniformThirdUrl && <Image src={uniform.uniformThirdUrl} alt={`${uniform.name} Third`} width={40} height={40} className="object-contain" />}
                            </div>
                            <div className="text-xs text-center">
                                <p className="font-semibold truncate">{uniform.name}</p>
                                <p className="text-muted-foreground">ID: {uniform.id}</p>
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
