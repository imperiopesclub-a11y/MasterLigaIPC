
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Clock } from 'lucide-react';

interface CountdownTimerProps {
  targetDate: string;
  onEnd: () => void;
  prefix: string;
}

export default function CountdownTimer({ targetDate, onEnd, prefix }: CountdownTimerProps) {
    const [timeLeft, setTimeLeft] = useState('');
    const onEndCallback = useCallback(onEnd, [onEnd]);

    useEffect(() => {
        const interval = setInterval(() => {
            const now = new Date().getTime();
            const distance = new Date(targetDate).getTime() - now;

            if (distance < 0) {
                clearInterval(interval);
                setTimeLeft('Finalizado');
                onEndCallback();
                return;
            }

            const days = Math.floor(distance / (1000 * 60 * 60 * 24));
            const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((distance % (1000 * 60)) / 1000);

            let parts = [];
            if (days > 0) parts.push(`${days}d`);
            if (hours > 0) parts.push(`${hours}h`);
            if (minutes > 0) parts.push(`${minutes}m`);
            parts.push(`${seconds}s`);

            setTimeLeft(parts.join(' '));

        }, 1000);

        return () => clearInterval(interval);
    }, [targetDate, onEndCallback]);

    return (
        <Alert className="mb-4 bg-primary/10 border-primary/20 text-center">
             <div className="flex flex-col items-center justify-center">
                <AlertTitle className="font-semibold flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    {prefix}
                </AlertTitle>
                <AlertDescription className="text-2xl font-bold text-primary mt-1">
                    {timeLeft}
                </AlertDescription>
            </div>
        </Alert>
    );
};
