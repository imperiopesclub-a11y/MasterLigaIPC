

"use client";

import React from 'react';
import type { Player } from '@/hooks/use-championships-manager';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Skeleton } from '../ui/skeleton';

interface PlayerAvatarProps {
  player: Player | null;
  className?: string;
}

export const PlayerAvatar = ({ player, className }: PlayerAvatarProps) => {
  const [imageSrc, setImageSrc] = React.useState<string | undefined>(undefined);
  
  const fallbackSrc = 'https://www.pesmaster.com/efootball-2022/graphics/players/player_dummy.png';

  React.useEffect(() => {
    // Prioritize the 'ID' column for sortitoutsi.net faces.
    const sortitoutsiId = player?.ID;
    
    if (sortitoutsiId) {
      setImageSrc(`https://sortitoutsi.b-cdn.net/uploads/face/${sortitoutsiId}.png`);
    } else {
        // Fallback to the regular image URL if sortitoutsi ID is not available
        setImageSrc(player?.IMAGEM || fallbackSrc);
    }
  }, [player]);

  const handleError = () => {
    // If the primary image fails, set it to the fallback.
    // This prevents an infinite loop if the fallback also fails.
    if (imageSrc !== fallbackSrc) {
        setImageSrc(fallbackSrc);
    }
  };

  // Do not render the img tag until we have a source URL to prevent errors.
  if (!imageSrc) {
    return (
        <Avatar className={className}>
            <AvatarFallback>
                <Skeleton className="h-full w-full rounded-full" />
            </AvatarFallback>
        </Avatar>
    );
  }

  return (
    <Avatar className={className}>
         <AvatarImage 
            src={imageSrc} 
            alt={player?.NOME || 'Jogador'}
            onError={handleError}
            className="object-cover"
        />
        <AvatarFallback>
            {player?.NOME ? player.NOME.slice(0, 2) : '?'}
        </AvatarFallback>
    </Avatar>
  );
};
