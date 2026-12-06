import { useEffect, useState } from 'react';
import { Maximize2, Smartphone } from 'lucide-react';
import { BattleArena } from './components/BattleArena';
import { GuideModal } from './components/GuideModal';
import { HeroSelectModal } from './components/HeroSelectModal';
import { MainMenu } from './components/MainMenu';
import { MatchReportModal } from './components/MatchReportModal';
import { MathTopicModal } from './components/MathTopicModal';
import { SettingsModal } from './components/SettingsModal';
import { TeacherDashboard } from './components/TeacherDashboard';
import { getHeroById } from './data/heroes';
import { soundEngine } from './services/audio';
import {
  calculateMathAssessment,
  clearMatchHistory,
  loadMatchHistory,
  loadProfile,
  loadQuestionBank,
  loadSettings,
  resetQuestionBank,
  saveMatchRecord,
  saveProfile,
  saveQuestionBank,
  saveSettings,
} from './services/storage';
import {
  GameSettings,
  MatchRecord,
  MatchSummaryPayload,
  MathQuestion,
  StudentProfile,
} from './types/game';

type AppScreen = 'menu' | 'battle';
type MenuModal = 'none' | 'hero' | 'topic' | 'guide' | 'settings' | 'teacher';

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('menu');
  const [modal, setModal] = useState<MenuModal>('none');
  const [battleKey, setBattleKey] = useState(1);

  const [profile, setProfile] = useState<StudentProfile>(() => loadProfile());
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [questions, setQuestions] = useState<MathQuestion[]>(() => loadQuestionBank());
  const [history, setHistory] = useState<MatchRecord[]>(() => loadMatchHistory());
  const [latestReport, setLatestReport] = useState<MatchRecord | null>(null);

  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [dismissPortraitWarn, setDismissPortraitWarn] = useState(false);

  useEffect(() => {
    const checkOrientation = () => {
      const portrait = window.innerHeight > window.innerWidth && window.innerWidth < 768;
      setIsPortraitMobile(portrait);
      if (!portrait) setDismissPortraitWarn(false);
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    return () => window.removeEventListener('resize', checkOrientation);
  }, []);

  useEffect(() => {
    soundEngine.setVolumes(settings.musicVolume, settings.sfxVolume);
  }, [settings.musicVolume, settings.sfxVolume]);

  useEffect(() => {
    if (screen === 'menu') {
      soundEngine.startMusic('menu');
    }
  }, [screen]);

  const handleUpdateProfile = (next: StudentProfile) => {
    setProfile(next);
    saveProfile(next);
  };

  const handleUpdateSettings = (next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const handleUpdateQuestions = (next: MathQuestion[]) => {
    setQuestions(next);
    saveQuestionBank(next);
  };

  const handleResetQuestions = () => {
    const reset = resetQuestionBank();
    setQuestions(reset);
  };

  const handleClearHistory = () => {
    clearMatchHistory();
    setHistory([]);
  };

  const handleEnterLandscapeFullscreen = async () => {
    try {
      await document.documentElement.requestFullscreen();
      const orientation = window.screen.orientation as unknown as { lock?: (mode: string) => Promise<void> };
      await orientation?.lock?.('landscape').catch(() => undefined);
    } catch {
      // Ignore if iframe restricts fullscreen
    }
  };

  const handleStartMatch = (overrideHeroId?: string) => {
    if (overrideHeroId) {
      handleUpdateProfile({ ...profile, selectedHeroId: overrideHeroId });
    }
    soundEngine.unlock();
    setLatestReport(null);
    setModal('none');
    setBattleKey((k) => k + 1);
    setScreen('battle');
  };

  const handleMatchFinished = (payload: MatchSummaryPayload) => {
    const hero = getHeroById(profile.selectedHeroId);
    const assessment = calculateMathAssessment(
      payload.answerLogs,
      payload.maxCombo,
      settings.maxQuestionsPerMatch
    );

    const record: MatchRecord = {
      id: `match-${Date.now()}`,
      timestamp: new Date().toISOString(),
      studentName: profile.name || 'Siswa',
      absentNumber: profile.absentNumber || '-',
      heroId: hero.id,
      heroName: hero.name,
      topic: profile.selectedTopic,
      difficulty: settings.difficulty,
      result: payload.result,
      durationSec: payload.durationSec,
      kills: payload.kills,
      deaths: payload.deaths,
      assists: payload.assists,
      totalQuestions: assessment.totalQuestions,
      correctAnswers: assessment.correctAnswers,
      wrongAnswers: assessment.wrongAnswers,
      accuracyPercent: assessment.accuracyPercent,
      avgResponseTimeSec: assessment.avgResponseTimeSec,
      maxCombo: payload.maxCombo,
      mathScore: assessment.mathScore,
      answerLogs: payload.answerLogs,
    };

    const nextHistory = saveMatchRecord(record);
    setHistory(nextHistory);
    setLatestReport(record);
  };

  return (
    <div className="w-full h-full relative overflow-hidden bg-slate-950">
      {screen === 'menu' && (
        <MainMenu
          profile={profile}
          settings={settings}
          onStartMatch={() => handleStartMatch()}
          onSelectHero={(heroId) => handleUpdateProfile({ ...profile, selectedHeroId: heroId })}
          onOpenHeroSelect={() => setModal('hero')}
          onOpenMathTopic={() => setModal('topic')}
          onOpenGuide={() => setModal('guide')}
          onOpenSettings={() => setModal('settings')}
          onOpenTeacherDashboard={() => setModal('teacher')}
        />
      )}

      {screen === 'battle' && (
        <BattleArena
          key={battleKey}
          profile={profile}
          settings={settings}
          questions={questions}
          onUpdateSettings={handleUpdateSettings}
          onMatchFinished={handleMatchFinished}
          onExitToMenu={() => {
            setLatestReport(null);
            setScreen('menu');
          }}
        />
      )}

      {/* Menu Modals */}
      {screen === 'menu' && modal === 'hero' && (
        <HeroSelectModal
          selectedHeroId={profile.selectedHeroId}
          selectedBattleSpell={profile.selectedBattleSpell || 'flicker'}
          onSelectHero={(heroId) => handleUpdateProfile({ ...profile, selectedHeroId: heroId })}
          onSelectBattleSpell={(spell) =>
            handleUpdateProfile({ ...profile, selectedBattleSpell: spell })
          }
          onStartWithHero={(heroId) => handleStartMatch(heroId)}
          onClose={() => setModal('none')}
        />
      )}

      {screen === 'menu' && modal === 'topic' && (
        <MathTopicModal
          selectedTopic={profile.selectedTopic}
          questions={questions}
          onSelectTopic={(topic) => handleUpdateProfile({ ...profile, selectedTopic: topic })}
          onStartMatch={() => handleStartMatch()}
          onClose={() => setModal('none')}
        />
      )}

      {screen === 'menu' && modal === 'guide' && <GuideModal onClose={() => setModal('none')} />}

      {screen === 'menu' && modal === 'settings' && (
        <SettingsModal
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onClose={() => setModal('none')}
        />
      )}

      {screen === 'menu' && modal === 'teacher' && (
        <TeacherDashboard
          profile={profile}
          settings={settings}
          questions={questions}
          history={history}
          onUpdateProfile={handleUpdateProfile}
          onUpdateSettings={handleUpdateSettings}
          onUpdateQuestions={handleUpdateQuestions}
          onResetQuestions={handleResetQuestions}
          onClearHistory={handleClearHistory}
          onClose={() => setModal('none')}
        />
      )}

      {/* Post-Match Assessment Report */}
      {latestReport && (
        <MatchReportModal
          record={latestReport}
          onPlayAgain={() => handleStartMatch()}
          onBackToMenu={() => {
            setLatestReport(null);
            setScreen('menu');
          }}
        />
      )}

      {/* Portrait Mobile Prompt for True Landscape MOBA Experience */}
      {isPortraitMobile && !dismissPortraitWarn && (
        <div className="fixed inset-0 z-[60] bg-slate-950/95 flex flex-col items-center justify-center p-6 text-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-400/50 flex items-center justify-center text-amber-400">
            <Smartphone className="w-8 h-8 -rotate-90" />
          </div>
          <h2 className="font-display text-xl font-bold text-white">
            Putar Layar ke Mode Landscape
          </h2>
          <p className="text-sm text-slate-300 max-w-xs">
            EDU LEGENDS dirancang untuk dimainkan secara horizontal (landscape) agar kontrol joystick, minimap, dan tombol skill nyaman digunakan.
          </p>
          <div className="flex flex-col gap-2.5 w-full max-w-xs mt-2">
            <button
              onClick={handleEnterLandscapeFullscreen}
              className="flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
              Aktifkan Layar Penuh Landscape
            </button>
            <button
              onClick={() => setDismissPortraitWarn(true)}
              className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
            >
              Tetap Lanjutkan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
