import React, { useState } from 'react';
import { Check, Play, X } from 'lucide-react';
import { HEROES } from '../data/heroes';
import { soundEngine } from '../services/audio';
import { BattleSpellId, HeroRole } from '../types/game';
import { HeroAvatar, RoleIcon } from './HeroAvatar';
import { HeroPreview3D } from './HeroPreview3D';

interface HeroSelectModalProps {
  selectedHeroId: string;
  selectedBattleSpell?: BattleSpellId;
  onSelectHero: (heroId: string) => void;
  onSelectBattleSpell?: (spell: BattleSpellId) => void;
  onStartWithHero: (heroId: string) => void;
  onClose: () => void;
}

const ROLE_FILTERS: Array<'Semua' | HeroRole> = [
  'Semua',
  'Fighter',
  'Tank',
  'Assassin',
  'Mage',
  'Marksman',
  'Support',
];

const BATTLE_SPELLS: Array<{ id: BattleSpellId; label: string; desc: string }> = [
  { id: 'flicker', label: 'Flicker', desc: 'Teleport jarak pendek' },
  { id: 'execute', label: 'Execute', desc: 'True damage penuntas' },
  { id: 'revitalize', label: 'Revitalize', desc: 'Heal & perisai tim' },
  { id: 'sprint', label: 'Sprint', desc: 'Lari cepat bebas slow' },
];

export const HeroSelectModal: React.FC<HeroSelectModalProps> = ({
  selectedHeroId,
  selectedBattleSpell = 'flicker',
  onSelectHero,
  onSelectBattleSpell,
  onStartWithHero,
  onClose,
}) => {
  const [roleFilter, setRoleFilter] = useState<'Semua' | HeroRole>('Semua');
  const [activeId, setActiveId] = useState(selectedHeroId);

  const activeHero = HEROES.find((h) => h.id === activeId) || HEROES[0];
  const filteredHeroes =
    roleFilter === 'Semua' ? HEROES : HEROES.filter((h) => h.role === roleFilter);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-2 sm:p-5">
      <div className="w-full max-w-6xl h-[94vh] bg-slate-900 border border-slate-700/80 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        {/* Compact Landscape Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-2.5 sm:py-3.5 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-base sm:text-xl font-bold text-white">Pilih Hero</h2>
            <span className="text-xs text-slate-400 hidden sm:inline">
              12 Hero Adaptasi · 6 Role · 4 Kemampuan
            </span>
          </div>
          <button
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="p-1.5 sm:p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Always 2-Column Landscape Split */}
        <div className="flex-1 grid grid-cols-12 overflow-hidden">
          {/* Left Hero Grid */}
          <div className="col-span-7 flex flex-col border-r border-slate-800 overflow-hidden">
            <div className="flex items-center gap-1.5 px-3 py-2 border-b border-slate-800 overflow-x-auto shrink-0">
              {ROLE_FILTERS.map((role) => (
                <button
                  key={role}
                  onClick={() => {
                    soundEngine.playClick();
                    setRoleFilter(role);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    roleFilter === role
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 content-start">
              {filteredHeroes.map((h) => {
                const isSelected = h.id === activeHero.id;
                return (
                  <button
                    key={h.id}
                    onClick={() => {
                      soundEngine.playClick();
                      setActiveId(h.id);
                      onSelectHero(h.id);
                    }}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-slate-800 border-amber-400 shadow-md shadow-amber-500/10'
                        : 'bg-slate-950/60 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <HeroAvatar hero={h} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display font-bold text-xs sm:text-sm text-white truncate">
                          {h.name}
                        </span>
                        {h.id === selectedHeroId && (
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        )}
                      </div>
                      <p className="text-[10px] sm:text-xs text-slate-400 truncate">{h.title}</p>
                      <div className="flex items-center gap-1 mt-0.5 text-[10px] sm:text-xs text-sky-300">
                        <RoleIcon role={h.role} className="w-3 h-3" />
                        <span>{h.role}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right 3D Preview + Passive + 3 Skills + Battle Spell */}
          <div className="col-span-5 flex flex-col overflow-y-auto p-3 sm:p-4 gap-2.5 bg-slate-950/40">
            <div className="h-32 sm:h-40 lg:h-44 rounded-xl border border-slate-800 bg-slate-950 overflow-hidden relative shrink-0">
              <HeroPreview3D hero={activeHero} />
              <div className="absolute top-2 left-2 bg-slate-950/85 border border-slate-800 rounded-lg px-2.5 py-1">
                <p className="font-display font-bold text-xs sm:text-sm text-white">{activeHero.name}</p>
                <p className="text-[10px] text-amber-300">{activeHero.role} · {activeHero.difficultyLabel}</p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5 text-center font-mono-num text-[10px] sm:text-xs">
              <div className="bg-slate-900 border border-slate-800 rounded-lg p-1.5">
                <div className="text-slate-400">HP</div>
                <div className="text-emerald-400 font-bold">{activeHero.stats.maxHp}</div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-lg p-1.5">
                <div className="text-slate-400">ATK</div>
                <div className="text-rose-400 font-bold">{activeHero.stats.attack}</div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-lg p-1.5">
                <div className="text-slate-400">MAG</div>
                <div className="text-sky-400 font-bold">{activeHero.stats.magicPower}</div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-lg p-1.5">
                <div className="text-slate-400">DEF</div>
                <div className="text-amber-400 font-bold">{activeHero.stats.defense}</div>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              {/* Passive */}
              <div className="p-2 rounded-lg bg-slate-900/90 border border-amber-500/35 text-[11px]">
                <div className="flex items-center justify-between font-semibold text-amber-300">
                  <span className="truncate">[Pasif] {activeHero.passive.name}</span>
                  <span className="text-[10px] text-slate-400">Otomatis</span>
                </div>
                <p className="text-slate-300 mt-0.5 line-clamp-2">{activeHero.passive.description}</p>
              </div>

              {activeHero.skills.map((s) => (
                <div
                  key={s.id}
                  className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-[11px]"
                >
                  <div className="flex items-center justify-between font-semibold text-white">
                    <span className="truncate">
                      [{s.keyHint}] {s.name}
                    </span>
                    <span className="font-mono-num text-sky-300 shrink-0 ml-1">
                      {s.manaCost}M · {s.cooldown}d
                    </span>
                  </div>
                  <p className="text-slate-400 mt-0.5 line-clamp-2">{s.description}</p>
                </div>
              ))}
            </div>

            {/* Battle Spell Selector */}
            {onSelectBattleSpell && (
              <div className="pt-1">
                <p className="text-[10px] font-semibold text-slate-400 mb-1">Battle Spell (Tombol F)</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {BATTLE_SPELLS.map((sp) => (
                    <button
                      key={sp.id}
                      onClick={() => {
                        soundEngine.playClick();
                        onSelectBattleSpell(sp.id);
                      }}
                      className={`px-2 py-1.5 rounded-lg border text-left text-[10px] cursor-pointer ${
                        selectedBattleSpell === sp.id
                          ? 'bg-sky-500/20 border-sky-400 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-600'
                      }`}
                    >
                      <div className="font-bold text-sky-300">{sp.label}</div>
                      <div className="truncate text-[9px]">{sp.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-auto pt-1 flex items-center gap-2">
              <button
                onClick={() => {
                  soundEngine.playClick();
                  onSelectHero(activeHero.id);
                  onClose();
                }}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white cursor-pointer"
              >
                Simpan
              </button>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  onStartWithHero(activeHero.id);
                }}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-slate-950" />
                Mainkan
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
