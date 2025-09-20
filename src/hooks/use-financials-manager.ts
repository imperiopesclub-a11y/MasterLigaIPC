
"use client";

import { useLocalStorage } from "./use-local-storage";
import { useState, useEffect, useMemo } from "react";
import type { Championship, TeamDataWithGroup } from "./use-championships-manager";
import { parsePlayerCurrency as parseCurrencyUtil } from "@/lib/currency-utils";
import { calculateStandings } from "@/lib/championship-utils";
import type { TorneioExtraChampionshipSettings } from "@/components/campeonatos/torneio-extra-modal";

// Defines the structure for financial rules for a specific competition type
export interface FinancialRules {
    tvCota: number;
    sponsorship: number;
    winPrize: number;
    drawPrize: number;
    goalPrize: number;
    gamePrize: number;
    mvpPrize: number;
    topScorerPrize: number;
    bestAttackPrize: number;
    bestDefensePrize: number;
    yellowCardFine: number;
    redCardFine: number;
    woFine: number;
    salaryPercentage: number;
    positionPrizes: {
        champion: number;
        secondPlace: number;
        thirdPlace: number;
        fourthPlace: number;
        fifthPlace: number;
        sixthPlace: number;
        seventhPlace: number;
        eighthPlace: number;
    };
}

// Defines the structure for all financial settings, keyed by competition type
export interface FinancialSettings {
    'pontos-corridos': FinancialRules;
    'mata-mata': FinancialRules;
    'grupos-mata-mata': FinancialRules;
    'chaves-cruzadas': FinancialRules;
    'torneio-extra': FinancialRules;
}

// Defines the structure for a financial record of a team in a specific championship
export interface TeamFinancialRecord {
    championshipId: string;
    teamId: string;
    revenue: Record<string, number>;
    expenses: Record<string, number>;
    balance: number;
    payments: {
        tvCota: boolean;
        sponsorship: boolean;
        salaries: boolean;
    }
}

const defaultFinancialRules: FinancialRules = {
    tvCota: 5000000,
    sponsorship: 5000000,
    winPrize: 500000,
    drawPrize: 250000,
    goalPrize: 100000,
    gamePrize: 100000,
    mvpPrize: 0,
    topScorerPrize: 0,
    bestAttackPrize: 0,
    bestDefensePrize: 0,
    yellowCardFine: 50000,
    redCardFine: 70000,
    woFine: 50000,
    salaryPercentage: 5,
    positionPrizes: {
        champion: 300000,
        secondPlace: 280000,
        thirdPlace: 260000,
        fourthPlace: 250000,
        fifthPlace: 240000,
        sixthPlace: 230000,
        seventhPlace: 220000,
        eighthPlace: 200000,
    },
};

const torneioExtraDefaultRules: FinancialRules = {
    tvCota: 15000000,
    sponsorship: 15000000,
    winPrize: 30000,
    drawPrize: 20000,
    goalPrize: 1000,
    gamePrize: 1000,
    mvpPrize: 0,
    topScorerPrize: 0,
    bestAttackPrize: 17000,
    bestDefensePrize: 17000,
    yellowCardFine: 10000,
    redCardFine: 15000,
    woFine: 30000,
    salaryPercentage: 5,
    positionPrizes: {
        champion: 300000,
        secondPlace: 280000,
        thirdPlace: 260000,
        fourthPlace: 250000,
        fifthPlace: 240000,
        sixthPlace: 230000,
        seventhPlace: 220000,
        eighthPlace: 200000,
    },
};

const defaultSettings: FinancialSettings = {
    'pontos-corridos': { ...defaultFinancialRules },
    'mata-mata': { ...defaultFinancialRules },
    'grupos-mata-mata': { ...defaultFinancialRules },
    'chaves-cruzadas': { ...defaultFinancialRules },
    'torneio-extra': { ...torneioExtraDefaultRules },
};


export const useFinancialsManager = () => {
    const [settings, setSettings] = useLocalStorage<FinancialSettings>('ligadash_financial_settings', defaultSettings);
    const [isInitialized, setIsInitialized] = useState(false);

    useEffect(() => {
        setIsInitialized(true);
    }, []);
    
    const updateSettings = (updatedSettings: Partial<FinancialSettings>) => {
        setSettings(prev => ({...prev, ...updatedSettings}));
    };

    const finalSettings = useMemo(() => {
        if (!isInitialized) {
            return defaultSettings;
        }
        // Ensure all competition types exist in settings
        const currentSettings = { ...defaultSettings, ...settings };
        for (const key of Object.keys(defaultSettings)) {
            const competitionKey = key as keyof FinancialSettings;
            if (!currentSettings[competitionKey]) {
                currentSettings[competitionKey] = defaultSettings[competitionKey];
            } else {
                 // Deep merge for positionPrizes and ensure all keys exist
                 const baseRules = defaultSettings[competitionKey] || defaultFinancialRules;
                 currentSettings[competitionKey] = {
                    ...baseRules,
                    ...currentSettings[competitionKey],
                    positionPrizes: {
                        ...baseRules.positionPrizes,
                        ...(currentSettings[competitionKey].positionPrizes || {}),
                    }
                 }
            }
        }
        return currentSettings;
    }, [isInitialized, settings]);


    return {
        settings: finalSettings,
        updateSettings,
        isInitialized,
    };
};
