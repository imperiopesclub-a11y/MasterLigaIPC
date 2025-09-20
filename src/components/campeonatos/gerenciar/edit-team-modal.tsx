
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Shield, User, Image as ImageIcon, VenetianMask } from "lucide-react";
import type { TeamData } from "../pontos-corridos-modal";
import NextImage from "next/image";

const formSchema = z.object({
  name: z.string().min(2, "O nome da equipe deve ter pelo menos 2 caracteres."),
  abbreviation: z.string().min(3, "A abreviação deve ter 3 caracteres.").max(3, "A abreviação deve ter 3 caracteres.").optional(),
  manager: z.string().min(2, "O nome do manager deve ter pelo menos 2 caracteres."),
  logoUrl: z.string().url("URL inválida.").or(z.literal("")),
});

type EditTeamModalProps = {
  team: TeamData;
  onSave: (updatedTeam: TeamData) => void;
  children: React.ReactNode;
};

export default function EditTeamModal({ team, onSave, children }: EditTeamModalProps) {
  const [open, setOpen] = useState(false);
  const [logoPreview, setLogoPreview] = useState(team.logoUrl || "");

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: team.name,
      abbreviation: (team as any).abbreviation || "",
      manager: team.manager,
      logoUrl: team.logoUrl,
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    onSave({ ...team, ...values });
    setOpen(false);
  };
  
  const handleLogoUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const url = e.target.value;
      form.setValue("logoUrl", url);
      if (url && /\.(jpeg|jpg|gif|png|svg)$/i.test(url)) {
          setLogoPreview(url);
      } else {
          setLogoPreview("");
      }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar Equipe: {team.name}</DialogTitle>
          <DialogDescription>
            Atualize as informações da equipe abaixo.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
             <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome da Equipe</FormLabel>
                      <div className="relative">
                        <Shield className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <FormControl>
                          <Input placeholder="Ex: Corinthians" className="pl-8" {...field} />
                        </FormControl>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="abbreviation"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Abreviação (3 letras)</FormLabel>
                      <div className="relative">
                        <VenetianMask className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <FormControl>
                          <Input placeholder="Ex: COR" className="pl-8" {...field} />
                        </FormControl>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
            </div>
            <FormField
              control={form.control}
              name="manager"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Manager/Usuário</FormLabel>
                  <div className="relative">
                    <User className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <FormControl>
                      <Input placeholder="Ex: Admin" className="pl-8" {...field} />
                    </FormControl>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="logoUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>URL da Logo (Opcional)</FormLabel>
                  <div className="relative">
                    <ImageIcon className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <FormControl>
                      <Input placeholder="https://..." className="pl-8" {...field} onChange={handleLogoUrlChange} />
                    </FormControl>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
            {logoPreview && (
                <div className="flex flex-col items-center">
                    <Label className="mb-2">Prévia da Logo</Label>
                    <NextImage src={logoPreview} alt="Prévia da logo" width={80} height={80} className="rounded-full object-cover border" />
                </div>
            )}
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Cancelar
                </Button>
              </DialogClose>
              <Button type="submit">Salvar Alterações</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
