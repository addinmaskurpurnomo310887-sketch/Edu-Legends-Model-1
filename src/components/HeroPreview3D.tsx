import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createContactShadowTexture, detectSoftwareWebGL } from '../game3d/materials';
import { createHeroModel } from '../game3d/models';
import { HeroDef } from '../types/game';

interface HeroPreview3DProps {
  hero: HeroDef;
  className?: string;
}

export const HeroPreview3D: React.FC<HeroPreview3DProps> = ({ hero, className = '' }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const heroRef = useRef(hero);
  heroRef.current = hero;

  const sceneRef = useRef<THREE.Scene | null>(null);
  const rigRef = useRef<ReturnType<typeof createHeroModel> | null>(null);
  const shadowTexRef = useRef<THREE.CanvasTexture | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(0, 2.05, 5.1);
    camera.lookAt(0, 1.15, 0);

    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.9);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff5db, 2.1);
    key.position.set(3.5, 5, 4);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x38bdf8, 1.1);
    rim.position.set(-4, 3, -4);
    scene.add(rim);

    // Pedestal
    const pedBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.65, 0.24, 24),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.75 })
    );
    pedBase.position.y = -0.12;
    scene.add(pedBase);

    const pedRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.42, 0.04, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b })
    );
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = 0.02;
    scene.add(pedRing);

    const shadowTex = createContactShadowTexture();
    shadowTexRef.current = shadowTex;

    const rig = createHeroModel(heroRef.current, 'preview', false, shadowTex);
    rig.root.visible = !heroRef.current.portraitImage;
    scene.add(rig.root);
    rigRef.current = rig;

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      if (rigRef.current) {
        rigRef.current.root.rotation.y += dt * 0.55;
        rigRef.current.bodyPivot.position.y = Math.sin(now * 0.0025) * 0.05;
        if (rigRef.current.orbitalGroup) {
          rigRef.current.orbitalGroup.rotation.y += dt * 1.4;
        }
      }
      pedRing.rotation.z += dt * 0.4;

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    const onResize = () => {
      if (disposed || !container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((x) => x.dispose());
          else m.material?.dispose();
        }
      });
      shadowTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Swap 3D hero model smoothly when selected hero changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (rigRef.current) {
      scene.remove(rigRef.current.root);
    }
    const nextRig = createHeroModel(hero, 'preview', false, shadowTexRef.current || undefined);
    nextRig.root.visible = !hero.portraitImage;
    scene.add(nextRig.root);
    rigRef.current = nextRig;
  }, [hero]);

  return (
    <div className={`relative w-full h-full overflow-hidden ${className}`}>
      <div ref={mountRef} className="w-full h-full" />
      {hero.portraitImage && (
        <div className="absolute inset-0 z-10 flex items-end justify-center p-1 pointer-events-none">
          {hero.previewFrameCrop ? (
            <div className="h-[94%] aspect-[4/5] rounded-xl overflow-hidden border border-amber-400/35 shadow-[0_10px_24px_rgba(0,0,0,0.9)]">
              <img
                src={hero.portraitImage}
                alt={hero.name}
                referrerPolicy="no-referrer"
                style={{
                  objectPosition: hero.previewFrameCrop,
                  transformOrigin: hero.previewFrameCrop,
                  transform: `scale(${hero.previewFrameScale ?? 1.22})`,
                }}
                className="w-full h-full object-cover select-none"
              />
            </div>
          ) : (
            <img
              src={hero.portraitImage}
              alt={hero.name}
              referrerPolicy="no-referrer"
              className="h-[94%] w-full object-contain object-bottom drop-shadow-[0_10px_22px_rgba(0,0,0,0.9)] select-none"
            />
          )}
        </div>
      )}
    </div>
  );
};
