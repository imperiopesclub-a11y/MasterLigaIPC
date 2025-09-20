
"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";

interface PlayerIframeModalProps {
  url: string;
  title: string;
  children: React.ReactNode;
}

export default function PlayerIframeModal({ url, title, children }: PlayerIframeModalProps) {
    const [open, setOpen] = React.useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="w-[95vw] max-w-[95vw] h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Scheda giocatore: {title}</DialogTitle>
                </DialogHeader>
                <div className="flex-1 overflow-auto">
                    <iframe
                        src={url}
                        className="w-full h-full border-0"
                        title={`Detalhes de ${title}`}
                    />
                </div>
                 <DialogFooter className="pt-4 mt-auto">
                    <DialogClose asChild>
                        <Button type="button" variant="outline">
                            Fechar
                        </Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
