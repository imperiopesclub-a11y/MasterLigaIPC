
"use client";

import { useLocalStorage } from "./use-local-storage";
import { parsePlayerCurrency as parseCurrencyUtil } from '@/lib/currency-utils';


export type Currency = 'EUR' | 'USD' | 'BRL';

interface AppSettings {
    name: string;
    logoUrl: string;
    theme: 'default' | 'dark';
    currency: Currency;
}

const defaultSettings: AppSettings = {
    name: "LIGADASH",
    logoUrl: "",
    theme: "default",
    currency: "BRL",
};

export const useCurrency = () => {
    const [appSettings] = useLocalStorage<AppSettings>('ligadash_app_settings', defaultSettings);
    const currency = appSettings?.currency || 'BRL';

    const formatCurrency = (value: number | undefined) => {
        if(value === undefined || value === null) return '€ 0,00';
        
        let locale;
        switch (currency) {
            case 'USD':
                locale = 'en-US';
                break;
            case 'BRL':
                locale = 'pt-BR';
                break;
            case 'EUR':
            default:
                locale = 'de-DE'; // Uses comma as decimal separator, common for Euro
                break;
        }

        try {
            return new Intl.NumberFormat(locale, {
                style: 'currency',
                currency: currency,
            }).format(value);
        } catch (error) {
            console.error("Currency formatting error:", error);
            // Fallback for invalid currency codes
            return `${currency} ${value.toLocaleString()}`;
        }
    };
    
    const parsePlayerCurrency = (value: string | number | undefined): number => {
        return parseCurrencyUtil(value);
    }


    return {
        currency,
        formatCurrency,
        parsePlayerCurrency
    };
};
