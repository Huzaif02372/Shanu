import * as THREE from 'three';
import { BossConfig, EnemyType, OutfitConfig, PropDef, WorldTheme } from './types';
import { TextureBundle } from './textures';

/**
 * Per-world shared geometry & material cache to drastically cut draw-call state
 * switches, GPU memory allocations, and GC churn on Android mobile devices.
 */
export interface SharedModelAssets {
  geometries: Set<THREE.BufferGeometry>;
  materials: Set<THREE.Material>;
  coinGeo: THREE.CylinderGeometry;
  coinHaloGeo: THREE.TorusGeometry;
  coinRimMat: THREE.MeshStandardMaterial;
  coinFaceMat: THREE.MeshStandardMaterial;
  coinHaloMat: THREE.MeshBasicMaterial;
  boxGeo: THREE.BoxGeometry;
  boxTrimGeo: THREE.BoxGeometry;
  boxActiveMat: THREE.MeshStandardMaterial;
  boxUsedMat: THREE.MeshStandardMaterial;
  boxUsedTrimMat: THREE.MeshStandardMaterial;
  boxTrimTopMat: THREE.MeshStandardMaterial;
  boxTrimBotMat: THREE.MeshStandardMaterial;
  orbGemGeo: THREE.OctahedronGeometry;
  orbBadgeGeo: THREE.PlaneGeometry;
  orbRingGeo: THREE.TorusGeometry;
  orbLogoMat: THREE.MeshBasicMaterial;
  orbMats: Record<'shield' | 'boost' | 'magnet' | 'superjump', { gem: THREE.MeshStandardMaterial; ring: THREE.MeshBasicMaterial }>;
  // Shared enemy geometries & materials
  cartBodyGeo: THREE.BoxGeometry;
  cartRimGeo: THREE.BoxGeometry;
  cartEyeGeo: THREE.SphereGeometry;
  cartPupilGeo: THREE.SphereGeometry;
  cartWheelGeo: THREE.CylinderGeometry;
  cartBodyMat: THREE.MeshStandardMaterial;
  cartRimMat: THREE.MeshStandardMaterial;
  botBaseGeo: THREE.CylinderGeometry;
  botDomeGeo: THREE.SphereGeometry;
  botVisorGeo: THREE.BoxGeometry;
  botAntGeo: THREE.CylinderGeometry;
  botTipGeo: THREE.SphereGeometry;
  botBaseMat: THREE.MeshStandardMaterial;
  botDomeMat: THREE.MeshStandardMaterial;
  botVisorMat: THREE.MeshStandardMaterial;
  botGoldMat: THREE.MeshStandardMaterial;
  botTipMat: THREE.MeshStandardMaterial;
  wispCoreGeo: THREE.OctahedronGeometry;
  wispRingGeo: THREE.TorusGeometry;
  wispEyeGeo: THREE.SphereGeometry;
  wispCoreMat: THREE.MeshStandardMaterial;
  wispRingMat: THREE.MeshStandardMaterial;
  whiteBasicMat: THREE.MeshBasicMaterial;
  darkBasicMat: THREE.MeshBasicMaterial;
  wheelDarkMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createSharedModelAssets(tex: TextureBundle): SharedModelAssets {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const g = <T extends THREE.BufferGeometry>(geo: T): T => {
    geometries.add(geo);
    return geo;
  };
  const m = <T extends THREE.Material>(mat: T): T => {
    materials.add(mat);
    return mat;
  };

  const coinGeo = g(new THREE.CylinderGeometry(0.54, 0.54, 0.16, 16));
  const coinHaloGeo = g(new THREE.TorusGeometry(0.64, 0.04, 6, 16));
  const coinRimMat = m(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      metalness: 0.9,
      roughness: 0.16,
      emissive: 0xd97706,
      emissiveIntensity: 0.55,
    }),
  );
  const coinFaceMat = m(
    new THREE.MeshStandardMaterial({
      map: tex.coinFace,
      metalness: 0.62,
      roughness: 0.2,
      emissive: 0x92400e,
      emissiveIntensity: 0.35,
    }),
  );
  const coinHaloMat = m(
    new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.68 }),
  );

  const boxGeo = g(new THREE.BoxGeometry(1.48, 1.48, 1.48));
  const boxTrimGeo = g(new THREE.BoxGeometry(1.56, 0.14, 1.56));
  const boxActiveMat = m(
    new THREE.MeshStandardMaterial({
      map: tex.mysteryBox,
      roughness: 0.22,
      metalness: 0.58,
      emissive: 0x0e7490,
      emissiveIntensity: 0.35,
    }),
  );
  const boxUsedMat = m(
    new THREE.MeshStandardMaterial({
      color: 0x263147,
      roughness: 0.72,
      metalness: 0.35,
      emissive: 0x0f172a,
      emissiveIntensity: 0.15,
    }),
  );
  const boxUsedTrimMat = m(
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.65,
      metalness: 0.45,
      emissive: 0x000000,
      emissiveIntensity: 0,
    }),
  );
  const boxTrimTopMat = m(
    new THREE.MeshStandardMaterial({
      color: 0x00e5ff,
      emissive: 0x00e5ff,
      emissiveIntensity: 0.6,
      roughness: 0.25,
      metalness: 0.7,
    }),
  );
  const boxTrimBotMat = m(
    new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0xa855f7,
      emissiveIntensity: 0.6,
      roughness: 0.25,
      metalness: 0.7,
    }),
  );

  const orbGemGeo = g(new THREE.OctahedronGeometry(0.46, 0));
  const orbBadgeGeo = g(new THREE.PlaneGeometry(0.42, 0.42));
  const orbRingGeo = g(new THREE.TorusGeometry(0.76, 0.075, 6, 18));
  const orbLogoMat = m(new THREE.MeshBasicMaterial({ map: tex.logo }));
  const makeOrbPair = (color: number) => ({
    gem: m(
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.65,
        roughness: 0.15,
        metalness: 0.5,
        transparent: true,
        opacity: 0.88,
      }),
    ),
    ring: m(new THREE.MeshBasicMaterial({ color })),
  });
  const orbMats = {
    shield: makeOrbPair(0x00e5ff),
    boost: makeOrbPair(0xc084fc),
    magnet: makeOrbPair(0xfbbf24),
    superjump: makeOrbPair(0x10b981),
  };

  const cartBodyGeo = g(new THREE.BoxGeometry(1.1, 0.78, 1.05));
  const cartRimGeo = g(new THREE.BoxGeometry(1.22, 0.16, 1.18));
  const cartEyeGeo = g(new THREE.SphereGeometry(0.15, 8, 6));
  const cartPupilGeo = g(new THREE.SphereGeometry(0.08, 6, 6));
  const cartWheelGeo = g(new THREE.CylinderGeometry(0.2, 0.2, 0.16, 8));
  const cartBodyMat = m(new THREE.MeshStandardMaterial({ color: 0x9333ea, roughness: 0.42, metalness: 0.15 }));
  const cartRimMat = m(new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.35, metalness: 0.2 }));

  const botBaseGeo = g(new THREE.CylinderGeometry(0.55, 0.62, 0.35, 12));
  const botDomeGeo = g(new THREE.SphereGeometry(0.54, 12, 10));
  const botVisorGeo = g(new THREE.BoxGeometry(0.76, 0.24, 0.26));
  const botAntGeo = g(new THREE.CylinderGeometry(0.05, 0.05, 0.38, 6));
  const botTipGeo = g(new THREE.SphereGeometry(0.12, 8, 6));
  const botBaseMat = m(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.55 }));
  const botDomeMat = m(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.3, metalness: 0.35 }));
  const botVisorMat = m(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, emissive: 0x38bdf8, emissiveIntensity: 0.35 }),
  );
  const botGoldMat = m(new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.25 }));
  const botTipMat = m(
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.5 }),
  );

  const wispCoreGeo = g(new THREE.OctahedronGeometry(0.58, 0));
  const wispRingGeo = g(new THREE.TorusGeometry(0.82, 0.08, 6, 16));
  const wispEyeGeo = g(new THREE.SphereGeometry(0.18, 8, 6));
  const wispCoreMat = m(
    new THREE.MeshStandardMaterial({
      color: 0x6366f1,
      roughness: 0.25,
      metalness: 0.45,
      emissive: 0x4338ca,
      emissiveIntensity: 0.45,
    }),
  );
  const wispRingMat = m(
    new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0891b2, emissiveIntensity: 0.55 }),
  );

  const whiteBasicMat = m(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const darkBasicMat = m(new THREE.MeshBasicMaterial({ color: 0x090b10 }));
  const wheelDarkMat = m(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 }));

  return {
    geometries,
    materials,
    coinGeo,
    coinHaloGeo,
    coinRimMat,
    coinFaceMat,
    coinHaloMat,
    boxGeo,
    boxTrimGeo,
    boxActiveMat,
    boxUsedMat,
    boxUsedTrimMat,
    boxTrimTopMat,
    boxTrimBotMat,
    orbGemGeo,
    orbBadgeGeo,
    orbRingGeo,
    orbLogoMat,
    orbMats,
    cartBodyGeo,
    cartRimGeo,
    cartEyeGeo,
    cartPupilGeo,
    cartWheelGeo,
    cartBodyMat,
    cartRimMat,
    botBaseGeo,
    botDomeGeo,
    botVisorGeo,
    botAntGeo,
    botTipGeo,
    botBaseMat,
    botDomeMat,
    botVisorMat,
    botGoldMat,
    botTipMat,
    wispCoreGeo,
    wispRingGeo,
    wispEyeGeo,
    wispCoreMat,
    wispRingMat,
    whiteBasicMat,
    darkBasicMat,
    wheelDarkMat,
    dispose: () => {
      geometries.forEach((geo) => geo.dispose());
      materials.forEach((mat) => mat.dispose());
    },
  };
}

/**
 * Helper to create a beveled glossy 3D Heart Shape matching the iconic heart silhouette
 * inspired by the uploaded reference mascot.
 */
function createHeartGeometry(scale = 0.24): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.55 * scale);
  s.bezierCurveTo(0.85 * scale, -0.05 * scale, 1.0 * scale, 0.72 * scale, 0.45 * scale, 0.85 * scale);
  s.bezierCurveTo(0.18 * scale, 0.92 * scale, 0.04 * scale, 0.72 * scale, 0, 0.56 * scale);
  s.bezierCurveTo(-0.04 * scale, 0.72 * scale, -0.18 * scale, 0.92 * scale, -0.45 * scale, 0.85 * scale);
  s.bezierCurveTo(-1.0 * scale, 0.72 * scale, -0.85 * scale, -0.05 * scale, 0, -0.55 * scale);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.22 * scale,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.09 * scale,
    bevelThickness: 0.1 * scale,
  });
  geo.center();
  return geo;
}

export interface HeroRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  eyeLidL: THREE.Mesh;
  eyeLidR: THREE.Mesh;
  shieldMesh: THREE.Mesh;
  heartBadge: THREE.Group;
  crownGroup: THREE.Group;
  applyOutfit: (outfit: OutfitConfig) => void;
  setFlash: (on: boolean) => void;
}

/**
 * Builds the original cute playable EarnOS mascot ("Hopper") as a mobile-optimized
 * composite THREE.Group with bottom-center pivot sitting flush at y = 0.
 */
export function buildHero(tex: TextureBundle, outfit: OutfitConfig): HeroRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({
    color: outfit.skinHex,
    roughness: 0.42,
    metalness: 0.02,
  });
  const lipMat = new THREE.MeshStandardMaterial({
    color: 0xd97d54,
    roughness: 0.36,
    metalness: 0.02,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: outfit.shirtHex,
    roughness: 0.58,
    metalness: 0.04,
  });
  const shortsMat = new THREE.MeshStandardMaterial({
    color: outfit.shortsHex,
    roughness: 0.65,
    metalness: 0.05,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: outfit.accentHex,
    roughness: 0.4,
    metalness: 0.1,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.32,
    metalness: 0.08,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.72,
    metalness: 0.08,
  });
  const glossyBlackMat = new THREE.MeshPhysicalMaterial({
    color: 0x0a0b0e,
    roughness: 0.12,
    metalness: 0.25,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const whiteEyeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.12,
    metalness: 0.05,
  });
  const pupilMat = new THREE.MeshStandardMaterial({
    color: 0x090b10,
    roughness: 0.1,
  });
  const logoBadgeMat = new THREE.MeshBasicMaterial({
    map: tex.logo,
  });

  // Legs + Sneakers (pivoted at hip height y = 0.56)
  const makeLeg = (side: -1 | 1): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.23, 0.56, 0);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.18, 4, 8), shortsMat);
    upper.position.y = -0.14;
    upper.castShadow = true;
    leg.add(upper);

    const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.14, 8), skinMat);
    ankle.position.y = -0.32;
    leg.add(ankle);

    // Chunky cartoon sneaker
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.175, 10, 8), shoeMat);
    shoe.scale.set(0.95, 0.65, 1.35);
    shoe.position.set(0, -0.44, 0.08);
    shoe.castShadow = true;
    leg.add(shoe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.44), soleMat);
    sole.position.set(0, -0.52, 0.08);
    leg.add(sole);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.055, 0.12), shirtMat);
    stripe.position.set(0, -0.44, 0.1);
    leg.add(stripe);

    return leg;
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);
  bodyPivot.add(legL, legR);

  // Torso (Sporty shirt)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.34, 6, 14), shirtMat);
  torso.scale.set(1.06, 1.0, 0.92);
  torso.position.y = 0.88;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Collar trim
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.065, 6, 14), accentMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.24;
  bodyPivot.add(collar);

  // Waist hem / shorts belt
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.42, 0.24, 14), shortsMat);
  belt.scale.set(1.04, 1, 0.9);
  belt.position.y = 0.59;
  belt.castShadow = true;
  bodyPivot.add(belt);

  // Glossy Black Heart Badge with EXACT white EarnOS logo mounted on the chest!
  const heartBadge = new THREE.Group();
  heartBadge.position.set(0, 0.92, 0.42);
  const heartGeo = createHeartGeometry(0.42);
  const heartMesh = new THREE.Mesh(heartGeo, glossyBlackMat);
  heartBadge.add(heartMesh);

  // Exact EarnOS logo plate nestled on the front of the glossy heart
  const logoPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), logoBadgeMat);
  logoPlane.position.set(0, 0.01, 0.11);
  heartBadge.add(logoPlane);
  bodyPivot.add(heartBadge);

  // Sleek backpack emblem with exact EarnOS logo on back
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.24), glossyBlackMat);
  pack.position.set(0, 0.94, -0.4);
  pack.castShadow = true;
  bodyPivot.add(pack);
  const backLogo = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), logoBadgeMat);
  backLogo.rotation.y = Math.PI;
  backLogo.position.set(0, 0.94, -0.525);
  bodyPivot.add(backLogo);

  // Arms + cheerful green hands
  const makeArm = (side: -1 | 1): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.48, 1.12, 0);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.28, 4, 8), shirtMat);
    sleeve.position.set(side * 0.08, -0.18, 0.05);
    sleeve.rotation.z = side * 0.26;
    sleeve.castShadow = true;
    arm.add(sleeve);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), skinMat);
    hand.position.set(side * 0.14, -0.4, 0.1);
    arm.add(hand);

    return arm;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);
  bodyPivot.add(armL, armR);

  // Head Group
  const head = new THREE.Group();
  head.position.set(0, 1.56, 0.02);
  bodyPivot.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.47, 16, 12), skinMat);
  cranium.scale.set(1.16, 0.84, 1.0);
  cranium.castShadow = true;
  head.add(cranium);

  // Wide smiling lips
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.072, 6, 14, Math.PI * 0.92), lipMat);
  smile.rotation.z = Math.PI * 1.04;
  smile.rotation.x = -0.35;
  smile.position.set(0, -0.06, 0.34);
  smile.scale.set(1.1, 0.62, 0.8);
  head.add(smile);

  // Cute rosy cheeks
  const cheekMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.7 });
  const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), cheekMat);
  cheekL.scale.set(1.2, 0.65, 0.4);
  cheekL.position.set(-0.34, -0.06, 0.36);
  const cheekR = cheekL.clone();
  cheekR.position.x = 0.34;
  head.add(cheekL, cheekR);

  // Twin raised cartoon eye domes
  const makeEye = (side: -1 | 1): THREE.Mesh => {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), skinMat);
    dome.position.set(side * 0.22, 0.34, 0.14);
    dome.castShadow = true;
    head.add(dome);

    const white = new THREE.Mesh(new THREE.SphereGeometry(0.165, 10, 8), whiteEyeMat);
    white.scale.set(1.0, 1.08, 0.75);
    white.position.set(side * 0.22, 0.34, 0.27);
    head.add(white);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), pupilMat);
    pupil.scale.set(0.95, 1.05, 0.55);
    pupil.position.set(side * 0.22, 0.34, 0.365);
    head.add(pupil);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), whiteEyeMat);
    glint.position.set(side * 0.25, 0.38, 0.4);
    head.add(glint);

    // Eyelid for smooth periodic blinking
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.175, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), skinMat);
    lid.position.set(side * 0.22, 0.34, 0.27);
    lid.rotation.x = -0.9; // Open position
    head.add(lid);
    return lid;
  };
  const eyeLidL = makeEye(-1);
  const eyeLidR = makeEye(1);

  // Optional Royal Champion Crown
  const crownGroup = new THREE.Group();
  crownGroup.position.set(0, 0.54, 0);
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2 });
  const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.16, 10), goldMat);
  crownGroup.add(crownBase);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 5), goldMat);
    spike.position.set(Math.cos(a) * 0.18, 0.14, Math.sin(a) * 0.18);
    crownGroup.add(spike);
  }
  crownGroup.visible = Boolean(outfit.hasCrown);
  head.add(crownGroup);

  // Translucent energy shield sphere (visible when any power-up is active)
  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.18, 14, 10),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    }),
  );
  shieldMesh.position.y = 1.02;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  const flashMeshes: THREE.Mesh[] = [torso, cranium];
  let savedEmissives: THREE.Color[] = flashMeshes.map((m) => (m.material as THREE.MeshStandardMaterial).emissive.clone());

  const applyOutfit = (next: OutfitConfig) => {
    skinMat.color.setHex(next.skinHex);
    shirtMat.color.setHex(next.shirtHex);
    shortsMat.color.setHex(next.shortsHex);
    accentMat.color.setHex(next.accentHex);
    crownGroup.visible = Boolean(next.hasCrown);
    savedEmissives = flashMeshes.map((m) => (m.material as THREE.MeshStandardMaterial).emissive.clone());
  };

  let flashActive = false;
  const setFlash = (on: boolean) => {
    if (on === flashActive) return;
    flashActive = on;
    for (let i = 0; i < flashMeshes.length; i++) {
      const mat = flashMeshes[i].material as THREE.MeshStandardMaterial;
      if (on) {
        mat.emissive.setHex(0xffffff);
        mat.emissiveIntensity = 0.45;
      } else {
        mat.emissive.copy(savedEmissives[i]);
        mat.emissiveIntensity = 0;
      }
    }
  };

  return {
    root,
    bodyPivot,
    head,
    armL,
    armR,
    legL,
    legR,
    eyeLidL,
    eyeLidR,
    shieldMesh,
    heartBadge,
    crownGroup,
    applyOutfit,
    setFlash,
  };
}

/**
 * Beveled golden EarnOS Coin displaying the exact unmodified logo on both faces.
 * Reuses shared geometries & materials (no castShadow for fast mobile rendering).
 */
export function buildCoin(assets: SharedModelAssets): THREE.Group {
  const g = new THREE.Group();
  const coin = new THREE.Mesh(assets.coinGeo, [
    assets.coinRimMat,
    assets.coinFaceMat,
    assets.coinFaceMat,
  ]);
  coin.rotation.x = Math.PI / 2;
  g.add(coin);

  const halo = new THREE.Mesh(assets.coinHaloGeo, assets.coinHaloMat);
  g.add(halo);
  return g;
}

/**
 * Futuristic Mystery Box with neon cyan/purple trim & exact EarnOS logo on all 4 vertical faces.
 */
export function buildMysteryBox(assets: SharedModelAssets): {
  group: THREE.Group;
  mesh: THREE.Mesh;
  trimTop: THREE.Mesh;
  trimBot: THREE.Mesh;
  usedMat: THREE.MeshStandardMaterial;
  usedTrimMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(assets.boxGeo, assets.boxActiveMat);
  mesh.receiveShadow = true;
  group.add(mesh);

  const trimTop = new THREE.Mesh(assets.boxTrimGeo, assets.boxTrimTopMat);
  trimTop.position.y = 0.72;
  const trimBot = new THREE.Mesh(assets.boxTrimGeo, assets.boxTrimBotMat);
  trimBot.position.y = -0.72;
  group.add(trimTop, trimBot);

  return {
    group,
    mesh,
    trimTop,
    trimBot,
    usedMat: assets.boxUsedMat,
    usedTrimMat: assets.boxUsedTrimMat,
  };
}

/**
 * EarnOS Spring Bounce Pad
 */
export function buildSpringPad(tex: TextureBundle): { group: THREE.Group; cap: THREE.Group } {
  const group = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.2, 0.26, 14),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.5 }),
  );
  base.position.y = 0.13;
  group.add(base);

  const coil = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.1, 6, 14),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.25 }),
  );
  coil.rotation.x = Math.PI / 2;
  coil.position.y = 0.34;
  group.add(coil);

  const cap = new THREE.Group();
  cap.position.y = 0.48;
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(1.0, 0.92, 0.22, 16),
    new THREE.MeshStandardMaterial({ color: 0x1692ff, roughness: 0.28, metalness: 0.22, emissive: 0x0284c7, emissiveIntensity: 0.25 }),
  );
  cap.add(pad);
  const logoDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 16),
    new THREE.MeshBasicMaterial({ map: tex.logo }),
  );
  logoDisc.rotation.x = -Math.PI / 2;
  logoDisc.position.y = 0.115;
  cap.add(logoDisc);
  group.add(cap);

  return { group, cap };
}

/**
 * EarnOS Checkpoint Flagpole
 */
export function buildCheckpoint(tex: TextureBundle): { group: THREE.Group; flag: THREE.Group; beacon: THREE.Mesh } {
  const group = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.7, 0.3, 12),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 }),
  );
  base.position.y = 0.15;
  group.add(base);

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.1, 4.2, 8),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.25 }),
  );
  pole.position.y = 2.25;
  group.add(pole);

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.25, metalness: 0.4, emissive: 0x000000 }),
  );
  beacon.position.y = 4.42;
  group.add(beacon);

  const flag = new THREE.Group();
  flag.position.set(0.08, 1.5, 0);
  const cloth = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.25, 0.08),
    new THREE.MeshStandardMaterial({ map: tex.logo, roughness: 0.4, metalness: 0.1 }),
  );
  cloth.position.x = 0.78;
  flag.add(cloth);
  group.add(flag);

  return { group, flag, beacon };
}

/**
 * Victory Portal Gate with rotating EarnOS rings
 */
export function buildVictoryPortal(tex: TextureBundle): { group: THREE.Group; ringA: THREE.Mesh; ringB: THREE.Mesh; core: THREE.Mesh } {
  const group = new THREE.Group();

  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(2.5, 2.85, 0.45, 18),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.55 }),
  );
  plinth.position.y = 0.22;
  group.add(plinth);

  const ringA = new THREE.Mesh(
    new THREE.TorusGeometry(2.1, 0.22, 8, 24),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2, emissive: 0xb45309, emissiveIntensity: 0.35 }),
  );
  ringA.position.y = 2.65;
  group.add(ringA);

  const ringB = new THREE.Mesh(
    new THREE.TorusGeometry(1.75, 0.12, 8, 22),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.5, roughness: 0.2, emissive: 0x0284c7, emissiveIntensity: 0.55 }),
  );
  ringB.position.y = 2.65;
  group.add(ringB);

  const core = new THREE.Mesh(
    new THREE.CircleGeometry(1.62, 20),
    new THREE.MeshBasicMaterial({ map: tex.logo, side: THREE.DoubleSide }),
  );
  core.position.y = 2.65;
  group.add(core);

  return { group, ringA, ringB, core };
}

/**
 * Floating futuristic EarnOS Power-Up Orb with spinning energy ring & exact logo medallion.
 */
export function buildPowerUpOrb(
  type: 'shield' | 'boost' | 'magnet' | 'superjump',
  assets: SharedModelAssets,
): { group: THREE.Group; ring: THREE.Mesh; gem: THREE.Mesh } {
  const group = new THREE.Group();
  const pair = assets.orbMats[type];

  const gem = new THREE.Mesh(assets.orbGemGeo, pair.gem);
  gem.scale.set(1, 1.25, 1);
  group.add(gem);

  const badgeF = new THREE.Mesh(assets.orbBadgeGeo, assets.orbLogoMat);
  badgeF.position.z = 0.5;
  const badgeB = new THREE.Mesh(assets.orbBadgeGeo, assets.orbLogoMat);
  badgeB.rotation.y = Math.PI;
  badgeB.position.z = -0.5;
  group.add(badgeF, badgeB);

  const ring = new THREE.Mesh(assets.orbRingGeo, pair.ring);
  ring.rotation.x = Math.PI / 3;
  group.add(ring);

  return { group, ring, gem };
}

/**
 * Original 3 enemy archetypes sharing geometries and materials across instances.
 */
export function buildEnemy(
  type: EnemyType,
  assets: SharedModelAssets,
): { group: THREE.Group; animPart: THREE.Object3D } {
  const group = new THREE.Group();

  if (type === 'cart') {
    const body = new THREE.Mesh(assets.cartBodyGeo, assets.cartBodyMat);
    body.position.y = 0.62;
    body.castShadow = true;
    group.add(body);

    const rim = new THREE.Mesh(assets.cartRimGeo, assets.cartRimMat);
    rim.position.y = 1.02;
    group.add(rim);

    for (const s of [-1, 1]) {
      const e = new THREE.Mesh(assets.cartEyeGeo, assets.whiteBasicMat);
      e.position.set(s * 0.26, 0.68, 0.54);
      const p = new THREE.Mesh(assets.cartPupilGeo, assets.darkBasicMat);
      p.position.set(s * 0.26, 0.66, 0.64);
      group.add(e, p);
    }

    for (const sx of [-0.42, 0.42]) {
      for (const sz of [-0.36, 0.36]) {
        const w = new THREE.Mesh(assets.cartWheelGeo, assets.wheelDarkMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(sx, 0.2, sz);
        group.add(w);
      }
    }
    return { group, animPart: body };
  }

  if (type === 'bot') {
    const base = new THREE.Mesh(assets.botBaseGeo, assets.botBaseMat);
    base.position.y = 0.18;
    group.add(base);

    const dome = new THREE.Mesh(assets.botDomeGeo, assets.botDomeMat);
    dome.position.y = 0.65;
    dome.castShadow = true;
    group.add(dome);

    const visor = new THREE.Mesh(assets.botVisorGeo, assets.botVisorMat);
    visor.position.set(0, 0.68, 0.44);
    group.add(visor);

    const ant = new THREE.Mesh(assets.botAntGeo, assets.botGoldMat);
    ant.position.y = 1.24;
    const tip = new THREE.Mesh(assets.botTipGeo, assets.botTipMat);
    tip.position.y = 0.22;
    ant.add(tip);
    group.add(ant);

    return { group, animPart: ant };
  }

  // Wisp: floating drone hazard
  const core = new THREE.Mesh(assets.wispCoreGeo, assets.wispCoreMat);
  core.position.y = 0.7;
  core.castShadow = true;
  group.add(core);

  const ring = new THREE.Mesh(assets.wispRingGeo, assets.wispRingMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.7;
  group.add(ring);

  const eye = new THREE.Mesh(assets.wispEyeGeo, assets.whiteBasicMat);
  eye.position.set(0, 0.72, 0.52);
  group.add(eye);

  return { group, animPart: ring };
}

/**
 * Unique composite 3D Boss models for each of the 5 worlds!
 */
export function buildBoss(cfg: BossConfig, tex: TextureBundle): {
  group: THREE.Group;
  head: THREE.Object3D;
  stunStars: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: cfg.color,
    roughness: 0.34,
    metalness: 0.45,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: cfg.accentColor,
    roughness: 0.28,
    metalness: 0.65,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.55 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.7, 1.0, 14), darkMat);
  base.position.y = 0.5;
  base.castShadow = true;
  group.add(base);

  const torsoSize = cfg.type === 'overlord' ? 1.55 : 1.35;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(torsoSize * 2, torsoSize * 1.6, torsoSize * 1.6), bodyMat);
  torso.position.y = 1.9;
  torso.castShadow = true;
  group.add(torso);

  for (const s of [-1, 1]) {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), accentMat);
    shoulder.position.set(s * (torsoSize + 0.35), 2.3, 0);
    shoulder.castShadow = true;
    group.add(shoulder);

    const fist = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.78, 0.9), darkMat);
    fist.position.set(s * (torsoSize + 0.55), 1.3, 0.35);
    fist.castShadow = true;
    group.add(fist);
  }

  const head = new THREE.Group();
  head.position.set(0, 3.25, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 10), bodyMat);
  skull.scale.set(1.1, 0.9, 1.0);
  skull.castShadow = true;
  head.add(skull);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.42, 0.4), darkMat);
  visor.position.set(0, 0.05, 0.78);
  head.add(visor);

  const eyeMat = new THREE.MeshBasicMaterial({ color: cfg.type === 'overlord' ? 0xfbbf24 : 0xff3b5c });
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.12), eyeMat);
    eye.position.set(s * 0.36, 0.05, 0.98);
    eye.rotation.z = s * -0.18;
    head.add(eye);
  }

  if (cfg.type === 'overlord' || cfg.type === 'golem') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.72, 5), accentMat);
      sp.position.set(Math.cos(a) * 0.62, 0.92, Math.sin(a) * 0.62);
      head.add(sp);
    }
  } else {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.14, 6, 18), accentMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.72;
    head.add(ring);
  }

  const crest = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: tex.logo }));
  crest.position.set(0, 1.9, torsoSize * 0.8 + 0.02);
  group.add(crest);

  group.add(head);

  const stunStars = new THREE.Group();
  stunStars.position.y = 4.65;
  const starMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const starGeo = new THREE.OctahedronGeometry(0.26, 0);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const star = new THREE.Mesh(starGeo, starMat);
    star.position.set(Math.cos(a) * 1.45, 0, Math.sin(a) * 1.45);
    stunStars.add(star);
  }
  stunStars.visible = false;
  group.add(stunStars);

  return { group, head, stunStars, bodyMat };
}

/**
 * Rich composite 3D world scenery props (mobile-optimized: no unnecessary shadow casting on scenery).
 */
export function buildProp(prop: PropDef, theme: WorldTheme, tex: TextureBundle): THREE.Group {
  const g = new THREE.Group();
  const s = prop.scale ?? 1;

  switch (prop.kind) {
    case 'tree': {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.4, 2.2, 8),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.86 }),
      );
      trunk.position.y = 1.1;
      g.add(trunk);

      const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 });
      const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.62 });
      const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.18, 9, 8), leafMat);
      c1.position.y = 2.65;
      const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.85, 8, 6), leafMat2);
      c2.position.set(0.65, 2.45, 0.35);
      const c3 = new THREE.Mesh(new THREE.SphereGeometry(0.78, 8, 6), leafMat2);
      c3.position.set(-0.6, 2.85, -0.3);
      g.add(c1, c2, c3);
      break;
    }

    case 'palm': {
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.84 });
      for (let i = 0; i < 4; i++) {
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.24 - i * 0.025, 0.28 - i * 0.02, 0.9, 6), trunkMat);
        seg.position.set(i * 0.08, 0.45 + i * 0.82, 0);
        seg.rotation.z = -0.06 * i;
        g.add(seg);
      }
      const frondMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.55 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const frond = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 2.1), frondMat);
        frond.position.set(0.25 + Math.cos(a) * 0.9, 3.65, Math.sin(a) * 0.9);
        frond.rotation.y = -a + Math.PI / 2;
        frond.rotation.x = 0.28;
        g.add(frond);
      }
      break;
    }

    case 'storefront': {
      const col = prop.color ?? 0x38bdf8;
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 5.2, 4.4),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.52 }),
      );
      wall.position.y = 2.6;
      g.add(wall);

      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(4.7, 0.55, 1.5),
        new THREE.MeshStandardMaterial({ map: tex.awning, roughness: 0.5 }),
      );
      awning.position.set(0, 2.2, 2.45);
      awning.rotation.x = 0.28;
      g.add(awning);

      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(2.3, 2.3),
        new THREE.MeshBasicMaterial({ map: tex.logo }),
      );
      sign.position.set(0, 3.8, 2.23);
      g.add(sign);

      const roofTrim = new THREE.Mesh(
        new THREE.BoxGeometry(4.8, 0.4, 4.8),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }),
      );
      roofTrim.position.y = 5.3;
      g.add(roofTrim);
      break;
    }

    case 'billboard': {
      const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.55 });
      const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.2, 8), postMat);
      legL.position.set(-1.6, 2.1, 0);
      const legR = legL.clone();
      legR.position.x = 1.6;
      g.add(legL, legR);

      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(4.6, 4.6, 0.35),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.6 }),
      );
      frame.position.y = 5.2;
      g.add(frame);

      const faceMat = new THREE.MeshBasicMaterial({ map: tex.logo });
      const faceF = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 4.0), faceMat);
      faceF.position.set(0, 5.2, 0.19);
      const faceB = faceF.clone();
      faceB.rotation.y = Math.PI;
      faceB.position.z = -0.19;
      g.add(faceF, faceB);
      break;
    }

    case 'arch': {
      const pillarMat = new THREE.MeshStandardMaterial({ color: theme.accentColor, roughness: 0.35, metalness: 0.3 });
      const trimMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.5 });
      const pL = new THREE.Mesh(new THREE.BoxGeometry(0.85, 5.0, 0.85), pillarMat);
      pL.position.set(-3.4, 2.5, 0);
      const pR = pL.clone();
      pR.position.x = 3.4;
      const beam = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.0, 1.0), trimMat);
      beam.position.set(0, 5.1, 0);
      const badge = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.75, 1.15), trimMat);
      badge.position.set(0, 5.4, 0);
      const logoMat = new THREE.MeshBasicMaterial({ map: tex.logo });
      const logoF = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45), logoMat);
      logoF.position.set(0, 5.4, 0.59);
      const logoB = logoF.clone();
      logoB.rotation.y = Math.PI;
      logoB.position.z = -0.59;
      g.add(pL, pR, beam, badge, logoF, logoB);
      break;
    }

    case 'bag': {
      const bagMat = new THREE.MeshStandardMaterial({ color: prop.color ?? 0x1692ff, roughness: 0.42 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.35, 0.65), bagMat);
      body.position.y = 0.675;
      const handle = new THREE.Mesh(
        new THREE.TorusGeometry(0.28, 0.055, 6, 12, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }),
      );
      handle.position.y = 1.35;
      const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.55), new THREE.MeshBasicMaterial({ map: tex.logo }));
      badge.position.set(0, 0.72, 0.335);
      g.add(body, handle, badge);
      break;
    }

    case 'crystal': {
      const mat = new THREE.MeshStandardMaterial({
        color: prop.color ?? 0x22d3ee,
        roughness: 0.16,
        metalness: 0.45,
        emissive: prop.color ?? 0x22d3ee,
        emissiveIntensity: 0.25,
      });
      const main = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), mat);
      main.scale.set(0.7, 2.2, 0.7);
      main.position.y = 1.6;
      const side = new THREE.Mesh(new THREE.OctahedronGeometry(0.6, 0), mat);
      side.scale.set(0.65, 1.5, 0.65);
      side.position.set(0.55, 0.9, 0.2);
      side.rotation.z = -0.35;
      g.add(main, side);
      break;
    }

    case 'turret': {
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.45, 9.5, 10), stoneMat);
      tower.position.y = 4.75;
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(2.65, 4.2, 10),
        new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.42 }),
      );
      roof.position.y = 11.4;
      const ring = new THREE.Mesh(
        new THREE.CylinderGeometry(2.45, 2.35, 0.7, 10),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.75, roughness: 0.28 }),
      );
      ring.position.y = 9.2;
      g.add(tower, ring, roof);
      break;
    }

    case 'lamp': {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.12, 3.2, 6),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.6 }),
      );
      pole.position.y = 1.6;
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xfef08a }),
      );
      bulb.position.y = 3.25;
      g.add(pole, bulb);
      break;
    }

    case 'brazier': {
      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.35, 0.95, 8),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.65 }),
      );
      bowl.position.y = 0.48;
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.46, 1.05, 6),
        new THREE.MeshBasicMaterial({ color: 0xfb923c }),
      );
      flame.position.y = 1.3;
      const inner = new THREE.Mesh(
        new THREE.ConeGeometry(0.25, 0.65, 6),
        new THREE.MeshBasicMaterial({ color: 0xfef08a }),
      );
      inner.position.y = 1.15;
      g.add(bowl, flame, inner);
      break;
    }

    case 'windmill': {
      const tower = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 1.15, 5.2, 8),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }),
      );
      tower.position.y = 2.6;
      g.add(tower);

      const hub = new THREE.Group();
      hub.position.set(0, 4.6, 0.85);
      hub.name = 'spinHub';
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.4, 8, 6),
        new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.3, metalness: 0.4 }),
      );
      hub.add(cap);
      const bladeMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.4 });
      for (let i = 0; i < 4; i++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.7, 0.08), bladeMat);
        blade.position.set(Math.sin((i * Math.PI) / 2) * 1.4, Math.cos((i * Math.PI) / 2) * 1.4, 0);
        blade.rotation.z = -(i * Math.PI) / 2;
        hub.add(blade);
      }
      g.add(hub);
      break;
    }

    case 'pillar': {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.5, 4.2, 8),
        new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 }),
      );
      col.position.y = 2.1;
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 0.35, 1.3),
        new THREE.MeshStandardMaterial({ color: theme.accentColor, roughness: 0.35 }),
      );
      cap.position.y = 4.25;
      g.add(col, cap);
      break;
    }

    case 'flower': {
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.08, 0.8, 5),
        new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 }),
      );
      stem.position.y = 0.4;
      const petalMat = new THREE.MeshStandardMaterial({ color: prop.color ?? 0xf43f5e, roughness: 0.5 });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), petalMat);
        p.position.set(Math.cos(a) * 0.28, 0.85, Math.sin(a) * 0.28);
        g.add(p);
      }
      const center = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 6, 6),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.4 }),
      );
      center.position.y = 0.88;
      g.add(stem, center);
      break;
    }

    case 'banner': {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.1, 4.2, 6),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.28 }),
      );
      pole.position.y = 2.1;
      const flag = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 1.6, 0.08),
        new THREE.MeshBasicMaterial({ map: tex.logo }),
      );
      flag.position.set(0, 3.1, 0.08);
      g.add(pole, flag);
      break;
    }
  }

  g.position.set(prop.x, prop.y, prop.z);
  g.rotation.y = prop.rotY ?? 0;
  g.scale.setScalar(s);
  return g;
}
