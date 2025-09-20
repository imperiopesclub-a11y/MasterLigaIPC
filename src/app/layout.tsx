
"use client";

import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/sidebar";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { useEffect, useState } from "react";
import type { Currency } from "@/hooks/use-currency";
import { cn } from "@/lib/utils";
import { AuthProvider, useAuth } from '@/app/auth/page';
import { usePathname, useRouter } from "next/navigation";
import { ChampionshipsProvider } from "@/context/championships-context";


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
    currency: "EUR"
};


function AppContent({ children }: { children: React.ReactNode }) {
    const { authenticatedUser, isLoading } = useAuth();
    const pathname = usePathname();
    const router = useRouter();

    useEffect(() => {
        if (isLoading) {
            return; // Do nothing while loading
        }
        
        const isAuthPage = pathname === '/login' || pathname === '/register';

        if (!authenticatedUser && !isAuthPage) {
            router.push('/login');
        } else if (authenticatedUser && isAuthPage) {
            router.push('/');
        }
    }, [authenticatedUser, isLoading, pathname, router]);

    if (isLoading) {
         return (
             <div className="flex items-center justify-center h-screen w-full bg-background">
                Carregando...
            </div>
        )
    }
    
    const isAuthPage = pathname === '/login' || pathname === '/register';
    if (isAuthPage && !authenticatedUser) {
        return <>{children}</>;
    }
    
    if (!isAuthPage && authenticatedUser) {
        return (
            <SidebarProvider>
                <div className="flex min-h-screen w-full">
                    <AppSidebar />
                    <main className="flex flex-col flex-1">
                        {children}
                    </main>
                </div>
            </SidebarProvider>
        );
    }
    
    // For cases where redirection is in progress
    return (
        <div className="flex items-center justify-center h-screen w-full bg-background">
            Redirecionando...
        </div>
    );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
    const [appSettings] = useLocalStorage<AppSettings>('ligadash_app_settings', defaultAppSettings);
    const [isMounted, setIsMounted] = useState(false);
    useEffect(() => { setIsMounted(true) }, []);

    const themeClass = isMounted ? 'dark-theme' : '';

    return (
        <html lang="en" suppressHydrationWarning className={cn(themeClass)}>
            <head>
                <title>{isMounted ? appSettings.name : 'Carregando...'}</title>
                 <meta name="description" content="Gerenciador de campeonatos de futebol" />
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link
                    href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap"
                    rel="stylesheet"
                />
            </head>
            <body className="font-body antialiased">
                <AuthProvider>
                    <ChampionshipsProvider>
                        <AppContent>{children}</AppContent>
                        {isMounted && <Toaster />}
                    </ChampionshipsProvider>
                </AuthProvider>
            </body>
        </html>
    )
}
