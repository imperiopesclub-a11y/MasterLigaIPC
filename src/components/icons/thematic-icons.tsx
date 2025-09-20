
"use client";

import React from 'react';

const iconStyles = {
    width: '24px',
    height: '24px',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.5',
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
};

const withGlow = (IconComponent: React.FC<React.SVGProps<SVGSVGElement>>) => {
    const Component = (props: React.SVGProps<SVGSVGElement>) => (
        <svg {...iconStyles} viewBox="0 0 24 24">
             <defs>
                <filter id="neon-glow" x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur stdDeviation="1.5" result="coloredBlur"/>
                    <feMerge>
                        <feMergeNode in="coloredBlur"/>
                        <feMergeNode in="SourceGraphic"/>
                    </feMerge>
                </filter>
            </defs>
            <g style={{ filter: 'url(#neon-glow)' }}>
                <IconComponent {...props} />
            </g>
        </svg>
    );
    Component.displayName = `withGlow(${IconComponent.displayName || IconComponent.name})`;
    return Component;
};


export const HomeIcon = withGlow(() => (
    <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" stroke="hsl(180, 100%, 50%)" />
));

export const RulesIcon = withGlow(() => (
    <g stroke="hsl(300, 100%, 70%)">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>
    </g>
));

export const LeagueInfoIcon = withGlow(() => (
    <g stroke="hsl(120, 100%, 50%)">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 16v-4M12 8h.01" />
    </g>
));

export const PacksIcon = withGlow(() => (
    <g stroke="hsl(60, 100%, 50%)">
        <path d="m7.5 4.27 9 5.15M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
        <path d="M3.27 6.96 12 12.01l8.73-5.05M12 22.08V12"/>
    </g>
));

export const DraftIcon = withGlow(() => (
    <g stroke="hsl(30, 100%, 50%)">
        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-2M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h2"/>
        <path d="m12 16-4-4 4-4m-4 4h11"/>
    </g>
));

export const ParticipantsIcon = withGlow(() => (
    <g stroke="hsl(20, 100%, 60%)">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </g>
));

export const SquadIcon = withGlow(() => (
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" stroke="hsl(80, 100%, 50%)" />
));

export const CalendarIcon = withGlow(() => (
    <g stroke="hsl(330, 100%, 70%)">
        <rect width="18" height="18" x="3" y="4" rx="2" ry="2"/>
        <line x1="16" x2="16" y1="2" y2="6"/>
        <line x1="8" x2="8" y1="2" y2="6"/>
        <line x1="3" x2="21" y1="10" y2="10"/>
    </g>
));

export const ChampionshipsIcon = withGlow(() => (
    <g stroke="hsl(50, 100%, 50%)">
        <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.5a6 6 0 0 0 4 0m-4 0v-4.5h4v4.5M10 9h4" />
    </g>
));

export const MatchesIcon = withGlow(() => (
    <path d="M3 9h18v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9Z M3 9V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4 M10 13h4" stroke="hsl(270, 100%, 70%)" />
));

export const StandingsIcon = withGlow(() => (
    <path d="M3 3v18h18M18 17V9M13 17V5M8 17v-3" stroke="hsl(195, 100%, 50%)" />
));

export const MatchOddsIcon = withGlow(() => (
    <g stroke="hsl(320, 100%, 50%)">
        <line x1="19" x2="5" y1="5" y2="19"/>
        <circle cx="6.5" cy="6.5" r="2.5"/>
        <circle cx="17.5" cy="17.5" r="2.5"/>
    </g>
));

export const StatsIcon = withGlow(() => (
    <path d="M3 3v18h18M18 9l-5 5-4-4-3 3" stroke="hsl(145, 100%, 50%)" />
));

export const TitlesIcon = withGlow(() => (
    <g stroke="hsl(45, 100%, 50%)">
        <path d="M6 3v4M6 11v10M12 3v18M18 3v10M18 17v4"/>
    </g>
));

export const LeagueTeamIcon = withGlow(() => (
    <path d="M12 2l.3 2.5a1.5 1.5 0 0 1-2.6 0L12 2zM6.3 5.3l1.8 1.8a1.5 1.5 0 0 1 0 2.1L6.3 11M17.7 5.3l-1.8 1.8a1.5 1.5 0 0 0 0 2.1l1.8 1.8M12 12l.3 2.5a1.5 1.5 0 0 1-2.6 0L12 12zM3 22l9-9 9 9" stroke="hsl(40, 100%, 60%)" />
));

export const FinancesIcon = withGlow(() => (
    <g stroke="hsl(210, 100%, 70%)">
        <path d="M22 18v-4H2v4a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2zM20 6H4v8h16V6zM12 2v4" />
    </g>
));

export const MarketIcon = withGlow(() => (
    <g stroke="hsl(300, 100%, 70%)">
        <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0" />
    </g>
));

export const OffersIcon = withGlow(() => (
    <path d="m22 2-7 2-7-2-7 2v14l7 3 7-3 7 3V2zM15 7l-7 4M2 15l7-3" stroke="hsl(210, 100%, 70%)" />
));

export const AuctionIcon = withGlow(() => (
    <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2zM12 9v4M9 13h6m-4-8v4h4" stroke="hsl(240, 100%, 70%)" />
));

export const TransfersIcon = withGlow(() => (
    <path d="M8 3L4 7l4 4M4 7h16M16 21l4-4-4-4M20 17H4" stroke="hsl(0, 0%, 80%)" />
));

export const SettingsIcon = withGlow(() => (
    <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 0 2l-.15.08a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1 0-2l.15-.08a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" stroke="hsl(260, 100%, 70%)" />
));
