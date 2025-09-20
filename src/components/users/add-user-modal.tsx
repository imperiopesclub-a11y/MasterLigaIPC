

"use client";

import * as React from "react";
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
import { useToast } from "@/hooks/use-toast";


const createUserSchema = (allUsers: {username: string, email: string}[]) => z.object({
  username: z.string().min(3, "O nome de usuário deve ter pelo menos 3 caracteres.")
    .refine(name => !allUsers.some(u => u.username.toLowerCase() === name.toLowerCase()), "Este nome de usuário já está em uso."),
  email: z.string().email("Por favor, insira um e-mail válido.")
    .refine(email => !allUsers.some(u => u.email.toLowerCase() === email.toLowerCase()), "Este e-mail já está em uso."),
  password: z.string().min(6, "A senha deve ter pelo menos 6 caracteres."),
});

type NewUserFormData = z.infer<ReturnType<typeof createUserSchema>>;

type AddUserModalProps = {
  onSave: (data: NewUserFormData) => void;
  children: React.ReactNode;
  allUsers: {username: string, email: string}[];
};

export default function AddUserModal({ onSave, children, allUsers }: AddUserModalProps) {
  const [open, setOpen] = React.useState(false);
  
  const formSchema = createUserSchema(allUsers); 

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: "",
      email: "",
      password: "",
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    onSave(values);
    form.reset();
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cadastrar Novo Usuário (Admin)</DialogTitle>
          <DialogDescription>
            Crie uma nova conta que será ativada imediatamente. Um participante correspondente será criado.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField control={form.control} name="username" render={({ field }) => (<FormItem><FormLabel>Nome de Usuário</FormLabel><FormControl><Input placeholder="Ex: jose.silva" {...field} /></FormControl><FormMessage /></FormItem>)} />
            <FormField control={form.control} name="email" render={({ field }) => (<FormItem><FormLabel>E-mail</FormLabel><FormControl><Input type="email" placeholder="Ex: jose@email.com" {...field} /></FormControl><FormMessage /></FormItem>)} />
            <FormField control={form.control} name="password" render={({ field }) => (<FormItem><FormLabel>Senha</FormLabel><FormControl><Input type="password" {...field} /></FormControl><FormMessage /></FormItem>)} />

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">Cadastrar Usuário</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
