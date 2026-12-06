import React, { useState } from 'react';
import {
  Calculator,
  GraduationCap,
  HelpCircle,
  Maximize2,
  Minimize2,
  Play,
  Settings,
  Users,
} from 'lucide-react';
import { HEROES, getHeroById } from '../data/heroes';
import { soundEngine } from '../services/audio';
import { GameSettings, StudentProfile } from '../types/game';
import { EduLegendsCrest } from './EduLegendsCrest';
import { HeroAvatar, RoleIcon } from './HeroAvatar';
import { HeroRosterBanner3D } from './HeroRosterBanner3D';

interface MainMenuProps {
  profile: StudentProfile;
  settings: GameSettings;
  onStartMatch: () => void;
  onSelectHero: (heroId: string) => void;
  onOpenHeroSelect: () => void;
  onOpenMathTopic: () => void;
  onOpenGuide: () => void;
  onOpenSettings: () => void;
  onOpenTeacherDashboard: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  profile,
  settings,
  onStartMatch,
  onSelectHero,
  onOpenHeroSelect,
  onOpenMathTopic,
  onOpenGuide,
  onOpenSettings,
  onOpenTeacherDashboard,
}) => {
  const hero = getHeroById(profile.selectedHeroId);
  const [hoveredHeroId, setHoveredHeroId] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement));

  const handleAction = (fn: () => void) => {
    soundEngine.unlock();
    soundEngine.playClick();
    fn();
  };

  const toggleFullscreen = async () => {
    soundEngine.unlock();
    soundEngine.playClick();
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
        const orientation = screen.orientation as unknown as { lock?: (mode: string) => Promise<void> };
        await orientation?.lock?.('landscape').catch(() => undefined);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Ignore fullscreen denial on restricted iframes
    }
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#03060f] text-slate-100 flex flex-col">
      {/* Compact 3-Zone Top Navigation Bar */}
      <header className="relative z-30 flex items-center justify-between gap-4 sm:gap-8 px-3 sm:px-6 py-2 bg-[#040814]/92 border-b border-white/10 shrink-0">
        {/* Zone 1: Single-line Brand Wordmark */}
        <span className="font-display text-sm sm:text-base font-extrabold tracking-wide text-amber-300 whitespace-nowrap shrink-0">
          EDU LEGENDS
        </span>

        {/* Zone 2: Clean Single-line Nav Links */}
        <nav className="flex items-center gap-3 sm:gap-6 text-[11px] sm:text-xs font-medium text-slate-300">
          <button
            onClick={() => handleAction(onOpenHeroSelect)}
            className="flex items-center gap-1 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-amber-400 sm:hidden" />
            <span>Pilih Hero</span>
          </button>
          <button
            onClick={() => handleAction(onOpenMathTopic)}
            className="flex items-center gap-1 hover:text-sky-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Calculator className="w-3.5 h-3.5 text-sky-400 sm:hidden" />
            <span>Materi Soal</span>
          </button>
          <button
            onClick={() => handleAction(onOpenGuide)}
            className="flex items-center gap-1 hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-emerald-400 sm:hidden" />
            <span>Panduan</span>
          </button>
          <button
            onClick={() => handleAction(onOpenSettings)}
            className="flex items-center gap-1 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5 text-slate-300 sm:hidden" />
            <span>Pengaturan</span>
          </button>
        </nav>

        {/* Zone 3: Teacher Dashboard & Fullscreen */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => handleAction(onOpenTeacherDashboard)}
            className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-amber-400/35 text-[11px] sm:text-xs font-semibold text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <GraduationCap className="w-3.5 h-3.5 shrink-0" />
            <span>Dashboard Guru</span>
          </button>

          <button
            onClick={toggleFullscreen}
            className="p-1.5 sm:p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 transition-colors shrink-0 cursor-pointer"
            title="Mode Layar Penuh Landscape"
            aria-label="Mode Layar Penuh"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </header>

      {/* Main Panoramic 12-Hero Showcase Adapted Stage */}
      <main className="relative flex-1 overflow-hidden flex flex-col bg-[#03060f]">
        {/* Upper 74%: 12 Vertical Hero Portrait Slices */}
        <div className="relative h-[72%] sm:h-[75%] w-full overflow-hidden">
          {/* Colored Vertical Panel Backdrops & Fallback Silhouettes */}
          <div className="absolute inset-0 grid grid-cols-12 gap-[2px] sm:gap-[3px] bg-[#03060f]">
            {HEROES.map((h) => {
              const isSelected = h.id === hero.id;
              const isHovered = h.id === hoveredHeroId;
              return (
                <div
                  key={h.id}
                  className="relative h-full overflow-hidden transition-opacity duration-200"
                  style={{
                    background: `radial-gradient(circle at 50% 34%, ${h.visual.accentColor}52 0%, ${h.visual.primaryColor}88 46%, #050914 96%)`,
                    opacity: hoveredHeroId && !isHovered && !isSelected ? 0.72 : 1,
                  }}
                >
                  {/* Custom Character Cutout or Geometric Fallback Emblem Behind 3D Render */}
                  {h.portraitImage ? (
                    <img
                      src={h.portraitImage}
                      alt={h.name}
                      referrerPolicy="no-referrer"
                      style={{
                        objectPosition: h.portraitCrop || '56% 6%',
                        transformOrigin: h.portraitCrop || '56% 6%',
                        transform: h.portraitSliceScale ? `scale(${h.portraitSliceScale})` : undefined,
                      }}
                      className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
                    />
                  ) : (
                    <svg
                      viewBox="0 0 80 180"
                      className="absolute inset-0 w-full h-full opacity-20 pointer-events-none"
                      preserveAspectRatio="xMidYMid slice"
                      aria-hidden="true"
                    >
                      <polygon
                        points="40,18 68,54 40,145 12,54"
                        fill="none"
                        stroke={h.visual.secondaryColor}
                        strokeWidth="1.2"
                      />
                    </svg>
                  )}
                </div>
              );
            })}
          </div>

          {/* Real-Time Multi-Viewport 3D Render of All 12 Original Heroes */}
          <div className="absolute inset-0 z-10 pointer-events-none">
            <HeroRosterBanner3D
              heroes={HEROES}
              selectedHeroId={hero.id}
              hoveredHeroId={hoveredHeroId}
            />
          </div>

          {/* Sharp Obsidian Column Separators & Interactive Click Overlay */}
          <div className="absolute inset-0 z-20 grid grid-cols-12 gap-[2px] sm:gap-[3px]">
            {HEROES.map((h) => {
              const isSelected = h.id === hero.id;
              const isHovered = h.id === hoveredHeroId;
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => handleAction(() => onSelectHero(h.id))}
                  onMouseEnter={() => setHoveredHeroId(h.id)}
                  onMouseLeave={() => setHoveredHeroId(null)}
                  title={`Pilih ${h.name} (${h.role})`}
                  aria-label={`Pilih hero ${h.name}, peran ${h.role}`}
                  className={`group relative h-full w-full flex flex-col justify-between items-center py-2 px-0.5 transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    isSelected
                      ? 'ring-2 ring-inset ring-amber-400/90 bg-amber-400/5'
                      : isHovered
                      ? 'ring-1 ring-inset ring-sky-300/70 bg-white/5'
                      : 'hover:bg-white/5'
                  }`}
                >
                  {/* Top Subtle Hero Slice Label on Active/Hover */}
                  <div
                    className={`w-full text-center transition-opacity duration-150 ${
                      isSelected || isHovered ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    <span className="block font-display text-[10px] sm:text-xs font-bold text-white truncate drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                      {h.name}
                    </span>
                    <span className="hidden md:block text-[9px] text-amber-300 font-medium truncate drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                      {h.role}
                    </span>
                  </div>

                  {/* Bottom Horizon Edge Scrim */}
                  <div className="w-full h-12 bg-gradient-to-t from-[#03060f] via-[#03060f]/45 to-transparent pointer-events-none" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Lower 28%: Glossy Mirrored Floor Reflection Zone */}
        <div className="relative h-[28%] sm:h-[25%] w-full overflow-hidden bg-[#03060f]">
          <div className="absolute inset-0 grid grid-cols-12 gap-[2px] sm:gap-[3px] bg-[#03060f]">
            {HEROES.map((h) => {
              const isSelected = h.id === hero.id;
              return (
                <div
                  key={`ref-${h.id}`}
                  className="relative h-full w-full overflow-hidden"
                  style={{
                    background: `linear-gradient(180deg, ${h.visual.primaryColor}${
                      isSelected ? '55' : '30'
                    } 0%, ${h.visual.accentColor}16 34%, #03060f 90%)`,
                  }}
                >
                  {h.portraitImage && (
                    <img
                      src={h.portraitImage}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      style={{ objectPosition: h.reflectionCrop || '56% 85%' }}
                      className="w-full h-full object-cover scale-y-[-1] opacity-30 pointer-events-none select-none"
                    />
                  )}
                </div>
              );
            })}
          </div>
          {/* Glossy Floor Darkening Scrim */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(3,6,15,0.22) 0%, rgba(3,6,15,0.78) 58%, rgba(3,6,15,0.98) 100%)',
            }}
          />
        </div>

        {/* Centered Winged Crest Emblem Overlapping the Reflection Horizon */}
        <div className="absolute left-1/2 -translate-x-1/2 bottom-[8%] sm:bottom-[6%] md:bottom-[3%] z-30 pointer-events-none flex flex-col items-center">
          <EduLegendsCrest />
          <p className="hidden lg:block -mt-2 text-[11px] font-medium tracking-wide text-slate-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
            Bertarung dengan Ilmu, Menang dengan Strategi!
          </p>
        </div>

        {/* Bottom-Left Active Hero & Student Profile Dock */}
        <div className="absolute bottom-2.5 left-2.5 sm:bottom-4 sm:left-5 z-30 flex items-center gap-2.5 bg-[#060b17]/92 border border-white/15 rounded-xl px-2.5 py-2 sm:px-3.5 sm:py-2.5 shadow-2xl max-w-[36vw] sm:max-w-[33vw] lg:max-w-sm">
          <button
            type="button"
            onClick={() => handleAction(onOpenHeroSelect)}
            className="shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-xl"
            title="Buka Daftar Lengkap 12 Hero & Battle Spell"
          >
            <HeroAvatar hero={hero} size="sm" />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleAction(onOpenHeroSelect)}
                className="font-display font-bold text-xs sm:text-sm text-white hover:text-amber-300 truncate cursor-pointer"
              >
                {hero.name}
              </button>
              <RoleIcon role={hero.role} className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="hidden md:inline font-mono-num text-[10px] text-amber-300 whitespace-nowrap">
                ATK {hero.stats.attack} · HP {hero.stats.maxHp}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-slate-300 truncate mt-0.5">
              <span className="truncate font-medium text-slate-100">{profile.name}</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => handleAction(onOpenMathTopic)}
                className="text-sky-300 hover:text-sky-200 truncate cursor-pointer"
                title="Ganti Materi Matematika"
              >
                {profile.selectedTopic}
              </button>
              <span className="hidden lg:inline" aria-hidden="true">
                ·
              </span>
              <span className="hidden lg:inline font-mono-num text-slate-400">
                AI {settings.difficulty}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom-Right Primary MOBA Play CTA */}
        <div className="absolute bottom-2.5 right-2.5 sm:bottom-4 sm:right-5 z-30 flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleAction(onOpenHeroSelect)}
            className="hidden xl:flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#070d1d]/92 hover:bg-slate-800 border border-white/15 text-xs font-semibold text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Users className="w-4 h-4 text-sky-400" />
            <span>Detail 12 Hero</span>
          </button>

          <button
            type="button"
            onClick={() => handleAction(onStartMatch)}
            className="flex items-center gap-2 px-4 py-2.5 sm:px-6 sm:py-3.5 rounded-xl bg-gradient-to-b from-amber-300 via-amber-500 to-amber-600 hover:from-amber-200 hover:via-amber-400 hover:to-amber-500 active:scale-[0.98] text-slate-950 border border-amber-200/80 font-display text-xs sm:text-base font-extrabold tracking-wide shadow-[0_8px_24px_rgba(245,158,11,0.38)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-slate-950 shrink-0" />
            <span>MULAI 5 vs 5</span>
          </button>
        </div>
      </main>
    </div>
  );
};
