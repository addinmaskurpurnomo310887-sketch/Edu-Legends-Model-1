import * as THREE from 'three';
import { AnimatedActorRig, JungleVisualKind } from '../game3d/models';
import {
  BattleSpellId,
  GameSettings,
  HeroDef,
  LaneId,
  LiveHudState,
  SpawnConfig,
  TeamSide,
} from '../types/game';

export const MAP_HALF = 66;
export const BLUE_SPAWN = new THREE.Vector3(-56, 0, 56);
export const RED_SPAWN = new THREE.Vector3(56, 0, -56);

export const TURTLE_PIT_POS = new THREE.Vector3(-19, 0, -19);
export const LORD_PIT_POS = new THREE.Vector3(19, 0, 19);

export const LANE_WAYPOINTS: Record<LaneId, THREE.Vector3[]> = {
  exp: [
    new THREE.Vector3(-54, 0, 50),
    new THREE.Vector3(-56, 0, 0),
    new THREE.Vector3(-56, 0, -54),
    new THREE.Vector3(0, 0, -56),
    new THREE.Vector3(52, 0, -54),
  ],
  mid: [
    new THREE.Vector3(-50, 0, 50),
    new THREE.Vector3(-25, 0, 25),
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(25, 0, -25),
    new THREE.Vector3(50, 0, -50),
  ],
  gold: [
    new THREE.Vector3(-50, 0, 54),
    new THREE.Vector3(0, 0, 56),
    new THREE.Vector3(56, 0, 56),
    new THREE.Vector3(56, 0, 0),
    new THREE.Vector3(54, 0, -52),
  ],
};

export interface BushZone {
  x: number;
  z: number;
  radius: number;
}

export const BUSH_ZONES: BushZone[] = [
  { x: -34, z: -8, radius: 4.5 },
  { x: 34, z: 8, radius: 4.5 },
  { x: -16, z: 2, radius: 4.2 },
  { x: 16, z: -2, radius: 4.2 },
  { x: -46, z: -28, radius: 4.0 },
  { x: 46, z: 28, radius: 4.0 },
  { x: -24, z: 46, radius: 4.0 },
  { x: 24, z: -46, radius: 4.0 },
];

export interface ObstacleCircle {
  x: number;
  z: number;
  radius: number;
}

export const STATIC_OBSTACLES: ObstacleCircle[] = [
  // Pit back-wall rock pillars so Turtle & Lord pits have real tactical shape
  { x: -25, z: -25, radius: 2.2 },
  { x: 25, z: 25, radius: 2.2 },
  // Jungle stone outcrops
  { x: -36, z: 12, radius: 1.5 },
  { x: -22, z: 34, radius: 1.5 },
  { x: 36, z: -12, radius: 1.5 },
  { x: 22, z: -34, radius: 1.5 },
];

export type HeroAnimState =
  | 'idle'
  | 'walk'
  | 'basicAttack'
  | 'skill1'
  | 'skill2'
  | 'ultimate'
  | 'hit'
  | 'stunned'
  | 'recall'
  | 'death';

export type AIState =
  | 'lane'
  | 'farm'
  | 'jungle'
  | 'gank'
  | 'teamfight'
  | 'objective'
  | 'push'
  | 'retreat';

export interface DotEffect {
  sourceId: string;
  damagePerSec: number;
  remaining: number;
  isMagic: boolean;
  tickAccum: number;
}

export interface HeroEntity {
  id: string;
  def: HeroDef;
  team: TeamSide;
  isPlayer: boolean;
  lane: LaneId;
  rig: AnimatedActorRig;
  pos: THREE.Vector3;
  facing: number;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  shield: number;
  attack: number;
  magicPower: number;
  defense: number;
  magicDefense: number;
  moveSpeed: number;
  attackRange: number;
  attackCooldown: number;
  attackSpeedBonus: number;
  critChance: number;
  cooldownReduction: number;
  lifesteal: number;
  bonusHpRegen: number;
  bonusManaRegen: number;
  level: number;
  xp: number;
  xpToNext: number;
  skillPoints: number;
  skillLevels: [number, number, number]; // Q (1..5), E (1..5), R (0..3)
  gold: number;
  kills: number;
  deaths: number;
  assists: number;
  ownedItemIds: string[];
  skillCooldowns: [number, number, number];
  battleSpellId: BattleSpellId;
  battleSpellCooldown: number;
  regenCooldown: number;
  activeItemCooldown: number;
  emergencyShieldCooldown: number;
  burnAuraAccum: number;
  attackTimer: number;
  alive: boolean;
  respawnTimer: number;
  deathAnimTimer: number;
  slowTimer: number;
  stunTimer: number;
  speedBuffTimer: number;
  blueBuffTimer: number;
  redBuffTimer: number;
  turtleBuffTimer: number;
  regenBuffTimer: number;
  mathBuffTimer: number;
  dots: DotEffect[];
  animState: HeroAnimState;
  attackAnimTimer: number;
  skillAnimTimer: number;
  activeSkillAnimIdx: 0 | 1 | 2;
  hitFlashTimer: number;
  walkPhase: number;
  isMoving: boolean;
  inBush: boolean;
  recalling: boolean;
  recallTimer: number;
  aiState: AIState;
  aiWaypointIdx: number;
  aiRetreating: boolean;
  aiDecisionTimer: number;
  aiTargetPos: THREE.Vector3 | null;
  lastDamagerId: string | null;
  lastDamagedTime: number;
  moveTarget: THREE.Vector3 | null;
  targetEntityId: string | null;
}

export interface MinionEntity {
  id: string;
  team: TeamSide;
  lane: LaneId;
  minionType: 'melee' | 'ranged' | 'siege';
  mesh: THREE.Group;
  pos: THREE.Vector3;
  hp: number;
  maxHp: number;
  attack: number;
  range: number;
  speed: number;
  goldValue: number;
  xpValue: number;
  waypointIdx: number;
  attackTimer: number;
  alive: boolean;
}

export interface TowerEntity {
  id: string;
  team: TeamSide;
  lane: LaneId;
  tier: 1 | 2 | 3;
  pos: THREE.Vector3;
  hp: number;
  maxHp: number;
  attack: number;
  range: number;
  attackTimer: number;
  aggroHeroId: string | null;
  aggroTimer: number;
  alive: boolean;
  group: THREE.Group;
  crystal: THREE.Mesh;
  ring: THREE.Mesh;
  shieldDome: THREE.Mesh;
}

export interface BaseEntity {
  id: string;
  team: TeamSide;
  pos: THREE.Vector3;
  hp: number;
  maxHp: number;
  alive: boolean;
  group: THREE.Group;
  crystal: THREE.Mesh;
  ringA: THREE.Mesh;
  ringB: THREE.Mesh;
  shieldDome: THREE.Mesh;
}

export type JungleCampKind = 'small' | 'blue-buff' | 'red-buff' | 'turtle' | 'lord';

export interface JungleEntity {
  id: string;
  name: string;
  campKind: JungleCampKind;
  visualKind: JungleVisualKind;
  teamSide: TeamSide | 'neutral';
  spawnPos: THREE.Vector3;
  pos: THREE.Vector3;
  hp: number;
  maxHp: number;
  attack: number;
  alive: boolean;
  spawnedOnce: boolean;
  initialSpawnSec: number;
  respawnDelaySec: number;
  respawnTimer: number;
  attackTimer: number;
  mesh: THREE.Group;
}

export interface AlliedLordEntity {
  id: string;
  team: TeamSide;
  lane: LaneId;
  mesh: THREE.Group;
  pos: THREE.Vector3;
  hp: number;
  maxHp: number;
  attack: number;
  range: number;
  speed: number;
  waypointIdx: number;
  attackTimer: number;
  alive: boolean;
}

export interface ProjectileEntity {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  targetPos: THREE.Vector3;
  targetId: string | null;
  sourceId: string;
  sourceTeam: TeamSide;
  speed: number;
  damage: number;
  isMagic: boolean;
  aoeRadius: number;
  slowDuration: number;
  stunDuration: number;
  dotDamagePerSec: number;
  dotDuration: number;
  critChance: number;
  alive: boolean;
  age: number;
}

export interface VfxRingEntity {
  mesh: THREE.Mesh;
  age: number;
  maxAge: number;
  startScale: number;
  endScale: number;
}

export interface WorldPopup {
  id: string;
  text: string;
  color: string;
  pos: THREE.Vector3;
  age: number;
}

export interface TargetRef {
  id: string;
  kind: 'hero' | 'minion' | 'tower' | 'base' | 'jungle' | 'lord';
  pos: THREE.Vector3;
}

export interface ArenaCallbacks {
  onHudUpdate: (hud: LiveHudState) => void;
  onTriggerMathChallenge: (
    skillIndex: 0 | 1 | 2,
    skillName: string,
    isUltimate: boolean,
    reason: 'skill' | 'objective' | 'quest'
  ) => void;
  onMatchEnd: (
    winner: TeamSide,
    stats: { durationSec: number; kills: number; deaths: number; assists: number }
  ) => void;
}

export interface EngineWorld {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  settings: GameSettings;
  spawnConfig: SpawnConfig;
  shadowTex: THREE.CanvasTexture;

  heroes: HeroEntity[];
  minions: MinionEntity[];
  towers: TowerEntity[];
  bases: Record<TeamSide, BaseEntity>;
  jungles: JungleEntity[];
  alliedLords: AlliedLordEntity[];
  projectiles: ProjectileEntity[];
  vfxRings: VfxRingEntity[];
  popups: WorldPopup[];

  playerHero: HeroEntity;
  matchTimeSec: number;
  blueKills: number;
  redKills: number;
  killFeedText: string | null;
  killFeedTimer: number;
  matchEnded: boolean;
  mathCombo: number;

  nextId: (prefix: string) => string;
  addWorldPopup: (pos: THREE.Vector3, text: string, color: string) => void;
  spawnVfxRing: (
    x: number,
    z: number,
    startScale: number,
    endScale: number,
    colorHex: number,
    maxAge: number
  ) => void;
  spawnProjectile: (params: {
    sourceId: string;
    sourceTeam: TeamSide;
    startPos: THREE.Vector3;
    targetPos: THREE.Vector3;
    targetId: string | null;
    speed: number;
    damage: number;
    isMagic: boolean;
    aoeRadius?: number;
    slowDuration?: number;
    stunDuration?: number;
    dotDamagePerSec?: number;
    dotDuration?: number;
    critChance?: number;
    colorHex: number;
  }) => void;
  setKillFeed: (text: string, durationSec?: number) => void;
  onJungleKilled: (j: JungleEntity, killer: HeroEntity | null) => void;
  triggerObjectiveMathBonus: (objectiveName: string) => void;
  onMatchWin: (winner: TeamSide) => void;
}
