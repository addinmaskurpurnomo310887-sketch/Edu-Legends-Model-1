import * as THREE from 'three';
import { BLUE_SPAWN, EngineWorld } from './EngineTypes';

export class CameraController {
  public readonly cameraTarget = new THREE.Vector3().copy(BLUE_SPAWN);
  private lookOffset = new THREE.Vector3();

  public snapTo(pos: THREE.Vector3, camera: THREE.PerspectiveCamera, distance: number): void {
    this.cameraTarget.copy(pos);
    this.applyCameraTransform(camera, distance);
  }

  public setPeekOffset(x: number, z: number): void {
    this.lookOffset.set(x, 0, z);
  }

  public update(world: EngineWorld, camera: THREE.PerspectiveCamera, dt: number): void {
    const lambda = 8.0;
    const focus = world.playerHero ? world.playerHero.pos : BLUE_SPAWN;
    const targetX = focus.x + this.lookOffset.x;
    const targetZ = focus.z + this.lookOffset.z;

    this.cameraTarget.x = THREE.MathUtils.damp(this.cameraTarget.x, targetX, lambda, dt);
    this.cameraTarget.z = THREE.MathUtils.damp(this.cameraTarget.z, targetZ, lambda, dt);

    const dist = world.settings.cameraDistance || 22;
    this.applyCameraTransform(camera, dist);
  }

  private applyCameraTransform(camera: THREE.PerspectiveCamera, dist: number): void {
    camera.position.set(
      this.cameraTarget.x,
      dist * 1.08,
      this.cameraTarget.z + dist * 0.92
    );
    camera.lookAt(this.cameraTarget.x, 0.8, this.cameraTarget.z);
  }
}
