
"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useChampionshipsManager, type ChampionshipsContextType } from '@/hooks/use-championships-manager';


const ChampionshipsContext = createContext<ChampionshipsContextType | undefined>(undefined);

export const useChampionships = () => {
  const context = useContext(ChampionshipsContext);
  if (context === undefined) {
    throw new Error('useChampionships must be used within a ChampionshipsProvider');
  }
  return context;
};

export const ChampionshipsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const championshipsData = useChampionshipsManager();

  return (
    <ChampionshipsContext.Provider value={championshipsData}>
      {children}
    </ChampionshipsContext.Provider>
  );
};
