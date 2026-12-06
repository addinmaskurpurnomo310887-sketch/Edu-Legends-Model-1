import * as THREE from 'three';
import { createAimIndicator } from '../game3d/models';
import { soundEngine } from '../services/audio';
import { EngineWorld, HeroEntity, MAP_HALF } from '../engine/EngineTypes';
import { BuffSystem } from './BuffSystem';
import { CombatSystem } from './CombatSystem';
import { LevelSystem } from './LevelSystem';

const _v3Aim = new THREE.Vector3();

export class AbilitySystem {
  private aimIndicator: ReturnType<typeof createAimIndicator>;
  private isAiming = false;
  private aimingSkillIdx: 0 | 1 | 2 = 0;
  private aimDirX = 0;
  private aimDirZ = -1;
  private aimRatio = 0.7;

  constructor(
    scene: THREE.Scene,
    private readonly combat: CombatSystem,
    private readonly levels: LevelSystem,
    private readonly buffs: BuffSystem
  ) {
    this.aimIndicator = createAimIndicator();
    scene.add(this.aimIndicator.group);
  }

  public updateAimPreview(
    h: HeroEntity,
    skillIndex: 0 | 1 | 2,
    dx: number,
    dy: number,
    active: boolean
  ): void {
    if (!active || !h.alive) {
      this.isAiming = false;
      this.aimIndicator.group.visible = false;
      return;
    }

    const skill = h.def.skills[skillIndex];
    const len = Math.hypot(dx, dy);
    if (len > 0.08) {
      this.aimDirX = dx / len;
      this.aimDirZ = dy / len;
      this.aimRatio = Math.min(1, Math.max(0.25, len));
    } else {
      this.aimDirX = Math.sin(h.facing);
      this.aimDirZ = Math.cos(h.facing);
      this.aimRatio = 0.65;
    }

    this.isAiming = true;
    this.aimingSkillIdx = skillIndex;
    this.aimIndicator.group.visible = true;
    this.aimIndicator.group.position.copy(h.pos);

    const range = Math.max(3.5, skill.range || skill.radius || 5);
    this.aimIndicator.rangeCircle.scale.setScalar(range);

    const aimType = skill.aimType || 'directional';
    if (aimType === 'self') {
      this.aimIndicator.arrowShaft.visible = false;
      this.aimIndicator.targetCircle.position.set(0, 0.11, 0);
      this.aimIndicator.targetCircle.scale.setScalar(Math.max(2, skill.radius));
    } else if (aimType === 'point') {
      this.aimIndicator.arrowShaft.visible = false;
      const dist = range * this.aimRatio;
      this.aimIndicator.targetCircle.position.set(
        this.aimDirX * dist,
        0.11,
        this.aimDirZ * dist
      );
      this.aimIndicator.targetCircle.scale.setScalar(Math.max(1.8, skill.radius));
    } else {
      this.aimIndicator.arrowShaft.visible = true;
      const angle = Math.atan2(this.aimDirX, this.aimDirZ);
      this.aimIndicator.arrowShaft.rotation.z = -angle;
      this.aimIndicator.arrowShaft.scale.set(1.3, range, 1);
      this.aimIndicator.arrowShaft.position.set(
        this.aimDirX * (range * 0.5),
        0.1,
        this.aimDirZ * (range * 0.5)
      );
      this.aimIndicator.targetCircle.position.set(
        this.aimDirX * range,
        0.11,
        this.aimDirZ * range
      );
      this.aimIndicator.targetCircle.scale.setScalar(Math.max(1.6, skill.radius * 0.75));
    }
  }

  public clearAimPreview(): void {
    this.isAiming = false;
    this.aimIndicator.group.visible = false;
  }

  public syncAimIndicatorPosition(h: HeroEntity): void {
    if (this.isAiming && h.alive) {
      this.aimIndicator.group.position.copy(h.pos);
    } else if (this.aimIndicator.group.visible) {
      this.aimIndicator.group.visible = false;
    }
  }

  public executeHeroSkill(
    world: EngineWorld,
    h: HeroEntity,
    skillIndex: 0 | 1 | 2,
    mathMultiplier: number,
    manualDir?: { x: number; z: number; ratio?: number }
  ): boolean {
    if (!h.alive || h.stunTimer > 0) return false;
    if (skillIndex === 2 && (h.level < 4 || h.skillLevels[2] <= 0)) return false;

    const skill = h.def.skills[skillIndex];
    if (h.skillCooldowns[skillIndex] > 0 || h.mana < skill.manaCost) return false;

    h.recalling = false;
    h.mana -= skill.manaCost;
    const cdr = this.buffs.getEffectiveCooldownReduction(h);
    h.skillCooldowns[skillIndex] = skill.cooldown * (1 - cdr);
    h.attackAnimTimer = 0.44;
    h.skillAnimTimer = 0.48;
    h.activeSkillAnimIdx = skillIndex;
    h.animState = skillIndex === 2 ? 'ultimate' : skillIndex === 1 ? 'skill2' : 'skill1';

    if (h.isPlayer) {
      if (skill.isUltimate) soundEngine.playUltimate();
      else soundEngine.playSkillCast();
    }

    const isMagic = h.def.role === 'Mage' || h.def.role === 'Support';
    const baseStat = isMagic ? h.magicPower * 1.15 + h.attack * 0.3 : h.attack * 1.1 + h.magicPower * 0.25;
    const rankMult = this.levels.getSkillRankMultiplier(h, skillIndex);
    const mathBuffBonus = h.mathBuffTimer > 0 ? 1.15 : 1.0;
    const turtleBonus = h.turtleBuffTimer > 0 ? 1.1 : 1.0;
    const totalPower = Math.round(
      baseStat * skill.damageMultiplier * rankMult * mathMultiplier * mathBuffBonus * turtleBonus
    );
    const colorHex = new THREE.Color(skill.color).getHex();

    // Determine direction & target position (manual drag aim > target > facing)
    let dirX = Math.sin(h.facing);
    let dirZ = Math.cos(h.facing);
    let targetPos = h.pos.clone();
    let autoTargetId: string | null = null;

    if (manualDir && Math.hypot(manualDir.x, manualDir.z) > 0.08) {
      const len = Math.hypot(manualDir.x, manualDir.z);
      dirX = manualDir.x / len;
      dirZ = manualDir.z / len;
      h.facing = Math.atan2(dirX, dirZ);
      const dist = Math.max(3, (skill.range || 6) * (manualDir.ratio ?? 0.8));
      targetPos.set(
        THREE.MathUtils.clamp(h.pos.x + dirX * dist, -MAP_HALF, MAP_HALF),
        0,
        THREE.MathUtils.clamp(h.pos.z + dirZ * dist, -MAP_HALF, MAP_HALF)
      );
    } else {
      const target = this.combat.findBestTargetForHero(world, h, Math.max(skill.range, 6.5));
      if (target) {
        _v3Aim.subVectors(target.pos, h.pos).setY(0);
        if (_v3Aim.lengthSq() > 0.01) {
          _v3Aim.normalize();
          dirX = _v3Aim.x;
          dirZ = _v3Aim.z;
          h.facing = Math.atan2(dirX, dirZ);
        }
        targetPos.copy(target.pos);
        autoTargetId = target.id;
      } else {
        const dist = Math.min(skill.range || 5.5, 6.5);
        targetPos.set(
          THREE.MathUtils.clamp(h.pos.x + dirX * dist, -MAP_HALF, MAP_HALF),
          0,
          THREE.MathUtils.clamp(h.pos.z + dirZ * dist, -MAP_HALF, MAP_HALF)
        );
      }
    }

    // Apply self heal / shield / speed / dash
    if (skill.healAmount) {
      const healVal = Math.round(skill.healAmount * rankMult * mathMultiplier);
      this.combat.healHero(world, h, healVal);
      if (h.def.role === 'Support') {
        world.heroes.forEach((ally) => {
          if (ally.team === h.team && ally.id !== h.id && ally.alive && ally.pos.distanceTo(h.pos) <= skill.radius) {
            this.combat.healHero(world, ally, healVal);
          }
        });
      }
    }

    if (skill.shieldAmount) {
      const sh = Math.round(skill.shieldAmount * rankMult * mathMultiplier);
      h.shield += sh;
      world.addWorldPopup(h.pos, `+${sh} Perisai`, '#38bdf8');
      if (h.def.role === 'Support') {
        world.heroes.forEach((ally) => {
          if (ally.team === h.team && ally.id !== h.id && ally.alive && ally.pos.distanceTo(h.pos) <= skill.radius) {
            ally.shield += Math.round(sh * 0.8);
          }
        });
      }
    }

    if (skill.speedBoost) {
      h.speedBuffTimer = Math.max(h.speedBuffTimer, 3.2);
      if (h.def.role === 'Support') {
        world.heroes.forEach((ally) => {
          if (ally.team === h.team && ally.id !== h.id && ally.alive && ally.pos.distanceTo(h.pos) <= skill.radius) {
            ally.speedBuffTimer = Math.max(ally.speedBuffTimer, 3.0);
          }
        });
      }
    }

    if (h.def.id === 'alucard') {
      h.speedBuffTimer = Math.max(h.speedBuffTimer, 2.5);
    }

    if (h.def.id === 'zilong' && skill.id === 'zilong-r') {
      h.slowTimer = 0;
      h.speedBuffTimer = Math.max(h.speedBuffTimer, 5.5);
      world.spawnVfxRing(h.pos.x, h.pos.z, 0.35, 3.2, 0x0ea5e9, 0.55);
    }

    if (h.def.id === 'gatotkaca' && skill.id === 'gatotkaca-r') {
      h.pos.x = THREE.MathUtils.clamp(targetPos.x, -MAP_HALF + 2, MAP_HALF - 2);
      h.pos.z = THREE.MathUtils.clamp(targetPos.z, -MAP_HALF + 2, MAP_HALF - 2);
      h.rig.root.position.copy(h.pos);
      world.spawnVfxRing(h.pos.x, h.pos.z, 0.6, skill.radius, 0x38bdf8, 0.7);
    }

    if (h.def.id === 'lancelot' && (skill.id === 'lancelot-q' || skill.id === 'lancelot-r')) {
      h.speedBuffTimer = Math.max(h.speedBuffTimer, 2.6);
      world.spawnVfxRing(h.pos.x, h.pos.z, 0.3, 2.4, 0x38bdf8, 0.38);
    }

    if (h.def.id === 'gusion') {
      h.speedBuffTimer = Math.max(h.speedBuffTimer, 2.8);
      if (skill.id === 'gusion-r') {
        h.skillCooldowns[0] = Math.min(h.skillCooldowns[0], 1.1);
        h.skillCooldowns[1] = Math.min(h.skillCooldowns[1], 1.3);
        world.spawnVfxRing(h.pos.x, h.pos.z, 0.4, 3.2, 0xa855f7, 0.5);
        world.spawnVfxRing(h.pos.x, h.pos.z, 0.25, 2.5, 0x38bdf8, 0.42);
      }
    }

    if (h.def.id === 'kagura') {
      if (skill.id === 'kagura-e') {
        h.slowTimer = 0;
        world.spawnVfxRing(h.pos.x, h.pos.z, 0.35, 3.0, 0x22d3ee, 0.46);
      } else if (skill.id === 'kagura-q') {
        world.spawnVfxRing(targetPos.x, targetPos.z, 0.3, 2.8, 0xe879f9, 0.4);
      }
    }

    const superconductorCharged = h.def.id === 'eudora' && h.speedBuffTimer > 0;
    if (h.def.id === 'eudora') {
      h.speedBuffTimer = Math.max(h.speedBuffTimer, 2.6);
      world.spawnVfxRing(h.pos.x, h.pos.z, 0.28, 2.6, 0x22d3ee, 0.42);
    }

    if (h.def.id === 'miya') {
      if (skill.id === 'miya-r') {
        h.slowTimer = 0;
        h.speedBuffTimer = Math.max(h.speedBuffTimer, 5.5);
        world.spawnVfxRing(h.pos.x, h.pos.z, 0.35, 3.3, 0xe0f2fe, 0.52);
        world.spawnVfxRing(h.pos.x, h.pos.z, 0.22, 2.6, 0x38bdf8, 0.44);
      } else if (skill.id === 'miya-q') {
        h.speedBuffTimer = Math.max(h.speedBuffTimer, 3.2);
        world.spawnVfxRing(h.pos.x, h.pos.z, 0.22, 1.9, 0x38bdf8, 0.34);
      }
    }

    if (h.def.id === 'layla') {
      if (skill.id === 'layla-r') {
        world.spawnVfxRing(h.pos.x, h.pos.z, 0.35, 3.2, 0x38bdf8, 0.56);
        world.spawnVfxRing(h.pos.x, h.pos.z, 0.22, 2.3, 0xfacc15, 0.45);
      } else if (skill.id === 'layla-q') {
        world.spawnVfxRing(h.pos.x, h.pos.z, 0.2, 1.85, 0xfacc15, 0.34);
      }
    }

    if (h.def.id === 'rafaela') {
      if (skill.id === 'rafaela-e') {
        h.slowTimer = 0;
        world.heroes.forEach((ally) => {
          if (ally.team === h.team && ally.alive && ally.pos.distanceTo(h.pos) <= skill.radius) {
            ally.slowTimer = 0;
          }
        });
        world.spawnVfxRing(h.pos.x, h.pos.z, 0.4, 4.2, 0x34d399, 0.52);
        world.spawnVfxRing(h.pos.x, h.pos.z, 0.25, 2.8, 0xfde047, 0.45);
      } else if (skill.id === 'rafaela-r') {
        world.spawnVfxRing(h.pos.x, h.pos.z, 0.35, 3.4, 0xfbbf24, 0.56);
        world.spawnVfxRing(h.pos.x, h.pos.z, 0.22, 2.5, 0x38bdf8, 0.46);
      }
    }

    if (h.def.id === 'estes') {
      if (skill.id === 'estes-r') {
        h.mana = Math.min(h.maxMana, h.mana + 95);
        world.spawnVfxRing(h.pos.x, h.pos.z, 0.45, 4.6, 0x6ee7b7, 0.58);
        world.spawnVfxRing(h.pos.x, h.pos.z, 0.28, 3.2, 0x7dd3fc, 0.48);
      } else if (skill.id === 'estes-q') {
        world.spawnVfxRing(h.pos.x, h.pos.z, 0.32, 3.4, 0x34d399, 0.46);
        world.spawnVfxRing(h.pos.x, h.pos.z, 0.2, 2.2, 0xe0f2fe, 0.38);
      }
    }

    if (skill.dashDistance) {
      h.pos.x = THREE.MathUtils.clamp(h.pos.x + dirX * skill.dashDistance, -MAP_HALF, MAP_HALF);
      h.pos.z = THREE.MathUtils.clamp(h.pos.z + dirZ * skill.dashDistance, -MAP_HALF, MAP_HALF);
      h.rig.root.position.copy(h.pos);
    }

    const passiveDot =
      h.def.passive.effectType === 'solar-pierce' || h.def.passive.effectType === 'shadow-bleed'
        ? { dotDamagePerSec: skill.dotDamagePerSec || 24, dotDuration: skill.dotDuration || 3 }
        : { dotDamagePerSec: skill.dotDamagePerSec || 0, dotDuration: skill.dotDuration || 0 };

    const combatOpts = {
      slowDuration: skill.slowDuration || 0,
      stunDuration: skill.stunDuration || 0,
      dotDamagePerSec: passiveDot.dotDamagePerSec,
      dotDuration: passiveDot.dotDuration,
      critChance: h.critChance + (skill.critBonus || 0) + (superconductorCharged ? 0.24 : 0),
      isSkill: true,
    };

    if (skill.effectType === 'projectile' || skill.effectType === 'beam') {
      world.spawnProjectile({
        sourceId: h.id,
        sourceTeam: h.team,
        startPos: h.pos.clone().setY(1.3),
        targetPos: targetPos.clone().setY(1.1),
        targetId: manualDir ? null : autoTargetId,
        speed: skill.effectType === 'beam' ? 29 : 24,
        damage: totalPower,
        isMagic,
        aoeRadius: skill.radius,
        slowDuration: combatOpts.slowDuration,
        stunDuration: combatOpts.stunDuration,
        dotDamagePerSec: combatOpts.dotDamagePerSec,
        dotDuration: combatOpts.dotDuration,
        critChance: combatOpts.critChance,
        colorHex,
      });
      if (h.def.id === 'miya' && skill.id === 'miya-q') {
        const baseAng = Math.atan2(targetPos.x - h.pos.x, targetPos.z - h.pos.z);
        for (const offsetAng of [-0.18, 0.18]) {
          const splitAng = baseAng + offsetAng;
          const splitDist = Math.max(6, skill.range);
          const splitTarget = new THREE.Vector3(
            THREE.MathUtils.clamp(h.pos.x + Math.sin(splitAng) * splitDist, -MAP_HALF, MAP_HALF),
            1.1,
            THREE.MathUtils.clamp(h.pos.z + Math.cos(splitAng) * splitDist, -MAP_HALF, MAP_HALF)
          );
          world.spawnProjectile({
            sourceId: h.id,
            sourceTeam: h.team,
            startPos: h.pos.clone().setY(1.3),
            targetPos: splitTarget,
            targetId: null,
            speed: 25,
            damage: Math.round(totalPower * 0.45),
            isMagic: false,
            aoeRadius: skill.radius * 0.75,
            slowDuration: 0,
            stunDuration: 0,
            dotDamagePerSec: 0,
            dotDuration: 0,
            critChance: combatOpts.critChance,
            colorHex: 0xe0f2fe,
          });
        }
      }
    } else {
      const center =
        skill.id === 'alucard-e'
          ? h.pos
          : skill.effectType === 'meteor' || skill.aimType === 'point'
          ? targetPos
          : skill.effectType === 'slash'
          ? _v3Aim.set(h.pos.x + dirX * 2.2, 0, h.pos.z + dirZ * 2.2).clone()
          : h.pos;

      world.spawnVfxRing(
        center.x,
        center.z,
        0.5,
        skill.radius,
        colorHex,
        skill.isUltimate ? 0.68 : 0.42
      );
      if (skill.isUltimate) {
        world.spawnVfxRing(center.x, center.z, 0.25, skill.radius * 1.28, 0xfacc15, 0.8);
      }
      this.combat.applyAreaDamage(world, h, center, skill.radius, totalPower, isMagic, combatOpts);

      if (h.def.id === 'zilong' && skill.id === 'zilong-q') {
        const enemyTeam = h.team === 'blue' ? 'red' : 'blue';
        const flipTarget = world.heroes.find(
          (eh) => eh.alive && eh.team === enemyTeam && eh.pos.distanceTo(h.pos) <= skill.range
        );
        if (flipTarget) {
          flipTarget.pos.x = THREE.MathUtils.clamp(h.pos.x - dirX * 2.1, -MAP_HALF + 2, MAP_HALF - 2);
          flipTarget.pos.z = THREE.MathUtils.clamp(h.pos.z - dirZ * 2.1, -MAP_HALF + 2, MAP_HALF - 2);
          flipTarget.rig.root.position.copy(flipTarget.pos);
        }
      }

      if (h.def.id === 'tigreal') {
        const enemyTeam = h.team === 'blue' ? 'red' : 'blue';
        if (skill.id === 'tigreal-r') {
          world.heroes.forEach((eh) => {
            if (eh.alive && eh.team === enemyTeam && eh.pos.distanceTo(h.pos) <= skill.radius) {
              const dx = eh.pos.x - h.pos.x;
              const dz = eh.pos.z - h.pos.z;
              const len = Math.hypot(dx, dz) || 1;
              eh.pos.x = THREE.MathUtils.clamp(h.pos.x + (dx / len) * 1.9, -MAP_HALF + 2, MAP_HALF - 2);
              eh.pos.z = THREE.MathUtils.clamp(h.pos.z + (dz / len) * 1.9, -MAP_HALF + 2, MAP_HALF - 2);
              eh.rig.root.position.copy(eh.pos);
            }
          });
        } else if (skill.id === 'tigreal-e') {
          world.heroes.forEach((eh) => {
            if (eh.alive && eh.team === enemyTeam && eh.pos.distanceTo(h.pos) <= skill.radius + 0.5) {
              eh.pos.x = THREE.MathUtils.clamp(eh.pos.x + dirX * 1.8, -MAP_HALF + 2, MAP_HALF - 2);
              eh.pos.z = THREE.MathUtils.clamp(eh.pos.z + dirZ * 1.8, -MAP_HALF + 2, MAP_HALF - 2);
              eh.rig.root.position.copy(eh.pos);
            }
          });
        }
      }

      if (h.def.id === 'gatotkaca' && skill.id === 'gatotkaca-e') {
        const enemyTeam = h.team === 'blue' ? 'red' : 'blue';
        world.heroes.forEach((eh) => {
          if (eh.alive && eh.team === enemyTeam && eh.pos.distanceTo(h.pos) <= skill.radius + 0.6) {
            const dx = eh.pos.x - h.pos.x;
            const dz = eh.pos.z - h.pos.z;
            const len = Math.hypot(dx, dz) || 1;
            const pullDist = Math.max(1.6, len - 1.1);
            eh.pos.x = THREE.MathUtils.clamp(h.pos.x + (dx / len) * pullDist, -MAP_HALF + 2, MAP_HALF - 2);
            eh.pos.z = THREE.MathUtils.clamp(h.pos.z + (dz / len) * pullDist, -MAP_HALF + 2, MAP_HALF - 2);
            eh.rig.root.position.copy(eh.pos);
          }
        });
        world.spawnVfxRing(h.pos.x, h.pos.z, 0.35, skill.radius, 0x38bdf8, 0.45);
      }

      if (h.def.id === 'lancelot' && skill.id === 'lancelot-e') {
        for (let i = 0; i < 3; i++) {
          const ang = h.facing + (i * Math.PI * 2) / 3;
          world.spawnVfxRing(
            center.x + Math.cos(ang) * 1.45,
            center.z + Math.sin(ang) * 1.45,
            0.25,
            2.1,
            i === 0 ? 0xf472b6 : 0x38bdf8,
            0.46
          );
        }
      }

      if (h.def.id === 'gusion' && skill.id === 'gusion-e') {
        for (let i = -1; i <= 1; i++) {
          const spreadAng = h.facing + i * 0.42;
          world.spawnVfxRing(
            h.pos.x + Math.sin(spreadAng) * 2.6,
            h.pos.z + Math.cos(spreadAng) * 2.6,
            0.2,
            1.9,
            i === 0 ? 0x38bdf8 : 0xa855f7,
            0.44
          );
        }
      }

      if (h.def.id === 'kagura' && skill.id === 'kagura-r') {
        const enemyTeam = h.team === 'blue' ? 'red' : 'blue';
        world.heroes.forEach((eh) => {
          if (eh.alive && eh.team === enemyTeam && eh.pos.distanceTo(center) <= skill.radius) {
            const dx = eh.pos.x - center.x;
            const dz = eh.pos.z - center.z;
            const len = Math.hypot(dx, dz) || 1;
            const pulled = Math.max(1.2, len * 0.48);
            eh.pos.x = THREE.MathUtils.clamp(center.x + (dx / len) * pulled, -MAP_HALF + 2, MAP_HALF - 2);
            eh.pos.z = THREE.MathUtils.clamp(center.z + (dz / len) * pulled, -MAP_HALF + 2, MAP_HALF - 2);
            eh.rig.root.position.copy(eh.pos);
          }
        });
        world.spawnVfxRing(center.x, center.z, 0.35, skill.radius * 0.92, 0x22d3ee, 0.65);
        world.spawnVfxRing(center.x, center.z, 0.2, skill.radius * 0.55, 0xe879f9, 0.58);
      }

      if (h.def.id === 'eudora' && skill.id === 'eudora-r') {
        world.spawnVfxRing(center.x, center.z, 0.45, skill.radius * 0.95, 0x22d3ee, 0.72);
        world.spawnVfxRing(center.x, center.z, 0.25, skill.radius * 0.62, 0xa855f7, 0.65);
      }

      if (h.def.id === 'miya' && skill.id === 'miya-e') {
        world.spawnVfxRing(center.x, center.z, 0.35, skill.radius * 0.85, 0x38bdf8, 0.55);
        world.spawnVfxRing(center.x, center.z, 0.2, skill.radius * 0.52, 0xe0f2fe, 0.48);
      }

      if (h.def.id === 'layla' && skill.id === 'layla-e') {
        world.spawnVfxRing(center.x, center.z, 0.35, skill.radius * 0.85, 0xa855f7, 0.54);
        world.spawnVfxRing(center.x, center.z, 0.2, skill.radius * 0.52, 0x38bdf8, 0.46);
      }

      if (h.def.id === 'rafaela' && skill.id === 'rafaela-q') {
        world.spawnVfxRing(center.x, center.z, 0.3, skill.radius * 0.86, 0xfde047, 0.52);
        world.spawnVfxRing(center.x, center.z, 0.18, skill.radius * 0.5, 0x38bdf8, 0.44);
      }

      if (h.def.id === 'estes' && skill.id === 'estes-e') {
        world.spawnVfxRing(center.x, center.z, 0.35, skill.radius * 0.88, 0x10b981, 0.54);
        world.spawnVfxRing(center.x, center.z, 0.2, skill.radius * 0.54, 0x7dd3fc, 0.46);
      }
    }

    return true;
  }
}
