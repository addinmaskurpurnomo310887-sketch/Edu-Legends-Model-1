import { soundEngine } from '../services/audio';
import { ArenaCallbacks, EngineWorld } from '../engine/EngineTypes';
import { AbilitySystem } from './AbilitySystem';
import { LevelSystem } from './LevelSystem';

export class MathSystem {
  public questionsAnswered = 0;
  public questionsCorrect = 0;
  public mathCombo = 0;
  private lastQuestionTimeSec = -999;
  private pendingSkillIndex: 0 | 1 | 2 | null = null;
  private pendingReason: 'skill' | 'objective' | 'quest' = 'skill';
  private pendingManualDir: { x: number; z: number; ratio?: number } | undefined;
  private mathPaused = false;

  constructor(
    private readonly callbacks: ArenaCallbacks,
    private readonly abilities: AbilitySystem,
    private readonly levels: LevelSystem
  ) {}

  public reset(): void {
    this.questionsAnswered = 0;
    this.questionsCorrect = 0;
    this.mathCombo = 0;
    this.lastQuestionTimeSec = -999;
    this.pendingSkillIndex = null;
    this.pendingReason = 'skill';
    this.pendingManualDir = undefined;
    this.mathPaused = false;
  }

  public isPaused(): boolean {
    return this.mathPaused;
  }

  public isQuestReady(world: EngineWorld): boolean {
    if (this.mathPaused || world.matchEnded) return false;
    if (this.questionsAnswered >= world.settings.maxQuestionsPerMatch) return false;
    return world.matchTimeSec - this.lastQuestionTimeSec >= Math.max(12, world.settings.questionIntervalSec * 0.8);
  }

  public shouldTriggerOnSkill(world: EngineWorld, skillIndex: 0 | 1 | 2): boolean {
    const canAskMore = this.questionsAnswered < world.settings.maxQuestionsPerMatch;
    if (!canAskMore) return false;
    const intervalElapsed =
      world.matchTimeSec - this.lastQuestionTimeSec >= world.settings.questionIntervalSec;
    const isFirstSkillQuestion = this.questionsAnswered === 0 && world.matchTimeSec >= 6;
    const isUltimateChallenge =
      skillIndex === 2 && world.matchTimeSec - this.lastQuestionTimeSec >= 10;
    return intervalElapsed || isFirstSkillQuestion || isUltimateChallenge;
  }

  public startSkillChallenge(
    world: EngineWorld,
    skillIndex: 0 | 1 | 2,
    skillName: string,
    isUltimate: boolean,
    manualDir?: { x: number; z: number; ratio?: number }
  ): void {
    this.pendingSkillIndex = skillIndex;
    this.pendingReason = 'skill';
    this.pendingManualDir = manualDir;
    this.mathPaused = true;
    soundEngine.playClick();
    this.callbacks.onTriggerMathChallenge(skillIndex, skillName, isUltimate, 'skill');
  }

  public startObjectiveChallenge(world: EngineWorld, objectiveName: string): void {
    if (this.mathPaused || world.matchEnded) return;
    if (this.questionsAnswered >= world.settings.maxQuestionsPerMatch) return;
    if (world.matchTimeSec - this.lastQuestionTimeSec < 10) return;

    this.pendingSkillIndex = null;
    this.pendingReason = 'objective';
    this.pendingManualDir = undefined;
    this.mathPaused = true;
    soundEngine.playClick();
    this.callbacks.onTriggerMathChallenge(0, `Bonus ${objectiveName}`, false, 'objective');
  }

  public startQuestChallenge(world: EngineWorld): void {
    if (!this.isQuestReady(world)) return;
    this.pendingSkillIndex = null;
    this.pendingReason = 'quest';
    this.pendingManualDir = undefined;
    this.mathPaused = true;
    soundEngine.playClick();
    this.callbacks.onTriggerMathChallenge(0, 'Misi Matematika Arena', false, 'quest');
  }

  public resolveChallenge(world: EngineWorld, isCorrect: boolean, responseTimeSec: number): void {
    this.mathPaused = false;
    this.lastQuestionTimeSec = world.matchTimeSec;
    this.questionsAnswered++;
    world.mathCombo = this.mathCombo;

    const reason = this.pendingReason;
    const skillIdx = this.pendingSkillIndex;
    const manualDir = this.pendingManualDir;
    this.pendingSkillIndex = null;
    this.pendingManualDir = undefined;

    let powerMultiplier = 1.0;
    const player = world.playerHero;

    if (isCorrect) {
      this.questionsCorrect++;
      this.mathCombo++;
      world.mathCombo = this.mathCombo;
      soundEngine.playMathCorrect();

      const fastBonus = responseTimeSec <= 6 ? 75 : 40;
      const reasonBonus = reason === 'objective' ? 75 : reason === 'quest' ? 60 : 0;
      const totalGold = fastBonus + reasonBonus;

      player.gold += totalGold;
      this.levels.grantXp(world, player, reason === 'objective' ? 95 : 55);
      player.mathBuffTimer = 18;
      player.hp = Math.min(player.maxHp, player.hp + 90);
      player.mana = Math.min(player.maxMana, player.mana + 65);

      world.addWorldPopup(
        player.pos,
        responseTimeSec <= 6 ? `Benar Cepat! +${totalGold}G` : `Benar! +${totalGold}G`,
        '#34d399'
      );

      if (this.mathCombo > 0 && this.mathCombo % 3 === 0) {
        powerMultiplier = 1.45;
        player.gold += 85;
        world.addWorldPopup(player.pos, `COMBO x${this.mathCombo}! +85G`, '#facc15');
      } else {
        powerMultiplier = skillIdx === 2 ? 1.3 : 1.15;
      }
    } else {
      this.mathCombo = 0;
      world.mathCombo = 0;
      powerMultiplier = 0.5;
      soundEngine.playMathWrong();
      world.addWorldPopup(player.pos, 'Kurang Tepat (50% Kekuatan)', '#f87171');
    }

    if (reason === 'skill' && skillIdx !== null && player.alive) {
      this.abilities.executeHeroSkill(world, player, skillIdx, powerMultiplier, manualDir);
    }
  }
}
