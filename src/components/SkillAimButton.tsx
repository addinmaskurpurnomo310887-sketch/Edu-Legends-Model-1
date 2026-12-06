import React, { useRef, useState } from 'react';
import { Plus, Sparkles } from 'lucide-react';
import { SkillSlotState } from '../types/game';

interface SkillAimButtonProps {
  skill: SkillSlotState;
  skillIndex: 0 | 1 | 2;
  posClass: string;
  playerAlive: boolean;
  onAimChange: (skillIndex: 0 | 1 | 2, dx: number, dy: number, active: boolean) => void;
  onCast: (skillIndex: 0 | 1 | 2, manualDir?: { x: number; z: number; ratio?: number }) => void;
  onUpgrade: (skillIndex: 0 | 1 | 2) => void;
}

export const SkillAimButton: React.FC<SkillAimButtonProps> = ({
  skill,
  skillIndex,
  posClass,
  playerAlive,
  onAimChange,
  onCast,
  onUpgrade,
}) => {
  const btnRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const startRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number } | null>(null);

  const disabled = !skill.unlocked || skill.cooldownRemaining > 0 || !skill.canAfford || !playerAlive;
  const maxDrag = 46;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (disabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerIdRef.current = e.pointerId;
    startRef.current = { x: e.clientX, y: e.clientY };
    setDragOffset({ x: 0, y: 0 });
    onAimChange(skillIndex, 0, 0, true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    const rawDx = e.clientX - startRef.current.x;
    const rawDy = e.clientY - startRef.current.y;
    const dist = Math.hypot(rawDx, rawDy);
    const clamped = Math.min(dist, maxDrag);
    const angle = Math.atan2(rawDy, rawDx);
    const ox = dist > 1 ? Math.cos(angle) * clamped : 0;
    const oy = dist > 1 ? Math.sin(angle) * clamped : 0;
    setDragOffset({ x: ox, y: oy });

    const normX = ox / maxDrag;
    const normZ = oy / maxDrag;
    onAimChange(skillIndex, normX, normZ, true);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    pointerIdRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const rawDx = e.clientX - startRef.current.x;
    const rawDy = e.clientY - startRef.current.y;
    const dist = Math.hypot(rawDx, rawDy);
    setDragOffset(null);
    onAimChange(skillIndex, 0, 0, false);

    if (dist > 10) {
      const ratio = Math.min(1, Math.max(0.35, dist / maxDrag));
      onCast(skillIndex, { x: rawDx / dist, z: rawDy / dist, ratio });
    } else {
      onCast(skillIndex);
    }
  };

  return (
    <div className={`absolute ${posClass} flex flex-col items-center`}>
      {/* Skill Upgrade (+) Button */}
      {skill.canUpgrade && (
        <button
          onPointerDown={(e) => {
            e.stopPropagation();
            onUpgrade(skillIndex);
          }}
          className="mb-1 w-6 h-6 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 border border-white flex items-center justify-center shadow-lg cursor-pointer touch-none z-20"
          title={`Tingkatkan ${skill.name}`}
        >
          <Plus className="w-3.5 h-3.5 stroke-[3]" />
        </button>
      )}

      {/* Draggable Aim Pad */}
      <div
        ref={btnRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        title={`${skill.name} (${skill.keyHint}) - Seret untuk membidik`}
        className={`relative w-13 h-13 sm:w-15 sm:h-15 rounded-full border-2 flex flex-col items-center justify-center shadow-xl transition-transform cursor-pointer touch-none select-none ${
          skill.isUltimate
            ? 'border-amber-400 bg-slate-900/95'
            : 'border-sky-400/85 bg-slate-900/95'
        } ${disabled ? 'opacity-55' : 'hover:border-white active:scale-95'}`}
      >
        {dragOffset && (
          <div
            className="absolute w-10 h-10 rounded-full border-2 border-amber-300/80 bg-amber-400/20 pointer-events-none"
            style={{ transform: `translate(${dragOffset.x}px, ${dragOffset.y}px)` }}
          />
        )}

        {skill.isUltimate ? (
          <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400 pointer-events-none" />
        ) : (
          <span className="font-display font-extrabold text-xs sm:text-sm text-white pointer-events-none">
            {skill.keyHint}
          </span>
        )}
        <span className="text-[8px] sm:text-[9px] text-slate-300 leading-none mt-0.5 pointer-events-none">
          {skill.isUltimate ? 'ULT' : `S${skillIndex + 1}`}
        </span>

        {/* Rank dots */}
        <div className="flex gap-0.5 mt-0.5 pointer-events-none">
          {Array.from({ length: skill.maxLevel }).map((_, i) => (
            <span
              key={i}
              className={`w-1 h-1 rounded-full ${
                i < skill.level ? 'bg-amber-400' : 'bg-slate-700'
              }`}
            />
          ))}
        </div>

        {!skill.unlocked && (
          <div className="absolute inset-0 rounded-full bg-slate-950/85 flex items-center justify-center font-mono-num text-[10px] font-bold text-amber-300 pointer-events-none">
            Lv.4
          </div>
        )}
        {skill.unlocked && skill.cooldownRemaining > 0 && (
          <div className="absolute inset-0 rounded-full bg-slate-950/85 flex items-center justify-center font-mono-num text-xs sm:text-sm font-bold text-white pointer-events-none">
            {Math.ceil(skill.cooldownRemaining)}
          </div>
        )}
      </div>
    </div>
  );
};
