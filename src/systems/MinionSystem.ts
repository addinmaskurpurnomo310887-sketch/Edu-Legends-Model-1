import * as THREE from 'three';
import { createMinionModel } from '../game3d/models';
import { LaneId, TeamSide } from '../types/game';
import { EngineWorld, LANE_WAYPOINTS, MinionEntity } from '../engine/EngineTypes';
import { CombatSystem } from './CombatSystem';
import { HeroController } from './HeroController';

const _v3Dir = new THREE.Vector3();

export class MinionSystem {
  private waveCount = 0;
  private nextWaveTimer = 30;
  private initialized = false;

  constructor(
    private readonly combat: CombatSystem,
    private readonly heroController: HeroController
  ) {}

  public reset(world: EngineWorld): void {
    this.waveCount = 0;
    this.nextWaveTimer = Math.max(5, world.spawnConfig.minionStartSec);
    this.initialized = true;
  }

  public getNextWaveSec(): number {
    return Math.max(0, Math.ceil(this.nextWaveTimer));
  }

  public update(world: EngineWorld, dt: number): void {
    if (!this.initialized) this.reset(world);

    this.nextWaveTimer -= dt;
    if (this.nextWaveTimer <= 0) {
      this.nextWaveTimer = Math.max(10, world.spawnConfig.minionIntervalSec);
      this.spawnWave(world);
    }

    for (const m of world.minions) {
      if (m.alive) this.updateMinion(world, m, dt);
    }
    world.minions = world.minions.filter((m) => m.alive);
  }

  private spawnWave(world: EngineWorld): void {
    this.waveCount++;
    const hasSiege = this.waveCount % 2 === 0; // Siege minion every 2nd wave!
    const lanes: LaneId[] = ['exp', 'mid', 'gold'];

    lanes.forEach((lane) => {
      (['blue', 'red'] as TeamSide[]).forEach((team) => {
        const waypoints = LANE_WAYPOINTS[lane];
        const startIdx = team === 'blue' ? 0 : waypoints.length - 1;
        const spawn = waypoints[startIdx];

        const squad: Array<'melee' | 'ranged' | 'siege'> = hasSiege
          ? ['melee', 'melee', 'ranged', 'siege']
          : ['melee', 'melee', 'ranged'];

        squad.forEach((minionType, i) => {
          const offset = (i - 1) * 1.7;
          const pos = spawn.clone().add(new THREE.Vector3(offset, 0, offset * 0.45));
          const mesh = createMinionModel(team, minionType, world.shadowTex);
          mesh.position.copy(pos);
          world.scene.add(mesh);

          const isSiege = minionType === 'siege';
          const isRanged = minionType === 'ranged';
          const hp = isSiege ? 640 : isRanged ? 250 : 360;

          world.minions.push({
            id: world.nextId(`minion-${team}`),
            team,
            lane,
            minionType,
            mesh,
            pos,
            hp,
            maxHp: hp,
            attack: isSiege ? 42 : isRanged ? 26 : 20,
            range: isSiege ? 7.8 : isRanged ? 6.5 : 2.4,
            speed: isSiege ? 5.2 : 5.9,
            goldValue: isSiege ? 85 : 46,
            xpValue: isSiege ? 75 : 48,
            waypointIdx: team === 'blue' ? 1 : waypoints.length - 2,
            attackTimer: 0,
            alive: true,
          });
        });
      });
    });

    if (this.waveCount === 1) {
      world.setKillFeed('Gelombang Minion pertama telah meluncur ke semua lane!', 3.8);
    } else if (hasSiege) {
      world.setKillFeed('Siege Minion telah dikerahkan ke semua lane!', 3.2);
    }
  }

  private updateMinion(world: EngineWorld, m: MinionEntity, dt: number): void {
    if (m.attackTimer > 0) m.attackTimer = Math.max(0, m.attackTimer - dt);

    const enemyTeam: TeamSide = m.team === 'blue' ? 'red' : 'blue';
    let targetPos: THREE.Vector3 | null = null;
    let targetId: string | null = null;
    let bestDist = 9.0;

    // 1. Enemy minions
    for (const em of world.minions) {
      if (!em.alive || em.team !== enemyTeam) continue;
      const d = m.pos.distanceTo(em.pos);
      if (d < bestDist) {
        bestDist = d;
        targetPos = em.pos;
        targetId = em.id;
      }
    }

    // 2. Enemy Allied Lord
    if (!targetId) {
      for (const l of world.alliedLords) {
        if (!l.alive || l.team !== enemyTeam) continue;
        const d = m.pos.distanceTo(l.pos);
        if (d < bestDist) {
          bestDist = d;
          targetPos = l.pos;
          targetId = l.id;
        }
      }
    }

    // 3. Enemy heroes
    if (!targetId) {
      for (const eh of world.heroes) {
        if (!eh.alive || eh.team !== enemyTeam) continue;
        const d = m.pos.distanceTo(eh.pos);
        if (d < 7.5 && d < bestDist) {
          bestDist = d;
          targetPos = eh.pos;
          targetId = eh.id;
        }
      }
    }

    // 4. Enemy towers
    if (!targetId) {
      for (const t of world.towers) {
        if (!t.alive || t.team !== enemyTeam) continue;
        const d = m.pos.distanceTo(t.pos);
        if (d < 10.5) {
          bestDist = d;
          targetPos = t.pos;
          targetId = t.id;
          break;
        }
      }
    }

    // 5. Enemy Base
    if (!targetId) {
      const eb = world.bases[enemyTeam];
      if (eb.alive && m.pos.distanceTo(eb.pos) < 11.5) {
        bestDist = m.pos.distanceTo(eb.pos);
        targetPos = eb.pos;
        targetId = eb.id;
      }
    }

    if (targetId && targetPos) {
      if (bestDist <= m.range + 0.6) {
        if (m.attackTimer <= 0) {
          m.attackTimer = m.minionType === 'siege' ? 1.25 : 1.05;
          if (m.minionType === 'ranged' || m.minionType === 'siege') {
            world.spawnProjectile({
              sourceId: m.id,
              sourceTeam: m.team,
              startPos: m.pos.clone().setY(1.0),
              targetPos: targetPos.clone().setY(1.0),
              targetId,
              speed: 17,
              damage: m.attack,
              isMagic: false,
              colorHex: m.minionType === 'siege' ? 0xfacc15 : m.team === 'blue' ? 0x60a5fa : 0xf87171,
            });
          } else {
            this.combat.deliverDirectHit(world, null, targetId, m.attack, false);
          }
        }
        return;
      }

      _v3Dir.subVectors(targetPos, m.pos).setY(0).normalize();
      m.pos.addScaledVector(_v3Dir, m.speed * dt);
      this.heroController.resolveObstacles(world, m.pos, 0.55);
      m.mesh.position.copy(m.pos);
      m.mesh.rotation.y = Math.atan2(_v3Dir.x, _v3Dir.z);
      return;
    }

    // March along lane waypoints
    const waypoints = LANE_WAYPOINTS[m.lane];
    const wp = waypoints[THREE.MathUtils.clamp(m.waypointIdx, 0, waypoints.length - 1)];
    if (m.pos.distanceTo(wp) < 2.4) {
      if (m.team === 'blue' && m.waypointIdx < waypoints.length - 1) m.waypointIdx++;
      if (m.team === 'red' && m.waypointIdx > 0) m.waypointIdx--;
    }
    _v3Dir.subVectors(wp, m.pos).setY(0);
    if (_v3Dir.lengthSq() > 0.01) {
      _v3Dir.normalize();
      m.pos.addScaledVector(_v3Dir, m.speed * dt);
      this.heroController.resolveObstacles(world, m.pos, 0.55);
      m.mesh.position.copy(m.pos);
      m.mesh.rotation.y = Math.atan2(_v3Dir.x, _v3Dir.z);
    }
  }
}
