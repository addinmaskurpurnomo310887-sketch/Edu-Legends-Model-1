import * as THREE from 'three';
import { soundEngine } from '../services/audio';
import { BattleSpellId, TargetPriority, TeamSide } from '../types/game';
import {
  AlliedLordEntity,
  BaseEntity,
  EngineWorld,
  HeroEntity,
  JungleEntity,
  MinionEntity,
  TargetRef,
  TowerEntity,
} from '../engine/EngineTypes';
import { BaseSystem } from './BaseSystem';
import { ItemSystem } from './ItemSystem';
import { LevelSystem } from './LevelSystem';
import { TurretSystem } from './TurretSystem';

const _v3Tmp = new THREE.Vector3();

export class CombatSystem {
  constructor(
    private readonly levels: LevelSystem,
    private readonly items: ItemSystem,
    private readonly turrets: TurretSystem,
    private readonly bases: BaseSystem
  ) {}

  public findEntityById(world: EngineWorld, id: string | null): TargetRef | null {
    if (!id) return null;
    const h = world.heroes.find((x) => x.id === id && x.alive);
    if (h) return { id: h.id, kind: 'hero', pos: h.pos };
    const m = world.minions.find((x) => x.id === id && x.alive);
    if (m) return { id: m.id, kind: 'minion', pos: m.pos };
    const l = world.alliedLords.find((x) => x.id === id && x.alive);
    if (l) return { id: l.id, kind: 'lord', pos: l.pos };
    const t = world.towers.find((x) => x.id === id && x.alive);
    if (t) return { id: t.id, kind: 'tower', pos: t.pos };
    const j = world.jungles.find((x) => x.id === id && x.alive);
    if (j) return { id: j.id, kind: 'jungle', pos: j.pos };
    for (const s of ['blue', 'red'] as TeamSide[]) {
      if (world.bases[s].id === id && world.bases[s].alive) {
        return { id: world.bases[s].id, kind: 'base', pos: world.bases[s].pos };
      }
    }
    return null;
  }

  public findBestTargetForHero(
    world: EngineWorld,
    h: HeroEntity,
    range: number,
    priority?: TargetPriority
  ): TargetRef | null {
    const enemyTeam: TeamSide = h.team === 'blue' ? 'red' : 'blue';
    const mode: TargetPriority = priority || world.settings.targetPriority || 'heroFirst';

    // Visible enemy heroes in range
    const heroCandidates = world.heroes.filter(
      (eh) =>
        eh.alive &&
        eh.team === enemyTeam &&
        !(eh.inBush && h.pos.distanceTo(eh.pos) > 4.2) &&
        h.pos.distanceTo(eh.pos) <= range
    );

    if (mode === 'heroFirst' && heroCandidates.length > 0) {
      heroCandidates.sort((a, b) => a.hp - b.hp);
      return { id: heroCandidates[0].id, kind: 'hero', pos: heroCandidates[0].pos };
    }

    if (mode === 'lowestHp') {
      let best: TargetRef | null = null;
      let lowestRatio = Infinity;
      const consider = (id: string, kind: TargetRef['kind'], pos: THREE.Vector3, hp: number, maxHp: number) => {
        const ratio = hp / Math.max(1, maxHp);
        if (ratio < lowestRatio) {
          lowestRatio = ratio;
          best = { id, kind, pos };
        }
      };
      heroCandidates.forEach((eh) => consider(eh.id, 'hero', eh.pos, eh.hp, eh.maxHp));
      world.alliedLords.forEach((l) => {
        if (l.alive && l.team === enemyTeam && h.pos.distanceTo(l.pos) <= range) {
          consider(l.id, 'lord', l.pos, l.hp, l.maxHp);
        }
      });
      world.minions.forEach((m) => {
        if (m.alive && m.team === enemyTeam && h.pos.distanceTo(m.pos) <= range) {
          consider(m.id, 'minion', m.pos, m.hp, m.maxHp);
        }
      });
      if (best) return best;
    }

    if (mode === 'nearest') {
      let best: TargetRef | null = null;
      let minDist = range + 0.5;
      const check = (id: string, kind: TargetRef['kind'], pos: THREE.Vector3) => {
        const d = h.pos.distanceTo(pos);
        if (d <= minDist) {
          minDist = d;
          best = { id, kind, pos };
        }
      };
      heroCandidates.forEach((eh) => check(eh.id, 'hero', eh.pos));
      world.alliedLords.forEach((l) => {
        if (l.alive && l.team === enemyTeam) check(l.id, 'lord', l.pos);
      });
      world.minions.forEach((m) => {
        if (m.alive && m.team === enemyTeam) check(m.id, 'minion', m.pos);
      });
      world.jungles.forEach((j) => {
        if (j.alive) check(j.id, 'jungle', j.pos);
      });
      if (best) return best;
    }

    if (heroCandidates.length > 0) {
      heroCandidates.sort((a, b) => a.pos.distanceTo(h.pos) - b.pos.distanceTo(h.pos));
      return { id: heroCandidates[0].id, kind: 'hero', pos: heroCandidates[0].pos };
    }

    // Enemy Allied Lord
    for (const l of world.alliedLords) {
      if (l.alive && l.team === enemyTeam && h.pos.distanceTo(l.pos) <= range + 1) {
        return { id: l.id, kind: 'lord', pos: l.pos };
      }
    }

    // Enemy Minions
    let bestMinion: MinionEntity | null = null;
    let bestMinionDist = range;
    for (const m of world.minions) {
      if (!m.alive || m.team !== enemyTeam) continue;
      const d = h.pos.distanceTo(m.pos);
      if (d <= bestMinionDist) {
        bestMinionDist = d;
        bestMinion = m;
      }
    }
    if (bestMinion) return { id: bestMinion.id, kind: 'minion', pos: bestMinion.pos };

    // Vulnerable Turret
    for (const t of world.towers) {
      if (
        t.alive &&
        t.team === enemyTeam &&
        !this.turrets.isTowerShielded(world, t) &&
        h.pos.distanceTo(t.pos) <= range + 1.8
      ) {
        return { id: t.id, kind: 'tower', pos: t.pos };
      }
    }

    // Vulnerable Enemy Base
    const eb = world.bases[enemyTeam];
    if (eb.alive && !this.bases.isBaseShielded(world, enemyTeam) && h.pos.distanceTo(eb.pos) <= range + 3.5) {
      return { id: eb.id, kind: 'base', pos: eb.pos };
    }

    // Jungle monsters
    for (const j of world.jungles) {
      if (j.alive && h.pos.distanceTo(j.pos) <= range) {
        return { id: j.id, kind: 'jungle', pos: j.pos };
      }
    }

    return null;
  }

  public performBasicAttack(world: EngineWorld, attacker: HeroEntity, target: TargetRef): void {
    const dragonSurge = attacker.def.id === 'zilong' && attacker.speedBuffTimer > 0;
    const moonBlessing = attacker.def.id === 'miya' && attacker.speedBuffTimer > 0;
    const effectiveCooldown =
      attacker.attackCooldown *
      (1 - attacker.attackSpeedBonus) *
      (dragonSurge ? 0.68 : moonBlessing ? 0.72 : 1.0);
    attacker.attackTimer = Math.max(0.24, effectiveCooldown);
    attacker.attackAnimTimer = 0.28;
    attacker.animState = 'basicAttack';

    _v3Tmp.subVectors(target.pos, attacker.pos);
    if (_v3Tmp.lengthSq() > 0.01) {
      attacker.facing = Math.atan2(_v3Tmp.x, _v3Tmp.z);
    }

    if (attacker.isPlayer) soundEngine.playAttack();

    let dmg = attacker.attack;
    if (attacker.redBuffTimer > 0) {
      dmg = Math.round(dmg * 1.18);
    }
    if (attacker.mathBuffTimer > 0) {
      dmg = Math.round(dmg * 1.15);
    }
    if (attacker.turtleBuffTimer > 0) {
      dmg = Math.round(dmg * 1.1);
    }

    const isRanged = attacker.attackRange > 4.5;
    if (isRanged) {
      const projColor = new THREE.Color(attacker.def.visual.accentColor).getHex();
      const laylaDistFactor =
        attacker.def.id === 'layla'
          ? THREE.MathUtils.clamp((attacker.pos.distanceTo(target.pos) - 3.0) / 7.2, 0, 1)
          : 0;
      const rangedDmg =
        attacker.def.id === 'layla' ? Math.round(dmg * (1 + laylaDistFactor * 0.2)) : dmg;
      world.spawnProjectile({
        sourceId: attacker.id,
        sourceTeam: attacker.team,
        startPos: attacker.pos.clone().setY(1.3),
        targetPos: target.pos.clone().setY(1.1),
        targetId: target.id,
        speed: attacker.def.id === 'layla' ? 24 : 22,
        damage: rangedDmg,
        isMagic: attacker.def.role === 'Mage',
        slowDuration: attacker.redBuffTimer > 0 ? 1.2 : 0,
        critChance: attacker.critChance + laylaDistFactor * 0.18,
        colorHex: projColor,
      });
      if (attacker.def.id === 'kagura') {
        world.spawnVfxRing(attacker.pos.x, attacker.pos.z, 0.14, 0.95, 0xe879f9, 0.22);
      } else if (attacker.def.id === 'eudora') {
        world.spawnVfxRing(attacker.pos.x, attacker.pos.z, 0.14, 1.0, 0x8b5cf6, 0.22);
      } else if (attacker.def.id === 'layla') {
        world.spawnVfxRing(attacker.pos.x, attacker.pos.z, 0.16, 1.1, 0x38bdf8, 0.24);
      } else if (attacker.def.id === 'rafaela') {
        world.spawnVfxRing(attacker.pos.x, attacker.pos.z, 0.14, 1.0, 0xfbbf24, 0.22);
      } else if (attacker.def.id === 'estes') {
        attacker.mana = Math.min(attacker.maxMana, attacker.mana + 12);
        world.spawnVfxRing(attacker.pos.x, attacker.pos.z, 0.14, 1.0, 0x34d399, 0.22);
      } else if (attacker.def.id === 'miya') {
        world.spawnVfxRing(attacker.pos.x, attacker.pos.z, 0.14, 1.0, 0x38bdf8, 0.22);
        if (moonBlessing) {
          const sideX = Math.cos(attacker.facing) * 0.32;
          const sideZ = -Math.sin(attacker.facing) * 0.32;
          world.spawnProjectile({
            sourceId: attacker.id,
            sourceTeam: attacker.team,
            startPos: new THREE.Vector3(attacker.pos.x + sideX, 1.42, attacker.pos.z + sideZ),
            targetPos: target.pos.clone().setY(1.1),
            targetId: target.id,
            speed: 24,
            damage: Math.round(dmg * 0.42),
            isMagic: false,
            slowDuration: 0,
            critChance: attacker.critChance + 0.12,
            colorHex: 0xe0f2fe,
          });
        }
      }
    } else {
      const pursuitActive = attacker.def.id === 'alucard' && attacker.speedBuffTimer > 0;
      const dragonFlurryActive = attacker.def.id === 'zilong' && attacker.speedBuffTimer > 0;
      const soulCutterActive = attacker.def.id === 'lancelot' && attacker.speedBuffTimer > 0;
      const daggerSpecialistActive = attacker.def.id === 'gusion' && attacker.speedBuffTimer > 0;
      const steelBonesActive =
        attacker.def.id === 'gatotkaca' && attacker.hp < attacker.maxHp * 0.72;
      const finalMeleeDmg = daggerSpecialistActive
        ? Math.round(dmg * 1.22)
        : pursuitActive || soulCutterActive
        ? Math.round(dmg * 1.2)
        : dragonFlurryActive
        ? Math.round(dmg * 1.18)
        : steelBonesActive
        ? Math.round(dmg * 1.16)
        : dmg;
      this.deliverDirectHit(world, attacker, target.id, finalMeleeDmg, false, {
        critChance:
          attacker.critChance +
          (soulCutterActive
            ? 0.2
            : pursuitActive || dragonFlurryActive || daggerSpecialistActive
            ? 0.12
            : 0),
        slowDuration: attacker.redBuffTimer > 0 ? 1.2 : 0,
      });
      if (pursuitActive || dragonFlurryActive) {
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + Math.round(finalMeleeDmg * 0.08));
      } else if (daggerSpecialistActive) {
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + Math.round(finalMeleeDmg * 0.12));
      } else if (steelBonesActive) {
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + Math.round(finalMeleeDmg * 0.14));
      }
      if (attacker.def.id === 'tigreal') {
        const maxFearless = Math.round(attacker.maxHp * 0.22);
        attacker.shield = Math.min(maxFearless, attacker.shield + 16 + attacker.level * 3);
      }
      const ringCol =
        attacker.def.id === 'alucard' ||
        attacker.def.id === 'gatotkaca' ||
        attacker.def.id === 'lancelot' ||
        attacker.def.id === 'gusion'
          ? 0x38bdf8
          : attacker.def.id === 'zilong'
          ? 0x0ea5e9
          : attacker.def.id === 'tigreal'
          ? 0xf59e0b
          : 0xfbbf24;
      world.spawnVfxRing(
        target.pos.x,
        target.pos.z,
        0.2,
        pursuitActive ||
          dragonFlurryActive ||
          steelBonesActive ||
          soulCutterActive ||
          daggerSpecialistActive
          ? 1.85
          : 1.35,
        ringCol,
        0.24
      );
      if (attacker.def.id === 'zilong' || attacker.def.id === 'gatotkaca') {
        world.spawnVfxRing(target.pos.x, target.pos.z, 0.12, 1.15, 0xfacc15, 0.2);
      } else if (attacker.def.id === 'lancelot') {
        world.spawnVfxRing(target.pos.x, target.pos.z, 0.12, 1.15, 0xf472b6, 0.2);
      } else if (attacker.def.id === 'gusion') {
        world.spawnVfxRing(target.pos.x, target.pos.z, 0.12, 1.15, 0xa855f7, 0.2);
      }
    }
  }

  public deliverDirectHit(
    world: EngineWorld,
    attacker: HeroEntity | null,
    targetId: string,
    rawDamage: number,
    isMagic: boolean,
    opts?: {
      critChance?: number;
      slowDuration?: number;
      stunDuration?: number;
      dotDamagePerSec?: number;
      dotDuration?: number;
      isSkill?: boolean;
    }
  ): void {
    const hero = world.heroes.find((h) => h.id === targetId && h.alive);
    if (hero) {
      this.damageHero(world, hero, rawDamage, attacker, isMagic, opts);
      return;
    }
    const minion = world.minions.find((m) => m.id === targetId && m.alive);
    if (minion) {
      this.damageMinion(world, minion, rawDamage, attacker);
      return;
    }
    const lord = world.alliedLords.find((l) => l.id === targetId && l.alive);
    if (lord) {
      this.damageAlliedLord(world, lord, rawDamage, attacker);
      return;
    }
    const tower = world.towers.find((t) => t.id === targetId && t.alive);
    if (tower) {
      this.damageTower(world, tower, rawDamage, attacker);
      return;
    }
    const jungle = world.jungles.find((j) => j.id === targetId && j.alive);
    if (jungle) {
      this.damageJungle(world, jungle, rawDamage, attacker);
      return;
    }
    const base = (['blue', 'red'] as TeamSide[])
      .map((s) => world.bases[s])
      .find((b) => b.id === targetId && b.alive);
    if (base) {
      this.damageBase(world, base, rawDamage, attacker);
    }
  }

  public applyAreaDamage(
    world: EngineWorld,
    attacker: HeroEntity,
    center: THREE.Vector3,
    radius: number,
    rawDamage: number,
    isMagic: boolean,
    opts?: {
      slowDuration?: number;
      stunDuration?: number;
      dotDamagePerSec?: number;
      dotDuration?: number;
      critChance?: number;
      isSkill?: boolean;
    }
  ): void {
    const enemyTeam: TeamSide = attacker.team === 'blue' ? 'red' : 'blue';
    world.heroes.forEach((eh) => {
      if (eh.alive && eh.team === enemyTeam && eh.pos.distanceTo(center) <= radius) {
        this.damageHero(world, eh, rawDamage, attacker, isMagic, opts);
      }
    });
    world.minions.forEach((m) => {
      if (m.alive && m.team === enemyTeam && m.pos.distanceTo(center) <= radius) {
        this.damageMinion(world, m, rawDamage, attacker);
      }
    });
    world.alliedLords.forEach((l) => {
      if (l.alive && l.team === enemyTeam && l.pos.distanceTo(center) <= radius + 1.2) {
        this.damageAlliedLord(world, l, rawDamage, attacker);
      }
    });
    world.jungles.forEach((j) => {
      if (j.alive && j.pos.distanceTo(center) <= radius + 0.8) {
        this.damageJungle(world, j, rawDamage, attacker);
      }
    });
    world.towers.forEach((t) => {
      if (t.alive && t.team === enemyTeam && t.pos.distanceTo(center) <= radius + 1.6) {
        this.damageTower(world, t, rawDamage * 0.65, attacker);
      }
    });
    const enemyBase = world.bases[enemyTeam];
    if (enemyBase.alive && enemyBase.pos.distanceTo(center) <= radius + 3.4) {
      this.damageBase(world, enemyBase, rawDamage * 0.65, attacker);
    }
  }

  public damageHero(
    world: EngineWorld,
    target: HeroEntity,
    rawDamage: number,
    attacker: HeroEntity | null,
    isMagic: boolean,
    opts?: {
      critChance?: number;
      slowDuration?: number;
      stunDuration?: number;
      dotDamagePerSec?: number;
      dotDuration?: number;
      isSkill?: boolean;
      isTrueDamage?: boolean;
    }
  ): void {
    if (!target.alive) return;
    target.recalling = false;

    // Critical calculation
    let isCrit = false;
    let damageBeforeDef = rawDamage;
    if (!opts?.isTrueDamage && opts?.critChance && Math.random() < opts.critChance) {
      isCrit = true;
      const critMult = attacker && this.items.hasPassive(attacker, 'crit-strike') ? 2.0 : 1.75;
      damageBeforeDef = Math.round(rawDamage * critMult);
      if (attacker?.isPlayer) soundEngine.playCrit();
    }

    // Physical vs Magic Defense mitigation + Armor Pierce
    let dmg = Math.round(damageBeforeDef);
    if (!opts?.isTrueDamage) {
      let defStat = isMagic ? target.magicDefense : target.defense;
      if (!isMagic && attacker && this.items.hasPassive(attacker, 'armor-pierce')) {
        defStat *= 0.7;
      }
      const mitigation = 100 / (100 + Math.max(0, defStat));
      dmg = Math.max(8, Math.round(damageBeforeDef * mitigation));
    }

    // Emergency Low-HP Shield item passive
    if (
      target.hp - dmg < target.maxHp * 0.35 &&
      target.emergencyShieldCooldown <= 0 &&
      this.items.hasPassive(target, 'low-hp-shield')
    ) {
      target.shield += 420;
      target.emergencyShieldCooldown = 30;
      world.addWorldPopup(target.pos, 'Perisai Darurat +420!', '#38bdf8');
      world.spawnVfxRing(target.pos.x, target.pos.z, 0.4, 2.4, 0x38bdf8, 0.4);
    }

    if (target.shield > 0) {
      const absorbed = Math.min(target.shield, dmg);
      target.shield -= absorbed;
      dmg -= absorbed;
    }

    target.hp -= dmg;
    target.hitFlashTimer = 0.16;

    // Status effects
    if (opts?.slowDuration && opts.slowDuration > 0) {
      target.slowTimer = Math.max(target.slowTimer, opts.slowDuration);
    }
    if (opts?.stunDuration && opts.stunDuration > 0) {
      target.stunTimer = Math.max(target.stunTimer, opts.stunDuration);
      target.moveTarget = null;
      target.recalling = false;
      if (attacker?.isPlayer || target.isPlayer) {
        soundEngine.playStun();
        world.addWorldPopup(target.pos, 'STUN!', '#facc15');
      }
    }
    if (opts?.dotDamagePerSec && opts?.dotDuration && attacker) {
      target.dots.push({
        sourceId: attacker.id,
        damagePerSec: opts.dotDamagePerSec,
        remaining: opts.dotDuration,
        isMagic,
        tickAccum: 0.4,
      });
    }

    if (attacker) {
      target.lastDamagerId = attacker.id;
      target.lastDamagedTime = world.matchTimeSec;

      // Turret aggro protection
      this.turrets.notifyHeroAttackedInRange(world, attacker.id, attacker.team, target.pos);

      // Lifesteal & Spell Vamp (Alucard innate Demon Hunter 12% lifesteal)
      const totalLifesteal = attacker.lifesteal + (attacker.def.id === 'alucard' ? 0.12 : 0);
      if (totalLifesteal > 0 && !isMagic) {
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + dmg * totalLifesteal);
      }
      if (opts?.isSkill && isMagic && this.items.hasPassive(attacker, 'spell-vamp')) {
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + dmg * 0.14);
      }

      // Thorns reflection
      if (!opts?.isSkill && !opts?.isTrueDamage && this.items.hasPassive(target, 'thorns')) {
        const reflect = Math.round(dmg * 0.18);
        attacker.hp = Math.max(1, attacker.hp - reflect);
      }

      // Gatot passive: restores mana on hit
      if (target.def.passive.effectType === 'sky-barrier') {
        target.mana = Math.min(target.maxMana, target.mana + 12);
      }
    }

    if (attacker?.isPlayer || target.isPlayer) {
      const label = isCrit ? `KRITIS -${dmg}!` : `-${dmg}`;
      const col = isCrit ? '#facc15' : isMagic ? '#38bdf8' : '#fb7185';
      world.addWorldPopup(target.pos, label, col);
    }

    if (target.hp <= 0) {
      this.handleHeroDeath(world, target, attacker);
    }
  }

  private handleHeroDeath(world: EngineWorld, target: HeroEntity, attacker: HeroEntity | null): void {
    target.hp = 0;
    target.alive = false;
    target.deaths++;
    target.dots = [];
    target.stunTimer = 0;
    target.slowTimer = 0;
    target.recalling = false;
    target.respawnTimer = Math.min(20, 5 + target.level * 1.15);
    target.deathAnimTimer = 0.75;
    target.animState = 'death';

    if (target.team === 'blue') world.redKills++;
    else world.blueKills++;

    const killer =
      attacker ||
      (target.lastDamagerId && world.matchTimeSec - target.lastDamagedTime < 8
        ? world.heroes.find((h) => h.id === target.lastDamagerId) || null
        : null);

    if (killer) {
      killer.kills++;
      killer.gold += 230;
      this.levels.grantXp(world, killer, 175);
      if (killer.isPlayer) {
        soundEngine.playKill();
        world.addWorldPopup(killer.pos, 'ELIMINASI! +230G', '#facc15');
      }
      world.setKillFeed(`${killer.def.name} mengalahkan ${target.def.name}!`, 4.0);
    }

    world.heroes.forEach((ally) => {
      if (
        ally.team !== target.team &&
        ally.id !== killer?.id &&
        ally.alive &&
        ally.pos.distanceTo(target.pos) < 16
      ) {
        ally.assists++;
        ally.gold += 90;
        this.levels.grantXp(world, ally, 85);
      }
    });

    world.spawnVfxRing(target.pos.x, target.pos.z, 0.4, 3.4, 0xf43f5e, 0.5);
  }

  public damageMinion(
    world: EngineWorld,
    m: MinionEntity,
    rawDamage: number,
    attacker: HeroEntity | null
  ): void {
    if (!m.alive) return;
    m.hp -= Math.round(rawDamage);
    if (m.hp <= 0) {
      m.alive = false;
      world.scene.remove(m.mesh);
      if (attacker) {
        attacker.gold += m.goldValue;
        this.levels.grantXp(world, attacker, m.xpValue);
        if (attacker.isPlayer) {
          world.addWorldPopup(m.pos, `+${m.goldValue}G`, '#fbbf24');
        }
        // Nearby allied heroes get assist XP
        world.heroes.forEach((h) => {
          if (h.alive && h.team === attacker.team && h.id !== attacker.id && h.pos.distanceTo(m.pos) < 12) {
            this.levels.grantXp(world, h, Math.round(m.xpValue * 0.45));
            h.gold += Math.round(m.goldValue * 0.3);
          }
        });
      } else {
        world.heroes.forEach((h) => {
          if (h.alive && h.team !== m.team && h.pos.distanceTo(m.pos) < 12) {
            this.levels.grantXp(world, h, Math.round(m.xpValue * 0.6));
          }
        });
      }
    }
  }

  public damageAlliedLord(
    world: EngineWorld,
    lord: AlliedLordEntity,
    rawDamage: number,
    attacker: HeroEntity | null
  ): void {
    if (!lord.alive) return;
    const bonus = attacker && this.items.hasPassive(attacker, 'jungle-hunter') ? 1.25 : 1.0;
    const dmg = Math.round(rawDamage * bonus);
    lord.hp -= dmg;
    if (attacker?.isPlayer) {
      world.addWorldPopup(lord.pos, `-${dmg}`, '#f59e0b');
    }
    if (lord.hp <= 0) {
      lord.hp = 0;
      lord.alive = false;
      world.scene.remove(lord.mesh);
      world.spawnVfxRing(lord.pos.x, lord.pos.z, 0.8, 5.2, 0xf97316, 0.65);
      world.setKillFeed('Lord Penguasa berhasil ditumbangkan!', 4.0);
      if (attacker) {
        attacker.gold += 180;
        this.levels.grantXp(world, attacker, 160);
      }
    }
  }

  public damageJungle(
    world: EngineWorld,
    j: JungleEntity,
    rawDamage: number,
    attacker: HeroEntity | null
  ): void {
    if (!j.alive) return;
    const bonus = attacker && this.items.hasPassive(attacker, 'jungle-hunter') ? 1.35 : 1.0;
    const dmg = Math.round(rawDamage * bonus);
    j.hp -= dmg;
    if (attacker?.isPlayer) {
      world.addWorldPopup(j.pos, `-${dmg}`, '#c084fc');
    }

    if (j.hp <= 0) {
      j.hp = 0;
      j.alive = false;
      j.respawnTimer = j.respawnDelaySec;
      j.mesh.visible = false;
      world.spawnVfxRing(j.pos.x, j.pos.z, 0.5, 4.0, 0xa855f7, 0.5);
      world.onJungleKilled(j, attacker);
    }
  }

  public damageTower(
    world: EngineWorld,
    t: TowerEntity,
    rawDamage: number,
    attacker: HeroEntity | null
  ): void {
    if (!t.alive) return;
    if (this.turrets.isTowerShielded(world, t)) {
      if (attacker?.isPlayer) {
        world.addWorldPopup(t.pos, 'Hancurkan Tower Depan Dahulu!', '#94a3b8');
      }
      return;
    }

    const dmg = Math.max(6, Math.round(rawDamage * 0.72));
    t.hp -= dmg;
    if (attacker?.isPlayer) {
      world.addWorldPopup(t.pos, `-${dmg}`, '#f59e0b');
    }

    if (t.hp <= 0) {
      t.hp = 0;
      t.alive = false;
      t.group.visible = false;
      world.spawnVfxRing(t.pos.x, t.pos.z, 0.8, 6.4, 0xf97316, 0.7);
      world.setKillFeed(
        `Tower ${t.lane.toUpperCase()} Tim ${t.team === 'blue' ? 'Biru' : 'Merah'} Hancur!`,
        4.5
      );

      world.heroes.forEach((h) => {
        if (h.team !== t.team) {
          h.gold += 170;
          this.levels.grantXp(world, h, 120);
        }
      });
      if (attacker?.isPlayer) soundEngine.playUltimate();
    }
  }

  public damageBase(
    world: EngineWorld,
    base: BaseEntity,
    rawDamage: number,
    attacker: HeroEntity | null
  ): void {
    if (!base.alive || world.matchEnded) return;
    if (this.bases.isBaseShielded(world, base.team)) {
      if (attacker?.isPlayer) {
        world.addWorldPopup(base.pos, 'Base Terlindungi! Hancurkan Tower Dalam!', '#38bdf8');
      }
      return;
    }

    const dmg = Math.max(6, Math.round(rawDamage * 0.75));
    base.hp -= dmg;
    if (attacker?.isPlayer) {
      world.addWorldPopup(base.pos, `-${dmg}`, '#facc15');
    }

    if (base.hp <= 0) {
      base.hp = 0;
      base.alive = false;
      base.crystal.visible = false;
      const winner: TeamSide = base.team === 'red' ? 'blue' : 'red';
      world.spawnVfxRing(base.pos.x, base.pos.z, 1, 12, 0xfacc15, 1.2);
      world.onMatchWin(winner);
    }
  }

  public healHero(world: EngineWorld, h: HeroEntity, amount: number): void {
    const mult = h.def.passive.effectType === 'lotus-aura' ? 1.15 : 1.0;
    const actual = Math.min(h.maxHp - h.hp, Math.round(amount * mult));
    h.hp += actual;
    if (actual > 5) {
      world.addWorldPopup(h.pos, `+${actual} HP`, '#34d399');
    }
    world.spawnVfxRing(h.pos.x, h.pos.z, 0.4, 2.2, 0x34d399, 0.36);
  }

  public triggerBattleSpell(world: EngineWorld, h: HeroEntity, aimDirX?: number, aimDirZ?: number): boolean {
    if (!h.alive || h.stunTimer > 0 || h.battleSpellCooldown > 0) return false;
    const spell: BattleSpellId = h.battleSpellId;
    h.recalling = false;

    const dirX = aimDirX ?? Math.sin(h.facing);
    const dirZ = aimDirZ ?? Math.cos(h.facing);

    if (spell === 'flicker') {
      h.battleSpellCooldown = 32;
      h.pos.x = THREE.MathUtils.clamp(h.pos.x + dirX * 7.2, -64, 64);
      h.pos.z = THREE.MathUtils.clamp(h.pos.z + dirZ * 7.2, -64, 64);
      h.rig.root.position.copy(h.pos);
      world.spawnVfxRing(h.pos.x, h.pos.z, 0.4, 2.6, 0xfacc15, 0.35);
      world.addWorldPopup(h.pos, 'Flicker!', '#facc15');
      if (h.isPlayer) soundEngine.playSpell();
      return true;
    }

    if (spell === 'execute') {
      const target = this.findBestTargetForHero(world, h, 7.5, 'heroFirst');
      if (!target || target.kind !== 'hero') {
        if (h.isPlayer) world.addWorldPopup(h.pos, 'Dekati Hero Lawan untuk Execute!', '#94a3b8');
        return false;
      }
      const enemy = world.heroes.find((eh) => eh.id === target.id);
      if (!enemy) return false;
      h.battleSpellCooldown = 28;
      const missingHpBonus = Math.round((enemy.maxHp - enemy.hp) * 0.24);
      const trueDmg = 180 + h.level * 18 + missingHpBonus;
      world.spawnVfxRing(enemy.pos.x, enemy.pos.z, 0.5, 2.8, 0xf43f5e, 0.4);
      this.damageHero(world, enemy, trueDmg, h, false, { isTrueDamage: true });
      if (h.isPlayer) soundEngine.playKill();
      return true;
    }

    if (spell === 'revitalize') {
      h.battleSpellCooldown = 30;
      const healVal = 260 + h.level * 22;
      this.healHero(world, h, healVal);
      h.shield += 180;
      world.heroes.forEach((ally) => {
        if (ally.team === h.team && ally.id !== h.id && ally.alive && ally.pos.distanceTo(h.pos) <= 7.5) {
          this.healHero(world, ally, Math.round(healVal * 0.75));
        }
      });
      world.spawnVfxRing(h.pos.x, h.pos.z, 0.8, 7.0, 0x34d399, 0.6);
      if (h.isPlayer) soundEngine.playRegen();
      return true;
    }

    if (spell === 'sprint') {
      h.battleSpellCooldown = 24;
      h.speedBuffTimer = Math.max(h.speedBuffTimer, 5.0);
      h.slowTimer = 0;
      world.spawnVfxRing(h.pos.x, h.pos.z, 0.4, 2.5, 0x38bdf8, 0.4);
      world.addWorldPopup(h.pos, 'Sprint!', '#38bdf8');
      if (h.isPlayer) soundEngine.playSpell();
      return true;
    }

    return false;
  }

  public triggerRegenSkill(world: EngineWorld, h: HeroEntity): boolean {
    if (!h.alive || h.regenCooldown > 0) return false;
    h.regenCooldown = 26;
    h.regenBuffTimer = 5.0;
    if (h.isPlayer) {
      soundEngine.playRegen();
      world.addWorldPopup(h.pos, 'Regen Aktif!', '#34d399');
    }
    world.spawnVfxRing(h.pos.x, h.pos.z, 0.4, 2.2, 0x34d399, 0.4);
    return true;
  }
}
