import { SHOP_ITEMS } from '../data/items';
import { soundEngine } from '../services/audio';
import { ItemDef, ItemPassiveEffect } from '../types/game';
import { EngineWorld, HeroEntity } from '../engine/EngineTypes';

export class ItemSystem {
  public buyItem(world: EngineWorld, h: HeroEntity, itemId: string): boolean {
    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) return false;
    if (h.ownedItemIds.length >= 6 || h.gold < item.price) return false;

    h.gold -= item.price;
    h.ownedItemIds.push(item.id);
    this.applyItemBonuses(h, item.bonuses);

    if (h.isPlayer) {
      soundEngine.playGold();
      world.addWorldPopup(h.pos, `+${item.name}`, '#fbbf24');
    }
    return true;
  }

  public sellItem(world: EngineWorld, h: HeroEntity, slotIndex: number): boolean {
    if (slotIndex < 0 || slotIndex >= h.ownedItemIds.length) return false;
    const itemId = h.ownedItemIds[slotIndex];
    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) return false;

    h.ownedItemIds.splice(slotIndex, 1);
    const refund = Math.round(item.price * 0.65);
    h.gold += refund;
    this.removeItemBonuses(h, item.bonuses);

    if (h.isPlayer) {
      soundEngine.playGold();
      world.addWorldPopup(h.pos, `Jual ${item.name} +${refund}G`, '#94a3b8');
    }
    return true;
  }

  private applyItemBonuses(h: HeroEntity, b: ItemDef['bonuses']): void {
    if (b.attack) h.attack += b.attack;
    if (b.magicPower) h.magicPower += b.magicPower;
    if (b.maxHp) {
      h.maxHp += b.maxHp;
      h.hp = Math.min(h.maxHp, h.hp + b.maxHp);
    }
    if (b.maxMana) {
      h.maxMana += b.maxMana;
      h.mana = Math.min(h.maxMana, h.mana + b.maxMana);
    }
    if (b.defense) h.defense += b.defense;
    if (b.magicDefense) h.magicDefense += b.magicDefense;
    if (b.moveSpeed) h.moveSpeed += b.moveSpeed;
    if (b.cooldownReduction) {
      h.cooldownReduction = Math.min(0.4, h.cooldownReduction + b.cooldownReduction);
    }
    if (b.lifesteal) {
      h.lifesteal = Math.min(0.35, h.lifesteal + b.lifesteal);
    }
    if (b.critChance) {
      h.critChance = Math.min(0.75, h.critChance + b.critChance);
    }
    if (b.attackSpeed) {
      h.attackSpeedBonus = Math.min(0.6, h.attackSpeedBonus + b.attackSpeed);
    }
    if (b.hpRegen) h.bonusHpRegen += b.hpRegen;
    if (b.manaRegen) h.bonusManaRegen += b.manaRegen;
  }

  private removeItemBonuses(h: HeroEntity, b: ItemDef['bonuses']): void {
    if (b.attack) h.attack = Math.max(10, h.attack - b.attack);
    if (b.magicPower) h.magicPower = Math.max(0, h.magicPower - b.magicPower);
    if (b.maxHp) {
      h.maxHp = Math.max(300, h.maxHp - b.maxHp);
      h.hp = Math.min(h.maxHp, h.hp);
    }
    if (b.maxMana) {
      h.maxMana = Math.max(100, h.maxMana - b.maxMana);
      h.mana = Math.min(h.maxMana, h.mana);
    }
    if (b.defense) h.defense = Math.max(5, h.defense - b.defense);
    if (b.magicDefense) h.magicDefense = Math.max(5, h.magicDefense - b.magicDefense);
    if (b.moveSpeed) h.moveSpeed = Math.max(5, h.moveSpeed - b.moveSpeed);
    if (b.cooldownReduction) {
      h.cooldownReduction = Math.max(0, h.cooldownReduction - b.cooldownReduction);
    }
    if (b.lifesteal) {
      h.lifesteal = Math.max(0, h.lifesteal - b.lifesteal);
    }
    if (b.critChance) {
      h.critChance = Math.max(0, h.critChance - b.critChance);
    }
    if (b.attackSpeed) {
      h.attackSpeedBonus = Math.max(0, h.attackSpeedBonus - b.attackSpeed);
    }
    if (b.hpRegen) h.bonusHpRegen = Math.max(0, h.bonusHpRegen - b.hpRegen);
    if (b.manaRegen) h.bonusManaRegen = Math.max(0, h.bonusManaRegen - b.manaRegen);
  }

  public hasPassive(h: HeroEntity, effect: ItemPassiveEffect): boolean {
    return h.ownedItemIds.some((id) => {
      const item = SHOP_ITEMS.find((i) => i.id === id);
      return item?.passiveEffect === effect;
    });
  }

  public getActiveItem(h: HeroEntity): ItemDef | null {
    for (const id of h.ownedItemIds) {
      const item = SHOP_ITEMS.find((i) => i.id === id);
      if (item?.activeEffect && item.activeEffect !== 'none') return item;
    }
    return null;
  }

  public triggerActiveItem(
    world: EngineWorld,
    h: HeroEntity,
    onArcaneNovaDamage: (caster: HeroEntity, radius: number, damage: number) => void
  ): boolean {
    if (!h.alive || h.stunTimer > 0 || h.activeItemCooldown > 0) return false;
    const item = this.getActiveItem(h);
    if (!item || !item.activeEffect) return false;

    h.activeItemCooldown = item.activeCooldown || 22;
    if (h.isPlayer) soundEngine.playSpell();

    if (item.activeEffect === 'barrier') {
      h.shield += 400;
      world.spawnVfxRing(h.pos.x, h.pos.z, 0.5, 2.8, 0x38bdf8, 0.45);
      world.addWorldPopup(h.pos, 'Perisai Benteng +400!', '#38bdf8');
      return true;
    }

    if (item.activeEffect === 'wind-rush') {
      h.speedBuffTimer = Math.max(h.speedBuffTimer, 3.2);
      h.slowTimer = 0;
      world.spawnVfxRing(h.pos.x, h.pos.z, 0.4, 2.4, 0x22d3ee, 0.35);
      world.addWorldPopup(h.pos, 'Laju Angin!', '#22d3ee');
      return true;
    }

    if (item.activeEffect === 'arcane-nova') {
      h.shield += 320;
      world.spawnVfxRing(h.pos.x, h.pos.z, 0.6, 5.2, 0xa855f7, 0.5);
      onArcaneNovaDamage(h, 5.2, Math.round(180 + h.magicPower * 1.1));
      world.addWorldPopup(h.pos, 'Ledakan Arkana!', '#c084fc');
      return true;
    }

    return false;
  }

  public tickItemPassives(
    world: EngineWorld,
    h: HeroEntity,
    dt: number,
    onBurnTick: (attacker: HeroEntity, radius: number, burnDmg: number) => void
  ): void {
    if (h.activeItemCooldown > 0) h.activeItemCooldown = Math.max(0, h.activeItemCooldown - dt);
    if (h.emergencyShieldCooldown > 0) {
      h.emergencyShieldCooldown = Math.max(0, h.emergencyShieldCooldown - dt);
    }

    // Burn Aura passive (Jubah Bara Api)
    if (h.alive && this.hasPassive(h, 'burn-aura')) {
      h.burnAuraAccum += dt;
      if (h.burnAuraAccum >= 1.0) {
        h.burnAuraAccum = 0;
        onBurnTick(h, 4.2, 28 + h.level * 2);
        world.spawnVfxRing(h.pos.x, h.pos.z, 0.8, 3.8, 0xf97316, 0.25);
      }
    }
  }
}
