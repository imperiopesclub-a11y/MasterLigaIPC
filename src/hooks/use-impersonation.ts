
"use client";

import { useLocalStorage } from "./use-local-storage";

export const useImpersonation = () => {
  const [impersonatedParticipantId, setImpersonatedParticipantId] = useLocalStorage<string | null>('ligadash_impersonation_id', null);

  return {
    impersonatedParticipantId,
    setImpersonatedParticipantId,
  };
};
