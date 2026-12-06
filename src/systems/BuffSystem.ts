import * as THREE from 'three';
import { ActiveBuffBadge } from '../types/game';
import { EngineWorld, HeroEntity } from '../engine/EngineTypes';

export class BuffSystem {
  public updateHeroBuffs(
    world: EngineWorld,
    h: HeroEntity,
    dt: number,
    onDotTick: (target: HeroEntity, dmg: number, sourceId: string, isMagic: boolean) => void
  ): void {
    if (h.slowTimer > 0) h.slowTimer = Math.max(0, h.slowTimer - dt);
    if (h.stunTimer > 0) h.stunTimer = Math.max(0, h.stunTimer - dt);
    if (h.speedBuffTimer > 0) h.speedBuffTimer = Math.max(0, h.speedBuffTimer - dt);
    if (h.blueBuffTimer > 0) h.blueBuffTimer = Math.max(0, h.blueBuffTimer - dt);
    if (h.redBuffTimer > 0) h.redBuffTimer = Math.max(0, h.redBuffTimer - dt);
    if (h.turtleBuffTimer > 0) h.turtleBuffTimer = Math.max(0, h.turtleBuffTimer - dt);
    if (h.regenBuffTimer > 0) h.regenBuffTimer = Math.max(0, h.regenBuffTimer - dt);
    if (h.mathBuffTimer > 0) h.mathBuffTimer = Math.max(0, h.mathBuffTimer - dt);

    // Regen Battle/HUD button healing over time
    if (h.regenBuffTimer > 0) {
      h.hp = Math.min(h.maxHp, h.hp + 75 * dt);
      h.mana = Math.min(h.maxMana, h.mana + 38 * dt);
    }

    // Blue Buff mana regen bonus
    if (h.blueBuffTimer > 0) {
      h.mana = Math.min(h.maxMana, h.mana + 14 * dt);
    }

    // Damage over Time (DoT) effects
    if (h.dots.length > 0) {
      for (const dot of h.dots) {
        dot.remaining -= dt;
        dot.tickAccum += dt;
        if (dot.tickAccum >= 1.0) {
          dot.tickAccum -= 1.0;
          onDotTick(h, dot.damagePerSec, dot.sourceId, dot.isMagic);
        }
      }
      h.dots = h.dots.filter((d) => d.remaining > 0);
    }

    // Sync 3D visual indicators
    if (h.rig.stunRing) {
      h.rig.stunRing.visible = h.stunTimer > 0;
      if (h.stunTimer > 0) {
        h.rig.stunRing.rotation.z += dt * 4.5;
      }
    }
    if (h.rig.buffHalo) {
      const hasMajorBuff =
        h.blueBuffTimer > 0 || h.redBuffTimer > 0 || h.turtleBuffTimer > 0 || h.mathBuffTimer > 0;
      h.rig.buffHalo.visible = hasMajorBuff;
      if (hasMajorBuff) {
        const mat = h.rig.buffHalo.material as THREE.MeshBasicMaterial;
        if (h.turtleBuffTimer > 0) mat.color.setHex(0x34d399);
        else if (h.redBuffTimer > 0) mat.color.setHex(0xf97316);
        else if (h.blueBuffTimer > 0) mat.color.setHex(0x38bdf8);
        else mat.color.setHex(0xfacc15);
      }
    }
    if (h.rig.recallRing) {
      h.rig.recallRing.visible = h.recalling;
      if (h.recalling) {
        h.rig.recallRing.rotation.z -= dt * 3.0;
      }
    }
  }

  public getEffectiveCooldownReduction(h: HeroEntity): number {
    const blueCdr = h.blueBuffTimer > 0 ? 0.15 : 0;
    return Math.min(0.45, h.cooldownReduction + blueCdr);
  }

  public getEffectiveSpeed(h: HeroEntity): number {
    let mult = 1.0;
    if (h.slowTimer > 0) mult *= 0.65;
    if (h.speedBuffTimer > 0) mult *= 1.32;
    if (h.turtleBuffTimer > 0) mult *= 1.08;
    if (h.def.passive.effectType === 'gale-harmony') mult *= 1.05;
    return h.moveSpeed * mult;
  }

  public getActiveBuffBadges(h: HeroEntity): ActiveBuffBadge[] {
    const badges: ActiveBuffBadge[] = [];
    if (h.blueBuffTimer > 0) {
      badges.push({ id: 'blue', label: 'Buff Biru', remainingSec: Math.ceil(h.blueBuffTimer) });
    }
    if (h.redBuffTimer > 0) {
      badges.push({ id: 'red', label: 'Buff Merah', remainingSec: Math.ceil(h.redBuffTimer) });
    }
    if (h.turtleBuffTimer > 0) {
      badges.push({ id: 'turtle', label: 'Berkah Turtle', remainingSec: Math.ceil(h.turtleBuffTimer) });
    }
    if (h.regenBuffTimer > 0) {
      badges.push({ id: 'regen', label: 'Regen', remainingSec: Math.ceil(h.regenBuffTimer) });
    }
    if (h.mathBuffTimer > 0) {
      badges.push({ id: 'math', label: 'Cerdas +20%', remainingSec: Math.ceil(h.mathBuffTimer) });
    }
    if (h.shield > 0) {
      badges.push({ id: 'shield', label: `Perisai ${Math.round(h.shield)}`, remainingSec: 0 });
    }
    return badges;
  }
}
