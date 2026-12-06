import * as THREE from 'three';
import {
  BLUE_SPAWN,
  EngineWorld,
  HeroEntity,
  MAP_HALF,
  RED_SPAWN,
  STATIC_OBSTACLES,
} from '../engine/EngineTypes';
import { CombatSystem } from './CombatSystem';

const _v3Move = new THREE.Vector3();

export class HeroController {
  constructor(private readonly combat: CombatSystem) {}

  public resolveObstacles(world: EngineWorld, pos: THREE.Vector3, entityRadius = 1.0): void {
    // 1. Clamp within arena bounds
    pos.x = THREE.MathUtils.clamp(pos.x, -MAP_HALF, MAP_HALF);
    pos.z = THREE.MathUtils.clamp(pos.z, -MAP_HALF, MAP_HALF);

    // 2. Push out of alive Towers
    for (const t of world.towers) {
      if (!t.alive) continue;
      const minD = 2.4 + entityRadius;
      const dx = pos.x - t.pos.x;
      const dz = pos.z - t.pos.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD) {
        const d = Math.sqrt(dSq) || 0.01;
        pos.x = t.pos.x + (dx / d) * minD;
        pos.z = t.pos.z + (dz / d) * minD;
      }
    }

    // 3. Push out of Bases core crystal plinth
    (['blue', 'red'] as const).forEach((side) => {
      const b = world.bases[side];
      if (!b || !b.alive) return;
      const minD = 4.6 + entityRadius;
      const dx = pos.x - b.pos.x;
      const dz = pos.z - b.pos.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD) {
        const d = Math.sqrt(dSq) || 0.01;
        pos.x = b.pos.x + (dx / d) * minD;
        pos.z = b.pos.z + (dz / d) * minD;
      }
    });

    // 4. Push out of static jungle outcrops & pit walls
    for (const obs of STATIC_OBSTACLES) {
      const minD = obs.radius + entityRadius;
      const dx = pos.x - obs.x;
      const dz = pos.z - obs.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD) {
        const d = Math.sqrt(dSq) || 0.01;
        pos.x = obs.x + (dx / d) * minD;
        pos.z = obs.z + (dz / d) * minD;
      }
    }
  }

  public updatePlayerInput(
    world: EngineWorld,
    joystickVec: { x: number; y: number },
    keys: Record<string, boolean>,
    effectiveSpeed: number,
    dt: number
  ): void {
    const h = world.playerHero;
    if (h.stunTimer > 0) {
      h.isMoving = false;
      h.animState = 'stunned';
      return;
    }

    let moveX = joystickVec.x;
    let moveZ = joystickVec.y;

    if (keys['KeyW'] || keys['ArrowUp']) moveZ -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) moveZ += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) moveX -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) moveX += 1;

    const inputLen = Math.hypot(moveX, moveZ);
    if (inputLen > 0.08) {
      moveX /= Math.max(1, inputLen);
      moveZ /= Math.max(1, inputLen);
      h.pos.x += moveX * effectiveSpeed * dt;
      h.pos.z += moveZ * effectiveSpeed * dt;
      h.facing = Math.atan2(moveX, moveZ);
      h.isMoving = true;
      h.walkPhase += dt * effectiveSpeed * 1.4;
      h.moveTarget = null;
      h.recalling = false;
      this.resolveObstacles(world, h.pos);
      return;
    }

    // Target chase & auto attack
    if (h.targetEntityId) {
      const target = this.combat.findEntityById(world, h.targetEntityId);
      if (!target) {
        h.targetEntityId = null;
      } else {
        const dist = h.pos.distanceTo(target.pos);
        if (dist <= h.attackRange + 0.65) {
          h.isMoving = false;
          if (h.attackTimer <= 0) {
            this.combat.performBasicAttack(world, h, target);
          }
          return;
        } else {
          h.moveTarget = target.pos.clone();
        }
      }
    }

    // Click-to-move
    if (h.moveTarget) {
      _v3Move.subVectors(h.moveTarget, h.pos);
      _v3Move.y = 0;
      const d = _v3Move.length();
      if (d > 0.45) {
        _v3Move.normalize();
        h.pos.x += _v3Move.x * effectiveSpeed * dt;
        h.pos.z += _v3Move.z * effectiveSpeed * dt;
        h.facing = Math.atan2(_v3Move.x, _v3Move.z);
        h.isMoving = true;
        h.walkPhase += dt * effectiveSpeed * 1.4;
        this.resolveObstacles(world, h.pos);
      } else {
        h.moveTarget = null;
        h.isMoving = false;
      }
    } else {
      h.isMoving = false;
    }
  }

  public moveHeroTowards(
    world: EngineWorld,
    h: { pos: THREE.Vector3; facing: number; isMoving: boolean; walkPhase: number },
    dest: THREE.Vector3,
    speed: number,
    dt: number
  ): void {
    _v3Move.subVectors(dest, h.pos);
    _v3Move.y = 0;
    const dist = _v3Move.length();
    if (dist > 0.35) {
      _v3Move.normalize();
      h.pos.x += _v3Move.x * speed * dt;
      h.pos.z += _v3Move.z * speed * dt;
      h.facing = Math.atan2(_v3Move.x, _v3Move.z);
      h.isMoving = true;
      h.walkPhase += dt * speed * 1.4;
      this.resolveObstacles(world, h.pos);
    } else {
      h.isMoving = false;
    }
  }

  public updateHeroAnimations(world: EngineWorld, dt: number, elapsedSec: number): void {
    for (const h of world.heroes) {
      const rig = h.rig;

      // Death animation fall before hiding
      if (!h.alive) {
        if (h.deathAnimTimer > 0) {
          h.deathAnimTimer = Math.max(0, h.deathAnimTimer - dt);
          const progress = 1 - h.deathAnimTimer / 0.75;
          rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(0, -Math.PI / 2, progress);
          rig.bodyPivot.position.y = THREE.MathUtils.lerp(0, -0.35, progress);
          if (h.deathAnimTimer <= 0) {
            rig.root.visible = false;
          }
        }
        continue;
      }

      rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, 0, 12, dt);

      if (h.skillAnimTimer > 0) h.skillAnimTimer = Math.max(0, h.skillAnimTimer - dt);

      if (h.stunTimer > 0) {
        h.animState = 'stunned';
        rig.bodyPivot.position.y = 0;
        rig.bodyPivot.rotation.y = 0;
        rig.bodyPivot.rotation.z = Math.sin(elapsedSec * 18) * 0.08;
        rig.leftArm.rotation.x = -0.6;
        rig.rightArm.rotation.x = -0.6;
      } else if (h.recalling) {
        h.animState = 'recall';
        rig.bodyPivot.rotation.z = 0;
        rig.bodyPivot.rotation.y = 0;
        rig.bodyPivot.position.y = 0.15 + Math.sin(elapsedSec * 6) * 0.08;
        rig.leftArm.rotation.x = -1.2;
        rig.rightArm.rotation.x = -1.2;
      } else if (h.skillAnimTimer > 0) {
        const t = h.skillAnimTimer / 0.48;
        if (h.def.id === 'alucard') {
          if (h.activeSkillAnimIdx === 1) {
            h.animState = 'skill2';
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.28;
            rig.bodyPivot.rotation.y = (1 - t) * Math.PI * 2;
            rig.rightArm.rotation.x = -1.35;
            rig.leftArm.rotation.x = -0.7;
          } else if (h.activeSkillAnimIdx === 0) {
            h.animState = 'skill1';
            rig.bodyPivot.rotation.y = 0;
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.85;
            rig.rightArm.rotation.x = -Math.sin(t * Math.PI) * 2.4;
            rig.leftArm.rotation.x = -Math.sin(t * Math.PI) * 1.4;
          } else {
            h.animState = 'ultimate';
            rig.bodyPivot.rotation.y = 0;
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.65;
            rig.rightArm.rotation.x = -Math.sin(t * Math.PI) * 2.5;
            rig.leftArm.rotation.x = -Math.sin(t * Math.PI) * 2.1;
          }
        } else if (h.def.id === 'zilong') {
          if (h.activeSkillAnimIdx === 2) {
            h.animState = 'ultimate';
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.72;
            rig.bodyPivot.rotation.y = (1 - t) * Math.PI * 2;
            rig.rightArm.rotation.x = -1.55;
            rig.leftArm.rotation.x = -1.1;
          } else if (h.activeSkillAnimIdx === 1) {
            h.animState = 'skill2';
            rig.bodyPivot.rotation.y = 0;
            rig.bodyPivot.rotation.x = Math.sin(t * Math.PI) * 0.34;
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.22;
            rig.rightArm.rotation.x = -1.7;
            rig.leftArm.rotation.x = 0.65;
          } else {
            h.animState = 'skill1';
            rig.bodyPivot.rotation.y = 0;
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.52;
            rig.rightArm.rotation.x = -Math.sin(t * Math.PI) * 2.45;
            rig.leftArm.rotation.x = -Math.sin(t * Math.PI) * 1.25;
          }
        } else if (h.def.id === 'tigreal') {
          if (h.activeSkillAnimIdx === 2) {
            h.animState = 'ultimate';
            rig.bodyPivot.rotation.y = 0;
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.85;
            rig.rightArm.rotation.x = -Math.sin(t * Math.PI) * 2.55;
            rig.leftArm.rotation.x = -Math.sin(t * Math.PI) * 2.0;
          } else if (h.activeSkillAnimIdx === 1) {
            h.animState = 'skill2';
            rig.bodyPivot.rotation.y = 0;
            rig.bodyPivot.rotation.x = Math.sin(t * Math.PI) * 0.26;
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.2;
            rig.leftArm.rotation.x = -1.45;
            rig.rightArm.rotation.x = -0.55;
          } else {
            h.animState = 'skill1';
            rig.bodyPivot.rotation.y = 0;
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.3;
            rig.rightArm.rotation.x = -Math.sin(t * Math.PI) * 2.45;
            rig.leftArm.rotation.x = -0.55;
          }
        } else if (h.def.id === 'gatotkaca') {
          if (h.activeSkillAnimIdx === 2) {
            h.animState = 'ultimate';
            rig.bodyPivot.rotation.y = 0;
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 1.45;
            rig.leftArm.rotation.x = -Math.sin(t * Math.PI) * 2.5;
            rig.rightArm.rotation.x = -Math.sin(t * Math.PI) * 2.5;
          } else if (h.activeSkillAnimIdx === 1) {
            h.animState = 'skill2';
            rig.bodyPivot.rotation.y = 0;
            rig.bodyPivot.rotation.x = Math.sin(t * Math.PI) * 0.25;
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.24;
            rig.leftArm.rotation.x = -1.25;
            rig.rightArm.rotation.x = -1.25;
          } else {
            h.animState = 'skill1';
            rig.bodyPivot.rotation.y = Math.sin(t * Math.PI) * 0.32;
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.32;
            rig.rightArm.rotation.x = -Math.sin(t * Math.PI) * 2.35;
            rig.leftArm.rotation.x = -0.65;
          }
        } else if (h.def.id === 'lancelot') {
          if (h.activeSkillAnimIdx === 2) {
            h.animState = 'ultimate';
            rig.bodyPivot.rotation.y = 0;
            rig.bodyPivot.rotation.x = Math.sin(t * Math.PI) * 0.32;
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.48;
            rig.rightArm.rotation.x = -1.85;
            rig.leftArm.rotation.x = 0.85;
          } else if (h.activeSkillAnimIdx === 1) {
            h.animState = 'skill2';
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.35;
            rig.bodyPivot.rotation.y = (1 - t) * Math.PI * 4;
            rig.rightArm.rotation.x = -1.45;
            rig.leftArm.rotation.x = -0.75;
          } else {
            h.animState = 'skill1';
            rig.bodyPivot.rotation.y = 0;
            rig.bodyPivot.rotation.x = Math.sin(t * Math.PI) * 0.38;
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.2;
            rig.rightArm.rotation.x = -1.65;
            rig.leftArm.rotation.x = 0.75;
          }
        } else if (h.def.id === 'gusion') {
          if (h.activeSkillAnimIdx === 2) {
            h.animState = 'ultimate';
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.44;
            rig.bodyPivot.rotation.y = (1 - t) * Math.PI * 4;
            rig.rightArm.rotation.x = 0.65;
            rig.leftArm.rotation.x = 0.65;
          } else if (h.activeSkillAnimIdx === 1) {
            h.animState = 'skill2';
            rig.bodyPivot.rotation.y = Math.sin(t * Math.PI) * 0.42;
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.25;
            rig.rightArm.rotation.x = -Math.sin(t * Math.PI) * 1.95;
            rig.leftArm.rotation.x = -Math.sin(t * Math.PI) * 1.8;
          } else {
            h.animState = 'skill1';
            rig.bodyPivot.rotation.y = 0;
            rig.bodyPivot.rotation.x = Math.sin(t * Math.PI) * 0.28;
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.18;
            rig.rightArm.rotation.x = -Math.sin(t * Math.PI) * 2.1;
            rig.leftArm.rotation.x = 0.55;
          }
        } else if (h.def.id === 'kagura') {
          if (h.activeSkillAnimIdx === 2) {
            h.animState = 'ultimate';
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.72;
            rig.bodyPivot.rotation.y = (1 - t) * Math.PI * 2;
            rig.rightArm.rotation.x = -1.65;
            rig.leftArm.rotation.x = -1.45;
          } else if (h.activeSkillAnimIdx === 1) {
            h.animState = 'skill2';
            rig.bodyPivot.rotation.y = 0;
            rig.bodyPivot.rotation.x = Math.sin(t * Math.PI) * 0.22;
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.35;
            rig.leftArm.rotation.x = -1.2;
            rig.rightArm.rotation.x = -0.8;
          } else {
            h.animState = 'skill1';
            rig.bodyPivot.rotation.y = Math.sin(t * Math.PI) * 0.32;
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.22;
            rig.rightArm.rotation.x = -Math.sin(t * Math.PI) * 1.9;
            rig.leftArm.rotation.x = -0.65;
          }
        } else if (h.def.id === 'eudora') {
          if (h.activeSkillAnimIdx === 2) {
            h.animState = 'ultimate';
            rig.bodyPivot.rotation.y = 0;
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.92;
            rig.rightArm.rotation.x = -Math.sin(t * Math.PI) * 2.4;
            rig.leftArm.rotation.x = -Math.sin(t * Math.PI) * 2.4;
          } else if (h.activeSkillAnimIdx === 1) {
            h.animState = 'skill2';
            rig.bodyPivot.rotation.y = Math.sin(t * Math.PI) * 0.28;
            rig.bodyPivot.position.y = 0.12 + Math.sin(t * Math.PI) * 0.28;
            rig.rightArm.rotation.x = -Math.sin(t * Math.PI) * 2.05;
            rig.leftArm.rotation.x = -0.45;
          } else {
            h.animState = 'skill1';
            rig.bodyPivot.rotation.y = 0;
            rig.bodyPivot.position.y = 0.1 + Math.sin(t * Math.PI) * 0.22;
            rig.rightArm.rotation.x = -Math.sin(t * Math.PI) * 1.75;
            rig.leftArm.rotation.x = -Math.sin(t * Math.PI) * 1.3;
          }
        } else if (h.def.id === 'miya') {
          if (h.activeSkillAnimIdx === 2) {
            h.animState = 'ultimate';
            rig.bodyPivot.rotation.y = Math.sin(t * Math.PI) * 1.1;
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.42;
            rig.rightArm.rotation.x = -1.15 - Math.sin(t * Math.PI) * 0.45;
            rig.leftArm.rotation.x = -Math.sin(t * Math.PI) * 1.7;
          } else if (h.activeSkillAnimIdx === 1) {
            h.animState = 'skill2';
            rig.bodyPivot.rotation.y = 0;
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.26;
            rig.rightArm.rotation.x = -Math.sin(t * Math.PI) * 2.1;
            rig.leftArm.rotation.x = -Math.sin(t * Math.PI) * 1.45;
          } else {
            h.animState = 'skill1';
            rig.bodyPivot.rotation.y = -Math.sin(t * Math.PI) * 0.28;
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.16;
            rig.rightArm.rotation.x = -1.1;
            rig.leftArm.rotation.x = -Math.sin(t * Math.PI) * 1.65;
          }
        } else if (h.def.id === 'layla') {
          if (h.activeSkillAnimIdx === 2) {
            h.animState = 'ultimate';
            rig.bodyPivot.rotation.y = 0;
            rig.bodyPivot.rotation.x = -Math.sin(t * Math.PI) * 0.16;
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.14;
            rig.rightArm.rotation.x = -1.35;
            rig.leftArm.rotation.x = -1.05;
          } else if (h.activeSkillAnimIdx === 1) {
            h.animState = 'skill2';
            rig.bodyPivot.rotation.y = 0;
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.24;
            rig.rightArm.rotation.x = -Math.sin(t * Math.PI) * 1.55;
            rig.leftArm.rotation.x = -0.8;
          } else {
            h.animState = 'skill1';
            rig.bodyPivot.rotation.y = -Math.sin(t * Math.PI) * 0.22;
            rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.1;
            rig.rightArm.rotation.x = -1.25 - Math.sin(t * Math.PI) * 0.35;
            rig.leftArm.rotation.x = -0.75;
          }
        } else if (h.def.id === 'rafaela') {
          if (h.activeSkillAnimIdx === 2) {
            h.animState = 'ultimate';
            rig.bodyPivot.rotation.y = 0;
            rig.bodyPivot.position.y = 0.2 + Math.sin(t * Math.PI) * 0.72;
            rig.rightArm.rotation.x = -Math.sin(t * Math.PI) * 2.15;
            rig.leftArm.rotation.x = -Math.sin(t * Math.PI) * 1.9;
          } else if (h.activeSkillAnimIdx === 1) {
            h.animState = 'skill2';
            rig.bodyPivot.rotation.y = Math.sin(t * Math.PI) * 0.35;
            rig.bodyPivot.position.y = 0.16 + Math.sin(t * Math.PI) * 0.36;
            rig.rightArm.rotation.x = -1.35;
            rig.leftArm.rotation.x = -1.35;
          } else {
            h.animState = 'skill1';
            rig.bodyPivot.rotation.y = 0;
            rig.bodyPivot.position.y = 0.12 + Math.sin(t * Math.PI) * 0.24;
            rig.rightArm.rotation.x = -Math.sin(t * Math.PI) * 1.85;
            rig.leftArm.rotation.x = -0.85;
          }
        } else if (h.def.id === 'estes') {
          if (h.activeSkillAnimIdx === 2) {
            h.animState = 'ultimate';
            rig.bodyPivot.rotation.y = 0;
            rig.bodyPivot.position.y = 0.18 + Math.sin(t * Math.PI) * 0.64;
            rig.rightArm.rotation.x = -Math.sin(t * Math.PI) * 2.05;
            rig.leftArm.rotation.x = -Math.sin(t * Math.PI) * 1.85;
          } else if (h.activeSkillAnimIdx === 1) {
            h.animState = 'skill2';
            rig.bodyPivot.rotation.y = 0;
            rig.bodyPivot.position.y = 0.1 + Math.sin(t * Math.PI) * 0.24;
            rig.rightArm.rotation.x = -Math.sin(t * Math.PI) * 1.75;
            rig.leftArm.rotation.x = -0.75;
          } else {
            h.animState = 'skill1';
            rig.bodyPivot.rotation.y = Math.sin(t * Math.PI) * 0.28;
            rig.bodyPivot.position.y = 0.12 + Math.sin(t * Math.PI) * 0.26;
            rig.rightArm.rotation.x = -1.25;
            rig.leftArm.rotation.x = -1.25;
          }
        } else if (h.activeSkillAnimIdx === 2) {
          h.animState = 'ultimate';
          rig.bodyPivot.rotation.y = 0;
          rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.65;
          rig.leftArm.rotation.x = -Math.sin(t * Math.PI) * 2.2;
          rig.rightArm.rotation.x = -Math.sin(t * Math.PI) * 2.2;
        } else {
          h.animState = h.activeSkillAnimIdx === 1 ? 'skill2' : 'skill1';
          rig.bodyPivot.rotation.y = 0;
          rig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.25;
          rig.rightArm.rotation.x = -Math.sin(t * Math.PI) * 1.9;
          rig.leftArm.rotation.x = -Math.sin(t * Math.PI) * 0.9;
        }
        rig.bodyPivot.rotation.z = 0;
      } else if (h.hitFlashTimer > 0) {
        h.animState = 'hit';
        rig.bodyPivot.rotation.y = 0;
        rig.bodyPivot.rotation.z = -0.14;
      } else if (h.isMoving) {
        h.animState = 'walk';
        rig.bodyPivot.rotation.y = 0;
        rig.bodyPivot.rotation.z = 0;
        const swing = Math.sin(h.walkPhase) * 0.58;
        rig.leftLeg.rotation.x = swing;
        rig.rightLeg.rotation.x = -swing;
        rig.leftArm.rotation.x = -swing * 0.65;
        rig.bodyPivot.position.y = Math.abs(Math.cos(h.walkPhase)) * 0.09;
      } else {
        h.animState = 'idle';
        rig.bodyPivot.rotation.y = 0;
        rig.bodyPivot.rotation.z = 0;
        rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0, 12, dt);
        rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, 0, 12, dt);
        const idleLeftArm =
          h.def.id === 'layla'
            ? -0.48
            : h.def.id === 'tigreal' || h.def.id === 'estes'
            ? -0.38
            : h.def.id === 'gatotkaca'
            ? -0.26
            : h.def.id === 'lancelot' ||
              h.def.id === 'eudora' ||
              h.def.id === 'miya' ||
              h.def.id === 'rafaela'
            ? -0.35
            : h.def.id === 'gusion'
            ? -0.15
            : h.def.id === 'kagura'
            ? -0.32
            : 0;
        rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, idleLeftArm, 12, dt);
        rig.bodyPivot.position.y =
          h.def.id === 'eudora' || h.def.id === 'rafaela' || h.def.id === 'estes'
            ? 0.13 + Math.sin(elapsedSec * 2.5) * 0.055
            : Math.sin(elapsedSec * 2.5) * 0.04;
      }

      if (h.attackAnimTimer > 0 && h.skillAnimTimer <= 0 && h.stunTimer <= 0) {
        h.animState = 'basicAttack';
        if (h.def.id === 'miya') {
          const drawWave = Math.sin((h.attackAnimTimer / 0.28) * Math.PI);
          rig.rightArm.rotation.x = -0.82 - drawWave * 0.35;
          rig.leftArm.rotation.x = -drawWave * 1.65;
        } else if (h.def.id === 'layla') {
          const recoil = Math.sin((h.attackAnimTimer / 0.28) * Math.PI);
          rig.rightArm.rotation.x = -1.12 - recoil * 0.36;
          rig.leftArm.rotation.x = -0.78 - recoil * 0.22;
        } else {
          const thrustAmp =
            h.def.id === 'lancelot' || h.def.id === 'gusion'
              ? 1.85
              : h.def.id === 'zilong'
              ? 1.72
              : h.def.id === 'tigreal' || h.def.id === 'gatotkaca'
              ? 1.68
              : 1.45;
          rig.rightArm.rotation.x = -Math.sin((h.attackAnimTimer / 0.28) * Math.PI) * thrustAmp;
          if (h.def.id === 'gatotkaca' || h.def.id === 'gusion') {
            rig.leftArm.rotation.x = -Math.sin((h.attackAnimTimer / 0.28) * Math.PI) * 1.15;
          } else if (
            h.def.id === 'kagura' ||
            h.def.id === 'eudora' ||
            h.def.id === 'rafaela' ||
            h.def.id === 'estes'
          ) {
            rig.leftArm.rotation.x = -Math.sin((h.attackAnimTimer / 0.28) * Math.PI) * 0.9;
          }
        }
      } else if (h.skillAnimTimer <= 0 && h.stunTimer <= 0 && !h.recalling) {
        const idleArm =
          h.def.id === 'layla'
            ? -0.58
            : h.def.id === 'zilong'
            ? -0.32
            : h.def.id === 'tigreal' || h.def.id === 'miya'
            ? -0.42
            : h.def.id === 'gatotkaca'
            ? -0.26
            : h.def.id === 'lancelot'
            ? 0.24
            : h.def.id === 'gusion'
            ? 0.18
            : h.def.id === 'kagura'
            ? -0.28
            : h.def.id === 'eudora' || h.def.id === 'rafaela' || h.def.id === 'estes'
            ? -0.35
            : 0;
        rig.rightArm.rotation.x = h.isMoving ? Math.sin(h.walkPhase) * 0.45 : idleArm;
      }

      if (rig.orbitalGroup) {
        const spinRate =
          h.def.id === 'gusion' && (h.skillAnimTimer > 0 || h.speedBuffTimer > 0)
            ? 5.2
            : (h.def.id === 'miya' || h.def.id === 'layla') &&
              (h.skillAnimTimer > 0 || h.speedBuffTimer > 0)
            ? 4.8
            : (h.def.id === 'kagura' ||
                h.def.id === 'eudora' ||
                h.def.id === 'rafaela' ||
                h.def.id === 'estes') &&
              h.skillAnimTimer > 0
            ? 4.6
            : 1.8;
        rig.orbitalGroup.rotation.y += dt * spinRate;
      }
      if (rig.auraMesh) rig.auraMesh.rotation.z += dt * 0.7;
    }
  }

  public respawnHero(h: HeroEntity): void {
    const spawn = h.team === 'blue' ? BLUE_SPAWN : RED_SPAWN;
    h.alive = true;
    h.hp = h.maxHp;
    h.mana = h.maxMana;
    h.shield = 0;
    h.dots = [];
    h.stunTimer = 0;
    h.slowTimer = 0;
    h.deathAnimTimer = 0;
    h.rig.bodyPivot.rotation.set(0, 0, 0);
    h.rig.bodyPivot.position.set(0, 0, 0);
    h.pos.copy(spawn);
    h.rig.root.position.copy(spawn);
    h.rig.root.visible = true;
    h.aiRetreating = false;
    h.animState = 'idle';
  }
}
