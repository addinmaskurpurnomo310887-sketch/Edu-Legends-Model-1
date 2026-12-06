import { DEFAULT_MATH_QUESTIONS } from '../data/mathBank';
import {
  GameSettings,
  MathAnswerLog,
  MatchRecord,
  MathQuestion,
  StudentProfile,
} from '../types/game';

const KEYS = {
  PROFILE: 'edu_legends_profile_v1',
  SETTINGS: 'edu_legends_settings_v1',
  QUESTIONS: 'edu_legends_questions_v1',
  HISTORY: 'edu_legends_history_v1',
};

export const DEFAULT_SPAWN_CONFIG = {
  minionStartSec: 30,
  minionIntervalSec: 30,
  smallCampRespawnSec: 35,
  buffRespawnSec: 55,
  turtleFirstSpawnSec: 45,
  turtleRespawnSec: 60,
  lordFirstSpawnSec: 120,
  lordRespawnSec: 90,
};

export const DEFAULT_PROFILE: StudentProfile = {
  name: 'Siswa Kelas 5',
  absentNumber: '01',
  selectedHeroId: 'alucard',
  selectedTopic: 'Semua Materi',
  selectedBattleSpell: 'flicker',
};

export const DEFAULT_SETTINGS: GameSettings = {
  difficulty: 'Normal',
  graphicsQuality: 'Medium',
  musicVolume: 0.45,
  sfxVolume: 0.7,
  maxQuestionsPerMatch: 10,
  questionIntervalSec: 20,
  cameraDistance: 22,
  targetPriority: 'heroFirst',
  spawnConfig: { ...DEFAULT_SPAWN_CONFIG },
};

export function loadProfile(): StudentProfile {
  try {
    const raw = localStorage.getItem(KEYS.PROFILE);
    if (!raw) return DEFAULT_PROFILE;
    return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveProfile(profile: StudentProfile): void {
  try {
    localStorage.setItem(KEYS.PROFILE, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors safely
  }
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      spawnConfig: {
        ...DEFAULT_SPAWN_CONFIG,
        ...(parsed?.spawnConfig || {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadQuestionBank(): MathQuestion[] {
  try {
    const raw = localStorage.getItem(KEYS.QUESTIONS);
    if (!raw) return DEFAULT_MATH_QUESTIONS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return DEFAULT_MATH_QUESTIONS;
  } catch {
    return DEFAULT_MATH_QUESTIONS;
  }
}

export function saveQuestionBank(questions: MathQuestion[]): void {
  try {
    localStorage.setItem(KEYS.QUESTIONS, JSON.stringify(questions));
  } catch {
    // Ignore
  }
}

export function resetQuestionBank(): MathQuestion[] {
  saveQuestionBank(DEFAULT_MATH_QUESTIONS);
  return DEFAULT_MATH_QUESTIONS;
}

export function loadMatchHistory(): MatchRecord[] {
  try {
    const raw = localStorage.getItem(KEYS.HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMatchRecord(record: MatchRecord): MatchRecord[] {
  const existing = loadMatchHistory();
  const next = [record, ...existing].slice(0, 100);
  try {
    localStorage.setItem(KEYS.HISTORY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function clearMatchHistory(): void {
  try {
    localStorage.removeItem(KEYS.HISTORY);
  } catch {
    // Ignore
  }
}

/**
 * Independent educational assessment grade (0 - 100):
 * - Accuracy weight: 65%
 * - Participation / completion relative to target questions: 15%
 * - Consistency (max streak / combo): 10%
 * - Speed bonus (fast response < 8s): 10%
 */
export function calculateMathAssessment(
  logs: MathAnswerLog[],
  maxCombo: number,
  targetQuestions: number
): {
  totalQuestions: number;
  correctAnswers: number;
  wrongAnswers: number;
  accuracyPercent: number;
  avgResponseTimeSec: number;
  mathScore: number;
} {
  const totalQuestions = logs.length;
  if (totalQuestions === 0) {
    return {
      totalQuestions: 0,
      correctAnswers: 0,
      wrongAnswers: 0,
      accuracyPercent: 0,
      avgResponseTimeSec: 0,
      mathScore: 0,
    };
  }

  const correctAnswers = logs.filter((l) => l.isCorrect).length;
  const wrongAnswers = totalQuestions - correctAnswers;
  const accuracyRatio = correctAnswers / totalQuestions;
  const accuracyPercent = Math.round(accuracyRatio * 100);

  const avgResponseTimeSec =
    Math.round(
      (logs.reduce((sum, l) => sum + l.responseTimeSec, 0) / totalQuestions) * 10
    ) / 10;

  const participationRatio = Math.min(1, totalQuestions / Math.max(3, Math.min(targetQuestions, 6)));
  const consistencyRatio = Math.min(1, maxCombo / Math.max(3, Math.min(totalQuestions, 5)));
  const speedRatio =
    correctAnswers === 0
      ? 0
      : Math.max(0, Math.min(1, (14 - avgResponseTimeSec) / 10)) * accuracyRatio;

  const rawScore =
    accuracyRatio * 65 +
    participationRatio * 15 +
    consistencyRatio * 10 +
    speedRatio * 10;

  const mathScore = Math.min(100, Math.max(0, Math.round(rawScore)));

  return {
    totalQuestions,
    correctAnswers,
    wrongAnswers,
    accuracyPercent,
    avgResponseTimeSec,
    mathScore,
  };
}

export function exportMatchHistoryCSV(records: MatchRecord[]): void {
  const headers = [
    'Tanggal',
    'Nama Siswa',
    'No Absen',
    'Hero',
    'Materi Matematika',
    'Kesulitan AI',
    'Hasil Pertandingan',
    'Durasi (detik)',
    'Kills',
    'Deaths',
    'Assists',
    'Total Soal',
    'Benar',
    'Salah',
    'Akurasi (%)',
    'Rata-rata Waktu (detik)',
    'Combo Tertinggi',
    'Nilai Matematika',
  ];

  const escapeCsv = (val: string | number): string => {
    const s = String(val).replace(/"/g, '""');
    return `"${s}"`;
  };

  const rows = records.map((r) => [
    new Date(r.timestamp).toLocaleString('id-ID'),
    r.studentName,
    r.absentNumber,
    r.heroName,
    r.topic,
    r.difficulty,
    r.result,
    r.durationSec,
    r.kills,
    r.deaths,
    r.assists,
    r.totalQuestions,
    r.correctAnswers,
    r.wrongAnswers,
    r.accuracyPercent,
    r.avgResponseTimeSec,
    r.maxCombo,
    r.mathScore,
  ]);

  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCsv).join(','), ...rows.map((row) => row.map(escapeCsv).join(','))].join(
      '\r\n'
    );

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `rekap-nilai-edu-legends-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
