export const EARNOS_LOGO_PATH = '/assets/aistudio/A5dkFJ4s__1__2cd98e72.jpg';
export const MASCOT_REF_PATH = '/assets/aistudio/Screenshot_2026_1223_011114_207f9db1.png';

export type WorldId =
  | 'shopping'
  | 'brand'
  | 'reward'
  | 'verification'
  | 'castle';

export type EnemyType = 'cart' | 'bot' | 'wisp';

export type BossType = 'checkout' | 'drone' | 'golem' | 'sentinel' | 'overlord';

export type PowerUpType = 'shield' | 'boost' | 'magnet' | 'superjump';

export type MysteryReward = 'coins' | 'heart' | 'shield' | 'boost' | 'magnet' | 'superjump';

export type GameMode = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export type OutfitId = 'classic' | 'gold' | 'mint' | 'midnight' | 'crown';

export interface OutfitConfig {
  id: OutfitId;
  name: string;
  cost: number;
  shirtHex: number;
  shortsHex: number;
  accentHex: number;
  skinHex: number;
  hasCrown?: boolean;
  swatch: string;
}

export const OUTFITS: OutfitConfig[] = [
  {
    id: 'classic',
    name: 'Classic Blue',
    cost: 0,
    shirtHex: 0x0ea5ff,
    shortsHex: 0x1e1b4b,
    accentHex: 0x00e5ff,
    skinHex: 0x3ec83a,
    swatch: '#0ea5ff',
  },
  {
    id: 'mint',
    name: 'Cyber Cyan',
    cost: 40,
    shirtHex: 0x06b6d4,
    shortsHex: 0x0f172a,
    accentHex: 0xa855f7,
    skinHex: 0x45d14a,
    swatch: '#06b6d4',
  },
  {
    id: 'gold',
    name: 'Reward Gold',
    cost: 90,
    shirtHex: 0xf59e0b,
    shortsHex: 0x1e1b4b,
    accentHex: 0xfef08a,
    skinHex: 0x42cb3e,
    swatch: '#f59e0b',
  },
  {
    id: 'midnight',
    name: 'Neon Obsidian',
    cost: 150,
    shirtHex: 0x1e1b4b,
    shortsHex: 0x090d1f,
    accentHex: 0x00e5ff,
    skinHex: 0x3ac241,
    swatch: '#4f46e5',
  },
  {
    id: 'crown',
    name: 'Royal Champion',
    cost: 220,
    shirtHex: 0x7c3aed,
    shortsHex: 0x0f172a,
    accentHex: 0xfbbf24,
    skinHex: 0x45cf41,
    hasCrown: true,
    swatch: '#7c3aed',
  },
];

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  style?: 'main' | 'accent' | 'stone' | 'glass' | 'gold' | 'arena' | 'bridge' | 'disappear';
  disappear?: boolean;
  move?: {
    axis: 'x' | 'y' | 'z';
    amp: number;
    speed: number;
    phase?: number;
  };
  orbit?: {
    radius: number;
    speed: number;
    phase?: number;
  };
}

export interface MysteryBoxDef {
  id: string;
  x: number;
  y: number;
  z: number;
  reward: MysteryReward;
}

export interface PowerUpDef {
  id: string;
  type: PowerUpType;
  x: number;
  y: number;
  z: number;
}

export interface SpringPadDef {
  id: string;
  x: number;
  y: number;
  z: number;
  power: number;
}

export interface CoinDef {
  x: number;
  y: number;
  z: number;
}

export interface EnemyDef {
  id: string;
  type: EnemyType;
  x: number;
  y: number;
  z: number;
  patrolAxis: 'x' | 'z';
  patrolRange: number;
  speed: number;
}

export interface SweeperDef {
  id: string;
  x: number;
  y: number;
  z: number;
  length: number;
  speed: number;
  phase?: number;
}

export interface CheckpointDef {
  id: string;
  x: number;
  y: number;
  z: number;
}

export interface PropDef {
  kind:
    | 'tree'
    | 'palm'
    | 'storefront'
    | 'billboard'
    | 'arch'
    | 'bag'
    | 'crystal'
    | 'turret'
    | 'lamp'
    | 'brazier'
    | 'windmill'
    | 'pillar'
    | 'flower'
    | 'banner';
  x: number;
  y: number;
  z: number;
  rotY?: number;
  scale?: number;
  color?: number;
}

export interface WorldTheme {
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogColor: number;
  fogNear: number;
  fogFar: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
  groundKind: 'shopping' | 'brand' | 'reward' | 'verification' | 'castle';
  platformTopA: string;
  platformTopB: string;
  platformSide: number;
  accentColor: number;
  secondaryColor: number;
  glowCyan: number;
  glowPurple: number;
  seaColor: number;
  seaEmissive: number;
  cloudColor: number;
}

export interface BossConfig {
  type: BossType;
  name: string;
  maxHp: number;
  color: number;
  accentColor: number;
  arenaCenter: Vec3;
  arenaRadius: number;
}

export interface WorldConfig {
  id: WorldId;
  index: number;
  name: string;
  subtitle: string;
  tagColor: string;
  theme: WorldTheme;
  spawn: Vec3;
  portalPos: Vec3;
  coinGoal: number;
  boxGoal: number;
  platforms: PlatformDef[];
  coins: CoinDef[];
  boxes: MysteryBoxDef[];
  powerUps: PowerUpDef[];
  springs: SpringPadDef[];
  enemies: EnemyDef[];
  sweepers: SweeperDef[];
  checkpoints: CheckpointDef[];
  props: PropDef[];
  boss: BossConfig;
}

export interface WorldProgress {
  completed: boolean;
  stars: number;
  bestCoins: number;
  bestTime: number | null;
  bossDefeated: boolean;
}

export interface SaveData {
  totalCoins: number;
  unlockedOutfits: OutfitId[];
  selectedOutfit: OutfitId;
  worlds: Record<WorldId, WorldProgress>;
}

export interface HudSnapshot {
  mode: GameMode;
  worldId: WorldId;
  worldIndex: number;
  worldName: string;
  coins: number;
  coinGoal: number;
  boxesHit: number;
  boxGoal: number;
  enemiesDefeated: number;
  score: number;
  hp: number;
  maxHp: number;
  shieldTimer: number;
  boostTimer: number;
  magnetTimer: number;
  magnetCooldown: number;
  superJumpTimer: number;
  activePower: PowerUpType | null;
  powerTimer: number;
  powerMaxTimer: number;
  elapsed: number;
  checkpointReached: boolean;
  bossActive: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  bossStunned: boolean;
  bossDefeated: boolean;
  portalReady: boolean;
  muted: boolean;
  isTouchDevice: boolean;
  autoRun: boolean;
  toastText: string;
  powerBanner: { type: PowerUpType; label: string } | null;
  starsEarned: number;
  missionsComplete: {
    coins: boolean;
    boxes: boolean;
    boss: boolean;
  };
  doubleJumpReady: boolean;
}
