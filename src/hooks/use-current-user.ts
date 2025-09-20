
"use client";

import { useMemo } from 'react';
import { useImpersonation } from './use-impersonation';
import { useChampionships } from '@/context/championships-context';
import { getParticipantFinancialSummaryStandalone } from '@/hooks/use-championships-manager';
import type { Participant, TeamDataWithGroup, User } from './use-championships-manager';
import { useFinancialsManager } from './use-financials-manager';
import { useCurrency } from './use-currency';
import { useAuth } from '@/app/auth/page';

export const useCurrentUser = () => {
    const { authenticatedUser, isLoading } = useAuth();
    const { participants, championships, isInitialized: champsInitialized } = useChampionships();
    const { impersonatedParticipantId } = useImpersonation();
    const { settings: financialSettings, isInitialized: financialsInitialized } = useFinancialsManager();
    const { formatCurrency } = useCurrency();

    const isInitialized = !isLoading && champsInitialized && financialsInitialized;

    const adminUser = useMemo(() => {
        if (isLoading || authenticatedUser?.role !== 'ADM') return null;
        return authenticatedUser;
    }, [authenticatedUser, isLoading]);
    
    const currentUserAsParticipant = useMemo(() => {
        if (isLoading || !authenticatedUser) return null;
        return participants.find(p => p.id === authenticatedUser.id) || null;
    }, [isLoading, authenticatedUser, participants]);
    
    const activeParticipant = useMemo((): Participant | null => {
        if (!isInitialized) return null;
        
        // If impersonating, the impersonated user IS the active participant.
        if (impersonatedParticipantId) {
            return participants.find(p => p.id === impersonatedParticipantId) || null;
        }
        
        // Otherwise, it's the logged-in user's participant profile.
        return currentUserAsParticipant;

    }, [isInitialized, impersonatedParticipantId, participants, currentUserAsParticipant]);


    const activeTeam = useMemo((): TeamDataWithGroup | null => {
        if (!activeParticipant) return null;
        
        const baseTeam = activeParticipant.teamsInfo[0]?.team || null;
        if (!baseTeam) return null;
        
        // This part depends on financials being ready.
        if (!financialsInitialized) return baseTeam; 
        
        const { finalBalance, competitionBalance } = getParticipantFinancialSummaryStandalone(activeParticipant, financialSettings, championships, formatCurrency);

        return {
            ...baseTeam,
            budget: finalBalance + competitionBalance,
        }

    }, [activeParticipant, financialSettings, championships, formatCurrency, financialsInitialized]);

    return {
        isInitialized,
        adminUser,
        currentUserAsParticipant,
        activeParticipant,
        activeTeam,
        isImpersonating: !!(impersonatedParticipantId && adminUser),
    };
};
