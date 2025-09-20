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
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { Separator } from '@/components/ui/separator';
import { useLocalStorage } from '@/hooks/use-local-storage';
import Image from 'next/image';
import type { Currency } from '@/hooks/use-currency';
import { Skeleton } from '@/components/ui/skeleton';
import { useRouter } from 'next/navigation';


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

const loginSchema = z.object({
  email: z.string().email('Por favor, insira um e-mail válido.'),
  password: z.string().min(1, 'A senha é obrigatória.'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const { login, error, isLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [appSettings] = useLocalStorage<AppSettings>('ligadash_app_settings', defaultAppSettings);
  const [isMounted, setIsMounted] = React.useState(false);

   React.useEffect(() => {
    setIsMounted(true);
  }, []);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data: LoginFormValues) => {
    const success = await login(data.email, data.password);
    if (success) {
      toast({
        title: "Login bem-sucedido!",
        description: "Bem-vindo de volta!",
      });
      router.push('/');
    }
  };
  
  React.useEffect(() => {
    if (error) {
      toast({
        title: "Erro de Login",
        description: error,
        variant: "destructive",
      });
    }
  }, [error, toast]);

  return (
    <div className="relative flex items-center justify-center min-h-screen bg-background">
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
             {!isMounted ? (
                <>
                    <Skeleton className="w-20 h-20 rounded-full mb-4" />
                    <Skeleton className="h-8 w-40" />
                </>
            ) : (
                <>
                    {appSettings.logoUrl && (
                        <Image src={appSettings.logoUrl} alt="Logo" width={80} height={80} className="rounded-full object-contain mb-4"/>
                    )}
                    <CardTitle className="text-2xl">{appSettings.name}</CardTitle>
                </>
            )}
          <CardDescription>
            Insira seu e-mail e senha para acessar a liga.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>E-mail</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="seu@email.com"
                        {...field}
                        disabled={isLoading}
                        className="bg-background/50"
                      />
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
                      <Input
                        type="password"
                        placeholder="********"
                        {...field}
                        disabled={isLoading}
                        className="bg-background/50"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Entrar
              </Button>
            </form>
          </Form>
        </CardContent>
        <CardFooter className="flex-col items-center gap-4">
            <Separator />
            <div className="text-sm">
                Não tem uma conta?{' '}
                <Link href="/register" className="underline font-semibold">
                    Cadastre-se
                </Link>
            </div>
        </CardFooter>
      </Card>
    </div>
  );
}
