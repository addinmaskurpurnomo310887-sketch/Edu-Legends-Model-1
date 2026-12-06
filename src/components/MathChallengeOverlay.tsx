import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Sparkles, XCircle } from 'lucide-react';
import { ActiveMathChallenge } from '../types/game';

interface MathChallengeOverlayProps {
  challenge: ActiveMathChallenge;
  mathCombo: number;
  onResolve: (selectedIndex: number, isCorrect: boolean, responseTimeSec: number) => void;
}

export const MathChallengeOverlay: React.FC<MathChallengeOverlayProps> = ({
  challenge,
  mathCombo,
  onResolve,
}) => {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);

  useEffect(() => {
    setElapsedSec(0);
    setPickedIndex(null);
    const id = window.setInterval(() => {
      setElapsedSec((Date.now() - challenge.startedAtMs) / 1000);
    }, 100);
    return () => window.clearInterval(id);
  }, [challenge]);

  const handleSelect = (idx: number) => {
    if (pickedIndex !== null) return;
    setPickedIndex(idx);
    const responseSec = Math.max(0.5, (Date.now() - challenge.startedAtMs) / 1000);
    const isCorrect = idx === challenge.question.correctIndex;

    window.setTimeout(() => {
      onResolve(idx, isCorrect, responseSec);
    }, isCorrect ? 650 : 1250);
  };

  const fastProgress = Math.max(0, Math.min(100, ((6 - elapsedSec) / 6) * 100));
  const q = challenge.question;
  const answered = pickedIndex !== null;
  const isRight = pickedIndex === q.correctIndex;

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/80 flex items-center justify-center p-2.5 sm:p-5">
      <div className="w-full max-w-2xl max-h-[94vh] overflow-y-auto bg-slate-900 border-2 border-amber-400/75 rounded-2xl p-3.5 sm:p-5 shadow-2xl flex flex-col gap-2.5 sm:gap-3.5">
        {/* Top Context */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400 shrink-0" />
            <div>
              <span className="text-xs text-amber-300 font-semibold block">
                {challenge.challengeReason === 'objective'
                  ? 'BONUS OBJEKTIF ARENA'
                  : challenge.challengeReason === 'quest'
                  ? 'MISI MATEMATIKA'
                  : challenge.isUltimate
                  ? 'TANTANGAN ULTIMATE'
                  : 'AKTIVASI SKILL'}
                : {challenge.skillName}
              </span>
              <span className="text-[11px] text-slate-400">
                {q.category} · Combo: {mathCombo}x
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 font-mono-num text-xs">
            <Clock className="w-3.5 h-3.5 text-sky-400" />
            <span className={elapsedSec <= 6 ? 'text-emerald-400 font-bold' : 'text-slate-300'}>
              {elapsedSec.toFixed(1)}d {elapsedSec <= 6 ? '(Bonus Cepat!)' : ''}
            </span>
          </div>
        </div>

        {/* Fast Answer Bonus Bar */}
        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden shrink-0">
          <div
            className="h-full bg-emerald-400 transition-all duration-100"
            style={{ width: `${fastProgress}%` }}
          />
        </div>

        {/* Question */}
        <div className="p-3 sm:p-4 rounded-xl bg-slate-950 border border-slate-800">
          <p className="text-sm sm:text-base font-semibold text-white leading-snug sm:leading-relaxed">
            {q.question}
          </p>
        </div>

        {/* Options A, B, C, D - always 2x2 grid in landscape */}
        <div className="grid grid-cols-2 gap-2 sm:gap-3">
          {q.options.map((opt, idx) => {
            const letter = String.fromCharCode(65 + idx);
            let styleClass =
              'bg-slate-950/90 border-slate-700 hover:border-amber-400 hover:bg-slate-800 text-slate-100';

            if (answered) {
              if (idx === q.correctIndex) {
                styleClass = 'bg-emerald-500/20 border-emerald-400 text-emerald-200';
              } else if (idx === pickedIndex) {
                styleClass = 'bg-rose-500/20 border-rose-400 text-rose-200';
              } else {
                styleClass = 'bg-slate-950/40 border-slate-800 text-slate-500';
              }
            }

            return (
              <button
                key={idx}
                disabled={answered}
                onClick={() => handleSelect(idx)}
                className={`flex items-center gap-2.5 px-3 py-2.5 sm:px-4 sm:py-3 rounded-xl border-2 text-left transition-all cursor-pointer ${styleClass}`}
              >
                <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center font-mono-num font-bold text-xs shrink-0">
                  {letter}
                </span>
                <span className="text-xs sm:text-sm font-medium leading-tight">{opt}</span>
              </button>
            );
          })}
        </div>

        {/* Immediate Feedback */}
        {answered && (
          <div
            className={`p-2.5 sm:p-3 rounded-xl border flex items-start gap-2 text-xs ${
              isRight
                ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-200'
                : 'bg-rose-500/15 border-rose-500/50 text-rose-200'
            }`}
          >
            {isRight ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="font-bold">
                {isRight
                  ? 'Benar! Skill meluncur dengan kekuatan penuh!'
                  : `Kurang tepat. Jawaban benar: ${String.fromCharCode(65 + q.correctIndex)}. ${q.options[q.correctIndex]}`}
              </p>
              <p className="mt-0.5 opacity-90">{q.explanation}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
