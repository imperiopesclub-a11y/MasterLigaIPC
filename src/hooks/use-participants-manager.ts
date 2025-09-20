

"use client";

import { useLocalStorage } from "./use-local-storage";
import { useEffect, useState, useCallback, useMemo } from "react";
import { collection, getDocs, doc, setDoc, writeBatch, getFirestore, onSnapshot, deleteDoc } from "firebase/firestore";
import { app } from "@/lib/firebase";
import { useAuth } from "./use-auth";

export interface Player {
  id: string;
  NOME: string;
  POS: string;
  OVERALL: string;
  'VALOR DE MERCADO': string | number;
  'SÁLARIO': string | number;
  PESDB_ID?: string;
  TM_ID?: string;
  transferStatus?: 'UNAVAILABLE' | 'TRANSFER_LISTED' | 'LOAN_LISTED';
  transferValue?: number;
  loanFee?: number;
  loanInfo?: {
      originalTeamId: string;
  }
  [key: string]: any;
}

export interface TeamData {
    id?: string;
    name: string;
    manager: string;
    logoUrl?: string;
    abbreviation?: string;
    psnId?: string;
    country?: string;
}

export interface TacticalPosition {
  playerId: string | null;
  x: number;
  y: number;
  positionKey: string;
}

export interface Formation {
  type: string;
  positions: TacticalPosition[];
}

export interface TeamDataWithGroup extends TeamData {
    group?: string;
    formation?: Formation;
    budget?: number;
    players?: Player[];
    packId?: string;
    status?: 'Ativo' | 'Inativo';
    payments?: Record<string, boolean>;
    salariesPaid?: boolean;
    uniformHomeUrl?: string;
    uniformAwayUrl?: string;
    uniformThirdUrl?: string;
}

export interface ChampionshipInfoForParticipant {
    id: string;
    name: string;
}

export interface Participant {
    id: string;
    manager: string;
    psnId: string;
    country: string;
    status: 'Ativo' | 'Inativo';
    teamsInfo: {
        team: TeamDataWithGroup;
        championships: ChampionshipInfoForParticipant[];
    }[];
    salariesPaid?: boolean; // Moved from team level
}

// THIS HOOK IS DEPRECATED AND ITS LOGIC HAS BEEN MOVED TO use-championships-manager.ts
// It is kept to avoid breaking existing imports but should not be used.
export const useParticipants = () => {
    
    return {
        participants: [],
        setParticipants: async (updater: React.SetStateAction<Participant[]>) => {},
        deleteParticipant: async (participantId: string) => {},
        isInitialized: true,
    };
};
