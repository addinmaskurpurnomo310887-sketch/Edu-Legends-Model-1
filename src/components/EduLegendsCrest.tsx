import React from 'react';

interface EduLegendsCrestProps {
  compact?: boolean;
}

export const EduLegendsCrest: React.FC<EduLegendsCrestProps> = ({ compact = false }) => {
  return (
    <div
      className={`relative flex flex-col items-center justify-center select-none pointer-events-none ${
        compact ? 'scale-90 sm:scale-100' : ''
      }`}
    >
      {/* Ornate Winged Shield Emblem & Title */}
      <svg
        viewBox="0 0 560 190"
        className="w-[205px] sm:w-[250px] md:w-[325px] lg:w-[390px] h-auto drop-shadow-[0_12px_28px_rgba(0,0,0,0.95)]"
        aria-label="EDU LEGENDS - MATH BATTLE ARENA"
      >
        <defs>
          <linearGradient id="crestGold" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fef3c7" />
            <stop offset="45%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#92400e" />
          </linearGradient>
          <linearGradient id="crestSteel" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="50%" stopColor="#64748b" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
          <linearGradient id="crestCrystal" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#7dd3fc" />
            <stop offset="55%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#082f49" />
          </linearGradient>
          <linearGradient id="crestRibbon" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="50%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>

        {/* Left & Right Swept Metallic Wings */}
        <g stroke="#0f172a" strokeWidth="2.5" strokeLinejoin="round">
          {/* Left Wing Blades */}
          <polygon points="150,74 36,42 74,78 148,90" fill="url(#crestSteel)" />
          <polygon points="145,92 52,78 86,104 152,106" fill="url(#crestSteel)" />
          <polygon points="155,108 76,108 106,128 164,122" fill="url(#crestSteel)" />
          <polygon points="142,68 78,48 96,68 145,78" fill="#38bdf8" opacity="0.7" />

          {/* Right Wing Blades */}
          <polygon points="410,74 524,42 486,78 412,90" fill="url(#crestSteel)" />
          <polygon points="415,92 508,78 474,104 408,106" fill="url(#crestSteel)" />
          <polygon points="405,108 484,108 454,128 396,122" fill="url(#crestSteel)" />
          <polygon points="418,68 482,48 464,68 415,78" fill="#38bdf8" opacity="0.7" />
        </g>

        {/* Central Shield Crest & Glowing Crystal Apex */}
        <polygon
          points="280,14 396,52 382,130 280,174 178,130 164,52"
          fill="#070d1b"
          stroke="url(#crestGold)"
          strokeWidth="4.5"
        />
        <polygon
          points="280,22 384,56 372,124 280,164 188,124 176,56"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.5"
          opacity="0.7"
        />
        <polygon
          points="280,6 300,32 280,54 260,32"
          fill="url(#crestCrystal)"
          stroke="#bae6fd"
          strokeWidth="2"
        />

        {/* Sculpted Main Title: EDU LEGENDS */}
        <text
          x="280"
          y="90"
          textAnchor="middle"
          fill="#020617"
          fontFamily="Outfit, sans-serif"
          fontWeight="800"
          fontSize="44"
          letterSpacing="3"
          dx="0"
          dy="3"
        >
          EDU LEGENDS
        </text>
        <text
          x="280"
          y="90"
          textAnchor="middle"
          fill="url(#crestGold)"
          stroke="#451a03"
          strokeWidth="1.2"
          fontFamily="Outfit, sans-serif"
          fontWeight="800"
          fontSize="44"
          letterSpacing="3"
        >
          EDU LEGENDS
        </text>

        {/* Sculpted Subtitle Plate */}
        <polygon
          points="150,118 410,118 392,148 168,148"
          fill="url(#crestRibbon)"
          stroke="url(#crestGold)"
          strokeWidth="2.5"
        />
        <text
          x="280"
          y="138"
          textAnchor="middle"
          fill="#fef3c7"
          fontFamily="Outfit, sans-serif"
          fontWeight="700"
          fontSize="16"
          letterSpacing="3.5"
        >
          MATH BATTLE ARENA
        </text>
      </svg>
    </div>
  );
};
