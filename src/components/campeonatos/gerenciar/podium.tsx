
"use client";

import type { Championship, TeamDataWithGroup } from '@/hooks/use-championships-manager';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { Trophy } from 'lucide-react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { useChampionships } from '@/context/championships-context';

const PodiumItem = ({
  team,
  placement,
  className,
  avatarUrl,
  managerName,
}: {
  team?: TeamDataWithGroup;
  placement: { label: string; medalColor: string; textClass: string };
  className?: string;
  avatarUrl: string;
  managerName: string;
}) => {
  // Safeguard against rendering if team or placement is missing
  if (!team || !placement) {
    return null;
  }
  
  return (
    <div className={cn('flex flex-col items-center gap-2 text-center', className)}>
      <Image src={team.logoUrl || '/placeholder.png'} alt={team.name} width={80} height={80} className="object-contain" />
      <h3 className={cn("font-bold", placement.textClass)}>{team.name}</h3>
      <p className="text-sm text-muted-foreground">{managerName}</p>
      <p className="text-sm text-muted-foreground">{placement.label}</p>
      <Avatar className="h-16 w-16">
        <AvatarImage src={avatarUrl} />
        <AvatarFallback>{managerName.slice(0, 2)}</AvatarFallback>
      </Avatar>
      <Trophy className={cn('h-12 w-12', placement.medalColor)} />
    </div>
  );
};

export default function PodiumDisplay({ championship }: { championship: Championship }) {
  const { participants } = useChampionships();

  if (!championship.podium) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <p>O pódio para este campeonato ainda não foi definido.</p>
        </CardContent>
      </Card>
    );
  }

  const getTeam = (id: string | undefined) => id ? championship.teams.find(t => t.id === id) : undefined;
  
  const champion = getTeam(championship.podium[1]);
  const second = getTeam(championship.podium[2]);
  const third = getTeam(championship.podium[3]);

  const getManagerAvatar = (managerName: string) => {
    const p = participants.find(p => p.manager === managerName);
    return p ? `https://api.dicebear.com/8.x/bottts/svg?seed=${p.psnId}` : 'https://placehold.co/80x80.png';
  }

  return (
    <Card>
      <CardContent className="flex flex-col md:flex-row items-end justify-around p-6 md:p-12 gap-6 min-h-[400px]">
        {second && (
          <div className="flex-1 order-2 md:order-1">
             <PodiumItem
                team={second}
                placement={{ label: '2º lugar', medalColor: 'text-gray-400', textClass: "text-2xl" }}
                avatarUrl={getManagerAvatar(second.manager)}
                managerName={second.manager}
             />
          </div>
        )}

        {champion && (
          <div className="flex-1 order-1 md:order-2">
            <PodiumItem
                team={champion}
                placement={{ label: 'Campeão!', medalColor: 'text-yellow-400', textClass: "text-4xl" }}
                className="scale-110"
                avatarUrl={getManagerAvatar(champion.manager)}
                managerName={champion.manager}
            />
          </div>
        )}
        
        {third && (
           <div className="flex-1 order-3 md:order-3">
             <PodiumItem
                team={third}
                placement={{ label: '3º lugar', medalColor: 'text-yellow-600', textClass: "text-xl" }}
                avatarUrl={getManagerAvatar(third.manager)}
                managerName={third.manager}
             />
           </div>
        )}
      </CardContent>
    </Card>
  );
}
