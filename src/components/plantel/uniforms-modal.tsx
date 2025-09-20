
"use client";

import * as React from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogClose,
} from '@/components/ui/dialog';
import type { TeamDataWithGroup } from '@/hooks/use-championships-manager';
import { Skeleton } from '../ui/skeleton';

interface UniformsModalProps {
    team: TeamDataWithGroup;
    children: React.ReactNode;
}

export default function UniformsModal({ team, children }: UniformsModalProps) {
    const [open, setOpen] = React.useState(false);
    
    if (!team || !team.uniformUrl) return null;

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Uniforme - {team.name}</DialogTitle>
                </DialogHeader>
                <div className="flex justify-center items-center p-4">
                    <Image
                        src={team.uniformUrl}
                        alt={`Uniforme de ${team.name}`}
                        width={400}
                        height={400}
                        className="object-contain"
                        unoptimized // Use if you have issues with external image providers
                    />
                </div>
                 <DialogClose asChild>
                    <Button type="button" variant="outline" className="w-full">
                        Fechar
                    </Button>
                </DialogClose>
            </DialogContent>
        </Dialog>
    );
}
