
"use client";

import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/app/auth/page';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { Separator } from '@/components/ui/separator';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useLocalStorage } from '@/hooks/use-local-storage';
import Image from 'next/image';
import type { Currency } from '@/hooks/use-currency';
import { Skeleton } from '@/components/ui/skeleton';

interface AppSettings {
    name: string;
    logoUrl: string;
    theme: 'dark';
    currency: Currency;
}

const defaultAppSettings: AppSettings = {
    name: "LIGADASH",
    logoUrl: "",
    theme: "dark",
    currency: 'EUR',
};

const registerSchema = z.object({
  username: z.string().min(3, "O nome de usuário deve ter pelo menos 3 caracteres."),
  email: z.string().email("Por favor, insira um e-mail válido."),
  password: z.string().min(6, "A senha deve ter pelo menos 6 caracteres."),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
    const { addUser, login, isLoading } = useAuth();
    const router = useRouter();
    const { toast } = useToast();
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [appSettings] = useLocalStorage<AppSettings>('ligadash_app_settings', defaultAppSettings);
    const [isMounted, setIsMounted] = React.useState(false);

    React.useEffect(() => {
        setIsMounted(true);
    }, []);


    const form = useForm<RegisterFormValues>({
        resolver: zodResolver(registerSchema),
        defaultValues: {
            username: '',
            email: '',
            password: '',
        },
    });

    const onSubmit = async (data: RegisterFormValues) => {
        setIsSubmitting(true);
        try {
            const newUser = await addUser(data);
            if (newUser) {
                if (newUser.status === 'active') { // Check if user is active, which implies ADM
                    toast({
                        title: "Conta de Administrador Criada!",
                        description: "Sua conta foi criada com sucesso e você será logado automaticamente.",
                    });
                    const loginSuccess = await login(data.email, data.password!);
                    if (loginSuccess) {
                        router.push('/');
                    }
                } else {
                    toast({
                        title: "Cadastro Enviado!",
                        description: "Seu cadastro foi realizado com sucesso. Aguarde a aprovação do administrador para fazer login.",
                    });
                    router.push('/login');
                }
            }
        } catch (e: any) {
            if (e.message === 'auth/email-already-in-use') {
                form.setError("email", { 
                    type: "manual", 
                    message: "Este e-mail já está em uso. Por favor, faça login ou use outro e-mail." 
                });
            } else {
                toast({
                    title: "Erro no Cadastro",
                    description: "Ocorreu um erro inesperado. Tente novamente.",
                    variant: "destructive",
                });
            }
        } finally {
            setIsSubmitting(false);
        }
    };


  return (
    <div className="relative flex items-center justify-center min-h-screen bg-background">
       {!isMounted ? (
         <Card className="w-full max-w-sm z-10 bg-card/80 backdrop-blur-sm border-white/10">
            <CardHeader className="items-center text-center">
                <Skeleton className="w-20 h-20 rounded-full mb-4" />
                <Skeleton className="h-8 w-40" />
            </CardHeader>
             <CardContent><Skeleton className="h-48 w-full" /></CardContent>
         </Card>
       ) : (
        <>
            <div className="absolute inset-0 z-0">
                <Image
                src="https://png.pngtree.com/background/20250108/original/pngtree-empty-soccer-stadium-at-sunset-ready-for-the-game-picture-image_16065935.jpg"
                alt="Estádio de futebol ao por do sol"
                layout="fill"
                objectFit="cover"
                className="opacity-20"
                data-ai-hint="soccer stadium sunset"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent"></div>
            </div>
            <Card className="w-full max-w-sm z-10 bg-card/80 backdrop-blur-sm border-white/10">
                <CardHeader className="items-center text-center">
                    {appSettings.logoUrl && (
                        <Image src={appSettings.logoUrl} alt="Logo" width={80} height={80} className="rounded-full object-contain mb-4"/>
                    )}
                    <CardTitle className="text-2xl">{appSettings.name}</CardTitle>
                    <CardDescription>
                       Crie sua conta para participar da liga.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="username"
                            render={({ field }) => (
                            <FormItem>
                                <FormLabel>Nome de Usuário</FormLabel>
                                <FormControl>
                                <Input placeholder="seu_usuario" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                            )}
                        />
                    <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>E-mail</FormLabel>
                            <FormControl>
                            <Input placeholder="seu@email.com" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="password"
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>Senha</FormLabel>
                            <FormControl>
                            <Input type="password" placeholder="********" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                    <Button type="submit" className="w-full" disabled={isSubmitting || isLoading}>
                        {(isSubmitting || isLoading) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Cadastrar
                    </Button>
                    </form>
                </Form>
                </CardContent>
                <CardFooter className="flex-col items-center gap-4">
                    <Separator />
                    <div className="text-sm">
                        Já tem uma conta?{' '}
                        <Link href="/login" className="underline font-semibold">
                            Faça o login
                        </Link>
                    </div>
                </CardFooter>
            </Card>
        </>
       )}
    </div>
  );
}
