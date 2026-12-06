import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { detectSoftwareWebGL } from '../game3d/materials';
import { AnimatedActorRig, createHeroModel } from '../game3d/models';
import { HeroDef } from '../types/game';

interface HeroRosterBanner3DProps {
  heroes: HeroDef[];
  selectedHeroId: string;
  hoveredHeroId: string | null;
}

interface HeroSlotEntry {
  hero: HeroDef;
  rig: AnimatedActorRig;
  centerX: number;
  baseYaw: number;
  rimLight: THREE.PointLight;
}

export const HeroRosterBanner3D: React.FC<HeroRosterBanner3DProps> = ({
  heroes,
  selectedHeroId,
  hoveredHeroId,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const selectedRef = useRef(selectedHeroId);
  const hoveredRef = useRef(hoveredHeroId);
  const [contextLost, setContextLost] = useState(false);

  selectedRef.current = selectedHeroId;
  hoveredRef.current = hoveredHeroId;

  useEffect(() => {
    const container = mountRef.current;
    if (!container || heroes.length === 0) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    renderer.setScissorTest(true);
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xcbd5e1, 0x090d1a, 0.85);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff4d6, 1.9);
    key.position.set(2, 6, 5);
    scene.add(key);

    const fill = new THREE.DirectionalLight(0x60a5fa, 0.75);
    fill.position.set(-4, 3, 4);
    scene.add(fill);

    const entries: HeroSlotEntry[] = heroes.map((hero, idx) => {
      const centerX = idx * 24;
      const rig = createHeroModel(hero, 'preview', false);
      rig.root.position.set(centerX, 0, 0);

      // Dramatic alternating portrait pose so weapons & headgear frame cleanly in narrow vertical slices
      const sideSign = idx % 2 === 0 ? 1 : -1;
      const baseYaw = sideSign * 0.36;
      rig.root.rotation.y = baseYaw;
      rig.rightArm.rotation.x = -0.68;
      rig.rightArm.rotation.z = -0.14;
      rig.leftArm.rotation.x = -0.22;

      scene.add(rig.root);

      const rimLight = new THREE.PointLight(
        new THREE.Color(hero.visual.accentColor),
        4.2,
        9,
        1.5
      );
      rimLight.position.set(centerX - sideSign * 1.35, 2.15, -1.35);
      scene.add(rimLight);

      return { hero, rig, centerX, baseYaw, rimLight };
    });

    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 30);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 110);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 110);
        }
      };
      frameId = window.setTimeout(poll, 6);
    };

    const renderAllSlices = (now: number, dt: number) => {
      const totalW = Math.max(1, container.clientWidth);
      const totalH = Math.max(1, container.clientHeight);
      const count = entries.length;
      const selId = selectedRef.current;
      const hovId = hoveredRef.current;

      renderer.setScissorTest(false);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.setScissorTest(true);

      for (let i = 0; i < count; i++) {
        const entry = entries[i];
        if (entry.hero.portraitImage) continue;
        const isActive = entry.hero.id === selId || entry.hero.id === hovId;

        if (!prefersReducedMotion) {
          const targetYaw = isActive
            ? entry.baseYaw + Math.sin(now * 0.0022) * 0.22
            : entry.baseYaw + Math.sin(now * 0.0012 + i * 0.7) * 0.08;
          entry.rig.root.rotation.y = THREE.MathUtils.damp(entry.rig.root.rotation.y, targetYaw, 6, dt);
          entry.rig.bodyPivot.position.y = Math.sin(now * 0.0024 + i * 0.6) * 0.032;
          if (entry.rig.orbitalGroup) {
            entry.rig.orbitalGroup.rotation.y += dt * (isActive ? 1.8 : 0.9);
          }
        }
        entry.rimLight.intensity = isActive ? 6.8 : 4.0;

        const x0 = Math.floor((i * totalW) / count);
        const x1 = Math.floor(((i + 1) * totalW) / count);
        const sliceW = Math.max(1, x1 - x0);

        camera.aspect = sliceW / totalH;
        camera.updateProjectionMatrix();

        const camDist = isActive ? 2.65 : 2.95;
        camera.position.set(entry.centerX, 1.72, camDist);
        camera.lookAt(entry.centerX, 1.56, 0);

        renderer.setViewport(x0, 0, sliceW, totalH);
        renderer.setScissor(x0, 0, sliceW, totalH);
        renderer.render(scene, camera);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      renderAllSlices(now, dt);

      if (prefersReducedMotion) return;
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    const onResize = () => {
      if (disposed || !container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      renderer.setSize(w, h);
      if (prefersReducedMotion) {
        renderAllSlices(performance.now(), 0.016);
      }
    };
    window.addEventListener('resize', onResize);
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((x) => x.dispose());
          else m.material?.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [heroes]);

  if (contextLost) return null;

  return <div ref={mountRef} className="w-full h-full pointer-events-none" aria-hidden="true" />;
};
