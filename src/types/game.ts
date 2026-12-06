export type HeroRole = 'Fighter' | 'Mage' | 'Marksman' | 'Tank' | 'Support' | 'Assassin';

export type Difficulty = 'Easy' | 'Normal' | 'Hard';

export type GraphicsQuality = 'Low' | 'Medium' | 'High';

export type TeamSide = 'blue' | 'red';

export type LaneId = 'exp' | 'mid' | 'gold';

export type ItemCategory = 'Attack' | 'Defense' | 'Magic' | 'Movement' | 'Support' | 'Jungle';

export type TargetPriority = 'nearest' | 'lowestHp' | 'heroFirst';

export type BattleSpellId = 'flicker' | 'execute' | 'revitalize' | 'sprint';

export type SkillAimType = 'directional' | 'point' | 'self';

export type MathCategory =
  | 'Operasi Hitung Bilangan'
  | 'Perkalian dan Pembagian'
  | 'Pecahan'
  | 'Desimal dan Persen'
  | 'Keliling Bangun Datar'
  | 'Luas Bangun Datar'
  | 'Pengukuran'
  | 'Volume Bangun Ruang Sederhana'
  | 'Soal Cerita Matematika';

export const MATH_CATEGORIES: MathCategory[] = [
  'Operasi Hitung Bilangan',
  'Perkalian dan Pembagian',
  'Pecahan',
  'Desimal dan Persen',
  'Keliling Bangun Datar',
  'Luas Bangun Datar',
  'Pengukuran',
  'Volume Bangun Ruang Sederhana',
  'Soal Cerita Matematika',
];

export type ActiveMathTopic = MathCategory | 'Semua Materi';

export interface PassiveDef {
  name: string;
  description: string;
  effectType:
    | 'wind-fury'
    | 'solar-pierce'
    | 'stone-fortress'
    | 'sky-barrier'
    | 'shadow-bleed'
    | 'silver-flurry'
    | 'prism-burst'
    | 'chrono-echo'
    | 'star-focus'
    | 'photon-crit'
    | 'lotus-aura'
    | 'gale-harmony';
}

export interface SkillDef {
  id: string;
  name: string;
  keyHint: 'Q' | 'E' | 'R';
  isUltimate?: boolean;
  aimType?: SkillAimType;
  description: string;
  manaCost: number;
  cooldown: number; // seconds
  range: number;
  radius: number;
  damageMultiplier: number; // scales with attack or magicPower
  healAmount?: number;
  shieldAmount?: number;
  speedBoost?: number;
  dashDistance?: number;
  slowDuration?: number;
  stunDuration?: number;
  dotDamagePerSec?: number;
  dotDuration?: number;
  critBonus?: number;
  effectType: 'slash' | 'projectile' | 'nova' | 'beam' | 'heal' | 'shield' | 'dash' | 'meteor';
  color: string;
}

export interface HeroStats {
  maxHp: number;
  maxMana: number;
  attack: number;
  magicPower: number;
  defense: number;
  magicDefense?: number;
  moveSpeed: number;
  attackRange: number;
  attackCooldown: number;
  critChance?: number;
  hpRegen: number;
  manaRegen: number;
}

export interface HeroVisualSpec {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  weaponType:
    | 'twin-blades'
    | 'greatsword'
    | 'rapier'
    | 'umbrella'
    | 'spear'
    | 'shield-mace'
    | 'hammer'
    | 'crystal-staff'
    | 'astrolabe'
    | 'bow'
    | 'blaster'
    | 'lantern'
    | 'harp-blade'
    | 'kris-daggers'
    | 'karambit';
  headgear:
    | 'crown'
    | 'plume'
    | 'helm'
    | 'horns'
    | 'tiara'
    | 'hood'
    | 'visor'
    | 'goggles'
    | 'lotus'
    | 'circlet'
    | 'shadow-mask'
    | 'spiky-hair'
    | 'twin-tails';
  hasCapeOrWings: 'wings' | 'cape' | 'floating-rings' | 'none';
}

export interface HeroDef {
  id: string;
  name: string;
  title: string;
  role: HeroRole;
  difficultyLabel: string;
  description: string;
  portraitImage?: string;
  portraitCrop?: string;
  portraitAvatarScale?: number;
  portraitSliceScale?: number;
  reflectionCrop?: string;
  previewFrameCrop?: string;
  previewFrameScale?: number;
  passive: PassiveDef;
  stats: HeroStats;
  skills: [SkillDef, SkillDef, SkillDef]; // Skill 1, Skill 2, Ultimate
  visual: HeroVisualSpec;
}

export type ItemPassiveEffect =
  | 'none'
  | 'burn-aura'
  | 'armor-pierce'
  | 'crit-strike'
  | 'spell-vamp'
  | 'low-hp-shield'
  | 'mana-surge'
  | 'jungle-hunter'
  | 'rapid-fire'
  | 'thorns';

export type ItemActiveEffect = 'none' | 'barrier' | 'wind-rush' | 'arcane-nova';

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  price: number;
  description: string;
  iconKey?: string;
  passiveName?: string;
  passiveDescription?: string;
  passiveEffect?: ItemPassiveEffect;
  activeName?: string;
  activeDescription?: string;
  activeCooldown?: number;
  activeEffect?: ItemActiveEffect;
  bonuses: {
    attack?: number;
    magicPower?: number;
    maxHp?: number;
    maxMana?: number;
    defense?: number;
    magicDefense?: number;
    moveSpeed?: number;
    cooldownReduction?: number; // 0..0.4
    lifesteal?: number; // 0..0.3
    critChance?: number; // 0..0.5
    attackSpeed?: number; // 0..0.5 (reduces attackCooldown)
    hpRegen?: number;
    manaRegen?: number;
  };
  color: string;
}

export interface MathQuestion {
  id: string;
  category: MathCategory;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  difficulty: Difficulty;
}

export interface StudentProfile {
  name: string;
  absentNumber: string;
  selectedHeroId: string;
  selectedTopic: ActiveMathTopic;
  selectedBattleSpell?: BattleSpellId;
}

export interface SpawnConfig {
  minionStartSec: number; // default 30
  minionIntervalSec: number; // default 30
  smallCampRespawnSec: number; // default 35
  buffRespawnSec: number; // default 55
  turtleFirstSpawnSec: number; // default 45
  turtleRespawnSec: number; // default 60
  lordFirstSpawnSec: number; // default 120
  lordRespawnSec: number; // default 90
}

export interface GameSettings {
  difficulty: Difficulty;
  graphicsQuality: GraphicsQuality;
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  maxQuestionsPerMatch: number; // e.g., 5..25
  questionIntervalSec: number; // e.g., 15..45
  cameraDistance: number; // 16..30
  targetPriority?: TargetPriority;
  spawnConfig?: SpawnConfig;
}

export interface MathAnswerLog {
  questionId: string;
  category: MathCategory;
  questionText: string;
  selectedOption: string;
  correctOption: string;
  isCorrect: boolean;
  responseTimeSec: number;
  skillTriggered: string;
}

export interface MatchRecord {
  id: string;
  timestamp: string;
  studentName: string;
  absentNumber: string;
  heroId: string;
  heroName: string;
  topic: ActiveMathTopic;
  difficulty: Difficulty;
  result: 'Menang' | 'Kalah';
  durationSec: number;
  kills: number;
  deaths: number;
  assists: number;
  totalQuestions: number;
  correctAnswers: number;
  wrongAnswers: number;
  accuracyPercent: number;
  avgResponseTimeSec: number;
  maxCombo: number;
  mathScore: number; // 0 - 100 calculated independently
  answerLogs: MathAnswerLog[];
}

export interface FloatingUnitLabel {
  id: string;
  kind: 'hero' | 'tower' | 'base' | 'jungle' | 'minion' | 'lord';
  team: TeamSide | 'neutral';
  name: string;
  level?: number;
  hp: number;
  maxHp: number;
  mana?: number;
  maxMana?: number;
  shield?: number;
  screenX: number;
  screenY: number;
  visible: boolean;
  isPlayer?: boolean;
  isShielded?: boolean;
  isStunned?: boolean;
}

export interface MinimapUnit {
  id: string;
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  kind:
    | 'player'
    | 'ally'
    | 'enemy'
    | 'tower-blue'
    | 'tower-red'
    | 'base-blue'
    | 'base-red'
    | 'minion-blue'
    | 'minion-red'
    | 'jungle'
    | 'turtle'
    | 'lord';
}

export interface LiveDamagePopup {
  id: string;
  text: string;
  color: string;
  screenX: number;
  screenY: number;
  age: number;
}

export interface SkillSlotState {
  id: string;
  name: string;
  keyHint: 'Q' | 'E' | 'R';
  isUltimate: boolean;
  aimType: SkillAimType;
  level: number;
  maxLevel: number;
  canUpgrade: boolean;
  cooldownRemaining: number;
  maxCooldown: number;
  manaCost: number;
  canAfford: boolean;
  unlocked: boolean;
}

export interface ActiveBuffBadge {
  id: 'blue' | 'red' | 'turtle' | 'regen' | 'shield' | 'math';
  label: string;
  remainingSec: number;
}

export interface LiveHudState {
  matchTimeSec: number;
  blueKills: number;
  redKills: number;
  blueTowersAlive: number;
  redTowersAlive: number;
  blueBaseHp: number;
  blueBaseMaxHp: number;
  redBaseHp: number;
  redBaseMaxHp: number;
  redBaseShielded: boolean;
  blueBaseShielded: boolean;
  playerHeroId: string;
  playerName: string;
  playerLevel: number;
  playerXp: number;
  playerXpToNext: number;
  skillPoints: number;
  playerHp: number;
  playerMaxHp: number;
  playerShield: number;
  playerMana: number;
  playerMaxMana: number;
  playerGold: number;
  playerKills: number;
  playerDeaths: number;
  playerAssists: number;
  playerAttack: number;
  playerMagic: number;
  playerDefense: number;
  playerMagicDefense: number;
  playerCritChance: number;
  playerSpeed: number;
  playerAlive: boolean;
  playerStunned: boolean;
  respawnRemainingSec: number;
  isRecalling: boolean;
  recallProgress: number; // 0..1
  inBush: boolean;
  ownedItemIds: string[];
  skills: SkillSlotState[];
  battleSpellId: BattleSpellId;
  battleSpellCooldown: number;
  battleSpellMaxCooldown: number;
  regenCooldown: number;
  regenMaxCooldown: number;
  activeItemName: string | null;
  activeItemCooldown: number;
  activeItemMaxCooldown: number;
  activeBuffs: ActiveBuffBadge[];
  targetPriority: TargetPriority;
  mathCombo: number;
  questionsAnswered: number;
  questionsCorrect: number;
  maxQuestionsPerMatch: number;
  mathQuestReady: boolean;
  nextWaveInSec: number;
  turtleStatus: string;
  lordStatus: string;
  minimapUnits: MinimapUnit[];
  unitLabels: FloatingUnitLabel[];
  damagePopups: LiveDamagePopup[];
  killFeedText: string | null;
  matchEnded: boolean;
  winner: TeamSide | null;
}

export interface ActiveMathChallenge {
  question: MathQuestion;
  skillIndex: 0 | 1 | 2;
  skillName: string;
  isUltimate: boolean;
  challengeReason: 'skill' | 'objective' | 'quest';
  startedAtMs: number;
}

export interface MatchSummaryPayload {
  result: 'Menang' | 'Kalah';
  durationSec: number;
  kills: number;
  deaths: number;
  assists: number;
  answerLogs: MathAnswerLog[];
  maxCombo: number;
}
