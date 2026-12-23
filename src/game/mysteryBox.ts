import { MysteryReward, PowerUpType } from './types';

export type BoxRewardRoll = PowerUpType | 'coins';

export interface RewardMeta {
  type: BoxRewardRoll;
  label: string;
  toast: string;
  colorHex: number;
}

export const BOX_REWARD_TABLE: { reward: BoxRewardRoll; weight: number }[] = [
  { reward: 'coins', weight: 28 },
  { reward: 'superjump', weight: 18 },
  { reward: 'shield', weight: 18 },
  { reward: 'boost', weight: 18 },
  { reward: 'magnet', weight: 18 },
];

export const REWARD_META: Record<BoxRewardRoll, RewardMeta> = {
  superjump: {
    type: 'superjump',
    label: 'Super Jump Active!',
    toast: 'Super Jump popped out! Touch to collect!',
    colorHex: 0x10b981,
  },
  shield: {
    type: 'shield',
    label: 'Invincibility Shield Active!',
    toast: 'Invincibility Shield popped out! Touch to collect!',
    colorHex: 0x00e5ff,
  },
  boost: {
    type: 'boost',
    label: 'Speed Boost Active!',
    toast: 'Speed Boost popped out! Touch to collect!',
    colorHex: 0xc084fc,
  },
  magnet: {
    type: 'magnet',
    label: 'Coin Magnet Active!',
    toast: 'Coin Magnet popped out! Touch to collect!',
    colorHex: 0xfbbf24,
  },
  coins: {
    type: 'coins',
    label: 'Bonus EarnOS Coins!',
    toast: 'Bonus EarnOS Coins!',
    colorHex: 0xfde047,
  },
};

export const BOX_BOUNCE_DURATION = 0.36;
export const POPPED_RISE_DURATION = 0.44;
export const POPPED_HOVER_OFFSET_Y = 1.92;
export const POPPED_START_OFFSET_Y = 0.3;
export const POPPED_COLLECT_READY_PROGRESS = 0.55;
export const POPPED_COLLECT_RADIUS = 1.68;

/**
 * Randomly rolls one of the 5 Mystery Box rewards using balanced weights.
 * Accepts an optional RNG function (0..1) for deterministic testing.
 */
export function rollMysteryBoxReward(rng: () => number = Math.random): BoxRewardRoll {
  const total = BOX_REWARD_TABLE.reduce((sum, item) => sum + item.weight, 0);
  const r = Math.max(0, Math.min(0.999999, rng())) * total;
  let acc = 0;
  for (const item of BOX_REWARD_TABLE) {
    acc += item.weight;
    if (r < acc) return item.reward;
  }
  return 'coins';
}

/**
 * Maps a static box definition reward onto the upgraded Mystery Box reward pool.
 * Any 'heart' legacy tag maps smoothly to a random roll so all boxes deliver
 * the requested power-ups / bonus coins.
 */
export function resolveBoxReward(
  _defReward: MysteryReward,
  rng: () => number = Math.random,
): BoxRewardRoll {
  return rollMysteryBoxReward(rng);
}

/**
 * Evaluates a smooth Mario-style bounce + subtle squash-and-stretch curve.
 * Always returns offsetY = 0 and scale = 1 when bounceT <= 0 so the idle
 * mesh stays strictly aligned with its physics collider.
 */
export function evalBoxBounce(bounceT: number, hasPowerPop = true): {
  offsetY: number;
  scaleXZ: number;
  scaleY: number;
} {
  if (bounceT <= 0) {
    return { offsetY: 0, scaleXZ: 1, scaleY: 1 };
  }
  const p = 1 - Math.max(0, Math.min(1, bounceT / BOX_BOUNCE_DURATION));
  const arc = Math.sin(p * Math.PI);
  const punch = hasPowerPop ? 0.58 : 0.22;
  const squashAmt = hasPowerPop ? 0.14 : 0.05;
  // Brief upward stretch on launch, tiny settle squash as it lands back
  const stretchWave = Math.sin(p * Math.PI * 2) * squashAmt * (1 - p * 0.45);
  return {
    offsetY: arc * punch,
    scaleXZ: 1 + stretchWave * 0.75,
    scaleY: 1 - stretchWave,
  };
}

export interface PoppedOrbState {
  age: number;
  phase: 'rising' | 'hovering';
  y: number;
  scale: number;
  canCollect: boolean;
}

/**
 * Advances a glowing power-up orb emerging from an activated Mystery Box.
 * Ensures smooth pop-out rise, gentle hover bob above the box, and prevents
 * accidental same-frame pickup before the player sees the orb emerge.
 */
export function stepPoppedPowerUp(
  state: PoppedOrbState,
  boxBaseY: number,
  phaseOffset: number,
  worldTime: number,
  dt: number,
): PoppedOrbState {
  const age = state.age + Math.max(0, dt);
  if (age < POPPED_RISE_DURATION) {
    const t = age / POPPED_RISE_DURATION;
    // Cubic ease-out with gentle overshoot scale pop
    const ease = 1 - Math.pow(1 - t, 3);
    const y = boxBaseY + POPPED_START_OFFSET_Y + (POPPED_HOVER_OFFSET_Y - POPPED_START_OFFSET_Y) * ease;
    const scale = t < 0.7 ? 0.35 + (t / 0.7) * 0.8 : 1.15 - ((t - 0.7) / 0.3) * 0.15;
    return {
      age,
      phase: 'rising',
      y,
      scale,
      canCollect: t >= POPPED_COLLECT_READY_PROGRESS,
    };
  }
  const bob = Math.sin(worldTime * 3.6 + phaseOffset) * 0.18;
  return {
    age,
    phase: 'hovering',
    y: boxBaseY + POPPED_HOVER_OFFSET_Y + bob,
    scale: 1 + Math.sin(worldTime * 5.2 + phaseOffset) * 0.055,
    canCollect: true,
  };
}

/**
 * Touch-distance check for collecting a floating or popped power-up orb.
 */
export function canCollectPowerUp(
  heroX: number,
  heroY: number,
  heroZ: number,
  orbX: number,
  orbY: number,
  orbZ: number,
  canCollect: boolean,
): boolean {
  if (!canCollect) return false;
  const dist = Math.hypot(heroX - orbX, heroY + 1.0 - orbY, heroZ - orbZ);
  return dist < POPPED_COLLECT_RADIUS;
}

/**
 * Guards Mystery Box activation:
 * - MUST be hit from underneath (`fromBelow === true`)
 * - MUST NOT already be activated (`alreadyUsed === false`)
 */
export function shouldActivateMysteryBox(fromBelow: boolean, alreadyUsed: boolean): boolean {
  return fromBelow && !alreadyUsed;
}
