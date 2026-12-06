import * as THREE from 'three';
import { SHOP_ITEMS } from '../data/items';
import { Difficulty, ItemCategory, TeamSide } from '../types/game';
import {
  BLUE_SPAWN,
  EngineWorld,
  HeroEntity,
  LANE_WAYPOINTS,
  RED_SPAWN,
} from '../engine/EngineTypes';
import { AbilitySystem } from './AbilitySystem';
import { CombatSystem } from './CombatSystem';
import { HeroController } from './HeroController';
import { ItemSystem } from './ItemSystem';

const _v3Safe = new THREE.Vector3();

export class AISystem {
  constructor(
    private readonly combat: CombatSystem,
    private readonly abilities: AbilitySystem,
    private readonly items: ItemSystem,
    private readonly heroController: HeroController
  ) {}

  public updateAiHero(world: EngineWorld, h: HeroEntity, effectiveSpeed: number, dt: number): void {
    if (h.stunTimer > 0) {
      h.isMoving = false;
      h.animState = 'stunned';
      return;
    }

    const diff: Difficulty = world.settings.difficulty;
    const spawnPos = h.team === 'blue' ? BLUE_SPAWN : RED_SPAWN;

    // 1. Smart role-appropriate item purchasing
    if (h.ownedItemIds.length < 6 && Math.random() < dt * 0.45) {
      this.tryBuyRoleItem(world, h);
    }

    // 2. Retreat & Regen / Recall decision
    const retreatHp = diff === 'Easy' ? 0.22 : diff === 'Normal' ? 0.28 : 0.34;
    if (h.hp / h.maxHp < retreatHp) {
      h.aiRetreating = true;
      h.aiState = 'retreat';
      if (h.regenCooldown <= 0) {
        this.combat.triggerRegenSkill(world, h);
      }
    } else if (h.hp / h.maxHp > 0.78) {
      h.aiRetreating = false;
    }

    if (h.aiRetreating) {
      // Try escape battle spell if enemy is dangerously close
      if (h.battleSpellId === 'sprint' && h.battleSpellCooldown <= 0) {
        this.combat.triggerBattleSpell(world, h);
      }
      this.heroController.moveHeroTowards(world, h, spawnPos, effectiveSpeed, dt);
      return;
    }

    // 3. Tower Safety Check: step out if inside enemy tower range without minion/lord tanking
    const enemyTeam: TeamSide = h.team === 'blue' ? 'red' : 'blue';
    const dangerTower = world.towers.find(
      (t) => t.alive && t.team === enemyTeam && t.pos.distanceTo(h.pos) < t.range + 1.5
    );
    if (dangerTower) {
      const hasMinionTank = world.minions.some(
        (m) => m.alive && m.team === h.team && m.pos.distanceTo(dangerTower.pos) < dangerTower.range
      );
      const hasLordTank = world.alliedLords.some(
        (l) => l.alive && l.team === h.team && l.pos.distanceTo(dangerTower.pos) < dangerTower.range
      );
      if (!hasMinionTank && !hasLordTank) {
        _v3Safe.subVectors(h.pos, dangerTower.pos).setY(0).normalize().multiplyScalar(6).add(h.pos);
        this.heroController.moveHeroTowards(world, h, _v3Safe, effectiveSpeed, dt);
        return;
      }
    }

    // 4. Support Healing & Shielding
    if (h.def.role === 'Support' && h.skillCooldowns[1] <= 0 && h.mana >= h.def.skills[1].manaCost) {
      const injuredAlly = world.heroes.find(
        (a) => a.team === h.team && a.alive && a.hp / a.maxHp < 0.65 && a.pos.distanceTo(h.pos) < 8.5
      );
      if (injuredAlly) {
        this.abilities.executeHeroSkill(world, h, 1, 1.0);
      }
    }

    // 5. Periodic Utility FSM State Evaluation
    h.aiDecisionTimer -= dt;
    if (h.aiDecisionTimer <= 0) {
      h.aiDecisionTimer = diff === 'Hard' ? 1.0 : diff === 'Normal' ? 1.5 : 2.1;
      this.evaluateUtilityState(world, h, diff);
    }

    // 6. Execute active combat or movement according to utility state
    const detectRange = diff === 'Hard' ? 14.5 : diff === 'Normal' ? 12.0 : 9.5;
    const target = this.combat.findBestTargetForHero(world, h, detectRange);

    if (target && h.aiState !== 'objective' && h.aiState !== 'jungle') {
      this.engageTarget(world, h, target, effectiveSpeed, diff, dt);
      return;
    }

    // Contest Jungle Buff / Turtle / Lord if in jungle or objective state
    if ((h.aiState === 'jungle' || h.aiState === 'objective') && h.aiTargetPos) {
      const camp = world.jungles.find(
        (j) => j.alive && j.pos.distanceTo(h.aiTargetPos!) < 3.5
      );
      if (camp) {
        const d = h.pos.distanceTo(camp.pos);
        if (d <= h.attackRange + 0.5) {
          h.isMoving = false;
          this.castAiSkills(world, h, diff, camp.pos);
          if (h.attackTimer <= 0) {
            this.combat.performBasicAttack(world, h, {
              id: camp.id,
              kind: 'jungle',
              pos: camp.pos,
            });
          }
        } else {
          this.heroController.moveHeroTowards(world, h, camp.pos, effectiveSpeed, dt);
        }
        return;
      }
      if (target) {
        this.engageTarget(world, h, target, effectiveSpeed, diff, dt);
        return;
      }
    }

    if (target) {
      this.engageTarget(world, h, target, effectiveSpeed, diff, dt);
      return;
    }

    // Default Lane Push / Waypoint Patrol (never follows the player)
    const waypoints = LANE_WAYPOINTS[h.lane];
    const wp = waypoints[THREE.MathUtils.clamp(h.aiWaypointIdx, 0, waypoints.length - 1)];
    if (h.pos.distanceTo(wp) < 4.5) {
      if (h.team === 'blue' && h.aiWaypointIdx < waypoints.length - 1) h.aiWaypointIdx++;
      if (h.team === 'red' && h.aiWaypointIdx > 0) h.aiWaypointIdx--;
    }
    this.heroController.moveHeroTowards(world, h, wp, effectiveSpeed, dt);
  }

  private evaluateUtilityState(world: EngineWorld, h: HeroEntity, diff: Difficulty): void {
    const enemyTeam: TeamSide = h.team === 'blue' ? 'red' : 'blue';

    // Score: Teamfight (ally hero fighting nearby enemy hero)
    const teamfightEnemy = world.heroes.find(
      (eh) =>
        eh.alive &&
        eh.team === enemyTeam &&
        eh.pos.distanceTo(h.pos) < 15 &&
        world.heroes.some((a) => a.alive && a.team === h.team && a.id !== h.id && a.pos.distanceTo(eh.pos) < 12)
    );
    if (teamfightEnemy) {
      h.aiState = 'teamfight';
      h.aiTargetPos = teamfightEnemy.pos;
      return;
    }

    // Score: Assassin / Fighter Gank low-HP enemy hero in medium range
    if ((h.def.role === 'Assassin' || h.def.role === 'Fighter') && diff !== 'Easy') {
      const gankTarget = world.heroes.find(
        (eh) =>
          eh.alive &&
          eh.team === enemyTeam &&
          eh.hp / eh.maxHp < 0.55 &&
          eh.pos.distanceTo(h.pos) < 24 &&
          !(eh.inBush && h.pos.distanceTo(eh.pos) > 4.2)
      );
      if (gankTarget) {
        h.aiState = 'gank';
        h.aiTargetPos = gankTarget.pos;
        return;
      }
    }

    // Score: Objective Turtle / Lord
    if (diff !== 'Easy' && h.level >= 4) {
      const boss = world.jungles.find(
        (j) =>
          j.alive &&
          (j.campKind === 'turtle' || j.campKind === 'lord') &&
          j.pos.distanceTo(h.pos) < 26
      );
      if (boss && Math.random() < (diff === 'Hard' ? 0.55 : 0.35)) {
        h.aiState = 'objective';
        h.aiTargetPos = boss.pos;
        return;
      }
    }

    // Score: Jungle buff/camp when lane is quiet
    if (h.def.role === 'Assassin' || h.def.role === 'Fighter' || h.def.role === 'Marksman') {
      const ownCamp = world.jungles.find(
        (j) =>
          j.alive &&
          j.teamSide === h.team &&
          j.pos.distanceTo(h.pos) < 18
      );
      if (ownCamp && Math.random() < 0.4) {
        h.aiState = 'jungle';
        h.aiTargetPos = ownCamp.pos;
        return;
      }
    }

    // Default: Lane farming & pushing
    h.aiState = 'lane';
    h.aiTargetPos = null;
  }

  private engageTarget(
    world: EngineWorld,
    h: HeroEntity,
    target: { id: string; kind: 'hero' | 'minion' | 'tower' | 'base' | 'jungle' | 'lord'; pos: THREE.Vector3 },
    speed: number,
    diff: Difficulty,
    dt: number
  ): void {
    const dist = h.pos.distanceTo(target.pos);

    // Use Execute / Battle Spell & Active item in clutch hero duels
    if (target.kind === 'hero' && diff !== 'Easy') {
      const enemy = world.heroes.find((eh) => eh.id === target.id);
      if (enemy && enemy.hp / enemy.maxHp < 0.32 && h.battleSpellId === 'execute' && h.battleSpellCooldown <= 0 && dist < 7.5) {
        this.combat.triggerBattleSpell(world, h);
      }
      if (h.hp / h.maxHp < 0.45 && this.items.getActiveItem(h) && h.activeItemCooldown <= 0) {
        this.items.triggerActiveItem(world, h, (caster, r, d) => {
          this.combat.applyAreaDamage(world, caster, caster.pos, r, d, true);
        });
      }
    }

    // Cast skills tactically
    if (dist <= 9.5 && (target.kind === 'hero' || target.kind === 'lord')) {
      this.castAiSkills(world, h, diff, target.pos);
    } else if (dist <= 6.5 && target.kind === 'minion' && h.mana > h.maxMana * 0.55) {
      if (h.skillCooldowns[0] <= 0 && Math.random() < dt * 0.6) {
        this.abilities.executeHeroSkill(world, h, 0, 1.0);
      }
    }

    if (dist <= h.attackRange + 0.5) {
      h.isMoving = false;
      if (h.attackTimer <= 0) {
        this.combat.performBasicAttack(world, h, target);
      }
    } else {
      this.heroController.moveHeroTowards(world, h, target.pos, speed, dt);
    }
  }

  private castAiSkills(
    world: EngineWorld,
    h: HeroEntity,
    diff: Difficulty,
    targetPos: THREE.Vector3
  ): void {
    const chance = diff === 'Hard' ? 0.22 : diff === 'Normal' ? 0.14 : 0.06;
    if (Math.random() > chance) return;

    const dx = targetPos.x - h.pos.x;
    const dz = targetPos.z - h.pos.z;
    const manualDir = { x: dx, z: dz, ratio: 0.85 };

    if (h.level >= 4 && h.skillLevels[2] > 0 && h.skillCooldowns[2] <= 0 && h.mana >= h.def.skills[2].manaCost) {
      this.abilities.executeHeroSkill(world, h, 2, 1.0, manualDir);
    } else if (h.skillCooldowns[0] <= 0 && h.mana >= h.def.skills[0].manaCost) {
      this.abilities.executeHeroSkill(world, h, 0, 1.0, manualDir);
    } else if (h.skillCooldowns[1] <= 0 && h.mana >= h.def.skills[1].manaCost) {
      this.abilities.executeHeroSkill(world, h, 1, 1.0, manualDir);
    }
  }

  private tryBuyRoleItem(world: EngineWorld, h: HeroEntity): void {
    const preferredCats: Record<string, ItemCategory[]> = {
      Fighter: ['Attack', 'Defense', 'Movement'],
      Assassin: ['Attack', 'Jungle', 'Movement'],
      Tank: ['Defense', 'Movement'],
      Mage: ['Magic', 'Movement'],
      Marksman: ['Attack', 'Movement'],
      Support: ['Support', 'Defense', 'Movement'],
    };
    const cats = preferredCats[h.def.role] || ['Attack', 'Defense'];
    const affordable = SHOP_ITEMS.filter(
      (i) => i.price <= h.gold && cats.includes(i.category)
    );
    if (affordable.length === 0) return;
    // Prefer higher-tier items affordable
    affordable.sort((a, b) => b.price - a.price);
    const pick = affordable[Math.floor(Math.random() * Math.min(3, affordable.length))];
    this.items.buyItem(world, h, pick.id);
  }
}
