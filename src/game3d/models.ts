import * as THREE from 'three';
import { HeroDef, TeamSide } from '../types/game';

export interface AnimatedActorRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  weaponGroup: THREE.Object3D;
  auraMesh?: THREE.Mesh;
  orbitalGroup?: THREE.Group;
  recallRing?: THREE.Mesh;
  stunRing?: THREE.Mesh;
  buffHalo?: THREE.Mesh;
}

export function createHeroModel(
  hero: HeroDef,
  team: TeamSide | 'preview',
  isPlayer: boolean,
  shadowTex?: THREE.Texture
): AnimatedActorRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const primary = new THREE.Color(hero.visual.primaryColor);
  const secondary = new THREE.Color(hero.visual.secondaryColor);
  const accent = new THREE.Color(hero.visual.accentColor);
  const teamHex = team === 'blue' ? 0x38bdf8 : team === 'red' ? 0xf43f5e : accent.getHex();

  const armorMat = new THREE.MeshStandardMaterial({
    color: primary,
    roughness: 0.35,
    metalness: 0.55,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: secondary,
    roughness: 0.22,
    metalness: 0.8,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf1c29b,
    roughness: 0.65,
    metalness: 0.05,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 0.75,
    roughness: 0.2,
    metalness: 0.3,
  });

  if (shadowTex) {
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 2.3),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    root.add(shadow);
  }

  let auraMesh: THREE.Mesh | undefined;
  let recallRing: THREE.Mesh | undefined;
  let stunRing: THREE.Mesh | undefined;
  let buffHalo: THREE.Mesh | undefined;

  if (team !== 'preview') {
    const ringGeo = new THREE.RingGeometry(isPlayer ? 0.98 : 0.85, isPlayer ? 1.22 : 1.02, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: isPlayer ? 0xfacc15 : teamHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: isPlayer ? 0.9 : 0.65,
      depthWrite: false,
    });
    auraMesh = new THREE.Mesh(ringGeo, ringMat);
    auraMesh.rotation.x = -Math.PI / 2;
    auraMesh.position.y = 0.05;
    root.add(auraMesh);

    recallRing = new THREE.Mesh(
      new THREE.RingGeometry(1.3, 1.55, 28),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    recallRing.rotation.x = -Math.PI / 2;
    recallRing.position.y = 0.08;
    recallRing.visible = false;
    root.add(recallRing);

    stunRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.05, 6, 16),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    stunRing.rotation.x = Math.PI / 2;
    stunRing.position.y = 2.65;
    stunRing.visible = false;
    root.add(stunRing);

    buffHalo = new THREE.Mesh(
      new THREE.RingGeometry(1.08, 1.25, 24),
      new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      })
    );
    buffHalo.rotation.x = -Math.PI / 2;
    buffHalo.position.y = 0.07;
    buffHalo.visible = false;
    root.add(buffHalo);
  }

  if (hero.id === 'alucard') {
    const { leftLeg, rightLeg, leftArm, rightArm, weaponGroup } = buildAlucardBody(
      bodyPivot,
      skinMat,
      glowMat
    );
    return {
      root,
      bodyPivot,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      weaponGroup,
      auraMesh,
      recallRing,
      stunRing,
      buffHalo,
    };
  }

  if (hero.id === 'zilong') {
    const { leftLeg, rightLeg, leftArm, rightArm, weaponGroup } = buildZilongBody(
      bodyPivot,
      skinMat,
      glowMat
    );
    return {
      root,
      bodyPivot,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      weaponGroup,
      auraMesh,
      recallRing,
      stunRing,
      buffHalo,
    };
  }

  if (hero.id === 'tigreal') {
    const { leftLeg, rightLeg, leftArm, rightArm, weaponGroup } = buildTigrealBody(
      bodyPivot,
      skinMat,
      glowMat
    );
    return {
      root,
      bodyPivot,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      weaponGroup,
      auraMesh,
      recallRing,
      stunRing,
      buffHalo,
    };
  }

  if (hero.id === 'gatotkaca') {
    const { leftLeg, rightLeg, leftArm, rightArm, weaponGroup } = buildGatotkacaBody(
      bodyPivot,
      glowMat
    );
    return {
      root,
      bodyPivot,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      weaponGroup,
      auraMesh,
      recallRing,
      stunRing,
      buffHalo,
    };
  }

  if (hero.id === 'lancelot') {
    const { leftLeg, rightLeg, leftArm, rightArm, weaponGroup } = buildLancelotBody(
      bodyPivot,
      glowMat
    );
    return {
      root,
      bodyPivot,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      weaponGroup,
      auraMesh,
      recallRing,
      stunRing,
      buffHalo,
    };
  }

  if (hero.id === 'gusion') {
    const { leftLeg, rightLeg, leftArm, rightArm, weaponGroup, orbitalGroup } = buildGusionBody(
      bodyPivot,
      glowMat
    );
    return {
      root,
      bodyPivot,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      weaponGroup,
      auraMesh,
      orbitalGroup,
      recallRing,
      stunRing,
      buffHalo,
    };
  }

  if (hero.id === 'kagura') {
    const { leftLeg, rightLeg, leftArm, rightArm, weaponGroup, orbitalGroup } = buildKaguraBody(
      bodyPivot,
      glowMat
    );
    return {
      root,
      bodyPivot,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      weaponGroup,
      auraMesh,
      orbitalGroup,
      recallRing,
      stunRing,
      buffHalo,
    };
  }

  if (hero.id === 'eudora') {
    const { leftLeg, rightLeg, leftArm, rightArm, weaponGroup, orbitalGroup } = buildEudoraBody(
      bodyPivot,
      glowMat
    );
    return {
      root,
      bodyPivot,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      weaponGroup,
      auraMesh,
      orbitalGroup,
      recallRing,
      stunRing,
      buffHalo,
    };
  }

  if (hero.id === 'miya') {
    const { leftLeg, rightLeg, leftArm, rightArm, weaponGroup, orbitalGroup } = buildMiyaBody(
      bodyPivot,
      glowMat
    );
    return {
      root,
      bodyPivot,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      weaponGroup,
      auraMesh,
      orbitalGroup,
      recallRing,
      stunRing,
      buffHalo,
    };
  }

  if (hero.id === 'layla') {
    const { leftLeg, rightLeg, leftArm, rightArm, weaponGroup, orbitalGroup } = buildLaylaBody(
      bodyPivot,
      glowMat
    );
    return {
      root,
      bodyPivot,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      weaponGroup,
      auraMesh,
      orbitalGroup,
      recallRing,
      stunRing,
      buffHalo,
    };
  }

  if (hero.id === 'rafaela') {
    const { leftLeg, rightLeg, leftArm, rightArm, weaponGroup, orbitalGroup } = buildRafaelaBody(
      bodyPivot,
      glowMat
    );
    return {
      root,
      bodyPivot,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      weaponGroup,
      auraMesh,
      orbitalGroup,
      recallRing,
      stunRing,
      buffHalo,
    };
  }

  if (hero.id === 'estes') {
    const { leftLeg, rightLeg, leftArm, rightArm, weaponGroup, orbitalGroup } = buildEstesBody(
      bodyPivot,
      glowMat
    );
    return {
      root,
      bodyPivot,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      weaponGroup,
      auraMesh,
      orbitalGroup,
      recallRing,
      stunRing,
      buffHalo,
    };
  }

  const roleScale =
    hero.role === 'Tank'
      ? 1.16
      : hero.role === 'Fighter'
      ? 1.04
      : hero.role === 'Assassin'
      ? 0.96
      : 0.98;
  bodyPivot.scale.setScalar(roleScale);

  // Legs
  const legGeo = new THREE.CapsuleGeometry(0.16, 0.52, 4, 8);
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7, metalness: 0.2 });

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.22, 0.85, 0);
  const leftLegMesh = new THREE.Mesh(legGeo, bootMat);
  leftLegMesh.position.y = -0.35;
  leftLegMesh.castShadow = true;
  leftLeg.add(leftLegMesh);
  bodyPivot.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.22, 0.85, 0);
  const rightLegMesh = new THREE.Mesh(legGeo, bootMat);
  rightLegMesh.position.y = -0.35;
  rightLegMesh.castShadow = true;
  rightLeg.add(rightLegMesh);
  bodyPivot.add(rightLeg);

  // Torso
  const torsoWidth = hero.role === 'Tank' ? 0.82 : hero.role === 'Assassin' ? 0.54 : 0.62;
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(torsoWidth * 0.56, torsoWidth * 0.42, 0.92, 8),
    armorMat
  );
  torso.position.y = 1.32;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), glowMat);
  chestCore.position.set(0, 1.42, torsoWidth * 0.45);
  bodyPivot.add(chestCore);

  // Pauldrons
  const pauldronGeo = new THREE.SphereGeometry(hero.role === 'Tank' ? 0.28 : 0.2, 10, 8);
  const leftPauldron = new THREE.Mesh(pauldronGeo, trimMat);
  leftPauldron.position.set(-torsoWidth * 0.68, 1.66, 0);
  leftPauldron.castShadow = true;
  bodyPivot.add(leftPauldron);

  const rightPauldron = new THREE.Mesh(pauldronGeo, trimMat);
  rightPauldron.position.set(torsoWidth * 0.68, 1.66, 0);
  rightPauldron.castShadow = true;
  bodyPivot.add(rightPauldron);

  // Head + Eyes + Headgear
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.02, 0);
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 10), skinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Expressive Eyes
  const eyeGeo = new THREE.BoxGeometry(0.055, 0.032, 0.04);
  const eyeL = new THREE.Mesh(eyeGeo, glowMat);
  eyeL.position.set(-0.085, 0.02, 0.245);
  const eyeR = new THREE.Mesh(eyeGeo, glowMat);
  eyeR.position.set(0.085, 0.02, 0.245);
  headGroup.add(eyeL, eyeR);

  switch (hero.visual.headgear) {
    case 'crown': {
      // Halo / Royal Crown
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 8, 24), glowMat);
      halo.rotation.x = Math.PI / 2.2;
      halo.position.y = 0.34;
      const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.45, 0.18), trimMat);
      hairBack.position.set(0, -0.05, -0.2);
      headGroup.add(halo, hairBack);
      break;
    }
    case 'tiara':
    case 'circlet': {
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.25, 0.14, 6), trimMat);
      crown.position.y = 0.19;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), glowMat);
      gem.position.set(0, 0.23, 0.26);
      const mane = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.56, 0.18), trimMat);
      mane.position.set(0, -0.1, -0.2);
      headGroup.add(crown, gem, mane);
      break;
    }
    case 'spiky-hair': {
      // Dynamic anime/MOBA swept spiky hair (Alucard / Gusion)
      const hairCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.29, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
        trimMat
      );
      hairCap.position.y = 0.03;
      headGroup.add(hairCap);
      const spikeGeo = new THREE.ConeGeometry(0.1, 0.28, 5);
      for (let s = -1; s <= 1; s++) {
        const sp = new THREE.Mesh(spikeGeo, trimMat);
        sp.position.set(s * 0.13, 0.27, 0.05);
        sp.rotation.z = -s * 0.35;
        sp.rotation.x = 0.25;
        headGroup.add(sp);
      }
      break;
    }
    case 'twin-tails': {
      // Twin-tails hair (Layla / Kagura)
      const hairCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.29, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62),
        trimMat
      );
      hairCap.position.y = 0.03;
      const tailGeo = new THREE.ConeGeometry(0.11, 0.62, 6);
      const tailL = new THREE.Mesh(tailGeo, trimMat);
      tailL.position.set(-0.34, -0.08, -0.08);
      tailL.rotation.z = -0.35;
      const tailR = new THREE.Mesh(tailGeo, trimMat);
      tailR.position.set(0.34, -0.08, -0.08);
      tailR.rotation.z = 0.35;
      const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.11, 0.16), glowMat);
      goggles.position.set(0, 0.18, 0.21);
      headGroup.add(hairCap, tailL, tailR, goggles);
      break;
    }
    case 'helm':
    case 'horns': {
      const helm = new THREE.Mesh(
        new THREE.SphereGeometry(0.31, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.68),
        armorMat
      );
      helm.position.y = 0.03;
      headGroup.add(helm);
      const hornGeo = new THREE.ConeGeometry(0.075, 0.36, 6);
      const hornL = new THREE.Mesh(hornGeo, trimMat);
      hornL.position.set(-0.26, 0.23, 0);
      hornL.rotation.z = 0.55;
      const hornR = new THREE.Mesh(hornGeo, trimMat);
      hornR.position.set(0.26, 0.23, 0);
      hornR.rotation.z = -0.55;
      headGroup.add(hornL, hornR);
      break;
    }
    case 'hood': {
      const hood = new THREE.Mesh(new THREE.ConeGeometry(0.37, 0.54, 8), armorMat);
      hood.position.set(0, 0.14, -0.04);
      hood.rotation.x = -0.25;
      headGroup.add(hood);
      break;
    }
    case 'shadow-mask': {
      const hood = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.5, 8), armorMat);
      hood.position.set(0, 0.14, -0.05);
      hood.rotation.x = -0.22;
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.15, 0.24), glowMat);
      mask.position.set(0, -0.02, 0.18);
      headGroup.add(hood, mask);
      break;
    }
    case 'visor':
    case 'goggles': {
      const hairCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.29, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
        trimMat
      );
      hairCap.position.y = 0.03;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.22), glowMat);
      visor.position.set(0, 0.05, 0.19);
      headGroup.add(hairCap, visor);
      break;
    }
    case 'plume':
    case 'lotus': {
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.44, 6), glowMat);
      crest.position.set(0, 0.34, -0.05);
      crest.rotation.x = -0.32;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 10), trimMat);
      band.position.y = 0.13;
      headGroup.add(crest, band);
      break;
    }
  }
  bodyPivot.add(headGroup);

  // Arms
  const armGeo = new THREE.CapsuleGeometry(0.12, 0.46, 4, 8);
  const leftArm = new THREE.Group();
  leftArm.position.set(-torsoWidth * 0.68, 1.58, 0);
  const leftArmMesh = new THREE.Mesh(armGeo, armorMat);
  leftArmMesh.position.y = -0.28;
  leftArmMesh.castShadow = true;
  leftArm.add(leftArmMesh);
  bodyPivot.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(torsoWidth * 0.68, 1.58, 0);
  const rightArmMesh = new THREE.Mesh(armGeo, armorMat);
  rightArmMesh.position.y = -0.28;
  rightArmMesh.castShadow = true;
  rightArm.add(rightArmMesh);
  bodyPivot.add(rightArm);

  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.52, 0.16);
  rightArm.add(weaponGroup);

  switch (hero.visual.weaponType) {
    case 'greatsword': {
      // Alucard massive silver-hilt & glowing azure greatsword
      const silverMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.28,
        metalness: 0.78,
      });
      const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.2), silverMat);
      hilt.position.z = 0.18;
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 1.48), silverMat);
      spine.position.set(0, 0.04, 0.94);
      const bladeCore = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.38), glowMat);
      bladeCore.position.set(0, -0.02, 0.96);
      weaponGroup.add(hilt, spine, bladeCore);
      break;
    }
    case 'rapier': {
      // Lancelot slender golden rapier
      const guard = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), trimMat);
      guard.position.z = 0.1;
      const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.045, 1.45, 6), glowMat);
      blade.rotation.x = Math.PI / 2;
      blade.position.z = 0.82;
      weaponGroup.add(guard, blade);
      break;
    }
    case 'umbrella': {
      // Kagura iconic Seimei Umbrella
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.25, 8), trimMat);
      handle.rotation.x = Math.PI / 2.2;
      handle.position.set(0, 0.15, 0.35);
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.34, 8), glowMat);
      canopy.rotation.x = Math.PI / 2.2;
      canopy.position.set(0, 0.38, 0.86);
      weaponGroup.add(handle, canopy);
      break;
    }
    case 'twin-blades': {
      const bladeGeo = new THREE.BoxGeometry(0.08, 0.12, 1.15);
      const bladeR = new THREE.Mesh(bladeGeo, trimMat);
      bladeR.position.z = 0.45;
      weaponGroup.add(bladeR);
      const bladeL = new THREE.Mesh(bladeGeo, trimMat);
      bladeL.position.set(0, -0.52, 0.55);
      leftArm.add(bladeL);
      break;
    }
    case 'kris-daggers': {
      const krisGeo = new THREE.ConeGeometry(0.09, 0.95, 4);
      const krisR = new THREE.Mesh(krisGeo, glowMat);
      krisR.rotation.x = Math.PI / 2;
      krisR.position.z = 0.42;
      weaponGroup.add(krisR);
      const krisL = new THREE.Mesh(krisGeo, glowMat);
      krisL.rotation.x = Math.PI / 2;
      krisL.position.set(0, -0.52, 0.52);
      leftArm.add(krisL);
      break;
    }
    case 'karambit': {
      const arcGeo = new THREE.TorusGeometry(0.24, 0.05, 6, 12, Math.PI * 1.15);
      const kR = new THREE.Mesh(arcGeo, trimMat);
      kR.rotation.y = Math.PI / 2;
      kR.position.z = 0.25;
      weaponGroup.add(kR);
      const kL = new THREE.Mesh(arcGeo, trimMat);
      kL.rotation.y = Math.PI / 2;
      kL.position.set(0, -0.52, 0.38);
      leftArm.add(kL);
      break;
    }
    case 'spear': {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.9, 8), trimMat);
      shaft.rotation.x = Math.PI / 2;
      shaft.position.z = 0.4;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.46, 6), glowMat);
      tip.rotation.x = Math.PI / 2;
      tip.position.z = 1.46;
      weaponGroup.add(shaft, tip);
      break;
    }
    case 'shield-mace': {
      const maceHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.95, 8), trimMat);
      maceHandle.rotation.x = Math.PI / 2;
      maceHandle.position.z = 0.35;
      const maceHead = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), glowMat);
      maceHead.position.z = 0.88;
      weaponGroup.add(maceHandle, maceHead);

      const shield = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.15, 0.82), trimMat);
      shield.position.set(-0.2, -0.2, 0.32);
      leftArm.add(shield);
      break;
    }
    case 'hammer': {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 8), trimMat);
      handle.rotation.x = Math.PI / 2;
      handle.position.z = 0.45;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.58), trimMat);
      head.position.z = 1.0;
      weaponGroup.add(handle, head);
      break;
    }
    case 'crystal-staff':
    case 'astrolabe':
    case 'lantern': {
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.75, 8), trimMat);
      staff.rotation.x = Math.PI / 2.4;
      staff.position.set(0, 0.2, 0.35);
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), glowMat);
      orb.position.set(0, 0.52, 1.05);
      weaponGroup.add(staff, orb);
      break;
    }
    case 'bow': {
      const bowArc = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.045, 6, 16, Math.PI),
        glowMat
      );
      bowArc.rotation.z = -Math.PI / 2;
      bowArc.position.set(0, -0.2, 0.35);
      leftArm.add(bowArc);
      const arrow = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 6), glowMat);
      arrow.rotation.x = Math.PI / 2;
      arrow.position.z = 0.45;
      weaponGroup.add(arrow);
      break;
    }
    case 'blaster': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 1.05), trimMat);
      body.position.z = 0.42;
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.42, 8), glowMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.z = 1.02;
      weaponGroup.add(body, barrel);
      break;
    }
    case 'harp-blade': {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 6, 14, Math.PI * 1.2), glowMat);
      arc.position.z = 0.45;
      weaponGroup.add(arc);
      break;
    }
  }

  let orbitalGroup: THREE.Group | undefined;
  if (hero.visual.hasCapeOrWings === 'wings') {
    const wingGeo = new THREE.BoxGeometry(0.75, 0.5, 0.06);
    const wingL = new THREE.Mesh(wingGeo, trimMat);
    wingL.position.set(-0.55, 1.5, -0.32);
    wingL.rotation.set(0.2, -0.45, 0.35);
    const wingR = new THREE.Mesh(wingGeo, trimMat);
    wingR.position.set(0.55, 1.5, -0.32);
    wingR.rotation.set(0.2, 0.45, -0.35);
    bodyPivot.add(wingL, wingR);
  } else if (hero.visual.hasCapeOrWings === 'cape') {
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.15, 0.06), armorMat);
    cape.position.set(0, 1.15, -0.34);
    cape.rotation.x = 0.16;
    bodyPivot.add(cape);
  } else if (hero.visual.hasCapeOrWings === 'floating-rings') {
    orbitalGroup = new THREE.Group();
    orbitalGroup.position.set(0, 1.38, 0);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.035, 8, 24), glowMat);
    ring.rotation.x = Math.PI / 2.2;
    orbitalGroup.add(ring);
    bodyPivot.add(orbitalGroup);
  }

  return {
    root,
    bodyPivot,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    weaponGroup,
    auraMesh,
    orbitalGroup,
    recallRing,
    stunRing,
    buffHalo,
  };
}

function buildAlucardBody(
  bodyPivot: THREE.Group,
  skinMat: THREE.MeshStandardMaterial,
  azureGlowMat: THREE.MeshStandardMaterial
): {
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  weaponGroup: THREE.Object3D;
} {
  bodyPivot.scale.setScalar(1.06);

  const coatNavyMat = new THREE.MeshStandardMaterial({
    color: 0x152b54,
    roughness: 0.45,
    metalness: 0.25,
  });
  const vestDarkMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.55,
    metalness: 0.2,
  });
  const cobaltMat = new THREE.MeshStandardMaterial({
    color: 0x1d6fd6,
    roughness: 0.38,
    metalness: 0.3,
  });
  const cyanLapelMat = new THREE.MeshStandardMaterial({
    color: 0x2d9cdb,
    roughness: 0.35,
    metalness: 0.3,
  });
  const bronzeTrimMat = new THREE.MeshStandardMaterial({
    color: 0xb57c46,
    roughness: 0.32,
    metalness: 0.65,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x5c3a24,
    roughness: 0.7,
    metalness: 0.15,
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.25,
    metalness: 0.82,
  });
  const blondeHairMat = new THREE.MeshStandardMaterial({
    color: 0xf2ca6b,
    roughness: 0.48,
    metalness: 0.12,
  });

  // 1. Tall Strapped Combat Boots & Dark Trousers
  const thighGeo = new THREE.CapsuleGeometry(0.145, 0.28, 4, 8);
  const bootGeo = new THREE.CylinderGeometry(0.14, 0.12, 0.48, 8);
  const footGeo = new THREE.BoxGeometry(0.22, 0.12, 0.34);
  const buckleGeo = new THREE.BoxGeometry(0.08, 0.08, 0.06);

  const makeLeg = (xPos: number) => {
    const leg = new THREE.Group();
    leg.position.set(xPos, 0.88, 0);
    const thigh = new THREE.Mesh(thighGeo, vestDarkMat);
    thigh.position.y = -0.18;
    thigh.castShadow = true;
    const boot = new THREE.Mesh(bootGeo, vestDarkMat);
    boot.position.y = -0.56;
    boot.castShadow = true;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.15, 0.09, 8), leatherMat);
    cuff.position.y = -0.36;
    const buckle = new THREE.Mesh(buckleGeo, silverMat);
    buckle.position.set(0, -0.72, 0.12);
    const foot = new THREE.Mesh(footGeo, vestDarkMat);
    foot.position.set(0, -0.82, 0.06);
    leg.add(thigh, boot, cuff, buckle, foot);
    bodyPivot.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(-0.2);
  const rightLeg = makeLeg(0.2);

  // 2. Torso: Double-Breasted Inner Vest, Buttons, Belt & Cyan Lapels
  const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.25, 0.88, 8), vestDarkMat);
  vest.position.y = 1.32;
  vest.castShadow = true;
  bodyPivot.add(vest);

  const buttonGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.03, 8);
  buttonGeo.rotateX(Math.PI / 2);
  [1.48, 1.32].forEach((by) => {
    [-0.08, 0.08].forEach((bx) => {
      const btn = new THREE.Mesh(buttonGeo, silverMat);
      btn.position.set(bx, by, 0.27);
      bodyPivot.add(btn);
    });
  });

  // Cyan Coat Lapels + Silver Winged Brooch
  const lapelGeo = new THREE.BoxGeometry(0.15, 0.52, 0.08);
  const lapelL = new THREE.Mesh(lapelGeo, cyanLapelMat);
  lapelL.position.set(-0.2, 1.46, 0.21);
  lapelL.rotation.z = -0.16;
  const lapelR = new THREE.Mesh(lapelGeo, cyanLapelMat);
  lapelR.position.set(0.2, 1.46, 0.21);
  lapelR.rotation.z = 0.16;
  bodyPivot.add(lapelL, lapelR);

  const brooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), azureGlowMat);
  brooch.position.set(-0.22, 1.56, 0.27);
  const broochWing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.04), silverMat);
  broochWing.position.set(-0.23, 1.58, 0.25);
  broochWing.rotation.z = 0.35;
  bodyPivot.add(brooch, broochWing);

  // Brown Waist Belt + Hex Silver Buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.11, 10), leatherMat);
  belt.position.y = 1.05;
  const beltBuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 6), silverMat);
  beltBuckle.rotation.x = Math.PI / 2;
  beltBuckle.position.set(0, 1.05, 0.26);
  bodyPivot.add(belt, beltBuckle);

  // 3. Navy Coat Sides, High Flared Collar, Cobalt Shoulder Capelet & Split Long Coat Tails
  const coatBack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.82, 0.14), coatNavyMat);
  coatBack.position.set(0, 1.32, -0.2);
  bodyPivot.add(coatBack);

  const capeletGeo = new THREE.CylinderGeometry(0.32, 0.52, 0.34, 10, 1, true, Math.PI * 0.2, Math.PI * 1.6);
  const capelet = new THREE.Mesh(capeletGeo, cobaltMat);
  capelet.position.set(0, 1.64, -0.02);
  capelet.rotation.y = Math.PI * 0.5;
  bodyPivot.add(capelet);

  // High Flared Navy Collar with Bronze Rim
  const collarL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.28), coatNavyMat);
  collarL.position.set(-0.24, 1.88, -0.04);
  collarL.rotation.set(-0.15, 0.25, 0.35);
  const collarR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.28), coatNavyMat);
  collarR.position.set(0.24, 1.88, -0.04);
  collarR.rotation.set(-0.15, -0.25, -0.35);
  const collarTrimL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.06), bronzeTrimMat);
  collarTrimL.position.set(-0.27, 1.88, 0.09);
  collarTrimL.rotation.z = 0.35;
  const collarTrimR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.06), bronzeTrimMat);
  collarTrimR.position.set(0.27, 1.88, 0.09);
  collarTrimR.rotation.z = -0.35;
  bodyPivot.add(collarL, collarR, collarTrimL, collarTrimR);

  // Split Long Coat Tails with Bronze Border
  const tailGeo = new THREE.BoxGeometry(0.32, 0.78, 0.06);
  const trimEdgeGeo = new THREE.BoxGeometry(0.06, 0.78, 0.075);
  const tailL = new THREE.Mesh(tailGeo, coatNavyMat);
  tailL.position.set(-0.24, 0.66, -0.18);
  tailL.rotation.set(0.18, -0.18, -0.14);
  const tailLTrim = new THREE.Mesh(trimEdgeGeo, bronzeTrimMat);
  tailLTrim.position.set(0.13, 0, 0);
  tailL.add(tailLTrim);

  const tailR = new THREE.Mesh(tailGeo, coatNavyMat);
  tailR.position.set(0.24, 0.66, -0.18);
  tailR.rotation.set(0.18, 0.18, 0.14);
  const tailRTrim = new THREE.Mesh(trimEdgeGeo, bronzeTrimMat);
  tailRTrim.position.set(-0.13, 0, 0);
  tailR.add(tailRTrim);
  bodyPivot.add(tailL, tailR);

  // 4. Sculpted Head & Golden-Blonde Swept Hair
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.02, 0);
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), skinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  const eyeGeo = new THREE.BoxGeometry(0.055, 0.028, 0.04);
  const eyeL = new THREE.Mesh(eyeGeo, azureGlowMat);
  eyeL.position.set(-0.085, 0.02, 0.238);
  const eyeR = new THREE.Mesh(eyeGeo, azureGlowMat);
  eyeR.position.set(0.085, 0.02, 0.238);
  headGroup.add(eyeL, eyeR);

  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.285, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
    blondeHairMat
  );
  hairCrown.position.y = 0.03;
  const hairSweptTop = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.34), blondeHairMat);
  hairSweptTop.position.set(0.03, 0.24, 0.02);
  hairSweptTop.rotation.set(-0.18, 0.15, -0.14);
  const hairBang = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 5), blondeHairMat);
  hairBang.position.set(-0.12, 0.18, 0.22);
  hairBang.rotation.set(0.55, 0, 0.45);
  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.14), blondeHairMat);
  hairBack.position.set(0, 0.02, -0.2);
  headGroup.add(hairCrown, hairSweptTop, hairBang, hairBack);
  bodyPivot.add(headGroup);

  // 5. Asymmetric Arms (Left Navy + Cobalt Cuff + Black Glove; Right Silver Armored Gauntlet)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.44, 1.58, 0);
  const leftUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.32, 4, 8), coatNavyMat);
  leftUpper.position.y = -0.2;
  const leftCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.125, 0.18, 8), cobaltMat);
  leftCuff.position.y = -0.44;
  const leftGlove = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), vestDarkMat);
  leftGlove.position.y = -0.56;
  leftArm.add(leftUpper, leftCuff, leftGlove);
  bodyPivot.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.44, 1.58, 0);
  const rightUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.26, 4, 8), coatNavyMat);
  rightUpper.position.y = -0.18;
  const gauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.14, 0.32, 8), silverMat);
  gauntlet.position.y = -0.4;
  const gauntletGlow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.24), azureGlowMat);
  gauntletGlow.position.set(0, -0.38, 0.06);
  const rightGlove = new THREE.Mesh(new THREE.SphereGeometry(0.115, 8, 8), silverMat);
  rightGlove.position.y = -0.58;
  rightArm.add(rightUpper, gauntlet, gauntletGlow, rightGlove);
  bodyPivot.add(rightArm);

  // 6. Iconic Giant Skull-Hilted Glowing Azure Greatsword
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.56, 0.16);
  rightArm.add(weaponGroup);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.44, 8), vestDarkMat);
  grip.rotation.x = Math.PI / 2;
  grip.position.z = 0.04;
  const pommel = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 5), silverMat);
  pommel.rotation.x = -Math.PI / 2;
  pommel.position.z = -0.24;

  // Demon-Skull Crossguard
  const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.19, 0), silverMat);
  skull.position.set(0, 0.02, 0.34);
  const hornGuardL = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.34, 4), silverMat);
  hornGuardL.position.set(-0.2, 0.02, 0.34);
  hornGuardL.rotation.z = 1.2;
  const hornGuardR = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.34, 4), silverMat);
  hornGuardR.position.set(0.2, 0.02, 0.34);
  hornGuardR.rotation.z = -1.2;
  const skullEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), azureGlowMat);
  skullEyeL.position.set(-0.07, 0.16, 0.38);
  const skullEyeR = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), azureGlowMat);
  skullEyeR.position.set(0.07, 0.16, 0.38);

  // Jagged Silver Blade Spine & Radiant Azure Blade Core
  const bladeSpine = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.07, 1.38), silverMat);
  bladeSpine.position.set(-0.04, 0, 1.06);
  const bladeAzure = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.045, 1.34), azureGlowMat);
  bladeAzure.position.set(0.05, 0, 1.08);
  const bladeTip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.36, 4), silverMat);
  bladeTip.rotation.x = Math.PI / 2;
  bladeTip.position.set(0, 0, 1.86);

  weaponGroup.add(grip, pommel, skull, hornGuardL, hornGuardR, skullEyeL, skullEyeR, bladeSpine, bladeAzure, bladeTip);

  [0.62, 0.9, 1.18].forEach((zOff) => {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 4), silverMat);
    tooth.rotation.z = Math.PI / 2.6;
    tooth.position.set(-0.12, 0, zOff);
    weaponGroup.add(tooth);
  });

  return { leftLeg, rightLeg, leftArm, rightArm, weaponGroup };
}

function buildZilongBody(
  bodyPivot: THREE.Group,
  skinMat: THREE.MeshStandardMaterial,
  dragonGlowMat: THREE.MeshStandardMaterial
): {
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  weaponGroup: THREE.Object3D;
} {
  bodyPivot.scale.setScalar(1.06);

  const turquoiseMat = new THREE.MeshStandardMaterial({
    color: 0x0d6e8a,
    roughness: 0.34,
    metalness: 0.48,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd9a041,
    roughness: 0.24,
    metalness: 0.82,
  });
  const ivoryMat = new THREE.MeshStandardMaterial({
    color: 0xdbe5e8,
    roughness: 0.52,
    metalness: 0.14,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0x8b131e,
    roughness: 0.56,
    metalness: 0.15,
  });
  const darkBrownHairMat = new THREE.MeshStandardMaterial({
    color: 0x3b2219,
    roughness: 0.55,
    metalness: 0.1,
  });
  const trouserDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1c1615,
    roughness: 0.68,
    metalness: 0.12,
  });
  const shaftMat = new THREE.MeshStandardMaterial({
    color: 0x261a16,
    roughness: 0.48,
    metalness: 0.35,
  });
  const bladeGlowGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf6c967,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    roughness: 0.2,
    metalness: 0.78,
  });

  // 1. Dark Combat Trousers, Turquoise-Gold Knee & Shin Greaves, Oriental Boots
  const thighGeo = new THREE.CapsuleGeometry(0.14, 0.28, 4, 8);
  const shinGeo = new THREE.CylinderGeometry(0.125, 0.105, 0.44, 8);
  const footGeo = new THREE.BoxGeometry(0.21, 0.11, 0.35);

  const makeLeg = (xPos: number) => {
    const leg = new THREE.Group();
    leg.position.set(xPos, 0.88, 0);

    const thigh = new THREE.Mesh(thighGeo, trouserDarkMat);
    thigh.position.y = -0.18;
    thigh.castShadow = true;

    const kneePad = new THREE.Mesh(new THREE.OctahedronGeometry(0.115, 0), turquoiseMat);
    kneePad.scale.set(0.9, 1.15, 0.65);
    kneePad.position.set(0, -0.35, 0.12);
    const kneeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.05, 0.08), goldMat);
    kneeTrim.position.set(0, -0.35, 0.13);

    const shinBack = new THREE.Mesh(shinGeo, trouserDarkMat);
    shinBack.position.y = -0.56;
    const shinPlate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.12), turquoiseMat);
    shinPlate.position.set(0, -0.56, 0.075);
    const shinGold = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.38, 0.135), goldMat);
    shinGold.position.set(0, -0.56, 0.08);

    const ankleCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.125, 0.085, 8), goldMat);
    ankleCuff.position.y = -0.75;

    const boot = new THREE.Mesh(footGeo, turquoiseMat);
    boot.position.set(0, -0.82, 0.06);
    const bootTip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 4), goldMat);
    bootTip.rotation.x = Math.PI / 2;
    bootTip.position.set(0, -0.83, 0.27);

    leg.add(thigh, kneePad, kneeTrim, shinBack, shinPlate, shinGold, ankleCuff, boot, bootTip);
    bodyPivot.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(-0.2);
  const rightLeg = makeLeg(0.2);

  // 2. Ivory Tunic, Turquoise-Gold Chest Armor, Belt & Split Hip Tassets
  const tunic = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.245, 0.88, 8), ivoryMat);
  tunic.position.y = 1.32;
  tunic.castShadow = true;
  bodyPivot.add(tunic);

  // Turquoise upper chestplate with gold filigree trim
  const chestPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.325, 0.28, 0.44, 8), turquoiseMat);
  chestPlate.position.y = 1.5;
  chestPlate.castShadow = true;
  bodyPivot.add(chestPlate);

  const chestGoldV = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.12), goldMat);
  chestGoldV.position.set(0, 1.34, 0.26);
  const chestEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), goldMat);
  chestEmblem.position.set(0, 1.52, 0.31);
  bodyPivot.add(chestGoldV, chestEmblem);

  // Geometric waist armor belt + turquoise side hip plates
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.265, 0.14, 10), turquoiseMat);
  belt.position.y = 1.04;
  const beltTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.282, 0.272, 0.05, 10), goldMat);
  beltTrim.position.y = 1.09;
  bodyPivot.add(belt, beltTrim);

  // Front split ivory & gold-rimmed tassets (oriental war skirt flaps)
  const tassetGeo = new THREE.BoxGeometry(0.24, 0.58, 0.05);
  const tassetEdgeGeo = new THREE.BoxGeometry(0.265, 0.6, 0.035);
  const tassetL = new THREE.Mesh(tassetGeo, ivoryMat);
  tassetL.position.set(-0.2, 0.72, 0.16);
  tassetL.rotation.set(-0.18, 0.22, -0.14);
  const tassetLTrim = new THREE.Mesh(tassetEdgeGeo, goldMat);
  tassetLTrim.position.z = -0.012;
  tassetL.add(tassetLTrim);

  const tassetR = new THREE.Mesh(tassetGeo, ivoryMat);
  tassetR.position.set(0.2, 0.72, 0.16);
  tassetR.rotation.set(-0.18, -0.22, 0.14);
  const tassetRTrim = new THREE.Mesh(tassetEdgeGeo, goldMat);
  tassetRTrim.position.z = -0.012;
  tassetR.add(tassetRTrim);
  bodyPivot.add(tassetL, tassetR);

  // 3. Big Layered Golden Pauldrons + Crimson Neck Scarf & Long Flowing Red Cape
  const makePauldron = (side: -1 | 1) => {
    const pGroup = new THREE.Group();
    pGroup.position.set(side * 0.44, 1.69, 0);
    const base = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), turquoiseMat);
    base.scale.set(1.1, 0.75, 1.0);
    const goldLayer = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.34), goldMat);
    goldLayer.position.set(side * 0.04, 0.08, 0);
    goldLayer.rotation.z = side * -0.22;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 4), goldMat);
    tip.position.set(side * 0.18, 0.14, 0);
    tip.rotation.z = side * -0.85;
    pGroup.add(base, goldLayer, tip);
    return pGroup;
  };
  bodyPivot.add(makePauldron(-1), makePauldron(1));

  // Crimson shoulder scarf & long diagonal flowing rear cape
  const neckScarf = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.09, 8, 16), crimsonMat);
  neckScarf.rotation.x = Math.PI / 2.2;
  neckScarf.position.set(0, 1.76, 0.02);
  const chestScarfFold = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.28, 4), crimsonMat);
  chestScarfFold.rotation.x = Math.PI;
  chestScarfFold.position.set(0, 1.62, 0.24);
  const cape = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.38, 0.06), crimsonMat);
  cape.position.set(0, 1.06, -0.32);
  cape.rotation.set(0.22, 0, -0.05);
  cape.castShadow = true;
  bodyPivot.add(neckScarf, chestScarfFold, cape);

  // 4. Sculpted Head, Serious Gaze, Triangular Turquoise-Gold Forehead Crest & High Ponytail
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.02, 0);
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.255, 12, 10), skinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  const eyeGeo = new THREE.BoxGeometry(0.052, 0.026, 0.04);
  const eyeL = new THREE.Mesh(eyeGeo, dragonGlowMat);
  eyeL.position.set(-0.082, 0.02, 0.235);
  const eyeR = new THREE.Mesh(eyeGeo, dragonGlowMat);
  eyeR.position.set(0.082, 0.02, 0.235);
  headGroup.add(eyeL, eyeR);

  // Dark brown hair cap + cheek side locks
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.275, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
    darkBrownHairMat
  );
  hairCap.position.y = 0.03;
  const sideLockL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.1), darkBrownHairMat);
  sideLockL.position.set(-0.2, -0.03, 0.14);
  sideLockL.rotation.z = 0.12;
  const sideLockR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.1), darkBrownHairMat);
  sideLockR.position.set(0.2, -0.03, 0.14);
  sideLockR.rotation.z = -0.12;
  headGroup.add(hairCap, sideLockL, sideLockR);

  // Triangular Turquoise Forehead Crest with Gold Center Diamond
  const crestMain = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.28, 4), turquoiseMat);
  crestMain.position.set(0, 0.22, 0.23);
  crestMain.rotation.x = 0.15;
  const crestGold = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), goldMat);
  crestGold.scale.set(0.75, 1.25, 0.5);
  crestGold.position.set(0, 0.2, 0.27);
  const crestWingL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 4), turquoiseMat);
  crestWingL.position.set(-0.18, 0.2, 0.17);
  crestWingL.rotation.z = 0.35;
  const crestWingR = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 4), turquoiseMat);
  crestWingR.position.set(0.18, 0.2, 0.17);
  crestWingR.rotation.z = -0.35;
  headGroup.add(crestMain, crestGold, crestWingL, crestWingR);

  // Crimson Hairband + Tall Dynamic High Ponytail
  const hairTie = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.07, 8), crimsonMat);
  hairTie.position.set(0, 0.34, -0.08);
  hairTie.rotation.x = -0.3;
  headGroup.add(hairTie);

  const ponytailMain = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.56, 7), darkBrownHairMat);
  ponytailMain.position.set(0, 0.56, -0.14);
  ponytailMain.rotation.x = -0.32;
  const ponytailSpikeL = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.44, 5), darkBrownHairMat);
  ponytailSpikeL.position.set(-0.12, 0.52, -0.16);
  ponytailSpikeL.rotation.set(-0.4, 0, 0.42);
  const ponytailSpikeR = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.44, 5), darkBrownHairMat);
  ponytailSpikeR.position.set(0.12, 0.52, -0.16);
  ponytailSpikeR.rotation.set(-0.4, 0, -0.42);
  headGroup.add(ponytailMain, ponytailSpikeL, ponytailSpikeR);
  bodyPivot.add(headGroup);

  // 5. Arms: Ivory Upper Sleeves + Turquoise-Gold Bracers
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.43, 1.56, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.28, 4, 8), ivoryMat);
    upper.position.y = -0.18;
    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.28, 8), turquoiseMat);
    bracer.position.y = -0.4;
    const bracerFin = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 4), goldMat);
    bracerFin.position.set(side * 0.11, -0.34, 0);
    bracerFin.rotation.z = side * -0.5;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), skinMat);
    hand.position.y = -0.57;
    arm.add(upper, bracer, bracerFin, hand);
    bodyPivot.add(arm);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // 6. Iconic Legendary Dragon Spear
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.56, 0.16);
  rightArm.add(weaponGroup);

  // Long spear shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.045, 2.35, 8), shaftMat);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = 0.22;
  weaponGroup.add(shaft);

  // Rear counterweight pommel (turquoise base + glowing golden tip)
  const rearSocket = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.22, 6), turquoiseMat);
  rearSocket.rotation.x = Math.PI / 2;
  rearSocket.position.z = -0.98;
  const rearSpike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.28, 4), bladeGlowGoldMat);
  rearSpike.rotation.x = -Math.PI / 2;
  rearSpike.position.z = -1.18;
  weaponGroup.add(rearSocket, rearSpike);

  // Sculpted Oriental Dragon Head Collar (turquoise scales, glowing cyan eyes, gold flame horns)
  const dragonHeadGroup = new THREE.Group();
  dragonHeadGroup.position.set(0, 0.02, 0.92);

  const dragonSnout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.44), turquoiseMat);
  dragonSnout.position.z = 0.04;
  const dragonJaw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.34), turquoiseMat);
  dragonJaw.position.set(0, -0.09, 0.08);
  const dragonEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), dragonGlowMat);
  dragonEyeL.position.set(-0.115, 0.05, 0.06);
  const dragonEyeR = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), dragonGlowMat);
  dragonEyeR.position.set(0.115, 0.05, 0.06);

  // Sweeping golden dragon horns & flame crest
  const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.42, 4), goldMat);
  hornL.position.set(-0.14, 0.14, -0.14);
  hornL.rotation.set(-0.95, 0, 0.35);
  const hornR = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.42, 4), goldMat);
  hornR.position.set(0.14, 0.14, -0.14);
  hornR.rotation.set(-0.95, 0, -0.35);
  const maneCrest = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.38, 4), turquoiseMat);
  maneCrest.position.set(0, 0.18, -0.12);
  maneCrest.rotation.x = -0.85;

  dragonHeadGroup.add(dragonSnout, dragonJaw, dragonEyeL, dragonEyeR, hornL, hornR, maneCrest);
  weaponGroup.add(dragonHeadGroup);

  // Long Sharp Golden Spear Blade + Azure Dragon Energy Core
  const spearBlade = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.82, 4), bladeGlowGoldMat);
  spearBlade.scale.set(0.65, 1.0, 1.0);
  spearBlade.rotation.x = Math.PI / 2;
  spearBlade.position.set(0, 0.01, 1.48);
  const bladeEnergyCore = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.56), dragonGlowMat);
  bladeEnergyCore.position.set(0, 0.01, 1.38);
  weaponGroup.add(spearBlade, bladeEnergyCore);

  return { leftLeg, rightLeg, leftArm, rightArm, weaponGroup };
}

function buildTigrealBody(
  bodyPivot: THREE.Group,
  skinMat: THREE.MeshStandardMaterial,
  sunGlowMat: THREE.MeshStandardMaterial
): {
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  weaponGroup: THREE.Object3D;
} {
  bodyPivot.scale.setScalar(1.18);

  const silverWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xdce2e8,
    roughness: 0.34,
    metalness: 0.55,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd49b38,
    roughness: 0.25,
    metalness: 0.82,
  });
  const furBlackMat = new THREE.MeshStandardMaterial({
    color: 0x17141c,
    roughness: 0.88,
    metalness: 0.05,
  });
  const capeNavyMat = new THREE.MeshStandardMaterial({
    color: 0x2b235a,
    roughness: 0.58,
    metalness: 0.14,
  });
  const trouserSlateMat = new THREE.MeshStandardMaterial({
    color: 0x4b627d,
    roughness: 0.65,
    metalness: 0.12,
  });
  const leatherBrownMat = new THREE.MeshStandardMaterial({
    color: 0x5c3721,
    roughness: 0.72,
    metalness: 0.14,
  });
  const stoneSteelMat = new THREE.MeshStandardMaterial({
    color: 0x7b828e,
    roughness: 0.44,
    metalness: 0.62,
  });
  const hairRedBrownMat = new THREE.MeshStandardMaterial({
    color: 0x8c442a,
    roughness: 0.54,
    metalness: 0.1,
  });
  const crystalCrimsonMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    emissive: 0xdc2626,
    emissiveIntensity: 0.75,
    roughness: 0.2,
    metalness: 0.3,
  });

  // 1. Blue-Grey Trousers, Silver-White & Gold Knee/Shin Greaves, Knight Sabatons
  const thighGeo = new THREE.CapsuleGeometry(0.165, 0.28, 4, 8);
  const shinGeo = new THREE.CylinderGeometry(0.14, 0.118, 0.44, 8);
  const footGeo = new THREE.BoxGeometry(0.24, 0.13, 0.38);

  const makeLeg = (xPos: number) => {
    const leg = new THREE.Group();
    leg.position.set(xPos, 0.88, 0);

    const thigh = new THREE.Mesh(thighGeo, trouserSlateMat);
    thigh.position.y = -0.18;
    thigh.castShadow = true;

    const kneeGold = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), goldMat);
    kneeGold.scale.set(0.95, 1.25, 0.7);
    kneeGold.position.set(0, -0.35, 0.14);

    const shinSilver = new THREE.Mesh(shinGeo, silverWhiteMat);
    shinSilver.position.y = -0.56;
    shinSilver.castShadow = true;
    const shinGoldRib = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.36, 0.08), goldMat);
    shinGoldRib.position.set(0, -0.56, 0.12);

    const boot = new THREE.Mesh(footGeo, silverWhiteMat);
    boot.position.set(0, -0.81, 0.07);
    const bootCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.145, 0.09, 8), goldMat);
    bootCollar.position.y = -0.74;
    const bootStrap = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.05, 0.24), goldMat);
    bootStrap.position.set(0, -0.79, 0.12);

    leg.add(thigh, kneeGold, shinSilver, shinGoldRib, boot, bootCollar, bootStrap);
    bodyPivot.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(-0.24);
  const rightLeg = makeLeg(0.24);

  // 2. Broad Silver-White Knight Breastplate with Geometric Gold Sun Emblem
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.31, 0.94, 8), silverWhiteMat);
  torso.position.y = 1.35;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const chestSunCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), goldMat);
  chestSunCore.scale.set(1.3, 1.0, 0.55);
  chestSunCore.position.set(0, 1.45, 0.36);
  const chestChevron = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.11, 0.1), goldMat);
  chestChevron.position.set(0, 1.45, 0.34);
  const torsoGoldSpine = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 0.08), goldMat);
  torsoGoldSpine.position.set(0, 1.36, 0.34);
  bodyPivot.add(chestSunCore, chestChevron, torsoGoldSpine);

  // Brown Leather Belt with Metal Buckle & Hip Straps
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.325, 0.315, 0.12, 10), leatherBrownMat);
  belt.position.y = 1.02;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.06), goldMat);
  buckle.position.set(0, 1.02, 0.32);
  const buckleGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), silverWhiteMat);
  buckleGem.position.set(0, 1.02, 0.35);
  bodyPivot.add(belt, buckle, buckleGem);

  const tassetL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.07), silverWhiteMat);
  tassetL.position.set(-0.26, 0.9, 0.18);
  tassetL.rotation.z = -0.15;
  const tassetR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.07), silverWhiteMat);
  tassetR.position.set(0.26, 0.9, 0.18);
  tassetR.rotation.z = 0.15;
  bodyPivot.add(tassetL, tassetR);

  // 3. Thick Black Shoulder Fur Mantle, Large Gold Pauldrons with Red-Orange Crystals & Dark Blue Cape
  const furCollar = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.14, 8, 14), furBlackMat);
  furCollar.rotation.x = Math.PI / 2.2;
  furCollar.position.set(0, 1.76, -0.02);
  bodyPivot.add(furCollar);

  for (let i = -2; i <= 2; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.32, 5), furBlackMat);
    spike.position.set(i * 0.2, 1.88, -0.14);
    spike.rotation.set(-0.45, 0, -i * 0.22);
    bodyPivot.add(spike);
  }

  const makePauldron = (side: -1 | 1) => {
    const pGroup = new THREE.Group();
    pGroup.position.set(side * 0.54, 1.68, 0);
    const base = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 8), silverWhiteMat);
    base.scale.set(1.15, 0.82, 1.05);
    const goldRim = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.38), goldMat);
    goldRim.position.set(side * 0.04, 0.09, 0);
    goldRim.rotation.z = side * -0.25;
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), crystalCrimsonMat);
    crystal.scale.set(0.75, 1.35, 0.65);
    crystal.position.set(side * 0.08, 0.02, 0.23);
    pGroup.add(base, goldRim, crystal);
    return pGroup;
  };
  bodyPivot.add(makePauldron(-1), makePauldron(1));

  // Royal Dark Blue-Purple Cape with Gold Border
  const cape = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.34, 0.07), capeNavyMat);
  cape.position.set(0, 1.12, -0.34);
  cape.rotation.x = 0.18;
  cape.castShadow = true;
  const capeGoldEdgeL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.34, 0.08), goldMat);
  capeGoldEdgeL.position.set(-0.42, 0, 0);
  const capeGoldEdgeR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.34, 0.08), goldMat);
  capeGoldEdgeR.position.set(0.42, 0, 0);
  cape.add(capeGoldEdgeL, capeGoldEdgeR);
  bodyPivot.add(cape);

  // 4. Masculine Commander Face & Wavy Reddish-Brown Hair
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.04, 0.02);
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), skinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Thick stern eyebrows & sharp eyes
  const browGeo = new THREE.BoxGeometry(0.085, 0.025, 0.04);
  const browL = new THREE.Mesh(browGeo, hairRedBrownMat);
  browL.position.set(-0.085, 0.065, 0.242);
  browL.rotation.z = -0.14;
  const browR = new THREE.Mesh(browGeo, hairRedBrownMat);
  browR.position.set(0.085, 0.065, 0.242);
  browR.rotation.z = 0.14;

  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.4,
  });
  const eyeGeo = new THREE.BoxGeometry(0.052, 0.024, 0.04);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.082, 0.025, 0.238);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.082, 0.025, 0.238);
  headGroup.add(browL, browR, eyeL, eyeR);

  // Medium Wavy Reddish-Brown Hair (parted center + neck-length back locks)
  const hairTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.285, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairRedBrownMat
  );
  hairTop.position.y = 0.03;
  const hairWaveL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.26, 0.18), hairRedBrownMat);
  hairWaveL.position.set(-0.22, 0.04, 0.06);
  hairWaveL.rotation.z = 0.2;
  const hairWaveR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.26, 0.18), hairRedBrownMat);
  hairWaveR.position.set(0.22, 0.04, 0.06);
  hairWaveR.rotation.z = -0.2;
  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.16), hairRedBrownMat);
  hairBack.position.set(0, -0.02, -0.2);
  headGroup.add(hairTop, hairWaveL, hairWaveR, hairBack);
  bodyPivot.add(headGroup);

  // 5. Armored Arms: Left Arm Holds Giant Sun Shield; Right Arm Holds Massive Royal Weapon
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.54, 1.56, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.28, 4, 8), silverWhiteMat);
    upper.position.y = -0.18;
    const gauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.3, 8), silverWhiteMat);
    gauntlet.position.y = -0.4;
    const cuffGold = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.07, 8), goldMat);
    cuffGold.position.y = -0.28;
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.115, 8, 8), goldMat);
    glove.position.y = -0.57;
    arm.add(upper, gauntlet, cuffGold, glove);
    bodyPivot.add(arm);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // 6. Iconic Legendary Sun Shield on Left Arm
  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(-0.16, -0.35, 0.28);

  const shieldRim = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.38, 0.94), goldMat);
  shieldRim.castShadow = true;
  const shieldTip = new THREE.Mesh(new THREE.ConeGeometry(0.47, 0.48, 4), goldMat);
  shieldTip.rotation.x = Math.PI;
  shieldTip.rotation.y = Math.PI / 4;
  shieldTip.scale.set(0.24, 1.0, 1.0);
  shieldTip.position.y = -0.88;

  const shieldInner = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.18, 0.76), silverWhiteMat);
  const rayV = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.14, 0.14), goldMat);
  const rayH = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.72), goldMat);
  const rayD1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.85, 0.1), goldMat);
  rayD1.rotation.x = Math.PI / 4;
  const rayD2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.85, 0.1), goldMat);
  rayD2.rotation.x = -Math.PI / 4;

  // Glowing golden-yellow sun core at the shield center
  const sunCore = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), sunGlowMat);
  sunCore.scale.set(0.35, 1.0, 1.0);
  sunCore.position.set(-0.07, 0, 0);

  shieldGroup.add(shieldRim, shieldTip, shieldInner, rayV, rayH, rayD1, rayD2, sunCore);
  leftArm.add(shieldGroup);

  // 7. Massive Royal Great-Weapon (Heavy Stone-Steel Head + Golden Sun Wings + Red Crystal) on Right Arm
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.56, 0.16);
  rightArm.add(weaponGroup);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 1.82, 8), stoneSteelMat);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = 0.42;

  const pommel = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 4), goldMat);
  pommel.rotation.x = -Math.PI / 2;
  pommel.position.z = -0.56;

  // Massive geometric grey stone-steel block head
  const headBlock = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.92, 0.62), stoneSteelMat);
  headBlock.position.set(0, 0.04, 1.38);
  headBlock.castShadow = true;

  // Ornate golden geometric wings on weapon head + glowing red-orange crystal inset
  const headGoldFrame = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.72, 0.34), goldMat);
  headGoldFrame.position.set(0, 0.04, 1.32);
  const headCrystalL = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), crystalCrimsonMat);
  headCrystalL.scale.set(0.4, 1.25, 0.85);
  headCrystalL.position.set(-0.26, 0.04, 1.34);
  const headCrystalR = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), crystalCrimsonMat);
  headCrystalR.scale.set(0.4, 1.25, 0.85);
  headCrystalR.position.set(0.26, 0.04, 1.34);

  weaponGroup.add(shaft, pommel, headBlock, headGoldFrame, headCrystalL, headCrystalR);

  return { leftLeg, rightLeg, leftArm, rightArm, weaponGroup };
}

function buildGatotkacaBody(
  bodyPivot: THREE.Group,
  cyanGlowMat: THREE.MeshStandardMaterial
): {
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  weaponGroup: THREE.Object3D;
} {
  bodyPivot.scale.setScalar(1.18);

  const muscleSkinMat = new THREE.MeshStandardMaterial({
    color: 0xd9a17e,
    roughness: 0.62,
    metalness: 0.06,
  });
  const chestBlackMat = new THREE.MeshStandardMaterial({
    color: 0x161922,
    roughness: 0.36,
    metalness: 0.68,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd49b38,
    roughness: 0.24,
    metalness: 0.84,
  });
  const royalBlueMat = new THREE.MeshStandardMaterial({
    color: 0x2446b5,
    roughness: 0.52,
    metalness: 0.16,
  });
  const maroonMat = new THREE.MeshStandardMaterial({
    color: 0x7a1c24,
    roughness: 0.56,
    metalness: 0.14,
  });
  const hairBlueBlackMat = new THREE.MeshStandardMaterial({
    color: 0x151e36,
    roughness: 0.5,
    metalness: 0.15,
  });
  const strapBlackMat = new THREE.MeshStandardMaterial({
    color: 0x121318,
    roughness: 0.72,
    metalness: 0.12,
  });
  const fangIvoryMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.35,
    metalness: 0.15,
  });

  // 1. Loose Black Warrior Trousers, Knee Guards & Traditional Black-Strapped Sandals
  const thighGeo = new THREE.CapsuleGeometry(0.185, 0.32, 4, 8);
  const shinGeo = new THREE.CylinderGeometry(0.115, 0.095, 0.44, 8);
  const footGeo = new THREE.BoxGeometry(0.22, 0.09, 0.36);

  const makeLeg = (xPos: number) => {
    const leg = new THREE.Group();
    leg.position.set(xPos, 0.88, 0);

    const thigh = new THREE.Mesh(thighGeo, strapBlackMat);
    thigh.position.y = -0.18;
    thigh.castShadow = true;

    const kneeGuard = new THREE.Mesh(new THREE.SphereGeometry(0.145, 8, 6), chestBlackMat);
    kneeGuard.scale.set(1.0, 0.85, 0.85);
    kneeGuard.position.set(0, -0.38, 0.08);

    const shin = new THREE.Mesh(shinGeo, muscleSkinMat);
    shin.position.y = -0.58;
    const strap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.055, 8), strapBlackMat);
    strap1.position.y = -0.49;
    const strap2 = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.065, 8), strapBlackMat);
    strap2.position.y = -0.68;

    const sandal = new THREE.Mesh(footGeo, strapBlackMat);
    sandal.position.set(0, -0.82, 0.05);
    const toes = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.065, 0.1), muscleSkinMat);
    toes.position.set(0, -0.8, 0.21);

    leg.add(thigh, kneeGuard, shin, strap1, strap2, sandal, toes);
    bodyPivot.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(-0.25);
  const rightLeg = makeLeg(0.25);

  // 2. Muscular Broad Black Metal Chestplate with Large Golden Sun Emblem
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.29, 0.96, 8), chestBlackMat);
  torso.position.y = 1.36;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const collarGold = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 16), goldMat);
  collarGold.rotation.x = Math.PI / 2.2;
  collarGold.position.set(0, 1.77, 0.05);

  // Iconic Golden Sun Starburst on Chest Center
  const sunCenter = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), goldMat);
  sunCenter.scale.set(1.1, 1.1, 0.5);
  sunCenter.position.set(0, 1.48, 0.39);
  const sunSpikeV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.09), goldMat);
  sunSpikeV.position.set(0, 1.48, 0.37);
  const sunSpikeH = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.09), goldMat);
  sunSpikeH.position.set(0, 1.48, 0.37);
  const sunDiag1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.08), goldMat);
  sunDiag1.position.set(0, 1.48, 0.37);
  sunDiag1.rotation.z = Math.PI / 4;
  const sunDiag2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.08), goldMat);
  sunDiag2.position.set(0, 1.48, 0.37);
  sunDiag2.rotation.z = -Math.PI / 4;
  bodyPivot.add(collarGold, sunCenter, sunSpikeV, sunSpikeH, sunDiag1, sunDiag2);

  // High Gold Rear Back Wing/Collar & Shoulder Rings
  const rearWing = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.56, 4), goldMat);
  rearWing.scale.set(1.25, 1.0, 0.25);
  rearWing.position.set(0, 1.85, -0.26);
  rearWing.rotation.x = -0.25;
  bodyPivot.add(rearWing);

  const shoulderRingL = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.065, 8, 14), goldMat);
  shoulderRingL.rotation.y = Math.PI / 2;
  shoulderRingL.position.set(-0.46, 1.62, 0);
  const shoulderRingR = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.065, 8, 14), goldMat);
  shoulderRingR.rotation.y = Math.PI / 2;
  shoulderRingR.position.set(0.46, 1.62, 0);
  bodyPivot.add(shoulderRingL, shoulderRingR);

  // 3. Waist Gold Buckle, Central Maroon Gold-Trimmed Tabard & Long Flowing Blue Sashes
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.3, 0.13, 10), maroonMat);
  belt.position.y = 1.02;
  const beltBuckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), goldMat);
  beltBuckle.scale.set(1.2, 0.9, 0.5);
  beltBuckle.position.set(0, 1.02, 0.32);
  bodyPivot.add(belt, beltBuckle);

  const maroonTabard = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.62, 0.06), maroonMat);
  maroonTabard.position.set(0, 0.72, 0.28);
  maroonTabard.rotation.x = -0.15;
  const tabardTrim = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.07, 0.07), goldMat);
  tabardTrim.position.y = -0.22;
  maroonTabard.add(tabardTrim);
  bodyPivot.add(maroonTabard);

  const sashGeo = new THREE.BoxGeometry(0.18, 0.95, 0.06);
  const blueSashL = new THREE.Mesh(sashGeo, royalBlueMat);
  blueSashL.position.set(-0.32, 0.62, 0.16);
  blueSashL.rotation.set(-0.18, 0.25, -0.28);
  const blueSashR = new THREE.Mesh(sashGeo, royalBlueMat);
  blueSashR.position.set(0.32, 0.62, 0.16);
  blueSashR.rotation.set(-0.18, -0.25, 0.28);
  const blueWaistWrap = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.085, 8, 16), royalBlueMat);
  blueWaistWrap.rotation.x = Math.PI / 2;
  blueWaistWrap.position.set(0, 0.97, 0.02);
  bodyPivot.add(blueSashL, blueSashR, blueWaistWrap);

  // 4. Muscular Jaw, Mustache/Goatee, Bluish-Black Hair & Gold-Blue Wayang Crown
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.04, 0.02);
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.255, 12, 10), muscleSkinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  const browGeo = new THREE.BoxGeometry(0.085, 0.026, 0.04);
  const browL = new THREE.Mesh(browGeo, hairBlueBlackMat);
  browL.position.set(-0.082, 0.06, 0.238);
  browL.rotation.z = -0.15;
  const browR = new THREE.Mesh(browGeo, hairBlueBlackMat);
  browR.position.set(0.082, 0.06, 0.238);
  browR.rotation.z = 0.15;

  const eyeGeo = new THREE.BoxGeometry(0.052, 0.025, 0.04);
  const eyeL = new THREE.Mesh(eyeGeo, goldMat);
  eyeL.position.set(-0.08, 0.02, 0.235);
  const eyeR = new THREE.Mesh(eyeGeo, goldMat);
  eyeR.position.set(0.08, 0.02, 0.235);

  const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.04), hairBlueBlackMat);
  mustache.position.set(0, -0.095, 0.232);
  const goatee = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.09, 4), hairBlueBlackMat);
  goatee.rotation.x = Math.PI;
  goatee.position.set(0, -0.2, 0.21);
  headGroup.add(browL, browR, eyeL, eyeR, mustache, goatee);

  // Bluish-black hair + Ornate Gold & Royal Blue Wayang Crown
  const hairBase = new THREE.Mesh(
    new THREE.SphereGeometry(0.275, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairBlueBlackMat
  );
  hairBase.position.y = 0.03;

  const crownRim = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.27, 0.14, 8), goldMat);
  crownRim.position.set(0, 0.19, 0.01);
  const crownPeakBlue = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 6), royalBlueMat);
  crownPeakBlue.position.set(0, 0.42, -0.02);
  const crownPeakGold = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.46, 4), goldMat);
  crownPeakGold.position.set(0, 0.45, 0.02);
  const earWingL = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 4), goldMat);
  earWingL.position.set(-0.27, 0.12, 0);
  earWingL.rotation.z = 0.65;
  const earWingR = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 4), goldMat);
  earWingR.position.set(0.27, 0.12, 0);
  earWingR.rotation.z = -0.65;

  headGroup.add(hairBase, crownRim, crownPeakBlue, crownPeakGold, earWingL, earWingR);
  bodyPivot.add(headGroup);

  // 5. Bare Muscular Upper Arms + Golden Bicep Armbands + Giant Mythological-Beast Golden Gauntlets
  const makeBeastGauntlet = (isRight: boolean) => {
    const gGroup = new THREE.Group();
    const gauntletBody = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.46), goldMat);
    gauntletBody.castShadow = true;

    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.26, 4), goldMat);
    hornL.position.set(-0.14, 0.24, -0.06);
    hornL.rotation.x = -0.35;
    const hornR = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.26, 4), goldMat);
    hornR.position.set(0.14, 0.24, -0.06);
    hornR.rotation.x = -0.35;

    // Glowing Cyan-Blue Beast Eyes on Both Giant Gauntlets
    const beastEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), cyanGlowMat);
    beastEyeL.position.set(-0.14, 0.05, 0.16);
    const beastEyeR = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), cyanGlowMat);
    beastEyeR.position.set(0.14, 0.05, 0.16);

    // Ivory Tusks / Fangs
    const fangL = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.15, 4), fangIvoryMat);
    fangL.position.set(-0.11, -0.18, 0.22);
    fangL.rotation.x = Math.PI / 2.2;
    const fangR = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.15, 4), fangIvoryMat);
    fangR.position.set(0.11, -0.18, 0.22);
    fangR.rotation.x = Math.PI / 2.2;

    gGroup.add(gauntletBody, hornL, hornR, beastEyeL, beastEyeR, fangL, fangR);
    if (isRight) {
      gGroup.rotation.y = 0.15;
    } else {
      gGroup.rotation.y = -0.15;
    }
    return gGroup;
  };

  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.56, 1.56, 0);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.28, 4, 8), muscleSkinMat);
    upper.position.y = -0.16;
    upper.castShadow = true;

    const armband = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.165, 0.12, 8), goldMat);
    armband.position.y = -0.24;

    const gauntlet = makeBeastGauntlet(side === 1);
    gauntlet.position.set(side * 0.02, -0.52, 0.08);

    arm.add(upper, armband, gauntlet);
    bodyPivot.add(arm);
    return arm;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.55, 0.2);
  rightArm.add(weaponGroup);

  return { leftLeg, rightLeg, leftArm, rightArm, weaponGroup };
}

function buildLancelotBody(
  bodyPivot: THREE.Group,
  silverAzureGlowMat: THREE.MeshStandardMaterial
): {
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  weaponGroup: THREE.Object3D;
} {
  bodyPivot.scale.setScalar(1.02);

  const fairSkinMat = new THREE.MeshStandardMaterial({
    color: 0xf6d6c3,
    roughness: 0.56,
    metalness: 0.04,
  });
  const shirtBlackMat = new THREE.MeshStandardMaterial({
    color: 0x16171e,
    roughness: 0.52,
    metalness: 0.16,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd49b38,
    roughness: 0.22,
    metalness: 0.85,
  });
  const royalBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1d56d8,
    roughness: 0.44,
    metalness: 0.18,
  });
  const whiteFlowerMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.48,
    metalness: 0.12,
  });
  const silverSteelMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.24,
    metalness: 0.84,
  });
  const blondeHairMat = new THREE.MeshStandardMaterial({
    color: 0xf3d175,
    roughness: 0.45,
    metalness: 0.12,
  });

  // 1. Sleek Black Trousers & High Silver-Gold Engraved Knight Boots
  const thighGeo = new THREE.CapsuleGeometry(0.128, 0.3, 4, 8);
  const bootGeo = new THREE.CylinderGeometry(0.125, 0.1, 0.48, 8);
  const footGeo = new THREE.BoxGeometry(0.19, 0.11, 0.33);

  const makeLeg = (xPos: number) => {
    const leg = new THREE.Group();
    leg.position.set(xPos, 0.88, 0);

    const thigh = new THREE.Mesh(thighGeo, shirtBlackMat);
    thigh.position.y = -0.18;
    thigh.castShadow = true;

    const kneeGold = new THREE.Mesh(new THREE.OctahedronGeometry(0.115, 0), goldMat);
    kneeGold.scale.set(0.85, 1.35, 0.65);
    kneeGold.position.set(0, -0.35, 0.11);

    const shinBoot = new THREE.Mesh(bootGeo, silverSteelMat);
    shinBoot.position.y = -0.56;
    shinBoot.castShadow = true;
    const shinGoldRib = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.38, 0.06), goldMat);
    shinGoldRib.position.set(0, -0.56, 0.11);

    const ankleRuffle = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.14, 0.08, 8), whiteFlowerMat);
    ankleRuffle.position.y = -0.75;

    const foot = new THREE.Mesh(footGeo, silverSteelMat);
    foot.position.set(0, -0.82, 0.05);
    const footGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.045, 0.18), goldMat);
    footGoldTrim.position.set(0, -0.79, 0.09);

    leg.add(thigh, kneeGold, shinBoot, shinGoldRib, ankleRuffle, foot, footGoldTrim);
    bodyPivot.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(-0.18);
  const rightLeg = makeLeg(0.18);

  // 2. Slender Black Aristocrat Shirt with Open Neck, White Chest Flower Ruffle & Blue Jewel
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.88, 8), shirtBlackMat);
  torso.position.y = 1.32;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const chestSkin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.06), fairSkinMat);
  chestSkin.position.set(0, 1.62, 0.22);
  bodyPivot.add(chestSkin);

  // White ruffled chest flower jabot + cyan jewel brooch
  const flowerTop = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13, 0), whiteFlowerMat);
  flowerTop.scale.set(1.0, 1.25, 0.55);
  flowerTop.position.set(0, 1.54, 0.26);
  const flowerMid = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), whiteFlowerMat);
  flowerMid.scale.set(0.95, 1.2, 0.55);
  flowerMid.position.set(0, 1.4, 0.26);
  const neckBrooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), silverAzureGlowMat);
  neckBrooch.position.set(0, 1.68, 0.26);
  bodyPivot.add(flowerTop, flowerMid, neckBrooch);

  // Black Waist Belt with Ornate Gold Buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.238, 0.238, 0.11, 10), shirtBlackMat);
  belt.position.y = 1.03;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.12, 0.05), goldMat);
  buckle.position.set(0, 1.03, 0.24);
  bodyPivot.add(belt, buckle);

  // 3. Asymmetric Ornate Golden Pauldrons + Long Royal Blue Shoulder Sash
  const pauldronR = new THREE.Group();
  pauldronR.position.set(0.39, 1.67, 0);
  const pPlateR = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), silverSteelMat);
  pPlateR.scale.set(1.1, 0.78, 1.0);
  const pTrimR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.3), goldMat);
  pTrimR.position.set(0.03, 0.07, 0);
  pTrimR.rotation.z = -0.22;
  const blueRosette = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), royalBlueMat);
  blueRosette.position.set(-0.04, -0.02, 0.17);
  pauldronR.add(pPlateR, pTrimR, blueRosette);

  const pauldronL = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), goldMat);
  pauldronL.scale.set(1.0, 0.65, 1.0);
  pauldronL.position.set(-0.37, 1.66, 0);
  bodyPivot.add(pauldronR, pauldronL);

  // Flowing Royal-Blue Shoulder Sash cascading from right shoulder past hip
  const blueSashFront = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.96, 0.05), royalBlueMat);
  blueSashFront.position.set(0.34, 1.15, 0.16);
  blueSashFront.rotation.set(-0.08, 0.2, -0.14);
  const blueSashBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.05, 0.05), royalBlueMat);
  blueSashBack.position.set(0.14, 1.14, -0.26);
  blueSashBack.rotation.set(0.16, 0.15, -0.1);
  bodyPivot.add(blueSashFront, blueSashBack);

  // 4. Aristocrat Face & Long Wavy Golden-Blonde Hair Past Shoulders
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.02, 0);
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.245, 12, 10), fairSkinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  const eyeGeo = new THREE.BoxGeometry(0.05, 0.025, 0.04);
  const eyeL = new THREE.Mesh(eyeGeo, silverAzureGlowMat);
  eyeL.position.set(-0.078, 0.02, 0.225);
  const eyeR = new THREE.Mesh(eyeGeo, silverAzureGlowMat);
  eyeR.position.set(0.078, 0.02, 0.225);
  headGroup.add(eyeL, eyeR);

  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.268, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
    blondeHairMat
  );
  hairCrown.position.y = 0.03;
  const sideManeL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.56, 0.18), blondeHairMat);
  sideManeL.position.set(-0.22, -0.16, 0.04);
  sideManeL.rotation.z = 0.14;
  const sideManeR = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.56, 0.18), blondeHairMat);
  sideManeR.position.set(0.22, -0.16, 0.04);
  sideManeR.rotation.z = -0.14;
  const backMane = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.15), blondeHairMat);
  backMane.position.set(0, -0.2, -0.19);
  backMane.rotation.x = 0.12;
  headGroup.add(hairCrown, sideManeL, sideManeR, backMane);
  bodyPivot.add(headGroup);

  // 5. Sleek Black Arms with Gold-Trimmed Bracers
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.39, 1.56, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.28, 4, 8), shirtBlackMat);
    upper.position.y = -0.18;
    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.26, 8), shirtBlackMat);
    bracer.position.y = -0.4;
    const bracerGold = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.112, 0.08, 8), goldMat);
    bracerGold.position.y = -0.34;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), fairSkinMat);
    hand.position.y = -0.56;
    arm.add(upper, bracer, bracerGold, hand);
    bodyPivot.add(arm);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // 6. Iconic Classic Aristocratic Silver-Gold Rapier with Glowing Azure-Silver Edge
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.55, 0.15);
  rightArm.add(weaponGroup);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.26, 8), shirtBlackMat);
  grip.rotation.x = Math.PI / 2;
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), goldMat);
  pommel.position.z = -0.15;

  // Swept golden basket-cup crossguard
  const cupGuard = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), goldMat);
  cupGuard.rotation.x = -Math.PI / 2;
  cupGuard.position.z = 0.14;
  const knuckleBow = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.022, 6, 12, Math.PI), goldMat);
  knuckleBow.rotation.y = Math.PI / 2;
  knuckleBow.position.set(0, -0.05, 0.02);

  // Long slender aerodynamic silver blade + azure energy spine
  const blade = new THREE.Mesh(new THREE.ConeGeometry(0.048, 1.55, 4), silverSteelMat);
  blade.scale.set(0.45, 1.0, 1.0);
  blade.rotation.x = Math.PI / 2;
  blade.position.z = 0.92;
  const bladeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.025, 1.25), silverAzureGlowMat);
  bladeGlow.position.z = 0.82;

  weaponGroup.add(grip, pommel, cupGuard, knuckleBow, blade, bladeGlow);

  return { leftLeg, rightLeg, leftArm, rightArm, weaponGroup };
}

function buildGusionBody(
  bodyPivot: THREE.Group,
  cyanGlowMat: THREE.MeshStandardMaterial
): {
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  weaponGroup: THREE.Object3D;
  orbitalGroup: THREE.Group;
} {
  bodyPivot.scale.setScalar(1.01);

  const fairSkinMat = new THREE.MeshStandardMaterial({
    color: 0xf7d6c4,
    roughness: 0.56,
    metalness: 0.04,
  });
  const whiteJacketMat = new THREE.MeshStandardMaterial({
    color: 0xe6ebf2,
    roughness: 0.42,
    metalness: 0.22,
  });
  const silverArmorMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.26,
    metalness: 0.78,
  });
  const darkSilverMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.32,
    metalness: 0.72,
  });
  const vestCharcoalMat = new THREE.MeshStandardMaterial({
    color: 0x2d3240,
    roughness: 0.54,
    metalness: 0.2,
  });
  const pantsBlackMat = new THREE.MeshStandardMaterial({
    color: 0x12141c,
    roughness: 0.62,
    metalness: 0.14,
  });
  const purpleScarfMat = new THREE.MeshStandardMaterial({
    color: 0x7c3aed,
    roughness: 0.5,
    metalness: 0.15,
  });
  const purpleCrystalMat = new THREE.MeshStandardMaterial({
    color: 0xa855f7,
    emissive: 0x7e22ce,
    emissiveIntensity: 0.85,
    roughness: 0.18,
    metalness: 0.35,
  });
  const hairBrownMat = new THREE.MeshStandardMaterial({
    color: 0x6e4736,
    roughness: 0.52,
    metalness: 0.1,
  });
  const blueGreyEyeMat = new THREE.MeshStandardMaterial({
    color: 0x60a5fa,
    emissive: 0x3b82f6,
    emissiveIntensity: 0.4,
    roughness: 0.25,
    metalness: 0.2,
  });

  // 1. Sleek Black Combat Pants with Geometric Seam Lines & Silver-Trimmed High Boots
  const thighGeo = new THREE.CapsuleGeometry(0.125, 0.3, 4, 8);
  const bootGeo = new THREE.CylinderGeometry(0.122, 0.095, 0.46, 8);
  const footGeo = new THREE.BoxGeometry(0.185, 0.105, 0.33);

  const makeLeg = (xPos: number) => {
    const leg = new THREE.Group();
    leg.position.set(xPos, 0.88, 0);

    const thigh = new THREE.Mesh(thighGeo, pantsBlackMat);
    thigh.position.y = -0.18;
    thigh.castShadow = true;

    const seamStripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.34, 0.14), vestCharcoalMat);
    seamStripe.position.set(xPos > 0 ? 0.06 : -0.06, -0.19, 0.04);

    // Pointed silver-grey V knee & shin boot cuff
    const kneeV = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 4), silverArmorMat);
    kneeV.position.set(0, -0.32, 0.1);
    kneeV.rotation.x = 0.18;

    const shinBoot = new THREE.Mesh(bootGeo, pantsBlackMat);
    shinBoot.position.y = -0.56;
    shinBoot.castShadow = true;
    const shinSilverEdge = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.36, 0.06), silverArmorMat);
    shinSilverEdge.position.set(0, -0.55, 0.1);

    const foot = new THREE.Mesh(footGeo, pantsBlackMat);
    foot.position.set(0, -0.82, 0.05);
    const toeCap = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.16, 4), silverArmorMat);
    toeCap.rotation.x = Math.PI / 2;
    toeCap.position.set(0, -0.82, 0.23);

    leg.add(thigh, seamStripe, kneeV, shinBoot, shinSilverEdge, foot, toeCap);
    bodyPivot.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(-0.18);
  const rightLeg = makeLeg(0.18);

  // 2. Dark Charcoal Inner Vest with Silver Clasps, White-Silver Asymmetrical Cropped Jacket & High Collar
  const innerVest = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.21, 0.84, 8), vestCharcoalMat);
  innerVest.position.y = 1.32;
  innerVest.castShadow = true;
  bodyPivot.add(innerVest);

  [1.46, 1.35, 1.24].forEach((cy) => {
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.04), silverArmorMat);
    clasp.position.set(0, cy, 0.24);
    bodyPivot.add(clasp);
  });

  // White-silver cropped outer jacket panels + high flared collar
  const jacketBack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.56, 0.14), whiteJacketMat);
  jacketBack.position.set(0, 1.48, -0.17);
  const jacketChestL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.46, 0.12), whiteJacketMat);
  jacketChestL.position.set(-0.18, 1.5, 0.16);
  jacketChestL.rotation.z = -0.14;
  const jacketChestR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.46, 0.12), whiteJacketMat);
  jacketChestR.position.set(0.18, 1.5, 0.16);
  jacketChestR.rotation.z = 0.14;
  bodyPivot.add(jacketBack, jacketChestL, jacketChestR);

  const collarL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.28, 0.26), whiteJacketMat);
  collarL.position.set(-0.22, 1.85, -0.02);
  collarL.rotation.set(-0.12, 0.25, 0.34);
  const collarR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.28, 0.26), whiteJacketMat);
  collarR.position.set(0.22, 1.85, -0.02);
  collarR.rotation.set(-0.12, -0.25, -0.34);
  bodyPivot.add(collarL, collarR);

  // Iconic Purple Scarf Draped Across Upper Chest + Purple Crystal Clasp
  const neckScarf = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.075, 8, 16), purpleScarfMat);
  neckScarf.rotation.x = Math.PI / 2.25;
  neckScarf.position.set(0, 1.72, 0.03);
  const scarfDrape = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.09), purpleScarfMat);
  scarfDrape.position.set(-0.04, 1.63, 0.22);
  scarfDrape.rotation.z = 0.18;
  const scarfBrooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), purpleCrystalMat);
  scarfBrooch.position.set(0.16, 1.69, 0.25);
  bodyPivot.add(neckScarf, scarfDrape, scarfBrooch);

  // White-Silver Angled Combat Belt + Silver Hip Dagger Holster with Spare Crystal Hilts
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.23, 0.1, 10), whiteJacketMat);
  belt.position.y = 1.04;
  belt.rotation.z = -0.14;
  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, 0.05), silverArmorMat);
  beltBuckle.position.set(-0.06, 1.04, 0.24);
  bodyPivot.add(belt, beltBuckle);

  const holsterGroup = new THREE.Group();
  holsterGroup.position.set(0.26, 0.94, 0.06);
  const holsterPlate = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.24), silverArmorMat);
  holsterPlate.rotation.z = -0.12;
  holsterGroup.add(holsterPlate);
  [-0.04, 0.05].forEach((zOff) => {
    const spareHilt = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.16, 6), darkSilverMat);
    spareHilt.position.set(0.03, 0.24, zOff);
    const spareGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), purpleCrystalMat);
    spareGem.position.set(0.03, 0.34, zOff);
    holsterGroup.add(spareHilt, spareGem);
  });
  bodyPivot.add(holsterGroup);

  // Rear Purple & Glowing Cyan Dagger Coat-Tail Accent
  const rearBladeTail = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.72, 4), purpleScarfMat);
  rearBladeTail.rotation.x = Math.PI - 0.18;
  rearBladeTail.scale.set(0.95, 1.0, 0.25);
  rearBladeTail.position.set(0, 0.72, -0.24);
  const rearGlowTip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.36, 4), cyanGlowMat);
  rearGlowTip.rotation.x = Math.PI - 0.18;
  rearGlowTip.scale.set(0.8, 1.0, 0.25);
  rearGlowTip.position.set(0, 0.44, -0.28);
  bodyPivot.add(rearBladeTail, rearGlowTip);

  // 3. Asymmetrical Shoulders: Left Pointed Dark-Silver Pauldron; Right Twin White Shoulder Spikes
  const pauldronL = new THREE.Group();
  pauldronL.position.set(-0.4, 1.66, 0);
  const pPlateL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.3), darkSilverMat);
  pPlateL.rotation.z = 0.28;
  const pSpikeL = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 4), silverArmorMat);
  pSpikeL.position.set(-0.08, 0.14, 0);
  pSpikeL.rotation.z = 0.45;
  pauldronL.add(pPlateL, pSpikeL);
  bodyPivot.add(pauldronL);

  const shoulderSpikesR = new THREE.Group();
  shoulderSpikesR.position.set(0.39, 1.66, 0);
  const spikeR1 = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 4), whiteJacketMat);
  spikeR1.position.set(0.06, 0.12, 0.04);
  spikeR1.rotation.z = -0.65;
  const spikeR2 = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 4), silverArmorMat);
  spikeR2.position.set(0.08, 0.05, -0.05);
  spikeR2.rotation.z = -0.85;
  shoulderSpikesR.add(spikeR1, spikeR2);
  bodyPivot.add(shoulderSpikesR);

  // 4. Sculpted Face, Blue-Grey Eyes & Stylish Light-Brown Hair with Side-Swept Bangs
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.02, 0);
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), fairSkinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  const eyeGeo = new THREE.BoxGeometry(0.05, 0.025, 0.04);
  const eyeL = new THREE.Mesh(eyeGeo, blueGreyEyeMat);
  eyeL.position.set(-0.076, 0.02, 0.22);
  const eyeR = new THREE.Mesh(eyeGeo, blueGreyEyeMat);
  eyeR.position.set(0.076, 0.02, 0.22);
  headGroup.add(eyeL, eyeR);

  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.265, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairBrownMat
  );
  hairCrown.position.y = 0.03;
  const hairTopSweep = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.13, 0.34), hairBrownMat);
  hairTopSweep.position.set(-0.02, 0.21, 0.02);
  hairTopSweep.rotation.set(0.12, 0, 0.14);
  const hairSideBang = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 5), hairBrownMat);
  hairSideBang.position.set(0.09, 0.14, 0.21);
  hairSideBang.rotation.set(0.65, 0, -0.42);
  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, 0.14), hairBrownMat);
  hairBack.position.set(0, 0.01, -0.19);
  headGroup.add(hairCrown, hairTopSweep, hairSideBang, hairBack);
  bodyPivot.add(headGroup);

  // 5. Arms: White-Silver Sleeves, Silver Crystal Bracers & Sleek Black Gloves
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.39, 1.56, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.26, 4, 8), whiteJacketMat);
    upper.position.y = -0.18;
    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.26, 8), silverArmorMat);
    bracer.position.y = -0.39;
    const armCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), purpleCrystalMat);
    armCrystal.position.set(side * 0.09, -0.35, 0.05);
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), pantsBlackMat);
    glove.position.y = -0.56;
    arm.add(upper, bracer, armCrystal, glove);
    bodyPivot.add(arm);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Helper to construct Gusion's futuristic glowing Magic Dagger
  const buildMagicDagger = (scale = 1.0) => {
    const dGroup = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.22, 6), darkSilverMat);
    handle.rotation.x = Math.PI / 2;
    const crystalPommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), purpleCrystalMat);
    crystalPommel.position.z = -0.13;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.035, 0.06), silverArmorMat);
    guard.position.z = 0.11;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.62, 4), cyanGlowMat);
    blade.scale.set(0.45, 1.0, 1.0);
    blade.rotation.x = Math.PI / 2;
    blade.position.z = 0.42;
    dGroup.add(handle, crystalPommel, guard, blade);
    dGroup.scale.setScalar(scale);
    return dGroup;
  };

  // 6. Primary Held Magic Dagger in Right Hand
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.55, 0.12);
  weaponGroup.add(buildMagicDagger(1.05));
  rightArm.add(weaponGroup);

  // 7. Orbiting Floating Magic Daggers Ring Around Gusion
  const orbitalGroup = new THREE.Group();
  orbitalGroup.position.set(0, 1.24, 0);
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const orbDagger = buildMagicDagger(0.75);
    orbDagger.position.set(Math.cos(angle) * 0.72, Math.sin(i * 1.6) * 0.14, Math.sin(angle) * 0.72);
    orbDagger.rotation.y = -angle;
    orbDagger.rotation.x = 0.32;
    orbitalGroup.add(orbDagger);
  }
  bodyPivot.add(orbitalGroup);

  return { leftLeg, rightLeg, leftArm, rightArm, weaponGroup, orbitalGroup };
}

function buildKaguraBody(
  bodyPivot: THREE.Group,
  azureGlowMat: THREE.MeshStandardMaterial
): {
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  weaponGroup: THREE.Object3D;
  orbitalGroup: THREE.Group;
} {
  bodyPivot.scale.setScalar(0.96);

  const porcelainSkinMat = new THREE.MeshStandardMaterial({
    color: 0xfce5dc,
    roughness: 0.56,
    metalness: 0.04,
  });
  const pearlWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.42,
    metalness: 0.14,
  });
  const mintBootMat = new THREE.MeshStandardMaterial({
    color: 0xc2f2e8,
    roughness: 0.36,
    metalness: 0.2,
  });
  const jadeMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    roughness: 0.32,
    metalness: 0.25,
  });
  const turquoiseMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x0891b2,
    emissiveIntensity: 0.38,
    roughness: 0.26,
    metalness: 0.3,
  });
  const orchidVioletMat = new THREE.MeshStandardMaterial({
    color: 0x8b5cf6,
    roughness: 0.4,
    metalness: 0.2,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd9a041,
    roughness: 0.24,
    metalness: 0.84,
  });
  const pastelPinkHairMat = new THREE.MeshStandardMaterial({
    color: 0xf5a3d4,
    roughness: 0.46,
    metalness: 0.1,
  });
  const ombrePinkVioletMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    roughness: 0.48,
    metalness: 0.12,
  });
  const butterflyWingMat = new THREE.MeshStandardMaterial({
    color: 0x5eead4,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.72,
    roughness: 0.22,
    metalness: 0.18,
    side: THREE.DoubleSide,
  });
  const canopyPinkMat = new THREE.MeshStandardMaterial({
    color: 0xe879f9,
    emissive: 0xa855f7,
    emissiveIntensity: 0.42,
    roughness: 0.28,
    metalness: 0.22,
    side: THREE.DoubleSide,
  });
  const lavenderEyeMat = new THREE.MeshStandardMaterial({
    color: 0x818cf8,
    emissive: 0x6366f1,
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.2,
  });

  // 1. Slender Legs & Mint-Pearl Over-the-Knee Boots with Winged Jade Ankle Ornaments
  const thighGeo = new THREE.CapsuleGeometry(0.11, 0.28, 4, 8);
  const bootGeo = new THREE.CylinderGeometry(0.112, 0.082, 0.5, 8);
  const footGeo = new THREE.BoxGeometry(0.16, 0.095, 0.29);

  const makeLeg = (xPos: number) => {
    const leg = new THREE.Group();
    leg.position.set(xPos, 0.88, 0);

    const thigh = new THREE.Mesh(thighGeo, porcelainSkinMat);
    thigh.position.y = -0.17;
    thigh.castShadow = true;

    const boot = new THREE.Mesh(bootGeo, mintBootMat);
    boot.position.y = -0.54;
    boot.castShadow = true;

    const kneeGoldCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.115, 0.065, 8), goldMat);
    kneeGoldCuff.position.y = -0.31;
    const kneeJadeGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), turquoiseMat);
    kneeJadeGem.position.set(0, -0.31, 0.11);

    const foot = new THREE.Mesh(footGeo, pearlWhiteMat);
    foot.position.set(0, -0.82, 0.04);
    const ankleWing = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 4), turquoiseMat);
    ankleWing.position.set(xPos > 0 ? 0.11 : -0.11, -0.72, -0.02);
    ankleWing.rotation.z = xPos > 0 ? -0.35 : 0.35;

    leg.add(thigh, boot, kneeGoldCuff, kneeJadeGem, foot, ankleWing);
    bodyPivot.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(-0.16);
  const rightLeg = makeLeg(0.16);

  // 2. Pearl-White Oriental Bodice, Gold Embroidery & Layered Jade-Violet Petal Skirt
  const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.72, 8), pearlWhiteMat);
  bodice.position.y = 1.38;
  bodice.castShadow = true;
  bodyPivot.add(bodice);

  const goldCorsetV = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.07), goldMat);
  goldCorsetV.position.set(0, 1.38, 0.19);
  const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), turquoiseMat);
  chestGem.position.set(0, 1.5, 0.23);
  const waistGold = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.23, 0.08, 10), goldMat);
  waistGold.position.y = 1.05;
  bodyPivot.add(goldCorsetV, chestGem, waistGold);

  // Layered multi-petal jade, turquoise & orchid-violet skirt
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI * 2) / 8;
    const petalMat = i % 3 === 0 ? jadeMat : i % 3 === 1 ? turquoiseMat : orchidVioletMat;
    const petal = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.44, 4), petalMat);
    petal.scale.set(1.0, 1.0, 0.32);
    petal.position.set(Math.sin(ang) * 0.24, 0.88, Math.cos(ang) * 0.24);
    petal.rotation.y = ang;
    petal.rotation.x = 2.68;
    bodyPivot.add(petal);
  }

  // Translucent Butterfly-Wing Ribbons Cascading Behind Waist & Hips
  const wingL = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.88), butterflyWingMat);
  wingL.position.set(-0.28, 1.05, -0.24);
  wingL.rotation.set(0.22, -0.35, -0.28);
  const wingR = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.88), butterflyWingMat);
  wingR.position.set(0.28, 1.05, -0.24);
  wingR.rotation.set(0.22, 0.35, 0.28);
  bodyPivot.add(wingL, wingR);

  // 3. Purple-Gold Floral Shoulder Petals & Arms with Flowing Translucent Sleeve Tails
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.34, 1.56, 0);

    const shoulderPetal = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 5), orchidVioletMat);
    shoulderPetal.position.set(side * 0.05, 0.06, 0);
    shoulderPetal.rotation.z = side * -0.9;

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.25, 4, 8), orchidVioletMat);
    upper.position.y = -0.17;
    const sleeveCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.22, 8), pearlWhiteMat);
    sleeveCuff.position.y = -0.36;
    const sleeveWing = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.48), butterflyWingMat);
    sleeveWing.position.set(side * 0.1, -0.44, -0.12);
    sleeveWing.rotation.set(0.2, 0, side * 0.28);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), porcelainSkinMat);
    hand.position.y = -0.53;

    arm.add(shoulderPetal, upper, sleeveCuff, sleeveWing, hand);
    bodyPivot.add(arm);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Luminous jade-cyan energy mote in left palm
  const palmOrb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), azureGlowMat);
  palmOrb.position.set(0, -0.56, 0.1);
  leftArm.add(palmOrb);

  // 4. Pretty Anime Face, Lavender-Blue Eyes, Long Pastel Pink Hair & Blossom Hairpin
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.98, 0);
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 10), porcelainSkinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  const eyeGeo = new THREE.BoxGeometry(0.052, 0.032, 0.04);
  const eyeL = new THREE.Mesh(eyeGeo, lavenderEyeMat);
  eyeL.position.set(-0.075, 0.015, 0.21);
  const eyeR = new THREE.Mesh(eyeGeo, lavenderEyeMat);
  eyeR.position.set(0.075, 0.015, 0.21);
  headGroup.add(eyeL, eyeR);

  // Pastel pink hair crown, front bangs, side locks & long flowing back hair
  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.255, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
    pastelPinkHairMat
  );
  hairCrown.position.y = 0.03;
  const frontBangs = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.08), pastelPinkHairMat);
  frontBangs.position.set(0, 0.14, 0.2);
  const sideLockL = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.44, 0.11), pastelPinkHairMat);
  sideLockL.position.set(-0.2, -0.14, 0.11);
  const sideLockR = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.44, 0.11), pastelPinkHairMat);
  sideLockR.position.set(0.2, -0.14, 0.11);
  const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.68, 0.14), pastelPinkHairMat);
  backHair.position.set(0, -0.24, -0.18);
  backHair.rotation.x = 0.14;
  const backHairTip = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.12), ombrePinkVioletMat);
  backHairTip.position.set(0, -0.62, -0.24);
  backHairTip.rotation.x = 0.2;

  // Golden & Cyan Blossom Butterfly Hair Crest
  const hairBowGold = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), goldMat);
  hairBowGold.position.set(0, 0.29, 0.08);
  const hairPetalL = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 4), turquoiseMat);
  hairPetalL.position.set(-0.11, 0.34, 0.08);
  hairPetalL.rotation.z = 0.55;
  const hairPetalR = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 4), turquoiseMat);
  hairPetalR.position.set(0.11, 0.34, 0.08);
  hairPetalR.rotation.z = -0.55;

  headGroup.add(
    hairCrown,
    frontBangs,
    sideLockL,
    sideLockR,
    backHair,
    backHairTip,
    hairBowGold,
    hairPetalL,
    hairPetalR
  );
  bodyPivot.add(headGroup);

  // 5. Iconic Large Jade Blossom Seimei Umbrella Held by Right Arm
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.52, 0.1);
  rightArm.add(weaponGroup);

  const staffHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 1.65, 8), goldMat);
  staffHandle.position.set(0.04, 0.46, -0.24);
  staffHandle.rotation.x = -0.58;
  staffHandle.rotation.z = -0.22;

  const staffPommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), turquoiseMat);
  staffPommel.position.set(0.14, -0.22, 0.22);

  // Large Circular Layered Seimei Umbrella Canopy
  const canopyGroup = new THREE.Group();
  canopyGroup.position.set(-0.14, 1.15, -0.72);
  canopyGroup.rotation.x = 0.88;
  canopyGroup.rotation.z = 0.18;

  const outerRim = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.96, 0.05, 16), canopyPinkMat);
  const midTurquoise = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.065, 16), turquoiseMat);
  midTurquoise.position.y = 0.015;
  const innerViolet = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.48, 0.08, 14), orchidVioletMat);
  innerViolet.position.y = 0.028;
  const mysticCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.1, 12), azureGlowMat);
  mysticCenter.position.y = 0.04;

  // Golden floral spokes on canopy
  for (let s = 0; s < 6; s++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.095, 1.78), goldMat);
    spoke.rotation.y = (s * Math.PI) / 6;
    spoke.position.y = 0.04;
    canopyGroup.add(spoke);
  }

  // Hanging jade diamond tassels on umbrella edge
  [-0.55, 0.55].forEach((tx) => {
    const tassel = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), turquoiseMat);
    tassel.scale.set(0.7, 1.35, 0.7);
    tassel.position.set(tx, -0.16, 0.76);
    canopyGroup.add(tassel);
  });

  canopyGroup.add(outerRim, midTurquoise, innerViolet, mysticCenter);
  weaponGroup.add(staffHandle, staffPommel, canopyGroup);

  // 6. Orbiting Jade Blossom Mystic Ring & Petals
  const orbitalGroup = new THREE.Group();
  orbitalGroup.position.set(0, 1.28, 0);
  const auraRing = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.022, 6, 28), turquoiseMat);
  auraRing.rotation.x = Math.PI / 2.25;
  orbitalGroup.add(auraRing);
  for (let m = 0; m < 3; m++) {
    const ang = (m * Math.PI * 2) / 3;
    const petalGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), canopyPinkMat);
    petalGem.position.set(Math.cos(ang) * 0.66, 0.08, Math.sin(ang) * 0.66);
    orbitalGroup.add(petalGem);
  }
  bodyPivot.add(orbitalGroup);

  return { leftLeg, rightLeg, leftArm, rightArm, weaponGroup, orbitalGroup };
}

function buildEudoraBody(
  bodyPivot: THREE.Group,
  electricCyanGlowMat: THREE.MeshStandardMaterial
): {
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  weaponGroup: THREE.Object3D;
  orbitalGroup: THREE.Group;
} {
  bodyPivot.scale.setScalar(1.0);

  const fairSkinMat = new THREE.MeshStandardMaterial({
    color: 0xf8d7c5,
    roughness: 0.56,
    metalness: 0.04,
  });
  const emeraldMat = new THREE.MeshStandardMaterial({
    color: 0x059669,
    emissive: 0x064e3b,
    emissiveIntensity: 0.35,
    roughness: 0.32,
    metalness: 0.38,
  });
  const darkEmeraldBlackMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.45,
    metalness: 0.25,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd9a041,
    roughness: 0.22,
    metalness: 0.85,
  });
  const blondeHairMat = new THREE.MeshStandardMaterial({
    color: 0xf4cb6a,
    roughness: 0.46,
    metalness: 0.12,
  });
  const violetLightningMat = new THREE.MeshStandardMaterial({
    color: 0x8b5cf6,
    emissive: 0x6d28d9,
    emissiveIntensity: 0.95,
    roughness: 0.18,
    metalness: 0.3,
  });

  // 1. Sleek Obsidian-Black Thigh-High Boots with Electric Turquoise Piping & Gold Trim
  const thighGeo = new THREE.CapsuleGeometry(0.118, 0.3, 4, 8);
  const bootGeo = new THREE.CylinderGeometry(0.115, 0.085, 0.48, 8);
  const footGeo = new THREE.BoxGeometry(0.165, 0.095, 0.3);

  const makeLeg = (xPos: number) => {
    const leg = new THREE.Group();
    leg.position.set(xPos, 0.88, 0);

    const thigh = new THREE.Mesh(thighGeo, darkEmeraldBlackMat);
    thigh.position.y = -0.18;
    thigh.castShadow = true;

    const boot = new THREE.Mesh(bootGeo, darkEmeraldBlackMat);
    boot.position.y = -0.55;
    boot.castShadow = true;

    const kneePiping = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.36, 0.06), electricCyanGlowMat);
    kneePiping.position.set(0, -0.42, 0.1);
    const goldAnkle = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.1, 0.065, 8), goldMat);
    goldAnkle.position.y = -0.74;

    const foot = new THREE.Mesh(footGeo, darkEmeraldBlackMat);
    foot.position.set(0, -0.82, 0.05);

    leg.add(thigh, boot, kneePiping, goldAnkle, foot);
    bodyPivot.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(-0.16);
  const rightLeg = makeLeg(0.16);

  // 2. Emerald-Black Fitted Bodice, Golden Sweetheart Trim, Chest Crystal & Asymmetric Long Skirt Wings
  const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.195, 0.78, 8), darkEmeraldBlackMat);
  bodice.position.y = 1.36;
  bodice.castShadow = true;
  bodyPivot.add(bodice);

  const emeraldFront = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.56, 0.08), emeraldMat);
  emeraldFront.position.set(0, 1.34, 0.18);
  const goldNeckTrim = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.065, 0.09), goldMat);
  goldNeckTrim.position.set(0, 1.56, 0.2);
  const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), electricCyanGlowMat);
  chestGem.position.set(0, 1.48, 0.24);
  const waistGold = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.225, 0.09, 10), goldMat);
  waistGold.position.y = 1.04;
  bodyPivot.add(emeraldFront, goldNeckTrim, chestGem, waistGold);

  // Long Flowing Asymmetric Split Emerald-and-Black Skirt Panels with Gold Borders
  const makeSkirtPanel = (side: -1 | 1) => {
    const pGroup = new THREE.Group();
    pGroup.position.set(side * 0.28, 0.72, -0.06);
    pGroup.rotation.set(0.12, side * 0.24, side * 0.18);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.88, 0.05), emeraldMat);
    const panelDark = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.92, 0.04), darkEmeraldBlackMat);
    panelDark.position.set(side * 0.04, -0.04, -0.02);
    const goldEdge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.82, 0.065), goldMat);
    goldEdge.position.set(-side * 0.12, 0.04, 0.01);
    pGroup.add(panel, panelDark, goldEdge);
    return pGroup;
  };
  bodyPivot.add(makeSkirtPanel(-1), makeSkirtPanel(1));

  // 3. Giant Symmetrical Curved Turquoise-Gold Crescent Energy Crown Wings Behind Shoulders/Head
  const makeEnergyWing = (side: -1 | 1) => {
    const wGroup = new THREE.Group();
    wGroup.position.set(side * 0.34, 1.68, -0.18);

    const lowerArc = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.06), goldMat);
    lowerArc.position.set(side * 0.16, 0.34, 0);
    lowerArc.rotation.z = side * -0.45;

    const midBlade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.88, 0.05), electricCyanGlowMat);
    midBlade.position.set(side * 0.24, 0.62, -0.02);
    midBlade.rotation.z = side * -0.18;

    const topCrescent = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.68, 4), electricCyanGlowMat);
    topCrescent.scale.set(1.0, 1.0, 0.25);
    topCrescent.position.set(side * 0.14, 1.18, -0.02);
    topCrescent.rotation.z = side * 0.35;

    const sideSpike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.42, 4), electricCyanGlowMat);
    sideSpike.position.set(side * 0.42, 0.25, 0);
    sideSpike.rotation.z = side * -1.15;

    wGroup.add(lowerArc, midBlade, topCrescent, sideSpike);
    return wGroup;
  };
  bodyPivot.add(makeEnergyWing(-1), makeEnergyWing(1));

  // 4. Sculpted Face, Electric Blue Eyes, Golden-Blonde Wavy Bob & Turquoise Crown Spikes
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.0, 0);
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.235, 12, 10), fairSkinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  const eyeGeo = new THREE.BoxGeometry(0.052, 0.028, 0.04);
  const eyeL = new THREE.Mesh(eyeGeo, electricCyanGlowMat);
  eyeL.position.set(-0.078, 0.02, 0.215);
  const eyeR = new THREE.Mesh(eyeGeo, electricCyanGlowMat);
  eyeR.position.set(0.078, 0.02, 0.215);
  headGroup.add(eyeL, eyeR);

  // Golden-blonde wavy shoulder-length hair + side-swept bangs
  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
    blondeHairMat
  );
  hairCrown.position.y = 0.03;
  const sideBangL = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.28, 5), blondeHairMat);
  sideBangL.position.set(-0.14, 0.14, 0.18);
  sideBangL.rotation.set(0.5, 0, 0.38);
  const sideBangR = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.28, 5), blondeHairMat);
  sideBangR.position.set(0.14, 0.14, 0.18);
  sideBangR.rotation.set(0.5, 0, -0.38);
  const hairBobBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.18), blondeHairMat);
  hairBobBack.position.set(0, -0.04, -0.16);

  // Twin turquoise crystal crown points framing hair
  const crownSpikeL = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.26, 4), electricCyanGlowMat);
  crownSpikeL.position.set(-0.15, 0.32, 0.04);
  crownSpikeL.rotation.z = 0.22;
  const crownSpikeR = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.26, 4), electricCyanGlowMat);
  crownSpikeR.position.set(0.15, 0.32, 0.04);
  crownSpikeR.rotation.z = -0.22;

  headGroup.add(hairCrown, sideBangL, sideBangR, hairBobBack, crownSpikeL, crownSpikeR);
  bodyPivot.add(headGroup);

  // 5. Long Black-Emerald Gloves with Gold Trim & Lightning Energy Orbs
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.35, 1.56, 0);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.24, 4, 8), darkEmeraldBlackMat);
    upper.position.y = -0.17;
    const sleeveFlare = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 6), emeraldMat);
    sleeveFlare.position.y = -0.36;
    const cuffGold = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.055, 8), goldMat);
    cuffGold.position.y = -0.45;
    const gloveHand = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), darkEmeraldBlackMat);
    gloveHand.position.y = -0.55;

    arm.add(upper, sleeveFlare, cuffGold, gloveHand);
    bodyPivot.add(arm);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Turquoise electric sparks in left hand
  const leftSpark = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), electricCyanGlowMat);
  leftSpark.position.set(0, -0.58, 0.12);
  leftArm.add(leftSpark);

  // 6. Glowing Violet-Blue Ball Lightning Orb Cradled in Right Hand (weaponGroup)
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.58, 0.16);
  const orbCore = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), violetLightningMat);
  const orbArc = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 6, 18), electricCyanGlowMat);
  orbArc.rotation.x = Math.PI / 3;
  weaponGroup.add(orbCore, orbArc);
  rightArm.add(weaponGroup);

  // 7. Orbiting Lightning Shards Halo Around Eudora
  const orbitalGroup = new THREE.Group();
  orbitalGroup.position.set(0, 1.32, 0);
  const lightningRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.02, 6, 28), electricCyanGlowMat);
  lightningRing.rotation.x = Math.PI / 2.25;
  orbitalGroup.add(lightningRing);
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    const shard = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.055, 0),
      i % 2 === 0 ? violetLightningMat : electricCyanGlowMat
    );
    shard.position.set(Math.cos(ang) * 0.68, Math.sin(i * 1.4) * 0.1, Math.sin(ang) * 0.68);
    orbitalGroup.add(shard);
  }
  bodyPivot.add(orbitalGroup);

  return { leftLeg, rightLeg, leftArm, rightArm, weaponGroup, orbitalGroup };
}

function buildMiyaBody(
  bodyPivot: THREE.Group,
  moonlightGlowMat: THREE.MeshStandardMaterial
): {
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  weaponGroup: THREE.Object3D;
  orbitalGroup: THREE.Group;
} {
  bodyPivot.scale.setScalar(0.99);

  const fairSkinMat = new THREE.MeshStandardMaterial({
    color: 0xf7d7c5,
    roughness: 0.56,
    metalness: 0.04,
  });
  const royalBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.4,
    metalness: 0.25,
  });
  const navyLeggingMat = new THREE.MeshStandardMaterial({
    color: 0x172554,
    roughness: 0.52,
    metalness: 0.18,
  });
  const silverArmorMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.24,
    metalness: 0.82,
  });
  const darkSilverBowMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.28,
    metalness: 0.78,
  });
  const leatherBrownMat = new THREE.MeshStandardMaterial({
    color: 0x5c2b14,
    roughness: 0.65,
    metalness: 0.12,
  });
  const silverHairMat = new THREE.MeshStandardMaterial({
    color: 0xe6eef8,
    roughness: 0.42,
    metalness: 0.16,
  });
  const cyanCrestMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x0891b2,
    emissiveIntensity: 0.65,
    roughness: 0.2,
    metalness: 0.35,
  });
  const chestGemMagentaMat = new THREE.MeshStandardMaterial({
    color: 0xe879f9,
    emissive: 0xa855f7,
    emissiveIntensity: 0.75,
    roughness: 0.18,
    metalness: 0.3,
  });

  // 1. Navy Combat Leggings with Cyan Trim & Tall Dark-Brown Silver-Armored Archer Boots
  const thighGeo = new THREE.CapsuleGeometry(0.118, 0.3, 4, 8);
  const bootGeo = new THREE.CylinderGeometry(0.112, 0.084, 0.46, 8);
  const footGeo = new THREE.BoxGeometry(0.165, 0.095, 0.3);

  const makeLeg = (xPos: number) => {
    const leg = new THREE.Group();
    leg.position.set(xPos, 0.88, 0);

    const thigh = new THREE.Mesh(thighGeo, navyLeggingMat);
    thigh.position.y = -0.18;
    thigh.castShadow = true;

    const legCyanStripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.36, 0.08), cyanCrestMat);
    legCyanStripe.position.set(xPos > 0 ? 0.1 : -0.1, -0.2, 0.02);

    const boot = new THREE.Mesh(bootGeo, leatherBrownMat);
    boot.position.y = -0.55;
    boot.castShadow = true;

    const shinSilver = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 4), silverArmorMat);
    shinSilver.position.set(0, -0.45, 0.09);
    shinSilver.rotation.x = 0.12;

    const foot = new THREE.Mesh(footGeo, leatherBrownMat);
    foot.position.set(0, -0.82, 0.05);
    const toeSilver = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.14, 4), silverArmorMat);
    toeSilver.rotation.x = Math.PI / 2;
    toeSilver.position.set(0, -0.82, 0.21);

    leg.add(thigh, legCyanStripe, boot, shinSilver, foot, toeSilver);
    bodyPivot.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(-0.165);
  const rightLeg = makeLeg(0.165);

  // 2. Fair Waist Midriff, Royal-Blue Cropped Elven Vest, Shoulder Capelet & Flowing Cyan-Trimmed Tails
  const waistMidriff = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.19, 0.24, 8), fairSkinMat);
  waistMidriff.position.y = 1.18;
  bodyPivot.add(waistMidriff);

  const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.205, 0.44, 8), royalBlueMat);
  vest.position.y = 1.48;
  vest.castShadow = true;
  const vestTrim = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.055, 0.24), silverArmorMat);
  vestTrim.position.set(0, 1.29, 0.04);
  const chestBrooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), chestGemMagentaMat);
  chestBrooch.position.set(0, 1.56, 0.23);
  bodyPivot.add(vest, vestTrim, chestBrooch);

  // Royal-blue shoulder capelet + flared collar
  const capelet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.42, 0.26, 10, 1, true, Math.PI * 0.25, Math.PI * 1.5),
    royalBlueMat
  );
  capelet.position.set(0, 1.62, -0.02);
  capelet.rotation.y = Math.PI * 0.5;
  const collarL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.2), royalBlueMat);
  collarL.position.set(-0.2, 1.78, -0.02);
  collarL.rotation.z = 0.35;
  const collarR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.2), royalBlueMat);
  collarR.position.set(0.2, 1.78, -0.02);
  collarR.rotation.z = -0.35;
  bodyPivot.add(capelet, collarL, collarR);

  // Brown Leather Belt, Silver Buckle & Cyan Hip Feather Ornaments
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.225, 0.11, 10), leatherBrownMat);
  belt.position.y = 1.03;
  belt.rotation.z = 0.08;
  const beltBuckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), silverArmorMat);
  beltBuckle.scale.set(1.1, 0.75, 0.5);
  beltBuckle.position.set(0, 1.03, 0.22);
  bodyPivot.add(belt, beltBuckle);

  [-0.22, -0.15].forEach((fx, idx) => {
    const feather = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.24, 4), cyanCrestMat);
    feather.rotation.x = Math.PI - 0.18;
    feather.position.set(fx, 0.86 - idx * 0.04, 0.16);
    bodyPivot.add(feather);
  });

  // Flowing Split Rear Navy & Luminous Cyan-Edged Archer Coat Tails
  const makeCoatTail = (side: -1 | 1) => {
    const tGroup = new THREE.Group();
    tGroup.position.set(side * 0.24, 0.72, -0.22);
    tGroup.rotation.set(0.22, side * 0.24, side * 0.22);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.88, 0.045), navyLeggingMat);
    const cyanBorder = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.055), cyanCrestMat);
    cyanBorder.position.y = -0.42;
    tGroup.add(tail, cyanBorder);
    return tGroup;
  };
  bodyPivot.add(makeCoatTail(-1), makeCoatTail(1));

  // 3. Elven Head, Pointed Elf Ears, Circlet, Silvery High Ponytail & 3-Petal Cyan Crest
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.98, 0);
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 10), fairSkinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Pointed Long Elf Ears
  const earGeo = new THREE.ConeGeometry(0.052, 0.26, 4);
  const earL = new THREE.Mesh(earGeo, fairSkinMat);
  earL.position.set(-0.27, 0.04, 0.02);
  earL.rotation.z = 1.25;
  const earR = new THREE.Mesh(earGeo, fairSkinMat);
  earR.position.set(0.27, 0.04, 0.02);
  earR.rotation.z = -1.25;
  headGroup.add(earL, earR);

  const eyeGeo = new THREE.BoxGeometry(0.05, 0.026, 0.04);
  const eyeL = new THREE.Mesh(eyeGeo, moonlightGlowMat);
  eyeL.position.set(-0.075, 0.015, 0.21);
  const eyeR = new THREE.Mesh(eyeGeo, moonlightGlowMat);
  eyeR.position.set(0.075, 0.015, 0.21);
  headGroup.add(eyeL, eyeR);

  // Silvery-White Hair, Side Bangs, Silver Circlet & Long Flowing High Ponytail
  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.255, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
    silverHairMat
  );
  hairCrown.position.y = 0.03;
  const sideSweptBang = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 5), silverHairMat);
  sideSweptBang.position.set(-0.1, 0.06, 0.2);
  sideSweptBang.rotation.set(0.4, 0, 0.25);
  const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 6, 20), silverArmorMat);
  circlet.rotation.x = Math.PI / 2.2;
  circlet.position.set(0, 0.14, 0.02);

  // High Voluminous Silvery Ponytail
  const ponytailUpper = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.45, 7), silverHairMat);
  ponytailUpper.position.set(0, 0.36, -0.14);
  ponytailUpper.rotation.x = -0.35;
  const ponytailTrail = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.72, 0.12), silverHairMat);
  ponytailTrail.position.set(0, -0.18, -0.24);
  ponytailTrail.rotation.x = 0.16;

  // Iconic 3-Petal Turquoise Hair Crown Crest
  [-0.1, 0, 0.1].forEach((px, idx) => {
    const crestPetal = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 4), cyanCrestMat);
    crestPetal.position.set(px, 0.32 + (idx === 1 ? 0.04 : 0), 0.06);
    crestPetal.rotation.z = -px * 4.5;
    headGroup.add(crestPetal);
  });

  headGroup.add(hairCrown, sideSweptBang, circlet, ponytailUpper, ponytailTrail);
  bodyPivot.add(headGroup);

  // 4. Arms: Silver Elven Bracers, Dark-Brown Gloves & Spare Moonlight Arrow
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.35, 1.56, 0);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.24, 4, 8), fairSkinMat);
    upper.position.y = -0.17;
    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.24, 8), silverArmorMat);
    bracer.position.y = -0.38;
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), leatherBrownMat);
    glove.position.y = -0.54;

    arm.add(upper, bracer, glove);
    bodyPivot.add(arm);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Glowing Moonlight Arrow held in Left Hand
  const arrowShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.92, 6), silverArmorMat);
  arrowShaft.rotation.x = Math.PI / 2;
  arrowShaft.position.set(0, -0.55, 0.24);
  const arrowTip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 4), moonlightGlowMat);
  arrowTip.rotation.x = Math.PI / 2;
  arrowTip.position.set(0, -0.55, 0.72);
  leftArm.add(arrowShaft, arrowTip);

  // 5. Iconic Crescent Moonlight Bow Held in Right Hand (weaponGroup)
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.54, 0.16);
  rightArm.add(weaponGroup);

  const bowArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.052, 8, 22, Math.PI * 1.08),
    darkSilverBowMat
  );
  bowArc.rotation.z = -Math.PI * 0.54;
  bowArc.position.z = 0.08;

  const bowCoreCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), cyanCrestMat);
  bowCoreCrystal.position.set(0, 0, 0.14);

  // Glowing ice-blue crystal prongs at upper & lower bow limbs
  const limbTipTop = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.26, 4), cyanCrestMat);
  limbTipTop.position.set(0, 0.68, -0.02);
  limbTipTop.rotation.x = -0.35;
  const limbTipBot = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.26, 4), cyanCrestMat);
  limbTipBot.position.set(0, -0.68, -0.02);
  limbTipBot.rotation.x = Math.PI + 0.35;

  // Luminous silver-blue bowstring & nocked energy arrow
  const bowString = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.32, 6), moonlightGlowMat);
  bowString.position.set(0, 0, -0.05);
  const nockedArrow = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.85, 6), moonlightGlowMat);
  nockedArrow.rotation.x = Math.PI / 2;
  nockedArrow.position.set(0, 0, 0.38);

  weaponGroup.add(bowArc, bowCoreCrystal, limbTipTop, limbTipBot, bowString, nockedArrow);

  // 6. Moon Blessing Orbiting Silvery-Cyan Crescent Ring
  const orbitalGroup = new THREE.Group();
  orbitalGroup.position.set(0, 1.28, 0);
  const moonRing = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.02, 6, 26), moonlightGlowMat);
  moonRing.rotation.x = Math.PI / 2.3;
  orbitalGroup.add(moonRing);
  bodyPivot.add(orbitalGroup);

  return { leftLeg, rightLeg, leftArm, rightArm, weaponGroup, orbitalGroup };
}

function buildLaylaBody(bodyPivot: THREE.Group, glowMat: THREE.MeshStandardMaterial) {
  const fairSkinMat = new THREE.MeshStandardMaterial({ color: 0xf3d2be, roughness: 0.62 });
  const darkStockingMat = new THREE.MeshStandardMaterial({
    color: 0x1b1724,
    roughness: 0.55,
    metalness: 0.12,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.35,
    metalness: 0.16,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd9b35f,
    roughness: 0.28,
    metalness: 0.8,
  });
  const navyMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b4b,
    roughness: 0.52,
    metalness: 0.18,
  });
  const periwinkleMat = new THREE.MeshStandardMaterial({
    color: 0x7e83c8,
    roughness: 0.58,
  });
  const corsetBrownMat = new THREE.MeshStandardMaterial({
    color: 0x5c3622,
    roughness: 0.64,
    metalness: 0.14,
  });
  const blueGloveMat = new THREE.MeshStandardMaterial({
    color: 0x2b3ea8,
    roughness: 0.45,
    metalness: 0.2,
  });
  const mahoganyMat = new THREE.MeshStandardMaterial({
    color: 0x7c2d12,
    roughness: 0.48,
    metalness: 0.22,
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.25,
    metalness: 0.82,
  });
  const blondeHairMat = new THREE.MeshStandardMaterial({
    color: 0xe8bd7d,
    roughness: 0.48,
    metalness: 0.08,
  });
  const cyanEnergyMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.45,
    roughness: 0.18,
    metalness: 0.25,
  });

  // 1. Legs: Fair upper thighs, dark thigh-high stockings + garters, white & gold flared ankle boots
  const makeLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.18, 0.9, 0);

    const upperThigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.16, 4, 8), fairSkinMat);
    upperThigh.position.y = -0.09;
    const garterRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.118, 0.116, 0.055, 10),
      corsetBrownMat
    );
    garterRing.position.y = -0.18;
    const garterGold = new THREE.Mesh(
      new THREE.TorusGeometry(0.118, 0.014, 6, 14),
      goldMat
    );
    garterGold.rotation.x = Math.PI / 2;
    garterGold.position.y = -0.16;

    const stocking = new THREE.Mesh(
      new THREE.CylinderGeometry(0.112, 0.082, 0.44, 10),
      darkStockingMat
    );
    stocking.position.y = -0.4;

    const bootBody = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.09, 0.26, 10), whiteMat);
    bootBody.position.y = -0.71;
    const bootFlaredCuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.102, 0.11, 8),
      whiteMat
    );
    bootFlaredCuff.position.y = -0.58;
    const bootCuffGold = new THREE.Mesh(
      new THREE.TorusGeometry(0.138, 0.015, 6, 14),
      goldMat
    );
    bootCuffGold.rotation.x = Math.PI / 2;
    bootCuffGold.position.y = -0.53;

    const bootToe = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 0.24), goldMat);
    bootToe.position.set(0, -0.84, 0.06);

    leg.add(upperThigh, garterRing, garterGold, stocking, bootBody, bootFlaredCuff, bootCuffGold, bootToe);
    bodyPivot.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // 2. Torso: Navy pleated skirt + white hem, brown leather corset, periwinkle shirt + tie, white cropped gold-trimmed jacket
  const torso = new THREE.Group();
  torso.position.y = 1.24;

  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.41, 0.34, 14), navyMat);
  skirt.position.y = -0.22;
  const skirtWhiteHem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.39, 0.425, 0.055, 14),
    whiteMat
  );
  skirtWhiteHem.position.y = -0.37;

  const corset = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 0.25, 10), corsetBrownMat);
  corset.position.y = 0.04;
  [-0.04, 0.05].forEach((by) => {
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.032, 0.32), goldMat);
    buckle.position.set(0, by, 0.04);
    torso.add(buckle);
  });

  const blouse = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.21, 0.3, 10), periwinkleMat);
  blouse.position.y = 0.27;
  const necktie = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.24, 0.04), navyMat);
  necktie.position.set(0, 0.25, 0.21);

  // Open White & Gold Cropped Jacket with High Collar
  const jacketBack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 0.18), whiteMat);
  jacketBack.position.set(0, 0.29, -0.1);
  [-1, 1].forEach((side) => {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.3, 0.16), whiteMat);
    lapel.position.set(side * 0.2, 0.29, 0.12);
    const lapelGold = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.3, 0.17), goldMat);
    lapelGold.position.set(side * 0.13, 0.29, 0.13);

    const collarWing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.14), whiteMat);
    collarWing.position.set(side * 0.22, 0.47, -0.02);
    collarWing.rotation.z = -side * 0.35;

    const shoulderPad = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 6, 12), goldMat);
    shoulderPad.rotation.y = Math.PI / 2;
    shoulderPad.position.set(side * 0.34, 0.38, 0);
    torso.add(lapel, lapelGold, collarWing, shoulderPad);
  });

  torso.add(skirt, skirtWhiteHem, corset, blouse, necktie, jacketBack);
  bodyPivot.add(torso);

  // 3. Head, Cyan Goggles Headband & Iconic Knee-Length Golden-Blonde Twin-Tails
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.88, 0);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.225, 14, 12), fairSkinMat);
  head.scale.set(0.95, 1.05, 0.94);
  headGroup.add(head);

  const eyeGeo = new THREE.SphereGeometry(0.03, 8, 8);
  const eyeL = new THREE.Mesh(eyeGeo, cyanEnergyMat);
  eyeL.position.set(-0.072, 0.015, 0.2);
  const eyeR = new THREE.Mesh(eyeGeo, cyanEnergyMat);
  eyeR.position.set(0.072, 0.015, 0.2);
  headGroup.add(eyeL, eyeR);

  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.242, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
    blondeHairMat
  );
  hairCrown.position.y = 0.03;
  const frontBangL = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 5), blondeHairMat);
  frontBangL.position.set(-0.1, 0.05, 0.19);
  frontBangL.rotation.set(0.35, 0, 0.28);
  const frontBangR = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 5), blondeHairMat);
  frontBangR.position.set(0.1, 0.05, 0.19);
  frontBangR.rotation.set(0.35, 0, -0.28);

  // Gold Headband + Dual Glowing Cyan Tech Goggles
  const headband = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.024, 6, 20), goldMat);
  headband.rotation.x = Math.PI / 2.2;
  headband.position.set(0, 0.14, 0.01);
  [-0.085, 0.085].forEach((gx) => {
    const goggleFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.04, 10), goldMat);
    goggleFrame.rotation.x = Math.PI / 3;
    goggleFrame.position.set(gx, 0.23, 0.08);
    const goggleLens = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.045, 10), cyanEnergyMat);
    goggleLens.rotation.x = Math.PI / 3;
    goggleLens.position.set(gx, 0.23, 0.082);
    headGroup.add(goggleFrame, goggleLens);
  });

  // Twin-Tails: Long sweeping golden-blonde twin-tails extending down past the skirt to knee level
  [-1, 1].forEach((side) => {
    const tailKnot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), goldMat);
    tailKnot.position.set(side * 0.24, 0.22, -0.06);

    const upperTail = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.56, 8), blondeHairMat);
    upperTail.position.set(side * 0.42, 0.05, -0.14);
    upperTail.rotation.z = side * 0.45;
    upperTail.rotation.x = 0.15;

    const lowerTail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.05, 8), blondeHairMat);
    lowerTail.position.set(side * 0.46, -0.68, -0.22);
    lowerTail.rotation.z = side * 0.08;
    lowerTail.rotation.x = 0.08;

    const tailTipCurl = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 6), blondeHairMat);
    tailTipCurl.position.set(side * 0.54, -1.18, -0.2);
    tailTipCurl.rotation.z = -side * 0.55;

    headGroup.add(tailKnot, upperTail, lowerTail, tailTipCurl);
  });

  headGroup.add(hairCrown, frontBangL, frontBangR, headband);
  bodyPivot.add(headGroup);

  // 4. Arms: Navy & White Jacket Sleeves, Fair Forearms, Blue Combat Gloves
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.36, 1.56, 0);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.115, 0.22, 8), navyMat);
    sleeve.position.y = -0.1;
    const sleeveCuff = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.015, 6, 12), goldMat);
    sleeveCuff.rotation.x = Math.PI / 2;
    sleeveCuff.position.y = -0.2;

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.24, 4, 8), fairSkinMat);
    forearm.position.y = -0.34;
    const glove = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.076, 0.18, 8), blueGloveMat);
    glove.position.y = -0.5;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), blueGloveMat);
    hand.position.y = -0.58;

    arm.add(sleeve, sleeveCuff, forearm, glove, hand);
    bodyPivot.add(arm);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // 5. Iconic Giant Malefic Gun Held in Right Hand (weaponGroup)
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(-0.08, -0.54, 0.22);
  rightArm.add(weaponGroup);

  // Mahogany Wood & Gold Rear Rifle Stock
  const stockWood = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.72), mahoganyMat);
  stockWood.position.set(0, 0.02, -0.38);
  const stockGoldRim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.18), goldMat);
  stockGoldRim.position.set(0, 0.04, -0.74);
  const charmCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), cyanEnergyMat);
  charmCrystal.position.set(0, -0.14, -0.78);

  // Central Circular Gold Chamber + Glowing Cyan Energy Core + Silver Under-Claw
  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 8, 20), goldMat);
  coreRing.rotation.y = Math.PI / 2;
  coreRing.position.set(0, 0.05, 0.15);
  const energySphere = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10), cyanEnergyMat);
  energySphere.position.set(0, 0.05, 0.15);
  const silverClaw = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.032, 6, 12, Math.PI * 0.75),
    silverMat
  );
  silverClaw.rotation.y = Math.PI / 2;
  silverClaw.rotation.z = -Math.PI * 0.8;
  silverClaw.position.set(0, -0.02, 0.18);

  // White Futuristic Barrel Body + Cyan Crystal Emitter
  const barrelWhiteBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.52, 8), whiteMat);
  barrelWhiteBody.rotation.x = Math.PI / 2;
  barrelWhiteBody.position.set(0, 0.04, 0.56);
  const barrelCyanCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), cyanEnergyMat);
  barrelCyanCrystal.position.set(0, 0.04, 0.85);

  // Split Twin-Prong Elongated Gold Muzzle Blades with Glowing Cyan Nozzle
  const upperProng = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.11, 0.92), goldMat);
  upperProng.position.set(0, 0.11, 1.25);
  upperProng.rotation.x = 0.08;
  const lowerProng = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 0.78), goldMat);
  lowerProng.position.set(0, -0.11, 1.18);
  lowerProng.rotation.x = -0.12;
  const muzzleCore = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.36, 8), glowMat);
  muzzleCore.rotation.x = Math.PI / 2;
  muzzleCore.position.set(0, 0.01, 1.38);

  weaponGroup.add(
    stockWood,
    stockGoldRim,
    charmCrystal,
    coreRing,
    energySphere,
    silverClaw,
    barrelWhiteBody,
    barrelCyanCrystal,
    upperProng,
    lowerProng,
    muzzleCore
  );

  // 6. Malefic Targeting Reticle Orbital Ring
  const orbitalGroup = new THREE.Group();
  orbitalGroup.position.set(0, 1.25, 0);
  const reticleRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.02, 6, 26), cyanEnergyMat);
  reticleRing.rotation.x = Math.PI / 2.3;
  orbitalGroup.add(reticleRing);
  bodyPivot.add(orbitalGroup);

  return { leftLeg, rightLeg, leftArm, rightArm, weaponGroup, orbitalGroup };
}

function buildRafaelaBody(bodyPivot: THREE.Group, glowMat: THREE.MeshStandardMaterial) {
  const fairSkinMat = new THREE.MeshStandardMaterial({ color: 0xf3d2be, roughness: 0.62 });
  const pearlWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.34,
    metalness: 0.14,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd9a041,
    roughness: 0.25,
    metalness: 0.84,
  });
  const silverShaftMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.28,
    metalness: 0.72,
  });
  const blondeHairMat = new THREE.MeshStandardMaterial({
    color: 0xe5b978,
    roughness: 0.48,
    metalness: 0.08,
  });
  const cyanCrystalMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.45,
    roughness: 0.16,
    metalness: 0.24,
  });

  // 1. Legs: Fair slender legs with gold-strapped angelic shin sandals
  const makeLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.16, 0.9, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.108, 0.3, 4, 8), fairSkinMat);
    thigh.position.y = -0.18;
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.34, 4, 8), fairSkinMat);
    shin.position.y = -0.56;

    // Gold shin & ankle sandal straps
    [-0.42, -0.55, -0.68, -0.78].forEach((sy) => {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.012, 6, 12), goldMat);
      strap.rotation.x = Math.PI / 2;
      strap.position.y = sy;
      leg.add(strap);
    });
    const sandalSole = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.22), goldMat);
    sandalSole.position.set(0, -0.84, 0.04);

    leg.add(thigh, shin, sandalSole);
    bodyPivot.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // 2. Torso: Flowing white pleated dress + gold hem, golden waist corset, gold collar & cyan chest crystal
  const torso = new THREE.Group();
  torso.position.y = 1.24;

  const dressSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.46, 0.42, 14), pearlWhiteMat);
  dressSkirt.position.y = -0.22;
  const dressGoldHem = new THREE.Mesh(new THREE.TorusGeometry(0.458, 0.016, 6, 22), goldMat);
  dressGoldHem.rotation.x = Math.PI / 2;
  dressGoldHem.position.y = -0.42;

  const goldCorset = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.23, 0.24, 12), goldMat);
  goldCorset.position.y = 0.06;
  const whiteBodice = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.195, 0.28, 12), pearlWhiteMat);
  whiteBodice.position.y = 0.28;

  const collarBand = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 6, 16), goldMat);
  collarBand.rotation.x = Math.PI / 2.2;
  collarBand.position.set(0, 0.41, 0.04);

  const chestCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), cyanCrystalMat);
  chestCrystal.position.set(0, 0.34, 0.21);
  const chestGoldSetting = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.016, 6, 12), goldMat);
  chestGoldSetting.position.set(0, 0.34, 0.2);

  torso.add(dressSkirt, dressGoldHem, goldCorset, whiteBodice, collarBand, chestCrystal, chestGoldSetting);

  // 3. Large Symmetrical Dual-Tiered White & Gold Angel Wings
  [-1, 1].forEach((side) => {
    const wingGroup = new THREE.Group();
    wingGroup.position.set(side * 0.22, 0.32, -0.18);
    wingGroup.rotation.y = -side * 0.24;

    // White feathered outer wing tiers
    const whiteWingConfigs = [
      { x: 0.62, y: 0.56, len: 1.05, rotZ: -0.68 },
      { x: 0.58, y: 0.34, len: 0.92, rotZ: -0.92 },
      { x: 0.48, y: 0.12, len: 0.78, rotZ: -1.18 },
      { x: 0.36, y: -0.1, len: 0.64, rotZ: -1.48 },
    ];
    whiteWingConfigs.forEach((cfg) => {
      const feather = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, cfg.len, 6),
        pearlWhiteMat
      );
      feather.scale.set(1.0, 1.0, 0.28);
      feather.position.set(side * cfg.x, cfg.y, -0.04);
      feather.rotation.z = side * cfg.rotZ;
      wingGroup.add(feather);
    });

    // Golden metallic inner wing pinion blades
    const goldWingConfigs = [
      { x: 0.38, y: 0.34, len: 0.68, rotZ: -0.72 },
      { x: 0.36, y: 0.16, len: 0.58, rotZ: -1.04 },
      { x: 0.28, y: -0.02, len: 0.48, rotZ: -1.34 },
    ];
    goldWingConfigs.forEach((cfg) => {
      const goldPinion = new THREE.Mesh(new THREE.ConeGeometry(0.085, cfg.len, 5), goldMat);
      goldPinion.scale.set(1.0, 1.0, 0.3);
      goldPinion.position.set(side * cfg.x, cfg.y, 0.02);
      goldPinion.rotation.z = side * cfg.rotZ;
      wingGroup.add(goldPinion);
    });

    torso.add(wingGroup);
  });

  bodyPivot.add(torso);

  // 4. Head, Wavy Golden-Blonde Hair & Angelic Gold Circlet
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.88, 0);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.225, 14, 12), fairSkinMat);
  head.scale.set(0.95, 1.05, 0.94);
  headGroup.add(head);

  const eyeGeo = new THREE.SphereGeometry(0.028, 8, 8);
  const eyeL = new THREE.Mesh(eyeGeo, cyanCrystalMat);
  eyeL.position.set(-0.072, 0.015, 0.2);
  const eyeR = new THREE.Mesh(eyeGeo, cyanCrystalMat);
  eyeR.position.set(0.072, 0.015, 0.2);
  headGroup.add(eyeL, eyeR);

  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.244, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
    blondeHairMat
  );
  hairCrown.position.y = 0.03;
  const hairBackFlow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.72, 8), blondeHairMat);
  hairBackFlow.position.set(0, -0.22, -0.14);
  hairBackFlow.rotation.x = 0.14;
  [-1, 1].forEach((side) => {
    const sideLock = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 6), blondeHairMat);
    sideLock.position.set(side * 0.17, -0.1, 0.08);
    sideLock.rotation.z = side * 0.12;
    headGroup.add(sideLock);
  });

  const goldCirclet = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.022, 6, 20), goldMat);
  goldCirclet.rotation.x = Math.PI / 2.25;
  goldCirclet.position.set(0, 0.13, 0.02);
  const circletGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), cyanCrystalMat);
  circletGem.position.set(0, 0.16, 0.23);

  headGroup.add(hairCrown, hairBackFlow, goldCirclet, circletGem);
  bodyPivot.add(headGroup);

  // 5. Graceful Bare Arms with Gold Armbands & Gold Wrist Cuffs
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.33, 1.56, 0);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.24, 4, 8), fairSkinMat);
    upper.position.y = -0.16;
    const armBand = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.084, 0.08, 10), goldMat);
    armBand.position.y = -0.16;

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.22, 4, 8), fairSkinMat);
    forearm.position.y = -0.38;
    const wristCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.074, 0.07, 10), goldMat);
    wristCuff.position.y = -0.48;

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), fairSkinMat);
    hand.position.y = -0.55;

    arm.add(upper, armBand, forearm, wristCuff, hand);
    bodyPivot.add(arm);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // 6. Iconic Golden Crescent Holy Staff Held in Right Hand (weaponGroup)
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.55, 0.1);
  rightArm.add(weaponGroup);

  const staffShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.028, 1.85, 10),
    silverShaftMat
  );
  staffShaft.rotation.x = Math.PI / 2;
  staffShaft.position.set(0, 0, 0.35);

  const staffCollar = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), goldMat);
  staffCollar.position.set(0, 0, 1.05);

  // Dual Golden Crescent Wing Blades + Floating Glowing Cyan Holy Crystal
  const staffCrescent = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.042, 8, 18, Math.PI * 1.25),
    goldMat
  );
  staffCrescent.rotation.y = Math.PI / 2;
  staffCrescent.rotation.z = -Math.PI * 0.625;
  staffCrescent.position.set(0, 0, 1.28);

  const upperWingTip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.36, 5), goldMat);
  upperWingTip.position.set(0, 0.26, 1.38);
  upperWingTip.rotation.x = Math.PI / 3;
  const lowerWingTip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.32, 5), goldMat);
  lowerWingTip.position.set(0, -0.26, 1.38);
  lowerWingTip.rotation.x = (Math.PI * 2) / 3;

  const staffCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), cyanCrystalMat);
  staffCrystal.scale.set(0.85, 1.35, 0.85);
  staffCrystal.position.set(0, 0, 1.36);

  const holyOrbAura = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), glowMat);
  holyOrbAura.position.set(0, -0.55, 0.12);
  leftArm.add(holyOrbAura);

  weaponGroup.add(staffShaft, staffCollar, staffCrescent, upperWingTip, lowerWingTip, staffCrystal);

  // 7. Angelic Halo & Radiant Light Ring (orbitalGroup)
  const orbitalGroup = new THREE.Group();
  orbitalGroup.position.set(0, 2.26, 0);
  const angelHalo = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.022, 8, 24), goldMat);
  angelHalo.rotation.x = Math.PI / 2;
  const haloGlow = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.012, 6, 24), cyanCrystalMat);
  haloGlow.rotation.x = Math.PI / 2;
  orbitalGroup.add(angelHalo, haloGlow);
  bodyPivot.add(orbitalGroup);

  return { leftLeg, rightLeg, leftArm, rightArm, weaponGroup, orbitalGroup };
}

function buildEstesBody(bodyPivot: THREE.Group, glowMat: THREE.MeshStandardMaterial) {
  const fairSkinMat = new THREE.MeshStandardMaterial({ color: 0xf3d2be, roughness: 0.62 });
  const violetArmorMat = new THREE.MeshStandardMaterial({
    color: 0x3b2478,
    roughness: 0.42,
    metalness: 0.3,
  });
  const darkNavyLegMat = new THREE.MeshStandardMaterial({
    color: 0x17153b,
    roughness: 0.52,
    metalness: 0.22,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd9a041,
    roughness: 0.26,
    metalness: 0.84,
  });
  const silverHairMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.42,
    metalness: 0.14,
  });
  const parchmentMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0x78350f,
    emissiveIntensity: 0.18,
    roughness: 0.65,
  });
  const emeraldGemMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 1.45,
    roughness: 0.16,
    metalness: 0.24,
  });
  const moonGlowMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x7dd3fc,
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.2,
  });

  // 1. Legs: Dark indigo trousers with gold stripes & tall golden royal boots
  const makeLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.18, 0.9, 0);

    const trouser = new THREE.Mesh(new THREE.CapsuleGeometry(0.118, 0.34, 4, 8), darkNavyLegMat);
    trouser.position.y = -0.22;
    const goldStripe = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.38, 0.04), goldMat);
    goldStripe.position.set(side * 0.11, -0.22, 0.02);

    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.095, 0.42, 10), goldMat);
    boot.position.y = -0.62;
    const bootVioletTrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.132, 0.122, 0.1, 10),
      violetArmorMat
    );
    bootVioletTrim.position.y = -0.44;
    const bootTip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.24), goldMat);
    bootTip.position.set(0, -0.83, 0.06);

    leg.add(trouser, goldStripe, boot, bootVioletTrim, bootTip);
    bodyPivot.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // 2. Torso: Quilted gold tassets, violet-gold chest armor, emerald chest gem, high royal collar, cape & crescent moon halo
  const torso = new THREE.Group();
  torso.position.y = 1.24;

  // Quilted golden royal hip tassets
  [-1, 1].forEach((side) => {
    const tasset = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.28), goldMat);
    tasset.position.set(side * 0.22, -0.14, 0.02);
    tasset.rotation.z = -side * 0.22;
    const tassetTrim = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 0.29), violetArmorMat);
    tassetTrim.position.set(side * 0.18, -0.16, 0.02);
    tassetTrim.rotation.z = -side * 0.18;
    torso.add(tasset, tassetTrim);
  });

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.54, 10), violetArmorMat);
  chest.position.y = 0.2;
  const chestGoldV = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.3), goldMat);
  chestGoldV.position.set(0, 0.18, 0.04);
  chestGoldV.scale.set(0.7, 1, 0.88);
  const emeraldCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), emeraldGemMat);
  emeraldCrystal.position.set(0, 0.28, 0.22);

  // High Sculpted Violet & Gold Standing Royal Collar
  const highCollarBack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.24, 0.34, 12, 1, true, Math.PI * 0.3, Math.PI * 1.4),
    violetArmorMat
  );
  highCollarBack.position.set(0, 0.56, -0.02);
  highCollarBack.rotation.y = Math.PI;
  const collarGoldRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.024, 6, 18, Math.PI * 1.35),
    goldMat
  );
  collarGoldRim.rotation.x = Math.PI / 2;
  collarGoldRim.rotation.z = -Math.PI * 0.18;
  collarGoldRim.position.set(0, 0.72, -0.02);

  // Layered Golden Winged Shoulder Pauldrons
  [-1, 1].forEach((side) => {
    const pauldronBase = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.32, 6), violetArmorMat);
    pauldronBase.position.set(side * 0.4, 0.42, 0);
    pauldronBase.rotation.z = side * 1.05;
    const pauldronGold = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.38, 5), goldMat);
    pauldronGold.position.set(side * 0.44, 0.48, 0.02);
    pauldronGold.rotation.z = side * 0.85;
    torso.add(pauldronBase, pauldronGold);
  });

  // Billowing Royal Violet Cape
  const royalCape = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.32, 0.07), violetArmorMat);
  royalCape.position.set(0, -0.14, -0.26);
  royalCape.rotation.x = 0.16;

  // Iconic Giant Luminous Crescent Moon Halo behind upper back & head
  const crescentMoon = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.085, 8, 28, Math.PI * 1.42),
    moonGlowMat
  );
  crescentMoon.position.set(0.06, 0.78, -0.28);
  crescentMoon.rotation.z = -Math.PI * 0.25;

  torso.add(chest, chestGoldV, emeraldCrystal, highCollarBack, collarGoldRim, royalCape, crescentMoon);
  bodyPivot.add(torso);

  // 3. Head, Long Pointed Elf Ears & Silvery-White Flowing Hair
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.9, 0);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.225, 14, 12), fairSkinMat);
  head.scale.set(0.92, 1.06, 0.94);
  headGroup.add(head);

  const eyeGeo = new THREE.SphereGeometry(0.028, 8, 8);
  const eyeL = new THREE.Mesh(eyeGeo, emeraldGemMat);
  eyeL.position.set(-0.072, 0.015, 0.2);
  const eyeR = new THREE.Mesh(eyeGeo, emeraldGemMat);
  eyeR.position.set(0.072, 0.015, 0.2);
  headGroup.add(eyeL, eyeR);

  // Long Pointed Moon Elf Ears
  [-1, 1].forEach((side) => {
    const elfEar = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.22, 5), fairSkinMat);
    elfEar.position.set(side * 0.26, 0.02, -0.02);
    elfEar.rotation.z = -side * 1.25;
    elfEar.rotation.y = -side * 0.25;
    headGroup.add(elfEar);
  });

  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.242, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
    silverHairMat
  );
  hairCrown.position.y = 0.03;
  const hairBackFlow = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.65, 8), silverHairMat);
  hairBackFlow.position.set(0, -0.2, -0.14);
  hairBackFlow.rotation.x = 0.14;
  headGroup.add(hairCrown, hairBackFlow);
  bodyPivot.add(headGroup);

  // 4. Arms & Moon Elf Royal Regalia (Scroll of Scripture in Left Hand, Moon Feather Quill in Right)
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.36, 1.56, 0);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.36, 4, 8), violetArmorMat);
    sleeve.position.y = -0.22;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.084, 0.1, 8), goldMat);
    cuff.position.y = -0.42;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 8), fairSkinMat);
    hand.position.y = -0.52;

    arm.add(sleeve, cuff, hand);
    bodyPivot.add(arm);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Scripture of the Moon Elf Unfurled Golden Scroll in Left Hand
  const scrollRollerTop = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.52, 10), goldMat);
  scrollRollerTop.rotation.z = Math.PI / 2;
  scrollRollerTop.position.set(0, -0.48, 0.22);
  const scrollSheet = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.56, 0.03), parchmentMat);
  scrollSheet.position.set(0, -0.76, 0.26);
  scrollSheet.rotation.x = -0.35;
  const scrollAura = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), emeraldGemMat);
  scrollAura.position.set(0, -0.55, 0.36);
  leftArm.add(scrollRollerTop, scrollSheet, scrollAura);

  // Glowing Moon Feather Quill & Emerald Moonlight Focus in Right Hand (weaponGroup)
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.52, 0.14);
  rightArm.add(weaponGroup);

  const quillBlade = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.58, 5), moonGlowMat);
  quillBlade.scale.set(1.0, 1.0, 0.28);
  quillBlade.rotation.x = Math.PI / 2.2;
  quillBlade.position.set(0, 0.06, 0.26);
  const quillTip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 5), violetArmorMat);
  quillTip.scale.set(1.0, 1.0, 0.28);
  quillTip.rotation.x = Math.PI / 2.2;
  quillTip.position.set(0, 0.14, 0.52);
  const moonFocusOrb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), glowMat);
  moonFocusOrb.position.set(0, 0, 0.12);
  weaponGroup.add(quillBlade, quillTip, moonFocusOrb);

  // 5. Blessing of Moon Goddess Orbiting Emerald-Silver Ring
  const orbitalGroup = new THREE.Group();
  orbitalGroup.position.set(0, 1.28, 0);
  const blessingRing = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.022, 6, 26), emeraldGemMat);
  blessingRing.rotation.x = Math.PI / 2.3;
  orbitalGroup.add(blessingRing);
  bodyPivot.add(orbitalGroup);

  return { leftLeg, rightLeg, leftArm, rightArm, weaponGroup, orbitalGroup };
}

export function createMinionModel(
  team: TeamSide,
  minionType: 'melee' | 'ranged' | 'siege',
  shadowTex: THREE.Texture
): THREE.Group {
  const group = new THREE.Group();
  const color = team === 'blue' ? 0x2563eb : 0xdc2626;
  const trim = team === 'blue' ? 0x93c5fd : 0xfca5a5;

  const shadowSize = minionType === 'siege' ? 1.85 : 1.1;
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(shadowSize, shadowSize),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.35 });
  const trimMat = new THREE.MeshStandardMaterial({
    color: trim,
    emissive: trim,
    emissiveIntensity: 0.35,
    roughness: 0.3,
    metalness: 0.6,
  });

  if (minionType === 'siege') {
    // Wheeled Crystal Siege Catapult
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 1.35), bodyMat);
    chassis.position.y = 0.45;
    chassis.castShadow = true;
    group.add(chassis);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.1, 8), trimMat);
    barrel.rotation.x = Math.PI / 3;
    barrel.position.set(0, 0.9, 0.35);
    group.add(barrel);

    const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.14, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelOffsets: Array<[number, number]> = [
      [-0.55, 0.45],
      [0.55, 0.45],
      [-0.55, -0.45],
      [0.55, -0.45],
    ];
    wheelOffsets.forEach(([wx, wz]) => {
      const w = new THREE.Mesh(wheelGeo, trimMat);
      w.position.set(wx, 0.28, wz);
      group.add(w);
    });
    return group;
  }

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.72, 8), bodyMat);
  base.position.y = 0.42;
  base.castShadow = true;
  group.add(base);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), trimMat);
  head.position.y = 0.96;
  head.castShadow = true;
  group.add(head);

  if (minionType === 'ranged') {
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.38, 8), bodyMat);
    hat.position.y = 1.24;
    group.add(hat);
  } else {
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.5, 0.1), trimMat);
    shield.position.set(0, 0.55, 0.34);
    group.add(shield);
  }

  return group;
}

export function createTowerModel(team: TeamSide): {
  group: THREE.Group;
  crystal: THREE.Mesh;
  ring: THREE.Mesh;
  shieldDome: THREE.Mesh;
} {
  const group = new THREE.Group();
  const teamColor = team === 'blue' ? 0x0ea5e9 : 0xef4444;

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.75,
    metalness: 0.25,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: team === 'blue' ? 0x38bdf8 : 0xf87171,
    roughness: 0.25,
    metalness: 0.75,
  });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: teamColor,
    emissive: teamColor,
    emissiveIntensity: 1.1,
    roughness: 0.15,
    metalness: 0.4,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.5, 0.7, 8), stoneMat);
  plinth.position.y = 0.35;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const column = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.55, 4.4, 8), stoneMat);
  column.position.y = 2.9;
  column.castShadow = true;
  group.add(column);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.2, 0.65, 8), trimMat);
  collar.position.y = 5.1;
  group.add(collar);

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), crystalMat);
  crystal.position.y = 6.5;
  crystal.castShadow = true;
  group.add(crystal);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.1, 8, 24), trimMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 6.5;
  group.add(ring);

  const shieldDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.9, 18, 12),
    new THREE.MeshBasicMaterial({
      color: teamColor,
      transparent: true,
      opacity: 0.18,
      wireframe: true,
    })
  );
  shieldDome.position.y = 3.2;
  shieldDome.visible = false;
  group.add(shieldDome);

  return { group, crystal, ring, shieldDome };
}

export function createBaseModel(team: TeamSide): {
  group: THREE.Group;
  crystal: THREE.Mesh;
  ringA: THREE.Mesh;
  ringB: THREE.Mesh;
  shieldDome: THREE.Mesh;
} {
  const group = new THREE.Group();
  const teamColor = team === 'blue' ? 0x0284c7 : 0xdc2626;
  const glowColor = team === 'blue' ? 0x38bdf8 : 0xf87171;

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.55,
    metalness: 0.45,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: glowColor,
    roughness: 0.2,
    metalness: 0.85,
  });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: glowColor,
    emissive: teamColor,
    emissiveIntensity: 1.4,
    roughness: 0.1,
    metalness: 0.35,
  });

  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.4, 0.7, 8), baseMat);
  step1.position.y = 0.35;
  step1.receiveShadow = true;
  group.add(step1);

  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.8, 0.9, 8), trimMat);
  step2.position.y = 1.15;
  group.add(step2);

  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 3.6, 0.75), baseMat);
    pillar.position.set(Math.cos(angle) * 3.4, 2.2, Math.sin(angle) * 3.4);
    pillar.castShadow = true;
    group.add(pillar);
  }

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.75, 0), crystalMat);
  crystal.position.y = 4.6;
  crystal.castShadow = true;
  group.add(crystal);

  const ringA = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.12, 8, 32), trimMat);
  ringA.position.y = 4.6;
  ringA.rotation.x = Math.PI / 3;
  group.add(ringA);

  const ringB = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.09, 8, 32), trimMat);
  ringB.position.y = 4.6;
  ringB.rotation.y = Math.PI / 3;
  group.add(ringB);

  const shieldDome = new THREE.Mesh(
    new THREE.SphereGeometry(5.2, 20, 14),
    new THREE.MeshBasicMaterial({
      color: glowColor,
      transparent: true,
      opacity: 0.22,
      wireframe: true,
    })
  );
  shieldDome.position.y = 3.2;
  group.add(shieldDome);

  return { group, crystal, ringA, ringB, shieldDome };
}

export type JungleVisualKind = 'small' | 'blue-buff' | 'red-buff' | 'turtle' | 'lord';

export function createJungleMonsterModel(
  kind: JungleVisualKind,
  shadowTex: THREE.Texture,
  alliedTeam?: TeamSide
): THREE.Group {
  const group = new THREE.Group();
  const scale = kind === 'lord' ? 1.8 : kind === 'turtle' ? 1.45 : kind === 'small' ? 0.9 : 1.2;

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4 * scale, 2.4 * scale),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  let rockHex = 0x57534e;
  let coreHex = 0xf59e0b;
  if (kind === 'blue-buff') {
    rockHex = 0x1e3a8a;
    coreHex = 0x38bdf8;
  } else if (kind === 'red-buff') {
    rockHex = 0x7f1d1d;
    coreHex = 0xf97316;
  } else if (kind === 'turtle') {
    rockHex = 0x065f46;
    coreHex = 0x34d399;
  } else if (kind === 'lord') {
    rockHex = alliedTeam === 'blue' ? 0x1d4ed8 : alliedTeam === 'red' ? 0x991b1b : 0x3b0764;
    coreHex = alliedTeam === 'blue' ? 0x60a5fa : alliedTeam === 'red' ? 0xf87171 : 0xe879f9;
  }

  const bodyMat = new THREE.MeshStandardMaterial({
    color: rockHex,
    roughness: 0.65,
    metalness: 0.3,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: coreHex,
    emissive: coreHex,
    emissiveIntensity: 1.0,
    roughness: 0.2,
    metalness: 0.4,
  });

  if (kind === 'turtle') {
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(1.1 * scale, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      bodyMat
    );
    shell.position.y = 0.55;
    shell.castShadow = true;
    group.add(shell);

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42 * scale, 0), coreMat);
    gem.position.y = 1.6 * scale;
    group.add(gem);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.65 * scale, 0.5 * scale, 0.75 * scale), bodyMat);
    head.position.set(0, 0.7 * scale, 1.15 * scale);
    group.add(head);
    return group;
  }

  const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95 * scale, 0), bodyMat);
  torso.position.y = 1.25 * scale;
  torso.castShadow = true;
  group.add(torso);

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.45 * scale, 0), coreMat);
  core.position.set(0, 1.3 * scale, 0.7 * scale);
  group.add(core);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.75 * scale, 0.65 * scale, 0.7 * scale), bodyMat);
  head.position.set(0, 2.25 * scale, 0.1 * scale);
  head.castShadow = true;
  group.add(head);

  if (kind === 'lord') {
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.55 * scale, 0.8 * scale, 5), coreMat);
    crown.position.set(0, 2.9 * scale, 0.1 * scale);
    group.add(crown);
  }

  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.42 * scale, 1.2 * scale, 0.42 * scale), bodyMat);
  armL.position.set(-1.15 * scale, 1.15 * scale, 0);
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.42 * scale, 1.2 * scale, 0.42 * scale), bodyMat);
  armR.position.set(1.15 * scale, 1.15 * scale, 0);
  group.add(armL, armR);

  return group;
}

export function createAimIndicator(): {
  group: THREE.Group;
  rangeCircle: THREE.Mesh;
  arrowShaft: THREE.Mesh;
  targetCircle: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.visible = false;

  const rangeCircle = new THREE.Mesh(
    new THREE.RingGeometry(0.96, 1.0, 40),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );
  rangeCircle.rotation.x = -Math.PI / 2;
  rangeCircle.position.y = 0.08;
  group.add(rangeCircle);

  const arrowShaft = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 1.0),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    })
  );
  arrowShaft.rotation.x = -Math.PI / 2;
  arrowShaft.position.y = 0.1;
  group.add(arrowShaft);

  const targetCircle = new THREE.Mesh(
    new THREE.RingGeometry(0.65, 1.0, 28),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  targetCircle.rotation.x = -Math.PI / 2;
  targetCircle.position.y = 0.11;
  group.add(targetCircle);

  return { group, rangeCircle, arrowShaft, targetCircle };
}
