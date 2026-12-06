import React, { useEffect, useState } from 'react';
import { Crosshair, Heart, Shield, Sparkles, Swords, Zap } from 'lucide-react';
import { HeroDef, HeroRole } from '../types/game';

interface HeroAvatarProps {
  hero: HeroDef;
  size?: 'sm' | 'md' | 'lg';
}

export function RoleIcon({ role, className = 'w-4 h-4' }: { role: HeroRole; className?: string }) {
  switch (role) {
    case 'Fighter':
      return <Swords className={className} />;
    case 'Assassin':
      return <Zap className={className} />;
    case 'Mage':
      return <Sparkles className={className} />;
    case 'Marksman':
      return <Crosshair className={className} />;
    case 'Tank':
      return <Shield className={className} />;
    case 'Support':
      return <Heart className={className} />;
  }
}

export const HeroAvatar: React.FC<HeroAvatarProps> = ({ hero, size = 'md' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [hero.portraitImage]);

  const dim =
    size === 'sm' ? 'w-10 h-10 text-xs' : size === 'lg' ? 'w-16 h-16 text-lg' : 'w-12 h-12 text-sm';

  const monogram =
    hero.id === 'lancelot'
      ? 'LN'
      : hero.id === 'layla'
      ? 'LY'
      : hero.name.slice(0, 2).toUpperCase();

  return (
    <div
      className={`${dim} relative shrink-0 rounded-xl flex items-center justify-center font-display font-bold text-white border border-white/20 shadow-md overflow-hidden`}
      style={{
        background: `linear-gradient(135deg, ${hero.visual.primaryColor}, ${hero.visual.accentColor})`,
      }}
    >
      {hero.portraitImage && !imgFailed ? (
        <img
          src={hero.portraitImage}
          alt={hero.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          style={{
            objectPosition: hero.portraitCrop || '58% 6%',
            transformOrigin: hero.portraitCrop || '58% 6%',
            transform: `scale(${hero.portraitAvatarScale ?? 1.25})`,
          }}
          className="relative z-10 w-full h-full object-cover"
        />
      ) : (
        <>
          <svg
            viewBox="0 0 48 48"
            className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
            aria-hidden="true"
          >
            <polygon points="24,4 44,16 44,32 24,44 4,32 4,16" fill="none" stroke="white" strokeWidth="2" />
            <circle cx="24" cy="24" r="10" fill="none" stroke="white" strokeWidth="1.5" />
          </svg>
          <span className="relative z-10 tracking-tight drop-shadow">{monogram}</span>
        </>
      )}
    </div>
  );
};
