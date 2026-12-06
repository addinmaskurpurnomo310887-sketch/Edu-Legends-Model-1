import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HEROES, getHeroById } from '../data/heroes';
import { CameraController } from '../engine/CameraController';
import {
  ArenaCallbacks,
  BLUE_SPAWN,
  BUSH_ZONES,
  BaseEntity,
  EngineWorld,
  HeroEntity,
  LANE_WAYPOINTS,
  LORD_PIT_POS,
  MAP_HALF,
  ProjectileEntity,
  RED_SPAWN,
  STATIC_OBSTACLES,
  TURTLE_PIT_POS,
  TowerEntity,
  VfxRingEntity,
  WorldPopup,
} from '../engine/EngineTypes';
import {
  createArenaFloorTexture,
  createContactShadowTexture,
  createLaneStoneTexture,
  detectSoftwareWebGL,
} from '../game3d/materials';
import {
  createBaseModel,
  createHeroModel,
  createTowerModel,
} from '../game3d/models';
import { soundEngine } from '../services/audio';
import { DEFAULT_SPAWN_CONFIG } from '../services/storage';
import { AISystem } from '../systems/AISystem';
import { AbilitySystem } from '../systems/AbilitySystem';
import { BaseSystem } from '../systems/BaseSystem';
import { BuffSystem } from '../systems/BuffSystem';
import { CombatSystem } from '../systems/CombatSystem';
import { HeroController } from '../systems/HeroController';
import { ItemSystem } from '../systems/ItemSystem';
import { JungleSystem } from '../systems/JungleSystem';
import { LevelSystem } from '../systems/LevelSystem';
import { MathSystem } from '../systems/MathSystem';
import { MinionSystem } from '../systems/MinionSystem';
import { TurretSystem } from '../systems/TurretSystem';
import {
  BattleSpellId,
  FloatingUnitLabel,
  GameSettings,
  GraphicsQuality,
  HeroDef,
  LaneId,
  LiveDamagePopup,
  MinimapUnit,
  SpawnConfig,
  TargetPriority,
  TeamSide,
} from '../types/game';

const _v3A = new THREE.Vector3();
const _v3B = new THREE.Vector3();
const _v3Proj = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

export class MatchManager implements EngineWorld {
  private container: HTMLElement;
  private callbacks: ArenaCallbacks;
  public settings: GameSettings;
  public spawnConfig: SpawnConfig;
  private playerHeroDef: HeroDef;
  private playerBattleSpell: BattleSpellId;

  private renderer!: THREE.WebGLRenderer;
  public scene!: THREE.Scene;
  public camera!: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;

  public shadowTex!: THREE.CanvasTexture;
  private floorTex!: THREE.CanvasTexture;
  private laneTex!: THREE.CanvasTexture;
  private riverMesh!: THREE.Mesh;

  public heroes: HeroEntity[] = [];
  public minions: EngineWorld['minions'] = [];
  public towers: TowerEntity[] = [];
  public bases: Record<TeamSide, BaseEntity> = {} as Record<TeamSide, BaseEntity>;
  public jungles: EngineWorld['jungles'] = [];
  public alliedLords: EngineWorld['alliedLords'] = [];
  public projectiles: ProjectileEntity[] = [];
  public vfxRings: VfxRingEntity[] = [];
  public popups: WorldPopup[] = [];

  public playerHero!: HeroEntity;
  private paused = false;
  public matchEnded = false;
  public matchTimeSec = 0;
  public blueKills = 0;
  public redKills = 0;
  public killFeedText: string | null = null;
  public killFeedTimer = 0;
  public mathCombo = 0;

  // Modular Subsystems
  private cameraCtrl: CameraController;
  private buffSystem: BuffSystem;
  private levelSystem: LevelSystem;
  private itemSystem: ItemSystem;
  private turretSystem: TurretSystem;
  private baseSystem: BaseSystem;
  private combatSystem: CombatSystem;
  private abilitySystem!: AbilitySystem;
  private heroController: HeroController;
  private minionSystem: MinionSystem;
  private jungleSystem: JungleSystem;
  private aiSystem!: AISystem;
  private mathSystem!: MathSystem;

  // Input states
  private keys: Record<string, boolean> = {};
  private joystickVec = { x: 0, y: 0 };
  private lastHudEmit = 0;
  private lastTickTime = 0;
  private idCounter = 1;

  // Shared geometries
  private projGeo = new THREE.SphereGeometry(0.32, 8, 8);
  private ringGeo = new THREE.RingGeometry(0.75, 1.0, 28);

  constructor(
    container: HTMLElement,
    playerHeroId: string,
    settings: GameSettings,
    callbacks: ArenaCallbacks,
    playerBattleSpell: BattleSpellId = 'flicker'
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.settings = { ...settings };
    this.spawnConfig = { ...DEFAULT_SPAWN_CONFIG, ...(settings.spawnConfig || {}) };
    this.playerHeroDef = getHeroById(playerHeroId);
    this.playerBattleSpell = playerBattleSpell;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.cameraCtrl = new CameraController();
    this.buffSystem = new BuffSystem();
    this.levelSystem = new LevelSystem();
    this.itemSystem = new ItemSystem();
    this.turretSystem = new TurretSystem();
    this.baseSystem = new BaseSystem();
    this.combatSystem = new CombatSystem(
      this.levelSystem,
      this.itemSystem,
      this.turretSystem,
      this.baseSystem
    );
    this.heroController = new HeroController(this.combatSystem);
    this.minionSystem = new MinionSystem(this.combatSystem, this.heroController);
    this.jungleSystem = new JungleSystem(
      this.combatSystem,
      this.levelSystem,
      this.heroController
    );

    this.initScene();

    this.abilitySystem = new AbilitySystem(
      this.scene,
      this.combatSystem,
      this.levelSystem,
      this.buffSystem
    );
    this.aiSystem = new AISystem(
      this.combatSystem,
      this.abilitySystem,
      this.itemSystem,
      this.heroController
    );
    this.mathSystem = new MathSystem(this.callbacks, this.abilitySystem, this.levelSystem);

    this.buildArenaEnvironment();
    this.spawnObjectives();
    this.spawnAllHeroes();
    this.jungleSystem.spawnCamps(this);
    this.minionSystem.reset(this);

    this.cameraCtrl.snapTo(this.playerHero.pos, this.camera, this.settings.cameraDistance || 22);
    this.bindInputListeners();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.lastTickTime = performance.now();
    this.emitHud();
    this.scheduleNextFrame();
  }

  public nextId(prefix: string): string {
    return `${prefix}-${this.idCounter++}`;
  }

  public setKillFeed(text: string, durationSec = 4.0): void {
    this.killFeedText = text;
    this.killFeedTimer = durationSec;
  }

  public onJungleKilled(j: EngineWorld['jungles'][number], killer: HeroEntity | null): void {
    this.jungleSystem.handleJungleKilled(this, j, killer);
  }

  public triggerObjectiveMathBonus(objectiveName: string): void {
    this.mathSystem.startObjectiveChallenge(this, objectiveName);
  }

  public onMatchWin(winner: TeamSide): void {
    if (this.matchEnded) return;
    this.matchEnded = true;
    this.emitHud();
    this.callbacks.onMatchEnd(winner, {
      durationSec: Math.round(this.matchTimeSec),
      kills: this.playerHero.kills,
      deaths: this.playerHero.deaths,
      assists: this.playerHero.assists,
    });
  }

  private initScene(): void {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && this.settings.graphicsQuality !== 'Low',
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.applyGraphicsQuality(this.settings.graphicsQuality);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color('#0c1729');
    this.scene.background = skyColor;
    this.scene.fog = new THREE.FogExp2('#0c1729', 0.0052);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.5, 240);
    this.cameraCtrl.snapTo(BLUE_SPAWN, this.camera, this.settings.cameraDistance || 22);

    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.85);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4dc, 1.85);
    sun.position.set(42, 68, 36);
    sun.castShadow = !this.isSoftwareGl;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 180;
    const d = 72;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight(0x38bdf8, 0.45);
    rim.position.set(-50, 35, -45);
    this.scene.add(rim);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.shadowTex = createContactShadowTexture();
    this.floorTex = createArenaFloorTexture(maxAniso);
    this.laneTex = createLaneStoneTexture(maxAniso);
  }

  public applyGraphicsQuality(quality: GraphicsQuality): void {
    this.settings.graphicsQuality = quality;
    if (!this.renderer) return;
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      return;
    }
    const maxDpr = quality === 'High' ? 2 : quality === 'Medium' ? 1.5 : 1;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.shadowMap.enabled = quality !== 'Low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  public updateSettings(next: GameSettings): void {
    this.settings = { ...next };
    if (next.spawnConfig) {
      this.spawnConfig = { ...DEFAULT_SPAWN_CONFIG, ...next.spawnConfig };
    }
    this.applyGraphicsQuality(next.graphicsQuality);
  }

  private buildArenaEnvironment(): void {
    const terrain = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({
        map: this.floorTex,
        roughness: 0.88,
        metalness: 0.05,
      })
    );
    terrain.rotation.x = -Math.PI / 2;
    terrain.receiveShadow = true;
    this.scene.add(terrain);

    // River diagonal band
    const riverMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0369a1,
      emissiveIntensity: 0.35,
      roughness: 0.16,
      metalness: 0.65,
      transparent: true,
      opacity: 0.88,
    });
    this.riverMesh = new THREE.Mesh(new THREE.PlaneGeometry(14, 196), riverMat);
    this.riverMesh.rotation.x = -Math.PI / 2;
    this.riverMesh.rotation.z = Math.PI / 4;
    this.riverMesh.position.y = 0.025;
    this.scene.add(this.riverMesh);

    // Turtle & Lord Pit sacred stone rings
    const makePit = (pos: THREE.Vector3, colorHex: number) => {
      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(7.2, 24),
        new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          roughness: 0.7,
          metalness: 0.25,
        })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(pos.x, 0.045, pos.z);
      this.scene.add(floor);

      const rimRing = new THREE.Mesh(
        new THREE.RingGeometry(6.8, 7.3, 28),
        new THREE.MeshBasicMaterial({
          color: colorHex,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
        })
      );
      rimRing.rotation.x = -Math.PI / 2;
      rimRing.position.set(pos.x, 0.06, pos.z);
      this.scene.add(rimRing);
    };
    makePit(TURTLE_PIT_POS, 0x34d399);
    makePit(LORD_PIT_POS, 0xc084fc);

    // Stone Lane Roads
    const laneMat = new THREE.MeshStandardMaterial({
      map: this.laneTex,
      roughness: 0.78,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    const addLaneSegment = (x1: number, z1: number, x2: number, z2: number, width = 8.4) => {
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, len), laneMat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.rotation.z = -Math.atan2(dx, dz);
      mesh.position.set((x1 + x2) / 2, 0.04, (z1 + z2) / 2);
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    };

    addLaneSegment(-56, 56, -56, -56);
    addLaneSegment(-56, -56, 56, -56);
    addLaneSegment(-56, 56, 56, 56);
    addLaneSegment(56, 56, 56, -56);
    addLaneSegment(-56, 56, 56, -56, 9.2);

    // 3 Stone Bridges
    const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.6, metalness: 0.25 });
    const addBridge = (x: number, z: number, rotY: number) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.35, 16), bridgeMat);
      b.position.set(x, 0.12, z);
      b.rotation.y = rotY;
      b.receiveShadow = true;
      this.scene.add(b);
    };
    addBridge(0, 0, Math.PI / 4);
    addBridge(-56, -56, Math.PI / 4);
    addBridge(56, 56, Math.PI / 4);

    // Sanctuary Fountains
    const makePad = (pos: THREE.Vector3, color: number) => {
      const pad = new THREE.Mesh(
        new THREE.CircleGeometry(8.5, 24),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.24, depthWrite: false })
      );
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(pos.x, 0.06, pos.z);
      this.scene.add(pad);
    };
    makePad(BLUE_SPAWN, 0x38bdf8);
    makePad(RED_SPAWN, 0xf43f5e);

    // Bushes
    const bushLeafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85, metalness: 0.05 });
    BUSH_ZONES.forEach((b) => {
      const grp = new THREE.Group();
      grp.position.set(b.x, 0, b.z);
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const r = i === 0 ? 0 : b.radius * 0.45;
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(b.radius * 0.38, 0), bushLeafMat);
        puff.position.set(Math.cos(ang) * r, 0.75, Math.sin(ang) * r);
        puff.scale.y = 0.72;
        grp.add(puff);
      }
      this.scene.add(grp);
    });

    // Static obstacle stone outcrops (aligned with collision table)
    const outcropMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85, metalness: 0.15 });
    STATIC_OBSTACLES.forEach((obs) => {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(obs.radius, 0), outcropMat);
      rock.position.set(obs.x, obs.radius * 0.65, obs.z);
      rock.castShadow = true;
      rock.receiveShadow = true;
      this.scene.add(rock);
    });

    // Instanced Trees & Perimeter Forest
    const treePositions: Array<[number, number, number]> = [
      [-40, 20, 0.9], [-16, 40, 0.95],
      [-38, -22, 1.05], [-44, -36, 0.9], [-22, -40, 1.0],
      [40, -20, 0.9], [16, -40, 0.95],
      [38, 22, 1.05], [44, 36, 0.9], [22, 40, 1.0],
    ];
    for (let i = 0; i < 44; i++) {
      const ang = (i / 44) * Math.PI * 2;
      const dist = 76 + (i % 3) * 6;
      treePositions.push([Math.cos(ang) * dist, Math.sin(ang) * dist, 1.1 + (i % 4) * 0.15]);
    }

    const trunkGeo = new THREE.CylinderGeometry(0.35, 0.5, 2.4, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
    const crownGeo = new THREE.ConeGeometry(1.9, 3.8, 7);
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.8 });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treePositions.length);
    trunks.castShadow = true;
    crowns.castShadow = true;

    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    treePositions.forEach(([x, z, s], idx) => {
      dummy.position.set(x, 1.2 * s, z);
      dummy.scale.setScalar(s);
      dummy.rotation.y = idx * 0.7;
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(x, 3.6 * s, z);
      dummy.updateMatrix();
      crowns.setMatrixAt(idx, dummy.matrix);

      tint.setHSL(0.36 + (idx % 5) * 0.015, 0.55, 0.28 + (idx % 3) * 0.04);
      crowns.setColorAt(idx, tint);
    });
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    this.scene.add(trunks, crowns);

    // Perimeter Boundary Rocks
    const rockGeo = new THREE.DodecahedronGeometry(2.6, 0);
    const rockCount = 32;
    const rocks = new THREE.InstancedMesh(rockGeo, outcropMat, rockCount);
    for (let i = 0; i < rockCount; i++) {
      const ang = (i / rockCount) * Math.PI * 2;
      const dist = 73 + (i % 2) * 4;
      dummy.position.set(Math.cos(ang) * dist, 1.0, Math.sin(ang) * dist);
      dummy.scale.set(1.2, 0.85 + (i % 3) * 0.25, 1.2);
      dummy.rotation.set(i * 0.3, i * 0.8, 0);
      dummy.updateMatrix();
      rocks.setMatrixAt(i, dummy.matrix);
    }
    rocks.computeBoundingSphere();
    this.scene.add(rocks);
  }

  private spawnObjectives(): void {
    const towerSpecs: Array<{ team: TeamSide; lane: LaneId; tier: 1 | 2 | 3; x: number; z: number }> = [
      // Blue EXP
      { team: 'blue', lane: 'exp', tier: 3, x: -56, z: 36 },
      { team: 'blue', lane: 'exp', tier: 2, x: -56, z: 12 },
      { team: 'blue', lane: 'exp', tier: 1, x: -56, z: -24 },
      // Blue Mid
      { team: 'blue', lane: 'mid', tier: 3, x: -40, z: 40 },
      { team: 'blue', lane: 'mid', tier: 2, x: -26, z: 26 },
      { team: 'blue', lane: 'mid', tier: 1, x: -13, z: 13 },
      // Blue Gold
      { team: 'blue', lane: 'gold', tier: 3, x: -36, z: 56 },
      { team: 'blue', lane: 'gold', tier: 2, x: -12, z: 56 },
      { team: 'blue', lane: 'gold', tier: 1, x: 24, z: 56 },
      // Red EXP
      { team: 'red', lane: 'exp', tier: 1, x: -24, z: -56 },
      { team: 'red', lane: 'exp', tier: 2, x: 12, z: -56 },
      { team: 'red', lane: 'exp', tier: 3, x: 36, z: -56 },
      // Red Mid
      { team: 'red', lane: 'mid', tier: 1, x: 13, z: -13 },
      { team: 'red', lane: 'mid', tier: 2, x: 26, z: -26 },
      { team: 'red', lane: 'mid', tier: 3, x: 40, z: -40 },
      // Red Gold
      { team: 'red', lane: 'gold', tier: 1, x: 56, z: 24 },
      { team: 'red', lane: 'gold', tier: 2, x: 56, z: -12 },
      { team: 'red', lane: 'gold', tier: 3, x: 56, z: -36 },
    ];

    towerSpecs.forEach((spec) => {
      const model = createTowerModel(spec.team);
      model.group.position.set(spec.x, 0, spec.z);
      this.scene.add(model.group);
      const maxHp = spec.tier === 1 ? 1850 : spec.tier === 2 ? 2250 : 2700;
      this.towers.push({
        id: `tower-${spec.team}-${spec.lane}-${spec.tier}`,
        team: spec.team,
        lane: spec.lane,
        tier: spec.tier,
        pos: new THREE.Vector3(spec.x, 0, spec.z),
        hp: maxHp,
        maxHp,
        attack: 140 + spec.tier * 22,
        range: 12.5,
        attackTimer: 0,
        aggroHeroId: null,
        aggroTimer: 0,
        alive: true,
        ...model,
      });
    });

    (['blue', 'red'] as TeamSide[]).forEach((team) => {
      const pos = team === 'blue' ? BLUE_SPAWN.clone() : RED_SPAWN.clone();
      const model = createBaseModel(team);
      model.group.position.copy(pos);
      this.scene.add(model.group);
      this.bases[team] = {
        id: `base-${team}`,
        team,
        pos,
        hp: 4600,
        maxHp: 4600,
        alive: true,
        ...model,
      };
    });
  }

  private spawnAllHeroes(): void {
    const others = HEROES.filter((h) => h.id !== this.playerHeroDef.id);
    const blueAllies = others.slice(0, 4);
    const redEnemies = others.slice(4, 9);
    while (redEnemies.length < 5) {
      redEnemies.push(HEROES[redEnemies.length % HEROES.length]);
    }

    const lanes: LaneId[] = ['mid', 'exp', 'gold', 'exp', 'gold'];

    const blueDefs = [this.playerHeroDef, ...blueAllies];
    blueDefs.forEach((def, idx) => {
      const isPlayer = idx === 0;
      const offset = new THREE.Vector3((idx - 2) * 2.4, 0, (idx % 2) * 2.2 - 3);
      const spawn = BLUE_SPAWN.clone().add(offset);
      const hero = this.createHeroEntity(def, 'blue', isPlayer, lanes[idx], spawn);
      this.heroes.push(hero);
      if (isPlayer) this.playerHero = hero;
    });

    redEnemies.forEach((def, idx) => {
      const offset = new THREE.Vector3((idx - 2) * 2.4, 0, (idx % 2) * 2.2 + 3);
      const spawn = RED_SPAWN.clone().add(offset);
      const hero = this.createHeroEntity(def, 'red', false, lanes[idx], spawn);
      this.heroes.push(hero);
    });
  }

  private createHeroEntity(
    def: HeroDef,
    team: TeamSide,
    isPlayer: boolean,
    lane: LaneId,
    spawnPos: THREE.Vector3
  ): HeroEntity {
    const rig = createHeroModel(def, team, isPlayer, this.shadowTex);
    rig.root.position.copy(spawnPos);
    this.scene.add(rig.root);

    const spellChoices: BattleSpellId[] = ['flicker', 'execute', 'revitalize', 'sprint'];
    const botSpell: BattleSpellId =
      def.role === 'Assassin'
        ? 'execute'
        : def.role === 'Tank' || def.role === 'Support'
        ? 'revitalize'
        : spellChoices[Math.floor(Math.random() * spellChoices.length)];

    return {
      id: this.nextId(`hero-${team}-${def.id}`),
      def,
      team,
      isPlayer,
      lane,
      rig,
      pos: spawnPos.clone(),
      facing: team === 'blue' ? -Math.PI * 0.75 : Math.PI * 0.25,
      hp: def.stats.maxHp,
      maxHp: def.stats.maxHp,
      mana: def.stats.maxMana,
      maxMana: def.stats.maxMana,
      shield: 0,
      attack: def.stats.attack,
      magicPower: def.stats.magicPower,
      defense: def.stats.defense,
      magicDefense: def.stats.magicDefense ?? Math.round(def.stats.defense * 0.75),
      moveSpeed: def.stats.moveSpeed,
      attackRange: def.stats.attackRange,
      attackCooldown: def.stats.attackCooldown,
      attackSpeedBonus: 0,
      critChance: def.stats.critChance ?? 0.08,
      cooldownReduction: 0,
      lifesteal: 0,
      bonusHpRegen: 0,
      bonusManaRegen: 0,
      level: 1,
      xp: 0,
      xpToNext: 180,
      skillPoints: 1,
      skillLevels: [1, 1, 0],
      gold: 380,
      kills: 0,
      deaths: 0,
      assists: 0,
      ownedItemIds: [],
      skillCooldowns: [0, 0, 0],
      battleSpellId: isPlayer ? this.playerBattleSpell : botSpell,
      battleSpellCooldown: 0,
      regenCooldown: 0,
      activeItemCooldown: 0,
      emergencyShieldCooldown: 0,
      burnAuraAccum: 0,
      attackTimer: 0,
      alive: true,
      respawnTimer: 0,
      deathAnimTimer: 0,
      slowTimer: 0,
      stunTimer: 0,
      speedBuffTimer: 0,
      blueBuffTimer: 0,
      redBuffTimer: 0,
      turtleBuffTimer: 0,
      regenBuffTimer: 0,
      mathBuffTimer: 0,
      dots: [],
      animState: 'idle',
      attackAnimTimer: 0,
      skillAnimTimer: 0,
      activeSkillAnimIdx: 0,
      hitFlashTimer: 0,
      walkPhase: 0,
      isMoving: false,
      inBush: false,
      recalling: false,
      recallTimer: 0,
      aiState: 'lane',
      aiWaypointIdx: team === 'blue' ? 1 : LANE_WAYPOINTS[lane].length - 2,
      aiRetreating: false,
      aiDecisionTimer: 0.4,
      aiTargetPos: null,
      lastDamagerId: null,
      lastDamagedTime: 0,
      moveTarget: null,
      targetEntityId: null,
    };
  }

  public spawnProjectile(params: {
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
  }): void {
    const mat = new THREE.MeshBasicMaterial({ color: params.colorHex });
    const mesh = new THREE.Mesh(this.projGeo, mat);
    mesh.position.copy(params.startPos);
    const aoe = params.aoeRadius || 0;
    if (aoe > 0) mesh.scale.setScalar(1.35);
    this.scene.add(mesh);

    this.projectiles.push({
      mesh,
      pos: params.startPos,
      targetPos: params.targetPos,
      targetId: params.targetId,
      sourceId: params.sourceId,
      sourceTeam: params.sourceTeam,
      speed: params.speed,
      damage: params.damage,
      isMagic: params.isMagic,
      aoeRadius: aoe,
      slowDuration: params.slowDuration || 0,
      stunDuration: params.stunDuration || 0,
      dotDamagePerSec: params.dotDamagePerSec || 0,
      dotDuration: params.dotDuration || 0,
      critChance: params.critChance || 0,
      alive: true,
      age: 0,
    });
  }

  public spawnVfxRing(
    x: number,
    z: number,
    startScale: number,
    endScale: number,
    colorHex: number,
    maxAge: number
  ): void {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.ringGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.14, z);
    mesh.scale.setScalar(startScale);
    this.scene.add(mesh);
    this.vfxRings.push({ mesh, age: 0, maxAge, startScale, endScale });
  }

  public addWorldPopup(pos: THREE.Vector3, text: string, color: string): void {
    if (this.popups.length > 28) this.popups.shift();
    this.popups.push({
      id: this.nextId('pop'),
      text,
      color,
      pos: pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.2, 2.8, 0)),
      age: 0,
    });
  }

  private bindInputListeners(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointerdown', this.handleCanvasPointerDown);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
  }

  private unbindInputListeners(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('pointerdown', this.handleCanvasPointerDown);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.disposed || this.matchEnded) return;
    const code = e.code;
    this.keys[code] = true;

    if (this.paused || this.mathSystem.isPaused()) return;
    if (code === 'Space') {
      e.preventDefault();
      this.triggerPlayerBasicAttack();
    } else if (code === 'KeyQ') {
      this.requestPlayerSkill(0);
    } else if (code === 'KeyE') {
      this.requestPlayerSkill(1);
    } else if (code === 'KeyR') {
      this.requestPlayerSkill(2);
    } else if (code === 'KeyF') {
      this.triggerBattleSpell();
    } else if (code === 'KeyG') {
      this.triggerRegen();
    } else if (code === 'KeyC') {
      this.triggerActiveItem();
    } else if (code === 'KeyT') {
      this.startRecall();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys[e.code] = false;
  };

  private handleCanvasPointerDown = (e: PointerEvent): void => {
    if (this.paused || this.mathSystem.isPaused() || this.matchEnded || !this.playerHero.alive) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    _raycaster.setFromCamera(_pointerNdc, this.camera);
    if (_raycaster.ray.intersectPlane(_groundPlane, _v3A)) {
      _v3A.x = THREE.MathUtils.clamp(_v3A.x, -MAP_HALF, MAP_HALF);
      _v3A.z = THREE.MathUtils.clamp(_v3A.z, -MAP_HALF, MAP_HALF);

      const clickedTarget = this.findEnemyNearPoint(_v3A, 4.0);
      if (clickedTarget) {
        this.playerHero.targetEntityId = clickedTarget.id;
        this.playerHero.moveTarget = null;
        this.triggerPlayerBasicAttack();
      } else {
        this.playerHero.targetEntityId = null;
        this.playerHero.moveTarget = _v3A.clone();
        this.playerHero.recalling = false;
        this.spawnVfxRing(_v3A.x, _v3A.z, 0.25, 1.3, 0x38bdf8, 0.35);
      }
    }
  };

  // ================= PUBLIC PLAYER API =================
  public setJoystick(x: number, y: number): void {
    this.joystickVec.x = x;
    this.joystickVec.y = y;
    if (Math.hypot(x, y) > 0.1) {
      this.playerHero.moveTarget = null;
      this.playerHero.recalling = false;
    }
  }

  public setSkillAim(skillIndex: 0 | 1 | 2, dx: number, dy: number, active: boolean): void {
    this.abilitySystem.updateAimPreview(this.playerHero, skillIndex, dx, dy, active);
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  public setTargetPriority(priority: TargetPriority): void {
    this.settings.targetPriority = priority;
    this.emitHud();
  }

  public startRecall(): void {
    if (!this.playerHero.alive || this.paused || this.mathSystem.isPaused() || this.matchEnded) return;
    if (this.playerHero.stunTimer > 0) return;
    this.playerHero.recalling = true;
    this.playerHero.recallTimer = 0;
    this.playerHero.moveTarget = null;
    soundEngine.playRecall();
  }

  public triggerBattleSpell(): void {
    if (this.paused || this.mathSystem.isPaused() || this.matchEnded) return;
    this.combatSystem.triggerBattleSpell(this, this.playerHero);
    this.emitHud();
  }

  public triggerRegen(): void {
    if (this.paused || this.mathSystem.isPaused() || this.matchEnded) return;
    this.combatSystem.triggerRegenSkill(this, this.playerHero);
    this.emitHud();
  }

  public triggerActiveItem(): void {
    if (this.paused || this.mathSystem.isPaused() || this.matchEnded) return;
    this.itemSystem.triggerActiveItem(this, this.playerHero, (caster, r, d) => {
      this.combatSystem.applyAreaDamage(this, caster, caster.pos, r, d, true, { isSkill: true });
    });
    this.emitHud();
  }

  public upgradeSkill(skillIndex: 0 | 1 | 2): void {
    if (this.levelSystem.upgradeSkill(this, this.playerHero, skillIndex)) {
      this.emitHud();
    }
  }

  public buyItem(itemId: string): boolean {
    const ok = this.itemSystem.buyItem(this, this.playerHero, itemId);
    if (ok) this.emitHud();
    return ok;
  }

  public sellItem(slotIndex: number): boolean {
    const ok = this.itemSystem.sellItem(this, this.playerHero, slotIndex);
    if (ok) this.emitHud();
    return ok;
  }

  public startMathQuest(): void {
    this.mathSystem.startQuestChallenge(this);
  }

  public triggerPlayerBasicAttack(): void {
    if (!this.playerHero.alive || this.paused || this.mathSystem.isPaused() || this.matchEnded) return;
    if (this.playerHero.stunTimer > 0) return;
    this.playerHero.recalling = false;

    const target =
      this.combatSystem.findEntityById(this, this.playerHero.targetEntityId) ||
      this.combatSystem.findBestTargetForHero(this, this.playerHero, this.playerHero.attackRange + 6.0);

    if (!target) {
      if (this.playerHero.attackTimer <= 0) {
        this.playerHero.attackTimer = Math.max(
          0.28,
          this.playerHero.attackCooldown * (1 - this.playerHero.attackSpeedBonus)
        );
        this.playerHero.attackAnimTimer = 0.28;
        this.playerHero.animState = 'basicAttack';
        soundEngine.playAttack();
        this.spawnVfxRing(
          this.playerHero.pos.x + Math.sin(this.playerHero.facing) * 1.8,
          this.playerHero.pos.z + Math.cos(this.playerHero.facing) * 1.8,
          0.3,
          1.4,
          0xfbbf24,
          0.22
        );
      }
      return;
    }

    this.playerHero.targetEntityId = target.id;
    const dist = this.playerHero.pos.distanceTo(target.pos);
    if (dist <= this.playerHero.attackRange + 0.85) {
      if (this.playerHero.attackTimer <= 0) {
        this.combatSystem.performBasicAttack(this, this.playerHero, target);
      }
    } else {
      this.playerHero.moveTarget = target.pos.clone();
    }
  }

  public requestPlayerSkill(
    skillIndex: 0 | 1 | 2,
    manualDir?: { x: number; z: number; ratio?: number }
  ): void {
    this.abilitySystem.clearAimPreview();
    const h = this.playerHero;
    if (!h.alive || h.stunTimer > 0 || this.paused || this.mathSystem.isPaused() || this.matchEnded) {
      return;
    }
    if (skillIndex === 2 && (h.level < 4 || h.skillLevels[2] <= 0)) {
      this.addWorldPopup(h.pos, 'Ultimate terbuka di Level 4!', '#f87171');
      return;
    }
    const skill = h.def.skills[skillIndex];
    if (h.skillCooldowns[skillIndex] > 0) return;
    if (h.mana < skill.manaCost) {
      this.addWorldPopup(h.pos, 'Mana tidak cukup!', '#60a5fa');
      return;
    }

    h.recalling = false;

    if (this.mathSystem.shouldTriggerOnSkill(this, skillIndex)) {
      this.mathSystem.startSkillChallenge(
        this,
        skillIndex,
        skill.name,
        Boolean(skill.isUltimate),
        manualDir
      );
      return;
    }

    const comboMult = this.mathSystem.mathCombo >= 3 ? 1.25 : 1.0;
    this.abilitySystem.executeHeroSkill(this, h, skillIndex, comboMult, manualDir);
  }

  public resolveMathChallenge(isCorrect: boolean, responseTimeSec: number): void {
    this.mathSystem.resolveChallenge(this, isCorrect, responseTimeSec);
    this.emitHud();
  }

  // ================= SIMULATION LOOP =================
  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.1, Math.max(0.001, (now - this.lastTickTime) / 1000));
    this.lastTickTime = now;

    if (!this.paused && !this.mathSystem.isPaused() && !this.matchEnded) {
      this.updateSimulation(dt);
    }
    this.updateVisuals(dt, now * 0.001);
    this.cameraCtrl.update(this, this.camera, dt);
    this.abilitySystem.syncAimIndicatorPosition(this.playerHero);

    this.renderer.render(this.scene, this.camera);

    if (now - this.lastHudEmit > 95) {
      this.lastHudEmit = now;
      this.emitHud();
    }

    this.scheduleNextFrame();
  }

  private updateSimulation(dt: number): void {
    this.matchTimeSec += dt;
    if (this.killFeedTimer > 0) {
      this.killFeedTimer -= dt;
      if (this.killFeedTimer <= 0) this.killFeedText = null;
    }

    this.minionSystem.update(this, dt);

    for (const h of this.heroes) {
      this.updateHero(h, dt);
    }

    this.turretSystem.update(this, dt);
    this.jungleSystem.update(this, dt);
    this.updateProjectiles(dt);
  }

  private updateHero(h: HeroEntity, dt: number): void {
    if (!h.alive) {
      h.respawnTimer -= dt;
      if (h.respawnTimer <= 0) {
        this.heroController.respawnHero(h);
      }
      return;
    }

    for (let i = 0; i < 3; i++) {
      if (h.skillCooldowns[i] > 0) h.skillCooldowns[i] = Math.max(0, h.skillCooldowns[i] - dt);
    }
    if (h.battleSpellCooldown > 0) h.battleSpellCooldown = Math.max(0, h.battleSpellCooldown - dt);
    if (h.regenCooldown > 0) h.regenCooldown = Math.max(0, h.regenCooldown - dt);
    if (h.attackTimer > 0) h.attackTimer = Math.max(0, h.attackTimer - dt);
    if (h.attackAnimTimer > 0) h.attackAnimTimer = Math.max(0, h.attackAnimTimer - dt);
    if (h.hitFlashTimer > 0) h.hitFlashTimer = Math.max(0, h.hitFlashTimer - dt);

    // Buffs & DoT ticking
    this.buffSystem.updateHeroBuffs(this, h, dt, (target, dmg, sourceId, isMagic) => {
      const attacker = this.heroes.find((x) => x.id === sourceId) || null;
      this.combatSystem.damageHero(this, target, dmg, attacker, isMagic, { isSkill: true });
    });
    if (!h.alive) return;

    // Item Passives (Burn Aura etc.)
    this.itemSystem.tickItemPassives(this, h, dt, (attacker, radius, burnDmg) => {
      this.combatSystem.applyAreaDamage(this, attacker, attacker.pos, radius, burnDmg, true, {
        isSkill: true,
      });
    });

    // Passive gold & fountain regen
    h.gold += dt * 3.8;
    const spawnPos = h.team === 'blue' ? BLUE_SPAWN : RED_SPAWN;
    const inFountain = h.pos.distanceTo(spawnPos) < 9.5;
    const hpRegen = h.def.stats.hpRegen + h.bonusHpRegen + (inFountain ? 150 : 0);
    const manaRegen = h.def.stats.manaRegen + h.bonusManaRegen + (inFountain ? 95 : 0);
    h.hp = Math.min(h.maxHp, h.hp + hpRegen * dt);
    h.mana = Math.min(h.maxMana, h.mana + manaRegen * dt);

    h.inBush = BUSH_ZONES.some((b) => Math.hypot(h.pos.x - b.x, h.pos.z - b.z) <= b.radius);

    // Recall channeling
    if (h.recalling) {
      h.recallTimer += dt;
      h.isMoving = false;
      if (h.recallTimer >= 3.0) {
        h.recalling = false;
        h.pos.copy(spawnPos);
        h.rig.root.position.copy(h.pos);
        this.spawnVfxRing(h.pos.x, h.pos.z, 0.5, 3.0, 0x38bdf8, 0.45);
        this.addWorldPopup(h.pos, 'Kembali ke Markas!', '#38bdf8');
      }
      return;
    }

    const effectiveSpeed = this.buffSystem.getEffectiveSpeed(h);

    if (h.isPlayer) {
      this.heroController.updatePlayerInput(this, this.joystickVec, this.keys, effectiveSpeed, dt);
    } else {
      this.aiSystem.updateAiHero(this, h, effectiveSpeed, dt);
    }

    this.heroController.resolveObstacles(this, h.pos);
    h.rig.root.position.copy(h.pos);
    h.rig.root.rotation.y = h.facing;
  }

  private updateProjectiles(dt: number): void {
    for (const p of this.projectiles) {
      if (!p.alive) continue;
      p.age += dt;
      if (p.age > 2.4) {
        p.alive = false;
        this.scene.remove(p.mesh);
        continue;
      }

      if (p.targetId) {
        const ent = this.combatSystem.findEntityById(this, p.targetId);
        if (ent) p.targetPos.copy(ent.pos).setY(1.1);
      }

      _v3A.subVectors(p.targetPos, p.pos);
      const dist = _v3A.length();
      if (dist <= p.speed * dt + 0.5) {
        p.alive = false;
        this.scene.remove(p.mesh);

        const sourceHero = this.heroes.find((h) => h.id === p.sourceId) || null;
        if (p.aoeRadius > 0 && sourceHero) {
          this.spawnVfxRing(p.targetPos.x, p.targetPos.z, 0.3, p.aoeRadius, 0x38bdf8, 0.36);
          this.combatSystem.applyAreaDamage(
            this,
            sourceHero,
            p.targetPos.clone().setY(0),
            p.aoeRadius,
            p.damage,
            p.isMagic,
            {
              slowDuration: p.slowDuration,
              stunDuration: p.stunDuration,
              dotDamagePerSec: p.dotDamagePerSec,
              dotDuration: p.dotDuration,
              critChance: p.critChance,
              isSkill: true,
            }
          );
        } else if (p.targetId) {
          this.combatSystem.deliverDirectHit(this, sourceHero, p.targetId, p.damage, p.isMagic, {
            slowDuration: p.slowDuration,
            stunDuration: p.stunDuration,
            dotDamagePerSec: p.dotDamagePerSec,
            dotDuration: p.dotDuration,
            critChance: p.critChance,
          });
        }
      } else {
        _v3A.normalize();
        p.pos.addScaledVector(_v3A, p.speed * dt);
        p.mesh.position.copy(p.pos);
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.alive);
  }

  private findEnemyNearPoint(
    point: THREE.Vector3,
    maxDist: number
  ): { id: string; kind: 'hero' | 'minion' | 'tower' | 'base' | 'jungle' | 'lord'; pos: THREE.Vector3 } | null {
    let best: { id: string; kind: 'hero' | 'minion' | 'tower' | 'base' | 'jungle' | 'lord'; pos: THREE.Vector3 } | null = null;
    let bestD = maxDist;

    for (const eh of this.heroes) {
      if (!eh.alive || eh.team === 'blue') continue;
      const d = eh.pos.distanceTo(point);
      if (d < bestD) {
        bestD = d;
        best = { id: eh.id, kind: 'hero', pos: eh.pos };
      }
    }
    for (const l of this.alliedLords) {
      if (!l.alive || l.team === 'blue') continue;
      const d = l.pos.distanceTo(point);
      if (d < bestD + 1) {
        bestD = d;
        best = { id: l.id, kind: 'lord', pos: l.pos };
      }
    }
    for (const t of this.towers) {
      if (!t.alive || t.team === 'blue') continue;
      const d = t.pos.distanceTo(point);
      if (d < bestD + 1.4) {
        bestD = d;
        best = { id: t.id, kind: 'tower', pos: t.pos };
      }
    }
    if (this.bases.red.alive && this.bases.red.pos.distanceTo(point) < bestD + 3) {
      best = { id: this.bases.red.id, kind: 'base', pos: this.bases.red.pos };
    }
    for (const j of this.jungles) {
      if (!j.alive) continue;
      const d = j.pos.distanceTo(point);
      if (d < bestD) {
        bestD = d;
        best = { id: j.id, kind: 'jungle', pos: j.pos };
      }
    }
    for (const m of this.minions) {
      if (!m.alive || m.team === 'blue') continue;
      const d = m.pos.distanceTo(point);
      if (d < bestD) {
        bestD = d;
        best = { id: m.id, kind: 'minion', pos: m.pos };
      }
    }
    return best;
  }

  private updateVisuals(dt: number, elapsedSec: number): void {
    this.heroController.updateHeroAnimations(this, dt, elapsedSec);

    for (const t of this.towers) {
      if (!t.alive) continue;
      t.crystal.rotation.y += dt * 1.2;
      t.crystal.position.y = 6.5 + Math.sin(elapsedSec * 2 + t.pos.x) * 0.2;
      t.ring.rotation.z += dt * 1.6;
    }

    this.baseSystem.updateVisuals(this, elapsedSec, dt);

    if (this.riverMesh) {
      const mat = this.riverMesh.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.28 + Math.sin(elapsedSec * 1.8) * 0.1;
    }

    for (const r of this.vfxRings) {
      r.age += dt;
      const t = Math.min(1, r.age / r.maxAge);
      const scale = THREE.MathUtils.lerp(r.startScale, r.endScale, t);
      r.mesh.scale.setScalar(scale);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;
      if (r.age >= r.maxAge) {
        this.scene.remove(r.mesh);
        (r.mesh.material as THREE.Material).dispose();
      }
    }
    this.vfxRings = this.vfxRings.filter((r) => r.age < r.maxAge);

    for (const p of this.popups) {
      p.age += dt;
      p.pos.y += dt * 1.4;
    }
    this.popups = this.popups.filter((p) => p.age < 1.15);
  }

  private projectToScreen(
    worldPos: THREE.Vector3,
    width: number,
    height: number
  ): { x: number; y: number; visible: boolean } {
    _v3Proj.copy(worldPos).project(this.camera);
    const visible =
      _v3Proj.z < 1 &&
      _v3Proj.x >= -1.1 &&
      _v3Proj.x <= 1.1 &&
      _v3Proj.y >= -1.1 &&
      _v3Proj.y <= 1.1;
    return {
      x: ((_v3Proj.x + 1) / 2) * width,
      y: ((-_v3Proj.y + 1) / 2) * height,
      visible,
    };
  }

  private emitHud(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    const player = this.playerHero;

    const unitLabels: FloatingUnitLabel[] = [];
    for (const hero of this.heroes) {
      if (!hero.alive) continue;
      if (hero.team === 'red' && hero.inBush && hero.pos.distanceTo(player.pos) > 5) continue;
      const scr = this.projectToScreen(_v3B.copy(hero.pos).setY(3.15), w, h);
      if (scr.visible) {
        unitLabels.push({
          id: hero.id,
          kind: 'hero',
          team: hero.team,
          name: hero.def.name,
          level: hero.level,
          hp: hero.hp,
          maxHp: hero.maxHp,
          mana: hero.mana,
          maxMana: hero.maxMana,
          shield: hero.shield,
          screenX: scr.x,
          screenY: scr.y,
          visible: true,
          isPlayer: hero.isPlayer,
          isStunned: hero.stunTimer > 0,
        });
      }
    }

    for (const lord of this.alliedLords) {
      if (!lord.alive || lord.pos.distanceTo(player.pos) > 36) continue;
      const scr = this.projectToScreen(_v3B.copy(lord.pos).setY(4.4), w, h);
      if (scr.visible) {
        unitLabels.push({
          id: lord.id,
          kind: 'lord',
          team: lord.team,
          name: `Lord (${lord.team === 'blue' ? 'Sekutu' : 'Lawan'})`,
          hp: lord.hp,
          maxHp: lord.maxHp,
          screenX: scr.x,
          screenY: scr.y,
          visible: true,
        });
      }
    }

    for (const t of this.towers) {
      if (!t.alive || t.pos.distanceTo(player.pos) > 34) continue;
      const scr = this.projectToScreen(_v3B.copy(t.pos).setY(7.8), w, h);
      if (scr.visible) {
        unitLabels.push({
          id: t.id,
          kind: 'tower',
          team: t.team,
          name: `Tower ${t.lane.toUpperCase()}`,
          hp: t.hp,
          maxHp: t.maxHp,
          screenX: scr.x,
          screenY: scr.y,
          visible: true,
          isShielded: this.turretSystem.isTowerShielded(this, t),
        });
      }
    }

    (['blue', 'red'] as TeamSide[]).forEach((side) => {
      const b = this.bases[side];
      if (!b.alive || b.pos.distanceTo(player.pos) > 40) return;
      const scr = this.projectToScreen(_v3B.copy(b.pos).setY(6.9), w, h);
      if (scr.visible) {
        unitLabels.push({
          id: b.id,
          kind: 'base',
          team: side,
          name: side === 'blue' ? 'Base Biru' : 'Base Merah',
          hp: b.hp,
          maxHp: b.maxHp,
          screenX: scr.x,
          screenY: scr.y,
          visible: true,
          isShielded: this.baseSystem.isBaseShielded(this, side),
        });
      }
    });

    for (const j of this.jungles) {
      if (!j.alive || j.pos.distanceTo(player.pos) > 28) continue;
      const scr = this.projectToScreen(_v3B.copy(j.pos).setY(3.6), w, h);
      if (scr.visible) {
        unitLabels.push({
          id: j.id,
          kind: 'jungle',
          team: 'neutral',
          name: j.name,
          hp: j.hp,
          maxHp: j.maxHp,
          screenX: scr.x,
          screenY: scr.y,
          visible: true,
        });
      }
    }

    for (const m of this.minions) {
      if (!m.alive || m.pos.distanceTo(player.pos) > 26) continue;
      const scr = this.projectToScreen(_v3B.copy(m.pos).setY(1.85), w, h);
      if (scr.visible) {
        unitLabels.push({
          id: m.id,
          kind: 'minion',
          team: m.team,
          name: '',
          hp: m.hp,
          maxHp: m.maxHp,
          screenX: scr.x,
          screenY: scr.y,
          visible: true,
        });
      }
    }

    const damagePopups: LiveDamagePopup[] = [];
    for (const p of this.popups) {
      const scr = this.projectToScreen(p.pos, w, h);
      if (scr.visible) {
        damagePopups.push({
          id: p.id,
          text: p.text,
          color: p.color,
          screenX: scr.x,
          screenY: scr.y,
          age: p.age,
        });
      }
    }

    const norm = (val: number) => THREE.MathUtils.clamp((val + MAP_HALF) / (MAP_HALF * 2), 0.03, 0.97);
    const minimapUnits: MinimapUnit[] = [];

    this.towers.forEach((t) => {
      if (t.alive) {
        minimapUnits.push({
          id: t.id,
          x: norm(t.pos.x),
          y: norm(t.pos.z),
          kind: t.team === 'blue' ? 'tower-blue' : 'tower-red',
        });
      }
    });
    (['blue', 'red'] as TeamSide[]).forEach((side) => {
      if (this.bases[side].alive) {
        minimapUnits.push({
          id: this.bases[side].id,
          x: norm(this.bases[side].pos.x),
          y: norm(this.bases[side].pos.z),
          kind: side === 'blue' ? 'base-blue' : 'base-red',
        });
      }
    });
    this.jungles.forEach((j) => {
      if (j.alive) {
        minimapUnits.push({
          id: j.id,
          x: norm(j.pos.x),
          y: norm(j.pos.z),
          kind: j.campKind === 'turtle' ? 'turtle' : j.campKind === 'lord' ? 'lord' : 'jungle',
        });
      }
    });
    this.alliedLords.forEach((l) => {
      if (l.alive) {
        minimapUnits.push({ id: l.id, x: norm(l.pos.x), y: norm(l.pos.z), kind: 'lord' });
      }
    });
    this.minions.forEach((m) => {
      if (m.alive) {
        minimapUnits.push({
          id: m.id,
          x: norm(m.pos.x),
          y: norm(m.pos.z),
          kind: m.team === 'blue' ? 'minion-blue' : 'minion-red',
        });
      }
    });
    this.heroes.forEach((hero) => {
      if (!hero.alive) return;
      if (hero.team === 'red' && hero.inBush && hero.pos.distanceTo(player.pos) > 5) return;
      minimapUnits.push({
        id: hero.id,
        x: norm(hero.pos.x),
        y: norm(hero.pos.z),
        kind: hero.isPlayer ? 'player' : hero.team === 'blue' ? 'ally' : 'enemy',
      });
    });

    const cdr = this.buffSystem.getEffectiveCooldownReduction(player);
    const skills = player.def.skills.map((s, idx) => {
      const i = idx as 0 | 1 | 2;
      return {
        id: s.id,
        name: s.name,
        keyHint: s.keyHint,
        isUltimate: Boolean(s.isUltimate),
        aimType: s.aimType || 'directional',
        level: player.skillLevels[i],
        maxLevel: i === 2 ? 3 : 5,
        canUpgrade: this.levelSystem.canUpgradeSkill(player, i),
        cooldownRemaining: Math.ceil(player.skillCooldowns[i] * 10) / 10,
        maxCooldown: s.cooldown * (1 - cdr),
        manaCost: s.manaCost,
        canAfford: player.mana >= s.manaCost,
        unlocked: i !== 2 || (player.level >= 4 && player.skillLevels[2] > 0),
      };
    });

    const activeItem = this.itemSystem.getActiveItem(player);

    this.callbacks.onHudUpdate({
      matchTimeSec: Math.floor(this.matchTimeSec),
      blueKills: this.blueKills,
      redKills: this.redKills,
      blueTowersAlive: this.towers.filter((t) => t.alive && t.team === 'blue').length,
      redTowersAlive: this.towers.filter((t) => t.alive && t.team === 'red').length,
      blueBaseHp: this.bases.blue.hp,
      blueBaseMaxHp: this.bases.blue.maxHp,
      redBaseHp: this.bases.red.hp,
      redBaseMaxHp: this.bases.red.maxHp,
      blueBaseShielded: this.baseSystem.isBaseShielded(this, 'blue'),
      redBaseShielded: this.baseSystem.isBaseShielded(this, 'red'),
      playerHeroId: player.def.id,
      playerName: player.def.name,
      playerLevel: player.level,
      playerXp: Math.floor(player.xp),
      playerXpToNext: player.xpToNext,
      skillPoints: player.skillPoints,
      playerHp: Math.ceil(player.hp),
      playerMaxHp: player.maxHp,
      playerShield: Math.round(player.shield),
      playerMana: Math.floor(player.mana),
      playerMaxMana: player.maxMana,
      playerGold: Math.floor(player.gold),
      playerKills: player.kills,
      playerDeaths: player.deaths,
      playerAssists: player.assists,
      playerAttack: player.attack,
      playerMagic: player.magicPower,
      playerDefense: player.defense,
      playerMagicDefense: player.magicDefense,
      playerCritChance: Math.round(player.critChance * 100),
      playerSpeed: Math.round(this.buffSystem.getEffectiveSpeed(player) * 10) / 10,
      playerAlive: player.alive,
      playerStunned: player.stunTimer > 0,
      respawnRemainingSec: Math.ceil(player.respawnTimer),
      isRecalling: player.recalling,
      recallProgress: player.recalling ? Math.min(1, player.recallTimer / 3.0) : 0,
      inBush: player.inBush,
      ownedItemIds: [...player.ownedItemIds],
      skills,
      battleSpellId: player.battleSpellId,
      battleSpellCooldown: Math.ceil(player.battleSpellCooldown * 10) / 10,
      battleSpellMaxCooldown: 30,
      regenCooldown: Math.ceil(player.regenCooldown * 10) / 10,
      regenMaxCooldown: 26,
      activeItemName: activeItem?.activeName || null,
      activeItemCooldown: Math.ceil(player.activeItemCooldown * 10) / 10,
      activeItemMaxCooldown: activeItem?.activeCooldown || 22,
      activeBuffs: this.buffSystem.getActiveBuffBadges(player),
      targetPriority: this.settings.targetPriority || 'heroFirst',
      mathCombo: this.mathSystem.mathCombo,
      questionsAnswered: this.mathSystem.questionsAnswered,
      questionsCorrect: this.mathSystem.questionsCorrect,
      maxQuestionsPerMatch: this.settings.maxQuestionsPerMatch,
      mathQuestReady: this.mathSystem.isQuestReady(this),
      nextWaveInSec: this.minionSystem.getNextWaveSec(),
      turtleStatus: this.jungleSystem.getObjectiveStatusText(this, 'turtle'),
      lordStatus: this.jungleSystem.getObjectiveStatusText(this, 'lord'),
      minimapUnits,
      unitLabels,
      damagePopups,
      killFeedText: this.killFeedText,
      matchEnded: this.matchEnded,
      winner: this.matchEnded ? (this.bases.red.alive ? 'red' : 'blue') : null,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.unbindInputListeners();

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });

    this.shadowTex?.dispose();
    this.floorTex?.dispose();
    this.laneTex?.dispose();
    this.projGeo.dispose();
    this.ringGeo.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
