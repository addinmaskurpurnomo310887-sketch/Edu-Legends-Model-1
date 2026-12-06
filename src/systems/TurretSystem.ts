import * as THREE from 'three';
import { soundEngine } from '../services/audio';
import { TeamSide } from '../types/game';
import { EngineWorld, TowerEntity } from '../engine/EngineTypes';

export class TurretSystem {
  public isTowerShielded(world: EngineWorld, t: TowerEntity): boolean {
    if (t.tier === 1) return false;
    const prevTier = t.tier === 2 ? 1 : 2;
    return world.towers.some(
      (other) => other.alive && other.team === t.team && other.lane === t.lane && other.tier === prevTier
    );
  }

  public notifyHeroAttackedInRange(
    world: EngineWorld,
    attackerId: string,
    attackerTeam: TeamSide,
    victimPos: THREE.Vector3
  ): void {
    const defenderTeam: TeamSide = attackerTeam === 'blue' ? 'red' : 'blue';
    for (const t of world.towers) {
      if (!t.alive || t.team !== defenderTeam) continue;
      if (t.pos.distanceTo(victimPos) <= t.range + 1.5) {
        t.aggroHeroId = attackerId;
        t.aggroTimer = 2.6;
      }
    }
  }

  public update(world: EngineWorld, dt: number): void {
    for (const t of world.towers) {
      if (!t.alive) continue;
      const shielded = this.isTowerShielded(world, t);
      t.shieldDome.visible = shielded;

      if (t.aggroTimer > 0) {
        t.aggroTimer -= dt;
        if (t.aggroTimer <= 0) t.aggroHeroId = null;
      }

      if (t.attackTimer > 0) {
        t.attackTimer = Math.max(0, t.attackTimer - dt);
        continue;
      }

      const enemyTeam: TeamSide = t.team === 'blue' ? 'red' : 'blue';
      let targetPos: THREE.Vector3 | null = null;
      let targetId: string | null = null;

      // 1. Aggro hero attacking an allied hero under turret
      if (t.aggroHeroId) {
        const aggroHero = world.heroes.find(
          (h) => h.alive && h.id === t.aggroHeroId && h.pos.distanceTo(t.pos) <= t.range
        );
        if (aggroHero) {
          targetPos = aggroHero.pos;
          targetId = aggroHero.id;
        }
      }

      // 2. Allied Lord pushing
      if (!targetId) {
        for (const lord of world.alliedLords) {
          if (lord.alive && lord.team === enemyTeam && lord.pos.distanceTo(t.pos) <= t.range) {
            targetPos = lord.pos;
            targetId = lord.id;
            break;
          }
        }
      }

      // 3. Enemy minions inside range (siege prioritized)
      if (!targetId) {
        let minD = t.range;
        for (const m of world.minions) {
          if (!m.alive || m.team !== enemyTeam) continue;
          const d = t.pos.distanceTo(m.pos);
          if (d <= minD) {
            minD = d;
            targetPos = m.pos;
            targetId = m.id;
          }
        }
      }

      // 4. Enemy heroes inside range
      if (!targetId) {
        for (const h of world.heroes) {
          if (!h.alive || h.team !== enemyTeam) continue;
          if (h.pos.distanceTo(t.pos) <= t.range) {
            targetPos = h.pos;
            targetId = h.id;
            break;
          }
        }
      }

      if (targetId && targetPos) {
        t.attackTimer = 1.2;
        if (t.pos.distanceTo(world.playerHero.pos) < 24) {
          soundEngine.playTowerShot();
        }
        world.spawnProjectile({
          sourceId: t.id,
          sourceTeam: t.team,
          startPos: t.pos.clone().setY(6.4),
          targetPos: targetPos.clone().setY(1.1),
          targetId,
          speed: 25,
          damage: t.attack,
          isMagic: true,
          colorHex: t.team === 'blue' ? 0x38bdf8 : 0xf43f5e,
        });
      }
    }
  }
}
