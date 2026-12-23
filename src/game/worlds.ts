import { CoinDef, PlatformDef, WorldConfig, WorldId } from './types';

function coinArc(
  startX: number,
  startY: number,
  startZ: number,
  endX: number,
  endY: number,
  endZ: number,
  count: number,
  arcHeight = 1.5,
): CoinDef[] {
  const out: CoinDef[] = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    out.push({
      x: startX + (endX - startX) * t,
      y: startY + (endY - startY) * t + Math.sin(t * Math.PI) * arcHeight,
      z: startZ + (endZ - startZ) * t,
    });
  }
  return out;
}

function coinRing(cx: number, y: number, cz: number, radius: number, count: number): CoinDef[] {
  const out: CoinDef[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    out.push({
      x: cx + Math.cos(a) * radius,
      y,
      z: cz + Math.sin(a) * radius,
    });
  }
  return out;
}

const RAW_WORLDS: WorldConfig[] = [
  // =========================================================================
  // LEVEL 1: SHOPPING WORLD (Lush Sunlit Fantasy Sky-Mall & Green Hills)
  // =========================================================================
  {
    id: 'shopping',
    index: 0,
    name: 'Shopping World',
    subtitle: 'Neon cyber plaza, energy bridges & Checkout Bot',
    tagColor: '#1692ff',
    theme: {
      skyTop: '#030616',
      skyMid: '#0a1236',
      skyHorizon: '#1c1046',
      fogColor: 0x0b1030,
      fogNear: 48,
      fogFar: 175,
      sunColor: 0xd9f7ff,
      sunIntensity: 2.35,
      hemiSky: 0x38bdf8,
      hemiGround: 0x3b0764,
      hemiIntensity: 1.0,
      rimColor: 0xa855f7,
      rimIntensity: 1.45,
      groundKind: 'shopping',
      platformTopA: '#131c36',
      platformTopB: '#0c1328',
      platformSide: 0x11182c,
      accentColor: 0x00e5ff,
      secondaryColor: 0xa855f7,
      glowCyan: 0x00e5ff,
      glowPurple: 0xa855f7,
      seaColor: 0x050a1c,
      seaEmissive: 0x091642,
      cloudColor: 0x1e1b4b,
    },
    spawn: { x: 0, y: 0, z: 4 },
    portalPos: { x: 0, y: 3.4, z: -119 },
    coinGoal: 20,
    boxGoal: 4,
    platforms: [
      { id: 's-start', x: 0, y: -1, z: 0, w: 14, h: 2, d: 14, style: 'main' },
      { id: 's-p1', x: 0, y: -0.5, z: -15, w: 10, h: 2, d: 10, style: 'main' },
      // Center wooden bridge + split boutique islands for continuous forward fun!
      { id: 's-center-bridge', x: 0, y: 0.3, z: -28, w: 6, h: 1.0, d: 10, style: 'bridge' },
      { id: 's-left', x: -7.2, y: 0.5, z: -28, w: 6.5, h: 2, d: 9, style: 'main' },
      { id: 's-right', x: 7.2, y: 0.5, z: -28, w: 6.5, h: 2, d: 9, style: 'main' },
      { id: 's-move1', x: 0, y: 1.2, z: -41, w: 7, h: 1.2, d: 6.8, style: 'gold', move: { axis: 'x', amp: 4.5, speed: 1.25 } },
      { id: 's-mid', x: 0, y: 1.0, z: -55, w: 14, h: 2.2, d: 12, style: 'main' },
      { id: 's-bonus', x: -8.5, y: 5.5, z: -56, w: 6, h: 1.4, d: 6, style: 'gold' },
      { id: 's-disp1', x: 7.5, y: 2.2, z: -48, w: 4.8, h: 1.0, d: 4.8, style: 'disappear', disappear: true },
      { id: 's-secret', x: 9.2, y: 5.8, z: -61, w: 6, h: 1.4, d: 6, style: 'gold' },
      { id: 's-step1', x: 0, y: 1.4, z: -68, w: 7, h: 1.5, d: 7, style: 'bridge' },
      { id: 's-step2', x: 0, y: 2.0, z: -78, w: 6.5, h: 1.5, d: 6.5, style: 'gold', move: { axis: 'y', amp: 1.1, speed: 1.45, phase: 0.6 } },
      { id: 's-pre', x: 0, y: 2.0, z: -89, w: 10, h: 2, d: 8.5, style: 'main' },
      { id: 's-arena', x: 0, y: 2.0, z: -112, w: 26, h: 2.6, d: 26, style: 'arena' },
    ],
    coins: [
      ...coinArc(0, 1.4, -3, 0, 1.4, -12, 4, 1.2),
      ...coinArc(0, 2.0, -23, 0, 2.0, -33, 4, 1.1),
      ...coinArc(-7.2, 2.8, -24, -7.2, 2.8, -32, 3, 0.8),
      ...coinArc(7.2, 2.8, -24, 7.2, 2.8, -32, 3, 0.8),
      ...coinRing(-8.5, 7.6, -56, 2.0, 6),
      ...coinRing(9.2, 7.8, -61, 2.0, 6),
      ...coinArc(0, 3.2, -37, 0, 3.2, -46, 3, 1.4),
      ...coinArc(0, 3.6, -63, 0, 4.4, -84, 5, 1.8),
      ...coinRing(0, 4.3, -112, 8.5, 8),
    ],
    boxes: [
      { id: 'sb1', x: 0, y: 3.4, z: -15, reward: 'coins' },
      { id: 'sb2', x: -7.2, y: 4.5, z: -28, reward: 'magnet' },
      { id: 'sb3', x: 7.2, y: 4.5, z: -28, reward: 'heart' },
      { id: 'sb4', x: 2.8, y: 5.1, z: -55, reward: 'superjump' },
      { id: 'sb5', x: 0, y: 6.2, z: -89, reward: 'boost' },
    ],
    powerUps: [
      { id: 'spu1', type: 'magnet', x: 0, y: 1.5, z: -10 },
      { id: 'spu2', type: 'superjump', x: 4.2, y: 3.6, z: -55 },
      { id: 'spu3', type: 'boost', x: 0, y: 3.4, z: -51 },
      { id: 'spu4', type: 'shield', x: 0, y: 4.7, z: -102 },
    ],
    springs: [
      { id: 'sp1', x: -4.2, y: 2.1, z: -55, power: 20.5 },
    ],
    enemies: [
      { id: 'se1', type: 'cart', x: -7.2, y: 1.5, z: -27, patrolAxis: 'z', patrolRange: 2.6, speed: 2.5 },
      { id: 'se2', type: 'bot', x: 7.2, y: 1.5, z: -28, patrolAxis: 'x', patrolRange: 2.0, speed: 2.4 },
      { id: 'se3', type: 'cart', x: 0, y: 2.1, z: -52, patrolAxis: 'x', patrolRange: 4.2, speed: 2.9 },
      { id: 'se4', type: 'wisp', x: 0, y: 4.8, z: -73, patrolAxis: 'x', patrolRange: 4.0, speed: 2.2 },
    ],
    sweepers: [
      { id: 'ssw1', x: 0, y: 2.55, z: -68, length: 5.2, speed: 1.65 },
    ],
    checkpoints: [
      { id: 'sc1', x: 0, y: 2.1, z: -58.5 },
      { id: 'sc2', x: 0, y: 3.0, z: -89.5 },
    ],
    props: [
      { kind: 'arch', x: 0, y: 0, z: -5.2, scale: 1.05 },
      { kind: 'storefront', x: -11.5, y: 0, z: -15, rotY: Math.PI / 2, color: 0xf43f5e, scale: 1.1 },
      { kind: 'storefront', x: 11.5, y: 0, z: -15, rotY: -Math.PI / 2, color: 0x0ea5e9, scale: 1.1 },
      { kind: 'tree', x: -5.5, y: 0, z: 4.2, scale: 1.15 },
      { kind: 'tree', x: 5.5, y: 0, z: 4.2, scale: 1.05 },
      { kind: 'palm', x: -4.2, y: 0.5, z: -11.5, scale: 0.9 },
      { kind: 'palm', x: 4.2, y: 0.5, z: -11.5, scale: 0.9 },
      { kind: 'flower', x: -5.0, y: 0, z: -1.8, color: 0xfbbf24 },
      { kind: 'flower', x: 5.0, y: 0, z: -1.8, color: 0xf43f5e },
      { kind: 'bag', x: -4.2, y: 0, z: -3.2, rotY: 0.35, color: 0x1692ff },
      { kind: 'bag', x: 4.2, y: 0, z: -3.2, rotY: -0.35, color: 0xf59e0b },
      { kind: 'billboard', x: 13.5, y: 1, z: -48, rotY: -0.65, scale: 1.15 },
      { kind: 'tree', x: -5.2, y: 2.1, z: -52.5, scale: 1.0 },
      { kind: 'lamp', x: 5.2, y: 2.1, z: -52.5 },
      { kind: 'storefront', x: -16, y: 2, z: -112, rotY: Math.PI / 2, color: 0xf59e0b, scale: 1.25 },
      { kind: 'storefront', x: 16, y: 2, z: -112, rotY: -Math.PI / 2, color: 0x1692ff, scale: 1.25 },
      { kind: 'banner', x: -9.5, y: 3.3, z: -101, rotY: 0.4 },
      { kind: 'banner', x: 9.5, y: 3.3, z: -101, rotY: -0.4 },
      { kind: 'tree', x: -10.5, y: 3.3, z: -122, scale: 1.25 },
      { kind: 'tree', x: 10.5, y: 3.3, z: -122, scale: 1.25 },
    ],
    boss: {
      type: 'checkout',
      name: 'Checkout Bot',
      maxHp: 3,
      color: 0x2563eb,
      accentColor: 0xf59e0b,
      arenaCenter: { x: 0, y: 3.3, z: -112 },
      arenaRadius: 11.2,
    },
  },

  // =========================================================================
  // LEVEL 2: BRAND MISSION WORLD (Golden-Hour Hills & Floating Studios)
  // =========================================================================
  {
    id: 'brand',
    index: 1,
    name: 'Brand Mission World',
    subtitle: 'Electric violet sky-decks & Hype Drone King',
    tagColor: '#f59e0b',
    theme: {
      skyTop: '#060418',
      skyMid: '#180c3d',
      skyHorizon: '#2a124a',
      fogColor: 0x120a32,
      fogNear: 48,
      fogFar: 175,
      sunColor: 0xffe9b3,
      sunIntensity: 2.4,
      hemiSky: 0xc084fc,
      hemiGround: 0x1e1b4b,
      hemiIntensity: 1.02,
      rimColor: 0x00e5ff,
      rimIntensity: 1.4,
      groundKind: 'brand',
      platformTopA: '#1b1636',
      platformTopB: '#120e28',
      platformSide: 0x16122e,
      accentColor: 0xc084fc,
      secondaryColor: 0xfbbf24,
      glowCyan: 0x22d3ee,
      glowPurple: 0xc084fc,
      seaColor: 0x07051a,
      seaEmissive: 0x1f1147,
      cloudColor: 0x2e1065,
    },
    spawn: { x: 0, y: 0, z: 4 },
    portalPos: { x: 0, y: 3.4, z: -122 },
    coinGoal: 24,
    boxGoal: 4,
    platforms: [
      { id: 'b-start', x: 0, y: -1, z: 0, w: 13, h: 2, d: 13, style: 'main' },
      { id: 'b-p1', x: 0, y: -0.2, z: -14, w: 10, h: 2, d: 8.5, style: 'main' },
      // Center wooden sky bridge between orbiting pads
      { id: 'b-center', x: 0, y: 0.6, z: -32, w: 6, h: 1.0, d: 14, style: 'bridge' },
      { id: 'b-orb1', x: -6.5, y: 0.6, z: -27, w: 6, h: 1.5, d: 6, style: 'gold', orbit: { radius: 2.2, speed: 1.1 } },
      { id: 'b-orb2', x: 6.5, y: 1.2, z: -37, w: 6, h: 1.5, d: 6, style: 'gold', orbit: { radius: 2.2, speed: -1.1, phase: Math.PI } },
      { id: 'b-mid', x: 0, y: 1.2, z: -52, w: 14, h: 2.2, d: 12, style: 'main' },
      { id: 'b-high', x: 9, y: 6.0, z: -52, w: 6, h: 1.5, d: 6, style: 'gold' },
      { id: 'b-disp1', x: -8.2, y: 2.4, z: -52, w: 5.0, h: 1.0, d: 5.0, style: 'disappear', disappear: true },
      { id: 'b-secret', x: -9.5, y: 5.8, z: -61, w: 6, h: 1.4, d: 6, style: 'gold' },
      { id: 'b-run1', x: 0, y: 1.5, z: -66, w: 7, h: 1.4, d: 11, style: 'bridge' },
      { id: 'b-m1', x: 0, y: 2.2, z: -79, w: 6.8, h: 1.4, d: 6.8, style: 'gold', move: { axis: 'x', amp: 4.8, speed: 1.55 } },
      { id: 'b-pre', x: 0, y: 2.0, z: -92, w: 10, h: 2, d: 8.5, style: 'main' },
      { id: 'b-arena', x: 0, y: 2.0, z: -115, w: 26, h: 2.6, d: 26, style: 'arena' },
    ],
    coins: [
      ...coinArc(0, 1.5, -3, 0, 2.0, -12, 4, 1.3),
      ...coinArc(0, 2.2, -24, 0, 2.6, -40, 6, 1.3),
      ...coinRing(9, 8.2, -52, 2.1, 6),
      ...coinRing(-9.5, 7.8, -61, 2.0, 6),
      ...coinArc(0, 3.6, -61, 0, 3.6, -71, 5, 1.0),
      ...coinArc(0, 4.0, -76, 0, 4.2, -88, 3, 1.6),
      ...coinRing(0, 4.4, -115, 8.8, 8),
    ],
    boxes: [
      { id: 'bb1', x: 0, y: 4.0, z: -14, reward: 'coins' },
      { id: 'bb2', x: -3.2, y: 5.2, z: -52, reward: 'magnet' },
      { id: 'bb3', x: 3.2, y: 5.2, z: -52, reward: 'heart' },
      { id: 'bb4', x: 0, y: 5.6, z: -66, reward: 'superjump' },
      { id: 'bb5', x: 0, y: 6.2, z: -92, reward: 'boost' },
    ],
    powerUps: [
      { id: 'bpu1', type: 'boost', x: 0, y: 2.0, z: -18 },
      { id: 'bpu2', type: 'superjump', x: -4.6, y: 3.6, z: -50 },
      { id: 'bpu3', type: 'magnet', x: 0, y: 3.8, z: -48 },
      { id: 'bpu4', type: 'shield', x: 0, y: 4.7, z: -106 },
    ],
    springs: [
      { id: 'bp1', x: 4.8, y: 2.3, z: -52, power: 21 },
    ],
    enemies: [
      { id: 'be1', type: 'bot', x: 0, y: 0.8, z: -14, patrolAxis: 'x', patrolRange: 3.2, speed: 2.8 },
      { id: 'be2', type: 'cart', x: -2.2, y: 2.3, z: -50, patrolAxis: 'x', patrolRange: 4.5, speed: 3.1 },
      { id: 'be3', type: 'wisp', x: 0, y: 4.8, z: -66, patrolAxis: 'z', patrolRange: 3.8, speed: 2.7 },
      { id: 'be4', type: 'bot', x: 0, y: 3.0, z: -92, patrolAxis: 'x', patrolRange: 3.8, speed: 3.0 },
    ],
    sweepers: [
      { id: 'bsw1', x: 0, y: 2.75, z: -66, length: 5.8, speed: 1.95 },
      { id: 'bsw2', x: 0, y: 3.45, z: -92, length: 5.4, speed: -1.85, phase: 1.0 },
    ],
    checkpoints: [
      { id: 'bc1', x: 0, y: 2.3, z: -55.8 },
      { id: 'bc2', x: 0, y: 3.0, z: -93.0 },
    ],
    props: [
      { kind: 'arch', x: 0, y: 0, z: -5, scale: 1.05 },
      { kind: 'billboard', x: -11.5, y: 1.5, z: -14, rotY: 0.55, scale: 1.2 },
      { kind: 'billboard', x: 12.0, y: 1.5, z: -26, rotY: -0.6, scale: 1.3 },
      { kind: 'tree', x: -5, y: 0, z: 4.5, scale: 1.1 },
      { kind: 'tree', x: 5, y: 0, z: 4.5, scale: 1.1 },
      { kind: 'pillar', x: -5.8, y: 2.3, z: -48, scale: 1.1 },
      { kind: 'pillar', x: 5.8, y: 2.3, z: -56, scale: 1.1 },
      { kind: 'billboard', x: -15, y: 3, z: -115, rotY: Math.PI / 2, scale: 1.35 },
      { kind: 'billboard', x: 15, y: 3, z: -115, rotY: -Math.PI / 2, scale: 1.35 },
      { kind: 'banner', x: -9.5, y: 3.3, z: -104, rotY: 0.35 },
      { kind: 'banner', x: 9.5, y: 3.3, z: -104, rotY: -0.35 },
      { kind: 'lamp', x: -9.5, y: 3.3, z: -125 },
      { kind: 'lamp', x: 9.5, y: 3.3, z: -125 },
    ],
    boss: {
      type: 'drone',
      name: 'Hype Drone King',
      maxHp: 4,
      color: 0xf59e0b,
      accentColor: 0x111827,
      arenaCenter: { x: 0, y: 3.3, z: -115 },
      arenaRadius: 11.2,
    },
  },

  // =========================================================================
  // LEVEL 3: REWARD KINGDOM (Lush Emerald Meadows & Crystal Islands)
  // =========================================================================
  {
    id: 'reward',
    index: 2,
    name: 'Reward Kingdom',
    subtitle: 'Midnight emerald monoliths & Vault Golem',
    tagColor: '#16a34a',
    theme: {
      skyTop: '#020b18',
      skyMid: '#071d36',
      skyHorizon: '#161142',
      fogColor: 0x06152c,
      fogNear: 48,
      fogFar: 175,
      sunColor: 0xdffef6,
      sunIntensity: 2.38,
      hemiSky: 0x2dd4bf,
      hemiGround: 0x1e1b4b,
      hemiIntensity: 1.0,
      rimColor: 0x10b981,
      rimIntensity: 1.4,
      groundKind: 'reward',
      platformTopA: '#10202e',
      platformTopB: '#0a1622',
      platformSide: 0x0c1b29,
      accentColor: 0x10b981,
      secondaryColor: 0x00e5ff,
      glowCyan: 0x22d3ee,
      glowPurple: 0x10b981,
      seaColor: 0x040d1a,
      seaEmissive: 0x064e3b,
      cloudColor: 0x115e59,
    },
    spawn: { x: 0, y: 0, z: 4 },
    portalPos: { x: 0, y: 3.9, z: -126 },
    coinGoal: 26,
    boxGoal: 5,
    platforms: [
      { id: 'r-start', x: 0, y: -1, z: 0, w: 14, h: 2, d: 14, style: 'main' },
      { id: 'r-p1', x: 0, y: -0.2, z: -15, w: 11, h: 2.2, d: 9, style: 'main' },
      { id: 'r-center', x: 0, y: 1.4, z: -32, w: 6.2, h: 1.2, d: 13, style: 'bridge' },
      { id: 'r-h1', x: -7.6, y: 1.5, z: -28, w: 6.8, h: 2.5, d: 8, style: 'main' },
      { id: 'r-h2', x: 7.6, y: 2.8, z: -36, w: 6.8, h: 2.5, d: 8, style: 'main' },
      { id: 'r-mid', x: 0, y: 1.8, z: -50, w: 14, h: 2.5, d: 13, style: 'main' },
      { id: 'r-gold', x: 0, y: 7.0, z: -50, w: 7, h: 1.4, d: 7, style: 'gold' },
      { id: 'r-disp1', x: 8.6, y: 3.0, z: -58, w: 4.8, h: 1.0, d: 4.8, style: 'disappear', disappear: true },
      { id: 'r-disp2', x: 8.6, y: 4.2, z: -66, w: 4.8, h: 1.0, d: 4.8, style: 'disappear', disappear: true },
      { id: 'r-m1', x: 0, y: 2.0, z: -65, w: 7, h: 1.4, d: 7, style: 'gold', move: { axis: 'x', amp: 4.8, speed: 1.45 } },
      { id: 'r-m2', x: 0, y: 2.5, z: -77, w: 6.8, h: 1.4, d: 6.8, style: 'gold', move: { axis: 'y', amp: 1.6, speed: 1.45, phase: 0.9 } },
      { id: 'r-pre', x: 0, y: 2.5, z: -91, w: 10, h: 2.2, d: 9, style: 'main' },
      { id: 'r-arena', x: 0, y: 2.5, z: -118, w: 28, h: 2.8, d: 28, style: 'arena' },
    ],
    coins: [
      ...coinArc(0, 1.4, -4, 0, 2.2, -13, 4, 1.3),
      ...coinArc(0, 2.8, -24, 0, 3.2, -40, 6, 1.4),
      ...coinRing(0, 9.2, -50, 2.2, 6),
      ...coinArc(8.6, 5.2, -58, 8.6, 6.2, -66, 4, 1.1),
      ...coinArc(0, 4.2, -60, 0, 5.0, -84, 6, 2.0),
      ...coinRing(0, 5.1, -118, 9.2, 8),
    ],
    boxes: [
      { id: 'rb1', x: -2.8, y: 4.1, z: -15, reward: 'coins' },
      { id: 'rb2', x: 2.8, y: 4.1, z: -15, reward: 'magnet' },
      { id: 'rb3', x: -7.6, y: 6.0, z: -28, reward: 'heart' },
      { id: 'rb4', x: 7.6, y: 7.3, z: -36, reward: 'shield' },
      { id: 'rb5', x: 0, y: 7.0, z: -91, reward: 'boost' },
    ],
    powerUps: [
      { id: 'rpu1', type: 'magnet', x: 0, y: 2.2, z: -12 },
      { id: 'rpu2', type: 'superjump', x: 0, y: 4.4, z: -44 },
      { id: 'rpu3', type: 'shield', x: 0, y: 4.4, z: -53 },
      { id: 'rpu4', type: 'boost', x: 0, y: 5.0, z: -89 },
    ],
    springs: [
      { id: 'rp1', x: 0, y: 3.05, z: -47, power: 21.5 },
    ],
    enemies: [
      { id: 're1', type: 'cart', x: -3, y: 0.9, z: -15, patrolAxis: 'x', patrolRange: 3.8, speed: 2.9 },
      { id: 're2', type: 'bot', x: -7.6, y: 2.8, z: -28, patrolAxis: 'z', patrolRange: 2.5, speed: 2.6 },
      { id: 're3', type: 'cart', x: 7.6, y: 4.1, z: -36, patrolAxis: 'x', patrolRange: 2.2, speed: 2.9 },
      { id: 're4', type: 'wisp', x: 0, y: 5.5, z: -71, patrolAxis: 'x', patrolRange: 5.2, speed: 2.6 },
      { id: 're5', type: 'bot', x: 0, y: 3.6, z: -91, patrolAxis: 'x', patrolRange: 3.8, speed: 3.0 },
    ],
    sweepers: [
      { id: 'rsw1', x: 0, y: 3.5, z: -50, length: 6.2, speed: 1.8 },
    ],
    checkpoints: [
      { id: 'rc1', x: 0, y: 3.05, z: -54.5 },
      { id: 'rc2', x: 0, y: 3.6, z: -92.0 },
    ],
    props: [
      { kind: 'arch', x: 0, y: 0, z: -5.2, scale: 1.05 },
      { kind: 'tree', x: -5.2, y: 0, z: 4.2, scale: 1.2 },
      { kind: 'tree', x: 5.2, y: 0, z: 4.2, scale: 1.1 },
      { kind: 'flower', x: -4.2, y: 0, z: -2.2, color: 0xf43f5e },
      { kind: 'flower', x: 4.2, y: 0, z: -1.8, color: 0xfbbf24 },
      { kind: 'tree', x: -9.5, y: 2.8, z: -30, scale: 1.05 },
      { kind: 'crystal', x: 9.8, y: 4.1, z: -38, color: 0x38bdf8, scale: 1.15 },
      { kind: 'tree', x: -5.5, y: 3.05, z: -47, scale: 1.1 },
      { kind: 'tree', x: 5.5, y: 3.05, z: -47, scale: 1.0 },
      { kind: 'crystal', x: -11, y: 3.9, z: -118, color: 0xfbbf24, scale: 1.4 },
      { kind: 'crystal', x: 11, y: 3.9, z: -118, color: 0x1692ff, scale: 1.4 },
      { kind: 'tree', x: -10.5, y: 3.9, z: -129, scale: 1.3 },
      { kind: 'tree', x: 10.5, y: 3.9, z: -129, scale: 1.3 },
      { kind: 'banner', x: -9.5, y: 3.9, z: -106, rotY: 0.3 },
      { kind: 'banner', x: 9.5, y: 3.9, z: -106, rotY: -0.3 },
    ],
    boss: {
      type: 'golem',
      name: 'Vault Golem',
      maxHp: 4,
      color: 0x16a34a,
      accentColor: 0xfbbf24,
      arenaCenter: { x: 0, y: 3.9, z: -118 },
      arenaRadius: 12.2,
    },
  },

  // =========================================================================
  // LEVEL 4: VERIFICATION VALLEY (Alpine Turquoise Skyway & Windmills)
  // =========================================================================
  {
    id: 'verification',
    index: 3,
    name: 'Verification Valley',
    subtitle: 'Obsidian crystal bridges & Glitch Sentinel',
    tagColor: '#06b6d4',
    theme: {
      skyTop: '#020714',
      skyMid: '#0a1938',
      skyHorizon: '#171447',
      fogColor: 0x07122e,
      fogNear: 48,
      fogFar: 175,
      sunColor: 0xe0f7ff,
      sunIntensity: 2.4,
      hemiSky: 0x38bdf8,
      hemiGround: 0x312e81,
      hemiIntensity: 1.02,
      rimColor: 0x818cf8,
      rimIntensity: 1.45,
      groundKind: 'verification',
      platformTopA: '#131d33',
      platformTopB: '#0c1324',
      platformSide: 0x0f1b33,
      accentColor: 0x38bdf8,
      secondaryColor: 0x818cf8,
      glowCyan: 0x38bdf8,
      glowPurple: 0x818cf8,
      seaColor: 0x040917,
      seaEmissive: 0x0c4a6e,
      cloudColor: 0x1e3a8a,
    },
    spawn: { x: 0, y: 0, z: 4 },
    portalPos: { x: 0, y: 3.9, z: -129 },
    coinGoal: 26,
    boxGoal: 5,
    platforms: [
      { id: 'v-start', x: 0, y: -1, z: 0, w: 13, h: 2, d: 13, style: 'main' },
      { id: 'v-glass1', x: 0, y: -0.2, z: -15, w: 8.5, h: 1.2, d: 11, style: 'glass' },
      { id: 'v-center', x: 0, y: 0.9, z: -34, w: 6, h: 1.0, d: 14, style: 'bridge' },
      { id: 'v-m1', x: -6.5, y: 0.6, z: -29, w: 6, h: 1.3, d: 6, style: 'accent', move: { axis: 'x', amp: 3.2, speed: 1.55 } },
      { id: 'v-m2', x: 6.5, y: 1.4, z: -40, w: 6, h: 1.3, d: 6, style: 'glass', move: { axis: 'x', amp: -3.2, speed: 1.55, phase: 0.8 } },
      { id: 'v-mid', x: 0, y: 1.6, z: -54, w: 14, h: 2.2, d: 12, style: 'main' },
      { id: 'v-top', x: 0, y: 6.4, z: -54, w: 6, h: 1.2, d: 6, style: 'gold' },
      { id: 'v-disp1', x: -7.2, y: 2.6, z: -64, w: 4.8, h: 1.0, d: 4.8, style: 'disappear', disappear: true },
      { id: 'v-secret', x: -8.6, y: 6.0, z: -72, w: 5.6, h: 1.3, d: 5.6, style: 'gold' },
      { id: 'v-g2', x: 0, y: 2.0, z: -68, w: 7.5, h: 1.2, d: 10, style: 'glass' },
      { id: 'v-o1', x: 0, y: 2.5, z: -83, w: 6.5, h: 1.3, d: 6.5, style: 'accent', orbit: { radius: 2.8, speed: 1.3 } },
      { id: 'v-pre', x: 0, y: 2.5, z: -96, w: 10, h: 2.2, d: 8.5, style: 'main' },
      { id: 'v-arena', x: 0, y: 2.5, z: -121, w: 28, h: 2.8, d: 28, style: 'arena' },
    ],
    coins: [
      ...coinArc(0, 1.8, -6, 0, 2.2, -19, 5, 1.2),
      ...coinArc(0, 2.8, -26, 0, 3.2, -42, 5, 1.4),
      ...coinRing(0, 8.6, -54, 2.0, 6),
      ...coinRing(-8.6, 8.0, -72, 1.9, 6),
      ...coinArc(0, 4.2, -64, 0, 4.6, -86, 6, 1.9),
      ...coinRing(0, 5.1, -121, 9.4, 8),
    ],
    boxes: [
      { id: 'vb1', x: 0, y: 3.8, z: -15, reward: 'coins' },
      { id: 'vb2', x: -3.2, y: 5.5, z: -54, reward: 'heart' },
      { id: 'vb3', x: 3.2, y: 5.5, z: -54, reward: 'magnet' },
      { id: 'vb4', x: 0, y: 6.0, z: -68, reward: 'superjump' },
      { id: 'vb5', x: 0, y: 7.0, z: -96, reward: 'boost' },
    ],
    powerUps: [
      { id: 'vpu1', type: 'shield', x: 0, y: 1.9, z: -11 },
      { id: 'vpu2', type: 'superjump', x: 0, y: 3.9, z: -50 },
      { id: 'vpu3', type: 'boost', x: -3.6, y: 3.9, z: -54 },
      { id: 'vpu4', type: 'magnet', x: 0, y: 5.2, z: -111 },
    ],
    springs: [
      { id: 'vp1', x: 0, y: 2.7, z: -51, power: 21 },
    ],
    enemies: [
      { id: 've1', type: 'wisp', x: 0, y: 2.8, z: -15, patrolAxis: 'x', patrolRange: 3.2, speed: 2.8 },
      { id: 've2', type: 'bot', x: -2, y: 2.7, z: -53, patrolAxis: 'x', patrolRange: 4.5, speed: 3.2 },
      { id: 've3', type: 'cart', x: 0, y: 2.6, z: -68, patrolAxis: 'z', patrolRange: 3.8, speed: 3.1 },
      { id: 've4', type: 'wisp', x: 0, y: 5.3, z: -83, patrolAxis: 'x', patrolRange: 5.0, speed: 2.8 },
      { id: 've5', type: 'bot', x: 0, y: 3.6, z: -96, patrolAxis: 'x', patrolRange: 3.8, speed: 3.3 },
    ],
    sweepers: [
      { id: 'vsw1', x: 0, y: 3.05, z: -68, length: 6.0, speed: 2.1 },
      { id: 'vsw2', x: 0, y: 4.0, z: -96, length: 5.8, speed: -2.0 },
    ],
    checkpoints: [
      { id: 'vc1', x: 0, y: 2.7, z: -57.5 },
      { id: 'vc2', x: 0, y: 3.6, z: -97.0 },
    ],
    props: [
      { kind: 'arch', x: 0, y: 0, z: -5, scale: 1.05 },
      { kind: 'crystal', x: -5.2, y: 0, z: 3.5, color: 0x22d3ee, scale: 1.1 },
      { kind: 'crystal', x: 5.2, y: 0, z: 3.5, color: 0x10b981, scale: 1.1 },
      { kind: 'windmill', x: -12, y: 0.5, z: -20, rotY: 0.4, scale: 1.15 },
      { kind: 'windmill', x: 12, y: 1.5, z: -48, rotY: -0.45, scale: 1.25 },
      { kind: 'pillar', x: -6, y: 2.7, z: -50, scale: 1.15 },
      { kind: 'pillar', x: 6, y: 2.7, z: -50, scale: 1.15 },
      { kind: 'crystal', x: -12, y: 3.9, z: -112, color: 0x22d3ee, scale: 1.5 },
      { kind: 'crystal', x: 12, y: 3.9, z: -112, color: 0x22d3ee, scale: 1.5 },
      { kind: 'banner', x: -9.5, y: 3.9, z: -109, rotY: 0.35 },
      { kind: 'banner', x: 9.5, y: 3.9, z: -109, rotY: -0.35 },
      { kind: 'windmill', x: 0, y: 3.9, z: -133, rotY: 0, scale: 1.35 },
    ],
    boss: {
      type: 'sentinel',
      name: 'Glitch Sentinel',
      maxHp: 4,
      color: 0x06b6d4,
      accentColor: 0x0f172a,
      arenaCenter: { x: 0, y: 3.9, z: -121 },
      arenaRadius: 12.2,
    },
  },

  // =========================================================================
  // LEVEL 5: EARNOS CASTLE (Royal Sunset Citadel)
  // =========================================================================
  {
    id: 'castle',
    index: 4,
    name: 'EarnOS Castle',
    subtitle: 'Dark neon citadel ramparts & Overlord Speculator',
    tagColor: '#e11d48',
    theme: {
      skyTop: '#070312',
      skyMid: '#1f0b3d',
      skyHorizon: '#3b0e38',
      fogColor: 0x170829,
      fogNear: 48,
      fogFar: 175,
      sunColor: 0xffddb5,
      sunIntensity: 2.42,
      hemiSky: 0xc084fc,
      hemiGround: 0x450a0a,
      hemiIntensity: 0.96,
      rimColor: 0xf43f5e,
      rimIntensity: 1.5,
      groundKind: 'castle',
      platformTopA: '#1d1629',
      platformTopB: '#120d1c',
      platformSide: 0x181026,
      accentColor: 0xf43f5e,
      secondaryColor: 0xfbbf24,
      glowCyan: 0xfbbf24,
      glowPurple: 0xf43f5e,
      seaColor: 0x0b0414,
      seaEmissive: 0x4c0519,
      cloudColor: 0x581c87,
    },
    spawn: { x: 0, y: 0, z: 4 },
    portalPos: { x: 0, y: 4.4, z: -133 },
    coinGoal: 28,
    boxGoal: 5,
    platforms: [
      { id: 'c-start', x: 0, y: -1, z: 0, w: 14, h: 2, d: 14, style: 'main' },
      { id: 'c-bridge1', x: 0, y: -0.2, z: -16, w: 7.5, h: 1.4, d: 13, style: 'bridge' },
      { id: 'c-m1', x: 0, y: 0.8, z: -31, w: 7, h: 1.4, d: 7, style: 'gold', move: { axis: 'x', amp: 4.8, speed: 1.65 } },
      { id: 'c-m2', x: 0, y: 1.8, z: -43, w: 6.8, h: 1.4, d: 6.8, style: 'accent', move: { axis: 'y', amp: 1.5, speed: 1.65, phase: 1.1 } },
      { id: 'c-mid', x: 0, y: 2.0, z: -57, w: 15, h: 2.4, d: 13, style: 'main' },
      { id: 'c-balc', x: -9.5, y: 6.6, z: -57, w: 6, h: 1.4, d: 6, style: 'gold' },
      { id: 'c-disp1', x: 7.8, y: 3.0, z: -66, w: 4.8, h: 1.0, d: 4.8, style: 'disappear', disappear: true },
      { id: 'c-secret', x: 9.2, y: 6.6, z: -74, w: 6, h: 1.4, d: 6, style: 'gold' },
      { id: 'c-b2', x: 0, y: 2.5, z: -72, w: 7.5, h: 1.4, d: 12, style: 'bridge' },
      { id: 'c-orb1', x: 0, y: 3.0, z: -86, w: 6.8, h: 1.4, d: 6.8, style: 'gold', orbit: { radius: 2.8, speed: 1.45 } },
      { id: 'c-pre', x: 0, y: 3.0, z: -99, w: 11, h: 2.2, d: 9, style: 'main' },
      { id: 'c-arena', x: 0, y: 3.0, z: -125, w: 30, h: 2.8, d: 30, style: 'arena' },
    ],
    coins: [
      ...coinArc(0, 1.5, -5, 0, 1.8, -21, 5, 1.0),
      ...coinArc(0, 3.2, -28, 0, 4.4, -46, 5, 1.6),
      ...coinRing(-9.5, 8.8, -57, 2.0, 6),
      ...coinRing(9.2, 8.8, -74, 2.0, 6),
      ...coinArc(0, 4.5, -67, 0, 5.2, -91, 6, 1.8),
      ...coinRing(0, 5.6, -125, 10.2, 8),
    ],
    boxes: [
      { id: 'cb1', x: 0, y: 3.8, z: -16, reward: 'magnet' },
      { id: 'cb2', x: -3.5, y: 6.0, z: -57, reward: 'heart' },
      { id: 'cb3', x: 3.5, y: 6.0, z: -57, reward: 'shield' },
      { id: 'cb4', x: 0, y: 6.4, z: -72, reward: 'superjump' },
      { id: 'cb5', x: 0, y: 7.5, z: -99, reward: 'boost' },
    ],
    powerUps: [
      { id: 'cpu1', type: 'boost', x: 0, y: 2.2, z: -12 },
      { id: 'cpu2', type: 'superjump', x: 4.5, y: 4.5, z: -57 },
      { id: 'cpu3', type: 'magnet', x: 0, y: 4.5, z: -54 },
      { id: 'cpu4', type: 'shield', x: 0, y: 5.5, z: -115 },
    ],
    springs: [
      { id: 'cp1', x: -5.2, y: 3.2, z: -57, power: 21.5 },
    ],
    enemies: [
      { id: 'ce1', type: 'cart', x: 0, y: 0.7, z: -16, patrolAxis: 'x', patrolRange: 2.8, speed: 3.3 },
      { id: 'ce2', type: 'bot', x: 0, y: 3.2, z: -55, patrolAxis: 'x', patrolRange: 5.0, speed: 3.4 },
      { id: 'ce3', type: 'wisp', x: 0, y: 5.2, z: -72, patrolAxis: 'x', patrolRange: 4.5, speed: 2.9 },
      { id: 'ce4', type: 'cart', x: -2.2, y: 4.1, z: -99, patrolAxis: 'x', patrolRange: 3.6, speed: 3.4 },
      { id: 'ce5', type: 'bot', x: 2.2, y: 4.1, z: -99, patrolAxis: 'z', patrolRange: 2.6, speed: 3.1 },
    ],
    sweepers: [
      { id: 'csw1', x: 0, y: 1.15, z: -16, length: 6.2, speed: 2.0 },
      { id: 'csw2', x: 0, y: 3.85, z: -72, length: 6.2, speed: -2.15 },
      { id: 'csw3', x: 0, y: 4.55, z: -99, length: 6.4, speed: 2.25 },
    ],
    checkpoints: [
      { id: 'cc1', x: 0, y: 3.2, z: -61 },
      { id: 'cc2', x: 0, y: 4.1, z: -100.0 },
    ],
    props: [
      { kind: 'arch', x: 0, y: 0, z: -5.2, scale: 1.1 },
      { kind: 'turret', x: -11, y: 0, z: -4, scale: 1.15 },
      { kind: 'turret', x: 11, y: 0, z: -4, scale: 1.15 },
      { kind: 'brazier', x: -5.2, y: 0, z: 4.2 },
      { kind: 'brazier', x: 5.2, y: 0, z: 4.2 },
      { kind: 'brazier', x: -5.8, y: 3.2, z: -52 },
      { kind: 'brazier', x: 5.8, y: 3.2, z: -52 },
      { kind: 'turret', x: -16, y: 3, z: -112, scale: 1.4 },
      { kind: 'turret', x: 16, y: 3, z: -112, scale: 1.4 },
      { kind: 'turret', x: -15, y: 3, z: -138, scale: 1.65 },
      { kind: 'turret', x: 15, y: 3, z: -138, scale: 1.65 },
      { kind: 'brazier', x: -10.5, y: 4.4, z: -113 },
      { kind: 'brazier', x: 10.5, y: 4.4, z: -113 },
      { kind: 'banner', x: -9.5, y: 4.4, z: -135, rotY: 0 },
      { kind: 'banner', x: 9.5, y: 4.4, z: -135, rotY: 0 },
      { kind: 'billboard', x: 0, y: 11, z: -140, rotY: 0, scale: 1.6 },
    ],
    boss: {
      type: 'overlord',
      name: 'Overlord Speculator',
      maxHp: 5,
      color: 0x111827,
      accentColor: 0xfbbf24,
      arenaCenter: { x: 0, y: 4.4, z: -125 },
      arenaRadius: 13.0,
    },
  },
];

/**
 * Side-scroll (2.5D) layout overrides so former lateral split lanes never overlap
 * on the z=0 plane—instead they form crisp, reachable upper/lower Mario shelves.
 */
const SIDE_PLATFORM_OVERRIDES: Record<
  string,
  { x?: number; y?: number; w?: number; h?: number; moveAmp?: number; orbitRadius?: number }
> = {
  // Level 1: Shopping World (s-center-bridge top=0.80, s-mid top=2.10, s-move1 x=[37.3,44.7])
  // Upper shelves keep >=2.65m walk-under clearance while staying easily climbable with smooth jumps/springs!
  's-left': { x: 25.5, y: 3.85, w: 5.4, h: 0.8 },
  's-right': { x: 33.2, y: 4.05, w: 5.4, h: 0.8 },
  's-disp1': { x: 46.8, y: 5.35, w: 4.8, h: 0.8 },
  's-bonus': { x: 55.8, y: 5.15, w: 5.8, h: 0.8 },
  's-secret': { x: 63.2, y: 5.15, w: 5.6, h: 0.8 },
  's-move1': { w: 7.4, moveAmp: 0.55 },
  // Level 2: Brand Mission World (b-center top=1.10, b-mid top=2.30)
  'b-orb1': { x: 26.5, y: 4.65, w: 5.6, h: 0.85, orbitRadius: 0.9 },
  'b-orb2': { x: 36.2, y: 4.8, w: 5.4, h: 0.85, orbitRadius: 0.9 },
  'b-disp1': { x: 43.2, y: 1.85, w: 4.8, h: 0.85 },
  'b-high': { x: 54.0, y: 5.4, w: 5.8, h: 0.85 },
  'b-secret': { x: 61.5, y: 5.2, w: 5.6, h: 0.85 },
  // Level 3: Reward Kingdom (r-center top=2.00, r-mid top=3.05)
  'r-h1': { x: 27.5, y: 5.15, w: 5.8, h: 0.9 },
  'r-h2': { x: 37.0, y: 5.35, w: 5.8, h: 0.9 },
  'r-gold': { x: 51.8, y: 6.15, w: 6.0, h: 0.85 },
  'r-disp1': { x: 58.8, y: 6.15, w: 4.8, h: 0.85 },
  'r-disp2': { x: 64.8, y: 6.5, w: 4.8, h: 0.85 },
  'r-m1': { moveAmp: 0.75 },
  'r-m2': { moveAmp: 0.85 },
  // Level 4: Verification Valley (v-center top=1.40, v-mid top=2.70, v-g2 top=2.60)
  'v-m1': { x: 28.5, y: 4.95, w: 5.6, h: 0.85, moveAmp: 0.55 },
  'v-m2': { x: 40.0, y: 5.1, w: 5.6, h: 0.85, moveAmp: 0.55 },
  'v-top': { x: 55.6, y: 5.8, w: 5.8, h: 0.85 },
  'v-disp1': { x: 62.5, y: 5.65, w: 4.8, h: 0.85 },
  'v-secret': { x: 71.5, y: 5.75, w: 5.6, h: 0.85 },
  'v-o1': { orbitRadius: 1.1 },
  // Level 5: EarnOS Castle (c-mid top=3.20, c-b2 top=3.20)
  'c-balc': { x: 58.2, y: 6.3, w: 5.8, h: 0.85 },
  'c-disp1': { x: 65.0, y: 6.25, w: 4.8, h: 0.85 },
  'c-secret': { x: 74.0, y: 6.35, w: 5.8, h: 0.85 },
  'c-orb1': { orbitRadius: 1.1 },
};

const SIDE_BOX_OVERRIDES: Record<string, { x: number; y?: number }> = {
  // Level 1: cleanly centered over distinct platforms so none overlap or hang over gaps
  sb2: { x: 25.5 },
  sb3: { x: 33.2 },
  sb4: { x: 55.8 },
  // Level 2: split bb2/bb3 onto open sides of b-mid / b-high
  bb2: { x: 47.5 },
  bb3: { x: 54.0 },
  // Level 4: split vb2/vb3 cleanly across v-mid / v-top
  vb2: { x: 50.0 },
  vb3: { x: 55.6 },
  // Level 5: split cb2/cb3 cleanly across c-mid / c-balc
  cb2: { x: 53.0 },
  cb3: { x: 58.2 },
};

/** Place every world spring in 100% open sky beside its upper bonus platform so it never bonks a ceiling. */
const SIDE_SPRING_OVERRIDES: Record<string, number> = {
  sp1: 50.8,
  bp1: 49.0,
  rp1: 46.2,
  vp1: 50.5,
  cp1: 52.8,
};

const HERO_CLEARANCE_HEIGHT = 2.55; // Minimum space under Mystery Boxes (> HERO_HEIGHT 1.95)

function getPlatformTop(p: { y: number; h: number }): number {
  return p.y + p.h / 2;
}

function getPlatformBot(p: { y: number; h: number }): number {
  return p.y - p.h / 2;
}

function getPropFootprint(pr: { kind: string; scale?: number }, rotY: number): {
  halfX: number;
  frontZ: number;
  backZ: number;
} {
  const s = pr.scale ?? 1;
  let hw = 0.6;
  let hd = 0.6;
  let zOff = 0;
  switch (pr.kind) {
    case 'tree':
      hw = 1.45;
      hd = 1.45;
      break;
    case 'palm':
      hw = 2.0;
      hd = 2.0;
      break;
    case 'storefront':
      hw = 2.45;
      hd = 2.85;
      zOff = 0.42; // Awning projects toward +Z
      break;
    case 'billboard':
      hw = 2.35;
      hd = 0.35;
      break;
    case 'arch':
      hw = 4.15;
      hd = 0.62;
      break;
    case 'bag':
      hw = 0.62;
      hd = 0.38;
      break;
    case 'crystal':
      hw = 0.95;
      hd = 0.65;
      break;
    case 'turret':
      hw = 2.7;
      hd = 2.7;
      break;
    case 'lamp':
      hw = 0.35;
      hd = 0.35;
      break;
    case 'brazier':
      hw = 0.68;
      hd = 0.68;
      break;
    case 'windmill':
      hw = 2.8;
      hd = 1.25;
      break;
    case 'pillar':
      hw = 0.68;
      hd = 0.68;
      break;
    case 'flower':
      hw = 0.55;
      hd = 0.55;
      break;
    case 'banner':
      hw = 0.85;
      hd = 0.2;
      break;
  }
  const c = Math.abs(Math.cos(rotY));
  const sn = Math.abs(Math.sin(rotY));
  const halfX = (hw * c + hd * sn) * s;
  const halfZ = (hw * sn + hd * c) * s;
  const centerShiftZ = zOff * Math.cos(rotY) * s;
  return {
    halfX,
    frontZ: centerShiftZ + halfZ,
    backZ: centerShiftZ - halfZ,
  };
}

function toSideScrollWorld(w: WorldConfig): WorldConfig {
  const platforms: PlatformDef[] = w.platforms.map((p) => {
    const ov = SIDE_PLATFORM_OVERRIDES[p.id];
    const isArena = p.style === 'arena';
    const baseW = Math.max(4.4, p.d);
    const nx = ov?.x ?? -p.z;
    const ny = ov?.y ?? p.y;
    const nw = ov?.w ?? baseW;
    const nh = ov?.h ?? p.h;
    const nd = isArena ? 8.6 : p.style === 'bridge' ? 5.2 : 5.8;

    let move = p.move;
    if (move) {
      if (move.axis === 'x') {
        move = { ...move, axis: 'y', amp: ov?.moveAmp ?? Math.min(1.6, Math.abs(move.amp) * 0.36) };
      } else if (move.axis === 'z') {
        move = { ...move, axis: 'x', amp: ov?.moveAmp ?? Math.abs(move.amp) };
      } else if (ov?.moveAmp !== undefined) {
        move = { ...move, amp: ov.moveAmp };
      }
    }
    const orbit = p.orbit
      ? { ...p.orbit, radius: ov?.orbitRadius ?? Math.min(1.6, p.orbit.radius) }
      : undefined;

    return {
      ...p,
      x: nx,
      y: ny,
      z: 0,
      w: nw,
      h: nh,
      d: nd,
      move,
      orbit,
    };
  });

  // Ensure any truly large horizontal gap (> 5.0m with NO gold, moving, or disappearing platform in between)
  // gets a clean stepping bridge that never overlaps ANY platform's full motion envelope!
  const sortedAll = [...platforms].sort((a, b) => (a.x - a.w / 2) - (b.x - b.w / 2));
  const extraBridges: PlatformDef[] = [];
  for (let i = 0; i < sortedAll.length - 1; i++) {
    const a = sortedAll[i];
    const b = sortedAll[i + 1];
    const leftEdge = Math.max(a.x + a.w / 2, ...sortedAll.slice(0, i + 1).map((p) => p.x + p.w / 2));
    const rightEdge = b.x - b.w / 2;
    const gap = rightEdge - leftEdge;
    if (gap > 5.0) {
      const bridgeX = (leftEdge + rightEdge) / 2;
      // Pick the closest main-lane platform to the left (avoid pairing a sky bonus shelf with a low bridge!)
      const leftCandidates = sortedAll.slice(0, i + 1).filter((p) => getPlatformTop(p) <= getPlatformTop(b) + 1.8);
      const refLeft = leftCandidates.length > 0
        ? leftCandidates.reduce((best, p) => (p.x + p.w / 2 > best.x + best.w / 2 ? p : best), leftCandidates[0])
        : a;
      const bridgeY = (getPlatformTop(refLeft) + getPlatformTop(b)) / 2 - 0.5;
      const bridgeW = Math.min(4.8, Math.max(3.6, gap - 2.6));
      const overlaps = platforms.some((p) => {
        const dynX = p.move?.axis === 'x' ? Math.abs(p.move.amp) : p.orbit ? p.orbit.radius * 0.85 : 0;
        const dynY = p.move?.axis === 'y' ? Math.abs(p.move.amp) : p.orbit ? p.orbit.radius * 0.55 : 0;
        const ox = Math.abs(bridgeX - p.x) < (bridgeW + p.w) / 2 + dynX + 0.6;
        const oy = Math.abs(bridgeY - p.y) < (1.0 + p.h) / 2 + dynY + 0.6;
        return ox && oy;
      });
      if (!overlaps) {
        extraBridges.push({
          id: `${w.id}-step-${i}`,
          x: bridgeX,
          y: bridgeY,
          z: 0,
          w: bridgeW,
          h: 1.0,
          d: 5.0,
          style: 'bridge',
        });
      }
    }
  }
  platforms.push(...extraBridges);

  // Helper: find best supporting platform beneath (x, refY)
  const findSupport = (x: number, refY: number, allowDisappear = true) => {
    const candidates = platforms.filter((p) => {
      if (!allowDisappear && p.disappear) return false;
      const inX = x >= p.x - p.w / 2 - 0.25 && x <= p.x + p.w / 2 + 0.25;
      return inX && getPlatformTop(p) <= refY + 1.1;
    });
    if (candidates.length === 0) return null;
    candidates.sort((a, b) => getPlatformTop(b) - getPlatformTop(a));
    return candidates[0];
  };

  // Helper: find any platform overlapping an AABB in XY
  const findOverlap = (x: number, y: number, halfW: number, halfH: number) =>
    platforms.find((p) => {
      const ox = Math.abs(x - p.x) < p.w / 2 + halfW;
      const oy = y + halfH > getPlatformBot(p) && y - halfH < getPlatformTop(p);
      return ox && oy;
    });

  // Shift and validate coins so NONE ever spawn inside any platform
  const coins = w.coins.map((c) => {
    let nx = -c.z;
    let ny = c.y;
    if (Math.abs(c.x) > 4.5 && c.y < 6.5) {
      nx += c.x * 0.35;
    }
    const coinR = 0.58;
    for (let guard = 0; guard < 4; guard++) {
      const hit = findOverlap(nx, ny, coinR, coinR);
      if (!hit) break;
      ny = getPlatformTop(hit) + 1.15;
    }
    return { x: nx, y: ny, z: 0 };
  });

  // Shift and validate Mystery Boxes: >= HERO_CLEARANCE_HEIGHT above support, never inside platforms, never overlapping each other!
  const boxes = w.boxes.map((b) => {
    const ov = SIDE_BOX_OVERRIDES[b.id];
    const halfB = 0.78;
    let nx = ov?.x ?? -b.z + (Math.abs(b.x) > 4 ? Math.sign(b.x) * 2.5 : b.x * 0.45);
    let ny = ov?.y ?? (Math.abs(b.x) > 4 ? b.y + 2.4 : b.y);

    if (ov) {
      const targetSup = platforms
        .filter((p) => !p.disappear && nx >= p.x - p.w / 2 - 0.2 && nx <= p.x + p.w / 2 + 0.2)
        .sort((a, bPlat) => getPlatformTop(bPlat) - getPlatformTop(a))[0];
      if (targetSup) {
        ny = ov.y ?? getPlatformTop(targetSup) + HERO_CLEARANCE_HEIGHT + halfB;
      }
      return { ...b, x: nx, y: ny, z: 0 };
    }

    // If a box sits directly under/inside an upper shelf, shift it cleanly onto the open side or above
    for (let guard = 0; guard < 4; guard++) {
      const hit = findOverlap(nx, ny, halfB + 0.12, halfB + 0.25);
      if (!hit) break;
      const lowerSupport = findSupport(nx, getPlatformBot(hit) - 0.5, false);
      if (lowerSupport && getPlatformBot(hit) - getPlatformTop(lowerSupport) < HERO_CLEARANCE_HEIGHT + halfB * 2 + 0.4) {
        const leftClear = hit.x - hit.w / 2 - (halfB + 1.2);
        const rightClear = hit.x + hit.w / 2 + (halfB + 1.2);
        if (rightClear <= lowerSupport.x + lowerSupport.w / 2 - 0.6) {
          nx = rightClear;
        } else if (leftClear >= lowerSupport.x - lowerSupport.w / 2 + 0.6) {
          nx = leftClear;
        } else {
          ny = getPlatformTop(hit) + HERO_CLEARANCE_HEIGHT + halfB;
        }
      } else {
        ny = getPlatformTop(hit) + HERO_CLEARANCE_HEIGHT + halfB;
      }
    }

    const sup = findSupport(nx, ny, true);
    if (sup) {
      const minCenterY = getPlatformTop(sup) + HERO_CLEARANCE_HEIGHT + halfB;
      if (ny < minCenterY) {
        ny = minCenterY;
      }
      const upperHit = findOverlap(nx, ny, halfB + 0.08, halfB + 0.15);
      if (upperHit) {
        ny = getPlatformTop(upperHit) + HERO_CLEARANCE_HEIGHT + halfB;
      }
    }

    return { ...b, x: nx, y: ny, z: 0 };
  });

  // Safety guarantee: separate any pair of Mystery Boxes that remain too close in XY
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i];
      const b = boxes[j];
      if (Math.abs(a.y - b.y) < 2.4 && Math.abs(a.x - b.x) < 2.8) {
        const push = (2.8 - Math.abs(a.x - b.x)) / 2 + 0.2;
        if (a.x <= b.x) {
          a.x -= push;
          b.x += push;
        } else {
          a.x += push;
          b.x -= push;
        }
      }
    }
  }

  // Shift and validate Power-Up Orbs so NONE ever spawn inside any platform
  const powerUps = w.powerUps.map((pu) => {
    const nx = -pu.z + pu.x * 0.4;
    let ny = pu.y;
    const r = 0.72;
    for (let guard = 0; guard < 4; guard++) {
      const hit = findOverlap(nx, ny, r, r);
      if (!hit) break;
      ny = getPlatformTop(hit) + 1.35;
    }
    const sup = findSupport(nx, ny + 0.4, false);
    if (sup && ny < getPlatformTop(sup) + 1.1) {
      ny = getPlatformTop(sup) + 1.35;
    }
    return { ...pu, x: nx, y: ny, z: 0 };
  });

  // Shift and snap Springs flush onto their supporting platform top (positioned in open sky!)
  const springs = w.springs.map((sp) => {
    const nx = SIDE_SPRING_OVERRIDES[sp.id] ?? -sp.z;
    const sup = findSupport(nx, sp.y + 0.8, false);
    const ny = sup ? getPlatformTop(sup) : sp.y;
    return { ...sp, x: nx, y: ny, z: 0 };
  });

  // Shift and snap Grounded Enemies flush onto their platform & clamp patrol range inside edges!
  const enemies = w.enemies.map((en) => {
    let nx = -en.z + (Math.abs(en.x) > 4 ? Math.sign(en.x) * 2.5 : 0);
    let ny = Math.abs(en.x) > 4 ? en.y + 2.4 : en.y;
    let range = Math.min(3.2, en.patrolRange);

    if (en.type === 'wisp') {
      const hit = findOverlap(nx, ny, 0.8, 0.9);
      if (hit) ny = getPlatformTop(hit) + 2.4;
      const sup = findSupport(nx, ny, true);
      if (sup && ny < getPlatformTop(sup) + 2.0) {
        ny = getPlatformTop(sup) + 2.2;
      }
    } else {
      const sup = findSupport(nx, ny + 1.2, false) ?? findSupport(nx, 12, false);
      if (sup) {
        ny = getPlatformTop(sup);
        const safeLeft = sup.x - sup.w / 2 + 0.95;
        const safeRight = sup.x + sup.w / 2 - 0.95;
        nx = Math.max(safeLeft, Math.min(safeRight, nx));
        const maxLeft = nx - safeLeft;
        const maxRight = safeRight - nx;
        range = Math.max(0.4, Math.min(range, Math.min(maxLeft, maxRight)));
      }
    }

    return {
      ...en,
      x: nx,
      y: ny,
      z: 0,
      patrolAxis: 'x' as const,
      patrolRange: range,
    };
  });

  // Ensure XY Spinning Firebars sit cleanly above their platform surface
  const sweepers = w.sweepers.map((sw) => {
    const nx = -sw.z;
    const sup = findSupport(nx, sw.y + 1.2, false);
    const ny = sup ? getPlatformTop(sup) + 1.55 : sw.y + 1.1;
    return {
      ...sw,
      x: nx,
      y: ny,
      z: 0,
      length: Math.min(4.8, sw.length),
    };
  });

  // Ensure Checkpoints sit flush onto their supporting platform top
  const checkpoints = w.checkpoints.map((cp) => {
    const nx = -cp.z;
    const sup = findSupport(nx, cp.y + 0.8, false);
    const ny = sup ? getPlatformTop(sup) : cp.y;
    return { ...cp, x: nx, y: ny, z: 0 };
  });

  // Place 3D decorative scenery strictly BEHIND the side-scrolling lane (zero pillars on z=0, zero duplicates, zero platform clipping!)
  const props: typeof w.props = [];
  const seenKey: Array<{ kind: string; x: number }> = [];
  for (let idx = 0; idx < w.props.length; idx++) {
    const pr = w.props[idx];
    const nx = -pr.z;
    // Skip duplicate mirrored left/right props that collapse onto the same X coordinate
    if (seenKey.some((s) => s.kind === pr.kind && Math.abs(s.x - nx) < 2.4)) {
      continue;
    }
    seenKey.push({ kind: pr.kind, x: nx });

    const isSmall = pr.kind === 'flower' || pr.kind === 'lamp' || pr.kind === 'bag' || pr.kind === 'brazier';
    const isArch = pr.kind === 'arch';
    // Keep arches facing the camera (rotY = 0) so neither pillar ever swings forward onto z = 0!
    const faceCamRot =
      pr.kind === 'storefront' || pr.kind === 'billboard' || pr.kind === 'arch'
        ? 0
        : pr.rotY ?? 0;

    const fp = getPropFootprint(pr, faceCamRot);
    // Find the deepest back edge among all platforms overlapping this prop's X span
    let deepestBackZ = -2.9;
    for (const p of platforms) {
      if (nx + fp.halfX > p.x - p.w / 2 - 0.25 && nx - fp.halfX < p.x + p.w / 2 + 0.25) {
        deepestBackZ = Math.min(deepestBackZ, -p.d / 2);
      }
    }

    const minClearance = isSmall ? 1.0 : isArch ? 1.45 : 1.7;
    const minFrontZ = isSmall ? -4.0 : isArch ? -4.6 : -5.8;
    const targetFrontZ = Math.min(minFrontZ, deepestBackZ - minClearance);
    const depthOffset = isSmall ? 0 : isArch ? 0 : -(idx % 2) * 1.4;
    const nz = targetFrontZ - fp.frontZ + depthOffset;

    props.push({
      ...pr,
      x: nx,
      y: Math.max(-0.2, pr.y),
      z: nz,
      rotY: faceCamRot,
    });
  }

  const arenaX = -w.boss.arenaCenter.z;
  const arenaPlat = platforms.find((p) => p.style === 'arena');
  const arenaTop = arenaPlat ? getPlatformTop(arenaPlat) : w.boss.arenaCenter.y;
  const spawnX = -w.spawn.z;
  const spawnPlat = findSupport(spawnX, 2, false);
  const spawnY = spawnPlat ? getPlatformTop(spawnPlat) : 0;

  return {
    ...w,
    spawn: { x: spawnX, y: spawnY, z: 0 },
    portalPos: { x: arenaX + w.boss.arenaRadius - 2.2, y: arenaTop, z: 0 },
    platforms,
    coins,
    boxes,
    powerUps,
    springs,
    enemies,
    sweepers,
    checkpoints,
    props,
    boss: {
      ...w.boss,
      arenaCenter: { x: arenaX, y: arenaTop, z: 0 },
      arenaRadius: w.boss.arenaRadius,
    },
  };
}

export const WORLDS: WorldConfig[] = RAW_WORLDS.map(toSideScrollWorld);

export function getWorldById(id: WorldId): WorldConfig {
  return WORLDS.find((w) => w.id === id) ?? WORLDS[0];
}
