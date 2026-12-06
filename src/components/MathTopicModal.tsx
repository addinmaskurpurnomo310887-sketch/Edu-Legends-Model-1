import React from 'react';
import { BookOpen, Check, Play, X } from 'lucide-react';
import { soundEngine } from '../services/audio';
import { ActiveMathTopic, MATH_CATEGORIES, MathQuestion } from '../types/game';

interface MathTopicModalProps {
  selectedTopic: ActiveMathTopic;
  questions: MathQuestion[];
  onSelectTopic: (topic: ActiveMathTopic) => void;
  onStartMatch: () => void;
  onClose: () => void;
}

export const MathTopicModal: React.FC<MathTopicModalProps> = ({
  selectedTopic,
  questions,
  onSelectTopic,
  onStartMatch,
  onClose,
}) => {
  const allTopics: ActiveMathTopic[] = ['Semua Materi', ...MATH_CATEGORIES];

  const previewQuestions =
    selectedTopic === 'Semua Materi'
      ? questions.slice(0, 3)
      : questions.filter((q) => q.category === selectedTopic).slice(0, 3);

  const countFor = (t: ActiveMathTopic) =>
    t === 'Semua Materi' ? questions.length : questions.filter((q) => q.category === t).length;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-4xl max-h-[90vh] bg-slate-900 border border-slate-700/80 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h2 className="font-display text-xl font-bold text-white">Pilih Materi Matematika Kelas 5 SD</h2>
            <p className="text-xs text-slate-400">Soal muncul saat menggunakan Skill dan Ultimate di arena</p>
          </div>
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

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5 content-start">
            {allTopics.map((topic) => {
              const active = selectedTopic === topic;
              return (
                <button
                  key={topic}
                  onClick={() => {
                    soundEngine.playClick();
                    onSelectTopic(topic);
                  }}
                  className={`flex items-center justify-between gap-2 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-sky-500/15 border-sky-400 text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-sm truncate">{topic}</div>
                    <div className="text-xs text-slate-400 font-mono-num">{countFor(topic)} soal</div>
                  </div>
                  {active && <Check className="w-4 h-4 text-sky-400 shrink-0" />}
                </button>
              );
            })}
          </div>

          <div className="md:col-span-5 flex flex-col gap-3 bg-slate-950/60 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
              <BookOpen className="w-4 h-4" />
              <span>Contoh Soal: {selectedTopic}</span>
            </div>
            <div className="flex flex-col gap-2.5">
              {previewQuestions.map((q) => (
                <div key={q.id} className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-xs">
                  <p className="text-slate-100 font-medium leading-relaxed">{q.question}</p>
                  <p className="text-emerald-400 mt-1.5 font-mono-num">
                    Kunci: {String.fromCharCode(65 + q.correctIndex)}. {q.options[q.correctIndex]}
                  </p>
                </div>
              ))}
              {previewQuestions.length === 0 && (
                <p className="text-xs text-slate-400">Belum ada soal pada kategori ini.</p>
              )}
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-800 flex items-center justify-end gap-3">
          <button
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-slate-200 cursor-pointer"
          >
            Simpan
          </button>
          <button
            onClick={() => {
              soundEngine.playClick();
              onStartMatch();
            }}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm cursor-pointer"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            Mulai Pertandingan
          </button>
        </div>
      </div>
    </div>
  );
};
