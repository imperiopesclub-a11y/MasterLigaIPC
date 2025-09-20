

"use client";

import { useState, useEffect, useCallback } from "react";
import { doc, getFirestore, onSnapshot, setDoc } from 'firebase/firestore';
import { app } from '@/lib/firebase';

export interface FreeAgentValueRule {
    minOverall: number;
    maxOverall: number;
    value: number;
}

export interface LeagueSettings {
    isMarketOpen: boolean;
    marketStart: string | null;
    marketEnd: string | null;
    isAuctionOpen: boolean;
    auctionStart: string | null;
    auctionEnd: string | null;
    auctionTurnDuration: number;
    freeAgentValueRules: FreeAgentValueRule[];
    squadSource: 'packs' | 'draft';
    seasonStart: string | null;
    seasonEnd: string | null;
    allowHighOverallPurchase: boolean;
}

const defaultSettings: LeagueSettings = {
    isMarketOpen: false,
    marketStart: null,
    marketEnd: null,
    isAuctionOpen: false,
    auctionStart: null,
    auctionEnd: null,
    auctionTurnDuration: 60,
    squadSource: 'packs',
    seasonStart: null,
    seasonEnd: null,
    allowHighOverallPurchase: false,
    freeAgentValueRules: [
        { minOverall: 0, maxOverall: 64, value: 1000000 },
        { minOverall: 65, maxOverall: 69, value: 2500000 },
        { minOverall: 70, maxOverall: 70, value: 4500000 },
        { minOverall: 71, maxOverall: 71, value: 4800000 },
        { minOverall: 72, maxOverall: 72, value: 5100000 },
        { minOverall: 73, maxOverall: 73, value: 5500000 },
        { minOverall: 74, maxOverall: 74, value: 6000000 },
        { minOverall: 75, maxOverall: 75, value: 6800000 },
        { minOverall: 76, maxOverall: 76, value: 7800000 },
        { minOverall: 77, maxOverall: 77, value: 9000000 },
        { minOverall: 78, maxOverall: 78, value: 11000000 },
        { minOverall: 79, maxOverall: 79, value: 13500000 },
        { minOverall: 80, maxOverall: 80, value: 16500000 },
        { minOverall: 81, maxOverall: 81, value: 19500000 },
        { minOverall: 82, maxOverall: 82, value: 24500000 },
        { minOverall: 83, maxOverall: 83, value: 28000000 },
        { minOverall: 84, maxOverall: 84, value: 38000000 },
    ]
};

export const useLeagueSettings = () => {
    const [settings, setSettings] = useState<LeagueSettings>(defaultSettings);
    const [isInitialized, setIsInitialized] = useState(false);
    const db = getFirestore(app);

    // This useEffect handles the automatic opening/closing based on dates
    useEffect(() => {
        if (!isInitialized) return;

        const checkDates = () => {
            const now = new Date();
            let changed = false;
            let newSettings = { ...settings };

            // Check Market
            if (settings.marketStart && settings.marketEnd) {
                const start = new Date(settings.marketStart);
                const end = new Date(settings.marketEnd);
                const shouldBeOpen = now >= start && now <= end;
                if (settings.isMarketOpen !== shouldBeOpen) {
                    newSettings.isMarketOpen = shouldBeOpen;
                    changed = true;
                }
            }

            // Check Auction
            if (settings.auctionStart && settings.auctionEnd) {
                const start = new Date(settings.auctionStart);
                const end = new Date(settings.auctionEnd);
                const shouldBeOpen = now >= start && now <= end;
                if (settings.isAuctionOpen !== shouldBeOpen) {
                    newSettings.isAuctionOpen = shouldBeOpen;
                    changed = true;
                }
            }
            
            if (changed) {
                updateSettings(newSettings);
            }
        };

        const interval = setInterval(checkDates, 60000); // Check every minute
        return () => clearInterval(interval);

    }, [isInitialized, settings]);


    useEffect(() => {
        const docRef = doc(db, 'leagueData', 'leagueSettings');
        const unsubscribe = onSnapshot(docRef, (docSnap) => {
            if (docSnap.exists()) {
                const dbSettings = docSnap.data()?.value || {};
                setSettings(prevSettings => ({
                    ...defaultSettings,
                    ...prevSettings,
                    ...dbSettings,
                }));
            } else {
                setSettings(defaultSettings);
            }
            setIsInitialized(true);
        }, (error) => {
            console.error("Failed to subscribe to league settings:", error);
            setIsInitialized(true);
        });

        return () => unsubscribe();
    }, [db]);

    const updateSettings = useCallback(async (updatedSettings: Partial<LeagueSettings>) => {
        const docRef = doc(db, 'leagueData', 'leagueSettings');
        const newSettings = { ...settings, ...updatedSettings };
        
        // This is now safe because the onSnapshot listener will just re-apply the same state
        setSettings(newSettings); 
        
        try {
            await setDoc(docRef, { value: newSettings }, { merge: true });
        } catch (error) {
            console.error("Failed to update league settings:", error);
            throw error;
        }
    }, [db, settings]);


    return {
        settings,
        updateSettings,
        isInitialized,
    };
};
