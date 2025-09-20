

"use client";

import React from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface ConfirmDraftDialogProps {
  onConfirm: () => void;
  disabled: boolean;
  children: React.ReactNode;
  title?: string;
  description?: string;
  actionText?: string;
}

export default function ConfirmDraftDialog({ 
    onConfirm, 
    disabled, 
    children, 
    title = "Confirmar o Draft?",
    description = "Esta ação irá substituir permanentemente o elenco atual dos participantes envolvidos pelo pack sorteado. Esta ação não pode ser desfeita.",
    actionText = "Sim, confirmar e salvar",
}: ConfirmDraftDialogProps) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        {React.cloneElement(children as React.ReactElement<any>, { disabled })}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>{actionText}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
