import * as THREE from 'three';
import { createJungleMonsterModel } from '../game3d/models';
import { soundEngine } from '../services/audio';
import { LaneId, TeamSide } from '../types/game';
import {
  AlliedLordEntity,
  EngineWorld,
  HeroEntity,
  JungleCampKind,
  JungleEntity,
  LANE_WAYPOINTS,
  LORD_PIT_POS,
  TURTLE_PIT_POS,
} from '../engine/EngineTypes';
import { CombatSystem } from './CombatSystem';
import { HeroController } from './HeroController';
import { LevelSystem } from './LevelSystem';

const _v3Dir = new THREE.Vector3();

export class JungleSystem {
  constructor(
    private readonly combat: CombatSystem,
    private readonly levels: LevelSystem,
    private readonly heroController: HeroController
  ) {}

  public spawnCamps(world: EngineWorld): void {
    const cfg = world.spawnConfig;
    const specs: Array<{
      name: string;
      kind: JungleCampKind;
      teamSide: TeamSide | 'neutral';
      x: number;
      z: number;
      hp: number;
      atk: number;
      initialSec: number;
      respawnSec: number;
    }> = [
      // Blue side jungle
      {
        name: 'Buff Biru (Energi)',
        kind: 'blue-buff',
        teamSide: 'blue',
        x: -32,
        z: 10,
        hp: 1050,
        atk: 46,
        initialSec: 0,
        respawnSec: cfg.buffRespawnSec,
      },
      {
        name: 'Buff Merah (Api)',
        kind: 'red-buff',
        teamSide: 'blue',
        x: -10,
        z: 34,
        hp: 1050,
        atk: 48,
        initialSec: 0,
        respawnSec: cfg.buffRespawnSec,
      },
      {
        name: 'Monster Rimba Barat',
        kind: 'small',
        teamSide: 'blue',
        x: -40,
        z: -16,
        hp: 650,
        atk: 34,
        initialSec: 0,
        respawnSec: cfg.smallCampRespawnSec,
      },
      // Red side jungle
      {
        name: 'Buff Biru Merah',
        kind: 'blue-buff',
        teamSide: 'red',
        x: 32,
        z: -10,
        hp: 1050,
        atk: 46,
        initialSec: 0,
        respawnSec: cfg.buffRespawnSec,
      },
      {
        name: 'Buff Merah Lawan',
        kind: 'red-buff',
        teamSide: 'red',
        x: 10,
        z: -34,
        hp: 1050,
        atk: 48,
        initialSec: 0,
        respawnSec: cfg.buffRespawnSec,
      },
      {
        name: 'Monster Rimba Timur',
        kind: 'small',
        teamSide: 'red',
        x: 40,
        z: 16,
        hp: 650,
        atk: 34,
        initialSec: 0,
        respawnSec: cfg.smallCampRespawnSec,
      },
      // Neutral River Objectives: Turtle & Lord
      {
        name: 'Turtle Penjaga',
        kind: 'turtle',
        teamSide: 'neutral',
        x: TURTLE_PIT_POS.x,
        z: TURTLE_PIT_POS.z,
        hp: 2100,
        atk: 64,
        initialSec: cfg.turtleFirstSpawnSec,
        respawnSec: cfg.turtleRespawnSec,
      },
      {
        name: 'Lord Penguasa',
        kind: 'lord',
        teamSide: 'neutral',
        x: LORD_PIT_POS.x,
        z: LORD_PIT_POS.z,
        hp: 3400,
        atk: 92,
        initialSec: cfg.lordFirstSpawnSec,
        respawnSec: cfg.lordRespawnSec,
      },
    ];

    specs.forEach((c) => {
      const mesh = createJungleMonsterModel(c.kind, world.shadowTex);
      mesh.position.set(c.x, 0, c.z);
      const startAlive = c.initialSec <= 0;
      mesh.visible = startAlive;
      world.scene.add(mesh);

      world.jungles.push({
        id: world.nextId(`jungle-${c.kind}`),
        name: c.name,
        campKind: c.kind,
        visualKind: c.kind,
        teamSide: c.teamSide,
        spawnPos: new THREE.Vector3(c.x, 0, c.z),
        pos: new THREE.Vector3(c.x, 0, c.z),
        hp: c.hp,
        maxHp: c.hp,
        attack: c.atk,
        alive: startAlive,
        spawnedOnce: startAlive,
        initialSpawnSec: c.initialSec,
        respawnDelaySec: c.respawnSec,
        respawnTimer: startAlive ? 0 : c.initialSec,
        attackTimer: 0,
        mesh,
      });
    });
  }

  public update(world: EngineWorld, dt: number): void {
    for (const j of world.jungles) {
      if (!j.alive) {
        j.respawnTimer -= dt;
        if (j.respawnTimer <= 0) {
          j.alive = true;
          j.spawnedOnce = true;
          j.hp = j.maxHp;
          j.pos.copy(j.spawnPos);
          j.mesh.visible = true;
          j.mesh.position.copy(j.pos);
          if (j.campKind === 'turtle') {
            world.setKillFeed('Turtle telah muncul di Sungai Atas!', 3.8);
            soundEngine.playObjective();
          } else if (j.campKind === 'lord') {
            world.setKillFeed('Lord Penguasa telah muncul di Sungai Bawah!', 4.2);
            soundEngine.playObjective();
          }
        }
        continue;
      }

      if (j.attackTimer > 0) j.attackTimer = Math.max(0, j.attackTimer - dt);

      if (j.hp < j.maxHp && j.attackTimer <= 0) {
        const target = world.heroes.find((h) => h.alive && h.pos.distanceTo(j.pos) <= 5.5);
        if (target) {
          j.attackTimer = 1.35;
          this.combat.damageHero(world, target, j.attack, null, false);
          j.mesh.lookAt(target.pos.x, 0, target.pos.z);
        } else {
          j.hp = Math.min(j.maxHp, j.hp + 35 * dt);
        }
      }
    }

    // Update Allied Lords marching in lanes
    for (const lord of world.alliedLords) {
      if (lord.alive) {
        this.updateAlliedLord(world, lord, dt);
      }
    }
    world.alliedLords = world.alliedLords.filter((l) => l.alive);
  }

  public handleJungleKilled(world: EngineWorld, j: JungleEntity, killer: HeroEntity | null): void {
    if (!killer) return;

    if (j.campKind === 'small') {
      killer.gold += 95;
      this.levels.grantXp(world, killer, 100);
      this.combat.healHero(world, killer, 140);
      if (killer.isPlayer) {
        soundEngine.playGold();
        world.addWorldPopup(j.pos, '+95G & HP!', '#34d399');
      }
      return;
    }

    if (j.campKind === 'blue-buff') {
      killer.gold += 130;
      this.levels.grantXp(world, killer, 145);
      killer.blueBuffTimer = 50;
      this.combat.healHero(world, killer, 200);
      if (killer.isPlayer) {
        soundEngine.playObjective();
        world.addWorldPopup(killer.pos, 'BUFF BIRU! (-15% CD & Mana)', '#38bdf8');
        world.triggerObjectiveMathBonus('Buff Biru');
      }
      return;
    }

    if (j.campKind === 'red-buff') {
      killer.gold += 130;
      this.levels.grantXp(world, killer, 145);
      killer.redBuffTimer = 50;
      this.combat.healHero(world, killer, 200);
      if (killer.isPlayer) {
        soundEngine.playObjective();
        world.addWorldPopup(killer.pos, 'BUFF MERAH! (+Serangan & Slow)', '#f97316');
        world.triggerObjectiveMathBonus('Buff Merah');
      }
      return;
    }

    if (j.campKind === 'turtle') {
      soundEngine.playObjective();
      world.setKillFeed(
        `${killer.def.name} (Tim ${killer.team === 'blue' ? 'Biru' : 'Merah'}) mengalahkan Turtle!`,
        4.5
      );
      world.heroes.forEach((h) => {
        if (h.team === killer.team) {
          h.gold += 180;
          this.levels.grantXp(world, h, 165);
          if (h.alive) {
            h.shield += 300;
            h.turtleBuffTimer = 45;
          }
        }
      });
      if (killer.team === 'blue') {
        world.triggerObjectiveMathBonus('Turtle Penjaga');
      }
      return;
    }

    if (j.campKind === 'lord') {
      soundEngine.playObjective();
      world.setKillFeed(
        `LORD DITAKLUKKAN! Lord berbaris membantu Tim ${killer.team === 'blue' ? 'Biru' : 'Merah'}!`,
        5.0
      );
      world.heroes.forEach((h) => {
        if (h.team === killer.team) {
          h.gold += 220;
          this.levels.grantXp(world, h, 200);
        }
      });
      this.spawnAlliedLord(world, killer.team);
      if (killer.team === 'blue') {
        world.triggerObjectiveMathBonus('Lord Penguasa');
      }
    }
  }

  private spawnAlliedLord(world: EngineWorld, team: TeamSide): void {
    // Pick lane where enemy still has outer/inner towers (prefer mid -> exp -> gold)
    const enemyTeam: TeamSide = team === 'blue' ? 'red' : 'blue';
    const laneOrder: LaneId[] = ['mid', 'exp', 'gold'];
    let chosenLane: LaneId = 'mid';
    let bestTowerCount = -1;
    for (const lane of laneOrder) {
      const cnt = world.towers.filter(
        (t) => t.alive && t.team === enemyTeam && t.lane === lane
      ).length;
      if (cnt > bestTowerCount) {
        bestTowerCount = cnt;
        chosenLane = lane;
      }
    }

    const waypoints = LANE_WAYPOINTS[chosenLane];
    const spawnIdx = team === 'blue' ? 1 : waypoints.length - 2;
    const pos = waypoints[spawnIdx].clone();
    const mesh = createJungleMonsterModel('lord', world.shadowTex, team);
    mesh.position.copy(pos);
    world.scene.add(mesh);

    world.alliedLords.push({
      id: world.nextId(`allied-lord-${team}`),
      team,
      lane: chosenLane,
      mesh,
      pos,
      hp: 3600,
      maxHp: 3600,
      attack: 165,
      range: 3.8,
      speed: 6.2,
      waypointIdx: team === 'blue' ? 2 : waypoints.length - 3,
      attackTimer: 0,
      alive: true,
    });
  }

  private updateAlliedLord(world: EngineWorld, lord: AlliedLordEntity, dt: number): void {
    if (lord.attackTimer > 0) lord.attackTimer = Math.max(0, lord.attackTimer - dt);
    const enemyTeam: TeamSide = lord.team === 'blue' ? 'red' : 'blue';

    let targetPos: THREE.Vector3 | null = null;
    let targetId: string | null = null;
    let minD = 11;

    for (const t of world.towers) {
      if (t.alive && t.team === enemyTeam && t.pos.distanceTo(lord.pos) < minD) {
        minD = t.pos.distanceTo(lord.pos);
        targetPos = t.pos;
        targetId = t.id;
      }
    }
    if (!targetId) {
      const eb = world.bases[enemyTeam];
      if (eb.alive && eb.pos.distanceTo(lord.pos) < 12) {
        minD = eb.pos.distanceTo(lord.pos);
        targetPos = eb.pos;
        targetId = eb.id;
      }
    }
    if (!targetId) {
      for (const em of world.minions) {
        if (em.alive && em.team === enemyTeam && em.pos.distanceTo(lord.pos) < minD) {
          minD = em.pos.distanceTo(lord.pos);
          targetPos = em.pos;
          targetId = em.id;
        }
      }
    }
    if (!targetId) {
      for (const eh of world.heroes) {
        if (eh.alive && eh.team === enemyTeam && eh.pos.distanceTo(lord.pos) < minD) {
          minD = eh.pos.distanceTo(lord.pos);
          targetPos = eh.pos;
          targetId = eh.id;
        }
      }
    }

    if (targetId && targetPos) {
      if (minD <= lord.range + 1.2) {
        if (lord.attackTimer <= 0) {
          lord.attackTimer = 1.15;
          this.combat.deliverDirectHit(world, null, targetId, lord.attack, false);
          world.spawnVfxRing(targetPos.x, targetPos.z, 0.5, 2.8, 0xfacc15, 0.35);
        }
        return;
      }
      _v3Dir.subVectors(targetPos, lord.pos).setY(0).normalize();
      lord.pos.addScaledVector(_v3Dir, lord.speed * dt);
      this.heroController.resolveObstacles(world, lord.pos, 1.3);
      lord.mesh.position.copy(lord.pos);
      lord.mesh.rotation.y = Math.atan2(_v3Dir.x, _v3Dir.z);
      return;
    }

    const waypoints = LANE_WAYPOINTS[lord.lane];
    const wp = waypoints[THREE.MathUtils.clamp(lord.waypointIdx, 0, waypoints.length - 1)];
    if (lord.pos.distanceTo(wp) < 2.8) {
      if (lord.team === 'blue' && lord.waypointIdx < waypoints.length - 1) lord.waypointIdx++;
      if (lord.team === 'red' && lord.waypointIdx > 0) lord.waypointIdx--;
    }
    _v3Dir.subVectors(wp, lord.pos).setY(0);
    if (_v3Dir.lengthSq() > 0.01) {
      _v3Dir.normalize();
      lord.pos.addScaledVector(_v3Dir, lord.speed * dt);
      this.heroController.resolveObstacles(world, lord.pos, 1.3);
      lord.mesh.position.copy(lord.pos);
      lord.mesh.rotation.y = Math.atan2(_v3Dir.x, _v3Dir.z);
    }
  }

  public getObjectiveStatusText(world: EngineWorld, kind: 'turtle' | 'lord'): string {
    const j = world.jungles.find((c) => c.campKind === kind);
    if (!j) return '-';
    if (j.alive) return 'Aktif';
    return `${Math.ceil(j.respawnTimer)}d`;
  }
}
