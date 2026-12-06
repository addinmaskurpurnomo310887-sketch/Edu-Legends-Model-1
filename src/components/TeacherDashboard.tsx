import React, { useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { soundEngine } from '../services/audio';
import { exportMatchHistoryCSV } from '../services/storage';
import {
  ActiveMathTopic,
  Difficulty,
  GameSettings,
  MATH_CATEGORIES,
  MatchRecord,
  MathCategory,
  MathQuestion,
  StudentProfile,
} from '../types/game';

interface TeacherDashboardProps {
  profile: StudentProfile;
  settings: GameSettings;
  questions: MathQuestion[];
  history: MatchRecord[];
  onUpdateProfile: (p: StudentProfile) => void;
  onUpdateSettings: (s: GameSettings) => void;
  onUpdateQuestions: (q: MathQuestion[]) => void;
  onResetQuestions: () => void;
  onClearHistory: () => void;
  onClose: () => void;
}

type TabId = 'student' | 'bank' | 'history';

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
  profile,
  settings,
  questions,
  history,
  onUpdateProfile,
  onUpdateSettings,
  onUpdateQuestions,
  onResetQuestions,
  onClearHistory,
  onClose,
}) => {
  const [tab, setTab] = useState<TabId>('student');
  const [filterCategory, setFilterCategory] = useState<ActiveMathTopic>('Semua Materi');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingQuestion, setEditingQuestion] = useState<MathQuestion | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<MatchRecord | null>(null);

  // Form state for adding/editing question
  const [formCategory, setFormCategory] = useState<MathCategory>(MATH_CATEGORIES[0]);
  const [formQuestion, setFormQuestion] = useState('');
  const [formOptions, setFormOptions] = useState<[string, string, string, string]>(['', '', '', '']);
  const [formCorrect, setFormCorrect] = useState<0 | 1 | 2 | 3>(0);
  const [formDifficulty, setFormDifficulty] = useState<Difficulty>('Normal');
  const [formExplanation, setFormExplanation] = useState('');

  const openCreateForm = () => {
    setIsCreating(true);
    setEditingQuestion(null);
    setFormCategory(
      filterCategory === 'Semua Materi' ? MATH_CATEGORIES[0] : (filterCategory as MathCategory)
    );
    setFormQuestion('');
    setFormOptions(['', '', '', '']);
    setFormCorrect(0);
    setFormDifficulty('Normal');
    setFormExplanation('');
  };

  const openEditForm = (q: MathQuestion) => {
    setIsCreating(false);
    setEditingQuestion(q);
    setFormCategory(q.category);
    setFormQuestion(q.question);
    setFormOptions([...q.options] as [string, string, string, string]);
    setFormCorrect(q.correctIndex);
    setFormDifficulty(q.difficulty);
    setFormExplanation(q.explanation);
  };

  const handleSaveQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formQuestion.trim() || formOptions.some((o) => !o.trim())) return;

    if (editingQuestion) {
      const next = questions.map((item) =>
        item.id === editingQuestion.id
          ? {
              ...item,
              category: formCategory,
              question: formQuestion.trim(),
              options: formOptions.map((o) => o.trim()) as [string, string, string, string],
              correctIndex: formCorrect,
              difficulty: formDifficulty,
              explanation: formExplanation.trim() || 'Sesuai konsep Matematika kelas 5 SD.',
            }
          : item
      );
      onUpdateQuestions(next);
      setEditingQuestion(null);
    } else {
      const created: MathQuestion = {
        id: `custom-${Date.now()}`,
        category: formCategory,
        question: formQuestion.trim(),
        options: formOptions.map((o) => o.trim()) as [string, string, string, string],
        correctIndex: formCorrect,
        difficulty: formDifficulty,
        explanation: formExplanation.trim() || 'Sesuai konsep Matematika kelas 5 SD.',
      };
      onUpdateQuestions([created, ...questions]);
      setIsCreating(false);
    }
    soundEngine.playMathCorrect();
  };

  const handleDeleteQuestion = (id: string) => {
    if (questions.length <= 4) return;
    onUpdateQuestions(questions.filter((q) => q.id !== id));
    soundEngine.playClick();
  };

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      const matchCat = filterCategory === 'Semua Materi' || q.category === filterCategory;
      const matchSearch =
        !searchQuery.trim() ||
        q.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [questions, filterCategory, searchQuery]);

  const summaryStats = useMemo(() => {
    if (history.length === 0) {
      return { totalMatches: 0, avgScore: 0, avgAccuracy: 0, winRate: 0 };
    }
    const totalMatches = history.length;
    const avgScore = Math.round(history.reduce((s, r) => s + r.mathScore, 0) / totalMatches);
    const avgAccuracy = Math.round(
      history.reduce((s, r) => s + r.accuracyPercent, 0) / totalMatches
    );
    const wins = history.filter((r) => r.result === 'Menang').length;
    const winRate = Math.round((wins / totalMatches) * 100);
    return { totalMatches, avgScore, avgAccuracy, winRate };
  }, [history]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/92 flex items-center justify-center p-2 sm:p-5">
      <div className="w-full max-w-6xl h-[92vh] bg-slate-900 border border-slate-700/80 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-slate-800">
          <div>
            <h2 className="font-display text-xl font-bold text-white">Dashboard Guru & Evaluasi</h2>
            <p className="text-xs text-slate-400">
              Kelola profil siswa, bank soal kelas 5 SD, dan ekspor laporan penilaian
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setTab('student');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  tab === 'student' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Siswa & Aturan
              </button>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setTab('bank');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  tab === 'bank' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Bank Soal ({questions.length})
              </button>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setTab('history');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  tab === 'history' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Rekap Nilai ({history.length})
              </button>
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
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'student' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
              {/* Student Identity */}
              <div className="p-5 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col gap-4">
                <div className="flex items-center gap-2 text-amber-400 font-display font-bold text-base">
                  <UserCheck className="w-5 h-5" />
                  <span>Identitas Siswa Aktif</span>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Nama Siswa</label>
                  <input
                    type="text"
                    value={profile.name}
                    onChange={(e) => onUpdateProfile({ ...profile, name: e.target.value })}
                    placeholder="Masukkan nama siswa"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Nomor Absen</label>
                  <input
                    type="text"
                    value={profile.absentNumber}
                    onChange={(e) => onUpdateProfile({ ...profile, absentNumber: e.target.value })}
                    placeholder="Contoh: 12"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white font-mono-num focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Materi Matematika yang Diujikan</label>
                  <select
                    value={profile.selectedTopic}
                    onChange={(e) =>
                      onUpdateProfile({
                        ...profile,
                        selectedTopic: e.target.value as ActiveMathTopic,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-400"
                  >
                    <option value="Semua Materi">Semua Materi (Campuran Kelas 5 SD)</option>
                    {MATH_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Match Question & AI Parameters */}
              <div className="p-5 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col gap-4">
                <h3 className="font-display font-bold text-base text-sky-400">
                  Pengaturan Soal & Tingkat Kesulitan
                </h3>

                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">
                    Tingkat Kesulitan AI & Soal
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['Easy', 'Normal', 'Hard'] as Difficulty[]).map((d) => (
                      <button
                        key={d}
                        onClick={() => onUpdateSettings({ ...settings, difficulty: d })}
                        className={`py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                          settings.difficulty === d
                            ? 'bg-sky-500 text-slate-950 border-sky-400'
                            : 'bg-slate-900 text-slate-300 border-slate-700'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs text-slate-300 mb-1">
                    <span>Jumlah Maksimal Soal per Pertandingan</span>
                    <span className="font-mono-num font-bold text-amber-300">
                      {settings.maxQuestionsPerMatch} soal
                    </span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={25}
                    step={1}
                    value={settings.maxQuestionsPerMatch}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        maxQuestionsPerMatch: Number(e.target.value),
                      })
                    }
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs text-slate-300 mb-1">
                    <span>Jeda Interval Antar Pertanyaan</span>
                    <span className="font-mono-num font-bold text-sky-300">
                      {settings.questionIntervalSec} detik
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={45}
                    step={5}
                    value={settings.questionIntervalSec}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        questionIntervalSec: Number(e.target.value),
                      })
                    }
                    className="w-full accent-sky-500 cursor-pointer"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Interval ideal 15–25 detik agar siswa tetap menikmati pertarungan MOBA tanpa terganggu.
                  </p>
                </div>
              </div>
            </div>
          )}

          {tab === 'bank' && (
            <div className="flex flex-col gap-4">
              {/* Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 flex-1">
                  <div className="relative flex-1 min-w-[200px] max-w-xs">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari pertanyaan..."
                      className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value as ActiveMathTopic)}
                    className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none"
                  >
                    <option value="Semua Materi">Semua Kategori ({questions.length})</option>
                    {MATH_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      onResetQuestions();
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Bawaan
                  </button>
                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      openCreateForm();
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-bold text-slate-950 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Tambah Soal
                  </button>
                </div>
              </div>

              {/* Add/Edit Inline Form */}
              {(isCreating || editingQuestion) && (
                <form
                  onSubmit={handleSaveQuestion}
                  className="p-4 rounded-xl bg-slate-950 border border-amber-500/50 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="font-display font-bold text-sm text-amber-300">
                      {editingQuestion ? 'Edit Soal Matematika' : 'Tambah Soal Baru'}
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        setIsCreating(false);
                        setEditingQuestion(null);
                      }}
                      className="text-xs text-slate-400 hover:text-white cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Kategori</label>
                      <select
                        value={formCategory}
                        onChange={(e) => setFormCategory(e.target.value as MathCategory)}
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                      >
                        {MATH_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Kesulitan</label>
                      <select
                        value={formDifficulty}
                        onChange={(e) => setFormDifficulty(e.target.value as Difficulty)}
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                      >
                        <option value="Easy">Easy</option>
                        <option value="Normal">Normal</option>
                        <option value="Hard">Hard</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Pertanyaan</label>
                    <textarea
                      rows={2}
                      required
                      value={formQuestion}
                      onChange={(e) => setFormQuestion(e.target.value)}
                      placeholder="Tuliskan soal matematika kelas 5 SD..."
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {[0, 1, 2, 3].map((idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="correctKey"
                          checked={formCorrect === idx}
                          onChange={() => setFormCorrect(idx as 0 | 1 | 2 | 3)}
                          className="accent-emerald-400 cursor-pointer"
                          title="Tandai sebagai kunci jawaban"
                        />
                        <span className="font-mono-num text-xs font-bold text-slate-300 w-4">
                          {String.fromCharCode(65 + idx)}.
                        </span>
                        <input
                          type="text"
                          required
                          value={formOptions[idx]}
                          onChange={(e) => {
                            const next = [...formOptions] as [string, string, string, string];
                            next[idx] = e.target.value;
                            setFormOptions(next);
                          }}
                          placeholder={`Pilihan ${String.fromCharCode(65 + idx)}`}
                          className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                        />
                      </div>
                    ))}
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Pembahasan Singkat</label>
                    <input
                      type="text"
                      value={formExplanation}
                      onChange={(e) => setFormExplanation(e.target.value)}
                      placeholder="Contoh: Keliling = 4 x sisi"
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
                    >
                      Simpan Soal
                    </button>
                  </div>
                </form>
              )}

              {/* Questions List */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredQuestions.map((q) => (
                  <div
                    key={q.id}
                    className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col gap-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-semibold text-sky-300">
                        {q.category} · {q.difficulty}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => openEditForm(q)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 cursor-pointer"
                          title="Edit Soal"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteQuestion(q.id)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950 text-rose-400 cursor-pointer"
                          title="Hapus Soal"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-slate-100 leading-relaxed">{q.question}</p>
                    <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                      {q.options.map((opt, idx) => (
                        <div
                          key={idx}
                          className={`px-2 py-1 rounded border ${
                            idx === q.correctIndex
                              ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300 font-semibold'
                              : 'bg-slate-900 border-slate-800 text-slate-400'
                          }`}
                        >
                          {String.fromCharCode(65 + idx)}. {opt}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'history' && (
            <div className="flex flex-col gap-5">
              {/* KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800">
                  <div className="text-xs text-slate-400">Total Pertandingan</div>
                  <div className="font-mono-num text-2xl font-bold text-white mt-1">
                    {summaryStats.totalMatches}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800">
                  <div className="text-xs text-slate-400">Rata-rata Nilai Matematika</div>
                  <div className="font-mono-num text-2xl font-bold text-amber-400 mt-1">
                    {summaryStats.avgScore}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800">
                  <div className="text-xs text-slate-400">Rata-rata Akurasi</div>
                  <div className="font-mono-num text-2xl font-bold text-emerald-400 mt-1">
                    {summaryStats.avgAccuracy}%
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800">
                  <div className="text-xs text-slate-400">Tingkat Kemenangan</div>
                  <div className="font-mono-num text-2xl font-bold text-sky-400 mt-1">
                    {summaryStats.winRate}%
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-400">
                  Nilai Matematika dihitung terpisah dari menang/kalah berdasarkan ketepatan, jumlah soal, konsistensi combo, dan kecepatan.
                </p>
                <div className="flex items-center gap-2">
                  {history.length > 0 && (
                    <button
                      onClick={() => {
                        soundEngine.playClick();
                        onClearHistory();
                        setSelectedRecord(null);
                      }}
                      className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-rose-950 text-xs font-semibold text-rose-300 cursor-pointer"
                    >
                      Hapus Riwayat
                    </button>
                  )}
                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      exportMatchHistoryCSV(history);
                    }}
                    disabled={history.length === 0}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Unduh Hasil (CSV)
                  </button>
                </div>
              </div>

              {/* Table */}
              {history.length === 0 ? (
                <div className="p-10 text-center rounded-xl bg-slate-950/50 border border-slate-800 text-sm text-slate-400">
                  Belum ada riwayat pertandingan. Mulai pertandingan pertama untuk merekam nilai siswa.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="py-3 px-3">Siswa (Absen)</th>
                        <th className="py-3 px-3">Hero</th>
                        <th className="py-3 px-3">Materi</th>
                        <th className="py-3 px-3 font-mono-num">Benar/Salah</th>
                        <th className="py-3 px-3 font-mono-num">Akurasi</th>
                        <th className="py-3 px-3 font-mono-num">Waktu</th>
                        <th className="py-3 px-3">Hasil</th>
                        <th className="py-3 px-3 font-mono-num">Nilai Math</th>
                        <th className="py-3 px-3">Detail</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 bg-slate-900/60">
                      {history.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-800/50">
                          <td className="py-2.5 px-3 font-semibold text-white">
                            {r.studentName} <span className="text-slate-400 font-mono-num">({r.absentNumber})</span>
                          </td>
                          <td className="py-2.5 px-3 text-slate-300">{r.heroName}</td>
                          <td className="py-2.5 px-3 text-sky-300 max-w-[160px] truncate">{r.topic}</td>
                          <td className="py-2.5 px-3 font-mono-num">
                            <span className="text-emerald-400">{r.correctAnswers}</span> /{' '}
                            <span className="text-rose-400">{r.wrongAnswers}</span>
                          </td>
                          <td className="py-2.5 px-3 font-mono-num text-slate-200">{r.accuracyPercent}%</td>
                          <td className="py-2.5 px-3 font-mono-num text-slate-300">
                            {Math.floor(r.durationSec / 60)}m {r.durationSec % 60}d
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`font-semibold ${
                                r.result === 'Menang' ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {r.result}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-mono-num font-bold text-amber-400 text-sm">
                            {r.mathScore}
                          </td>
                          <td className="py-2.5 px-3">
                            <button
                              onClick={() => setSelectedRecord(r)}
                              className="text-sky-400 hover:underline font-semibold cursor-pointer"
                            >
                              Lihat
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Detail Log Viewer */}
              {selectedRecord && (
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-700 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-display font-bold text-sm text-white">
                      Rincian Jawaban: {selectedRecord.studentName} ({new Date(selectedRecord.timestamp).toLocaleString('id-ID')})
                    </h4>
                    <button
                      onClick={() => setSelectedRecord(null)}
                      className="text-xs text-slate-400 hover:text-white cursor-pointer"
                    >
                      Tutup
                    </button>
                  </div>
                  {selectedRecord.answerLogs.length === 0 ? (
                    <p className="text-xs text-slate-400">Tidak ada soal yang sempat dijawab pada sesi ini.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {selectedRecord.answerLogs.map((log, i) => (
                        <div
                          key={i}
                          className={`p-2.5 rounded-lg border text-xs ${
                            log.isCorrect
                              ? 'bg-emerald-500/10 border-emerald-500/40'
                              : 'bg-rose-500/10 border-rose-500/40'
                          }`}
                        >
                          <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                            <span>{log.category}</span>
                            <span className="font-mono-num">{log.responseTimeSec.toFixed(1)}d</span>
                          </div>
                          <p className="text-slate-100">{log.questionText}</p>
                          <p className="mt-1 text-[11px]">
                            Jawaban: <strong className={log.isCorrect ? 'text-emerald-300' : 'text-rose-300'}>{log.selectedOption}</strong>
                            {!log.isCorrect && (
                              <span className="text-emerald-300 ml-2">(Kunci: {log.correctOption})</span>
                            )}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
