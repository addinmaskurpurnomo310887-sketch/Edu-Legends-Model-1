import { soundEngine } from '../services/audio';
import { EngineWorld, HeroEntity } from '../engine/EngineTypes';

export class LevelSystem {
  public grantXp(world: EngineWorld, h: HeroEntity, amount: number): void {
    if (h.level >= 15) return;
    h.xp += amount;

    while (h.xp >= h.xpToNext && h.level < 15) {
      h.xp -= h.xpToNext;
      h.level++;
      h.skillPoints++;
      h.xpToNext = Math.round(h.xpToNext * 1.2);

      // Role-aware stat scaling
      const isTank = h.def.role === 'Tank';
      const isMage = h.def.role === 'Mage' || h.def.role === 'Support';
      h.maxHp += isTank ? 165 : 115;
      h.hp = Math.min(h.maxHp, h.hp + 175);
      h.maxMana += isMage ? 48 : 30;
      h.mana = Math.min(h.maxMana, h.mana + 55);
      h.attack += isMage ? 5 : 9;
      h.magicPower += isMage ? 11 : 4;
      h.defense += isTank || h.def.passive.effectType === 'stone-fortress' ? 6 : 4;
      h.magicDefense += isTank || h.def.passive.effectType === 'stone-fortress' ? 5 : 3;

      if (h.isPlayer) {
        soundEngine.playLevelUp();
        world.addWorldPopup(h.pos, `NAIK LEVEL ${h.level}! (+1 Poin Skill)`, '#facc15');
      } else {
        this.autoAllocateAiSkillPoint(h);
      }

      world.spawnVfxRing(h.pos.x, h.pos.z, 0.4, 3.0, 0xfacc15, 0.55);
    }
  }

  public canUpgradeSkill(h: HeroEntity, idx: 0 | 1 | 2): boolean {
    if (h.skillPoints <= 0) return false;
    if (idx === 2) {
      if (h.level < 4) return false;
      const maxUltRank = h.level >= 12 ? 3 : h.level >= 8 ? 2 : 1;
      return h.skillLevels[2] < maxUltRank;
    }
    return h.skillLevels[idx] < 5;
  }

  public upgradeSkill(world: EngineWorld, h: HeroEntity, idx: 0 | 1 | 2): boolean {
    if (!this.canUpgradeSkill(h, idx)) return false;
    h.skillPoints--;
    h.skillLevels[idx]++;
    if (h.isPlayer) {
      soundEngine.playSkillCast();
      world.addWorldPopup(
        h.pos,
        `${h.def.skills[idx].name} Lv.${h.skillLevels[idx]}!`,
        '#38bdf8'
      );
    }
    return true;
  }

  public autoAllocateAiSkillPoint(h: HeroEntity): void {
    while (h.skillPoints > 0) {
      if (this.canUpgradeSkill(h, 2)) {
        h.skillPoints--;
        h.skillLevels[2]++;
      } else if (this.canUpgradeSkill(h, 0) && h.skillLevels[0] <= h.skillLevels[1]) {
        h.skillPoints--;
        h.skillLevels[0]++;
      } else if (this.canUpgradeSkill(h, 1)) {
        h.skillPoints--;
        h.skillLevels[1]++;
      } else if (this.canUpgradeSkill(h, 0)) {
        h.skillPoints--;
        h.skillLevels[0]++;
      } else {
        break;
      }
    }
  }

  public getSkillRankMultiplier(h: HeroEntity, idx: 0 | 1 | 2): number {
    const rank = Math.max(1, h.skillLevels[idx]);
    return idx === 2 ? 1 + (rank - 1) * 0.22 : 1 + (rank - 1) * 0.14;
  }
}
