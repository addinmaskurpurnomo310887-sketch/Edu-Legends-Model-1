import React from 'react';
import { Award, Download, Home, RotateCcw, Trophy } from 'lucide-react';
import { soundEngine } from '../services/audio';
import { exportMatchHistoryCSV } from '../services/storage';
import { MatchRecord } from '../types/game';

interface MatchReportModalProps {
  record: MatchRecord;
  onPlayAgain: () => void;
  onBackToMenu: () => void;
}

export const MatchReportModal: React.FC<MatchReportModalProps> = ({
  record,
  onPlayAgain,
  onBackToMenu,
}) => {
  const isWin = record.result === 'Menang';
  const mins = Math.floor(record.durationSec / 60);
  const secs = record.durationSec % 60;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/92 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-3xl max-h-[92vh] bg-slate-900 border border-slate-700 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        {/* Banner */}
        <div
          className={`px-6 py-5 border-b border-slate-800 flex items-center justify-between ${
            isWin ? 'bg-emerald-950/50' : 'bg-rose-950/40'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                isWin ? 'bg-emerald-500 text-slate-950' : 'bg-rose-500 text-white'
              }`}
            >
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-extrabold text-white">
                {isWin ? 'KEMENANGAN TIM BIRU!' : 'PERTANDINGAN SELESAI'}
              </h2>
              <p className="text-xs text-slate-300">
                Laporan Pertandingan & Evaluasi Matematika Kelas 5 SD
              </p>
            </div>
          </div>

          <div className="text-right">
            <div className="text-xs text-slate-400">Nilai Matematika</div>
            <div className="font-mono-num text-3xl font-extrabold text-amber-400">
              {record.mathScore}
            </div>
          </div>
        </div>

        {/* Details */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
          {/* Student & Match Metadata */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-slate-400">Nama Siswa</div>
              <div className="font-semibold text-white mt-0.5 truncate">{record.studentName}</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-slate-400">Nomor Absen</div>
              <div className="font-mono-num font-semibold text-white mt-0.5">{record.absentNumber}</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-slate-400">Hero</div>
              <div className="font-semibold text-amber-300 mt-0.5">{record.heroName}</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-slate-400">Materi</div>
              <div className="font-semibold text-sky-300 mt-0.5 truncate">{record.topic}</div>
            </div>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 font-mono-num">
            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
              <div className="text-xs text-slate-400 font-sans">Total Soal Dijawab</div>
              <div className="text-xl font-bold text-white mt-1">{record.totalQuestions}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
              <div className="text-xs text-slate-400 font-sans">Benar / Salah</div>
              <div className="text-xl font-bold mt-1">
                <span className="text-emerald-400">{record.correctAnswers}</span>
                <span className="text-slate-500"> / </span>
                <span className="text-rose-400">{record.wrongAnswers}</span>
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
              <div className="text-xs text-slate-400 font-sans">Persentase Ketepatan</div>
              <div className="text-xl font-bold text-emerald-400 mt-1">{record.accuracyPercent}%</div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
              <div className="text-xs text-slate-400 font-sans">Durasi Permainan</div>
              <div className="text-xl font-bold text-white mt-1">
                {mins}m {secs < 10 ? `0${secs}` : secs}d
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
              <div className="text-xs text-slate-400 font-sans">Skor K / D / A</div>
              <div className="text-xl font-bold text-sky-300 mt-1">
                {record.kills} / {record.deaths} / {record.assists}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
              <div className="text-xs text-slate-400 font-sans">Combo Tertinggi</div>
              <div className="text-xl font-bold text-amber-400 mt-1">{record.maxCombo}x</div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center gap-3 text-xs text-slate-300">
            <Award className="w-5 h-5 text-amber-400 shrink-0" />
            <span>
              Nilai Matematika dihitung terpisah dari hasil menang/kalah menggunakan ketepatan ({record.accuracyPercent}%), jumlah soal ({record.totalQuestions}), konsistensi combo ({record.maxCombo}x), dan rata-rata waktu jawab ({record.avgResponseTimeSec}d).
            </span>
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="px-6 py-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => {
              soundEngine.playClick();
              exportMatchHistoryCSV([record]);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Unduh Laporan CSV
          </button>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                soundEngine.playClick();
                onBackToMenu();
              }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
            >
              <Home className="w-4 h-4" />
              Menu Utama
            </button>
            <button
              onClick={() => {
                soundEngine.playClick();
                onPlayAgain();
              }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Main Lagi
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
