import { TeamSide } from '../types/game';
import { EngineWorld } from '../engine/EngineTypes';

export class BaseSystem {
  public isBaseShielded(world: EngineWorld, team: TeamSide): boolean {
    const t3Count = world.towers.filter(
      (t) => t.alive && t.team === team && t.tier === 3
    ).length;
    return t3Count === 3;
  }

  public updateVisuals(world: EngineWorld, elapsedSec: number, dt: number): void {
    (['blue', 'red'] as TeamSide[]).forEach((side) => {
      const b = world.bases[side];
      if (!b || !b.alive) return;
      b.crystal.rotation.y += dt * 0.9;
      b.crystal.position.y = 4.6 + Math.sin(elapsedSec * 2.2) * 0.25;
      b.ringA.rotation.z += dt * 1.1;
      b.ringB.rotation.x += dt * 0.9;
      b.shieldDome.visible = this.isBaseShielded(world, side);
    });
  }
}
