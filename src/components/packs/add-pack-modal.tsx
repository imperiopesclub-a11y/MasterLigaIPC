
"use client";

import { useState } from 'react';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Package, FileText, Upload } from 'lucide-react';
import Papa from 'papaparse';
import type { Player } from '@/hooks/use-championships-manager';

const formSchema = z.object({
  name: z.string().min(2, "O nome do pack deve ter pelo menos 2 caracteres."),
  file: (typeof window === 'undefined' ? z.any() : z.instanceof(FileList)).refine(
    (files) => files?.length > 0,
    "É necessário selecionar um arquivo CSV."
  ),
});

type AddPackModalProps = {
  onSave: (name: string, players: Player[]) => void;
  children: React.ReactNode;
};

export default function AddPackModal({ onSave, children }: AddPackModalProps) {
  const [open, setOpen] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const { toast } = useToast();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    setIsParsing(true);
    const file = values.file[0];

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: header => header.trim(),
      complete: (results) => {
        if (results.errors.length > 0) {
          toast({
            title: 'Erro ao processar o CSV',
            description: results.errors.map(e => e.message).join(', '),
            variant: 'destructive',
          });
          setIsParsing(false);
          return;
        }
        
        const fileColumns = (results.meta.fields || []).map(f => f.toUpperCase().trim());
        if(!fileColumns.includes('NOME')) {
             toast({
                title: "Coluna 'NOME' não encontrada",
                description: "O CSV deve conter uma coluna 'NOME' para identificar os jogadores.",
                variant: 'destructive',
            });
            setIsParsing(false);
            return;
        }

        const playersWithId: Player[] = (results.data as any[]).map(player => ({
            ...player,
            id: crypto.randomUUID(), // Always generate a new unique ID for pack players
            NOME: String(player.NOME).trim(),
        }));

        onSave(values.name, playersWithId);
        form.reset();
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
        setIsParsing(false);
        setOpen(false);
      },
      error: (error) => {
        toast({
          title: 'Erro ao ler o arquivo',
          description: error.message,
          variant: 'destructive',
        });
        setIsParsing(false);
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Importar Novo Pack de Elenco</DialogTitle>
          <DialogDescription>
            Dê um nome ao pack e selecione o arquivo CSV com os jogadores.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel><Package className="inline-block mr-2 h-4 w-4" />Nome do Pack</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: Elenco Premier League 2024" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="file"
              render={({ field }) => (
                <FormItem>
                  <FormLabel><FileText className="inline-block mr-2 h-4 w-4" />Arquivo CSV do Elenco</FormLabel>
                   <FormControl>
                    <Input 
                      type="file" 
                      accept=".csv" 
                      ref={fileInputRef}
                      onChange={(e) => field.onChange(e.target.files)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isParsing}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isParsing}>
                {isParsing ? 'Processando...' : 'Importar Pack'}
                {!isParsing && <Upload className="ml-2 h-4 w-4" />}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
