import React from 'react';
import { Volume2, X } from 'lucide-react';
import { soundEngine } from '../services/audio';
import { DEFAULT_SPAWN_CONFIG } from '../services/storage';
import {
  Difficulty,
  GameSettings,
  GraphicsQuality,
  SpawnConfig,
  TargetPriority,
} from '../types/game';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdateSettings,
  onClose,
}) => {
  const spawnCfg: SpawnConfig = { ...DEFAULT_SPAWN_CONFIG, ...(settings.spawnConfig || {}) };

  const update = (patch: Partial<GameSettings>) => {
    const next = { ...settings, ...patch };
    onUpdateSettings(next);
    soundEngine.setVolumes(next.musicVolume, next.sfxVolume);
  };

  const updateSpawn = (patch: Partial<SpawnConfig>) => {
    update({ spawnConfig: { ...spawnCfg, ...patch } });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-xl bg-slate-900 border border-slate-700/80 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <h2 className="font-display text-xl font-bold text-white">Pengaturan Game</h2>
          <button
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-5 overflow-y-auto max-h-[75vh] text-sm">
          {/* Audio */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 font-semibold text-amber-300">
              <Volume2 className="w-4 h-4" />
              <span>Audio & Musik</span>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>Volume Musik Latar</span>
                <span className="font-mono-num">{Math.round(settings.musicVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.musicVolume}
                onChange={(e) => update({ musicVolume: Number(e.target.value) })}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>Volume Efek Suara (SFX)</span>
                <span className="font-mono-num">{Math.round(settings.sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.sfxVolume}
                onChange={(e) => update({ sfxVolume: Number(e.target.value) })}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Target Priority */}
          <div>
            <p className="text-xs font-semibold text-slate-300 mb-2">Prioritas Target Basic Attack</p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'heroFirst', label: 'Prioritas Hero' },
                  { id: 'lowestHp', label: 'HP Terendah' },
                  { id: 'nearest', label: 'Terdekat' },
                ] as Array<{ id: TargetPriority; label: string }>
              ).map((tp) => (
                <button
                  key={tp.id}
                  onClick={() => {
                    soundEngine.playClick();
                    update({ targetPriority: tp.id });
                  }}
                  className={`py-2 px-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                    (settings.targetPriority || 'heroFirst') === tp.id
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  {tp.label}
                </button>
              ))}
            </div>
          </div>

          {/* Graphics Quality */}
          <div>
            <p className="text-xs font-semibold text-slate-300 mb-2">Kualitas Grafis 3D</p>
            <div className="grid grid-cols-3 gap-2">
              {(['Low', 'Medium', 'High'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  onClick={() => {
                    soundEngine.playClick();
                    update({ graphicsQuality: q });
                  }}
                  className={`py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                    settings.graphicsQuality === q
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  {q === 'Low' ? 'Rendah (Ringan)' : q === 'Medium' ? 'Sedang' : 'Tinggi'}
                </button>
              ))}
            </div>
          </div>

          {/* AI Difficulty */}
          <div>
            <p className="text-xs font-semibold text-slate-300 mb-2">Tingkat Kesulitan AI Lawan & Sekutu</p>
            <div className="grid grid-cols-3 gap-2">
              {(['Easy', 'Normal', 'Hard'] as Difficulty[]).map((d) => (
                <button
                  key={d}
                  onClick={() => {
                    soundEngine.playClick();
                    update({ difficulty: d });
                  }}
                  className={`py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                    settings.difficulty === d
                      ? 'bg-sky-500 text-slate-950 border-sky-400'
                      : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* Camera Zoom */}
          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1">
              <span>Jarak Kamera Isometrik</span>
              <span className="font-mono-num">{settings.cameraDistance}m</span>
            </div>
            <input
              type="range"
              min={16}
              max={30}
              step={1}
              value={settings.cameraDistance}
              onChange={(e) => update({ cameraDistance: Number(e.target.value) })}
              className="w-full accent-sky-500 cursor-pointer"
            />
          </div>

          {/* Spawn Config */}
          <div className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-800 flex flex-col gap-2.5">
            <p className="text-xs font-semibold text-amber-300">
              Konfigurasi Waktu Spawn Minion, Turtle & Lord
            </p>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="flex flex-col gap-1 text-slate-300">
                <span>Interval Minion (detik)</span>
                <input
                  type="number"
                  min={15}
                  max={60}
                  value={spawnCfg.minionIntervalSec}
                  onChange={(e) => updateSpawn({ minionIntervalSec: Math.max(15, Number(e.target.value) || 30) })}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono-num text-white"
                />
              </label>
              <label className="flex flex-col gap-1 text-slate-300">
                <span>Respawn Buff (detik)</span>
                <input
                  type="number"
                  min={25}
                  max={120}
                  value={spawnCfg.buffRespawnSec}
                  onChange={(e) => updateSpawn({ buffRespawnSec: Math.max(25, Number(e.target.value) || 55) })}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono-num text-white"
                />
              </label>
              <label className="flex flex-col gap-1 text-slate-300">
                <span>Turtle Pertama (detik)</span>
                <input
                  type="number"
                  min={20}
                  max={180}
                  value={spawnCfg.turtleFirstSpawnSec}
                  onChange={(e) => updateSpawn({ turtleFirstSpawnSec: Math.max(20, Number(e.target.value) || 45) })}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono-num text-white"
                />
              </label>
              <label className="flex flex-col gap-1 text-slate-300">
                <span>Lord Pertama (detik)</span>
                <input
                  type="number"
                  min={45}
                  max={360}
                  value={spawnCfg.lordFirstSpawnSec}
                  onChange={(e) => updateSpawn({ lordFirstSpawnSec: Math.max(45, Number(e.target.value) || 120) })}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono-num text-white"
                />
              </label>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-800 flex justify-end">
          <button
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm cursor-pointer"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
};
