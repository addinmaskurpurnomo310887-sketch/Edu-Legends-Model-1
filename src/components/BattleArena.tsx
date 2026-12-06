import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Calculator,
  Crosshair,
  EyeOff,
  Flame,
  Heart,
  Home,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { getHeroById } from '../data/heroes';
import { SHOP_ITEMS } from '../data/items';
import { ArenaEngine } from '../game3d/ArenaEngine';
import { soundEngine } from '../services/audio';
import {
  ActiveMathChallenge,
  BattleSpellId,
  GameSettings,
  LiveHudState,
  MathAnswerLog,
  MathQuestion,
  MatchSummaryPayload,
  StudentProfile,
  TargetPriority,
  TeamSide,
} from '../types/game';
import { HeroAvatar } from './HeroAvatar';
import { ItemShopModal } from './ItemShopModal';
import { MathChallengeOverlay } from './MathChallengeOverlay';
import { SettingsModal } from './SettingsModal';
import { SkillAimButton } from './SkillAimButton';
import { VirtualJoystick } from './VirtualJoystick';

interface BattleArenaProps {
  profile: StudentProfile;
  settings: GameSettings;
  questions: MathQuestion[];
  onUpdateSettings: (next: GameSettings) => void;
  onMatchFinished: (payload: MatchSummaryPayload) => void;
  onExitToMenu: () => void;
}

const SPELL_LABELS: Record<BattleSpellId, string> = {
  flicker: 'FLK',
  execute: 'EXE',
  revitalize: 'REV',
  sprint: 'SPR',
};

const PRIORITY_CYCLE: TargetPriority[] = ['heroFirst', 'lowestHp', 'nearest'];
const PRIORITY_LABEL: Record<TargetPriority, string> = {
  heroFirst: 'Hero',
  lowestHp: 'HP Min',
  nearest: 'Dekat',
};

export const BattleArena: React.FC<BattleArenaProps> = ({
  profile,
  settings,
  questions,
  onUpdateSettings,
  onMatchFinished,
  onExitToMenu,
}) => {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ArenaEngine | null>(null);

  const [hud, setHud] = useState<LiveHudState | null>(null);
  const [paused, setPaused] = useState(false);
  const [showShop, setShowShop] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement));
  const [activeChallenge, setActiveChallenge] = useState<ActiveMathChallenge | null>(null);
  const [matchNonce, setMatchNonce] = useState(0);

  const answerLogsRef = useRef<MathAnswerLog[]>([]);
  const maxComboRef = useRef(0);
  const currentComboRef = useRef(0);
  const usedQuestionIdsRef = useRef<Set<string>>(new Set());

  const heroDef = useMemo(() => getHeroById(profile.selectedHeroId), [profile.selectedHeroId]);

  const pickQuestion = useCallback((): MathQuestion => {
    let pool =
      profile.selectedTopic === 'Semua Materi'
        ? questions
        : questions.filter((q) => q.category === profile.selectedTopic);
    if (pool.length === 0) pool = questions;

    let unused = pool.filter((q) => !usedQuestionIdsRef.current.has(q.id));
    if (unused.length === 0) {
      usedQuestionIdsRef.current.clear();
      unused = pool;
    }

    const diffMatched = unused.filter((q) => q.difficulty === settings.difficulty);
    const finalPool = diffMatched.length > 0 ? diffMatched : unused;
    const chosen = finalPool[Math.floor(Math.random() * finalPool.length)];
    usedQuestionIdsRef.current.add(chosen.id);
    return chosen;
  }, [profile.selectedTopic, questions, settings.difficulty]);

  const pickQuestionRef = useRef(pickQuestion);
  pickQuestionRef.current = pickQuestion;

  const onMatchFinishedRef = useRef(onMatchFinished);
  onMatchFinishedRef.current = onMatchFinished;

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    answerLogsRef.current = [];
    maxComboRef.current = 0;
    currentComboRef.current = 0;
    usedQuestionIdsRef.current.clear();
    setPaused(false);
    setShowShop(false);
    setActiveChallenge(null);

    soundEngine.startMusic('battle');

    const engine = new ArenaEngine(
      mount,
      profile.selectedHeroId,
      settings,
      {
        onHudUpdate: (nextHud) => setHud(nextHud),
        onTriggerMathChallenge: (skillIndex, skillName, isUltimate, reason) => {
          const question = pickQuestionRef.current();
          setShowShop(false);
          setActiveChallenge({
            question,
            skillIndex,
            skillName,
            isUltimate,
            challengeReason: reason,
            startedAtMs: Date.now(),
          });
        },
        onMatchEnd: (winner: TeamSide, stats) => {
          if (winner === 'blue') soundEngine.playVictory();
          else soundEngine.playDefeat();
          onMatchFinishedRef.current({
            result: winner === 'blue' ? 'Menang' : 'Kalah',
            durationSec: stats.durationSec,
            kills: stats.kills,
            deaths: stats.deaths,
            assists: stats.assists,
            answerLogs: [...answerLogsRef.current],
            maxCombo: maxComboRef.current,
          });
        },
      },
      profile.selectedBattleSpell || 'flicker'
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [profile.selectedHeroId, profile.selectedBattleSpell, matchNonce]);

  useEffect(() => {
    engineRef.current?.updateSettings(settings);
  }, [settings]);

  useEffect(() => {
    engineRef.current?.setPaused(paused || showSettings);
  }, [paused, showSettings]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (activeChallenge) return;
      if (e.code === 'KeyB') {
        setShowShop((s) => !s);
        soundEngine.playClick();
      } else if (e.code === 'Escape') {
        if (showShop) setShowShop(false);
        else if (showSettings) setShowSettings(false);
        else setPaused((p) => !p);
        soundEngine.playClick();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeChallenge, showShop, showSettings]);

  const toggleFullscreen = async () => {
    soundEngine.playClick();
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
        const orientation = window.screen.orientation as unknown as { lock?: (mode: string) => Promise<void> };
        await orientation?.lock?.('landscape').catch(() => undefined);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Ignore browser fullscreen restriction
    }
  };

  const handleCycleTargetPriority = () => {
    soundEngine.playClick();
    const current = settings.targetPriority || 'heroFirst';
    const next = PRIORITY_CYCLE[(PRIORITY_CYCLE.indexOf(current) + 1) % PRIORITY_CYCLE.length];
    onUpdateSettings({ ...settings, targetPriority: next });
    engineRef.current?.setTargetPriority(next);
  };

  const handleResolveMath = (selectedIndex: number, isCorrect: boolean, responseTimeSec: number) => {
    if (!activeChallenge) return;
    const q = activeChallenge.question;
    answerLogsRef.current.push({
      questionId: q.id,
      category: q.category,
      questionText: q.question,
      selectedOption: q.options[selectedIndex],
      correctOption: q.options[q.correctIndex],
      isCorrect,
      responseTimeSec: Math.round(responseTimeSec * 10) / 10,
      skillTriggered: activeChallenge.skillName,
    });

    if (isCorrect) {
      currentComboRef.current += 1;
      maxComboRef.current = Math.max(maxComboRef.current, currentComboRef.current);
    } else {
      currentComboRef.current = 0;
    }

    setActiveChallenge(null);
    engineRef.current?.resolveMathChallenge(isCorrect, responseTimeSec);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const skill0 = hud?.skills[0];
  const skill1 = hud?.skills[1];
  const skill2 = hud?.skills[2];

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950 select-none">
      {/* Dedicated WebGL Mount */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* Projected 3D Unit Overhead Health Bars */}
      {hud && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {hud.unitLabels.map((u) => {
            const hpPct = Math.max(0, Math.min(100, (u.hp / u.maxHp) * 100));
            if (u.kind === 'minion') {
              return (
                <div
                  key={u.id}
                  style={{ transform: `translate(${u.screenX - 18}px, ${u.screenY}px)` }}
                  className="absolute top-0 left-0 w-9 h-1.5 bg-slate-950/90 border border-black/80 rounded-sm overflow-hidden"
                >
                  <div
                    className={`h-full ${u.team === 'blue' ? 'bg-sky-400' : 'bg-rose-500'}`}
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
              );
            }

            const widthClass =
              u.kind === 'base'
                ? 'w-28'
                : u.kind === 'tower' || u.kind === 'lord'
                ? 'w-24'
                : 'w-20';
            const barColor = u.isPlayer
              ? 'bg-emerald-400'
              : u.team === 'blue'
              ? 'bg-sky-400'
              : u.team === 'red'
              ? 'bg-rose-500'
              : 'bg-amber-400';

            return (
              <div
                key={u.id}
                style={{
                  transform: `translate(${u.screenX - (u.kind === 'base' ? 56 : 42)}px, ${u.screenY}px)`,
                }}
                className={`absolute top-0 left-0 ${widthClass} flex flex-col items-center`}
              >
                <div className="flex items-center gap-1 text-[10px] font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] whitespace-nowrap">
                  {u.level !== undefined && (
                    <span className="px-1 rounded bg-slate-950/90 border border-white/20 font-mono-num text-[9px] text-amber-300">
                      {u.level}
                    </span>
                  )}
                  <span>{u.name}</span>
                  {u.isShielded && <Shield className="w-2.5 h-2.5 text-sky-300" />}
                  {u.isStunned && <Zap className="w-2.5 h-2.5 text-amber-300" />}
                </div>
                <div className="w-full h-2 bg-slate-950/90 border border-black/80 rounded-sm overflow-hidden mt-0.5 relative">
                  <div className={`h-full ${barColor}`} style={{ width: `${hpPct}%` }} />
                </div>
                {u.mana !== undefined && u.maxMana && (
                  <div className="w-full h-1 bg-slate-950/90 rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-blue-400"
                      style={{
                        width: `${Math.max(0, Math.min(100, (u.mana / u.maxMana) * 100))}%`,
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}

          {hud.damagePopups.map((p) => (
            <div
              key={p.id}
              style={{
                transform: `translate(${p.screenX}px, ${p.screenY}px) translateX(-50%)`,
                color: p.color,
                opacity: Math.max(0, 1 - p.age / 1.15),
              }}
              className="absolute top-0 left-0 font-display font-extrabold text-xs sm:text-sm drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)] whitespace-nowrap"
            >
              {p.text}
            </div>
          ))}
        </div>
      )}

      {/* TOP-LEFT MOBA MINIMAP + SHOP, MATH QUEST & OBJECTIVES */}
      {hud && (
        <div className="absolute top-2.5 left-2.5 z-20 flex items-start gap-2">
          <div className="relative w-24 h-24 sm:w-32 sm:h-32 md:w-36 md:h-36 rounded-xl bg-slate-950/88 border-2 border-slate-700/85 overflow-hidden shadow-xl shrink-0">
            <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full opacity-55">
              <polyline points="8,92 8,8 92,8" fill="none" stroke="#64748b" strokeWidth="4" />
              <polyline points="8,92 92,92 92,8" fill="none" stroke="#64748b" strokeWidth="4" />
              <line x1="8" y1="92" x2="92" y2="8" stroke="#64748b" strokeWidth="4.5" />
              <line x1="8" y1="8" x2="92" y2="92" stroke="#0284c7" strokeWidth="5.5" opacity="0.7" />
            </svg>

            {hud.minimapUnits.map((m) => {
              let cls = 'w-1.5 h-1.5 bg-slate-300';
              if (m.kind === 'player') cls = 'w-2.5 h-2.5 bg-amber-400 border border-white z-20';
              else if (m.kind === 'ally') cls = 'w-2 h-2 bg-sky-400 z-10';
              else if (m.kind === 'enemy') cls = 'w-2 h-2 bg-rose-500 z-10';
              else if (m.kind === 'tower-blue') cls = 'w-1.5 h-1.5 bg-sky-300 rounded-none';
              else if (m.kind === 'tower-red') cls = 'w-1.5 h-1.5 bg-rose-400 rounded-none';
              else if (m.kind === 'base-blue') cls = 'w-2.5 h-2.5 bg-sky-500 border border-white rounded-sm';
              else if (m.kind === 'base-red') cls = 'w-2.5 h-2.5 bg-rose-600 border border-white rounded-sm';
              else if (m.kind === 'turtle') cls = 'w-2.5 h-2.5 bg-emerald-400 border border-white z-10';
              else if (m.kind === 'lord') cls = 'w-2.5 h-2.5 bg-purple-400 border border-amber-300 z-10';
              else if (m.kind === 'jungle') cls = 'w-1.5 h-1.5 bg-purple-300/80';
              else if (m.kind === 'minion-blue') cls = 'w-1 h-1 bg-sky-300/80';
              else if (m.kind === 'minion-red') cls = 'w-1 h-1 bg-rose-300/80';

              return (
                <div
                  key={m.id}
                  style={{ left: `${m.x * 100}%`, top: `${m.y * 100}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${cls}`}
                />
              );
            })}
          </div>

          {/* Shop, Math Quest & Objective Strip */}
          <div className="flex flex-col gap-1">
            <button
              onClick={() => {
                soundEngine.playClick();
                setShowShop(true);
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950/90 hover:bg-slate-800 border border-amber-400/60 text-amber-300 shadow-lg cursor-pointer"
              title="Buka Toko Item (B)"
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <div className="text-left leading-none">
                <div className="font-mono-num text-xs font-extrabold text-amber-400">
                  {hud.playerGold}G
                </div>
                <div className="text-[9px] text-slate-300">Shop (B)</div>
              </div>
            </button>

            <div className="flex items-center gap-1">
              <div className="px-2 py-1 rounded-lg bg-slate-950/85 border border-slate-800 font-mono-num text-[10px] text-slate-300">
                Soal: <strong className="text-sky-300">{hud.questionsAnswered}/{hud.maxQuestionsPerMatch}</strong>
              </div>
              {hud.mathQuestReady && (
                <button
                  onClick={() => engineRef.current?.startMathQuest()}
                  className="px-2 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-[10px] flex items-center gap-1 shadow-md cursor-pointer"
                  title="Jawab Misi Matematika untuk Bonus Gold, XP & Buff"
                >
                  <Calculator className="w-3 h-3" />
                  <span>Misi</span>
                </button>
              )}
            </div>

            <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-950/80 border border-slate-800 font-mono-num text-[9px] text-slate-300">
              <span>Wave {hud.nextWaveInSec}d</span>
              <span>·</span>
              <span className="text-emerald-300">Turtle: {hud.turtleStatus}</span>
              <span>·</span>
              <span className="text-purple-300">Lord: {hud.lordStatus}</span>
            </div>
          </div>
        </div>
      )}

      {/* TOP-CENTER COMPACT MOBA SCOREBOARD */}
      {hud && (
        <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 sm:gap-3 bg-slate-950/88 border border-slate-700/80 rounded-xl px-2.5 sm:px-4 py-1.5 shadow-xl">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="text-right hidden sm:block">
              <div className="text-[9px] text-sky-300 font-semibold">
                T:{hud.blueTowersAlive}/9
              </div>
              <div className="w-16 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-0.5">
                <div
                  className="h-full bg-sky-400"
                  style={{ width: `${(hud.blueBaseHp / hud.blueBaseMaxHp) * 100}%` }}
                />
              </div>
            </div>
            <span className="font-mono-num text-base sm:text-xl font-extrabold text-sky-400">
              {hud.blueKills}
            </span>
          </div>

          <div className="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-800 text-center">
            <div className="font-mono-num text-[11px] sm:text-xs font-bold text-white leading-tight">
              {formatTimer(hud.matchTimeSec)}
            </div>
            <div className="font-mono-num text-[9px] text-amber-300 leading-tight">
              {hud.playerKills}/{hud.playerDeaths}/{hud.playerAssists}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="font-mono-num text-base sm:text-xl font-extrabold text-rose-400">
              {hud.redKills}
            </span>
            <div className="text-left hidden sm:block">
              <div className="text-[9px] text-rose-300 font-semibold">
                T:{hud.redTowersAlive}/9
              </div>
              <div className="w-16 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-0.5">
                <div
                  className="h-full bg-rose-500"
                  style={{ width: `${(hud.redBaseHp / hud.redBaseMaxHp) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TOP-RIGHT TARGET PRIORITY, FULLSCREEN & PAUSE */}
      <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1.5">
        {hud && (
          <button
            onClick={handleCycleTargetPriority}
            className="flex items-center gap-1 px-2 py-2 rounded-xl bg-slate-950/88 hover:bg-slate-800 border border-slate-700 text-[10px] font-semibold text-emerald-300 shadow-lg cursor-pointer"
            title="Ganti Prioritas Target Serangan"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{PRIORITY_LABEL[hud.targetPriority]}</span>
          </button>
        )}

        <button
          onClick={toggleFullscreen}
          className="p-2 rounded-xl bg-slate-950/88 hover:bg-slate-800 border border-slate-700 text-slate-300 shadow-lg cursor-pointer"
          title="Layar Penuh"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>

        <button
          onClick={() => {
            soundEngine.playClick();
            setPaused(true);
          }}
          className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-slate-950/88 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-100 shadow-lg cursor-pointer"
        >
          <Pause className="w-4 h-4 text-amber-400" />
          <span className="hidden md:inline">Jeda (Esc)</span>
        </button>
      </div>

      {/* KILL FEED / EVENT BANNER */}
      {hud?.killFeedText && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1 rounded-lg bg-slate-950/90 border border-amber-400/50 text-xs font-display font-bold text-amber-300 shadow-lg pointer-events-none">
          {hud.killFeedText}
        </div>
      )}

      {/* RESPAWN & RECALL OVERLAYS */}
      {hud && !hud.playerAlive && (
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 z-20 px-5 py-3 rounded-2xl bg-slate-950/90 border border-rose-500/60 text-center shadow-2xl pointer-events-none">
          <p className="font-display font-bold text-base text-rose-400">Hero Gugur</p>
          <p className="font-mono-num text-xs text-white mt-0.5">
            Bangkit dalam {hud.respawnRemainingSec} detik...
          </p>
        </div>
      )}

      {hud?.isRecalling && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-20 w-48 bg-slate-950/90 border border-sky-400/60 rounded-xl p-2 text-center pointer-events-none">
          <div className="text-[11px] font-semibold text-sky-300">Kembali ke Markas...</div>
          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
            <div className="h-full bg-sky-400" style={{ width: `${hud.recallProgress * 100}%` }} />
          </div>
        </div>
      )}

      {/* BOTTOM-LEFT MOBA VIRTUAL JOYSTICK */}
      <div className="absolute bottom-3 left-3 sm:bottom-5 sm:left-5 z-20 flex flex-col items-center gap-1">
        <VirtualJoystick
          onChange={(x, y) => {
            engineRef.current?.setJoystick(x, y);
          }}
        />
      </div>

      {/* BOTTOM-CENTER COMPACT MOBA HERO STATUS PLATE + ACTIVE BUFFS */}
      {hud && (
        <div className="hidden sm:flex flex-col items-center gap-1 absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 w-[250px] md:w-[350px]">
          {hud.activeBuffs.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-1">
              {hud.activeBuffs.map((b) => (
                <span
                  key={b.id}
                  className="px-1.5 py-0.5 rounded bg-slate-950/90 border border-slate-700 text-[9px] font-mono-num text-amber-300"
                >
                  {b.label} {b.remainingSec > 0 ? `${b.remainingSec}d` : ''}
                </span>
              ))}
            </div>
          )}

          <div className="w-full flex items-center gap-2.5 bg-slate-950/90 border border-slate-700/80 rounded-xl px-3 py-2 shadow-xl">
            <HeroAvatar hero={heroDef} size="sm" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-[11px] mb-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-display font-bold text-white truncate">{hud.playerName}</span>
                  <span className="font-mono-num text-amber-300 font-bold">Lv.{hud.playerLevel}</span>
                  {hud.skillPoints > 0 && (
                    <span className="font-mono-num text-[9px] text-emerald-300 font-bold">
                      +{hud.skillPoints}SP
                    </span>
                  )}
                  {hud.inBush && <EyeOff className="w-3 h-3 text-emerald-300 shrink-0" />}
                </div>
                {hud.mathCombo > 0 && (
                  <span className="font-mono-num text-amber-300 font-bold text-[10px]">
                    {hud.mathCombo}x
                  </span>
                )}
              </div>

              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden relative">
                <div
                  className="h-full bg-emerald-500 transition-all duration-100"
                  style={{ width: `${(hud.playerHp / hud.playerMaxHp) * 100}%` }}
                />
                <span className="absolute inset-0 flex items-center justify-center font-mono-num text-[8px] font-bold text-white">
                  {hud.playerHp}/{hud.playerMaxHp}
                  {hud.playerShield > 0 ? ` (+${hud.playerShield})` : ''}
                </span>
              </div>
              <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden mt-0.5">
                <div
                  className="h-full bg-sky-400 transition-all duration-100"
                  style={{ width: `${(hud.playerMana / hud.playerMaxMana) * 100}%` }}
                />
              </div>

              <div className="flex items-center justify-between mt-1 gap-1">
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 6 }).map((_, idx) => {
                    const itemId = hud.ownedItemIds[idx];
                    const item = SHOP_ITEMS.find((i) => i.id === itemId);
                    return (
                      <div
                        key={idx}
                        title={item ? item.name : 'Kosong'}
                        className="w-4 h-4 rounded border border-slate-700 bg-slate-900 flex items-center justify-center text-[8px] font-bold"
                        style={{
                          borderColor: item ? item.color : undefined,
                          color: item ? item.color : '#475569',
                        }}
                      >
                        {item ? item.name.slice(0, 1) : '·'}
                      </div>
                    );
                  })}
                </div>
                <span className="hidden md:inline font-mono-num text-[9px] text-slate-400">
                  ATK {hud.playerAttack} · DEF {hud.playerDefense} · CRT {hud.playerCritChance}%
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM-RIGHT AUTHENTIC MOBA RADIAL ARC SKILL CLUSTER */}
      {hud && (
        <div className="absolute bottom-3 right-3 sm:bottom-5 sm:right-5 z-20 w-[265px] h-[195px] sm:w-[295px] sm:h-[215px] pointer-events-none">
          <div className="relative w-full h-full pointer-events-auto">
            {/* Utility Row: Recall (T), Regen (G), Battle Spell (F), Active Item (C) */}
            <button
              onPointerDown={(e) => {
                e.stopPropagation();
                engineRef.current?.startRecall();
              }}
              className="absolute bottom-1 right-52 sm:right-58 w-9 h-9 rounded-full bg-slate-900/90 hover:bg-slate-800 border border-sky-400/70 flex flex-col items-center justify-center text-[8px] font-bold text-sky-300 shadow-lg cursor-pointer touch-none"
              title="Recall ke Markas (T)"
            >
              <span>REC</span>
            </button>

            <button
              onPointerDown={(e) => {
                e.stopPropagation();
                engineRef.current?.triggerRegen();
              }}
              disabled={hud.regenCooldown > 0 || !hud.playerAlive}
              className={`absolute bottom-1 right-41 sm:right-46 w-9 h-9 rounded-full bg-slate-900/90 hover:bg-slate-800 border border-emerald-400/70 flex flex-col items-center justify-center text-[8px] font-bold text-emerald-300 shadow-lg cursor-pointer touch-none ${
                hud.regenCooldown > 0 ? 'opacity-55' : ''
              }`}
              title="Regen HP & Mana (G)"
            >
              <Heart className="w-3.5 h-3.5" />
              {hud.regenCooldown > 0 && (
                <span className="absolute inset-0 rounded-full bg-slate-950/85 flex items-center justify-center font-mono-num text-[10px] text-white">
                  {Math.ceil(hud.regenCooldown)}
                </span>
              )}
            </button>

            <button
              onPointerDown={(e) => {
                e.stopPropagation();
                engineRef.current?.triggerBattleSpell();
              }}
              disabled={hud.battleSpellCooldown > 0 || !hud.playerAlive}
              className={`absolute bottom-12 right-44 sm:bottom-13 sm:right-49 w-10 h-10 rounded-full bg-slate-900/95 hover:bg-slate-800 border border-amber-400/80 flex flex-col items-center justify-center text-[8px] font-bold text-amber-300 shadow-lg cursor-pointer touch-none ${
                hud.battleSpellCooldown > 0 ? 'opacity-55' : ''
              }`}
              title={`Battle Spell ${hud.battleSpellId.toUpperCase()} (F)`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>{SPELL_LABELS[hud.battleSpellId]}</span>
              {hud.battleSpellCooldown > 0 && (
                <span className="absolute inset-0 rounded-full bg-slate-950/85 flex items-center justify-center font-mono-num text-[10px] text-white">
                  {Math.ceil(hud.battleSpellCooldown)}
                </span>
              )}
            </button>

            {hud.activeItemName && (
              <button
                onPointerDown={(e) => {
                  e.stopPropagation();
                  engineRef.current?.triggerActiveItem();
                }}
                disabled={hud.activeItemCooldown > 0 || !hud.playerAlive}
                className={`absolute bottom-24 right-38 sm:bottom-26 sm:right-42 w-10 h-10 rounded-full bg-slate-900/95 hover:bg-slate-800 border border-purple-400/80 flex flex-col items-center justify-center text-[8px] font-bold text-purple-300 shadow-lg cursor-pointer touch-none ${
                  hud.activeItemCooldown > 0 ? 'opacity-55' : ''
                }`}
                title={`Item Aktif: ${hud.activeItemName} (C)`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>ACT</span>
                {hud.activeItemCooldown > 0 && (
                  <span className="absolute inset-0 rounded-full bg-slate-950/85 flex items-center justify-center font-mono-num text-[10px] text-white">
                    {Math.ceil(hud.activeItemCooldown)}
                  </span>
                )}
              </button>
            )}

            {/* Draggable Manual-Aim Skill 1 (Q), Skill 2 (E), Ultimate (R) + Upgrade (+) */}
            {skill0 && (
              <SkillAimButton
                skill={skill0}
                skillIndex={0}
                posClass="bottom-1 right-22 sm:right-24"
                playerAlive={hud.playerAlive}
                onAimChange={(idx, dx, dy, act) => engineRef.current?.setSkillAim(idx, dx, dy, act)}
                onCast={(idx, dir) => engineRef.current?.requestPlayerSkill(idx, dir)}
                onUpgrade={(idx) => engineRef.current?.upgradeSkill(idx)}
              />
            )}
            {skill1 && (
              <SkillAimButton
                skill={skill1}
                skillIndex={1}
                posClass="bottom-16 right-16 sm:bottom-18 sm:right-18"
                playerAlive={hud.playerAlive}
                onAimChange={(idx, dx, dy, act) => engineRef.current?.setSkillAim(idx, dx, dy, act)}
                onCast={(idx, dir) => engineRef.current?.requestPlayerSkill(idx, dir)}
                onUpgrade={(idx) => engineRef.current?.upgradeSkill(idx)}
              />
            )}
            {skill2 && (
              <SkillAimButton
                skill={skill2}
                skillIndex={2}
                posClass="bottom-24 right-1 sm:bottom-26 sm:right-2"
                playerAlive={hud.playerAlive}
                onAimChange={(idx, dx, dy, act) => engineRef.current?.setSkillAim(idx, dx, dy, act)}
                onCast={(idx, dir) => engineRef.current?.requestPlayerSkill(idx, dir)}
                onUpgrade={(idx) => engineRef.current?.upgradeSkill(idx)}
              />
            )}

            {/* Primary Large Basic Attack Button */}
            <button
              onPointerDown={(e) => {
                e.stopPropagation();
                engineRef.current?.triggerPlayerBasicAttack();
              }}
              className="absolute bottom-0 right-0 w-18 h-18 sm:w-20 sm:h-20 rounded-full bg-rose-600 hover:bg-rose-500 active:scale-95 border-4 border-amber-300 flex flex-col items-center justify-center text-white shadow-2xl cursor-pointer touch-none"
              title="Basic Attack (Spasi)"
            >
              <Swords className="w-6 h-6 sm:w-7 sm:h-7" />
              <span className="font-display font-bold text-[9px] sm:text-[10px] mt-0.5">SERANG</span>
            </button>
          </div>
        </div>
      )}

      {/* MATH CHALLENGE MODAL */}
      {activeChallenge && hud && (
        <MathChallengeOverlay
          challenge={activeChallenge}
          mathCombo={hud.mathCombo}
          onResolve={handleResolveMath}
        />
      )}

      {/* ITEM SHOP MODAL */}
      {showShop && hud && (
        <ItemShopModal
          gold={hud.playerGold}
          ownedItemIds={hud.ownedItemIds}
          onBuyItem={(itemId) => engineRef.current?.buyItem(itemId)}
          onSellItem={(slotIdx) => engineRef.current?.sellItem(slotIdx)}
          onClose={() => setShowShop(false)}
        />
      )}

      {/* PAUSE MODAL */}
      {paused && !showSettings && (
        <div className="fixed inset-0 z-40 bg-slate-950/85 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl p-5 flex flex-col gap-2.5 shadow-2xl">
            <h2 className="font-display text-lg font-bold text-white text-center">
              Pertandingan Dijeda
            </h2>
            <p className="text-xs text-slate-400 text-center mb-1">
              {profile.name} · {profile.selectedTopic}
            </p>

            <button
              onClick={() => {
                soundEngine.playClick();
                setPaused(false);
              }}
              className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm cursor-pointer"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              Lanjutkan Pertandingan
            </button>

            <button
              onClick={() => {
                soundEngine.playClick();
                setShowSettings(true);
              }}
              className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-semibold cursor-pointer"
            >
              <Settings className="w-4 h-4" />
              Pengaturan Audio & Grafis
            </button>

            <button
              onClick={() => {
                soundEngine.playClick();
                setMatchNonce((n) => n + 1);
              }}
              className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 text-sm font-semibold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Mulai Ulang Pertandingan
            </button>

            <button
              onClick={() => {
                soundEngine.playClick();
                onExitToMenu();
              }}
              className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-800 text-rose-200 text-sm font-semibold cursor-pointer"
            >
              <Home className="w-4 h-4" />
              Keluar ke Menu Utama
            </button>
          </div>
        </div>
      )}

      {/* IN-GAME SETTINGS MODAL */}
      {showSettings && (
        <SettingsModal
          settings={settings}
          onUpdateSettings={onUpdateSettings}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
};
